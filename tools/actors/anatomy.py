"""Convert the CC0 A-pose to a metre-based relaxed biped.

Every morph, including the fitted layers, is put through the same transform
from the source rig to the game bind pose. Never scale an arm around the
origin of the character. The segment ends have to meet in every morph.
"""
import numpy as np
from source import base, groups, morph, normalize, weights

SEXES = ['male','female']
FACES = ['african','asian','caucasian']
W = weights()

def adult(age='young',sexes=SEXES,faces=FACES):
    return base+np.mean([morph(a+'-'+s+'-'+age) for a in faces for s in sexes],axis=0)

def size(name):
    return np.mean([morph('universal-'+s+'-young-'+name,'builds') for s in SEXES],axis=0)

neutral = adult()
def unit(v):
    return v/np.linalg.norm(v)

def basis(y,z):
    y = unit(y)
    x = unit(np.cross(y,z))
    return np.array([x,y,np.cross(x,y)])

def smooth(x):
    t = np.clip(x,0,1)
    return t*t*(3-2*t)

def pairs(w):
    # Renormalise the two dominating weights for the runtime shader.
    bones = np.argsort(-w,axis=1,kind='stable')[:,:2]
    wt = normalize(np.take_along_axis(w,bones,axis=1))
    assert np.all(wt.sum(1)>.99)
    return bones,wt

def sparse(w):
    bones,wt = pairs(w)
    out = np.zeros_like(w)
    np.put_along_axis(out,bones,wt,axis=1)
    return out

class Pose:
    def __init__(self,p):
        self.p = p
        def joint(k):
            return p[groups['joint-'+k]].mean(0)
        hip = joint('pelvis')
        hip[2] = joint('l-upper-leg')[2]
        shoulder = joint('l-shoulder')
        self.hip = hip
        self.length = (1.407-.944)/(shoulder[1]-hip[1])
        self.frame = .18/shoulder[0]
        self.neck = joint('neck')
        self.skull = .24/(joint('head-2')[1]-self.neck[1])
        limbs = []
        # source pivot, new pivot, rotation and unit conversion
        for s,prefix in [(-1,'r-'),(1,'l-')]:
            j = lambda k:joint(prefix+k)
            a,b,c = j('upper-leg'),j('knee'),j('ankle')
            d,e,f = j('shoulder'),j('elbow'),j('hand')
            palm = j('finger-3-1')
            across = j('finger-2-1')-j('finger-5-1')
            def segment(idx,origin,tip,x,y,length,depth=.103,forward=(0,0,1)):
                scale = [depth,length/np.linalg.norm(origin-tip),depth]
                limbs.append((idx,origin,np.array([x*s,y,0.]),basis(origin-tip,forward)*np.array(scale)[:,None]))
            leg = 3 if s<0 else 6
            segment(leg,a,b,.099,.937,.435)
            segment(leg+1,b,c,.099,.502,.407)
            limbs.append((leg+2,c,np.array([s*.099,.095,0.]),np.diag([.103,.102,.101])))
            arm = leg+6
            # Bend axis from the relaxed elbow and the two rows of knuckles.
            segment(arm,d,e,.18,1.407,.3,.102,f-e)
            segment(arm+1,e,f,.18,1.107,.25,.098,unit(e-d)*-1+unit(across)*.5)
            segment(arm+2,f,palm,.18,.857,.094,.095,across)
        self.limbs = limbs

    def fit(self,points,w):
        p = points
        trunk = (p-self.hip)*[self.frame,self.length,.103]
        trunk[:,1] += .944
        # A separate skull scale keeps the head about one seventh of stature.
        skull = (p-self.neck)*self.skull + [0,1.5,.003]
        blend = smooth((p[:,1:2]-self.neck[1]+.75)/.8)
        out = (trunk+(skull-trunk)*blend)*w[:,[0,1,2,15]].sum(1,keepdims=True)
        for idx,origin,pivot,mat in self.limbs:
            i = w[:,idx]>0
            a = (p[i]-origin)@mat.T
            if idx in [11,14]:
                # Relax all four distal fingers into the palm. Leave the
                # opposable thumb and proximal metacarpals in place.
                s = -1 if idx==11 else 1
                curl = smooth((-a[:,1]-.086)/.102)*smooth((.068-a[:,2])/.033)
                a[:,0] -= s*.025*curl
                a[:,1] += .012*curl
                a[:,2] *= 1-.162*curl
            out[i] += (a+pivot)*w[i,idx:idx+1]
        return out

# Expressions are intentionally asymmetric. Profiles, age and build are
# independent of texture selection. Runtime stores only nonzero channels.
def lip_weights():
    # The source weights expect a separate facial rig. Project the actual
    # open-mouth action onto the game jaw hinge, including both inner lips.
    rest = Pose(neutral).fit(neutral,W)
    opening = neutral+morph('mouth-open','expressions')
    motion = Pose(opening).fit(opening,W)-rest
    dy = rest[:,1]-1.60
    dz = rest[:,2]-.057
    s,c = np.sin(.38),np.cos(.38)-1
    rise = c*dy-s*dz
    reach = s*dy+c*dz
    w = (motion[:,1]*rise+motion[:,2]*reach)/np.maximum(.00001,rise*rise+reach*reach)
    fit = np.clip(w,0,1)*smooth((1.603-rest[:,1])/.028)
    answer = W.copy()
    live = (rest[:,1]>1.5)&(W[:,2]+W[:,15]>.9)
    answer[live,15] = np.maximum(fit[live],W[live,15])
    answer[live,2] = 1-answer[live,15]
    return normalize(answer)

def shapes():
    grit = (morph('mouth-retraction','expressions')*.38+
            morph('mouth-elevation','expressions')*.45+
            morph('nose-left-elevation','expressions')*.65+
            morph('nose-right-elevation','expressions')*.33+
            morph('eyebrows-left-down','expressions')*.82+
            morph('eyebrows-right-down','expressions')*.47+
            morph('eye-right-opened-up','expressions')*.38+
            morph('eye-left-slit','expressions')*.28+
            morph('mouth-open','expressions')*.075)
    return {
        'rest':Pose(neutral),
        'frame':Pose(adult(sexes=['male'])),
        'mass':Pose(neutral+size('averagemuscle-maxweight')),
        'lean':Pose(neutral+size('minmuscle-minweight')),
        'athletic':Pose(neutral+size('maxmuscle-averageweight')),
        'old':Pose(adult(age='old')),
        'square':Pose(neutral+morph('head-square','shapes')),
        'round':Pose(neutral+morph('head-round','shapes')),
        'hollow':Pose(neutral+morph('head-fat-decr','shapes')),
        'cheeks':Pose(neutral+morph('head-fat-incr','shapes')),
        'faceA':Pose(adult(faces=FACES[:1])),
        'faceB':Pose(adult(faces=FACES[1:2])),
        'snarl':Pose(neutral+grit),
        'blink':Pose(neutral+morph('eye-right-closure','expressions')+morph('eye-left-closure','expressions'))}
