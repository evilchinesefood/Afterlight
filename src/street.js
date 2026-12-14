import * as T from 'three'
import {surfaceMap} from './prop-shapes'
import {scenery} from './scenery'
import {furniture} from './furniture'
import {roadside} from './roadside'
import {sidewalks} from './sidewalks'
import {streetLights} from './wet'

// One compact sheet for painted steel, signal lenses and road signs.
function streetAtlas(random) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 512
  const g = canvas.getContext('2d',{willReadFrequently:true})
  const rect = (x,y,w,h,c) => { g.fillStyle=c; g.fillRect(x,y,w,h) }
  const label = (text,y,size,c='#faf8de',width=478) => {
    g.font='900 '+size+'px Arial,sans-serif'
    g.textAlign='center'
    g.fillStyle=c
    g.fillText(text,256,y,width)
  }
  function tile(i,color) {
    g.restore()
    g.save()
    g.translate((i%4)*512, Math.floor(i/4)*256)
    g.beginPath();g.rect(0,0,512,256);g.clip()
    rect(0,0,512,256,color)
  }
  function border(color,w=7,d=14) {
    g.strokeStyle=color
    g.lineWidth=w
    g.strokeRect(d,d,512-2*d,256-2*d)
  }
  function weather(n,c,r=1) {
    g.fillStyle=c
    for(let i=0;i<n;i++){
      const x=random()*512,y=random()*256,s=1+random()*r
      for(let j=0;j<12;j++)
        g.fillRect(x+(random()-.5)*s,y+(random()-.5)*s,random()*s*.35,random()*s*.6)
    }
  }
  function drip(n,c) {
    for(let i=0;i<n;i++) rect(random()*512,random()*256,random()*2,random()**5*100,c)
  }
  function circle(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()
  }
  function bolt(x,y,r){
    circle(x+1,y+2,r+1,'#130c08aa')
    circle(x,y,r,'#817974')
    circle(x-1,y-1,r*.59,'#ddd9c4')
    rect(x-r*.48,y,r,.84,'#4e4539')
  }
  g.save()
  tile(0,'#fcfcfc')
  drip(420,'#13090015')
  weather(600,'#20140c24',3)
  weather(75,'#623e2b4a',12)
  for(let i=0;i<65;i++)rect(random()*512,random()*256,random()*80,1,'#3d353539')
  tile(1,'#2b3131')
  // The etched reflectors stay legible when a street loses power.
  const lens=g.createRadialGradient(216,78,6,256,128,141)
  lens.addColorStop(0,'#fffaf0');lens.addColorStop(.51,'#dddace')
  lens.addColorStop(.85,'#969992');lens.addColorStop(1,'#5e6061')
  rect(0,0,512,256,lens)
  for(let j=0;j<20;j++)for(let i=0;i<21;i++){
    const x=14+i*24+(j%2)*12,y=7+j*13
    g.fillStyle='#0c141634'
    g.beginPath();g.ellipse(x,y,10,5,0,0,2*Math.PI);g.fill()
    g.fillStyle='#fdfce6ab'
    g.beginPath();g.ellipse(x,y-2,7,3,0,0,2*Math.PI);g.fill()
  }
  tile(2,'#252e31')
  border('#b3ac98',4,8)
  rect(37,26,438,145,'#171b17')
  g.strokeStyle='#f16f36';g.lineWidth=21;g.lineCap='round'
  for(let i=0;i<5;i++){
    g.beginPath();g.moveTo(187+i*34,88)
    g.lineTo(181+i*36,41+[33,4,1,7,16][i]);g.stroke()
  }
  rect(183,80,153,52,'#fb7a37')
  rect(219,108,89,43,'#fb7a37')
  label('WAIT',232,55,'#ebe7d1',305)
  for(const x of [23,488])for(const y of [25,232])bolt(x,y,9)
  tile(3,'#e7e0bf')
  border('#252f2d')
  rect(22,23,468,78,'#9e301d')
  label('D A N G E R',86,76)
  for(const x of [32,474])for(const y of [35,217])bolt(x,y,7)
  label('QUARANTINE',172,76,'#262826',433)
  label('RESTRICTED  AREA',220,40,'#262826')
  tile(4,'#215950')
  border('#dcdcba')
  label('↑  NORTH',96,85)
  label('FOREST RD',210,118)
  tile(5,'#174b43')
  border('#e7e6d1',9,10)
  label('M A I N    S T',183,148,undefined,421)
  for(const x of [27,485])for(const y of [36,220])bolt(x,y,8)
  tile(6,'#f7f1da')
  border('#141b1e')
  label('SPEED LIMIT',85,65,'#141b1e')
  label('35',218,138,'#141b1e')
  tile(7,'#ebe7d3')
  border('#292d2b')
  label('ROAD',112,98,'#252626')
  label('CLOSED',211,102,'#252626')
  for(const x of [34,478])for(const y of [36,220])bolt(x,y,9)
  g.restore()
  for(let i=2;i<8;i++){
    g.save()
    g.translate((i%4)*512, Math.floor(i/4)*256)
    g.beginPath();g.rect(0,0,512,256);g.clip()
    weather(320,'#473c2b2a',6)
    weather(70,'#6351474d',11)
    drip(300,'#30261820')
    g.restore()
  }
  // A repeating grain field keeps the weathering consistent.
  const grain=new Int8Array(65536)
  for(let i=0;i<grain.length;i++)grain[i]=Math.round((random()-.53)*39)
  const pixels=g.getImageData(0,0,canvas.width,canvas.height)
  const p=pixels.data
  for(let i=0;i<p.length;i+=4){
    const noise=grain[(i>>>2)&65535]
    p[i]+=noise;p[i+1]+=noise;p[i+2]+=noise
  }
  g.putImageData(pixels,0,0)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

