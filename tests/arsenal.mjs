import assert from 'node:assert/strict'
import {enter} from './play.mjs'
import {weapons,newCaches} from '../src/arsenal.js'

const {browser,page}=await enter(960,540,'low')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
try{
 // Walkable route from the spawn to a clear interaction approach for
 // each new location, without opening buildings, glitching or jumping.
 const reachable=await page.evaluate(caches=>{
   const {camera,ctx}=lab
   const remaining=new Set(caches),point=camera.position.clone(),v=point.clone()
   const queue=[[0,14]],seen=new Set()
   for(let n=0;n<queue.length&&remaining.size;n++){
     const [x,z]=queue[n]
     for(const a of remaining){
       if(Math.hypot(a.x-x,a.z-z)>1.75)continue
       point.set(x,1.62,z);v.set(a.x,1,a.z).sub(point)
       const limit=v.length()-.3
       if(!ctx.ray(point,v.normalize(),limit))remaining.delete(a)
     }
     for(const [dx,dz] of [[0,-.5],[0,.5],[-.5,0],[.5,0]]){
       const u=x+dx,w=z+dz,key=u+1000*w
       if(u< -25||u>129||w< -94||w>30||seen.has(key))continue
       seen.add(key)
       if(ctx.clear(u,w,.39))queue.push([u,w])
     }
   }
   return [...remaining]
 },newCaches)
 assert.deepEqual(reachable,[])
 const pickups=await page.evaluate(caches=>{
   const runs=[]
   for(const mode of ['blackout','story','extract','endless']){
     lab.reset(mode)
     const results=[]
     for(const {x,z,type} of caches){
       lab.camera.position.set(x,1.62,z+1.18)
       lab.look(0,-.2)
       lab.tick(1/60)
       const label=lab.state.interact
       lab.pressed.add('KeyE')
       for(let n=0;n<35;n++)lab.tick(1/60)
       lab.draw(.02)
       results.push([label,lab.state.index,lab.state.owned[type],lab.state.reserve[type]])
     }
     const a=lab.snapshot()
     lab.reset('extract')
     lab.restore(a)
     const b=lab.snapshot()
     runs.push({mode,results,restore:a.mode===b.mode&&JSON.stringify(a.loot)===JSON.stringify(b.loot)&&b.index===5})
   }
   return runs
 },newCaches)
 for(const run of pickups){
   assert.deepEqual(run.results,newCaches.map(({type:i})=>[weapons[i].name,i,true,weapons[i].pack]),run.mode+' caches')
   assert.ok(run.restore)
 }
 console.log('Every new cache, pickup, draw and checkpoint passed in all four modes')
 const combat=await page.evaluate(()=>{
   const {tick,trigger,reset,look,change,unlock,draw,pressed}=lab
   const advance=(n,hz=60)=>{for(let i=0;i<n;i++)tick(1/hz)}
   const tap=()=>{trigger(true);trigger(false);advance(1)}
   function setup(i){
     reset('extract');unlock();if(i)change(i);advance(36);look(0,1)
   }
   const shots=[]
   for(const hz of [30,60,90,120,144]){
     setup(3)
     trigger(true)
     const ticks=[]
     let id=lab.state.fireId
     for(let i=0;i<hz;i++){
       tick(1/hz)
       if(lab.state.fireId!==id){id=lab.state.fireId;ticks.push(i/hz)}
     }
     trigger(false);shots.push({hz,ticks})
   }
   setup(3);tap();advance(30)
   const tapCost=42-lab.state.mag[3]
   tap();change(4);advance(40)
   const stopped=lab.state.mag[3]
   const loads=[]
   for(const n of [3,4,5]){
     setup(n);tap();advance(20);draw(.016)
     const spent=lab.state.mag[n]
     pressed.add('KeyR');advance(10);draw(.016)
     const loading=lab.state.loading
     advance(123);draw(.016)
     loads.push({n,spent,loading,final:lab.state.mag[n],spare:lab.state.reserve[n]})
   }
   return {tapCost,shots,stopped,loads}
 })
 assert.equal(combat.tapCost,3)
 assert.equal(combat.stopped,38)
 for(const {hz,ticks} of combat.shots){
   assert.equal(ticks.length,9)
   ticks.forEach((t,i)=>assert.ok(Math.abs(t-(Math.floor(i/3)*.39+(i%3)*.083))<1.01/hz))
 }
 for(const {n,spent,loading,final,spare} of combat.loads){
    assert.ok(loading>0)
    assert.equal(final,weapons[n].mag)
    assert.equal(final-spent,99-spare)
 }
 console.log('Burst cadence at 30–144 Hz, tap, switch cancellation and full reloads passed')
 const effects=await page.evaluate(()=>{
   const {ctx,horde,reset,look,tick,change,unlock,draw,trigger,locker,enterArmory,damage}=lab
   function advance(n){for(let i=0;i<n;i++)tick(1/60)}
   function setup(i){
     reset('extract');unlock();change(i);advance(38)
     for(const z of horde.list){z.root.position.set(-24,0,41);z.hp=100}
     look(0,1)
   }
   function apply(slot,id){
     enterArmory()
     document.querySelector('[data-slot='+slot+'][data-id="'+id+'"]').click()
     const button=document.querySelector('[data-action=apply]')
     if(button.disabled)throw Error(button.innerText)
     button.click();locker.close(false)
   }
   setup(5)
   const [a,b,c,d]=horde.list
   function group(){
     for(const [n,z] of [a,b,c,d].entries()){
       z.root.position.set([0,1.9,3.54,4.1][n],0,10)
       z.hp=150;z.pushX=z.pushZ=0
       z.animate(0)
     }
     look(0,-.12)
     lab.shoot(false)
     draw(.016)
     return [a,b,c,d].map(z=>150-z.hp)
   }
   const chain=group()
   const wall=ctx.solid(1,10,.12,3,3,'wall')
   const blocked=group()
   ctx.hide(wall)
   setup(3)
   const far=horde.list.at(-1)
   far.alert=0;far.root.position.set(0,0,-16)
   apply('control',2)
   trigger(true);trigger(false);tick(1/60)
   const quiet=[lab.state.softShot,ctx.senses.radius,far.alert]
   advance(27);apply('control',0);trigger(true);trigger(false);tick(1/60)
   const loud=[lab.state.softShot,ctx.senses.radius,far.alert]
   setup(4);damage(25)
   lab.supplies.bag.scrap++;lab.supplies.bag.used++
   apply('core',3)
   const victim=horde.list[0]
   victim.root.position.set(0,0,10);victim.hp=12;victim.animate(1);look(0,-.12)
   const before=lab.state.life
   lab.shoot(false)
   const gained=lab.state.life-before
   setup(1)
   apply('core',2)
   const {mag,reserve}=lab.state
   mag[1]=0;reserve[1]=28
   lab.pressed.add('KeyR');advance(31)
   const groupSize=mag[1]
   advance(125)
   const full=[mag[1],reserve[1]]
   apply('core',0)
   const transferred=[mag[1],reserve[1]]
   return {chain,blocked,quiet,loud,gained,groupSize,full,transferred}
 })
 assert.deepEqual(effects.chain,[68,53,41,0])
 assert.deepEqual(effects.blocked,[68,0,0,0])
 assert.deepEqual(effects.quiet,[true,12,0])
 assert.deepEqual(effects.loud,[false,39,15])
 assert.equal(effects.gained,3)
 assert.equal(effects.groupSize,6)
 assert.deepEqual(effects.full,[18,10])
 assert.deepEqual(effects.transferred,[12,16])
 await page.evaluate(()=>{
   lab.reset('blackout');lab.unlock()
   const {bag}=lab.supplies
   Object.assign(bag,{level:2,capacity:30,scrap:21,used:25})
   lab.camera.position.set(-24.4,1.62,-22.35)
   lab.look(0);lab.tick(1/60)
   lab.enterArmory()
 })
 const choose=async(s,i=0)=>page.click('[data-slot='+s+'][data-id="'+i+'"]')
 const accept=()=>page.click('[data-action=apply]')
 await page.click('[data-gun="3"]')
 await choose('rank');await accept()
 await choose('rank')
 assert.ok(await page.isDisabled('[data-action=apply]'))
 await page.evaluate(()=>{
   lab.locker.close(false)
   lab.field.radio.open()
   for(const code of ['ArrowDown','ArrowDown','Enter','KeyJ'])lab.field.radio.input(code)
   lab.enterArmory()
 })
 await page.click('[data-gun="3"]')
 await choose('rank');await accept()
 for(const [s,i] of [['core',1],['control',3],['finish',2]]){
   await choose(s,i);await accept()
 }
 await page.click('[data-action=use]')
 const saved=await page.evaluate(()=>{
   for(let n=0;n<54;n++)lab.tick(1/60)
   lab.draw(.016)
   const snap=lab.snapshot()
   lab.reset('story');lab.restore(snap)
   for(let n=0;n<36;n++)lab.tick(1/60)
   lab.setAim(true)
   for(let n=0;n<30;n++)lab.tick(1/60)
   lab.draw(.016)
   const {kits,arms,bag,bench}=lab.armoryState()
   return {kit:kits[3],grade:arms[3].damage,used:bag.used,remaining:bag.scrap,bench,
     fov:lab.camera.fov,equipped:lab.state.index,errors:lab.renderer.getContext().getError()}
 })
 assert.deepEqual([saved.kit.rank,saved.kit.core,saved.kit.control,saved.kit.finish],[2,1,3,2])
 assert.deepEqual([saved.grade,saved.used,saved.remaining,saved.bench,saved.equipped,saved.errors],[44,14,10,true,3,0])
 assert.ok(Math.abs(saved.fov-44)<.01)
 assert.ok(await page.locator('#crosshair').evaluate(e=>e.classList.contains('focused')))
 assert.deepEqual(errors,[])
 console.log('Real workbench, grade III, finish, Surge, Focus and checkpoint restore passed')
 console.log('Arc limit, obstruction, Hush hearing, Leech, Rook top-ups and Reserve removal passed')
}finally{await browser.close()}
