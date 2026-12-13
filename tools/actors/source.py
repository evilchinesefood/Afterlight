"""Read CC0 MakeHuman data, without requiring MakeHuman or Blender at runtime."""
import hashlib
import io
import json
import os
from pathlib import Path
import re
from urllib.request import urlopen
import zipfile
import numpy as np
from PIL import Image

root = Path(os.environ.get('HUMAN_SOURCES', '.cache/human'))
root.mkdir(exist_ok=True, parents=True)
version = 'a8bc2d54ff0ac92e78ff71431b1023eda42bf482'
repo = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/' + version + '/makehuman/data/'
system = 'https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip'
inputs = {}
manifest = Path(__file__).with_name('sources.json')
pinned = json.loads(manifest.read_text())['sha256']

def source(file, relative=None):
    url = repo + relative if relative else system
    inputs[file] = url
    out = root / file
    if not out.exists():
        out.parent.mkdir(exist_ok=True, parents=True)
        print('Getting', relative or file, flush=True)
        with urlopen(url, timeout=120) as src:
            out.write_bytes(src.read())
    digest = hashlib.sha256(out.read_bytes()).hexdigest()
    if digest != pinned[file]:
        raise ValueError(f'Unexpected source checksum for {file}. Inspect the download before rebaking.')
    return out

archive = zipfile.ZipFile(source('system.zip'))
used = set()

def read(file):
    used.add(file)
    return archive.read(file)

def material(folder, name, pattern=None):
    if pattern is None:
        candidates = [f for f in archive.namelist() if f.startswith(folder+'/'+name+'/') and f.endswith('.mhmat')]
        mat = read(candidates[0]).decode()
        assert 'CC0' in mat
        texture = re.search(r'diffuseTexture\s+(\S+)', mat)[1]
    else:
        texture = pattern
    return Image.open(io.BytesIO(read(folder+'/'+name+'/'+texture))).convert('RGBA')

def obj(txt, main=False):
    verts, tex, poly, groups = [],[],[],{}
    grp = 'body'
    for line in txt.splitlines():
        t = line.split()
        if not t: continue
        if t[0]=='v': verts.append(t[1:4])
        if t[0]=='vt': tex.append(t[1:3])
        if t[0]=='g': grp=t[1]
        if t[0]!='f': continue
        v = [[int(x)-1 for x in item.split('/')[:2]] for item in t[1:]]
        if main and grp!='body':
            groups.setdefault(grp, set()).update(a[0] for a in v)
            continue
        for i in range(1,len(v)-1):
            poly.append([v[0],v[i],v[i+1]])
    return np.array(verts,float),np.array(tex,float),np.array(poly,int),{n:list(sorted(s)) for n,s in groups.items()}

base, body_uv, body_faces, groups = obj(source('base.obj','3dobjs/base.obj').read_text(),True)

def morph(name, group='macros'):
    section = {'macros':'macrodetails', 'builds':'macrodetails', 'shapes':'head',
               'expressions':'expression/units/caucasian'}[group]
    path = source(group+'/'+name+'.target','targets/'+section+'/'+name+'.target')
    arr = np.loadtxt(path)
    shape = np.zeros_like(base)
    if arr.size: shape[arr[:,0].astype(int)] = arr[:,1:]
    return shape

def index(key):
    part = key.split('.')[0]
    offset = 3 if key.endswith('.L') else 0
    for prefix,i in [('upperleg',3),('lowerleg',4),('foot',5),('toe',5),('upperarm',9),
                     ('lowerarm',10),('wrist',11),('metacarpal',11),('finger',11)]:
        if part.startswith(prefix):return i+offset
    if part.startswith(('pelvis','spine04','spine05','root')):return 0
    if part.startswith(('spine','shoulder','breast','clavicle','neck')):return 1
    if part.startswith(('jaw','tongue')):return 15
    return 2

def weights():
    w = np.zeros((len(base),16))
    data = json.loads(source('rigs/default_weights.mhw','rigs/default_weights.mhw').read_text())
    assert data['license']=='CC0'
    for name,pairs in data['weights'].items():
        j = index(name)
        for i,n in pairs: w[i,j] += n
    return normalize(w)

def normalize(w):
    w = np.maximum(0,w)
    return w / np.maximum(1e-9,w.sum(1,keepdims=True))

class Proxy:
    """A .mhclo is a barycentric fit to a body, with a per-axis distance offset."""
    def __init__(self,folder,name):
        stem = folder+'/'+name+'/'+name
        txt = read(stem+'.mhclo').decode()
        assert 'CC0' in txt
        file = re.search(r'(?m)^obj_file\s+(\S+)', txt)
        xyz,self.uv,self.faces,_ = obj(read(folder+'/'+name+'/'+file[1] if file else stem+'.obj').decode())
        refs = []
        self.scale = []
        self.covered = np.zeros(len(base),bool)
        mode = ''
        for line in txt.splitlines():
            parts = line.partition('#')[0].split()
            if not parts:continue
            key = parts[0]
            if not key[0].isdigit():
                if key in ['verts','weights','delete_verts']:mode = key
                if key in ['x_scale','y_scale','z_scale']:
                    self.scale.append(('xyz'.index(key[0]),int(parts[1]),int(parts[2]),float(parts[3])))
                continue
            if mode=='verts':
                if len(parts)==1:parts=parts*3+[1,0,0,0,0,0]
                if len(parts)==6:parts += [0,0,0]
                refs.append(parts)
            if mode=='delete_verts':
                for m in re.finditer(r'(\d+)(?:\s*-\s*(\d+))?',line.partition('#')[0]):
                    self.covered[int(m[1]):int(m[2] or m[1])+1] = True
        t = np.asarray(refs,float)
        assert len(t)==len(xyz),(stem,len(t),len(xyz))
        self.ids = t[:,:3].astype(int)
        self.weights,self.offsets = t[:,3:6],t[:,6:9]

    def transfer(self,w):
        return (w[self.ids]*self.weights[...,None]).sum(1)

    def fit(self,p):
        scale = np.ones(3)
        for j,a,b,dist in self.scale:
            scale[j] = abs(p[a,j]-p[b,j])/dist
        return self.transfer(p) + self.offsets*scale
