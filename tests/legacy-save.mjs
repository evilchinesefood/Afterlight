// Generate a real checkpoint on the preceding build, then restore it in 1.7.
import {enter} from './play.mjs'
import assert from 'node:assert/strict'
const next=process.env.GAME_URL||'http://127.0.0.1:3000/'
const previous=process.env.BEFORE
assert.ok(previous&&previous!==next,'Set BEFORE to the previous Vite server and GAME_URL to Blackout')
let boxes,slot,signature
for(const build of [previous,next]){
 process.env.GAME_URL=build
 const {page,browser}=await enter(864,486,'low')
 try{
 const data=await page.evaluate(slot=>{
   const {ctx,doors}=lab
   const boxes=ctx.boxes.map(b=>[b.kind,b.initial,...b.min.toArray(),...b.max.toArray()])
   if(slot)lab.restore(slot)
   else{
     lab.reset('story')
     lab.pressed.add('KeyT')
     for(let i=0;i<177;i++)lab.tick(1/60)
     doors.change(doors.anchors[2],true)
     const b=ctx.boxes.find(b=>b.kind==='glass'&&b.initial>0)
     ctx.break(b,300,b.getCenter(lab.camera.position.clone()))
   }
   const saved=lab.snapshot()
   const sig={
     player:saved.p,life:saved.life,mode:saved.mode,score:saved.kills,
     torch:saved.torch,battery:saved.battery,time:saved.time,edits:saved.edits,
     people:ctx.people.length,inventory:saved.supplies.bag,enemy:lab.horde.list.map(a=>a.hp)
   }
   return {boxes,saved,sig}
 },slot)
 if(build===previous){
   boxes=data.boxes;slot=data.saved;signature=data.sig
   assert.equal(signature.people,2)
   assert.equal(slot.blackout,undefined)
   assert.ok(signature.edits.length>=2)
 }else{
   assert.deepEqual(data.sig,signature)
   const different=boxes.map((b,i)=>[b,i]).filter(([b,i])=>JSON.stringify(b)!==JSON.stringify(data.boxes[i]))
   console.log('Changed',different.length,'first',different.slice(0,1))
   assert.equal(different.length,0)
   console.log('Confirmed',boxes.length,'existing collision slots plus',data.boxes.length-boxes.length,'appended')
   console.log('Loaded prior commit save with story characters, barricade, glass break, time, inventory, battery and enemy health')
 }
 }finally{await browser.close()}
}