export function street(ctx) {
  let state=108344
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const {PI}=Math
  const white=0xffffff
  const lamps=[],litterSites=[],vanRoofs=[]
  const {material,models}=furniture(surfaceMap('furniture'))
  const props=scenery(ctx,'Street furniture',material)
  ctx.finishStreet=items=>{
    sidewalks(ctx,items,props,models)
    props.bake()
    roadside(ctx,items,litterSites)
    for(const [x,z,w,d,h,roof] of vanRoofs)ctx.solid(x,z,w,d,h,'prop',0,roof).surface='metal'
    ctx.solid(14,-107.94,.383,.383,20,'prop').surface='metal'
    delete ctx.finishStreet
  }
  function source(x,y,z,hue,id){
    const p=new T.Vector3(x,y,z).applyQuaternion(group.quaternion).add(group.position)
    lamps.push([p.x,p.y,p.z,hue,id])
  }
  const paint=new T.MeshLambertMaterial({map:streetAtlas(rand),vertexColors:true})
  // Keep the heavier street fittings in their own spatial batch.
  paint.userData.cellSize=12
  state=4772236
  const lit=new T.MeshBasicMaterial({map:paint.map,color:new T.Color(3,3,3),vertexColors:true})
  lit.onBeforeCompile=shader=>{
    shader.uniforms.circuits=ctx.streetUniforms.circuits
    shader.vertexShader='uniform float circuits;\n'+shader.vertexShader.replace('#include <color_vertex>',`
       #include <color_vertex>
       if(position.y>4.5)vColor.rgb*=1.-.992*smoothstep(.56,.69,circuits);
    `)
  }
  const boxG=new T.BoxGeometry()
  const rods=new Map()
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3(), normal=new T.Vector3()
  const yAxis=new T.Vector3(0,1,0), rot=new T.Quaternion(), axis=new T.Vector3()
  const mat=new T.Matrix4(), color=new T.Color(), point=new T.Vector3()
  const buffers=()=>({position:[],normal:[],color:[],uv:[],index:[],detail:[]})
  let data, lights, group
  function begin(x,z,angle=0){
    group=new T.Group()
    group.position.set(x,0,z)
    group.rotation.y=angle
    data=buffers()
    lights=buffers()
  }
  function finish(){
    for(const ds of [data,lights]){
      if(!ds.position.length)continue
      const geo=new T.BufferGeometry()
      geo.setIndex(ds.index.concat(ds.detail))
      geo.userData.detail=ds.detail.length
      for(const key of ['position','normal','color','uv']) geo.setAttribute(key,new T.Float32BufferAttribute(ds[key],key==='uv'?2:3))
      const mesh=new T.Mesh(geo,ds===data?paint:lit)
      mesh.castShadow=mesh.receiveShadow=ds===data
      group.add(mesh)
    }
    return group
  }
  function add(){ctx.add(finish())}
  function vertex(ds,x,y,z,u,v,t){
    ds.position.push(x,y,z)
    ds.normal.push(normal.x,normal.y,normal.z)
    // Fade into contact shadow near the road on rubber, paint and litter.
    const shade=y<.44?.43+.57*Math.max(0,y)/.44:1
    ds.color.push(color.r*shade,color.g*shade,color.b*shade)
    if(t<0)t=t===-1?1:0
    ds.uv.push(((t%4)+.016+.968*u)*.25,1-(Math.floor(t/4)+.984-.968*v)*.5)
  }
  function quad(p,q,r,s,col,t=0,face=0){
    if(face<0)return quad(q,p,s,r,col,t,1)
    const ds=t<0?lights:data
    color.set(col)
    a.fromArray(p); b.fromArray(q); c.fromArray(r)
    normal.subVectors(b,a).cross(c.sub(a)).normalize()
    const k=ds.position.length/3
    ds.index.push(k,k+1,k+2,k,k+2,k+3)
    vertex(ds,...p,0,0,t);vertex(ds,...q,1,0,t)
    vertex(ds,...r,1,1,t);vertex(ds,...s,0,1,t)
    // Only the open sheets require a reverse face. Let WebGL cull the
    // hidden sides of solid bodies, wheels, poles and street furniture.
    if(ds===data&&!face){
      normal.negate()
      ds.index.push(k+4,k+6,k+5,k+4,k+7,k+6)
      vertex(ds,...p,0,0,t);vertex(ds,...q,1,0,t)
      vertex(ds,...r,1,1,t);vertex(ds,...s,0,1,t)
    }
  }
  function geom(geo,col,t,detail,count=geo.index.count){
    const ds=t<0?lights:data
    color.set(col)
    const {position,normal:n,uv}=geo.attributes
    const k=ds.position.length/3
    const out=detail&&ds===data?ds.detail:ds.index
    for(let i=0;i<count;i++)out.push(k+geo.index.getX(i))
    for(let j=0;j<position.count;j++){
      point.fromBufferAttribute(position,j).applyMatrix4(mat)
      normal.fromBufferAttribute(n,j).transformDirection(mat)
      vertex(ds,point.x,point.y,point.z,uv.getX(j),uv.getY(j),t)
    }
  }
  function box(x,y,z,w,h,d,col,t=0,rz=0,ry=0,rx=0){
    rot.setFromEuler(new T.Euler(rx,ry,rz))
    mat.compose(a.set(x,y,z),rot,b.set(w,h,d))
    geom(boxG,col,t,Math.max(w,h,d)<.31||w*h+h*d+d*w<.089)
  }
  function rod(p,q,r,col,n=7,t=0,cap=true){
    // Nested cylinders and inlaid wheel rims only need the outward cap.
    let k=n+(cap?100:0)
    if(!rods.has(k))rods.set(k,new T.CylinderGeometry(1,1,1,n,1,!cap))
    a.fromArray(p); b.fromArray(q); axis.subVectors(b,a)
    const len=axis.length()
    rot.setFromUnitVectors(yAxis,axis.normalize())
    mat.compose(a.add(b).multiplyScalar(.5),rot,b.set(r,len,r))
    const geo=rods.get(k)
    geom(geo,col,t,len<.31&&r<.245||r<.044&&len<1.68,cap===1?n*9:geo.index.count)
  }
  function board(x,y,z,w,h,d,t){
    box(x,y,z,w,h,d,0x777772)
    quad([x-w/2,y-h/2,z+d*.5+.004],[x+w/2,y-h/2,z+d*.5+.004],[x+w/2,y+h/2,z+d*.5+.004],[x-w/2,y+h/2,z+d*.5+.004],white,t,1)
  }
  const dark=0x1a1c1b, iron=0x49504f, steel=0x979991
  function car(x,z,yaw,col,style='sedan'){
    const roof=style==='wagon'||style==='wreck'||style==='ambulance'?1.76:1.43
    if(style==='police'){
      begin(x,z,yaw)
      for(const s of [-1,1])source(.36*s,roof+.185,-.04,s>0?0xff201a:0x326bff,-2)
    }else{
      rand() // legacy windshield choice, part of the seeded street layout
      if(style==='ambulance'){
        begin(x,z,yaw)
        for(const s of [-1,1])source(.427*s,2.166,1.029,s>0?0xfb371c:0x4778ff,-2)
      }
    }
    ctx.motor.put(x,z,yaw,col,style)
    const w=Math.abs(Math.cos(yaw)),d=Math.abs(Math.sin(yaw))
    ctx.solid(x,z,1.9*w+3.27*d,4.32*w+1.67*d,roof,'prop',0)
    if(style==='service'||style==='ambulance'){
      const offset=style==='service'?-.527:-.889
      vanRoofs.push([x+offset*Math.sin(yaw),z+offset*Math.cos(yaw),1.8*w+2.58*d,2.58*w+1.8*d,(style==='service'?2.172:2.44)-roof,roof])
    }
  }

  function barricade(x,z,angle,sign=0){
    begin(x,z,angle)
    if(sign){
      for(const s of [-1,1])box(s*.385,1.279,0,.065,.68,.067,steel)
      board(0,1.537,.042,1.565,.833,.058,sign)
      box(-.96,1.173,0,.221,.169,.197,dark)
      rod([-.96,1.227,0],[-.96,1.4,0],.107,0xff8125,9,-1)
    }
    const a=Math.abs(Math.cos(angle)),b=Math.abs(Math.sin(angle))
    const owner=ctx.solid(x,z,2.621*a+.24*b,2.621*b+.24*a,sign?1.941:1.1,'prop',32,0,finish())
    owner.surface='wood'
    props.place(models.barrier,x,-.004,z,angle,{owner,near:11})
    ctx.shadow(x,z,3.11*a+b,3.11*b+a,.62)
  }
  function cone(x,z,down=false){
    const heading=rand()*6
    props.place(down?models.fallenCone:models.cone,x,0,z,heading,{near:10,range:58,small:53})
    ctx.shadow(x+(down?.23*Math.sin(heading):0),z+(down?.23*Math.cos(heading):0),.72,.72,.69)
  }
  // Traffic lamps sit flush against the metal backing. Draw the front
  // glass as a disc rather than two overlapping capped cylinders.
  const lens=new T.CircleGeometry(.16,10)
  function signal(x,z,angle){
    begin(x,z,angle)
    rod([0,0,0],[0,5.869,0],.119,iron,9)
    rod([0,0,0],[0,.888,0],.213,iron,8,0,1)
    rod([0,.887,0],[0,1.96,0],.14,iron,8,0,1)
    box(0,.11,0,.48,.221,.48,steel)
    rod([0,5.691,0],[10.85,5.691,0],.085,iron,8)
    rod([0,4.41,0],[1.44,5.691,0],.069,iron,6)
    rod([0,5.69,0],[10.753,5.312,0],.038,iron,5)
    for(let i=0;i<3;i++){
      const u=[2.94,6.04,9.321][i]
      const tilt=i===0&&z<8?.232:0
      box(u,4.846,0,.572,1.422,.263,0x191e1d,0,tilt)
      box(u,4.846,.12,.523,1.384,.06,0xc4873d,0,tilt)
      box(u,4.846,.154,.479,1.341,.025,0x1a1c1b,0,tilt)
      rod([u-.17,5.678,0],[u-.17,5.347,0],.049,dark)
      for(let l=0;l<3;l++){
        const h=4.846+(1-l)*.429, v=u+(l-1)*tilt*.429
        mat.makeTranslation(v,h,.208)
        const active=l===0&&!tilt
        if(active)source(v,h,.248,0xff3221,-1)
        geom(lens,active?0xff4123:[0x451915,0x534428,0x1a3530][l],active?-1:1)
        box(v,h+.167,.28,.334,.032,.254,dark,0,tilt)
      }
    }
    board(1.05,3.547,0,2.179,.568,.085,5)
    box(0,2.251,.11,.39,.52,.22,0xa77841)
    box(0,2.251,.242,.33,.45,.045,dark)
    board(0,2.251,.274,.314,.424,.028,2)
    add()
    ctx.solid(x,z,.32,.32,5.83,'prop')
  }
  function lamp(x,z,angle,deferred=false){
    begin(x,z,angle)
    rod([0,0,0],[0,5.744,0],.071,iron,8,0,1)
    rod([0,0,0],[0,.726,0],.153,iron,8,0,1)
    rod([0,.702,0],[0,.866,0],.128,steel,8)
    rod([0,5.673,0],[.383,6.243,0],.07,iron,6)
    rod([.366,6.224,0],[.968,6.444,0],.061,iron,6)
    rod([.946,6.435,0],[1.911,6.44,0],.058,iron,6)
    box(1.981,6.43,0,.784,.175,.38,iron)
    box(2.04,6.324,0,.581,.078,.286,0x949289)
    source(2.04,6.266,0,lamps.length%4===3?0xadcfff:0xffbc69,lamps.length)
    add()
    if(deferred)(ctx.pineLights??=[]).push([x,z])
    else ctx.solid(x,z,.216,.216,6.12,'prop')
  }
  function wire(p,q,sag){
    let prev=p
    for(let i=1;i<=5;i++){
      const f=i/5
      const next=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f-4*f*(1-f)*sag,p[2]+(q[2]-p[2])*f]
      rod(prev,next,.021,dark,3,0,false)
      prev=next
    }
  }
  function utility(x,z,length,angle,transformer){
    begin(x,z,angle)
    rod([0,0,0],[0,8.468,0],.125,0x60463a,8,0,1)
    box(0,7.886,0,2.847,.147,.155,0x6a5740)
    box(0,6.475,0,1.73,.113,.123,0x5d4936)
    for(const s of [-1,1]){
      rod([0,7.027,.068],[s*1.083,7.887,.068],.029,iron,5)
      if(transformer && s===1){
        rod([.422,5.383,0],[.422,6.233,0],.285,steel,9)
        rod([.422,6.121,0],[.422,6.173,0],.315,iron,9)
        box(.227,5.581,0,.44,.094,.203,iron)
      }
    }
    for(const [u,v] of [[-1.263,7.88],[0,8.42],[1.263,7.88],[-.686,6.48],[.686,6.48]]){
      rod([u,v,0],[u,v+.283,0],.056,iron,6,0,1)
      rod([u,v+.169,0],[u,v+.237,0],.073,steel,6,0,false)
      if(length)wire([u,v+.253,0],[u,v+.253,length],v<7?1.003:1.688)
    }
    add()
    ctx.solid(x,z,.262,.262,8.49,'prop')
  }
  function hydrant(x,z){
    props.place(models.hydrant,x,-.014,z,-Math.sign(x)*1.08,{near:9,small:63})
    ctx.shadow(x,z,.774,.64,.8)
    ctx.solid(x,z,.437,.437,.92,'prop')
  }
  function bin(x,z,angle){
    const owner=ctx.solid(x,z,angle?1.22:2.07,angle?2.07:1.22,1.381,'prop',66)
    props.place(models.bin,x,-.014,z,angle,{owner,near:13})
    ctx.shadow(x,z,angle?1.84:2.53,angle?2.53:1.84,.77)
  }
  function litter(x,z){
    litterSites.push([x,z])
    // Preserve the existing layout after replacing the old generated
    // sheets and chips. This includes the collision order in older saves.
    for(let i=0;i<17*11;i++)rand()
  }

  car(-3.48,7.84,-.153,0x32373a,'police')
  car(3.92,1.19,PI-.15,0xbf7431,'taxi')
  car(-4.06,-12.32,-.108,0x64241b,'wreck')
  const wreck=smolder(ctx.scene,-4.25,1.045,-10.61)
  const fire=wreck.material.uniforms,drums=[]
  // Share the turbulence data, shaders and clock with both barrel fires.
  ctx.campFire=(x,z)=>{
    const drum=wreck.clone()
    drum.scale.setScalar(.307)
    drum.position.set(x,.885,z)
    ctx.scene.add(drum)
    drums.push(drum)
  }
  lamps.push([-4.25,1.42,-10.61,0xff5f14,-3])
  car(3.82,-18.52,-.61,0x386e7c,'fastback')
  car(-2.24,-25.57,1.954,0xd7d2bc)
  car(4.08,-41.32,PI,0x3b504a,'wagon')
  car(3.63,22.76,PI+.242,0xb74328,'fastback')
  barricade(3.34,7.973,-.18,3)
  cone(1.84,8.78)
  cone(4.63,9.26,true)
  cone(-2.08,5.72,true)
  cone(-1.49,4.09)
  barricade(-3.71,2.424,.161)
  barricade(-3.41,20.68,PI-.235,7)
  barricade(3.32,-33.39,.134,7)
  barricade(-3.21,-33,.084)
  signal(6.103,-5.832,-PI*.5)
  signal(-6.103,5.832,0)
  signal(-6.103,-41.832,0)
  signal(6.103,41.832,PI)
  begin(-6.07,-38.461)
  rod([.03,0,0],[.03,6.36,0],.111,steel)
  rod([.03,5.96,0],[6.183,5.96,0],.098,steel)
  rod([.03,4.211,0],[2.04,5.965,0],.077,steel)
  board(4.168,5.949,.071,4.263,2.051,.081,4)
  add()
  for(const s of [-1,1]){
    for(const z of [-36,0,36]){
      signal(36*s-5.808*s,z+6.085*s,PI*.5*s)
      const palette=[0x893526,0xadc0b8,0x37454c,0xc2b994]
      car(18*s+rand()*4,z-3.912,.5*PI+rand()*.49-.245,palette[Math.floor(rand()*4)],z===36?'wagon':s>0&&z===-36?'fastback':'sedan')
      if(z!==0)car(51*s,z+3.8,-.5*PI+rand()*.27,0xa58658,'taxi')
      if(z!==36)barricade(11*s,z+3.441,-PI*s*.5,7)
      bin(27.31*s,z-6.35,0)
      hydrant(10.72*s,z+6.121)
      litter(16*s,z-1.23)
    }
    for(const z of [-54,-18,18,54]){
      car(36*s-3.739,z+rand()*4,rand()>.5?.36:PI-.285,rand()>.5?0xc5bfa5:0x613531,z>0?'wagon':'sedan')
      lamp(6.17*s,z+6.287*s,s>0?PI:0)
      lamp(36*s+6.184,z+6.287,PI)
      hydrant(36*s-6.106,z+4.382)
      if(s===1)bin(6.256*s,z+1.16,PI*.5)
    }
    barricade(36*s-3.076,26.673,PI-.034,3)
    barricade(36*s+3.247,27.388,PI-.162)
  }
  for(let i=-3;i<=3;i++){
    utility(-6.34,18*i+1,i<3?18:0,0,i%2===0)
    utility(i*18-4.5,-6.32,i<3?18:0,PI*.5,i%2!==0)
  }
  for(const z of [-52,-29,-15,-4.1,1.34,6.46,10.45,23.7,43.2,57.32])litter(rand()*6-3,z)
  bin(-6.342,13.52,PI*.5)
  hydrant(6.038,10.218)
  hydrant(-6.143,-14.492)
  for(const z of [-58,58]){
    begin(4.936,z,z>0?PI:0)
    rod([0,0,0],[0,2.557,0],.059,iron)
    board(0,2.004,0,.827,1.071,.035,6)
    add()
  }
  for(const x of [79,99,117,137]){
    for(const side of [-1,1])lamp(x,side*6.25,-side*PI/2)
    litter(x,.53)
  }
  car(84,-3.8,PI*.42,0xc5c4ac,'ambulance')
  car(121,3.52,-PI*.39,0xb85832,'service')
  // Append collider IDs after legacy doors so 1.6 snapshots stay valid.
  lamp(-5.21,-91,0,true)
  lamp(5.25,-103,PI,true)
  const updateLights=streetLights(ctx,lamps)
  ctx.updateStreet=(time,climate,eye)=>{
    updateLights(time,climate,eye)
    for(const drum of drums)drum.visible=drum.position.distanceToSquared(eye)<34*34
    fire.clock.value=time
    fire.rainfall.value=climate.rain
    fire.dusk.value=climate.night
  }
}

