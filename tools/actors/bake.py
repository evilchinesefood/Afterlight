"""Bake the clothed cast, their morph deltas and five index-only LODs."""
from pathlib import Path
import ctypes
from functools import lru_cache
from scipy.spatial import cKDTree
import hashlib
import json
import struct
import zlib
import meshoptimizer as mo
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import anatomy as rig
import fabric
from source import (base, body_faces, body_uv, root, inputs, used, normalize,
                    archive, Proxy, material)
from wardrobe import outfits, hair, boots, brows, atlas, injuries

# The Python 0.2.30a0 binding omits the ctypes declaration for this API.
simplifier = mo.simplifier.lib.meshopt_simplifyWithAttributes
if simplifier.argtypes is None:
    I,F,B,Z = ctypes.c_uint,ctypes.c_float,ctypes.c_ubyte,ctypes.c_size_t
    PI,PF,PB = map(ctypes.POINTER,(I,F,B))
    simplifier.argtypes = [PI,PI,Z,PF,Z,Z,PF,Z,PF,Z,PB,Z,F,I,PF]
    simplifier.restype = Z

dest = Path('public/actors')
dest.mkdir(parents=True,exist_ok=True)
blob = bytearray()
parts = {}
poses = rig.shapes()

def write(array):
    offset = len(blob)
    blob.extend(array.tobytes())
    if len(blob)%2:blob.append(0)
    return offset

def unroll(faces):
    t = faces.reshape(-1,2)
    pairs,inv = np.unique(t,axis=0,return_inverse=True)
    return pairs.T,inv.astype(np.uint32).ravel()

def normals(x,faces):
    a,b,c = x[faces].transpose(1,0,2)
    n = np.cross(b-a,c-a)
    n /= np.maximum(1e-10,np.linalg.norm(n,axis=1,keepdims=True))
    res = np.zeros_like(x)
    for j in faces.T:np.add.at(res,j,n)
    return res/np.maximum(1e-10,np.linalg.norm(res,axis=1,keepdims=True))

def occlusion(x,n,faces,vi,kind):
    # Integrate a cosine-weighted visibility term into the vertex stream.
    # A local cutoff keeps clothing folds, nostrils and knuckles grounded
    # without baking a shadow from a limb which is free to move.
    if kind in ['eyes','hair','brow','mouth']:return np.full(len(vi),255,np.uint8)
    from embreex.rtcore_scene import EmbreeScene
    from embreex.mesh_construction import TriangleMesh
    scene = EmbreeScene()
    mesh = TriangleMesh(scene,np.ascontiguousarray(x,np.float32),np.ascontiguousarray(faces,np.int32))
    result = np.zeros(len(vi))
    eps = .00028 if kind in ['head','teeth'] else .001
    near = .034 if kind in ['head','teeth'] else .084
    points = np.ascontiguousarray(x[vi]+n*eps,np.float32)
    samples = 96
    for group in range(0,samples,24):
        i = .5+np.arange(group,group+24)
        phi = i*2.399963
        z = 2*i/samples-1
        r = np.sqrt(1-z*z)
        d = np.column_stack((np.cos(phi)*r,np.sin(phi)*r,z))
        lambert = d@n.T
        ray,vertex = np.where(lambert>0)
        dist = scene.run(points[vertex],np.ascontiguousarray(d[ray],np.float32),query='DISTANCE')
        shade = np.maximum(0,1-dist/near)*lambert[ray,vertex]
        result += np.bincount(vertex,shade,minlength=len(vi))
    light = 1-np.clip(4*result/samples,0,1)*.78
    return np.round(light*255).astype('u1')

def cuffs(faces,x):
    """Close short open sleeves and trouser hems with a recessed, dark lining.
    Use their original loops so the lining follows exactly the same skin."""
    idx = faces[:,:,0]
    edges = np.stack((idx,np.roll(idx,-1,axis=1)),axis=-1).reshape(-1,2)
    _,first,count = np.unique(np.sort(edges,axis=1),return_index=True,return_counts=True,axis=0)
    edge = edges[first[count==1]]
    graph = coo_matrix((np.ones(len(edge)),edge.T),shape=(len(x),)*2)
    _,label = connected_components(graph,directed=False)
    loops = []
    for group in np.unique(label[edge[:,0]]):
        e = edge[label[edge[:,0]]==group]
        rows,indices = np.unique(e,return_inverse=True)
        mid = x[rows].mean(axis=0)
        if not (12<=len(rows)<=48 and abs(mid[0])>.068 and mid[1]<1.35):continue
        if np.max(np.ptp(x[rows],axis=0))>.21:continue
        loops.append((rows,indices.reshape(-1,2)[:,::-1]))
    return loops

