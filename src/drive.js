import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sin,cos,abs}=Math,{clamp,damp}=T.MathUtils
// A hand-painted municipal truck, with one shared atlas for enamel, rubber,
// unit numbers, grille, instrument dials, glass and the forestry insignia.
function fleet(ctx){
 const c=document.createElement('canvas');c.width=c.height=1024
 const g=c.getContext('2d',{willReadFrequently:true})
 let seed=1793
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const text=(str,x,y,size,color)=>{g.fillStyle=color;g.font='bold '+size+'px sans-serif';g.textAlign='center';g.fillText(str,x,y)}
 for(let i=0;i<16;i++){
  g.save();g.translate(256*(i%4),256*(i>>2));g.beginPath();g.rect(0,0,256,256);g.clip()
  g.fillStyle=['#d68723','#252829','#eee4c2','#4b524c','#de9c34','#212828','#d8c694','#171a1b','#71412b','#efe7ba','#c8351c','#18242a','#394439','#4d372e','#ffd575','#1f7a6f'][i]
  g.fillRect(0,0,256,256)
  if(i===4){
   g.fillStyle='#234c42';g.beginPath();g.arc(128,128,111,0,2*PI);g.fill()
   g.strokeStyle='#dfd8a9';g.lineWidth=5;g.stroke()
   text('GREYHAVEN',128,82,23,'#ffebc3')
   text('FORESTRY',128,190,23,'#ffebc3')
   for(let x of [-34,0,34])for(let j=0;j<3;j++){
    const y=88+abs(x)*.35+j*14
    g.beginPath();g.moveTo(128+x,y);g.lineTo(107+x,y+36);g.lineTo(149+x,y+36);g.fillStyle='#ffd078';g.fill()
   }
  }
  if(i===5)for(let j=0;j<20;j++){
   g.fillStyle='#07090a';g.fillRect(0,j*13,256,6);g.fillStyle='#7a7872';g.fillRect(0,j*13+6,256,2)
  }
  if(i===6){text('OR   /   US FOREST',128,61,23,'#155136');text('RX-025',128,190,64,'#1e2c24')}
  if(i===7){
   text('KM/H',128,175,21,'#9fbeb4');text('0148',128,211,20,'#eee3ca')
   for(let j=0;j<=40;j++){
    g.save();g.translate(128,128);g.rotate(-2.15+j*.1075)
    g.fillStyle=j>31?'#ff5639':'#ffecbb';g.fillRect(-2,-112,4,j%5===0?20:10)
    if(j%5===0){g.translate(0,-75);g.rotate(2.15-j*.1075);text(String(j*2),0,5,16,'#ffffbc')}
    g.restore()
   }
   g.strokeStyle='#f90';g.lineWidth=4;g.beginPath();g.arc(128,128,118,0,PI*2);g.stroke()
  }
  if(i===8||i===9)for(let j=0;j<23;j++){g.fillStyle='#32261743';g.fillRect(j*12,0,2,256)}
  if(i===11){text('FM     91.3',128,118,42,'#ffb963');text('DISPATCH',128,186,24,'#ffb963')}
  for(let j=0;j<5400;j++){
   g.fillStyle=j%3?'#0e100e1e':'#ffffff1a'
   g.fillRect(256*rnd(),256*rnd(),rnd()*2+1,rnd()*3+1)
  }
  if(i<5)for(let j=0;j<170;j++){
   g.fillStyle=j%5?'#50311d44':'#d4d1b38c'
   g.fillRect(rnd()*256,256-236*rnd()**4,rnd()*9+1,rnd()*3+1)
  }
  g.restore()
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const solid=new T.MeshLambertMaterial({map:tex})
 const lit=new T.MeshBasicMaterial({map:tex,color:new T.Color(1.45,1.45,1.45)})
 const all=new T.Group()
 const parts=[[],[],[]]
 function put(geo,i,x,y,z,rx=0,ry=0,rz=0,slot=0){
  const uv=geo.attributes.uv
  for(let k=0;k<uv.count;k++)uv.setXY(k,(i%4+.01+.98*uv.getX(k))/4,1-((i>>2)+.99-.98*uv.getY(k))/4)
  geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z)
  parts[slot].push(geo)
 }
 const box=(i,x,y,z,w,h,d,...r)=>put(new T.BoxGeometry(w,h,d),i,x,y,z,...r)
 const sign=(i,x,y,z,w,h,ry=0,rx=0)=>put(new T.PlaneGeometry(w,h),i,x,y,z,rx,ry,0,1)
 const cyl=(i,x,y,z,r,w,rz=PI/2,rx=0)=>put(new T.CylinderGeometry(r,r,w,16),i,x,y,z,rx,0,rz)
 // The windshield is open geometry, bounded by sloping pillars.
 box(1,0,.42,0,1.72,.26,4.31)
 box(0,0,.682,-.81,1.93,.63,2.89)
 box(0,0,1.034,-1.56,1.85,.157,1.365,-.043)
 box(2,0,1.991,-.012,2,.107,1.78)
 box(1,0,1.936,.025,1.88,.037,1.58)
 box(0,0,1.036,.646,1.87,.25,.11)
 box(1,0,1.17,.64,1.88,.06,.13)
 box(1,0,.406,-2.28,2.01,.14,.167)
 box(1,0,.45,2.28,2.01,.16,.167)
 sign(5,0,.79,-2.264,1.11,.36,PI)
 sign(6,0,.453,-2.371,.47,.17,PI)
 sign(6,0,.674,2.275,.49,.175)
 box(0,0,.821,2.17,1.88,.62,.185)
 box(2,0,1.103,2.17,1.93,.065,.21)
 box(1,0,.998,2.269,.286,.079,.045)
 box(3,0,.588,1.45,1.77,.16,1.63)
 for(const s of [-1,1]){
  box(0,.896*s,.86,1.43,.157,.59,1.57)
  box(2,.897*s,1.152,1.427,.175,.058,1.65)
  box(1,.916*s,1.072,-.112,.112,.171,1.643)
  box(0,.936*s,1.459,-.837,.096,1.06,.136,.228)
  box(0,.868*s,1.478,.66,.193,.978,.194)
  box(1,.914*s,1.83,-.111,.077,.172,1.57)
  box(2,.955*s,.959,-.798,.032,.103,2.86)
  box(2,.965*s,.957,1.412,.027,.098,1.472)
  box(1,.974*s,1.018,.408,.035,.058,.194)
  box(1,.979*s,1.254,-.736,.244,.044,.055)
  box(1,1.10*s,1.308,-.735,.188,.217,.116)
  sign(4,.974*s,.705,-.117,.51,.51,s*PI/2)
  sign(9,.765*s,.768,-2.264,.307,.23,PI)
  sign(10,.885*s,.823,2.274,.142,.399)
  box(1,.442*s,1.074,.453,.686,.64,.19,-.092)
  box(3,.442*s,1.41,.493,.491,.232,.181)
  box(3,.443*s,.877,.09,.69,.25,.715)
  for(const z of [-1.45,1.43]){
   box(1,s*.95,.786,z,.19,.099,1.043)
   cyl(1,s*.922,.385,z,.39,.256)
   cyl(3,s*1.052,.385,z,.244,.04)
   cyl(1,s*1.075,.385,z,.138,.053)
   cyl(2,s*1.105,.385,z,.065,.024)
  }
 }
 box(12,-.385,.881,1.325,.72,.47,.93)
 box(12,-.385,1.102,1.325,.76,.093,.976)
 for(let z of [1.08,1.58])box(1,-.385,.9,z,.773,.518,.046)
 box(8,.405,.973,1.817,.528,.615,.195)
 box(8,.405,1.207,1.843,.3,.255,.24)
 // Interior and instrument cluster.
 box(1,0,1.078,-.829,1.824,.304,.473)
 box(3,0,1.22,-.837,1.833,.098,.452)
 box(1,-.395,1.272,-.699,.596,.188,.16)
 sign(7,-.394,1.276,-.613,.184,.184)
 sign(7,-.565,1.259,-.612,.13,.13)
 sign(7,-.226,1.259,-.612,.126,.126)
 sign(11,.067,1.147,-.589,.299,.125)
 sign(5,.496,1.16,-.589,.335,.096)
 for(let j=0;j<8;j++)box(j%2?1:3,-.062+j*.037,1.026,-.586,.03,.042,.021)
 box(1,0,1.818,-.794,.36,.13,.053)
 box(3,0,1.82,-.764,.337,.101,.011)
 box(1,0,1.899,-.794,.035,.087,.038)
 put(new T.TorusGeometry(.207,.023,6,28),1,0,0,0,0,0,0,2)
 for(const a of [0,PI/2,PI])box(1,.105*cos(a),.105*sin(a),0,.205,.052,.032,0,0,a,2)
 box(3,0,0,.013,.147,.106,.062,0,0,0,2)
 for(let i=0;i<3;i++){
  const mesh=new T.Mesh(mergeGeometries(parts[i]),i===1?lit:solid)
  mesh.receiveShadow=i!==1;all.add(mesh)
  if(i===2){mesh.position.set(-.394,1.134,-.407);mesh.rotation.x=-.247}
  for(const geo of parts[i])geo.dispose()
 }
 const shade=new T.Mesh(new T.PlaneGeometry(3.17,5.79),ctx.shade)
 shade.rotation.x=-PI/2;shade.position.y=.036;all.add(shade)
 return all
}

