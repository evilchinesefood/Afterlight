// Walk the campaign through the same movement, visibility and action code as play.
// Door cells are traversable for route planning. E must still open each one.
import {enter} from './play.mjs'
import assert from 'node:assert/strict'
const {page,browser}=await enter(960,540,'low')
try{
const outcome=await page.evaluate(()=>{
 const {ctx,camera,tick,keys,pressed,look,story}=lab
 const p=camera.position
 lab.reset('story')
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
     if(x< -52||x>108||z>72||z< -113||seen.has(id))continue
     seen.add(id)
     if(!ctx.clear(x,z,.37)||ctx.people.some(n=>Math.hypot(x-n.x,z-n.z)<.8))continue
     q.push({x,z,parent:a})
    }
   }
  }finally{doors.forEach(b=>b.gone=false)}
  throw Error('Path to '+gx+', '+gz)
 }
 function steer(x,z,i){
  look(Math.atan2(p.x-x,p.z-z))
  if(lab.state.interact==='Open door'||lab.state.interact==='Supplies'||lab.state.interact==='Medkit')pressed.add('KeyE')
  if(lab.state.life<54&&lab.state.packs)pressed.add('KeyH')
  if(i%19===0)pressed.add('KeyF')
  tick(1/60)
 }
 for(const [x,z,label,reply] of [[-2.6,47.88,'Read camp log','KeyE'],[-2.45,45.95,'Talk to Cal','Digit1'],[91.04,-15.4,'Talk to Mara','Digit1'],[18,-18,'Radio fuse'],[-18,-54,'Radio fuse'],[2.6,-72.88,'Read camp log','KeyE'],[-3,-82],[14,-105,'Activate relay']]){
  keys.add('KeyW');keys.add('ShiftLeft')
  const steps=route(x,z,1.44)
  for(let i=0;steps.length&&i<3800&&lab.state.life>0;i++){
    const a=steps[0];steer(a.x,a.z,i)
    if(Math.hypot(p.x-a.x,p.z-a.z)<.17)steps.shift()
  }
  keys.clear()
  look(Math.atan2(p.x-x,p.z-z));tick(1/60)
  console.log('Reached',x,z,'at',p.x,p.z,lab.state.life,lab.state.time,lab.state.interact)
  if(steps.length||lab.state.life<=0||label&&lab.state.interact!==label)throw Error('Goal '+label+' at '+x+', '+z)
  if(label){pressed.add('KeyE');tick(1/60);if(reply)lab.answer(reply)}
 }
 keys.add('KeyW');keys.add('ShiftLeft')
 for(let i=0;i<47*60&&!story.active&&lab.state.life>0;i++){
   const a=Math.atan2(p.z+105,p.x-14)+.5
   steer(14+Math.cos(a)*6,-105+Math.sin(a)*6,i)
 }
 console.log('Relay',lab.state.time,lab.state.life,lab.state.siege,JSON.stringify(story.snapshot()))
 lab.answer('Digit3')
 return lab.state.win&&lab.game.ending[0]
})
assert.equal(outcome,'All aboard')
console.log('Story route passed',outcome)
}finally{await browser.close()}