def shared_seams():
    # An atlas island is not a physical cut in the neck or wrist. Pin the
    # common boundary through the two close levels, even on separate layers.
    pos = body_faces[:,:,0].ravel()
    uv = body_faces[:,:,1].ravel()
    distinct = np.unique(np.column_stack((pos,uv)),axis=0)
    return np.bincount(distinct[:,0],minlength=len(base))>1
seams = shared_seams()

@lru_cache(maxsize=1)
def continuous_skin():
    # Compute the anatomical surface before cutting it into individual UV
    # islands. The shading and occlusion must be identical across the jaw.
    x = poses['rest'].fit(rig.neutral,rig.W)
    faces = body_faces[:,:,0]
    n = normals(x,faces)
    ao = occlusion(x,n,faces,np.arange(len(x)),'head')
    # Only the actual neck ring touches two UV islands here. The lower
    # lip and mouth also share a seam and should retain the full wound map.
    collar = x[np.intersect1d(faces[islands==0],faces[islands==2])]
    distance,_ = cKDTree(collar).query(x)
    fade = np.round(255*rig.smooth(distance/.024)).astype('u1')
    return n,ao,fade

def lods(idx,x,n,uv,w,counts,lock):
    x = np.ascontiguousarray(x,np.float32)
    attrs = np.ascontiguousarray(np.column_stack((uv,n,w)),np.float32)
    # Keep a border around cloth, skin and seams. Drop very small islands
    # at distance and fall back to spatial clustering on non-manifold cards.
    weights = np.array([.045,.045]+[.01]*3+[.17]*16,np.float32)
    d = np.empty_like(idx)
    src = idx
    for k,target in enumerate(counts):
        target *= 3
        if target==0:
            yield idx[:0]
            continue
        if target<len(src):
            end = mo.simplify_with_attributes(d,src,x,attrs,weights,
                    vertex_lock=lock if k<2 else None,target_index_count=target,target_error=1.,options=0)
            if k>=2 and end>target*1.5:
                out = np.empty_like(d)
                alt = mo.simplify_sloppy(out,src,x,target_index_count=target,target_error=1.)
                if alt>=.5*target:
                    d[:alt]=out[:alt]
                    end=alt
            assert end>0,(k,target,len(src))
            src = d[:end].copy()
        result = np.empty_like(src)
        if len(src):mo.optimize_vertex_cache(result,src,vertex_count=len(x))
        yield result

