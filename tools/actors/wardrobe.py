outfits = ['male_casualsuit02','male_casualsuit03','male_casualsuit04','male_casualsuit05','male_casualsuit06','male_worksuit01','male_elegantsuit01','female_casualsuit01','female_casualsuit02','female_sportsuit01','female_elegantsuit01']
boots = ['shoes01','shoes02','shoes03','shoes05','shoes06']
hair = ['short01','short02','short03','short04','bob01','bob02','afro01','ponytail01','long01','braid01']
brows = ['eyebrow001','eyebrow004','eyebrow009']
import numpy as np
import fabric
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, distance_transform_edt
from source import body_faces, body_uv, Proxy, material

# Both sheets have a border around every tile, so bilinear filtering and
# the first levels of mipmaps never fetch a neighbouring face or outfit.
def enhance(im,r=1.8,p=100):
    return im.filter(ImageFilter.UnsharpMask(r,p,2))

def pixels(data):
    return Image.fromarray(np.uint8(np.clip(data,0,255)))

def cloth(im,name):
    im = enhance(im)
    a = np.asarray(im,dtype=float)[:,:,:3]
    r,g,b = a.transpose(2,0,1)
    grey = .27*r+.52*g+.21*b
    # Retain stitching, printed stripes and pocket seams in the neutral
    # fabric, remove the stock orange emblem and use the game dyes.
    if name in ['male_casualsuit02','male_casualsuit04','male_casualsuit06',
                'female_casualsuit01','female_casualsuit02','female_sportsuit01']:
        y,x = np.indices(grey.shape)
        if name.startswith('female'):cx,cy,radius=.783,.233,.088
        elif name=='male_casualsuit06':cx,cy,radius=.531,.175,.112
        else:cx,cy,radius=.558,.174,.072
        replace = ((r-b>23)&(r>80))|(((x/660-cx)**2+(y/660-cy)**2)<radius**2)
        if name=='male_casualsuit06':replace |= ((x/660-.23)**2+(y/660-.155)**2)<.06**2
        grey[replace] = grey[tuple(i[replace] for i in distance_transform_edt(replace,return_indices=True,return_distances=False))]
        grey[replace] = gaussian_filter(grey,6)[replace]
    if name=='male_elegantsuit01':
        grey = np.interp(grey,[0,15,34,44,65,100,255],[18,62,147,217,227,238,255])
    elif name=='male_casualsuit05':
        # Waxed work jacket with plaid panels
        grey = np.interp(grey,[0,12,31,62,90,164,255],[25,78,162,200,206,227,255])
    elif name in ['male_casualsuit03','female_elegantsuit01']:
        grey = np.interp(grey,[0,25,55,90,140,255],[12,69,152,211,230,255])
    elif name=='male_casualsuit06':
        grey = np.where((b-r>9)&(y>271),grey*1.92,grey*1.04)
    elif name=='male_worksuit01':
        grey = grey*1.36
    elif name=='female_sportsuit01':
        grey = grey*np.where(grey<67,3.5,2.18)
    else:
        grey = (grey-85)*1.59+191
    y,x = np.indices(grey.shape)
    weave = 3*np.sin(x*2.2+y*2.25)+2*np.cos(y*2.8)+np.random.default_rng(62).normal(0,3,x.shape)
    fold = np.sin(x*.093+1.6*np.cos(y*.034+x*.011))+np.cos(1.25+y*.081-x*.016*np.sin(.024*y))
    weather = np.random.default_rng(90).normal(0,1,x.shape)
    mottling = gaussian_filter(weather,8)*134+gaussian_filter(weather,2)*42
    # Worn fabric retains local contrast and a fine raised weave after dyeing.
    grey = fabric.finish(name,grey)
    bevel = grey-gaussian_filter(grey,1.4)
    return pixels(grey*.908+weave+6.1*fold+mottling+bevel*.23).convert('RGBA')

def groom(im,name):
    a = np.array(im,dtype=float)
    light = a[:,:,:3].mean(2)
    mask = a[:,:,3]
    high = np.percentile(light[mask>=72],94)
    # Strand cards use alpha test. Dilate the root opacity for mipmaps.
    value = (light/(high+1))**.74*202
    a[:,:,:3] = value[:,:,None]
    a[:,:,3] = mask*(1.04 if name in brows else 1.39)
    return pixels(a)

