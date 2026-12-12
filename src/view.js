// Afterlight • first-person props. Local art units are scaled together at the camera.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const PI = Math.PI, vec = (...a)=>new T.Vector3(...a)
const clamp = x=>Math.min(1, Math.max(0,x))
let seed = 501
const rnd=()=> (seed=Math.imul(1664525,seed)+1013904223 >>> 0)/4294967296

function paint(w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  return map
}

// A tiled finish with pitting, buffing marks and paint chips. The cloth uses
// an independent diagonal twill pattern. Both are generated once at startup.
function finish(cloth) {
  return paint(1024,1024,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h)
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4) {
      let v=cloth? 192+30*Math.sin((x+y)*1.57)+56*rnd():172+61*rnd()+7*Math.sin(y*7)
      im.data[i]=im.data[i+1]=im.data[i+2]=v
      im.data[i+3]=255
    }
    ctx.putImageData(im,0,0)
    for(let i=0;i<6800;i++) {
      const x=w*rnd(),y=h*rnd(),l=cloth?2:2+Math.pow(rnd(),6)*128
      ctx.strokeStyle=rnd()<.7?'#ffffff':'#28251a'
      ctx.globalAlpha=rnd()*(cloth?.24:.72)
      ctx.lineWidth=rnd()*1.8
      ctx.beginPath();ctx.moveTo(x,y)
      ctx.lineTo(x+l*(rnd()-.43),y+l*(rnd()-.5))
      ctx.stroke()
    }
    if(!cloth)for(let i=0;i<340;i++){
      let x=w*rnd(),y=h*rnd()
      ctx.beginPath();ctx.moveTo(x,y)
      ctx.strokeStyle='#fff'
      ctx.globalAlpha=.83
      ctx.lineWidth=.7+rnd()*1.27
      let dx=rnd()*4-2,dy=rnd()*3-1.5
      for(let j=0;j<8+rnd()*20;j++){
        x+=dx+rnd()-.5;y+=dy+rnd()-.5
        if(rnd()>.12)ctx.lineTo(x,y);else ctx.moveTo(x,y)
      }
      ctx.stroke()
    }
    for(let i=0;i<380;i++){
      let x=w*rnd(),y=h*rnd()
      ctx.fillStyle=rnd()>.3?'#fff':'#443924'
      for(let j=0;j<14;j++){
        x+=rnd()*4-2;y+=rnd()*4-2
        ctx.globalAlpha=rnd()*(cloth?.14:.64)
        ctx.fillRect(x,y,rnd()*3,rnd()*4)
      }
    }
  })
}
function woodGrain(){
  return paint(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#e2b794';ctx.fillRect(0,0,w,h)
    for(let i=0;i<2600;i++) {
      let y=h*rnd(),x=w*rnd()
      ctx.beginPath();ctx.moveTo(x,y)
      for(let j=0;j<14;j++){
        x+=15;y+=rnd()-.5+1.6*Math.sin(x/50+y/35)
        ctx.lineTo(x,y)
      }
      ctx.strokeStyle=rnd()>.5?'#7d3d23':'#fff1e7'
      ctx.globalAlpha=.1+rnd()*.22;ctx.lineWidth=rnd()*4
      ctx.stroke()
    }
  })
}

