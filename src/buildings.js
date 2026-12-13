import * as T from 'three'

// Procedural block kit. One atlas holds the lettering, doors, posters and
// apartment interiors, so the little details share one batch per city chunk.
const shops = {
  'WESTERN ARMS': ['ARMS','#793322','#ffcc7e'],
  PHARMACY: ['DRUGS','#115651','#76ffe0'],
  'ORBIT DINER': ['DINER','#78242c','#ffaf74'],
  'NORTH BANK': ['BANK','#20393e','#fbd597'],
  MARKET: ['FOOD','#73421a','#ffdd82'],
  'AUTO PARTS': ['AUTO','#863e25','#ffe5a4'],
  'STAR HOTEL': ['HOTEL','#64232d','#ff9c6c'],
  'BLUE BIRD': ['BAR','#144b69','#8cd9ed'],
  HARDWARE: ['TOOLS','#944924','#fff2ad'],
  MEDICAL: ['MEDS','#194d4b','#84ffd2'],
  METRO: ['INN','#64332d','#efc492'],
  HAVEN: ['CLUB','#263638','#d7e9cc'],
  'QUICK STOP': ['MART','#16605c','#ffdd85'],
  'GOLDEN GATE': ['MOTEL','#6f3d1c','#ffdf74'],
  DEPOT: ['DEPOT','#294854','#ffd095'],
  VIDEOTAPE: ['VIDEO','#473535','#dfa8ac']
}
const seeded = seed => () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296)
const PI = Math.PI
let materials
// Glass, old damp streaks, emergency paint and footprints share a single
// transparent material. They never write depth or cast hard shadows.
function residue() {
  const r=seeded(46362), canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=1024
  const g=canvas.getContext('2d',{willReadFrequently:true})
  function dot(x,y,radius,color) {
    g.fillStyle=color;g.beginPath();g.arc(x,y,radius,0,2*PI);g.fill()
  }
  function local(i) {
    g.save();g.translate(i%4*512,Math.floor(i/4)*512)
    g.beginPath();g.rect(0,0,512,512);g.clip()
  }
  function rain(layer) {
    for(let i=0;i<800;i++){
      const x=r()*512,y=r()*512
      g.fillStyle=i%2===1?'#21242418':'#dae3dd20'
      g.fillRect(x,y,r()*3,r()**3*layer)
    }
  }
  function drops(x,y,color,n,scale) {
    for(let i=0;i<n;i++){
      dot(x+(r()-.5)*scale,y+(r()-.5)*scale,r()**3*.016*scale+.55,color)
    }
  }
  for(let k=0;k<4;k++){
    local(k)
    const tint=g.createLinearGradient(0,0,0,512)
    tint.addColorStop(0,'#19332e8c')
    tint.addColorStop(.22,'#94b6b34f')
    tint.addColorStop(.49,'#b6d5d638')
    tint.addColorStop(.51,'#b6d5d62f')
    tint.addColorStop(.75,'#6e8b881f')
    tint.addColorStop(1,'#32292066')
    g.fillStyle=tint;g.fillRect(0,0,512,512)
    for(let x of [0,512]){
      for(let i=0;i<170;i++){
        const s=r()*8
        dot(x+(r()-.5)*40,r()*512,s,'#61432d11')
        dot(r()*512,512-r()**2*44,s,'#6a543f1d')
      }
    }
    // Hairline cracks branching from a previous impact.
    if(k===1||k===3){
      function crack(x,y,a,count) {
        g.strokeStyle='#caf2ed85';g.lineWidth=1.4
        g.beginPath();g.moveTo(x,y)
        for(let t=0;t<count;t++){
          const length=16+r()*21
          a+=(r()-.5)*.73
          x+=Math.cos(a)*length;y+=Math.sin(a)*length
          g.lineTo(x,y)
          if(r()>.4){
            g.lineTo(x+Math.cos(a+.9)*14,y+Math.sin(a+.9)*14);g.moveTo(x,y)
          }
        }
        g.stroke()
      }
      let x=k===3?511:126,y=k===3?408:141
      for(let i=0;i<9;i++)crack(x,y,2*PI*(i+r())/9,2+r()*6)
      drops(x,y,'#b2c7c7a6',65,35)
    }
    if(k===2) {
      // A smeared print made of dry, granular pigment
      g.save();g.translate(284,276);g.rotate(.24)
      function stain(x,y,s,l){
        for(let i=0;i<500;i++) {
          let angle=r()*PI*2,mag=r()**.66
          dot(x+Math.cos(angle)*s*mag,y+Math.sin(angle)*l*mag+r()**12*38,r()*2,'#4d100b8b')
        }
      }
      stain(0,0,16,14);stain(-16,-3,7,10)
      for(let i=0;i<4;i++)stain(-15+i*10,-23-Math.sin(i)*4,3.8,13+Math.sin(i)*5)
      drops(0,0,'#55180eaa',86,140)
      g.restore()
    }
    rain(86);g.restore()
  }
  local(4)
  // Rain marks below window sills. Taper to transparent on both sides.
  for(let i=0;i<1380;i++){
    const x=r()*512
    const h=r()**3*(x<65||x>447?496:256)
    const drip=g.createLinearGradient(0,0,0,h)
    drip.addColorStop(0,'#16170f35');drip.addColorStop(1,'#23211300')
    g.fillStyle=drip
    g.fillRect(x,0,1+r()*6,h)
  }
  g.restore()
  local(5)
  for(let i=0;i<120;i++)dot(260+(r()-.5)*211,272+(r()-.5)*169,r()*66,'#3c0d0899')
  drops(260,260,'#571306D7',230,449)
  for(let i=0;i<150;i++){
    const x=r()*512,y=r()*512
    g.fillStyle='#56140c81';g.fillRect(x,y,r()*17,1+r()*4)
  }
  g.restore()
  for(let i=6;i<8;i++) {
    local(i)
    g.translate(256,263);g.rotate(-.065)
    const words=i===6?['RELAY','NORTH']:['STAY','AWAY']
    g.fillStyle=i===6?'#f8d991':'#951e13'
    g.textAlign='center';g.textBaseline='middle';g.font='900 184px Arial'
    for(let j=0;j<2;j++)g.fillText(words[j],0,-94+180*j,498)
    g.globalCompositeOperation='source-atop'
    for(let j=0;j<120;j++){
      g.fillStyle='#3415085e';g.fillRect(r()*512-256,r()*512-256,r()*23,2+r()*4)
    }
    g.globalCompositeOperation='destination-out'
    for(let j=0;j<850;j++){
      dot(r()*512-256,r()*512-256,r()*3,'#000')
    }
    g.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=2
  return new T.MeshBasicMaterial({map:tex,depthWrite:false,transparent:true,vertexColors:true})
}

function makeMaterials() {
  const loader = new T.TextureLoader()
  function weathered(file){
    function get(normal,ready){
      const tex = loader.load('buildings/'+file+(normal?'-normal':'')+'.jpg',ready)
      tex.wrapS=tex.wrapT=T.RepeatWrapping
      if (!normal) tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = 4
      return tex
    }
    const wall=new T.MeshLambertMaterial({map:get(false),normalScale:new T.Vector2(.76,.76),vertexColors:true})
    wall.userData.loadNormal=done=>get(true,done)
    return wall
  }
  const canvas = document.createElement('canvas'), rand=seeded(2910)
  canvas.width=canvas.height=2048
  const c = canvas.getContext('2d',{willReadFrequently:true})
  c.textBaseline='middle'; c.textAlign='center'
  function rect(x,y,w,h,col) {
    c.fillStyle=col; c.fillRect(x,y,w,h)
  }
  function line(x,y,X,Y,color,width=1) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.strokeStyle=color; c.lineWidth=width; c.stroke()
  }
  function print(str,x,y,font,color,width){
    c.fillStyle=color;c.font=font;c.fillText(str,x,y,width)
  }
  function wear(w,h,amount=1){
    const grad=c.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#09080c9e');grad.addColorStop(.15,'#35281f11')
    grad.addColorStop(.72,'#00000000');grad.addColorStop(1,'#291d1944')
    rect(0,0,w,h,grad)
    for(let n=0;n<w*.4*amount;n++) {
      rect(rand()*w,0,rand()*9+1,h*rand()**4,'rgba(22,12,10,0.07)')
      rect(rand()*w,rand()*h,rand()*7+1,rand()*3+1,'rgba(238,231,196,0.17)')
      rect(rand()*w,rand()*h,rand()*6+1,rand()*8+1,'rgba(15,17,14,0.28)')
    }
  }
  for (const [i,name] of Object.keys(shops).entries()){
    const [short,bg,fg] = shops[name]
    c.save()
    c.translate(0,i*128)
    rect(0,0,768,128,bg)
    const serif = [3,6,11,13].includes(i)
    const font=(serif?'bold 110px Georgia,serif':'900 106px Arial,sans-serif')
    for(const y of [7,12,116,121]) line(8,y,760,y,fg,2)
    for(const x of [10,758])line(x,7,x,121,fg,3)
    const sign=(str,x,y,sym=false) => {
      c.shadowColor=fg; c.shadowBlur=9
      print(str,x,y,sym?'bold 74px Arial':font,fg,sym?54:576)
      c.shadowBlur=0
    }
    print(name,387,73,font,'#120f0d',576)
    sign(name,384,68)
    for(const x of [57,711]) {
      if(short==='MEDS'||short==='DRUGS'){rect(x-27,55,54,18,fg);rect(x-9,37,18,54,fg)}
      else if(i%3===0)sign('★',x,66,true)
      else for(let j=-1;j<=1;j++)rect(x-23,60+j*13,46,6,fg)
    }
    wear(768,128)
    c.restore()
    c.save()
    c.translate(768+Math.floor(i/4)*128,i%4*512)
    rect(0,0,128,512,'#1d1d1c');rect(7,7,114,498,bg)
    c.strokeStyle=fg; c.lineWidth=3;c.strokeRect(11,11,106,490)
    for(let j=0;j<short.length;j++){
      let y=28+(j+.5)*461/short.length
      print(short[j],68,y+4,'bold 97px Arial','#0a0807',93)
      c.shadowColor=fg;c.shadowBlur=10
      print(short[j],64,y,'bold 97px Arial',rand()<.12?'#675043':fg,93)
      c.shadowBlur=0
    }
    wear(128,512)
    c.restore()
  }
  // Recessed apartments, random blinds, torn curtains, fire glow, broken panes
  const windowRand=seeded(2351)
  for(let i=0;i<12;i++){
    c.save(); c.translate(1280 + (i%3)*256,Math.floor(i/3)*256)
    c.beginPath();c.rect(0,0,256,256);c.clip()
    const lit = i>9
    rect(0,0,256,256,'#121b1e')
    const frame=['#493d33','#4e4c46','#2f3232'][i%3]
    rect(4,3,248,249,frame)
    rect(11,12,234,237,'#0c1114')
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,lit?'#512d1c':'#1d2426')
    g.addColorStop(.3,lit?'#c67c40':['#4a6065','#29383a','#19262a','#404e55'][i%4])
    g.addColorStop(.96,lit?'#6e3722':'#11181b')
    rect(14,15,228,226,g)
    if(i%3===1){
      const stop=20+rand()*160
      for(let y=15;y<stop;y+=7)rect(14,y,228,5,lit?'#332514':'#383735')
    } else {
      for(const x of [14,191]){
        for(let dx=0;dx<49;dx+=6)rect(x+dx,15,6,226,'rgba(157,119,85,'+rand()*.16+')')
      }
    }
    rect(16,193+rand()*20,110,43,'#060a0c77')
    // A second reflected roof line, high window glints and muted
    // nickel hardware break up the repeated punched-out silhouettes.
    if(!lit){
      let u=14
      while(u<242){
        const w=Math.min(242-u,12+windowRand()*37)
        const y=24+windowRand()*94
        rect(u,y,w,239-y,'#030a1273')
        rect(u,y,w,2,'#aec3ce45')
        if(windowRand()<.47)rect(u+w*.45,y-18,1,18,'#0d101385')
        for(let j=0;j<3;j++)if(windowRand()<.26)
          rect(u+5,y+12+j*19,Math.max(2,w*.24),9,'#db916837')
        u+=w
      }
      c.fillStyle='#caf5fe22'
      c.beginPath()
      c.moveTo(106,16);c.lineTo(186,16);c.lineTo(69,239);c.lineTo(17,239)
      c.fill()
    }
    for(const x of [14,233])rect(x,15,9,226,'#0d0e1480')
    rect(21,16,216,2,'#dcf2ea77')
    rect(21,233,216,4,'#040709c4')
    if (i===0||i===4||i===7) {
      c.fillStyle='#090f13'
      c.beginPath()
      for (let k=0;k<40;k++){
        const a=k*PI/20,r=17+rand()*51
        c.lineTo(67+Math.cos(a)*r,161+Math.sin(a)*r)
      }
      c.fill()
      for(let j=0;j<11;j++){
        const a=windowRand()*2*PI
        let x=67,y=161
        for(let n=0;n<7;n++){
          const X=x+Math.cos(a)*17+windowRand()*8-4,Y=y+Math.sin(a)*17+windowRand()*8-4
          if(X<16||X>242||Y<19||Y>238)break
          line(x,y,X,Y,'#badcd473',1.2)
          x=X;y=Y
        }
      }
    }
    for(const y of [91,170]) {
      rect(11,y,234,10,'#090c0e');rect(11,y,234,5,frame)
      rect(11,y,234,2,'#aca89a')
    }
    rect(121,8,14,241,'#090c0e'); rect(123,9,10,240,frame)
    wear(256,256,.35)
    c.restore()
  }
  c.save();c.translate(1280,1024)
  rect(0,0,256,512,'#404543')
  for(let j=0;j<2;j++){
    rect(19+j*113,27,102,292,'#1e2323');rect(24+j*113,33,92,283,'#56625f')
    rect(30+j*113,39,80,272,'#353e3f')
    rect(20+j*113,352,98,123,'#252928');rect(25+j*113,357,89,114,'#434845')
  }
  rect(16,490,224,14,'#6f6960')
  rect(44,198,168,60,'#271916');rect(48,202,160,52,'#913c28')
  print('PUSH',128,230,'bold 41px Arial','#f2d8b1',143)
  wear(256,512,4)
  c.restore()
  const messages = [
    ['CURFEW','6PM — 6AM','BY ORDER OF THE CITY'],
    ['EVACUATE','↑ NORTH','TRANSIT IS SUSPENDED'],
    ['MISSING','DEAN FOX','555 - 8014'],
    ['ALERT','INFECTED','AVOID ALL CONTACT'],
  ]
  for(let j=0;j<4;j++){
    c.save();c.translate(1536+(j%2)*256,1024+Math.floor(j/2)*256)
    const [a,b,sub]=messages[j],paper=j%2===0?'#dfcca7':'#e39c40',ink='#301f15'
    rect(0,0,256,256,paper);rect(4,4,248,248,ink);rect(9,10,238,237,paper)
    rect(12,13,232,67,'#8c321e')
    print(a,128,52,'bold 55px Arial',paper,215)
    print(b,128,147,'bold 68px Arial',ink,220)
    line(24,199,232,199,ink,4)
    print(sub,128,223,'bold 21px Arial',ink,222)
    wear(256,256,2)
    c.restore()
  }
  // Vent grille
  c.save(); c.translate(1280,1536)
  rect(0,0,256,256,'#645d50')
  for(let y=12;y<240;y+=13){
    rect(12,y,232,9,'#1d2122');rect(12,y,232,2,'#121413')
  }
  rect(124,10,8,234,'#645d50')
  wear(256,256);c.restore()
  // Pharmacy dispenser / vending machine
  c.save();c.translate(1536,1536)
  rect(0,0,256,512,'#803125'); rect(11,24,234,310,'#0c191e')
  for(let j=0;j<6;j++) {
    let y=31+j*50
    for(let i=0;i<6;i++) if(rand()>.34){
      rect(21+i*36,y+5,21,28,['#a02e19','#b78643','#366a58'][i%3])
      rect(21+i*36,y+13,21,6,'#dcbfa2')
    }
    rect(19,y+36,216,5,'#686354')
  }
  print('ICED',128,380,'bold italic 72px Georgia','#fdcf89',210)
  rect(36,426,184,50,'#1b1b19'); rect(38,427,180,16,'#28271e')
  wear(256,512,2);c.restore()
  // Overhead aisle markers
  const labels=['FIRST AID','SERVICE','CHECKOUT','SUPPLIES']
  for(let i=0;i<4;i++){
    c.save();c.translate(1792,1536+i*128)
    rect(0,0,256,128,'#133732')
    rect(0,97,256,13,'#d9c192')
    print(labels[i],128,55,'bold 52px Arial','#e5d0a4',237)
    wear(256,128);c.restore()
  }
  c.save();c.translate(1280,1792)
  rect(0,0,256,256,'#1e5649');rect(18,18,220,220,'#134434')
  rect(90,40,76,176,'#eedfbd');rect(40,90,176,76,'#eedfbd')
  wear(256,256);c.restore()
  // Shallow radial decal for baked light pools and contact occlusion
  const soft = document.createElement('canvas')
  soft.width=soft.height=128
  let g=soft.getContext('2d',{willReadFrequently:true}),fall=g.createRadialGradient(64,64,0,64,64,64)
  fall.addColorStop(0,'#ffffffff');fall.addColorStop(.4,'#ffffff70');fall.addColorStop(1,'#ffffff00')
  g.fillStyle=fall;g.fillRect(0,0,128,128)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return {
    brick:weathered('brick_wall_11'),concrete:weathered('dirty_concrete'),worn:weathered('worn_brick_wall'),
    atlas:new T.MeshLambertMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.65,vertexColors:true}),
    metal:new T.MeshLambertMaterial({vertexColors:true}),
    glow:new T.MeshBasicMaterial({vertexColors:true}),
    glass:residue(),
    soft:new T.MeshBasicMaterial({map:new T.CanvasTexture(soft),transparent:true,vertexColors:true,opacity:.47,depthWrite:false}),
  }
}

