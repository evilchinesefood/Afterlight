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
 game.pause();reset()
 const p=camera.position
 function path(gx,gz){
  const obs=ctx.boxes.filter(b=>b.kind==='door'&&!b.gone)
  obs.forEach(b=>b.gone=true)
  const visited=new Set(),q=[{x:Math.round(p.x*2)/2,z:Math.round(p.z*2)/2}]
  for(let i=0;i<q.length;i++){
   const a=q[i]
   if(Math.hypot(a.x-gx,a.z-gz)<1.68){
    const points=[]
    let cur=a
    while(cur.parent){points.unshift(cur);cur=cur.parent}
    obs.forEach(b=>b.gone=false)
    return points
   }
   for(let [dx,dz] of [[0,-.5],[.5,0],[-.5,0],[0,.5]]){
    let x=a.x+dx,z=a.z+dz,n=x+1000*z
    if(Math.abs(x)>75||z>38||z<-120||visited.has(n))continue
    visited.add(n);if(!ctx.clear(x,z,.38))continue
    q.push({x,z,parent:a})
   }
  }
  throw Error('No route')
 }
 keys.add('KeyW');keys.add('ShiftLeft')
 function steer(x,z,i){
    look(Math.atan2(p.x-x,p.z-z))
    pressed.add('KeyE')
    if(lab.state.life<51)pressed.add('KeyH')
    if(i%16===0)pressed.add('KeyF')
    tick(1/60)
 }
 for(let goal of [[-18,18],[18,-18],[-18,-54],[18,-54],[-3,-82],[14,-105]]){
   let steps=path(...goal)
   for(let i=0;i<3000&&steps.length;i++){
     const a=steps[0];steer(a.x,a.z,i)
     if(Math.hypot(p.x-a.x,p.z-a.z)<.15)steps.shift()
   }
   console.log('arrived',goal,p.x,p.z,JSON.stringify(lab.state))
   if(steps.length||lab.state.life<=0)return false
 }
 for(let i=0;i<46*60&&!lab.state.win&&lab.state.life>0;i++){
   const angle=Math.atan2(p.z+105,p.x-14)+.5
   steer(14+Math.cos(angle)*6,-105+Math.sin(angle)*6,i)
 }
 console.log('Result',JSON.stringify(lab.state))
 return lab.state.win
})
assert.ok(res)
}finally{await browser.close()}
