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
     // Use the same animated landmark as contacts.mjs. A fixed fraction
     // of standing height can miss a leaning or stumbling pose.
     if(head){
       const root=actor.root
       root.updateMatrixWorld()
       const point=p.clone().set(0,.131,.03)
         .applyMatrix4(root.skeleton.bones[2].matrixWorld)
         .applyMatrix4(root.matrixWorld)
       const dx=p.x-point.x,dz=p.z-point.z
       look(Math.atan2(dx,dz),Math.atan2(point.y-p.y,Math.hypot(dx,dz)))
     }else look(0,Math.atan2(actor.height*.57-p.y,3))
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
 assert.deepEqual(taps,[23,22,22],'brief second click fires once at readiness')
 assert.equal(early,12,'expired tap during switch is discarded')
 assert.equal(late,11,'late tap during switch is honored')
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
 const action=await page.evaluate(()=>{
   const {reset,unlock,change,tick,pressed,trigger,draw,look,opts,renderer:r,audio}=lab
   const step=(n=1,dt=1/60)=>{for(let i=0;i<n;i++)tick(dt)}
   const equip=i=>{reset();unlock();change(i);step(40);look(0,1.1)}
   const tap=()=>{trigger(true);trigger(false);step()}
   const key=code=>{pressed.add(code);step()}
   const count=()=>[lab.state.mag[1],lab.state.reserve[1]]
   const cues=[],play=audio.play
   audio.play=(name,...args)=>{
     if(name==='reload')cues.push(args)
     play(name,...args)
   }
   equip(1);lab.state.mag[1]=0;key('KeyR')
   step(25)
   const stages=[count()]
   step(2);stages.push(count())
   step(28);stages.push(count())
   tap()
   const cancelling=lab.state.returning
   step(8);stages.push(count())
   const cancelled=!lab.state.loading
   step(65);stages.push(count())
   key('KeyR');step(29);stages.push(count())
   change(0);step(45);stages.push(count())
   change(1);step(39);key('KeyR');step(90);stages.push(count())
   equip(1);lab.state.mag[1]=0;lab.state.reserve[1]=3
   key('KeyR')
   for(let i=0;i<20;i++)step(1,.1)
   stages.push(count())
   audio.play=play

   const rows=[],render=r.render
   let marks
   r.render=function(scene,camera){
     if(camera.isPerspectiveCamera&&camera!==lab.camera)scene.traverseVisible(o=>{
       const g=o.geometry
       if(!g?.userData.lights||!o.layers.test(camera.layers))return
       marks=g.userData.lights.map(([index])=>g.attributes.color.getY(index))
     })
     return render.call(this,scene,camera)
   }
   try{
     for(const q of ['low','high']){
       opts.quality=q
       for(let i=0;i<3;i++){
         equip(i);draw(1/60,0)
         const full=marks?.slice(),programs=r.info.programs.length
         key('KeyX');step(25);draw(1/60,0)
         const inspecting=lab.state.inspect>0
         const initial=lab.state.mag[i]
         tap();draw(1/60,0)
         const fired=lab.state.mag[i]===initial-1&&!lab.state.inspect
         const unchanged=programs===r.info.programs.length
         if(!unchanged)console.error('new programs',q,i,JSON.stringify(r.info.programs.slice(programs).map(p=>[p.name,p.type,p.cacheKey.slice(0,85)])))
         const after=marks?.slice()
         lab.state.mag[i]=0;step(52);tap();draw(1/60,0)
         const empty=marks?.slice()
         const score=document.querySelector('.score').getBoundingClientRect()
         const ammo=document.querySelector('.ammo').getBoundingClientRect()
         rows.push({q,i,inspecting,fired,unchanged,full,after,empty,dry:lab.state.dry>0,overlay:score.width<innerWidth*.5&&ammo.height<innerHeight*.4})
       }
     }
   }finally{r.render=render}
   return {rows,stages,cues,cancelling,cancelled}
 })
 assert.deepEqual(action.stages,[[0,99],[4,95],[8,91],[7,91],[7,91],[11,87],[11,87],[12,86],[3,0]])
 assert.ok(action.cancelling&&action.cancelled)
 assert.deepEqual(action.cues.slice(0,4).map(a=>a[2]),[0,.47,.94,.94])
 for(const row of action.rows){
   const name=row.q+' model '+row.i
   assert.ok(row.inspecting&&row.fired&&row.dry,name+' short inspection, interruption and empty click')
   assert.ok(row.overlay,name+' HUD fits')
   assert.ok(row.unchanged,name+' no synchronous first-shot program creation')
   assert.equal(row.full.length,[12,6,14][row.i],name+' readout has all its segments')
   assert.notDeepEqual(row.full,row.after,name+' ammunition indicators')
   assert.ok(row.empty.every(g=>g<.2),name+' empty warning')
 }
 console.log('Rook partial reloads, interruption, audio offsets, warm effects, inspections, live model readouts and HUD passed')
}finally{await browser.close()}
