// Generate a real checkpoint on 1.6, 1.7, 1.8 or 1.9, then restore it in the current build.
import {enter} from './play.mjs'
import assert from 'node:assert/strict'
const next=process.env.GAME_URL||'http://127.0.0.1:3000/'
const previous=process.env.BEFORE
assert.ok(previous&&previous!==next,'Set BEFORE to the previous Vite server and GAME_URL to the current build')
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
     lab.unlock()
     lab.change(2)
     lab.pressed.add('KeyT')
     for(let i=0;i<177;i++)lab.tick(1/60)
     lab.shoot(false)
     lab.loot.items[0].taken=true
     doors.change(doors.anchors[2],true)
     const b=ctx.boxes.find(b=>b.kind==='glass'&&b.initial>0)
     ctx.break(b,300,b.getCenter(lab.camera.position.clone()))
   }
   const saved=lab.snapshot()
   const sig={
     player:saved.p,life:saved.life,mode:saved.mode,score:saved.kills,
     torch:saved.torch,battery:saved.battery,time:saved.time,edits:saved.edits,
     index:saved.index,mag:saved.mag.slice(0,3),reserve:saved.reserve.slice(0,3),owned:saved.owned.slice(0,3),
     people:ctx.people.length,inventory:saved.supplies.bag,enemy:lab.horde.list.map(a=>a.hp)
   }
   return {boxes,saved,sig}
 },slot)
 if(build===previous){
   boxes=data.boxes;slot=data.saved;signature=data.sig
   assert.equal(signature.people,2)
   assert.equal(slot.mag.length,slot.arsenal?6:3)
   assert.equal(slot.mag[2],29)
   assert.ok(signature.edits.length>=2)
 }else{
   assert.deepEqual(data.sig,signature)
   assert.equal(data.saved.arsenal.length,6)
   if(slot.arsenal){
     for(const key of ['arsenal','mag','owned','reserve','loot'])assert.deepEqual(data.saved[key],slot[key])
   }else{
     assert.deepEqual(data.saved.mag.slice(3),[21,8,6])
     assert.deepEqual(data.saved.owned.slice(3),[false,false,false])
     assert.deepEqual(data.saved.reserve.slice(3),[0,0,0])
     assert.deepEqual(data.saved.loot,[...slot.loot,false,false,false])
   }
   assert.equal(data.saved.horde.reserve.length+data.saved.horde.list.length,24)
   assert.deepEqual(data.saved.horde.list.map(z=>z.seed),slot.horde.list.map(z=>z.seed))
   if(slot.blackout)assert.deepEqual(data.saved.blackout,slot.blackout)
   const different=boxes.map((b,i)=>[b,i]).filter(([b,i])=>JSON.stringify(b)!==JSON.stringify(data.boxes[i]))
   console.log('Changed',different.length,'first',different.slice(0,1))
   assert.equal(different.length,0)
   console.log('Confirmed',boxes.length,'existing collision slots plus',data.boxes.length-boxes.length,'appended')
   console.log('Loaded prior commit save with story characters, barricade, glass break, time, inventory, battery and enemy health')
 }
 }finally{await browser.close()}
}
