"""Original workwear swatches and insignia, drawn into the last atlas row."""
from io import BytesIO
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from scipy.ndimage import gaussian_filter

def trimmings(place):
    def font(size):
        tt = TTFont('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff')
        tt.flavor = None
        buf = BytesIO()
        tt.save(buf)
        return ImageFont.truetype(BytesIO(buf.getvalue()),size)
    rand = np.random.default_rng(911)
    w=212
    y,x=np.mgrid[:w,:w]
    grain = rand.normal(0,1,(w,w))
    cloth = 9*grain+np.cos(3*x)*7+np.sin(3*y+.4*x)*10
    weave = np.sin(x*.34+np.cos(y*.037)*1.28)*16+np.sin(y*.26-x*.21)*9
    neutral=(234,231,217)
    ink=(28,32,31)
    olive=(100,99,69)
    def swatch(tile,name,image,noise):
        fabric = np.asarray(image).astype(float)+noise[:,:,None]
        scuff = gaussian_filter(grain,3)*8+grain*.43
        scratch = np.minimum(1.,np.maximum(0.,scuff-.57))[:,:,None]
        fabric *= (1.-scratch*.38)
        place(name,Image.fromarray(np.clip(fabric,0,255).astype(np.uint8)),896+224*tile,3872,224,224)
    def square(color):return Image.new('RGB',(w,w),color)
    img=square((213,210,204))
    swatch(0,'twill',img,cloth+weave)
    img=square((188,186,181))
    swatch(1,'knit',img,cloth+np.sin(x*2*np.pi/14)*17+np.cos(x*2*np.pi/7)*14)
    img=square((224,224,222))
    d=ImageDraw.Draw(img)
    for i in range(98):
        u,v=rand.integers(0,w,size=2)
        d.line((u,v,u+rand.integers(-26,25),v+rand.integers(-20,22)),fill=(159,152,146))
    swatch(2,'enamel',img,grain*6)
    for i,(name,label,bg,fg) in enumerate([
            ('clinic','MEDIC',(39,91,93),neutral),
            ('patrol','SECURITY',(23,32,49),(238,203,122)),
            ('county','GH',(44,57,62),(246,187,85)),
            ('trail','RANGER',(50,71,48),neutral)]):
        img=square(bg)
        d=ImageDraw.Draw(img)
        d.rounded_rectangle((4,4,207,207),14,outline=fg,width=6)
        d.rounded_rectangle((16,16,195,195),7,outline=fg,width=2)
        if i==0:
            for a in np.arange(3)*np.pi/3:
                x1,y1 = np.cos(a)*49,np.sin(a)*49
                d.line((106+x1,78+y1,106-x1,78-y1),fill=fg,width=20)
            d.line((106,48,106,108),fill=bg,width=4)
        if i==1:
            d.polygon([(106,29),(157,51),(140,106),(106,132),(72,106),(55,51)],fg)
            d.polygon([(106,40),(148,56),(132,100),(106,118),(80,100),(64,56)],bg)
            d.text((106,75),'09',anchor='mm',font=font(44),fill=fg)
        if i==2:
            d.text((106,85),'GH',anchor='mm',font=font(126),fill=fg)
            label='TRANSIT'
        if i==3:
            for a,b in [(77,40),(133,49)]:
                for j in range(3):
                    d.polygon([(a,b+j*24),(a-23-j*4,b+j*24+32),(a+23+j*4,b+j*24+32)],fg)
        d.text((106,157),label,anchor='mm',font=font(39),fill=fg)
        swatch(3+i,name,img,cloth*.63)
    img=square((75,81,81))
    d=ImageDraw.Draw(img)
    for j in range(10):
        d.rounded_rectangle((11,26+j*16,200,37+j*16),5,fill=(21,22,20),outline=(110,108,107))
    d.ellipse((15,8,31,22),fill=(237,108,40))
    swatch(7,'radio',img,grain*6)
    img=square(ink)
    d=ImageDraw.Draw(img)
    for x1,x2,col in [(4,207,(211,174,57)),(28,183,neutral)]:
        d.rectangle((x1,0,x2,212),fill=col)
    for side in [10,201]:
        for j in range(0,w,8):
            d.line((side,j,side,j+4),fill=ink,width=2)
    swatch(8,'reflector',img,cloth*.79)
    img=square((181,177,159))
    d=ImageDraw.Draw(img)
    for i in range(0,212,6):
        d.line((0,i,212,i),fill=(149,145,126),width=2)
    for side in [11,201]:
        for j in range(0,w,9):d.line((side,j,side,j+5),fill=neutral,width=3)
    swatch(9,'webbing',img,cloth*.73)
    img=square((183,177,162))
    d=ImageDraw.Draw(img)
    for j in range(5):
        d.rectangle((0,j*44,212,j*44+7),fill=(68,65,60))
        d.line((0,j*44+9,211,j*44+9),fill=neutral,width=3)
    swatch(10,'ribs',img,cloth)
    img=square((201,183,143))
    d=ImageDraw.Draw(img)
    d.rectangle((3,3,208,208),outline=(39,44,51),width=6)
    d.text((106,67),'G . H . A .',anchor='mm',font=font(46),fill=ink)
    for j in range(28,183,6):d.line((j,114,j,179),fill=ink,width=int(rand.integers(1,6)))
    swatch(11,'badge',img,grain*8)
    img=square((188,184,178))
    d=ImageDraw.Draw(img)
    for i in range(20):
        y0=rand.integers(29,197)
        d.arc((-20,y0-18,260,y0+48),155,321,fill=(124,121,111),width=4)
        d.arc((-20,y0-16,259,y0+51),161,322,fill=(222,210,196),width=2)
    swatch(12,'folds',img,cloth*.7)
    # Sparse hairs above the lip and along the cheek, with a thick strand
    # bed under the jaw. These UVs follow the deformed face on both rigs.
    scale=3
    hair=Image.new('RGBA',(scale*w,scale*w),(58,52,46,0))
    d=ImageDraw.Draw(hair)
    sat=lambda t:max(0.,min(1.,t))
    for i in range(43000):
        cx,cy=rand.uniform(0,w,size=2)
        side=(cx/w-.5)*.228
        a=abs(side)
        y=.793+cy/w*.207
        edge=max(.935-.66*a,.916-.21*a+.006*sat((.033-a)*93) if a<.047 else .80)
        body=sat((y-edge+.005)*81)*sat((.104-a)*68)
        upper=sat(1-abs(y-.892-.23*a)*125)*sat((.037-a)*106)
        if rand.random()>.75*body+.92*upper:continue
        t=int(rand.uniform(61,210))
        alpha=int(rand.uniform(95,256))
        dx=np.sign(side)*(5 if upper>0 else -3.2)+rand.uniform(-2.2,2.2)
        dy=rand.uniform(1,3.3 if upper>0 else 6.9)
        d.line(tuple(scale*n for n in [cx,cy,cx+dx,cy+dy]),fill=(t,t-5,t-12,alpha),width=int(rand.integers(1,5)))
    place('bristles',hair,3808,3872,224,224)