function tint(geom, color, ao = false) {
  const col = new T.Color(color), pos=geom.attributes.position
  const data=new Float32Array(pos.count*3)
  for(let k=0;k<pos.count;k++){
    const shade=ao ? (pos.getY(k)<0 ? .63 : 1) : 1
    data[k*3]=col.r*shade; data[k*3+1]=col.g*shade; data[k*3+2]=col.b*shade
  }
  geom.setAttribute('color',new T.BufferAttribute(data,3))
  return geom
}

export function building(ctx,x,z,rot,w,d,floors,name,seed) {
  materials ||= makeMaterials()
  const {brick,concrete,worn,atlas,metal,glow,glass,soft}=materials
  const rand=seeded(seed*191+53), chance=p=>rand()<p
  let id=Object.keys(shops).indexOf(name)
  if(id<0)id=Math.abs(Math.floor(seed))%16
  const [short,accent,light]=Object.values(shops)[id]
  const hw=w/2, hd=d/2, top=4.4+(floors-1)*3.25
  const wall=[brick,worn,brick,concrete,brick,worn][id%6]
  const wallColor=[0xeeb8a4,0xd6e3dc,0xf8e3c5,0xc8c4b3,0xc3b3af,0xbeb2a8,0xffdbba][id%7]
  const trim=[0xaaa593,0x68635e,0xb4aca1,0x81838a][id%4], iron=0x302f2c
  const room = new T.Group()
  room.position.set(x,0,z);room.rotation.y=rot
  const cos=Math.round(Math.cos(rot)),sin=Math.round(Math.sin(rot))
  function solid(px,pz,W,D,H,yBottom=0,obj=null,kind='wall',hp=0) {
    let X=x+px*cos+pz*sin, Z=z+pz*cos-px*sin
    if(obj){
      obj.position.x=X;obj.position.z=Z;obj.rotation.y+=rot
    }
    const b=ctx.solid(X,Z,cos?W:D,cos?D:W,H,kind,hp,yBottom,obj)
    if(hp&&obj&&(kind==='door'||kind==='wall'))b.shutter=true
    if(kind==='wall'&&!hp&&H>=1&&Math.max(W,D)>.72)b.occluder=true
    if(kind==='prop')b.surface=hp===42||H===1.83?'metal':'wood'
    if(kind==='wall'&&!hp&&Math.min(W,D)<.1)b.surface='metal'
  }
  function box(a,b,c,W,H,D,col,mat=metal,parent=room,theta=0){
    const geom = tint(new T.BoxGeometry(W,H,D), col, H>.6)
    if(mat.map){
      const uv=geom.attributes.uv
      const span=mat===brick?4.6:mat===worn?3.1:3.8
      for(let k=0;k<uv.count;k++){
        const u=k<8?D:W,v=k>=8&&k<16?D:H
        uv.setXY(k,uv.getX(k)*u/span,uv.getY(k)*v/span)
      }
    }
    const obj=new T.Mesh(geom,mat)
    obj.position.set(a,b,c);obj.rotation.y=theta
    if(parent)parent.add(obj)
    return obj
  }
  // Three's box index consists of six contiguous face pairs. Drop faces
  // sealed to masonry or adjacent fabric panels before batching the city.
  // Retain the lower faces for the directional shadow pass.
  function trimFaces(obj,{left=true,right=true,top=true,back=true}={}){
    const geo=obj.geometry,indices=geo.index.array
    const faces=[right,left,top,true,true,back]
    let n=0
    for(let i=0;i<6;i++)if(faces[i]){
      indices.copyWithin(n,i*6,i*6+6)
      n+=6
    }
    geo.setIndex(new T.BufferAttribute(indices.subarray(0,n),1))
    return obj
  }
  function closeDetail(obj){
    obj.geometry.userData.detail=obj.geometry.index.count
    return obj
  }
  function plate(a,b,c,W,H,u,v,U,V,theta=0,parent=room) {
    const g=tint(new T.PlaneGeometry(W,H),0xffffff)
    const uv=g.attributes.uv
    for(let k=0;k<4;k++)uv.setXY(k,(u+2+uv.getX(k)*(U-4))/2048,1-(v+2+(1-uv.getY(k))*(V-4))/2048)
    let obj=new T.Mesh(g,atlas)
    obj.position.set(a,b,c);obj.rotation.y=theta;parent.add(obj)
    return obj
  }
  function decal(a,b,c,W,H,i,theta=0,parent=room){
    let obj=plate(a,b,c,W,H,(i%4)*512,Math.floor(i/4)*512,512,512,theta,parent)
    obj.material=glass
    const uv=obj.geometry.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setY(j,uv.getY(j)*2-1)
    return obj
  }
  function pool(a,c,W,D,col=0x0f100f,lift=0){
    const obj=new T.Mesh(tint(new T.PlaneGeometry(W,D),col),soft)
    obj.position.set(a,.057+lift,c);obj.rotation.x=-PI/2;room.add(obj)
  }
  function poster(a,b,c,index,theta=0){
    const o=plate(a,b,c,.68,.82,1536+(index%2)*256,1024+Math.floor(index/2)*256,256,256,theta)
    o.rotation.z=(rand()-.5)*.23
  }
  // Upper block, staggered stepped parapet, decorative cornices
  box(0,3.87+(top-3.87)/2,0,w,top-3.87,d,wallColor,wall)
  solid(0,0,w,d,top-3.87,3.87)
  box(0,top,0,w+.42,.31,d+.42,trim,concrete)
  box(0,top-.34,0,w+.19,.15,d+.19,0x58524b)
  box(0,top+.19,0,w+.6,.11,d+.6,iron)
  box(0,4.21,0,w+.46,.26,d+.46,trim,concrete)
  if(floors>1 && id%3!==0){
    box(0,top+.53,hd-.12,w*.44,.85,.5,wallColor,wall)
    box(0,top+.96,hd-.12,w*.44+.35,.15,.65,trim)
  }
  // HVAC units and the occasional old water tower
  for(let n=0;n<3;n++) {
    const a=(rand()-.5)*(w-5), b=(rand()-.5)*(d-6), h=.9+rand()*1.5
    box(a,top+h/2,b,2.8,h,2.1,0x9f9e94,concrete)
    plate(a,top+h/2+.1,b+1.058,2.54,h-.3,1280,1536,256,256)
    box(a,top+h,b,2.97,.12,2.24,iron)
  }
  if(id%4===1){
    const a=hw-3.5,b=hd-4
    for(const i of [-1,1])for(const j of [-1,1])box(a+i,top+1,b+j,.17,2,.17,iron)
    for(const [r,R,h,y,col] of [[1.61,1.61,2.93,3.28,0x685047],[0,1.87,1.04,5.24,0x333435],[1.65,1.65,.11,2.3,iron],[1.65,1.65,.1,4,iron]]){
      const obj=new T.Mesh(tint(new T.CylinderGeometry(r,R,h,20),col),metal)
      obj.position.set(a,top+y,b);room.add(obj)
    }
  } else {
    box(-hw*.6,top+1.3,hd*.55,.87,2.6,.87,wallColor,wall)
    box(-hw*.6,top+2.66,hd*.55,1.05,.21,1.05,iron)
  }
  for(let side=0;side<4;side++){
    let theta=side*PI/2, X=Math.sin(theta),Z=Math.cos(theta),L=side%2?d:w,F=side%2?hw:hd
    let bays=Math.max(3,Math.floor(L/(id%2?3:2.85)))
    let span=L/bays,bay=span*[.54,.65,.76][id%3]
    function beam(a,b,c,W,H,D,col,mat) {
      return trimFaces(box(a*Z+(F+c)*X,b,(F+c)*Z-a*X,W,H,D,col,mat,room,theta),
        {top:false,back:c>D*.5})
    }
    for(let i=0;i<bays;i++){
      const center=(i-(bays-1)/2)*span
      if(floors>1 && id%3===2)beam(center-span/2,top/2+2.1,.044,.28,top-4.2,.24,wallColor,wall)
      for(let level=1;level<floors;level++){
        const k=chance(.065)?10+Math.floor(rand()*2):Math.floor(rand()*10), y=5.83+(level-1)*3.25
        plate(center*Z+(F+.022)*X,y,(F+.022)*Z-center*X,bay,2.11,1280+(k%3)*256,Math.floor(k/3)*256,256,256,theta)
        beam(center,y-1.05,.12,bay+.27,.14,.29,trim)
        if(chance(.73))closeDetail(decal(center*Z+(F+.023)*X,y-1.59,(F+.023)*Z-center*X,bay+.23,.99,4,theta))
        if(side===0||side===1){
          beam(center,y+1.09,.05,bay+.18,.2,.2,trim,concrete)
          if (chance(.13)){
            beam(center+.21,y-.88,.28,.77,.5,.62,0x898273,concrete)
            plate((center+.21)*Z+(F+.6)*X,y-.87,(F+.6)*Z-(center+.21)*X,.63,.32,1280,1536,256,256,theta)
          }
        }
      }
    }
    // vertical pipe and bracket ties
    beam(-L/2+.35,top/2,.17,.115,top,.135,iron)
    for(let i=1;i<floors+1;i++)closeDetail(beam(-L/2+.35,i*3.25,.13,.2,.08,.27,0x4c4945))
  }
  if(floors>=3 && id%3!==0){
    for(let n=1;n<floors;n++) {
      const h=4.7+(n-1)*3.25, a=-hw*.53
      box(a,h,hd+.72,5.1,.12,1.49,iron)
      box(a,h+.96,hd+1.42,5.14,.064,.09,iron)
      box(a,h+.51,hd+1.42,5.14,.032,.07,iron)
      for(let i=0;i<12;i++)box(a-2.51+i*.456,h+.48,hd+1.42,.04,.98,.05,iron)
      if(n<floors-1){
        for(const s of [-1,1])box(a+1.5+s*.31,h+1.65,hd+1.56,.05,3.31,.07,iron)
        for(let j=1;j<10;j++)box(a+1.5,h+j*.32,hd+1.56,.65,.03,.04,iron)
      }
    }
  }
  // Ground floor. Solid dimensions always match the world-space collider.
  // Every breakable section owns its own mesh with its trim as children.
  const sideX=hw-.18, faceZ=hd-.18
  box(0,.002,0,w,.092,d,0x898581,concrete)
  box(0,3.834,0,w-.64,.08,d-.64,0x938f82,concrete)
  for(const s of [-1,1]) {
    const gap=2.62, length=(d-.72-gap)/2
    for(const t of [-1,1]){
      const j=(length+gap)*.5*t
      box(sideX*s,1.94,j,.36,3.88,length,wallColor,wall)
      solid(sideX*s,j,.36,length,3.88)
      box((hw-.377)*s,.26,j,.06,.46,length,iron)
      box((hw-.382)*s,2.93,j,.07,.16,length,accent)
      box((hw+.03)*s,.27,j,.13,.5,length,trim,concrete)
      if(t===1) {
        plate(s*(hw+.005),2.37,j,1.22,.85,1280,1536,256,256,s*PI/2)
        poster(s*(hw+.02),1.33,j+.48,id%4,s*PI/2)
      }
    }
    // Infilled sections in the side alleys can be breached from either side.
    box(sideX*s,3.33,0,.36,1.1,gap,wallColor,wall)
    solid(sideX*s,0,.36,gap,1.1,2.78)
    const fill=box(sideX*s,1.39,0,.31,2.78,gap,0xac9c85,worn,null)
    for(const side of [-1,1]) {
      for(const k of [-1,1]) {
        const plank=box(.19*side,k*.32,0,.074,.125,2.5,0x977450,concrete,fill)
        plank.rotation.x=k*.11
      }
    }
    solid(sideX*s,0,.32,gap,2.78,0,fill,'wall',70)

    const fz=faceZ*s
    if(s===-1&&id%2===1)decal(s*(hw-.374),1.74,-hd*.55,3.28,1.73,6,PI/2)
    if(s===1&&id%3===2)decal(s*(hw-.374),1.58,hd*.41,2.55,1.43,7,-PI/2)
    if(id%3!==2)decal(hw*.37*s,1.15,-hd-.012,2.25,1.31,s<0?6:7,PI)
    // Doors
    const door=box(0,1.3,fz,1.61,2.6,.17,0x51493e,metal,null)
    for(const q of [-1,1]) {
      plate(0,0,.09*q,1.57,2.57,1280,1024,256,512,q===1?0:PI,door)
      box(.656,-.16,.154*q,.042,.42,.07,0xc49856,metal,door)
      box(.656,-.16,.103*q,.11,.6,.035,0x312e21,metal,door)
    }
    solid(0,fz,1.61,.18,2.6,0,door,'door',30)
    for(const q of [-1,1]) box(.853*q,1.31,fz,.113,2.62,.41,iron)
    box(0,3.235,fz,1.73,1.27,.36,trim,concrete)
    solid(0,fz,1.73,.36,1.27,2.6)
    box(0,2.603,fz,1.83,.09,.44,iron)
    box(0,2.8,fz-s*.205,.69,.22,.08,0x611817)
    box(0,2.8,fz-s*.248,.53,.109,.03,0xff6041,glow)

    // Rear loading walls
    const rear=(hw+.81)/2
    box(rear*s,1.94,-faceZ,hw-.81,3.88,.36,wallColor,wall)
    solid(rear*s,-faceZ,hw-.81,.36,3.88)
    box(rear*s,.26,-hd,hw-.81,.5,.15,trim,concrete)
    box(rear*s,2.25,-hd-.09,1.82,1.2,.19,iron)
    plate(rear*s,2.25,-hd-.19,1.72,1.11,1280,1536,256,256,PI)
    box(rear*s,2.93,-hd+.368,hw-.91,.16,.06,accent)
    poster(1.5*s,1.8,-hd-.005,Math.floor(rand()*4),PI)
    // Glass runs nearly to floor level so a shattered pane creates an opening.
    const A=hw*.23, B=hw-.77, step=(B-A)/3
    for(const [lo,hi] of [[.81,A],[B,hw]]) {
      const px=(lo+hi)/2*s
      box(px,1.94,faceZ,hi-lo,3.88,.36,wallColor,wall)
      solid(px,faceZ,hi-lo,.36,3.88)
      box(px,.27,hd,hi-lo,.5,.14,trim,concrete)
    }
    poster((A+.81)*s/2,1.58,hd+.018,(id+(s>0?0:1))%4)
    box((A+B)/2*s,3.33,faceZ,B-A,1.09,.36,0x50493d,concrete)
    solid((A+B)/2*s,faceZ,B-A,.36,1.09,2.785)
    box((A+B)/2*s,.18,faceZ,B-A,.36,.44,trim,concrete)
    box((A+B)/2*s,.38,faceZ,B-A+.16,.09,.56,iron)
    box((A+B)/2*s,2.77,faceZ,B-A+.16,.14,.47,iron)
    for(let i=0;i<4;i++) {
      const a=(A+i*step)*s
      box(a,1.57,faceZ,.082,2.42,.21,iron)
      solid(a,faceZ,.082,.21,2.42,.36)
      if(i===3 || (i===1 && s===-1 && id%4===1))continue
      const center=a+step/2*s
      const pane=new T.Group()
      pane.position.set(center,1.565,faceZ)
      let state=(i*2+(s<0?1:0)+id+Math.floor(rand()*2))%4
      if(state===2 && i!==1)state=0
      for(const dir of [-1,1])decal(0,0,dir*.02,step-.06,2.34,state,dir===1?0:PI,pane)
      // Distinctive horizontal enamel stripe and occasional emergency notice.
      box(0,-.44,0,step-.062,.047,.05,accent,metal,pane)
      if(i===0&&s<0)plate(.04,.25,.023,.49,.56,1536+id%2*256,1280,256,256,0,pane).rotation.z=.12
      solid(center,faceZ,step-.06,.04,2.34,.395,pane,'glass',12)
    }
    if(id%3===2||id%3===1){
      const count=id%3===2?13:1,strip=(B-A+.32)/count
      for(let i=0;i<count;i++){
        const mid=(A-.16+strip*(i+.5))*s
        const color=i%2===1&&id%3===2?0xe6cdae:accent
        const faces={left:s===1?i===0:i===count-1,right:s===1?i===count-1:i===0}
        trimFaces(box(mid,3.16,hd+.66,strip+.005,.076,1.62,color),faces).rotation.x=.37
        trimFaces(box(mid,2.755,hd+1.41,strip+.005,.29,.056,color),faces)
      }
      for(const q of [A,B])box(s*q,2.93,hd+.71,.06,.062,1.44,iron)
    } else {
      box((A+B)/2*s,2.92,hd+.4,B-A+.29,.16,1,iron)
      box((A+B)/2*s,2.898,hd+.918,B-A,.055,.039,light,glow)
    }
  }
  // Marquee and vertical blade signs bracket the road.
  box(0,3.72,hd+.33,8.77,1.495,.62,iron)
  plate(0,3.725,hd+.646,8.61,1.36,0,id*128,768,128)
  box(0,4.48,hd+.33,8.94,.075,.77,trim)
  box(0,3,hd+.33,8.97,.056,.75,iron)
  for(const s of [-1,1]){
    box(s*1.88,2.95,hd+.36,1.46,.069,.19,light,glow)
  }
  if(id%4!==3||id===3){
    const signX=id===3?hw*.54:(id%2===1?1:-1)*(hw-.89)
    const H=id===3?7.45:5.95, signY=3.83+H/2
    for(const y of [4.52,5.4])box(signX,y,hd+.51,.14,.145,1.03,iron)
    box(signX,signY,hd+1.53,.43,H,1.54,iron)
    for(const s of [-1,1])plate(signX+s*.218,signY,hd+1.53,1.47,H-.08,768+Math.floor(id/4)*128,(id%4)*512,128,512,s*PI/2)
    box(signX,signY,hd+2.312,.084,H-.18,.04,light,glow)
    if(id===2||id===3){
      // Stepped Art Deco caps and a steel upper brace on the corner signs.
      box(signX,3.83+H+.07,hd+1.53,.52,.12,1.75,trim)
      box(signX,3.83+H+.215,hd+1.53,.45,.18,1.43,accent)
      box(signX,2.95+H,hd+.48,.123,.14,1.14,iron)
    }
  }
  // Keep the side entrances readable against the full-height brick walls.
  // Weathered brass edging, ribbed vents and peeling alley notices are
  // baked into the facade batches. Only the closest bays need hardware.
  if(id===2||id===3){
    const s=id===2?-1:1
    const service=(y,z,W,H,D,tint,off=.08)=>box((hw+off)*s,y,z,W,H,D,tint)
    service(3.15,0,1.16,.19,3.78,iron,.54)
    service(3.22,0,.06,.16,3.86,accent,1.12)
    service(3.28,0,.07,.052,3.88,trim,1.12)
    service(3.018,0,.29,.048,1.34,light,.77).material=glow
    for(const edge of [-1,1]){
      service(1.54,edge*1.44,.19,3.11,.21,iron)
      service(.56,edge*1.44,.25,1.06,.31,trim)
      closeDetail(service(2.88,edge*1.44,1.14,.065,.09,iron,.522)).rotation.z=.43*s
    }
    for(const z of [-6,-5.72]){
      service(2.03,z,.08,4.12,.09,0x755d47)
      for(const h of [1,2.9])closeDetail(service(h,z,.13,.12,.14,0x433a33))
    }
    service(1.43,-5.9,.29,1.02,.87,0x474843,.15)
    plate(s*(hw+.303),1.71,-5.9,.67,.29,1280,1536,256,256,s*PI/2)
    decal(s*(hw+.021),1.64,-3.44,2.24,1.55,id===3?6:7,s*PI/2).rotation.z=.083*s
    for(let i=0;i<3;i++){
      const notice=plate(s*(hw+.026+i*.005),1.56+.17*Math.sin(i*3.97),6.03+i*.59,.68,.82,
        1536+(i%2)*256,1024+Math.floor(i/2)*256,256,256,s*PI/2)
      notice.rotation.z=(i-1)*.13
    }
  }
  // Dressing and locally baked pools under the last live fluorescents.
  for(const s of [-1,1]){
    for(let i=-1;i<=1;i++){
      const a=s*hw*.42, b=i*hd*.61
      box(a,3.78,b,2.37,.17,.56,iron)
      if(i===1||chance(.67)){
        box(a,3.681,b,2.2,.043,.43,0xd1fcf4,glow)
        pool(a,b,6.1,6.5,0x8c968c)
      }
    }
    box(hw*.7*s,3.72,0,.25,.31,d-.74,iron)
    const a=hw*.7*s
    for(const b of [-hd*.45,hd*.45]){
      box(a,1.94,b,.43,3.88,.43,0xb7b9b4,concrete)
      box(a,.58,b,.49,1.1,.49,accent,concrete)
      solid(a,b,.49,.49,3.88)
      pool(a,b,2.3,2.3)
    }
  }
  function shelving(a,b){
    solid(a,b,3.6,.71,1.83,0,null,'prop')
    pool(a,b,6,2.5)
    box(a,.93,b,3.57,1.82,.09,0x333936)
    for(const s of [-1,1])box(a+s*1.77,.93,b,.06,1.86,.74,0x585752)
    for(let n=0;n<5;n++){
      const h=.14+n*.41
      box(a,h,b,3.6,.069,.73,n===4?accent:0x6a6961)
      if(n===4)continue
      for(let j=0;j<3;j++){
        const itemH=.12+rand()*.2
        closeDetail(box(a-1.5+rand()*3,h+.034+itemH*.5,b+(chance(.37)?-.202:.202),.15+rand()*.25,itemH,.21,[0x92603b,0x676d5c,0x994027,0xad9163,0x53575b][Math.floor(rand()*5)],concrete))
      }
    }
  }
  function sign(a,b,idx) {
    const h=2.8+(idx%2)*.21
    for(const side of [-1,1])box(a+side*.71,(3.82+h)/2,b,.017,3.82-h,.017,iron)
    box(a,h,b,2.19,.57,.073,iron)
    plate(a,h,b+.043,2.14,.54,1792,1536+128*idx,256,128)
    plate(a,h,b-.043,2.14,.54,1792,1536+128*idx,256,128,PI)
  }
  function booth(a,b) {
    solid(a,b,3.34,1.34,1.22,0,null,'prop')
    pool(a,b,5.1,2.8)
    box(a,.52,b,1.6,.93,.62,iron)
    box(a,1.02,b,1.8,.1,1.36,0xa38662,concrete)
    for(const s of [-1,1]){
      box(a+s*1.31,.33,b,.61,.61,1.36,0x46463c)
      box(a+s*1.31,.628,b,.66,.19,1.38,accent)
      box(a+s*1.6,.93,b,.18,.66,1.38,accent)
    }
  }
  for(const s of [-1,1]){
    const put=[2,6,7,11,13].includes(id)?booth:shelving
    put(s*hw*.42,-hd*.33)
    if(s===-1)put(s*hw*.42,hd*.28)
    if(put===shelving)shelving(s*hw*.5,-hd+.84)
  }
  if(id===1||id===9){
    sign(-hw*.42,hd*.32,0)
    for(const s of [-1,1]){
      plate(s*hw*.47,2.46,-hd+.405,1.02,1.02,1280,1792,256,256)
      box(s*hw*.47,2.46,-hd+.37,1.13,1.13,.065,iron)
    }
  }else if([0,4,8,12,14,15].includes(id)){
    sign(-hw*.42,-hd*.33,3)
    sign(hw*.42,hd*.5,2)
  }else sign(hw*.42,hd*.5,1)
  if(id%3!==1) {
    for(let i=0;i<3;i++){
      const obj=decal((id%2?-1:1)*(1.2-rand()*.7),.058+i*.001,hd*.66-i*.7,2.1-i*.39,2-i*.43,5)
      obj.rotation.set(-PI/2,0,rand()*PI)
    }
  }
  // Checkout
  const counter=hw*.424
  solid(counter,hd*.49,3.95,1.13,1.06,0,null,'prop')
  pool(counter,hd*.49,6.42,2.91)
  box(counter,.56,hd*.49,3.86,1,1.08,accent,concrete)
  box(counter,1.052,hd*.49,4.05,.115,1.25,0x9b8e7e,concrete)
  box(counter+.86,1.26,hd*.49,.51,.32,.48,iron)
  box(counter+.86,1.55,hd*.49,.61,.37,.14,0x292a26)
  box(counter+.86,1.55,hd*.49-.078,.56,.31,.021,0x111718)
  const machine=box(-hw+1.06,1.07,-hd+1.13,1.07,2.14,.91,0x6d241b,metal,null)
  plate(0,0,.461,1.01,2.046,1536,1536,256,512,0,machine)
  solid(-hw+1.06,-hd+1.13,1.07,.91,2.14,0,machine,'prop',42)
  // Breakable parcels, discarded papers
  for(let i=0;i<6;i++){
    const size=.53+rand()*.42
    const a=[-1,1][i%2]*(hw-.99), b=[-5,-5,4,4,6,6][i]
    const parcel=box(a,size/2,b,size,size,size,0xb48354,concrete,null)
    box(0,.01,0,.106,size+.024,size+.012,0x775132,metal,parcel)
    solid(a,b,size,size,size,0,parcel,'prop',22)
    pool(a,b,size*2.1,size*2.3)
  }
  for(let i=0;i<43;i++){
    const a=(rand()-.5)*(w-2.1), b=(rand()-.5)*(d-2)
    if (i%3===0) {
      const paper=plate(a,.061+rand()*.008,b,.29,.41,1536+(i%2)*256,1024+(i%2)*256,256,256)
      closeDetail(paper).rotation.set(-PI/2,0,rand()*PI)
    }else{
      const y=.057+rand()*.012,ink=chance(.4)?0xa39278:0xccc3a4
      const paper=new T.Mesh(tint(new T.PlaneGeometry(.25,.35),ink),metal)
      paper.position.set(a,y,b)
      closeDetail(paper).rotation.set(-PI/2,0,rand()*PI)
      room.add(paper)
    }
  }
  ctx.add(room)
}
export const facadeMaterials=()=>materials ||= makeMaterials()
