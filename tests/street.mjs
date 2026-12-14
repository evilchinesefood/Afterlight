// Gameplay regression for collectible bodies, labels, breakables and
// restored saves. Run against a development fixture (see built-fixture).
import assert from 'node:assert/strict'
import {enter} from './play.mjs'

const {browser,page}=await enter(1152,648,process.env.QUALITY||'high')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
try{
 const results=await page.evaluate(()=>{
   const {ctx,camera,draw,look,pressed,tick,snapshot,restore,reset,loot,supplies,renderer}=lab
   const p=camera.position
   const views=()=>{
     draw(1/60,1/60)
     const marker=ctx.scene.getObjectByName('Scavenging markers')
     const shadows=ctx.scene.getObjectByName('Supply contact shadows')
     return {markers:marker.visible?marker.geometry.drawRange.count/6:0,shadows:shadows.visible?shadows.count:0}
   }
   function at(x,z,targetX,targetZ){
     p.set(x,1.62,z)
     look(Math.atan2(x-targetX,z-targetZ),-.56)
     tick(1/60)
   }
   function collect(a,from){
     at(...from,a.x,a.z)
     const label=lab.state.interact,before=views()
     pressed.add('KeyE')
     tick(1/60)
     const after=views()
     return {item:a.title,label,taken:a.taken,before,after}
   }
   reset('extract')
   // Verify a clear standing position with the real interaction prompt.
   // A visually attractive prop should never block the item beside it.
   const missing=[]
   const inventory=[...loot.items,...supplies.items]
   for(const item of inventory){
     let found=false
     for(const r of [1.51,1.08,2.03]){
       for(let j=0;j<16;j++){
         const angle=j*Math.PI/8
         const x=item.x+r*Math.sin(angle),z=item.z+r*Math.cos(angle)
         if(!ctx.clear(x,z,.35))continue
         at(x,z,item.x,item.z)
         if(lab.state.interact===item.title){found=true;break}
       }
       if(found)break
     }
     if(!found)missing.push([item.title,item.x,item.z])
   }
   reset('extract')
   const pack=supplies.items.find(a=>a.type==='pack')
   const crate=loot.items.find(a=>a.type==='supply'&&a.x>-6&&a.x<-5&&a.z>12)
   const items=[collect(pack,[1.1,12.46]),collect(crate,[-3.86,13.1])]
   const bin=ctx.boxes.find(b=>b.initial===66&&b.containsPoint(p.clone().set(-6.34,1,13.52)))
   const bench=ctx.boxes.find(b=>b.initial===52&&b.containsPoint(p.clone().set(6.36,.22,14.51)))
   const streetViews=(b,eye,pool='Street furniture')=>{
     const c=b.getCenter(p.clone())
     at(...eye,c.x,c.z)
     views()
     const near=ctx.scene.children.filter(m=>m.name===pool+' · close'&&m.visible&&Math.hypot(m.matrixWorld.elements[12]-c.x,m.matrixWorld.elements[14]-c.z)<.1)
     return {gone:b.gone,visible:near.length,blocked:!ctx.clear(c.x,c.z,.1)}
   }
   const prop=(hp,x,z)=>ctx.boxes.find(b=>b.initial===hp&&b.containsPoint(p.clone().set(x,.231,z)))
   const blocks=[]
   for(const [b,eye,pool] of [
     [bin,[-4.79,13.66]],[bench,[4.3,14.67]],
     [prop(42,26.37,9.06),[24.61,9.08],'Market goods'],
     [prop(22,14,27.01),[14.13,25.4],'Market goods'],
     [prop(74,12,84.33),[10.16,84.34],'Jersey barriers']
   ]){
     const before=streetViews(b,eye,pool)
     ctx.break(b,130,b.getCenter(p.clone()))
     blocks.push({before,after:streetViews(b,eye,pool)})
   }
   at(4.3,14.67,6.36,14.51)
   const saved=snapshot()
   reset('story')
   const fresh=[pack.taken,crate.taken,bin.gone,bench.gone]
   restore(saved)
   const resumed=[pack.taken,crate.taken,bin.gone,bench.gone]
   const restored=streetViews(bench,[4.3,14.67])
   // Try the two actual seats on foot, then take Route 8 past the
   // concrete barriers and the abandoned bus with the usual inputs.
   const seats=[]
   reset('extract')
   const {drive,keys}=lab
   for(const c of drive.cars){
     const beside=p.set(c.x-1.66*Math.cos(c.a),1.62,c.z+1.66*Math.sin(c.a))
     const approach=ctx.clear(beside.x,beside.z,.32)
     pressed.add('KeyV');tick(1/60);draw(1/60,1/60)
     const entered=ctx.driving
     pressed.add('KeyV');tick(1/60)
     seats.push({approach,entered,exited:!ctx.driving&&ctx.clear(p.x,p.z,.32)})
   }
   const cars=drive.snapshot().cars
   drive.restore({driver:1,cars:[cars[0],{x:2.38,z:88.144,a:-Math.PI/2}]})
   look(-Math.PI/2,-.09)
   keys.add('KeyW')
   for(let j=0;j<183;j++)tick(1/60)
   const route={seats,x:p.x,speed:drive.speed}
   keys.clear()
   reset('endless')
   tick(1/60)
   draw(1/60,1/60)
   const gl=renderer.getContext()
   return {total:inventory.length,route,missing,items,blocks,fresh,resumed,restored,drop:lab.drop.target?.title,error:gl.getError()}
 })
 console.log(JSON.stringify(results))
 assert.deepEqual(errors,[])
 assert.equal(results.total,92)
 assert.deepEqual(results.route.seats,Array.from({length:2},()=>({approach:true,entered:true,exited:true})))
 assert.ok(results.route.x>27&&results.route.speed>40)
 assert.deepEqual(results.missing,[])
 for(const a of results.items){
   assert.equal(a.label,a.item);assert.ok(a.taken)
   assert.equal(a.before.markers-1,a.after.markers)
   assert.equal(a.before.shadows-1,a.after.shadows)
 }
 for(const b of results.blocks){
   assert.equal(b.before.blocked,true)
   assert.equal(b.after.blocked,false)
   assert.equal(b.before.gone,false);assert.equal(b.after.gone,true)
   if(!process.env.QUALITY||process.env.QUALITY==='high')assert.equal(b.before.visible,1)
   assert.equal(b.after.visible,0)
 }
 assert.ok(results.fresh.every(v=>!v))
 assert.ok(results.resumed.every(Boolean))
 assert.deepEqual(results.restored,{gone:true,visible:0,blocked:false})
 assert.ok(results.drop);assert.equal(results.error,0)
 console.log('Collected items, drove Route 8, broke shop, street and highway props, checked saves and endless drop')
}finally{await browser.close()}