function surfaces() {
  const brushed=finish(false), twill=finish(true), wood=woodGrain()
  function mat(map,shine,gloss,rim) {
    const m = new T.MeshPhongMaterial({map,vertexColors:true,shininess:gloss,specular:shine})
    m.bumpMap=map
    m.bumpScale=map===brushed?.064:map===wood?.055:.15
    // Cool reflected sky line along the bevels, independent of world lights.
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edgeLight = pow(1.0-max(0.,dot(normal,normalize(vViewPosition))), 3.0);
        outgoingLight += vec3(0.64,0.77,1.)*edgeLight*${rim}*(0.62+0.38*normal.y);
        outgoingLight += ${rim}*smoothstep(0.64,0.87,sampledDiffuseColor.r)*vec3(0.7,0.74,0.76);
        outgoingLight += vec3(.003,.003,.004)*max(0., 1.+normal.y);
        #include <opaque_fragment>
      `)
    }
    m.customProgramCacheKey=()=>''+rim
    return m
  }
  return {
    steel:mat(brushed,0x97a6b5,37,.21),
    polymer:mat(brushed,0x535259,18,.067),
    wood:mat(wood,0x847063,30,.09),
    fabric:mat(twill,0x303338,8,.045),
    glow:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  }
}

function group(parent){
  const g=new T.Group()
  parent.add(g);return g
}
// RoundedBoxGeometry expands its face grid. Reuse the matching grid indices so
// adjacent triangles share shading and only transform each vertex once.
const grid = new T.BoxGeometry(1,1,1,3,3,3).index
function compact(geo) {
  if (geo.index) return
  if (geo.type !== 'RoundedBoxGeometry') {geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));return}
  geo.setIndex(grid)
  for(const [name,a] of Object.entries(geo.attributes)) {
    const b=new T.BufferAttribute(new Float32Array(96*a.itemSize),a.itemSize)
    for(let i=0;i<grid.count;i++) b.copyAt(grid.getX(i),a,i)
    geo.setAttribute(name,b)
  }
}
function batch(parent,mats) {
  const sets={}
  function piece(geo,type,c,x,y,z,rx=0,ry=0,rz=0,scaleU=1,scaleV=1) {
    compact(geo)
    const color=new T.Color(c), {position,normal,uv}=geo.attributes
    const rgb=new Float32Array(position.count*3)
    const offset=rnd()
    for(let i=0;i<position.count;i++) {
      const max=Math.max(Math.abs(normal.getX(i)),Math.abs(normal.getY(i)),Math.abs(normal.getZ(i)))
      const bright=type==='steel'?Math.max(0,1-max)*(.13+.31*rnd()):0
      const tint=type==='glow'?1:1-.12*rnd()
      rgb[3*i]=color.r*tint+bright
      rgb[3*i+1]=color.g*tint+bright
      rgb[3*i+2]=color.b*tint+bright
      uv.setXY(i,offset+uv.getX(i)*scaleU,offset+uv.getY(i)*scaleV)
    }
    geo.setAttribute('color',new T.BufferAttribute(rgb,3))
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)))
    geo.translate(x,y,z)
    ;(sets[type]??=[]).push(geo)
  }
  const box=(type,c,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>{
    const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
    piece(g,type,c,x,y,z,rx,ry,rz,Math.max(d,w)/24,Math.max(h,w)/24)
  }
  const drum=(type,c,x,y,z,r,d,axis='z',n=20,r2=r)=>{
    piece(new T.CylinderGeometry(r,r2,d,n),type,c,x,y,z,axis==='z'?PI/2:0,0,axis==='x'?PI/2:0,PI*2*r/24,d/24)
  }
  const pad=(type,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
    piece(new T.SphereGeometry(1,14,10).scale(w,h,d),type,c,x,y,z,rx,ry,rz,(w+d)/10,h/10)
  }
  function bake(){
    for(const [name,parts] of Object.entries(sets)) {
      const mesh=new T.Mesh(mergeGeometries(parts),mats[name])
      mesh.frustumCulled=false
      parent.add(mesh)
    }
  }
  return {piece,box,drum,pad,bake}
}

const steel='steel', polymer='polymer', fabric='fabric', wood='wood', glow='glow'
const ink=0x151819, black=0x242930, blue=0x404c56, ash=0x626b70, edge=0x929da0,
      brass=0xb88448, orange=0xff741d, white=0xede5cf, mint=0x88ffdc, sage=0x6d755f

// A small pad-printed logo with broken paint, unique to each fictional prop.
function decal(parent,text,sub,w,h,x,y,z,angle=-PI/2,color='#f9e9c9') {
  const map=paint(512,128,(ctx,W,H)=>{
    ctx.fillStyle=color
    ctx.font='bold 74px monospace'
    ctx.fillText(text,8,71,490)
    ctx.font='bold 32px monospace'
    ctx.fillText(sub,10,113,490)
    for(let i=0;i<3000;i++) ctx.clearRect(rnd()*W,rnd()*H,rnd()*4,rnd()*4)
  })
  const tag=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,opacity:.82,depthWrite:false}))
  tag.position.set(x,y,z);tag.rotation.y=angle;parent.add(tag)
}

function screw(b,x,y,z,axis='x',size=.39) {
  b.drum(steel,ink,x,y,z,size,.13,axis,14)
  b.drum(steel,ash,x,y,z,size*.78,.18,axis,10)
  b.drum(polymer,ink,x,y,z,size*.41,.21,axis,6)
}
function posts(b,front,rear,y,wide) {
  b.box(steel,black,0,y-.86,rear,wide*2+1.7,.68,2.2,.15)
  for(let s of [-1,1]){
    b.box(steel,black,s*wide,y-.37,rear,1.23,1.58,1.92,.19,0,0,-s*.10)
    b.drum(glow,mint,s*wide,y-.08,rear+1,.24,.1)
  }
  b.box(steel,ink,0,y-.64,front,1,1.86,1.44,.15)
  b.drum(glow,0xfaffb7,0,y,front+.74,.29,.11)
}
function pistol(body,anim,mats){
  const b=batch(body,mats),s=batch(anim,mats)
  b.box(polymer,black,0,-6,1.2,5.35,14.4,7.6,.87,-.22)
  b.box(polymer,ink,0,-12.7,2.75,5.8,2.1,8.2,.48,-.1)
  b.box(polymer,blue,0,-1.13,-6.85,5.8,3.1,26,.61)
  b.box(steel,ink,0,.18,-8.3,5.95,.83,29,.16)
  b.box(steel,ash,0,-.59,4.2,5.64,1.33,4,.39,.21)
  b.box(polymer,ink,0,-3.4,-14,5,2.4,10.4,.3)
  for(let i=0;i<6;i++) b.box(steel,blue,0,-2.94,-18+i*1.4,5.5,.79,.68)
  b.box(steel,black,-3,-.93,-2.3,1,1.27,5.6,.33)
  b.box(polymer,orange,-3.55,-.87,-1.21,.13,.52,1.93)
  screw(b,-3,-1.14,-6.7)
  b.drum(steel,ash,0,2.45,-19,1.69,9.5)
  s.box(steel,0x555a63,0,2.83,-8.35,6.12,4.85,30.3,.8)
  s.box(steel,0x454b55,0,3.05,-8.66,5.4,5.34,29.88,.39)
  s.box(steel,ink,0,5.74,-7.71,2.79,.15,25.34)
  for(let j=0;j<5;j++) s.box(steel,ash,0,5.76,-18.21+j*1.68,2.94,.21,.68,.08)
  s.box(steel,ink,-.56,5.69,-5.4,3.72,.32,8.14,.15)
  s.box(steel,edge,-.62,5.72,-5.36,3.24,.32,7.75,.12)
  for(let j=0;j<3;j++) s.box(polymer,ink,0,5.91,-7.3+j*.77,1.42,.06,.26)
  for(let i=0;i<8;i++) {
    const z=5.77-i*.92
    s.box(polymer,ink,-3.07,2.98,z,.23,3.92,.51,.06,.23)
    s.box(steel,ash,-3.16,2.98,z-.26,.15,3.77,.1,0,.23)
  }
  for(let i=0;i<3;i++) s.box(polymer,ink,-3.07,2.98,-22.22+i*.9,.29,3.68,.49,.1,.23)
  s.box(steel,ink,0,2.93,6.83,3.61,3.97,.48,.22)
  s.drum(steel,ash,0,3.1,7.07,1.31,.52)
  s.drum(steel,black,0,3.1,7.36,1,.35)
  screw(s,0,3.1,7.55,'z',.58)
  s.box(polymer,orange,0,1.57,7.28,1.35,.25,.51)
  for(let i=0;i<4;i++){
    s.box(steel,ash,0,1.6+i*.81,7.12,3.32,.15,.13)
    s.box(steel,black,0,1.6+i*.81,7.18,2.82,.21,.08)
  }
  s.box(steel,edge,0,.83,6.81,4.36,.13,.23)
  s.box(polymer,orange,-3.07,2.9,-17.67,.18,3.82,.24,0,.23)
  s.box(polymer,orange,-3.07,2.9,-18.47,.18,3.82,.55,0,.23)
  posts(s,-21.65,5.37,6.68,1.63)
  decal(anim,'V09 // VALE','▶  AFTERLIGHT   3309',9.96,2.2,-3.09,2.72,-11.93)
  b.bake();s.bake()
}

function shotgun(body,pump,mats) {
  const b=batch(body,mats),p=batch(pump,mats)
  b.box(wood,0x915638,0,-4.68,8.45,7.42,9.53,26,1.98,.28)
  b.box(fabric,0x352e27,0,-6.19,14.46,7.81,10.02,4.91,1.47,.28)
  for(let i=0;i<2;i++) b.box(fabric,0x836e4b,0,-5.79-i*.62,12.96+i*2.31,7.95,10.18,.85,.41,.28)
  b.box(steel,blue,0,.9,-6,8.4,9.65,25.25,1.46)
  b.box(steel,black,0,1.3,-6,7.41,9.88,25.5,1.8)
  b.drum(steel,black,0,3.74,-43.36,2.66,51.5)
  b.drum(steel,ash,0,3.77,-18.82,2.86,1.6)
  b.drum(steel,0x394554,0,-1.13,-38.67,2.01,41)
  b.box(steel,ink,0,5.83,-42.67,1.74,1.89,49,.25)
  for(let i=0;i<10;i++) b.box(steel,ash,0,6.83,-21.6-i*4.57,1.82,.3,2.76,.1)
  for(let z of [-54,-51,-48]) b.drum(polymer,0xed9928,0,3.76,z,2.77,1.27)
  b.box(steel,blue,0,1.25,-57,5.94,10.31,2.35,.8)
  screw(b,-3,1.23,-57)
  b.box(steel,black,0,6.21,-8,5.39,1.53,20,.55)
  for(let i=0;i<12;i++) b.box(steel,ash,0,6.95,-16.42+i*1.42,4.99,.39,.77,.08)
  b.box(polymer,ink,0,2,6.48,4.07,5.47,1.47,.5)
  b.box(steel,black,0,1.9,6.37,6.02,4.75,1.18,.36)
  b.box(steel,0x48515b,0,2.31,7.09,3.74,2.17,.33,.13)
  screw(b,-2.55,2.63,7,'z',.35)
  screw(b,2.55,2.63,7,'z',.35)
  b.box(polymer,orange,0,2,7.22,2.9,1.05,.46,.15)
  b.box(steel,black,-4.13,.8,-5,1.69,6.79,20,.74)
  for(let i=0;i<5;i++) {
    const z=3-i*3.89
    b.drum(polymer,0xc33222,-5.83,.93,z,1.73,9.57,'y')
    b.drum(steel,brass,-5.83,5.29,z,1.75,2.04,'y')
    b.drum(steel,0xf7cb80,-5.83,6.38,z,1.91,.3,'y')
    b.drum(steel,0x593018,-5.83,6.55,z,.89,.18,'y')
    b.drum(steel,edge,-5.83,6.64,z,.72,.23,'y')
    b.box(polymer,ink,-6,.35,z,3.89,3.71,3.91,.31)
    b.box(fabric,0x665740,-6,.35,z,4.02,3.01,3.83,.3)
    for(let side of [-1,1])b.box(fabric,0xb59969,-8.02,.35+side*1.09,z,.14,.11,3.36)
    b.drum(polymer,0xefe0ba,-5.83,3.45,z,1.75,.25,'y')
    b.drum(steel,black,-5.83,6.55,z,1.26,.11,'y')
    b.drum(steel,brass,-5.83,6.62,z,1.05,.11,'y')
    b.box(polymer,0xf6d59d,-7.55,2.84,z,.16,.35,.46)
  }
  p.box(wood,0xb1693a,0,-.93,-32,8,9.33,22,1.64)
  for(let i=0;i<12;i++)p.box(wood,0x894420,0,-1.19,-23.31-i*1.6,8.62,9.25,.96,.44)
  p.box(steel,black,0,-.87,-42.82,8.47,9.67,1.03,.45)
  posts(b,-65.12,1.15,8.05,1.74)
  b.bake(); p.bake()
}
function carbine(body,mag,mats) {
  const b=batch(body,mats),m=batch(mag,mats)
  b.box(polymer,ink,0,-6.32,.81,5,12.6,6.7,1,-.2)
  b.box(polymer,black,0,-.35,15.54,7.89,10.52,24,1.4)
  b.drum(steel,ash,0,2.34,12,3.8,22)
  for(let i=0;i<4;i++) b.drum(polymer,ink,0,2.34,11+i*2.86,3.97,1)
  b.box(steel,0x5a6459,0,.34,-5.88,8.69,11.66,28.32,1.07)
  b.box(polymer,ink,0,3.29,-6,9.07,6.65,29,.89)
  b.box(steel,sage,0,3.85,-6,9.18,5.65,28.37,.94)
  b.box(steel,black,0,4.36,-6,7.54,6.49,29.21,.78)
  b.box(steel,ash,0,4.43,8.74,12,1.89,2.57,.5)
  b.box(polymer,black,0,4.47,9.49,10.46,1.69,2.74,.27)
  b.box(steel,ink,-4.55,3.36,-9.6,.26,2.91,16.46,.09)
  b.box(steel,edge,-4.74,3.44,-7.36,.27,2.24,11.52,.12)
  for(let i=0;i<8;i++) b.box(polymer,ink,-4.9,3.44,-5.46-i*.95,.17,2.11,.47,0,.3)
  screw(b,-4.56,3.48,4)
  screw(b,-4.41,-2.35,-5)
  b.drum(steel,ink,-4.44,-1,1.42,1.56,.76,'x')
  b.box(steel,ash,-5.17,-.73,.21,1.24,1,4.31,.42,.31)
  b.drum(glow,orange,-5.86,-.45,-.91,.32,.18,'x')
  b.box(steel,black,0,-4.81,-14.16,8.97,4.44,12.64,.51,-.08)
  m.box(polymer,blue,0,-12.11,-15.25,7.07,18.76,11.36,.85,.15)
  for(let i=0;i<4;i++)m.box(polymer,ink,-3.51,-12.19,-11.39-2.36*i,.64,16,1.15,.2,.15)
  m.box(fabric,orange,0,-14.23,-15.59,7.84,2.39,12,.27,.15)
  b.drum(steel,black,0,2.41,-39,2.46,41)
  b.box(steel,0x5e695f,0,2.24,-33.37,8.27,9.22,26.23,1.46)
  b.box(steel,black,0,6.74,-19.1,5.22,1.72,55,.42)
  b.box(steel,ink,-4.07,1.86,-34.27,.43,3.74,21.38,.14)
  for(let i=0;i<8;i++){
    let z=-24.5-2.73*i
    b.box(steel,ash,-4.36,1.86,z,.72,4.45,1.13,.16)
    b.box(polymer,ink,-3.04,6.07,z,1.39,.12,1.65,0,0,0,.79)
  }
  for(let i=0;i<30;i++) b.box(steel,0x515961,0,7.68,7.1-i*1.8,5.73,1,1.03,.19)
  b.drum(steel,ash,0,2.41,-55.4,2.94,8.53)
  for(let i=0;i<5;i++) b.drum(steel,ink,0,2.41,-52.56-i*1.41,3.09,.91)
  b.box(fabric,0xf29531,0,2.24,-23.77,9.29,9.64,3.15,.54,-.05)
  b.box(fabric,ink,0,2.24,-24.14,9.39,9.77,.75,.45,-.05)
  b.box(steel,black,0,5.19,-46.56,6.54,8.24,2.42,.63)
  b.box(steel,ash,0,9.12,-46.56,1.22,3.8,1.66,.22)
  b.box(polymer,black,0,8.84,-8.47,9.17,2.97,11.59,.45)
  b.box(steel,blue,0,10.27,-8.47,10.33,1.03,10.73,.36)
  for(let side of [-1,1]){
    b.box(steel,blue,side*4.52,14.03,-8.9,1.15,8.5,6.95,.45)
    b.box(polymer,ink,side*4.52,14.03,-8.9,1.37,7.62,5.97,.45)
    b.box(steel,black,side*3.73,17.91,-8.9,1.19,3.22,6.95,.34,0,0,side*.78)
    b.box(steel,ash,side*4.52,13.64,-5.33,1.17,6.69,.53,.21)
  }
  b.box(steel,blue,0,18.67,-8.9,6.89,1.32,6.95,.42)
  b.box(steel,ink,0,10.62,-4.11,7.34,2.58,4.39,.47)
  b.drum(steel,black,-5.68,12.74,-9.38,2.23,2.87,'x')
  b.drum(steel,ash,-7.13,12.74,-9.38,1.93,.47,'x')
  screw(b,-7.37,12.74,-9.38,'x',1.47)
  screw(b,-4.67,8.96,-5.66,'x',.83)
  b.drum(glow,0xff3122,0,14.63,-8.8,.24,.24)
  for(let side of [-1,1]){
    for(let j=0;j<2;j++)screw(b,side*4.57,11.05+j*5.49,-5.03,'z',.39)
    b.box(polymer,0x866752,side*4.52,15.23,-4.98,1,.46,.19)
    b.box(polymer,black,side*4.49,4.45,10.14,2.59,1.79,1.98,.21)
    for(let j=0;j<5;j++)b.box(steel,blue,side*(3.51+j*.5),4.43,11.14,.22,1.42,.24,.06)
    screw(b,side*2.54,4.54,11.01,'z',.51)
  }
  b.box(steel,black,0,4.64,10.27,4.06,2.47,1.84,.32)
  b.box(polymer,orange,0,4.89,11.2,1.89,.38,.19)
  b.drum(steel,black,-4.52,-2.36,-17.84,.83,.5,'x')
  b.box(polymer,orange,-4.55,3.08,2.12,.15,2.91,.79,0,.22)
  b.box(polymer,orange,-4.55,3.08,1.38,.15,2.91,.37,0,.22)
  const glass=new T.Mesh(new T.PlaneGeometry(8.13,6.81),
    new T.MeshPhongMaterial({color:0x35b5d8,specular:0x3ec8fc,transparent:true,opacity:.1,depthWrite:false}))
  body.add(glass);glass.position.set(0,14.48,-9.2)
  decal(body,'NYX  //  4','  01442B  +  0630',7.63,1.81,-4.4,-1.94,-13.43)
  decal(body,'▲  TOR',' •  III  • ',4.12,1.17,0,10.77,-1.88,0)
  b.bake();m.bake()
}

// Continuous sleeve profile along the wrist-to-elbow axis. Each ring has
// independent slant so the wrinkles gather asymmetrically at the cuff.
function sleeve(b,from,to,left){
  const dir=to.clone().sub(from), len=dir.length()
  const q=new T.Quaternion().setFromUnitVectors(vec(0,0,1),dir.normalize())
  const rot=new T.Euler().setFromQuaternion(q)
  const place=(geo,c,type=fabric)=>{
    b.piece(geo,type,c,from.x,from.y,from.z,rot.x,rot.y,rot.z,1.53,len/28)
  }
  const profile=[[0,3.7],[2,4.68],[3,5.02],[5,5.24],[5.32,4.87],[6.35,5.98],[7,6.26],[8.8,6.64],[10,5.8],[11,6.54],[13,6.29],[15.3,7.34],[17.7,7.03],[20,6.62],[23,7.63],[25,7.2],[26.4,7.56],[30,7.99],[32,8.4],[34,7.38],[39,8.21],[44,8.85],[50,9],[len,9]]
  const pos=[],uv=[],idx=[],N=24
  for(let j=0;j<profile.length;j++){
    const [z,r]=profile[j]
    for(let k=0;k<=N;k++){
      const a=k*PI*2/N,p=j*(N+1)+k
      const g=j<=4?0:1
      const f=r+g*(.35*Math.cos(a*4+z*.31)+.16*Math.cos(a*7-z*.12)+.13*Math.cos(2*a+z))
      pos.push(Math.cos(a)*f,Math.sin(a)*f*.92,z+g*(.92*Math.cos(a+z*.11)+.19*Math.sin(a*3+z*.31)))
      uv.push(k/N,z/len)
      if(k<N&&j+1<profile.length) idx.push(p,p+1,p+N+1,p+1,p+N+2,p+N+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  place(g,0x67604b)
  function band(z,r,d,c,t=polymer){
    place(new T.CylinderGeometry(r,r,d,28).rotateX(PI/2).translate(0,0,z),c,t)
  }
  band(3.64,5.57,3.7,ink)
  band(3.64,5.68,2.98,0x494639,fabric)
  for(let z of [2.47,4.84])band(z,5.76,.15,0xb69366,fabric)
  band(7.38,6.73,1.1,0x302f29,fabric)
  if(left) {
    band(11.8,7.07,4.16,ink,fabric)
    band(11.75,7.21,3.59,0xf79a33,fabric)
    band(11.06,7.23,.46,ink,fabric)
    place(new RoundedBoxGeometry(5.8,2.3,5.6,1,.81).translate(0,6.93,11.9),black)
    place(new RoundedBoxGeometry(4.26,.5,3.58,1,.33).translate(0,8.01,11.9),ink,steel)
    for(let j=0;j<4;j++)place(new T.BoxGeometry(.52,.18,1.66).translate(-1.28+.86*j,8.36,11.9),j===3?orange:mint,glow)
  }
}

function hand(parent,mats,left,index) {
  const b=batch(parent,mats), tight=index===0
  const tan=0x655b47, dark=0x272524, suede=0x454239
  function finger(points,r=1) {
    let prev
    for(const [x,y,z] of points) {
      const v=vec(x,y,z)
      if(prev) {
        const d=v.clone().sub(prev),mid=v.clone().lerp(prev,.5)
        const geo=new T.CylinderGeometry(.92*r,r,d.length()+.5,10)
        geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.normalize()))
        b.piece(geo,fabric,suede,mid.x,mid.y,mid.z)
      }
      b.pad(fabric,dark,x,y,z,r,r,r)
      prev=v
    }
  }
  if(!left) {
    sleeve(b,vec(4,-8.6,7.94),vec(29,-22,61),false)
    b.pad(fabric,suede,3.46,-7.71,3.16,3.64,5.63,7.1,.05,-.13,-.21)
    b.pad(fabric,tan,1.87,-6.64,6.1,3.99,3.82,2.95,-.15,.16)
    b.pad(fabric,dark,.45,-6,4,4.68,4.61,3.58,-.15,.16)
    for(let i=0;i<3;i++)finger([[4,-5.88-2.24*i,-1+i*.47],[3,-6.21-2.24*i,-4+i*.58],[.24,-6.21-2.24*i,-4.55+i*.59],[-2,-6.21-2.24*i,-2.6+i*.7]],1.18)
    finger([[4.22,-4.15,-1],[4.44,-3.87,-4.64],[2.42,-4.12,-6.04],[.63,-4.12,-6.86]],1.19)
    finger([[.47,-4.42,5.66],[-2.63,-4.67,4.49],[-3.84,-4.29,1.47],[-3.67,-4.16,-1.63]],1.59)
    b.box(polymer,dark,1.62,-6.64,8.31,6.7,4.23,1.66,.71,.18,-.23,-.34)
    for(let j=0;j<3;j++)b.box(polymer,0x433d36,1.89,-5.51-j*1.12,9.32,4.26,.71,.71,.31,.13,-.24,-.34)
    b.box(polymer,dark,5.54,-7.74,2.25,2.97,8.56,7,.99,-.19,-.26,-.21)
  } else if(tight) {
    sleeve(b,vec(-5.13,-11.18,4.32),vec(-37,-26,51),true)
    b.pad(fabric,suede,-4.76,-8.38,-.51,3.76,5.48,7,-.4,-.12,.41)
    b.pad(fabric,dark,-4.79,-8.38,2.21,3.53,4.79,4.9,-.7,.43,.38)
    for(let i=0;i<4;i++) {
      let y=-5.74-i*2.03,z=-5.76+i*.58
      finger([[-5.51,y,z+4],[-4.87,y,z],[-1.25,y,z-1.15],[1.84,y,z-.71]],1.19)
      b.pad(polymer,dark,-7.12,y+.19,z+1.21,1.31,1.16,2.31,.02,.21)
    }
    finger([[-5.63,-6.74,.35],[-5.89,-4.55,-2.74],[-5.36,-3.58,-5.6],[-4.34,-3.58,-8.04]],1.47)
    b.pad(fabric,tan,-6.44,-4.42,-3.26,1.27,1.13,2.04,.28,.15)
    b.box(polymer,dark,-7.82,-8.35,.1,1.21,6.9,5.73,.63,-.23,-.23,.38)
    for(let j=0;j<4;j++){
      b.box(polymer,dark,-6.71-j*.46,-7.34-j*.77,4.36,5.23,.68,1.16,.31,.02,-.13,-.59)
      b.box(fabric,tan,-6.71-j*.46,-7.34-j*.77,4.89,3.15,.29,.46,.09,.02,-.13,-.59)
    }
  } else {
    const z=index===1?-33:-36.5
    const y=index===1?-1.63:1.21
    sleeve(b,vec(-5.86,y-8.09,z+6.24),vec(-35,-29,z+69),true)
    b.pad(fabric,suede,-3.55,y-5.21,z+1.6,4.86,3.67,7.55,.32,-.11,.71)
    b.pad(fabric,dark,-5.39,y-3.94,z+1.87,2.81,4.67,6.5,.41,-.18,.28)
    for(let i=0;i<4;i++){
      const dz=z-4.37+i*2.41
      finger([[-4.04,y-5.7,dz],[.6,y-6.25,dz],[4.86,y-4.53,dz],[5.19,y-1.27,dz]],1.38)
      b.pad(polymer,dark,-7.53,y-4.3,dz+.44,1.54,2.79,1.4,.18,.14,.48)
    }
    finger([[-6.45,y-4.58,z+4],[-6.66,y-.7,z+.4],[-5.7,y+1.31,z-3.83],[-4.99,y+2.06,z-6.61]],1.76)
    b.pad(fabric,tan,-7.37,y+.15,z-.88,1.4,1.64,3.45,.42,-.09)
    b.pad(polymer,dark,-6.05,y+1.95,z-4.64,1.54,1.56,2.85,.37,-.14)
    b.box(polymer,dark,-7.64,y-5.62,z+4.15,2,5.26,6.14,.96,.52,-.08,.61)
  }
  b.bake()
}

function fireball(root) {
  const map=paint(512,512,(c,w,h)=>{
    c.translate(w/2,h/2)
    const glow=c.createRadialGradient(0,0,0,0,0,256)
    for(let [offset,col] of [[0,'#fff'],[.14,'#fff7cb'],[.33,'#ff932aaf'],[.5,'#ff60144a'],[1,'#ff450000']]) glow.addColorStop(offset,col)
    c.fillStyle=glow;c.fillRect(-256,-256,512,512)
    c.globalCompositeOperation='lighter'
    for(let i=0;i<11;i++) {
      c.rotate(PI*2/11+.24*rnd())
      c.beginPath();c.moveTo(-8,0)
      c.lineTo(-12-rnd()*16,39)
      c.lineTo(-21+rnd()*42,94+rnd()*149)
      c.lineTo(18+rnd()*14,39);c.lineTo(12,0)
      c.fill()
    }
  })
  const m=new T.SpriteMaterial({map,depthWrite:false,blending:T.AdditiveBlending,transparent:true,toneMapped:false})
  const sp=new T.Sprite(m);root.add(sp)
  return sp
}

// Ejections and drifting vapor are independent of subsequent recoil.
function effects(camera,mats) {
  const vapor=paint(256,256,(c,w,h)=>{
    for(let i=0;i<29;i++){
      const x=128+(rnd()-.5)*128,y=128+(rnd()-.5)*116
      const p=c.createRadialGradient(x,y,0,x,y,20+rnd()*42)
      p.addColorStop(0,'#b5c4d27d');p.addColorStop(1,'#b5c4d200')
      c.fillStyle=p;c.fillRect(0,0,w,h)
    }
  })
  const pool=Array.from({length:4},()=>{
    const shell=group(camera), body=group(shell)
    const b=batch(body,mats)
    b.drum(steel,0xe6b060,0,0,0,.6,2.7)
    b.drum(steel,0x6f5633,0,0,1.19,.67,.42)
    b.drum(steel,0xffbf66,0,0,1.39,.73,.23)
    b.drum(polymer,ink,0,0,-1.36,.47,.15)
    b.bake()
    const smoke=new T.Sprite(new T.SpriteMaterial({map:vapor,depthWrite:false,transparent:true}))
    camera.add(smoke)
    smoke.visible=shell.visible=false
    return {smoke,shell,t:1,origin:vec(),muzzle:vec()}
  })
  let next=0
  function emit(root,i,y,z){
    const f=pool[next++%pool.length]
    f.t=0;f.i=i
    root.updateMatrix()
    f.origin.set(3,4,i===0?-6:-9).applyMatrix4(root.matrix)
    f.muzzle.set(0,y,z).applyMatrix4(root.matrix)
    f.smoke.material.rotation=PI*rnd()
    f.shell.scale.setScalar(i===0?.01:.013)
  }
  function tick(dt){
    for(const f of pool){
      if(f.t>=1)continue
      f.t+=dt;const t=f.t
      f.smoke.position.copy(f.muzzle).addScaledVector(drift,t)
      f.smoke.scale.setScalar(.11+t*.42)
      f.smoke.material.opacity=clamp(.23-t*.61)
      f.smoke.visible=t<.37
      const a=t-(f.i===1?.38:0)
      f.shell.visible=a>=0&&a<.45
      f.shell.position.copy(f.origin)
      f.shell.position.x+=a*1.56;f.shell.position.z+=a*.28
      f.shell.position.y+=a*(1.46-a*5.83)
      f.shell.rotation.set(t*31,t*13+PI*.5,-t*21)
    }
  }
  const drift=vec(-.16,.41,-.26)
  return {emit,tick}
}

export function makeView(camera) {
  const mats=surfaces()
  const root=group(camera)
  root.scale.setScalar(.01)
  const models=[pistol,shotgun,carbine].map((create,i)=>{
    const body=group(root),anim=group(body),support=group(body)
    create(body,anim,mats)
    hand(body,mats,false,i)
    hand(support,mats,true,i)
    body.visible=false
    return {body,anim,support}
  })
  const fx=effects(camera,mats)
  const flare=fireball(root)
  const light=new T.PointLight(0xffab4d,0,1.28,1.8)
  root.add(light)
  let mx=0,my=0,phase=0,pump=1,prevKick=0
  const at=[[13.5,-11.5,-39,.132,.016,6.68,2.45,-24.63],[17.2,-14.15,-34.4,.136,.009,8.05,3.74,-69.8],[18.3,-18.14,-34.31,.149,.028,14.63,2.41,-60.4]]
  function update({index=0,time=0,dt=.016,move=0,run=0,aim=0,kick=0,reload=0,swap=0,flash=0,lookX=0,lookY=0,shove=0,heal=0}) {
    for(let i=0;i<3;i++)models[i].body.visible=i===index
    const {anim,support}=models[index]
    const [x,y,z,yaw,pitch,sight,barrelY,barrelZ]=at[index]
    mx=T.MathUtils.damp(mx,T.MathUtils.clamp(lookX,-45,45),12,dt)
    my=T.MathUtils.damp(my,T.MathUtils.clamp(lookY,-45,45),12,dt)
    phase+=dt*(8.9+run*4)*(.4+.6*move)
    const loading=Math.sin(PI*reload),free=1-aim
    const rack=Math.sin(PI*clamp((reload-.68)*5))
    const impact=Math.sin(PI*clamp((1-shove)*1.3))
    const recover=Math.sin(PI*shove)
    const aid=Math.sin(PI*heal)
    const bob=move*free
    const recoil=kick*kick
    let spread=Math.min(1,.97*camera.aspect)
    root.position.set(
      (-8*impact+6*aid+free*((x+Math.sin(time*1.83)*.19+Math.sin(phase)*move*(.71+.49*run)+mx*.033)*spread-2.71*run)-5.2*loading+recoil*.23)*.01,
      (5*impact-16*aid+free*y-aim*sight+Math.cos(time*2.5)*.14*free+Math.sin(phase*2)*bob*(.43+run*.34)-my*.032*free+recoil*1.19-swap*24-3.5*loading+rack*2.9-run*4.77)*.01,
      (z-22*impact+recoil*(index===1?6.81:3.85)-aim*2.4-run*1.5+loading*1.31+swap*2)*.01
    )
    root.rotation.set(
      -.1*recover-.32*aid+pitch*free+recoil*[.19,.106,.051][index]+.24*loading-.33*swap-.21*run+my*.0003*free,
      yaw*free*spread+.33*loading+impact*.54+.35*run+mx*.00028*free,
      -.043*free+recoil*.055-loading*.77+.62*recover-.17*rack-swap*.6+.22*run+Math.sin(phase)*bob*.026,
      'YXZ'
    )
    if(index===0) anim.position.z=4.1*recoil+4.8*rack
    if(index===1) {
      if(kick>prevKick)pump=0
      pump=Math.min(1,pump+dt*1.53)
      anim.position.z=8.76*Math.sin(PI*clamp((pump-.46)/.53))+rack*8.76
    }
    // Stagger the off-hand, magazine and chamber animations.
    const reach=T.MathUtils.smoothstep(reload,.02,.18)*(1-T.MathUtils.smoothstep(reload,.61,.83))
    const drop=T.MathUtils.smoothstep(reload,.17,.36)*(1-T.MathUtils.smoothstep(reload,.42,.61))
    if(index===2) anim.position.y=-drop*23
    support.position.y=-reach*(index===0?7:index===1?6:10)-drop*(index===2?23:17)
    support.position.x=reach*(index===0?1.3:index===1?-1.33:1.54)
    support.position.z=(index===1?anim.position.z:0)+reach*(index===0?4.51:21.32)
    if(kick>prevKick&&kick>.1)fx.emit(root,index,barrelY,barrelZ)
    prevKick=kick
    fx.tick(dt)
    flare.visible=flash>.01
    if(flare.visible) {
      flare.position.set(0,barrelY,barrelZ)
      flare.material.rotation=rnd()*PI
      flare.material.opacity=clamp(flash*1.81)
      flare.scale.setScalar((15+rnd()*21)*(index===1?1.72:1)*(.6+.4*flash))
    }
    light.position.set(-6,barrelY+3,barrelZ*.83)
    light.intensity=flash*1.64
  }
  return {update}
}
