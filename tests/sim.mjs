import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],executablePath:process.env.CHROME||'/usr/bin/chromium'})
let page=await browser.newPage({viewport:{width:480,height:270}})
page.on('pageerror',e=>console.error(e));page.on('console',m=>console.log(m.text().slice(0,500)))
try{
await page.goto((process.env.GAME_URL||'http://localhost:3000/')+'?test')
await page.evaluate(()=>{localStorage.afterlight='{"quality":"low"}'})
await page.reload()
await page.click('#play')
await page.waitForFunction(()=>!!window.lab,null,{timeout:60000})
let res=await page.evaluate(()=>{
 const {game,ctx,camera,horde,loot,tick,draw,keys,pressed,reset,shoot,change,look}=lab
 game.pause()
 const pos=camera.position
 const frames=(n)=>{for(let i=0;i<n;i++)tick(1/60)}
 const press=(k)=>{pressed.add(k);frames(1)}
 let ok={}
 function check(desc,pass){
  ok[desc]=!!pass
  console.log(desc,pass,pos.x,pos.z,JSON.stringify(lab.state).slice(0,215))
 }
 frames(60*25)
 check('Death from horde',lab.state.life<=0)
 reset()
 check('New run',lab.state.life===100&&lab.state.kills===0)
 // Wait for the initial draw, then use normal firing input.
 frames(24);check('Pistol drawn',lab.state.swap===0)
 look(.118);lab.trigger(true);frames(1);lab.trigger(false);frames(1);check('Fire',lab.state.mag[0]===11)
 press('KeyR');frames(95);check('Reload',lab.state.mag[0]===12&&lab.state.reserve[0]===47)
 const played=[]
 const play=lab.audio.play
 lab.audio.play=(name,...params)=>{played.push([name,...params]);play(name,...params)}
 lab.unlock()
 for(let i=0;i<3;i++){
   if(i){
    press('Digit'+(i+1))
    check('Holstering '+(i-1),lab.state.holster>0&&lab.state.index===i-1)
    frames(14);check('Drawing '+i,lab.state.index===i&&lab.state.swap>0)
    frames(22)
   }
   lab.state.mag[i]=1
   lab.trigger(true);frames(1);lab.trigger(false)
   check('Final shot '+i,lab.state.mag[i]===0)
   frames(49);lab.trigger(true);frames(1);lab.trigger(false)
   check('Empty and auto reload '+i,lab.state.loading>0&&played.some(([n,j])=>n==='empty'&&i===j))
   frames([92,146,113][i])
   check('Reload complete '+i,lab.state.mag[i]===[12,6,30][i]&&!lab.state.loading)
 }
 reset();frames(24)
 for(let kind of ['glass','door','wall','prop']){
   const b=ctx.boxes.find(b=>b.kind===kind&&b.hp>0)
   let c=b.min.clone().lerp(b.max,.5);let dx=b.max.x-b.min.x,dz=b.max.z-b.min.z
   pos.copy(c);pos.x+=dx<dz?.45+dx*.5:0;pos.z+=dx>=dz?.45+dz*.5:0
   look(dx<dz?Math.PI/2:0);pos.y=c.y
   shoot(false);shoot(false);check('Breach '+kind,b.gone)
 }
 reset()
 for(const item of loot.items.filter(a=>[1,2,'fuse','relay'].includes(a.type)).filter((a,i,l)=>l.findIndex(b=>a.type===b.type)===i||a.type==='fuse'&&a.x===-18)){
   pos.set(item.x,1.6,item.z+1.5);look(0)
   press('KeyE');check('Use '+item.title+' '+item.x,item.taken)
   frames(20)
 }
 // Defend in a circle around the relay. Collision, attacks, healing and
 // movement use the same input and simulation as the normal animation loop.
 keys.add('KeyW');keys.add('ShiftLeft')
 for(let i=0;i<46*60&&!lab.state.win&&lab.state.life>0;i++){
   const angle=Math.atan2(pos.z+105,pos.x-14)+.5
   let x=14+Math.cos(angle)*6,z=-105+Math.sin(angle)*6
   look(Math.atan2(pos.x-x,pos.z-z))
   if(lab.state.life<58)pressed.add('KeyH')
   tick(1/60)
 }
 check('Relay survival',lab.state.win)
 return ok
})
assert.ok(Object.values(res).every(Boolean),JSON.stringify(res))
}finally{await browser.close()}