export function vehicles(ctx){
 const mesh=fleet(ctx),cars=[]
 let driver=null,vel=0,steer=0,engine=null
 function blocks(x,z,r=.31){
  const stop=ctx.senses?.convoy
  if(stop&&abs(z-90.025)<1.01+r&&abs(abs(x-stop.x)-4)<2.27+r){
   // Do not enclose a traveller who was in the lane as the truck parked.
   const eye=ctx.player
   if(!eye||abs(eye.z-90.025)>=1.33||abs(abs(eye.x-stop.x)-4)>=2.59)return true
  }
  for(const c of cars){
   if(c===driver)continue
   const dx=x-c.x,dz=z-c.z
   if(abs(dx*cos(c.a)-dz*sin(c.a))<.99+r&&abs(dx*sin(c.a)+dz*cos(c.a))<2.28+r)return true
  }
  return false
 }
 function fits(x,z,a){
  for(let j=-1;j<=1;j++){
   const u=x+j*1.36*sin(a),v=z+j*1.36*cos(a)
   if(!ctx.clear(u,v,.965))return false
  }
  return true
 }
 function build(x,z,a){
  const o=mesh.clone()
  ctx.scene.add(o)
  const alternatives=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7]
  outer:for(const u of alternatives)for(const v of [0,.58,-.58,1,-1]){
   const xx=x+u*sin(a)+v*cos(a),zz=z+u*cos(a)-v*sin(a)
   if(fits(xx,zz,a)){x=xx;z=zz;break outer}
  }
  cars.push({o,x,z,a,origin:{x,z,a}})
 }
 build(-3.15,17.35,0);build(32,88,-PI/2)
 ctx.setDynamicBlocks?.(blocks)
 function pose(c){
  c.o.position.set(c.x,0,c.z);c.o.rotation.y=c.a
  c.o.children[2].rotation.z=steer*1.28
 }
 function seat(p){
  const {x,z,a}=driver
  p.set(x-.39*cos(a)+.12*sin(a),1.631+.006*sin(z*4+x*3)*Math.min(1,abs(vel)*.12),z+.39*sin(a)+.12*cos(a))
 }
 function near(p){
  return !!driver||cars.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<3.34)
 }
 function rumble(){
  const bus=ctx.audio?.engineBus
  if(!bus)return
  const ac=bus.context
  if(!engine){
   const gain=ac.createGain(),filter=ac.createBiquadFilter()
   filter.type='lowpass';filter.frequency.value=300
   gain.gain.value=0;filter.connect(gain).connect(bus)
   const oscillators=['sawtooth','triangle'].map((type,i)=>{
    const osc=ac.createOscillator();osc.type=type
    osc.frequency.value=38*(i+1);osc.connect(filter);osc.start()
    return osc
   })
   engine={gain,filter,oscillators}
  }
  const v=abs(vel),now=ac.currentTime
  engine.gain.gain.setTargetAtTime(.097+v*.005,now,.063)
  engine.filter.frequency.setTargetAtTime(180+v*21,now,.07)
  engine.oscillators.forEach((osc,i)=>osc.frequency.setTargetAtTime((31+v*5.4)*(i===1?2.015:1),now,.094))
 }
 function stopSound(){
  if(!engine)return
  const now=engine.gain.context.currentTime
  engine.gain.gain.setTargetAtTime(0,now,.021)
  for(const osc of engine.oscillators)osc.stop(now+.1)
  engine=null
 }
 function toggle(p,yaw){
  if(!driver){
   const c=cars.find(c=>Math.hypot(c.x-p.x,c.z-p.z)<3.34)
   if(!c)return null
   driver=c;ctx.driving=true;steer=vel=0;seat(p);rumble()
   return c.a
  }
  const c=driver
  for(const s of [-1.6,1.6,-1.95,1.95])for(const dz of [0,.9,-.9]){
   const x=c.x+s*cos(c.a)+dz*sin(c.a),z=c.z-s*sin(c.a)+dz*cos(c.a)
   if(!ctx.clear(x,z,.35))continue
   driver=null;ctx.driving=false;vel=steer=0;stopSound()
   p.set(x,1.62,z)
   return yaw
  }
  return null
 }
 function update(dt,p,yaw,keys){
  if(!driver)return yaw
  const c=driver
  const gas=+keys.has('KeyW')-+keys.has('KeyS')
  const turn=+keys.has('KeyA')-+keys.has('KeyD')
  steer=damp(steer,turn,8,dt)
  const limit=keys.has('Space')?0:gas>0?13.2:gas<0?-5.8:0
  const braking=keys.has('Space')||gas*vel<0
  vel=damp(vel,limit,braking?5:gas?.85:1.17,dt)
  if(abs(vel)<.025)vel=0
  let da=steer*clamp(vel*.29,-1.7,1.7)*dt
  if(!fits(c.x,c.z,c.a+da))da=0
  c.a+=da
  const dx=-sin(c.a)*vel*dt,dz=-cos(c.a)*vel*dt
  if(fits(c.x+dx,c.z+dz,c.a)){
   const prevX=c.x,prevZ=c.z
   ctx.move(c,dx,dz,.94)
   if(c.x===prevX&&c.z===prevZ&&abs(vel)>1)vel=0
  }else{
   if(abs(vel)>3)ctx.audio?.play('metal',0)
   vel=0
  }
  pose(c);seat(p);rumble()
  const off=yaw-c.a+da
  return c.a+clamp(Math.atan2(sin(off),cos(off)),-1.57,1.57)
 }
 function reset(){
  stopSound();driver=null;ctx.driving=false;vel=steer=0
  for(const c of cars){Object.assign(c,c.origin);pose(c)}
 }
 function snapshot(){return {cars:cars.map(({x,z,a})=>({x,z,a})),driver:cars.indexOf(driver)}}
 function restore(data){
  reset();if(!data?.cars)return
  cars.forEach((c,i)=>{
   const v=data.cars[i]
   if(v&&[v.x,v.z,v.a].every(Number.isFinite)){c.x=v.x;c.z=v.z;c.a=v.a;pose(c)}
  })
  driver=cars[data.driver]||null;ctx.driving=!!driver
 }
 reset()
 return {cars,blocks,reset,near,toggle,update,snapshot,restore,stopSound,get speed(){return Math.round(abs(vel)*3.6)}}
}