// A single draw for smoke, flames and drifting cinders. The turbulence texture
// is sampled on slowly rotating billboards, each with its own age and speed.
function smolder(scene,x,y,z){
  let seed=7412
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const octaves=[5,10,23,51,112].map(n=>Array.from({length:n},()=>Array.from({length:n},random)))
  const lerp=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
  function density(grid,u,v){
    const n=grid.length,s=u*(n-1),t=v*(n-1),i=Math.floor(s),j=Math.floor(t)
    return lerp(lerp(grid[i][j],grid[i+1][j],s-i),lerp(grid[i][j+1],grid[i+1][j+1],s-i),t-j)
  }
  const pixels=new Uint8Array(128*128)
  for(let i=0;i<128;i++)for(let j=0;j<128;j++){
    const u=i/128,v=j/128
    const f=octaves.reduce((sum,grid,k)=>sum+density(grid,u,v)*(.48*.58**k),0)
    const a=Math.max(0,1-.018*(Math.hypot(i-64,j-64)))
    pixels[j*128+i]=Math.min(255,365*Math.max(0,f-.22)*Math.sqrt(a))
  }
  const fleck=new T.DataTexture(pixels,128,128,T.RedFormat)
  fleck.magFilter=T.LinearFilter
  fleck.minFilter=T.LinearMipmapLinearFilter
  fleck.generateMipmaps=true
  fleck.needsUpdate=true
  const geometry=new T.BufferGeometry(), positions=[],seeds=[],indices=[]
  for(let i=0;i<87;i++){
    const offset=positions.length/3
    const p=[random(),random(),random(),i===0?4:i===1?3:i<18?0:i<49?1:2]
    positions.push(-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0)
    seeds.push(...p,...p,...p,...p)
    indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('seeds',new T.Float32BufferAttribute(seeds,4))
  geometry.boundingSphere=new T.Sphere(new T.Vector3(1,3,0),5.8)
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0},cloud:{value:fleck},rainfall:{value:0},dusk:{value:0}},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,rainfall,dusk;
      attribute vec4 seeds;
      varying vec2 vUv;
      varying vec4 tint;
      varying float kind;
      void main(){
        kind=seeds.w;
        float scale=length(modelMatrix[0].xyz);
        bool smallFire=scale<.5;
        float speed=kind<.5?.21:kind<1.5?1.78:.63;
        float shift=smallFire?abs(modelMatrix[3].z)*.291:0.;
        float age=fract(seeds.z+shift+clock*speed*(.7+.47*seeds.y));
        float rad=seeds.x*11.+age*(seeds.y-.5)*7.;
        vec3 center=vec3((seeds.x-.5)*1.58,0.,(seeds.y-.5)*.76);
        vec2 width;
        if(kind>3.5){
          center=vec3(.16,-1.007,.77);
          width=vec2(6.5);
          tint=vec4(1.31,.223,.025,.34+.05*sin(clock*19.)+.03*cos(clock*7.));
        }else if(kind>2.5){
          center=vec3(.0,.42,0.);
          width=vec2(3.99);
          tint=vec4(1.57,.235,.021,.36+.08*sin(clock*16.11));
        }else if(kind<.5){
          center.y=age*7.+.48;
          center.x+=age*age*4.+.3*sin(age*7.+seeds.z*6.);
          center.z+=sin(age*5.+seeds.x*6.)*age;
          width=vec2(1.25+age*4.3);
          tint=vec4(mix(vec3(.022,.017,.012),vec3(.12,.12,.115),age),.92*(1.-age)*smoothstep(.0,.11,age));
        }else if(kind<1.5){
          center.y=age*(.44+.83*seeds.y);
          center.x+=age*.24+.08*sin(age*4.+seeds.z*7.);
          width=vec2(.48,.66+age*.64)*(1.-age*.52);
          tint=vec4(mix(vec3(5.7,1.35,.113),vec3(2.8,.114,.015),age),.93*(1.-age));
        }else{
          center.y+=age*(2.+2.8*seeds.y);
          center.x+=age*age*1.64+.245*sin(age*5.+seeds.z*6.);
          width=vec2(.014,.049);
          tint=vec4(4.,1.21,.089,1.-age);
        }
        // Gusts shear the plume downwind. The cinders and tongues of fire
        // respond faster than the heavy, colder smoke drifting above them.
        float gust=.24*sin(clock*.74)+.14*sin(clock*1.17)+.56*rainfall;
        if(kind<.5){
          center.x+=gust*age*3.8;
          center.z+=age*age*sin(clock*.67+age*3.);
          tint.rgb=mix(tint.rgb,vec3(.004,.008,.015),dusk*.85);
          tint.rgb+=vec3(.28,.042,.013)*max(0.,1.-age*4.);
          tint.a*=1.-rainfall*.24;
        }else if(kind<2.5){
          center.x+=age*gust*.52;
          center.y*=1.-rainfall*.24;
          tint.a*=1.-rainfall*(kind>1.5?.72:.16);
        }
        if(smallFire){
          if(kind>3.5)center=vec3(0.,-2.83,0.);
          else if(kind>2.5)center=vec3(0.,.83,0.);
          else if(kind>1.5)width*=1.57;
          if(kind>2.5)width*=1.29;
          tint.a*=1.-smoothstep(22.,33.,length(modelMatrix[3].xyz-cameraPosition));
        }
        vec4 mv=modelViewMatrix*vec4(center,1.);
        float angle=kind<.5?rad:sin(rad)*.37;
        if(kind>3.5)mv=modelViewMatrix*vec4(center+vec3(position.x,0.,-position.y)*width.x,1.);
        else mv.xy+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(position.xy*width*scale);
        tint.a*=1.-smoothstep(26.,57.,-mv.z);
        vUv=position.xy+.5;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D cloud;
      varying vec2 vUv;
      varying vec4 tint;
      varying float kind;
      void main(){
        float a=texture2D(cloud,vUv).r;
        float d=length(vUv-.5);
        if(kind>2.5) a=pow(max(0.,1.-2.*d),2.);
        else if(kind>.5) a=kind>1.5?1.-smoothstep(.23,.5,d):smoothstep(.075,.46,a);
        else a*=1.-smoothstep(.24,.45,d);
        gl_FragColor=vec4(tint.rgb,tint.a*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const wreck=new T.Mesh(geometry,mat)
  wreck.position.set(x,y,z)
  scene.add(wreck)
  return wreck
}
