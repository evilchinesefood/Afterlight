// Walk the Blackout run through the same movement, visibility and action code as play.
// Door cells are traversable for route planning. E must still open each one.
import {enter} from './play.mjs'
import assert from 'node:assert/strict'
const {page,browser}=await enter(960,540,'low')
try{
const outcome=await page.evaluate(seed=>{
 let n=seed
 Math.random=()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296
 const {ctx,camera,tick,keys,pressed,look,field}=lab
 const p=camera.position
 lab.reset('blackout')
 function route(gx,gz,r){
  const doors=ctx.boxes.filter(b=>!b.gone&&b.kind==='door')
  doors.forEach(b=>b.gone=true)
  const seen=new Set(),q=[{x:Math.round(p.x*2)/2,z:Math.round(p.z*2)/2}]
  try{
   for(let i=0;i<q.length;i++){
    const a=q[i]
    if(Math.hypot(a.x-gx,a.z-gz)<r){
     const result=[]
     let b=a
     while(b.parent){result.unshift(b);b=b.parent}
     return result
    }
    for(const [dx,dz] of [[.5,0],[0,-.5],[-.5,0],[0,.5]]){
     const x=a.x+dx,z=a.z+dz,id=x+1000*z
     if(x< -60||x>95||z>23||z< -111||seen.has(id))continue
     seen.add(id)
     if(!ctx.clear(x,z,.37)||ctx.people.some(n=>Math.hypot(x-n.x,z-n.z)<.8))continue
     q.push({x,z,parent:a})
    }
   }
  }finally{doors.forEach(b=>b.gone=false)}
  throw Error('Path to '+gx+', '+gz)
 }

 function steer(x,z,i){
   look(Math.atan2(p.x-x,p.z-z),-.14)
   if(['Open door','Medkit','Supplies'].includes(lab.state.interact))pressed.add('KeyE')
   if(lab.state.life<53&&lab.state.packs)pressed.add('KeyH')
   if(i%19===0)pressed.add('KeyF')
   tick(1/60)
 }
 function go(x,z,type){
   const path=route(x,z,1.64)
   keys.add('KeyW');keys.add('ShiftLeft')
   for(let i=0;path.length&&i<3250&&lab.state.life>0;i++){
     const a=path[0]
     steer(a.x,a.z,i)
     if(Math.hypot(p.x-a.x,p.z-a.z)<.18)path.shift()
   }
   keys.clear()
   look(Math.atan2(p.x-x,p.z-z))
   tick(1/60)
   console.log('At',p.x.toFixed(2),p.z.toFixed(2),'time',lab.state.time.toFixed(1),'hp',lab.state.life,'fuel',field.state.fuel,'interact',lab.state.interact)
   if(lab.state.interact==='Route emergency power'){pressed.add('KeyE');tick(1/60);tick(1/60)}
   if(path.length||lab.state.life<=0||type&&!lab.state.interact?.includes(type))throw Error('Goal '+type+' at '+x+', '+z)
   if(type){pressed.add('KeyE');tick(1/60)}
 }
 function start(x,z){
   go(x,z,'generator')
   // Face the nearest living threat and defend the station until it starts.
   for(let i=0;i<308&&lab.state.life>0;i++){
     const closest=lab.horde.list.filter(z=>z.hp>0).sort((a,b)=>a.root.position.distanceToSquared(p)-b.root.position.distanceToSquared(p))[0]
     if(closest){
       const t=closest.root.position
       look(Math.atan2(p.x-t.x,p.z-t.z),Math.atan2(1.23-p.y,Math.hypot(t.x-p.x,t.z-p.z)))
       if(i%13===0){lab.trigger(true);lab.trigger(false)}
       if(!lab.state.mag[0])pressed.add('KeyR')
     }
     if(lab.state.life<52&&lab.state.packs)pressed.add('KeyH')
     tick(1/60)
   }
   if(!field.online||lab.state.life<=0)throw Error('Failed to start '+x+', '+z)
   console.log('Powered',field.online,'hp',lab.state.life,'kills',lab.state.kills)
 }
 start(-6.48,8.95)
 go(-48,-1.1,'fuel')
 start(-40.4,5.64)
 go(41,4.9,'fuel')
 start(77.3,-5.51)
 go(4,-79,'fuel')
 start(-5.45,-87)
 keys.add('KeyW');keys.add('ShiftLeft')
 for(let i=0;i<62*60&&!lab.state.win&&lab.state.life>0;i++){
   const a=Math.atan2(p.z+87,p.x)+.6
   steer(Math.cos(a)*5.7,-87+Math.sin(a)*5.7,i)
 }
 console.log('Surge',lab.state.time,'hp',lab.state.life,'sync',field.state.sync,'kills',lab.state.kills)
 return lab.state.win&&lab.state.life>0&&lab.game.ending[0]
},+(process.env.SEED||1701))
assert.equal(outcome,'Lights on')
console.log('Blackout route passed',outcome)
}finally{await browser.close()}
