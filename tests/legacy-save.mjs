// Generate a real checkpoint on the original 1.6–1.10 builds, then restore it in the current build.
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
   const doubled=values=>values.map(v=>v*2)
   assert.equal(data.saved.ammoScale,2)
   assert.deepEqual(data.sig,{...signature,mag:doubled(signature.mag),reserve:doubled(signature.reserve)})
   const again=await page.evaluate(saved=>{
     lab.restore(saved)
     const {ammoScale,mag,reserve}=lab.snapshot()
     return {ammoScale,mag,reserve}
   },data.saved)
   assert.deepEqual(again,{ammoScale:2,mag:data.saved.mag,reserve:data.saved.reserve})
   // Cover an empty slot, missing pre-Arsenal slots and the old rounded
   // 32-count Reserve upgrade even when testing a newer source build.
   const edge=await page.evaluate(legacy=>{
     const load=data=>{
       lab.restore(data)
       const {mag,reserve}=lab.snapshot()
       return {mag,reserve}
     }
     const early=load({...legacy,arsenal:undefined,mag:[0,2,17],reserve:[3,0,11],owned:[true,true,true]})
     const arsenal=Array.from({length:6},()=>({core:2,unlocked:0x15}))
     const full=load({...legacy,arsenal,mag:[18,9,45,32,12,9],reserve:[0,11,1,14,5,9]})
     return {early,full}
   },slot)
   assert.deepEqual(edge.early,{mag:[0,4,34,42,16,12],reserve:[6,0,22,0,0,0]})
   assert.deepEqual(edge.full,{mag:[36,18,90,64,24,18],reserve:[0,22,2,28,10,18]})
   assert.equal(data.saved.arsenal.length,6)
   if(slot.arsenal){
     for(const key of ['arsenal','owned','loot'])assert.deepEqual(data.saved[key],slot[key])
     for(const key of ['mag','reserve'])assert.deepEqual(data.saved[key],doubled(slot[key]))
   }else{
     assert.deepEqual(data.saved.mag.slice(3),[42,16,12])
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
