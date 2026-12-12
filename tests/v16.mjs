export async function run({page,shot,folder}){
 await shot('01-south-camp',()=>{
   lab.reset('story');lab.setTime(34)
   qa.view(.65,47.2,Math.PI/2,-.115);qa.frames(36)
   qa.check(lab.story.objective(0).index===0,'south camp objective')
 })
 await shot('02-camp-log',()=>{
   qa.view(-1.4,47.88,Math.PI/2,-.235)
   console.log('near note',lab.state.interact)
   qa.press('KeyE');qa.check(lab.story.active&&lab.story.objective(0).index===1,'read log')
   const t=lab.state.time;qa.frames(90);qa.check(lab.state.time===t,'reading freezes clock')
 })
 await shot('03-road-mechanic',()=>{
   lab.answer('KeyE');qa.view(-.96,45.95,Math.PI/2,-.07)
   qa.frames(10);qa.check(lab.state.interact==='Talk to Cal','Cal prompt')
 })
 await shot('04-survivor',()=>{
   qa.press('KeyE');qa.check(lab.story.active,'Cal dialogue')
 })
 await shot('05-medic',()=>{
   const {check,view,frames,press}=qa
   lab.answer('Digit1');check(lab.supplies.bag.food===0&&lab.story.objective(0).index===2,'shared ration')
   view(90,-6.7);press('KeyE')
   lab.keys.add('KeyW');frames(112);lab.keys.clear()
   check(lab.camera.position.z<-12,'hospital on foot')
   lab.look(-.42,-.07);frames(6)
   console.log('Mara approach',lab.camera.position.toArray(),lab.state.interact)
 })
 await shot('06-north-camp',()=>{
   const {check,view,frames,press}=qa
   view(90,-14.22,-.69,-.08)
   check(lab.state.interact==='Talk to Mara','Mara prompt')
   press('KeyE');lab.answer('Digit1')
   check(!lab.state.packs&&lab.story.objective(0).index===3,'gave medkit')
   for(const a of lab.loot.items.filter(a=>a.type==='fuse').slice(0,2)){
     view(a.x,a.z+1.35);press('KeyE')
   }
   check(lab.state.fuses===2&&lab.story.objective(2).index===4,'two fuses')
   view(14,-103.5);press('KeyE')
   check(lab.state.siege<0,'relay needs north camp frequency')
   view(-.8,-72,-Math.PI/2,-.1);frames(12)
 })
 await shot('07-broadcast',()=>{
   const {check,view,frames,press}=qa
   view(1.15,-72.88,-Math.PI/2);press('KeyE');lab.answer('KeyE')
   check(lab.story.objective(2).index===5,'log and survivors resolved')
   view(14,-103.5);press('KeyE');check(lab.state.siege>44,'relay activated')
   const {keys,pressed,look,camera,tick}=lab,pos=camera.position
   keys.add('KeyW');keys.add('ShiftLeft')
   for(let i=0;i<46*60&&!lab.story.active&&lab.state.life>0;i++){
     const angle=Math.atan2(pos.z+105,pos.x-14)+.5
     const x=14+Math.cos(angle)*6,z=-105+Math.sin(angle)*6
     look(Math.atan2(pos.x-x,pos.z-z))
     if(lab.state.life<58)pressed.add('KeyH')
     tick(1/60)
   }
   console.log('At end',lab.state.life,lab.state.siege)
   check(lab.story.active&&lab.state.life>0,'45 second defense and final choice')
   window.endSave=lab.snapshot()
 })
 await shot('08-relief-drop',()=>{
   for(const [i,name] of ['Last ferry','Night watch','All aboard'].entries()){
     if(i){lab.restore(window.endSave);qa.frames(1)}
     lab.answer('Digit'+(i+1))
     qa.check(lab.state.win&&lab.game.ending[0]===name,name)
   }
   lab.reset('story')
   qa.view(-.96,45.95,Math.PI/2);qa.press('KeyE');lab.answer('Digit2')
   lab.story.finish();lab.answer('Digit3')
   qa.check(lab.story.active&&!lab.state.win,'convoy unavailable after refusal')
   lab.reset('endless');lab.setTime(23);qa.frames(36)
   qa.check(lab.loot.items.filter(a=>a.type==='relay'||a.type==='fuse').every(a=>a.taken),'no extraction in endless')
   const d=lab.drop.target
   qa.check(!!d,'daily relief drop')
   qa.view(d.x,d.z+3.7,0,-.17);qa.frames(8)
 })
 await page.evaluate(()=>{
   const {check,press,frames,view}=qa
   const d=lab.drop.target
   view(d.x,d.z+1.6);press('KeyE')
   check(!lab.drop.target&&lab.state.packs===2,'relief collected once')
   lab.setTime(169.98);frames(5)
   check(lab.climate.day===2&&!!lab.drop.target,'midnight replenishes')
   const c=lab.drive.cars[1];view(c.x,c.z-1.7,Math.PI);press('KeyV')
   lab.keys.add('KeyW');frames(46);lab.keys.clear()
   const data=lab.snapshot()
   lab.reset('story');lab.restore(data)
   check(lab.ctx.driving&&lab.climate.day===2&&lab.drive.cars[1].x===data.drive.cars[1].x,'vehicle and day restored')
   check(lab.drop.target.x===data.drop.x&&lab.drop.target.z===data.drop.z,'drop position restored')
   const a=lab.doors.anchors[0]
   lab.reset('story');view(a.pos.x+1.4,a.pos.z,Math.PI/2);press('KeyB')
   view(-1.4,47.88,Math.PI/2);press('KeyE');lab.answer('KeyE')
   view(-.96,45.95,Math.PI/2);press('KeyE');lab.answer('Digit1')
   lab.setTime(47);frames(4);press('KeyK')
   const data2=JSON.parse(localStorage['afterlight.16.story'])
   check(data2.day===1&&data2.story.cal===1&&data2.edits.length>=2,'manual save')
 })
 // Hard reload and use the public Continue button, retaining the previous localStorage.
 await page.reload()
 await page.click('[data-mode=story]')
 await page.waitForFunction(()=>document.querySelector('#play span').textContent==='Continue')
 await page.evaluate(()=>document.fonts.ready)
 await page.screenshot({path:folder+'/09-modes.jpg',quality:95})
 await page.click('#play')
 await page.waitForFunction(()=>!!window.lab)
 await page.evaluate(()=>{
   lab.game.pause()
   const check=(v,s)=>{if(!v)throw Error(s);console.log('pass',s)}
   const saved=JSON.parse(localStorage['afterlight.16.story'])
   check(lab.ctx.mode==='story'&&lab.story.snapshot().cal===1&&lab.story.objective(0).index===2,'continue story after page reload')
   check(!lab.doors.anchors[0].b.gone&&!lab.supplies.bag.food&&lab.state.boards===3,'barricade and inventory')
   check(lab.state.time>=47&&lab.horde.list[0].seed===saved.horde.list[0].seed,'clock and enemies')
 })
}
