import assert from 'node:assert/strict'
import {enter} from './play.mjs'

const {browser,page}=await enter(640,360,'low')
try{
 const {cadence,taps,early,late,markers}=await page.evaluate(()=>{
   const {reset,trigger,tick,look,unlock,change,shoot,camera,horde}=lab
   function frames(n,hz=60){for(let i=0;i<n;i++)tick(1/hz)}
   function tap(){trigger(true);trigger(false);frames(1)}
   const cadence=[]
   for(const hz of [30,60,90,120,144]){
     reset();unlock();change(2);frames(hz,hz);look(0,1.1)
     let id=lab.state.fireId
     const times=[]
     trigger(true)
     for(let i=0;i<hz*1.5;i++){
       tick(1/hz)
       if(lab.state.fireId!==id){id=lab.state.fireId;times.push(i/hz)}
     }
     trigger(false)
     cadence.push({hz,times})
   }
   reset();frames(36);look(0,1.1)
   tap();frames(7);tap()
   const taps=[lab.state.mag[0]]
   frames(8);taps.push(lab.state.mag[0])
   frames(30);taps.push(lab.state.mag[0])

   unlock();change(1);tap();frames(40)
   const early=lab.state.mag[1]
   change(0);frames(36);change(1);frames(26);tap();frames(12)
   const late=lab.state.mag[1]

   const markers=[]
   for(const head of [false,true])for(const lethal of [false,true]){
     // Start a fresh encounter for each result. Reusing a single tick
     // stacks camera motion and leaves the last marker active on a miss.
     reset();frames(32)
     const actor=horde.list[0],p=camera.position
     actor.root.position.set(p.x,0,p.z-3)
     actor.root.rotation.y=0
     delete document.getElementById('hit').dataset.result
     actor.hp=lethal?1:500
     look(0,Math.atan2(actor.height*(head?.92:.57)-p.y,head?2.84:3))
     shoot(false)
     markers.push(document.getElementById('hit').dataset.result)
   }
   return {cadence,taps,early,late,markers}
 })
 for(const {hz,times} of cadence){
   assert.equal(times.length,16,`${hz} Hz held input`)
   for(const [i,t] of times.entries()){
     const delta=t-i*.095
     assert.ok(delta>=-1e-6&&delta<1/hz+1e-6,`${hz} Hz event ${i} drifted by ${delta}s`)
   }
 }
 assert.deepEqual(taps,[11,10,10],'brief second click fires once at readiness')
 assert.equal(early,6,'expired tap during switch is discarded')
 assert.equal(late,5,'late tap during switch is honored')
 assert.deepEqual(markers,['hit','kill','critical','critical-kill'])
 console.log('Cadence, input buffering, hit markers passed',cadence.map(s=>s.hz))
 // Warm a view, turn or move, then fire on the next presentation. The
 // opaque first-person pass must precede the world on Performance, while
 // the additive muzzle and vapor sprites must remain in front of both.
 const passes=await page.evaluate(()=>{
   const {reset,unlock,change,tick,draw,renderer:r,camera,trigger,opts,keys}=lab
   const gl=r.getContext(),record=[],render=r.render
   let events=[]
   r.render=function(scene,cam){
     if(cam===camera)events.push('world')
     else if(cam.isPerspectiveCamera){
       let solid=false,flash=false
       scene.traverseVisible(o=>{
         if(!cam.layers.test(o.layers))return
         if(o.isMesh&&!o.material.transparent)solid=true
         if(o.isSprite&&o.material.transparent&&o.material.opacity>0)flash=true
       })
       if(solid)events.push('model')
       if(flash)events.push('flash')
     }
     return render.call(this,scene,cam)
   }
   try{
     for(const q of ['low','high','low']){
       opts.quality=q
       for(let i=0;i<3;i++){
         reset();unlock();change(i)
         for(let n=0;n<42;n++)tick(1/60)
         draw(1/60,0)
         keys.add('KeyD');trigger(true);tick(1/60);trigger(false)
         events=[]
         draw(1/60,0)
         record.push({q,index:lab.state.index,events:events.slice(),range:Array.from(gl.getParameter(gl.DEPTH_RANGE)),error:gl.getError()})
       }
     }
   }finally{r.render=render}
   return record
 })
 for(const [n,row] of passes.entries()){
   assert.equal(row.index,n%3)
   assert.deepEqual(row.range,[0,1])
   assert.equal(row.error,0)
   assert.deepEqual(row.events,row.q==='high'?['world','model','flash']:['model','world','flash'])
 }
 console.log('Model, world and transparent effects order passed for all guns on both presets')
}finally{await browser.close()}