def part(name,faces,uvs,w,counts,proxy=None,kind='skin',tuck=None):
    (vi,ti),indices = unroll(faces)
    weights = normalize(w)
    def convert(pose):
        x = pose.fit(proxy.fit(pose.p) if proxy else pose.p,weights)
        if tuck is not None:
            # Extend the skin beneath the collar, keeping the cut edge
            # behind the garment as the head turns and the clavicle tilts.
            x[tuck,1] -= .009
            x[tuck,2] = .02+.935*(x[tuck,2]-.02)
            x[tuck,0] *= .966
        if name=='male_worksuit01-bottom':
            # Pull the canvas suspenders outside the T-shirt, including the
            # turns atop the shoulders. They otherwise fight at a few sizes.
            lift = rig.smooth((x[:,1]-1.185)/.14)*.0048
            x[:,2] += np.tanh(x[:,2]*34)*lift
            x[:,1] += rig.smooth((x[:,1]-1.425)/.07)*lift
        if kind=='boot':
            # Preserve the height of the cuff while seating the sole.
            x[:,1] -= x[:,1].min()*(1-rig.smooth(x[:,1]/.19))
        return x
    x = convert(poses['rest'])
    n = (continuous_skin()[0] if proxy is None else normals(x,faces[:,:,0]))[vi]
    uv = uvs[ti].copy()
    if kind=='head':
        uv = (uv-[.635,.145])/[.365,.68]
        assert uv.min()>=0 and uv.max()<=1
    lock = np.uint8(seams[vi]) if proxy is None else None
    # The two far levels share the continuous silhouettes from distant.js.
    if kind in ['boot','cloth','hands','skin']:assert not any(counts[3:])
    tri = list(lods(indices,x[vi],n,uv,weights[vi],counts,lock))
    lining = np.zeros(len(vi),bool)
    # Give the upper collar and placket a dark inner face. A flat cap
    # at the base of the neck cannot close a curved neckline at eye level.
    if kind=='cloth' and not name.endswith('-bottom'):
        remap = {}
        patches = []
        for level in (0,1):
            surface = tri[level].reshape(-1,3)
            xyz = x[vi[surface]]
            upper = (xyz[:,:,1].max(1)>1.392)&(np.abs(xyz[:,:,0]).min(1)<.133)
            inner = surface[upper,::-1].ravel()
            patches.append([len(vi)+remap.setdefault(j,len(remap)) for j in inner])
        rows = np.array(list(remap),np.int32)
        vi = np.r_[vi,vi[rows]]
        n = np.concatenate((n,-n[rows]))
        uv = np.concatenate((uv,uv[rows]))
        lining = np.r_[lining,np.ones(len(rows),bool)]
        for level,patch in enumerate(patches):
            tri[level] = np.r_[tri[level],np.array(patch,np.uint32)]
    # One fan per sleeve. The interior uses separate normals, dye and UVs.
    extras = cuffs(faces,x) if kind=='cloth' else []
    for i,(rows,edges) in enumerate(extras):
        first = len(vi)
        vi = np.r_[vi,rows,len(x)+i]
        n = np.concatenate((n,np.tile([0.,-1.,0.],(len(rows)+1,1))))
        uv = np.concatenate((uv,np.tile(uv[0],(len(rows)+1,1))))
        lining = np.r_[lining,np.ones(len(rows)+1,bool)]
        fan = np.column_stack((edges,np.full(len(edges),len(rows))))+first
        for level in (0,1):
            tri[level] = np.r_[tri[level],fan.ravel()]
    def extend(v,offset=0):
        if not extras:return v
        return np.concatenate((v,[v[rows].mean(axis=0)+offset for rows,_ in extras]))
    def recess(v):
        return extend(v,np.array([0,.012,0]))
    plain = x
    x = recess(x)
    keys,inv = np.unique(np.concatenate(tri),return_inverse=True)
    vi = vi[keys]
    attrs = {'n':len(keys),'sizes':[len(t) for t in tri]}
    assert len(keys)<65535
    attrs['index'] = write(np.array(inv,'<u2'))
    attrs['p'] = write(np.round(x[vi]*16384).astype('<i2'))
    attrs['uv'] = write(np.round(np.clip(uv[keys],0,1)*65535).astype('<u2'))
    attrs['norm'] = write(np.round(n[keys]*127).astype('i1'))
    ao = np.full(len(vi),23,np.uint8)
    outside = ~lining[keys]
    if proxy is None and kind!='mouth':
        _,ao,fade = continuous_skin()
        ao = ao[vi]
        if kind=='head' or (kind=='skin' and np.any(fade[vi]<255)):
            attrs['collar'] = write(fade[vi])
    else:
        ao[outside] = occlusion(plain,n[keys[outside]],faces[:,:,0],vi[outside],kind)
    attrs['ao'] = write(ao)
    final_weights = rig.lip_weights() if kind in ['head','mouth'] else weights
    bones,wt = rig.pairs(extend(final_weights)[vi])
    attrs['skin'] = write(np.column_stack((bones,np.round(wt[:,1]*255))).astype('u1'))
    morphs = {}
    for channel,pose in poses.items():
        if channel=='rest':continue
        if kind in ['head','hair','eyes','teeth','brow','mouth','hat'] and channel in ['mass','lean','athletic']:continue
        if kind in ['boot','cloth','hands'] and channel in ['snarl','blink','faceA','faceB','square','round','cheeks','hollow']:continue
        if channel=='blink' and kind!='head':continue
        if channel=='snarl' and kind in ['hair','hat','eyes','teeth']:continue
        delta = recess(convert(pose))[vi]-x[vi]
        # The neck and cheek share vertices along a UV seam. Both sides
        # must receive identical head motion, regardless of build.
        if channel in ['lean','mass','athletic']:
            delta *= rig.smooth((1.518-x[vi,1:2])/.062)
        if channel in ['faceA','faceB','snarl','hollow','cheeks','round','square']:
            delta *= rig.smooth((x[vi,1:2]-1.472)/.044)
        if kind=='head' and channel in ['blink','snarl']:
            delta[continuous_skin()[2][vi]==0] = 0
        peak = np.max(abs(delta))
        if peak<.00023:continue
        scale = 127/peak
        morphs[channel] = [write(np.round(delta*scale).astype('i1')),round(1/scale,9)]
    attrs['morphs'] = morphs
    parts[name] = attrs
    print('%-21s %5d  %s'%(name,len(keys),[len(t)//3 for t in tri]),flush=True)

def rigged(folder,name,kind,counts):
    q = Proxy(folder,name)
    w = normalize(q.transfer(rig.W))
    if kind in ['eyes','hair','brow','hat']:
        w[:] = 0
        w[:,2] = 1
    if kind=='cloth':
        w[:,1] += w[:,2]+w[:,15]
        w[:,[2,15]]=0
    part(name,q.faces,q.uv,w,counts,q,kind)
    return q

def islands_for_mesh():
    tc = body_faces[:,:,1]
    graph = coo_matrix((np.ones(tc.size),(tc.ravel(),np.roll(tc,1,axis=1).ravel())),shape=(len(body_uv),)*2)
    components,ids = connected_components(graph,directed=False)
    return ids[tc[:,0]]

islands = islands_for_mesh()

def meshes():
    assert sum(islands==0)==6232 and sum(islands==2)==7876
    def skin(name,mask,counts,kind):
        part(name,body_faces[mask],body_uv,rig.W,counts,kind=kind)
    skin('head',islands==0,[6232,1610,446,116,40],'head')
    skin('mouth',islands==1,[650,140,24,0,0],'mouth')
    skin('hands',np.isin(islands,[4,7]),[3120,746,198,0,0],'hands')
    rigged('eyes','low-poly','eyes',[172,160,82,0,0])
    rigged('teeth','teeth_base','teeth',[4510,750,0,0,0])
    for name in brows:
        rigged('eyebrows',name,'brow',[192,86,24,0,0])
    for name in hair:rigged('hair',name,'hair',[3660,927,237,70,0])
    rigged('clothes','fedora01','hat',[1244,416,150,48,20])
    for name in boots:rigged('clothes',name,'boot',[2330,592,130,0,0])
    ankle = Proxy('clothes','shoes02')
    pos = poses['rest'].fit(rig.neutral,rig.W)
    arm = rig.W[:,9:15].sum(1)
    leg = ((rig.W[:,3:9].sum(1)>.1)|((arm<.2)&(pos[:,1]<1.02)))
    for name in outfits:
        garment = Proxy('clothes',name)
        w = normalize(garment.transfer(rig.W))
        w[:,1] += w[:,2]+w[:,15]
        w[:,[2,15]] = 0
        # Split on connected components, never a horizontal colour line.
        # Suspenders, sleeves and untucked hems keep their real outlines.
        ids = garment.faces[:,:,0]
        mesh = coo_matrix((np.ones(ids.size),(ids.ravel(),np.roll(ids,1,axis=1).ravel())),shape=(len(w),)*2)
        count,components = connected_components(mesh,directed=False)
        dressed = poses['rest'].fit(garment.fit(rig.neutral),w)
        fabric.cut(name,garment,dressed,w)
        lower = [dressed[components==i,1].min()<.8 or dressed[components==i,1].max()<1.02 for i in range(count)]
        belt = np.array(lower)[components[ids[:,0]]]
        assert np.any(belt) and not np.all(belt)
        part(name,garment.faces[~belt],garment.uv,w,[3700,1290,513,0,0],garment,'cloth')
        part(name+'-bottom',garment.faces[belt],garment.uv,w,[2900,1020,371,0,0],garment,'cloth')
        exposed = ~(garment.covered|ankle.covered)
        # Sit the last loop of skin just inside the hem. Hidden shoulders
        # must stay hidden even at full shoulder flexion.
        sleeve = dressed[w[:,12:15].sum(1)>.85,1].min()
        exposed[(arm>.24)&(pos[:,1]>sleeve+.03)]=False
        visible = lambda m: (islands==2)&(exposed&m)[body_faces[:,:,0]].any(1)
        shoulders = visible(~leg)
        neck = np.zeros(len(pos),bool)
        neck[body_faces[shoulders,:,0]] = True
        ring = (islands==2)&(neck & (pos[:,1]>1.402) & (abs(pos[:,0])<.135))[body_faces[:,:,0]].any(1)
        part(name+'-skin',body_faces[shoulders|ring],body_uv,rig.W,[2180,745,238,0,0],tuck=~neck)
        if visible(leg).any():
            skin(name+'-legs',visible(leg),[1670,638,234,0,0],'skin')

def main():
    meshes()
    tex = atlas(dest)
    injuries(dest)
    header = json.dumps({'parts':parts,'tex':tex},separators=(',',':')).encode('utf8')
    if len(header)%2:header+=b' '
    payload = struct.pack('<I',len(header))+header+blob
    encoded = zlib.compress(payload,level=9,wbits=-15)
    (dest/'cast.bin').write_bytes(encoded)
    print('Geometry',len(payload),'->',len(encoded))
    manifest = {
        'license':'CC0-1.0','source':inputs,
        'sha256':{file:hashlib.sha256((root/file).read_bytes()).hexdigest() for file in inputs},
        'system.zip':sorted(used)}
    Path('tools/actors/sources.json').write_text(json.dumps(manifest,indent=2,sort_keys=True)+'\n')
if __name__=='__main__':main()
