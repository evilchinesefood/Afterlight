import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {stations,fuelSites,strongholds} from './grid'
import {survivor} from './people'

const {PI,sin,cos}=Math
// One painted municipal atlas, shared by both detail levels and hand props.
// Coordinate rows 1, 2 and 3 hold the service stencils and backlit panels.
function atlas(){
 const c=document.createElement('canvas')
 c.width=c.height=1024
 const pen=c.getContext('2d',{willReadFrequently:true})
 let seed=934
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const field=(x,y,w,h,col)=>{pen.fillStyle=col;pen.fillRect(x,y,w,h)}
 const letter=(s,y,h,col,w=236)=>{
   pen.fillStyle=col;pen.font='bold '+h+'px "Barlow Condensed",sans-serif'
   pen.textAlign='center';pen.fillText(s,128,y,w)
 }
 const brass='#e4a647',ink='#172022',white='#f4ead3',dull='#71827b'
 for(let i=0;i<16;i++){
   pen.save();pen.translate((i%4)*256,(i>>2)*256)
   pen.beginPath();pen.rect(0,0,256,256);pen.clip()
   field(0,0,256,256,[ink,'#546160','#d78125','#c0b099',ink,ink,ink,ink,'#364345',ink,'#254740','#2b3737',ink,ink,ink,ink][i])
   if(i<4){
     for(let j=0;j<165;j++)field(rnd()*256,256*rnd(),.5+rnd()*2,rnd()**4*182,j%3?'#1908001e':'#f4efca18')
     for(let j=0;j<70;j++){
       field(rnd()*256,256-256*rnd()**4,rnd()*13,rnd()*5,j%5?'#66281055':'#ccccad88')
     }
     for(const x of [10,246])for(const y of [12,244]){
       field(x-3,y-3,7,6,ink);field(x-3,y-3,6,2,dull)
     }
   }else if(i<8){
     const loc=stations[i-4].sign.split('   ')
     field(0,5,256,38,brass);letter('GREYHAVEN   /   ELECTRIC',34,27,ink,220)
     letter(loc[0],172,147,white)
     field(21,184,214,2,dull);letter(loc[1],238,51,brass)
   }else if(i===8){
     for(let k=0;k<13;k++){
       field(4,5+k*19,248,13,'#080e0c')
       field(4,3+k*19,248,3,'#adab96')
       for(let j=1;j<15;j++)field(j*16,3+k*19,2,15,'#505251')
     }
   }else if(i===9){
     pen.rotate(-.48)
     for(let k=-5;k<7;k++)field(k*60,-200,31,700,brass)
   }else if(i===10){
     field(0,0,256,29,white);letter('GH    /    UTILITIES',23,23,ink)
     pen.beginPath();pen.moveTo(152,39);pen.lineTo(81,132);pen.lineTo(124,132);pen.lineTo(101,202)
     pen.lineTo(182,98);pen.lineTo(137,98);pen.closePath();pen.fillStyle=brass;pen.fill()
     letter('FUEL',240,46,white)
   }else if(i===11){
     letter('EMERGENCY',48,40,white)
     field(99,69,58,108,brass);field(74,94,108,58,brass)
     letter('RESERVE',231,48,white)
   }else if(i===12){
     for(let j=0;j<11;j++){
       const x=22+j*20
       field(x,12,15,224,'#303d3e')
       for(let k=0;k<7;k++)field(x,205-k*28,15,17,k>5+sin(j*.66)*2?'#344542':'#a7ecc7')
     }
   }else if(i===13){
     field(0,0,256,256,white)
     for(let j=0;j<35;j++)field(20+j*6.3,96,1+rnd()*4,87,ink)
     letter('GH  /  BLACKSTART',68,38,ink);letter('008-159-243',224,34,ink)
   }else if(i===14){
     field(0,0,256,256,'#ffffff')
   }else{
     field(0,0,256,256,'#e6d4a3')
     for(let j=0;j<5;j++)field(16,24+j*48,224,27,j%2?'#261d15':'#b85139')
   }
   if(i!==14)for(let j=0;j<6200;j++)field(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*1.4,j%3?'#07080629':'#f4eee22c')
   pen.restore()
 }
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=2
 return t
}
// All metalwork and displays on a cabinet are one mesh and one material.
// The reserved white atlas tile illuminates the LEDs in the fragment pass.
function enamel(tex){
 const m=new T.MeshLambertMaterial({map:tex})
 m.userData.power={value:new T.Color(1,.122,.025)}
 m.onBeforeCompile=shader=>{
  shader.uniforms.indicator=m.userData.power
  shader.fragmentShader='uniform vec3 indicator;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(vMapUv.y<.25&&vMapUv.x>=.5&&vMapUv.x<.75)outgoingLight=indicator;
   if(vMapUv.y<.25&&vMapUv.x<.25)outgoingLight+=indicator*diffuseColor.g*.56;
   #include <opaque_fragment>
  `)
 }
 return m
}
function tools(){
 const parts=[]
 function put(g,i,x,y,z,rz=0,rx=0,ry=0){
   const uv=g.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setXY(k,(i%4+.018+.964*uv.getX(k))/4,1-((i>>2)+.982-.964*uv.getY(k))/4)
   g.rotateZ(rz);g.rotateX(rx);g.rotateY(ry);g.translate(x,y,z)
   parts.push(g)
 }
 const box=(i,x,y,z,w,h,d,...r)=>put(new T.BoxGeometry(w,h,d),i,x,y,z,...r)
 const plate=(i,x,y,z,w,h,ry=0)=>put(new T.PlaneGeometry(w,h),i,x,y,z,0,0,ry)
 const pipe=(i,x,y,z,r,h,rz=0,rx=0)=>put(new T.CylinderGeometry(r,r,h,10),i,x,y,z,rz,rx)
 function finish(){
   const geo=mergeGeometries(parts)
   for(const g of parts)g.dispose()
   parts.length=0
   geo.computeBoundingSphere()
   return geo
 }
 return {put,box,plate,pipe,finish}
}
function station(id,rich){
 const {box,plate,pipe,finish}=tools()
 // Transformer spine, bus bar, enclosed transfer switch and starter.
 box(1,0,.087,0,1.87,.165,.972)
 box(9,0,.135,.491,1.85,.074,.03)
 box(1,-.5,1.155,-.097,.715,2.02,.71)
 box(0,-.5,2.204,-.097,.794,.081,.792)
 box(2,-.5,1.21,.268,.648,1.72,.079)
 plate(4+id,-.5,1.654,.311,.595,.694)
 box(0,-.5,.957,.309,.504,.492,.075)
 plate(12,-.5,1.009,.35,.383,.249)
 box(14,-.5,.799,.351,.365,.038,.03)
 box(2,.35,.665,0,.905,1.007,.696)
 box(0,.35,1.174,0,1.011,.1,.819)
 plate(8,.341,.718,.35,.774,.591)
 box(9,.335,.33,.348,.793,.063,.03)
 box(0,-.485,2.467,-.108,.082,.52,.082)
 box(14,-.485,2.749,-.108,.174,.184,.174)
 box(0,-.485,2.85,-.108,.195,.047,.195)
 if(rich){
   plate(13,-.481,.528,.311,.264,.132)
   for(let k=-1;k<=1;k++){
     pipe(0,.206+k*.19,1.406,-.165,.063,.4)
     for(let j=0;j<4;j++)pipe(j===3?3:1,.206+k*.19,1.341+.066*j,-.165,.094,.036)
     pipe(3,.206+k*.19,1.628,-.165,.023,.065)
     box(1,.206+k*.19,.274,.387,.052,.11,.05)
   }
   for(let k=0;k<7;k++)box(0,-.872,.52+.186*k,-.094,.063,.084,.691)
   for(const s of [-1,1]){
     box(0,-.5+s*.31,.788,.336,.034,.42,.056)
     pipe(0,.36+s*.48,.53,.381,.032,.97)
     pipe(1,.36+s*.47,.543,-.379,.028,.957)
     for(const h of [.233,1.051])pipe(1,.36,h,s*.38,.025,1.03,PI/2)
   }
   box(2,.311,.811,-.056,.896,.51,.69)
   plate(8,.826,.634,.035,.639,.54,PI/2)
   box(0,-.263,.58,.337,.045,.216,.038)
   for(const s of [-1,1]){
     pipe(0,-.314+s*.057,.965,.361,.035,.039,0,PI/2)
     box(14,-.738,1.229+s*.045,.326,.033,.034,.035)
   }
 }
 return finish()
}
function can(){
 const {box,plate,pipe,finish}=tools()
 box(2,0,.302,0,.418,.56,.245)
 for(const s of [-1,1]){
   box(0,0,.299+s*.267,0,.446,.042,.268)
   box(2,s*.143,.622,0,.06,.116,.121,-s*.39)
   pipe(2,0,.645,s*.036,.022,.29,PI/2)
 }
 pipe(0,.17,.608,.056,.056,.067,-.36)
 plate(10,0,.303,.124,.305,.351)
 plate(10,0,.303,-.124,.305,.351,PI)
 box(14,0,.592,.139,.198,.026,.021)
 return finish()
}
function crate(){
 const {box,plate,finish}=tools()
 box(0,0,.34,0,1.12,.59,.695)
 box(1,0,.67,0,1.18,.129,.74)
 box(9,0,.614,.374,.985,.098,.026)
 plate(11,0,.323,.35,.414,.387)
 plate(11,0,.323,-.35,.414,.387,PI)
 for(const s of [-1,1]){
   box(2,s*.389,.403,0,.087,.695,.774)
   box(3,s*.389,.561,.407,.107,.122,.064)
   box(0,s*.389,.561,.446,.082,.05,.02)
   box(14,s*.171,.678,.374,.09,.041,.03)
 }
 return finish()
}
function bench(i){
 const {box,plate,pipe,finish}=tools()
 if(i===0){
   box(1,0,.24,0,.502,.45,.339)
   plate(12,0,.249,.171,.361,.252)
   pipe(0,0,.874,0,.046,1)
   box(14,0,1.43,0,.386,.453,.25)
   for(const y of [1.165,1.67])box(0,0,y,0,.47,.082,.32)
 }else if(i===1){
   for(let j=0;j<3;j++)box(j===1?9:3,0,.22+.43*j,0,1.887,.078,.152,j%2?-.18:.14)
 }else if(i===2){
   box(3,0,.796,0,1.515,.114,.549)
   for(const s of [-1,1])box(1,s*.599,.4,0,.082,.801,.35)
   box(1,0,1.17,-.245,1.377,.69,.051)
   for(let j=0;j<6;j++)box(j%3?0:2,j*.187-.49,1.197,-.197,.047,.118+.13*(j%3),.05)
   pipe(0,.29,.908,.11,.079,.11)
   box(14,-.289,.916,.107,.217,.043,.073)
   // Wheels, vise, drawer pulls, fasteners and the charging lead share
   // the workbench atlas and its one submission.
   box(1,-.21,.61,-.035,.69,.273,.433)
   for(const y of [.548,.675]){
     box(0,-.209,y,.183,.654,.11,.024)
     box(3,-.215,y,.206,.19,.022,.035)
   }
   box(1,.553,.897,.161,.189,.109,.256)
   for(const z of [.078,.228])box(2,.553,.965,z,.218,.085,.041)
   pipe(0,.553,.867,.308,.018,.233)
   for(const s of [-1,1])for(const y of [.904,1.464])box(3,s*.635,y,-.213,.03,.03,.013)
   for(const x of [-.58,-.41])box(2,x,.952,.092,.108,.19,.151)
 }else{
   box(1,0,.804,0,.641,1.576,.52)
   box(2,0,.812,.262,.588,1.517,.03)
   plate(8,0,1.33,.281,.433,.317)
   plate(13,0,.693,.281,.228,.127)
   box(0,.197,.92,.303,.054,.205,.053)
   for(const y of [.321,.587,1.22])box(0,-.297,y,.284,.052,.117,.063)
   for(let n=0;n<5;n++)box(1,0,.16+n*.057,.286,.38,.021,.033)
   box(9,0,1.539,.291,.59,.043,.029)
 }
 return finish()
}

// Spill decals give lit machines and bunks a local bounce without adding
// a per-fragment point light to every surface in the city.
function spillMaterial(){
 const c=document.createElement('canvas');c.width=c.height=96
 const g=c.getContext('2d',{willReadFrequently:true})
 const grd=g.createRadialGradient(48,48,0,48,48,48)
 for(const [stop,alpha] of [[0,.98],[.23,.61],[.55,.19],[1,0]])grd.addColorStop(stop,'rgba(255,255,255,'+alpha+')')
 g.fillStyle=grd;g.fillRect(0,0,96,96)
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})
}
export function cityEquipment(ctx,doors){
 const tex=atlas(),mat=enamel(tex),light=spillMaterial()
 const cabinet=crate(),tank=can(),benchParts=Array.from({length:4},(_,i)=>bench(i))
 const plane=new T.PlaneGeometry(1,1).rotateX(-PI/2)
 function mesh(geo,m,x,z,y=0,turn=0){
   const o=new T.Mesh(geo,m)
   o.position.set(x,y,z);o.rotation.y=turn
   o.visible=false;o.receiveShadow=!!m.isMeshLambertMaterial
   ctx.scene.add(o)
   return o
 }
 function glow(x,z,w,h,color,y=.059){
   const m=light.clone()
   m.color.set(color)
   const o=mesh(plane,m,x,z,y)
   o.scale.set(w,1,h)
   return o
 }
 function badge(x,z,y,w,h,color){
   const b=new T.Sprite(new T.SpriteMaterial({color,transparent:true,depthWrite:false,
     blending:T.AdditiveBlending,map:light.map,fog:false}))
   b.position.set(x,y,z);b.scale.set(w,h,1);b.visible=false;ctx.scene.add(b)
   return b
 }
 const meters=stations.map(({x,z,turn},i)=>{
   const rich=station(i,true),low=station(i,false),m=enamel(tex)
   const o=mesh(low,m,x,z,0,turn)
   const b=ctx.solid(x,z,i===0||i===3?.933:1.86,i===0||i===3?1.86:.933,2.18,'substation')
   b.surface='metal'
   const lamp=badge(x-.485*cos(turn)-.108*sin(turn),z+.485*sin(turn)-.108*cos(turn),2.75,1.9,1.9,0xff7d27)
   const pad=glow(x+sin(turn)*.89,z+cos(turn)*.89,5,3.8,0xff8526,.089)
   return {o,rich,low,b,lamp,pad}
 })
 for(const [x,z] of ctx.pineLights||[])ctx.solid(x,z,.216,.216,6.12,'prop')
 const fuel=enamel(tex)
 fuel.userData.power.value.setRGB(3.1,1.05,.11)
 const cans=fuelSites.map(({x,z},i)=>mesh(tank,fuel,x,z,0,i*.53))
 const crates=strongholds.map(({x,z},i)=>{
   const o=mesh(cabinet,fuel,x,z,0,i%2?0:PI)
   return {o,lamp:badge(x,z,.74,1.4,.31,0xfba624)}
 })
 const shelters=ctx.havens.map(({x,z,cx},i)=>{
   const side=-Math.sign(cx),back=i===2?-3.65:-2.58
   const m=enamel(tex)
   const lamp=mesh(benchParts[0],m,x+side*1.39,z+1.88*side,0,side*PI/2)
   const desk=mesh(benchParts[2],mat,x+side*(back+.51),z,0,side*PI/2)
   const locker=mesh(benchParts[3],mat,x+side*1.739,z-1.99*side,0,-side*PI/2)
   return {lamp,desk,locker,spill:glow(x,z,6.1,6.4,0xffba67,.104),m}
 })
 const braces=doors.anchors.map(a=>{
   const near=ctx.havens.findIndex(h=>Math.abs(h.cx-a.pos.x)<=h.hw+1&&Math.abs(h.cz-a.pos.z)<=h.hd+1)
   if(near<0)return null
   const o=mesh(benchParts[1],mat,a.pos.x,a.pos.z,.396,a.group.rotation.y)
   return {near,o,a}
 }).filter(Boolean)
 const helper=survivor(ctx,'hiker',0,0),enemy=survivor(ctx,'raider',0,0)
 const caseBox=mesh(cabinet,mat,0,0)
 const beacon=badge(0,0,.59,1.34,3.5,0x5be9f1)
 const flare=glow(0,0,4,4,0x17d9f7)
 const fleet=[0,1].map(i=>{
   const car=ctx.drive.cars[i].o.clone()
   car.visible=false
   const sign=mesh(cabinet,fuel,0,0,1.055)
   car.add(sign);sign.position.z=.98;sign.visible=true
   ctx.scene.add(car)
   return car
 })
 const distraction=glow(0,0,2.73,2.73,0xffbe4f)
 const decoy=mesh(tank,fuel,0,0)
 decoy.scale.setScalar(.34)
 const isNear=(a,p,r)=>(a.x-p.x)**2+(a.z-p.z)**2<r*r
 function draw(d,time,p,lure){
   const fast=ctx.scene.userData.fast,night=ctx.climate.night
   for(let i=0;i<4;i++){
     const {o,rich,low,lamp,pad}=meters[i],g=d.grid[i]
     const active=g.on&&g.start<0,spinning=g.start>=0
     const pt=stations[i],near=isNear(pt,p,fast?35:78)
     o.visible=lamp.visible=near
     pad.visible=near&&(night>.1||active||spinning)
     if(!near)continue
     const bright=spinning?.7+.3*sin(time*21):active?1:.68+.32*sin(time*3.7+i)
     o.geometry=isNear(pt,p,fast?6:20)?rich:low
     o.material.userData.power.value.setRGB(active?.13:3.66,active?3.09:spinning?1.37:.247,active?1.6:.031).multiplyScalar(bright)
     lamp.material.color.set(active?0x57ffb5:spinning?0xffb137:0xff5327)
     pad.material.color.copy(lamp.material.color)
     pad.material.opacity=bright*(.1+night*.67)
     lamp.material.opacity=bright*(.53+night*.59)
   }
   for(let i=0;i<cans.length;i++)cans[i].visible=!d.fuelTaken[i]&&isNear(fuelSites[i],p,fast?16:31)
   for(let i=0;i<crates.length;i++){
     const {o,lamp}=crates[i]
     o.visible=isNear(strongholds[i],p,21)
     lamp.visible=o.visible&&!d.vaults[i].opened
     o.scale.y=d.vaults[i].opened?.57:1
     if(lamp.visible)lamp.material.opacity=.84+.47*sin(time*4.6)
   }
   for(const {a,o,near} of braces)o.visible=!a.b.gone&&d.shelters[near].builds[1]&&isNear(a.pos,p,26)
   for(let i=0;i<shelters.length;i++){
     const {desk,lamp,locker,m,spill}=shelters[i],a=ctx.havens[i],b=d.shelters[i].builds
     const near=isNear(a,p,22)
     lamp.visible=near&&b[0];desk.visible=near&&b[2];locker.visible=near&&b[3]
     const powered=b[0]&&ctx.gridAt(a.x,a.z)
     const lights=ctx.bunkLights[i]
     lights.bulbs.color.setScalar(powered?1:.018)
     lights.bloom.opacity=powered?1:0
     spill.visible=lamp.visible&&powered
     if(lamp.visible)m.userData.power.value.setRGB(2.6,1.59,.62).multiplyScalar(spill.visible?1:.025)
     if(spill.visible)spill.material.opacity=.47+.28*night
   }
   helper.root.visible=enemy.root.visible=beacon.visible=flare.visible=caseBox.visible=false
   for(const v of fleet)v.visible=false
   decoy.visible=!!lure&&lure.until>time
   if(decoy.visible){
     const f=Math.min(1,Math.max(0,(time-lure.start)/(lure.land-lure.start)))
     decoy.position.set(lure.ox+(lure.x-lure.ox)*f,.073+(1-f)*lure.oy+2.66*f*(1-f),
       lure.oz+(lure.z-lure.oz)*f)
     decoy.rotation.set(6.28*f,4.75*f,12.66*f)
   }
   distraction.visible=decoy.visible&&time>=lure.land
   if(distraction.visible){
     distraction.position.set(lure.x,.088,lure.z)
     distraction.material.opacity=.4+.32*sin(time*10)
   }
   const a=d.call
   if(!a||time>a.end)return
   const convoy=a.type===2,thug=a.type===1
   if(convoy){
     const t=time-a.start
     for(let i=0;i<2;i++){
       const truck=fleet[i]
       const leaving=Math.max(0,time-Math.min(a.closed??Infinity,a.end-17))
       const lead=Math.min(8,leaving)
       const x=a.x+4-8*i-Math.max(0,8-t)**2*1.6+lead**2*1.01+Math.max(0,leaving-8)*16.16
       truck.position.set(x,0,90.025);truck.rotation.y=-PI/2
       truck.visible=isNear(truck.position,p,87)
     }
     if(t<7.8||a.resolved)return
   }
   if(!isNear(a,p,fast?44:80))return
   if(a.resolved){
     // Keep a helped traveller present while the player is still nearby.
     if(a.type<2&&!a.left){
       const actor=thug?enemy:helper
       actor.root.visible=true;actor.root.position.set(a.x,0,a.z)
       actor.update(time,p,true)
     }
     return
   }
   const color=thug?0xff3a19:convoy?0xffbf29:0x49e8ff
   const x=a.x+(a.type===3?1.5:0),z=a.z+.6
   beacon.position.set(x,.6,z);flare.position.set(x,.059,z)
   // Keep the rescue signal visible down the street, then let the player
   // read the traveller's face and raised arm. Preserve the cue at their feet.
   const signal=a.type<2?T.MathUtils.smoothstep(Math.hypot(a.x-p.x,a.z-p.z),3.6,13):1
   const pulse=.79+.14*sin(time*11)
   beacon.visible=signal>0
   beacon.material.color.set(color);beacon.material.opacity=pulse*signal
   flare.visible=true
   flare.material.color.set(color);flare.material.opacity=pulse*(.25+.75*signal)
   if(a.type<2){
     const actor=thug?enemy:helper
     actor.root.visible=true;actor.root.position.set(a.x,0,a.z)
     actor.update(time,p)
   }else if(convoy){caseBox.visible=true;caseBox.position.set(a.x,0,a.z)}
 }
 return {meters,draw}
}