def body():
    # Only pack skin exposed by the wardrobe. The playable rig has no
    # unclothed torso or feet. Face charts occupy a separate texture.
    size = 672
    uv = body_uv[body_faces[:,:,1]].copy()
    uv[:,:,1] = 1-uv[:,:,1]
    q = Proxy('clothes','female_casualsuit02')
    show = ~(q.covered|Proxy('clothes','shoes02').covered)
    show = show[body_faces[:,:,0]].any(1)
    mask = Image.new('L',(size,size))
    draw = ImageDraw.Draw(mask)
    for coords in (uv[show]*size).astype(int):
        if coords[:,0].min()>.636*size and coords[:,1].max()<.86*size:continue
        draw.polygon(coords.flatten().tolist(),fill=255)
    patch = material('skins','young_caucasian_male').resize((size,size),Image.Resampling.LANCZOS)
    patch = enhance(patch)
    base = Image.new('RGBA',patch.size,(219,176,148))
    base.paste(patch,(0,0),mask.filter(ImageFilter.MaxFilter(9)))
    return base

def atlas(dest):
    canvas = Image.new('RGBA',(4096,4096),(65,53,44,255))
    tiles = {}
    def place(key,im,x,y,w,h):
        pad = 6
        w,h = w-pad*2,h-pad*2
        if im.size!=(w,h):im=im.resize((w,h),Image.Resampling.LANCZOS)
        img = np.pad(np.asarray(im.convert('RGBA')),((pad,pad),(pad,pad),(0,0)),mode='edge')
        canvas.paste(Image.fromarray(img),(x,y))
        tiles[key] = [x+pad,4096-y-pad-h,w,h]
    faces = [age+'_'+profile+'_'+frame
             for frame in ['male','female']
             for age in ['young','middleage','old']
             for profile in ['caucasian','african','asian']]
    shade,neck = {},{}
    for i,name in enumerate(faces):
        im = material('skins',name)
        w,h = im.size
        # Sample the underside of the chin in the source texture. Share a
        # neutral arms/legs page while matching each face at the collar.
        shade[name] = np.asarray(im.crop((int(.919*w),int(.513*h),int(.948*w),int(.536*h)))).mean((0,1))[:3]
        # Average both sides of the lower jaw just inside the face chart.
        # Compare this to the shared neck patch in linear colour.
        jaw = np.asarray(im.crop((int(.951*w),int(.443*h),int(.977*w),int(.55*h)))).mean((0,1))[:3]
        if '_african_' in name:jaw *= [.95,1.082,1.13]
        neck[name] = jaw
        if name=='young_caucasian_male':
            upper = np.asarray(im.crop((int(.349*w),int(.054*h),int(.419*w),int(.068*h)))).mean((0,1))[:3]
        face = im.crop((round(.635*w),round(.175*h),w,round(.855*h)))
        face = enhance(face.resize((436,852),Image.Resampling.LANCZOS),2.6,125)
        # Keep deep complexions readable in mixed warm and blue lighting.
        # Remove some baked-in red from the source cheek highlights.
        if '_african_' in name:
            face = pixels(np.asarray(face)*[.95,1.082,1.13,1.])
        place(name,face,(i%9)*448,(i//9)*864,448,864)
    for i,name in enumerate(outfits+['body']):
        im = body() if name=='body' else cloth(material('clothes',name).resize((660,660),Image.Resampling.LANCZOS),name)
        place(name,im,(i%6)*672,1728+(i//6)*672,672,672)
    for i,name in enumerate(hair+boots+['fedora01','teeth_base','ice_eye','brown_eye','blue_eye']):
        if name in hair:
            im = groom(enhance(material('hair',name).resize((388,388),Image.Resampling.LANCZOS)),name)
        elif name.endswith('_eye'):
            im = material('eyes','materials',name+'.png')
            # A soft lacrimal shadow and bright pinprick on the cornea.
            im = enhance(im,2.2,96)
            im.putalpha(255)
        elif name=='teeth_base':
            im = material('teeth',name)
            im.putalpha(255)
        else:
            im = material('clothes',name)
            if name=='shoes03':im = pixels(np.asarray(im)*[1.95,1.95,1.95,1])
        place(name,im,(i%10)*400,3072+(i//10)*400,400,400)
    for i,name in enumerate(brows):
        place(name,groom(material('eyebrows',name),name),i*224,3872,224,224)
    place('blank',Image.new('RGB',(32,32),'white'),672,3872,224,224)
    from trim import trimmings
    trimmings(place)
    canvas.save(dest/'wardrobe.webp',quality=91,method=5)
    reference = shade['young_caucasian_male']
    tiles['skinTint'] = {k:np.round(((rgb+14)/(reference+14))**2.4,4).tolist() for k,rgb in shade.items()}
    tiles['neckTint'] = {k:np.round(((rgb+14)/(upper+14))**2.4,4).tolist() for k,rgb in neck.items()}
    return tiles

from scars import injuries
