// Integration fixtures jump between locations. blackout-route.mjs separately
// completes the entire mission with ordinary movement, supplies and damage.
import assert from 'node:assert/strict'
import {enter} from './play.mjs'
const {browser,page}=await enter(1280,720,'low')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
try{
 await page.evaluate(async()=>{
   const spec=await import('/src/grid.js')
   const {tick,pressed,look,draw,ctx,camera,field}=lab
   const pos=camera.position
   function frames(n=1){for(let i=0;i<n;i++)tick(1/60)}
   function press(code){pressed.add(code);frames()}
   function at(x,z,yaw=0){
     pos.set(x,1.62,z);look(yaw,0);frames()
   }
   function check(ok,msg){
     if(!ok)throw Error(msg+' @ '+pos.x+', '+pos.z+' prompt '+lab.state.interact)
     console.log('Pass',msg)
   }
   function approach(a,test,r=1.73){
     for(let i=0;i<24;i++){
       const t=Math.PI*2*i/24,x=a.x+r*Math.sin(t),z=a.z+r*Math.cos(t)
       if(!ctx.clear(x,z,.36))continue
       at(x,z,t)
       if(test.test(lab.state.interact))return true
     }
     return false
   }
   function saveReload(){lab.restore(JSON.parse(JSON.stringify(lab.snapshot())))}
   window.qa17={spec,frames,press,at,check,approach,saveReload}
   lab.reset('blackout')
   check(field.online===0&&field.state.fuel===1,'fresh grid')
   check(approach(spec.stations[0],/Start generator/),'main controls in reach')
   press('KeyE');frames(120)
   saveReload()
   check(field.state.fuel===0&&field.state.grid[0].start>=0,'load during startup')
   at(15,0)
   check(!field.state.grid[0].on&&field.state.grid[0].primed,'abandoned startup retains fuel')
   check(approach(spec.stations[0],/Restart/),'return to generator')
   press('KeyE');frames(302)
   check(field.online===1&&ctx.gridAt(-21,-23)&&!ctx.gridAt(90,-23),'only restored district is lit')
   const xp=field.state.xp
   press('KeyE');frames()
   check(!ctx.gridAt(0,0)&&field.online===0,'isolate running generator')
   press('KeyE');frames(302)
   check(field.online===1&&field.state.xp===xp,'restarts do not farm XP')
   field.radio.open(4);field.radio.input('Enter');field.radio.close()
   check(field.state.perks[0]===1,'learn skill in field radio')
   lab.reset('blackout');frames(35);press('KeyC');frames(21)
   check(lab.state.crouched&&pos.y<1.29&&ctx.senses.radius<1,'crouch lowers eye and noise')
   press('KeyT');frames(5)
   check(ctx.senses.lit&&lab.state.battery<100&&field.state.gear[2].condition<100,'light exposure and drain')
   const before=lab.supplies.bag.scrap
   press('KeyL');frames(12)
   check(ctx.senses.lure&&lab.supplies.bag.scrap===before-1,'lure consumes one scrap')
   saveReload()
   check(ctx.senses.lure&&lab.state.crouched,'load mid-lure and stealth')
   frames(36)
   check(ctx.senses.lure.next>ctx.senses.lure.land,'metal lure activated on landing')
   frames(365)
   check(!ctx.senses.lure,'lure expires')
   lab.keys.add('ShiftLeft');frames();lab.keys.clear()
   check(!lab.state.crouched,'sprint cancels stealth')
   lab.reset('blackout')
   for(const a of spec.fuelSites){
     check(approach(a,/generator fuel/),'reachable fuel '+a.x+', '+a.z)
     press('KeyE')
   }
   check(field.state.fuel===9,'one charge per can')
   for(let i=0;i<spec.strongholds.length;i++){
     const a=spec.strongholds[i]
     lab.reset('blackout')
     check(approach(a,/Locked/),'reachable cache at '+a.name)
     press('KeyE')
     const id=spec.district(a.x,a.z)
     // A built fixture and this test can have distinct module instances.
     const target=field.target(),station=spec.stations[id]
     check(target?.x===station.x&&target.z===station.z&&target.name===station.name&&field.state.tracking==='grid'+id,'lock points to correct district')
     const g=field.state.grid[id]
     g.primed=g.on=true
     frames(8)
     check(field.state.vaults[i].awake&&/Open (relic|rare) cache/.test(lab.state.interact),'defended cache unlocked')
     press('KeyE')
     const vault=field.state.vaults[i]
     check(vault.opened&&field.state.gear[vault.item].tier===vault.tier,'equipment granted')
     saveReload();frames()
     check(field.state.vaults[i].opened&&!lab.state.interact?.includes('cache'),'cache stays empty')
   }
   lab.reset('story')
   const count=ctx.people.length
   const old=lab.snapshot()
   delete old.blackout
   for(const actor of old.horde.list||[])delete actor.group
   lab.restore(old)
   check(ctx.people.length===count&&count===2&&field.online===0,'old story data keeps both survivors')
   // Exercise each live event, serializing in transit to its objective.
   for(let i=0;i<4;i++){
     lab.reset('blackout')
     const d=field.state
     for(let j=0;j<4;j++)if(spec.nextBroadcast(d,0,pos).type===i)break
     frames(9);press('KeyY')
     saveReload()
     const a=field.state.call
     check(a.type===i&&field.target()===a,'restored event '+i)
     if(i<2)check(ctx.people.length===1,'event actor restored')
     if(i===2){lab.setTime(11);frames(1)}
     check(approach(a,[/Help June/,/Pay toll/,/convoy supplies/,/Route emergency/][i]),'reach '+spec.calls[i])
     frames(32);draw(.016)
     if(i===1)check(a.sprung>0,'ambush triggered')
     if(i===2)check(!ctx.clear(a.x-4,90.025,.28),'parked convoy blocks lane')
     press(i===1?'KeyF':'KeyE');frames(2)
     check(a.resolved&&field.state.cleared===1,'resolve '+spec.calls[i])
     if(i<2){
       check(ctx.people.length===1,'traveller stays after encounter')
       at(0,132);frames(10)
       check(ctx.people.length===0,'traveller departs out of sight')
     }
     check(field.state.fuel===[2,1,3,2][i],'reward '+i)
     saveReload()
     check(field.state.call.resolved&&field.state.tracking==='','no repeated reward')
   }
 })
 await page.evaluate(()=>{
   const {spec,frames,press,at,check,saveReload}=qa17
   const {ctx,doors,supplies,field,breakPart,draw,camera}=lab
   const {radio}=field,{bag}=supplies
   lab.reset('blackout')
   at(-15.5,-90)
   check(supplies.site===ctx.havens[2],'Pine Watch safehouse')
   Object.assign(bag,{scrap:7,used:11})
   lab.damage(20)
   radio.open()
   for(let i=0;i<4;i++){
     radio.input('Enter')
     check(field.state.shelters[2].builds[i],'install '+spec.stationNames[i])
     if(i<3)radio.input('KeyS')
   }
   radio.input('KeyD');radio.input('Enter')
   check(field.state.shelters[2].storage[0]===1&&bag.food===0,'local locker')
   radio.input('KeyR')
   check(bag.food===1&&field.state.shelters[2].storage[0]===0,'withdraw ration')
   radio.input('KeyA');radio.input('KeyA');radio.input('Enter')
   check(field.state.gear[0].condition===100&&bag.scrap===1,'repair worn jacket at bench')
   radio.close();press('KeyT');frames(72)
   const charge=lab.state.battery
   field.state.grid[3].on=true;frames(15)
   check(charge<99.6&&lab.state.battery>99.9,'powered shelter charges lamp')
   const anchor=doors.anchors.find(a=>spec.doorStation(a,ctx.havens)===2)
   doors.change(anchor,true)
   breakPart(anchor.b,40,anchor.pos)
   check(anchor.b.initial-anchor.b.hp===20,'reinforcement halves damage')
   const id=ctx.boxes.findIndex(b=>b.kind==='glass'&&b.initial>0&&!b.gone)
   const b=ctx.boxes[id]
   const point=b.getCenter(camera.position.clone())
   breakPart(b,b.hp+15,point)
   draw(.016)
   saveReload()
   check(field.state.shelters[2].builds.every(Boolean)&&field.state.shelters[0].builds.every(x=>!x),'upgrades local after reload')
   check(anchor.b.initial-anchor.b.hp===20&&!anchor.b.gone&&b.gone,'world damage restored')
   check(field.state.scars.some(s=>s.id===id&&s.broken),'glass fragments restored')
   lab.reset('blackout')
   at(0,-115)
   frames(85)
   const before=field.state.packs[2].count
   const mob=lab.horde.list.find(z=>z.group===2)
   check(!!mob,'passing group joins local horde')
   field.defeated(mob)
   check(field.state.packs[2].count===before-1,'group casualties recorded')
   lab.reset('blackout')
   for(const g of field.state.grid){g.on=g.primed=true}
   field.state.final=3;field.state.sync=27
   saveReload();frames(72)
   check(field.state.sync===27,'last stand clock stops out of range')
   at(-4,-87);frames(65)
   check(field.state.sync>28&&field.surge,'clock resumes inside perimeter')
   saveReload();frames(4)
   check(field.state.sync>28&&field.state.sync<29&&field.online===4,'last stand progress restored')
   lab.reset('blackout')
   lab.game.start()
 })
 await page.keyboard.press('j')
 await page.waitForSelector('#field:not([hidden])')
 const start=await page.evaluate(()=>lab.state.time)
 for(const tab of ['Equipment','Shelter','Locker','Skills','Log','Signals']){
   await page.keyboard.press('ArrowRight')
   assert.equal(await page.locator('#field .channels .selected').textContent(),tab)
 }
 await page.keyboard.press('ArrowDown')
 await page.keyboard.press('Enter')
 await page.waitForSelector('#field[hidden]',{state:'attached'})
 await page.evaluate(start=>{
   lab.game.pause()
   qa17.check(lab.field.state.tracking==='grid1','keyboard waypoint pin')
   qa17.check(lab.state.time-start<.4,'radio pauses play')
   qa17.check(lab.renderer.getContext().getError()===0,'no WebGL errors')
 },start)
 assert.deepEqual(errors,[])
 console.log('Blackout integration passed')
}finally{await browser.close()}
