"""Original procedural texture layers, painted in the bind-pose UV coordinates.

The head sheets wrap around the stock face UVs. The fabric sheet uses a
different, seamless body projection across sleeves, straps and seams.
"""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import map_coordinates

def sat(a):
    return np.clip(a,0,1)

def layer(width,height,seed):
    rand = np.random.default_rng(seed)
    y,x = np.mgrid[:height,:width].astype(np.float32)
    def noise(step):
        grid = rand.normal(0.,1.,(round(height/step)+5,round(width/step)+5)).astype(np.float32)
        return map_coordinates(grid,[y/step+2,x/step+2],order=1)
    n0,n1,n2,n3,n4 = [noise(step) for step in (1,2.5,6,14,43)]
    fbm = (n0*.48+n1*.7+n2*.86+n3+n4*1.25)*.56
    xx,yy = x+n2*1.7+n3*1.9,y+n1*.5+n2*2.1+n3
    final = np.zeros((height,width,3),np.float32)
    alpha = np.zeros((height,width),np.float32)
    def paint(color,opacity,texture=1):
        a = sat(opacity).astype(np.float32)
        alpha[:] += a*(1-alpha)
        final[:] *= (1-a)[:,:,None]
        rgb = (a*texture)[:,:,None]*np.asarray(color,np.float32)
        final[:] += rgb
    def haze(x1,y1,w,h,power):
        return np.exp(-(((xx-x1)/w)**2+((yy-y1)/h)**2))*power
    def stain(cx,cy,w,h,angle=0,tear=False):
        u,v=np.cos(angle),np.sin(angle)
        horizontal = (xx-cx)*u+(yy-cy)*v
        vertical = (xx-cx)*-v+(yy-cy)*u
        r = ((horizontal/w)**2+(vertical/h)**2)**.5
        rough = (n0*.11+n1*.14+n2*.15+n3*.16)
        dist = r+rough
        if tear:
            # Tear edges, dark underlayer and threads bridging the gap.
            # Fray along both sides, interrupt the welt with dark threads,
            # and let the exposed underlayer catch the light on one lip.
            dist = .55*dist+.45*r+.08*n4
            paint((51,29,21),1.72-dist,.79+n2*.32+fbm*.28)
            fibres = np.sin(horizontal*1.64+n1*.7)
            paint((172,142,112),(.74-abs(dist-1.07)*4)*(.64+.54*fibres),.89+rough*.43)
            paint((34,21,19),(1.02-dist)*5,.68+rough*.3)
            paint((111,49,38),(.67-dist)*3,.83+rough*.59)
            thread = np.sin(horizontal*1.29+np.sin(vertical*.25)*.17+n3*.3)
            paint((225,186,145),sat(1.18-r)*sat((thread-.83)*6)*sat(.63+n3*.36))
            paint((177,132,117),sat(.78-dist)*sat((n0+.4*n2-.79)*.51))
        else:
            # Discoloured margins, torn tissue, a black centre and small
            # moist highlights, each one on a different spatial frequency.
            paint((84,38,46),sat(2.35-dist)*.62,1+fbm*.23)
            paint((126,65,55),sat(1.46-dist)*1.72,1+fbm*.27)
            paint((198,143,111),(.55-abs(dist-1.1)*2.67),1+rough*.42)
            paint((48,7,14),(1.06-dist)*7,.72+n3*.25)
            paint((149,21,20),sat((.96-dist)*3),1+fbm*.37+n1*.32+n0*.36)
            paint((31,5,8),(.73-dist)*2.6,1+fbm*.25)
            paint((244,146,127),sat(1-dist)*sat((n0+n1+n2*.2-1.53)*.87),1)
    def blood(pools):
        # Work in pixels so spatters and narrow runs survive downsampling.
        mask = Image.new('L',(width,height))
        draw = ImageDraw.Draw(mask)
        for cx,cy,rx,ry,amount in pools:
            for j in range(amount):
                a,b=rand.normal(size=2)
                px,py=cx+a*rx,cy+b*ry
                size = .45+rand.pareto(2.2)*1.28
                size = min(size,7)
                draw.ellipse((px-size,py-size,px+size,py+size*1.27),fill=int(rand.uniform(104,255)))
            for j in range(max(1,amount//40)):
                px,py=cx+rand.normal()*rx*.43,cy
                scale = rand.uniform(2,6)
                for s in range(int(rand.integers(6,46))):
                    r=max(1,scale-s*.13)
                    vx=px+rand.normal()*1.4
                    vy=py+rand.uniform(2,4)
                    draw.line((px,py,vx,vy),fill=int(rand.uniform(133,230)),width=round(r))
                    px,py=vx,vy
                draw.ellipse((px-1,py-1,px+2,py+3),fill=218)
        m = np.asarray(mask,dtype=np.float32)/255
        shadow = np.asarray(mask.filter(ImageFilter.GaussianBlur(2)),np.float32)/255
        paint((58,15,12),shadow*1.7,.85+fbm*.38)
        paint((111,19,15),m*1.15,.91+fbm*.36+n0*.24)
    def veins():
        mask = Image.new('L',(width,height))
        draw = ImageDraw.Draw(mask)
        def vein(cx,cy,d,n):
            for i in range(n):
                d += rand.uniform(-.48,.48)
                t = rand.uniform(2,7)
                vx,vy = cx+t*np.sin(d),cy+t*np.cos(d)
                draw.line((cx,cy,vx,vy),fill=int(rand.uniform(92,221)),width=(2 if n-i>8 else 1))
                if i>=4 and i%6==0:vein(cx,cy,d+rand.choice([-1,1])*.93,min(8,n-i-2))
                cx,cy=vx,vy
        for sign in [-1,1]:
            for j in range(21):
                d = rand.uniform(-np.pi,np.pi)
                vein(256+sign*68,221,d,int(rand.integers(8,29)))
        m = np.asarray(mask.filter(ImageFilter.GaussianBlur(.65)),np.float32)/255
        paint((48,29,54),m*(.75+n1*.5))
    if height==512:
        # Orbital shadows, blotched capillaries, lividity and cracked lips.
        clouds = fbm*.28+.19*n3+.12*n4
        paint((58,53,38),.075+clouds*.41)
        paint((107,117,87),.061-clouds*.37)
        paint((48,29,31),sat((fbm-.85)*.81)*.49)
        paint((200,184,134),sat((n0+n1*.85+n2*.67-1.6)*.32))
        veins()
        for s in [-1,1]:
            cx = 256+s*66
            rot = [.72,1.04,.82,.71,.66,.98,.86,.95][seed%8]
            paint((58,32,44),haze(cx,227,59,45,rot),1+fbm*.35)
            paint((14,11,18),haze(cx,212,40,26,rot*1.12),1+fbm*.47)
            paint((81,50,36),haze(cx+s*14,254,34,11,.44),1+fbm*.47)
            paint((76,62,53),haze(cx+s*43,329,48,36,.72),1+fbm*.36)
            paint((52,31,32),haze(256+s*20,294,12,12,.83))
        paint((84,36,31),haze(256,363,104,41,.9),1+fbm*.46)
        paint((65,12,14),haze(256,353,86,21,1.3),.89+n1*.35+n0*.2)
        mark = [
            [(145,315,48,31,.54),(148,361,27,10,.78)],
            [(303,184,26,75,.71),(348,187,10,46,.69)],
            [(256,147,27,21,.5),(346,337,41,19,-.7)],
            [(180,223,36,33,0),(173,280,12,24,-.33)],
            [(351,277,39,32,.4),(127,435,22,55,.9)],
            [(307,349,55,18,-.36),(202,316,20,8,-.62)],
            [(298,250,9,89,.33),(327,245,6,53,.37),(352,241,4,40,.41)],
            [(127,173,29,58,.8),(145,336,26,12,.9),(279,399,22,15,-.7)]][seed%8]
        blood([(256,350,53,32,rand.integers(45,150))]+[(a,b,w,h,105) for a,b,w,h,_ in mark])
        for m in mark:stain(*m)
        fade = sat(np.minimum.reduce([x,y,width-1-x,height-1-y])/27)
        alpha *= fade
        final *= fade[:,:,None]
    else:
        # Clothing paint is in metres projected at 640 texels/metre.
        paint((61,46,33),.14+fbm*.17+n4*.16)
        paint((147,128,92),sat((-fbm-.34)*.39+n0*.1))
        paint((35,21,18),sat((fbm+n0*.52-.67)*.42))
        pools = [(rand.uniform(217,296),82,87,74,155),
                 (rand.choice([108,402]),465,75,101,148),
                 (rand.choice([116,398]),rand.uniform(216,292),42,67,99)]
        for j in range(seed%3+2):
            cx,cy=rand.uniform(153,360),rand.uniform(95,874)
            pools.append((cx,cy,57,81,82))
        for a,b,w,h,_ in pools:
            paint((78,18,15),haze(a,b,w*.75,h,.89)*(1+fbm*.65))
            paint((97,18,16),haze(a,b,w*.45,h,.66)*(1+fbm*.54),.8+fbm*.37)
        blood(pools)
        for i in range(1+seed%3):
            cx,cy=rand.uniform(149,361),rand.uniform(83,391)
            angle=rand.uniform(-.94,.94)
            for j in range(int(rand.integers(1,4))):
                stain(cx-j*9*np.sin(angle),cy+j*15*np.cos(angle),rand.uniform(25,70),rand.uniform(4,10),angle,True)
        # Additional bruises line up with an exposed forearm or knuckle.
        for j in range(3):
            sign = -1 if (j+seed)%2 else 1
            stain(256+sign*rand.uniform(96,141),[242,365,556][j],rand.uniform(8,23),rand.uniform(8,27),rand.uniform(-.6,.6))
        if seed%4==0:stain(256+rand.choice([-1,1])*66,704,34,13,-.23,True)
        if seed%4==2:stain(256-66,812,24,7,.4,True)
        if seed%4==3:stain(256+59,625,42,5,.9,True)
        if seed%4!=1:stain(256+rand.choice([-1,1])*152,rand.uniform(157,434),17,10,-.5,True)
    rgba = np.empty((height,width,4),np.float32)
    rgba[:,:,:3] = final/np.maximum(alpha[:,:,None],.01)
    rgba[:,:,3] = sat(alpha)*255
    # Flat 5-bit opacity keeps the lossless alpha plane small.
    rgba[:,:,3] = np.round(rgba[:,:,3]/8)*8
    return Image.fromarray(np.uint8(np.clip(rgba,0,255)))

def injuries(dest):
    canvas = Image.new('RGBA',(2048,2048))
    for i in range(8):
        canvas.paste(layer(512,512,104+i),(i%4*512,i//4*512))
    for i in range(4):
        canvas.paste(layer(512,1024,72+i),(i*512,1024))
    canvas.save(dest/'injuries.webp',quality=85,method=5)
