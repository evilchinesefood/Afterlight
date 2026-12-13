"""Sew hems and seams in 3D across UV islands. No runtime texture lookups."""
import numpy as np
from scipy.ndimage import distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

patterns = {}

def cut(name,garment,p,w):
    # Distance along the cloth to a physical opening, as distinct from a UV
    # seam. Cut and stitch across the collar, cuffs, waist and trouser hem.
    ids = garment.faces[:,:,0]
    e = np.stack((ids,np.roll(ids,1,axis=1)),axis=-1)
    e,count = np.unique(np.sort(e.reshape(-1,2),axis=1),axis=0,return_counts=True)
    lengths = np.linalg.norm(p[e[:,0]]-p[e[:,1]],axis=1)
    graph = coo_matrix((lengths,e.T),shape=(len(w),)*2).tocsr()
    edge = np.unique(e[count==1])
    d = dijkstra(graph,indices=edge,directed=False,min_only=True) if len(edge) else np.full(len(p),1.)
    arm = w[:,9:15].sum(1)
    attrs = np.column_stack((p,d.clip(max=.24),arm))
    uv = garment.uv[garment.faces[:,:,1]]
    patterns[name] = (uv,attrs[ids])

def raster(tex,size):
    uv,values = tex
    dim = size*2
    tri = (uv*[1,-1]+[0,1])*dim-.5
    lo = np.maximum(0,np.ceil(tri.min(1)).astype(int))
    hi = np.minimum(dim-1,np.floor(tri.max(1)).astype(int))
    span = np.maximum(0,hi-lo+1)
    total = np.prod(span,axis=1)
    dst = np.zeros((dim,dim,5),np.float32)
    valid = np.zeros((dim,dim),bool)
    for start in range(0,len(tri),96):
        sl = slice(start,start+96)
        ids = np.repeat(np.arange(len(tri))[sl],total[sl])
        i = np.arange(len(ids))-np.repeat(np.cumsum(total[sl])-total[sl],total[sl])
        x = i%span[ids,0]+lo[ids,0]
        y = i//span[ids,0]+lo[ids,1]
        a,b,c = np.moveaxis(tri[sl],1,0)
        u,v = (b-a).T
        s,t = (c-a).T
        area = u*t-s*v
        fac = np.divide(1,area,out=np.zeros_like(area),where=abs(area)>.001)
        px,py = (np.column_stack((x,y))-tri[ids,0]).T
        j = ids-start
        f = (px*t[j]-py*s[j])*fac[j]
        g = (py*u[j]-px*v[j])*fac[j]
        use = (f>=0)&(g>=0)&(f+g<=1)&(fac[j]!=0)
        x,y = x[use],y[use]
        bary = np.column_stack((1-f-g,f,g))[use]
        dst[y,x] = np.einsum('ij,ijk->ik',bary,values[ids[use]])
        valid[y,x] = True
    valid = valid.reshape(size,2,size,2).sum((1,3))
    img = dst.reshape(size,2,size,2,5).sum((1,3))/np.maximum(1,valid[:,:,None])
    near = distance_transform_edt(valid==0,return_indices=True,return_distances=False)
    return img[tuple(near)].transpose(2,0,1)

def finish(name,tex):
    x,y,z,d,arm = raster(patterns[name],len(tex))
    wave = np.sin
    def band(dist,width=.004):
        return np.exp(-(dist/width)**2)
    def sat(v):
        return np.clip(v,0,1)
    def ridge(t):
        return 19*band(t+.003,.003)-30*band(t,.0028)+12*band(t-.003,.0022)
    chest = sat((y-1.07)*6)*(1-arm)
    waist = band(y-1.013,.126)
    seams = sat(1-d*70)
    # Small radially varying creases and sweat at the throat, shoulder
    # blades and elbow. The depth of each wrinkle depends on tension.
    wash = 1-.195*band(y-1.267,.068)*band(abs(x)-.167,.053)-.096*chest*band(x,.083)
    wash -= .054*band(y-.11,.125)+.17*seams+.057*band(d-.012,.019)
    if name=='male_worksuit01':
        shirt = (y>1.095)&(tex>207)
        tex = np.where(shirt,np.minimum(tex,224),tex)
    welt = ridge(d-.016)+(.63+.23*wave(840*x+426*z+400*y))*ridge(d-.009)
    t = y+.045*wave(x*14+z*27)+.024*wave(y*23+x*4+z*7)
    s = (wave(t*153)+.47*wave(t*266+2.1)+.5*wave(t*435+x*23))
    creases = s*(3+6.1*waist+1.3*chest+6*band(y-.51,.061)+6.2*arm*band(y-1.124,.071))
    creases += 4*chest*wave(165*x-19*y+5*wave(11*z+5*y))
    piping = arm*sat((y-1.042)*16)
    if name in ('male_casualsuit06','male_casualsuit04','male_worksuit01','female_casualsuit01'):
        line = y-1.262+.094*abs(z)
        welt += piping*(ridge(line)+ridge(line+.021)-52*band(line+.011,.009))
        if name=='male_casualsuit06':
            lapel = (z>.058)*sat((y-1.305)*64)*(1-arm)
            welt += lapel*(ridge(abs(x)-.016)-24*band(x,.015))
            for height in [1.335,1.378,1.421]:
                r = np.hypot(x,y-height)
                welt += lapel*(54*band(r,.006)-73*band(r-.007,.002))
    elif name in ('male_casualsuit02','female_sportsuit01'):
        welt -= 54*sat((z+.026)*13)*arm*band(z-.044,.013)
    return wash*tex+welt+creases
