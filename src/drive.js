import {engineVoice} from './engine.js'
import * as T from 'three'
import {fleet} from './forestry'

const {PI,sin,cos,abs}=Math,{clamp,damp}=T.MathUtils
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
  engine||=engineVoice(bus)
  engine.update(abs(vel))
 }
 function stopSound(){
  engine?.stop()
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
