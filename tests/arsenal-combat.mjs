// Supplement the shared before / after route with each new gun in use.
// Keep the browser on the real animation clock. No capture or throttling.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {enter} from './play.mjs'
import {weapons} from '../src/arsenal.js'
const {browser,page}=await enter(1280,720,'low')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
const count=Number(process.env.RUNS||3)
try{
 const results=await page.evaluate(async count=>{
   const {camera,horde,game,renderer,trigger,look,tick,keys,pressed,draw}=lab
   const frame=()=>new Promise(requestAnimationFrame)
   const gl=renderer.getContext(),runs=[]
   const cues=[]
   const play=lab.audio.play.bind(lab.audio)
   lab.audio.play=(...args)=>{cues.push(args[0]);return play(...args)}
   async function run(i){
     let seed=48134
     Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
     lab.reset('extract');lab.unlock()
     const q=lab.snapshot()
     q.index=i
     Object.assign(q.arsenal[i],{core:1,control:1,finish:2,rank:2,unlocked:255})
     lab.restore(q)
     while(horde.list.length<17)horde.spawnVariant(['walker','siren','walker','brute','stalker'][horde.list.length%5],0,0,0,20)
     horde.list.forEach((z,n)=>{
       z.root.position.set((n%4-1.5)*1.52+(n>>2)%2*.41,0,7-(n>>2)*2.07-(n%3)*.53)
       z.alert=20;z.root.rotation.y=0
     })
     for(let k=0;k<54;k++)tick(1/60)
     for(let k=0;k<10;k++){look(k*.02,-.044);draw(1/60,0);await frame()}
     if(horde.list.length!==17)throw Error('Wrong number of infected')
     const initial=lab.state.fireId,times=[],render=renderer.info.render
     cues.length=0
     let t=0,loading=false,active=0,calls=0,triangles=0
     const start=await frame()
     game.start()
     let previous=start
     while(t<6){
       keys.clear();keys.add(Math.cos(3.7*t)>0?'KeyD':'KeyA')
       look(.24*Math.sin(t*1.5),-.052+.041*Math.sin(t*2))
       const gap=i===3?.46:i===4?.94:.8
       trigger((t<1.88||t>4.35)&&t%gap<.27)
       if(t>=2.03&&!loading){pressed.add('KeyR');loading=true}
       const now=await frame()
       times.push(now-previous);previous=now;t=(now-start)/1000
       calls+=render.calls;triangles+=render.triangles;active+=horde.list.length
       if(!lab.state.life)throw Error('Player died early')
     }
     trigger(false);game.pause()
     const n=times.length
     times.sort((a,b)=>a-b)
     const shots=lab.state.fireId-initial
     if(gl.getError()||shots<3||!cues.includes('reload')||!cues.includes('shot')||lab.state.loading)throw Error('Incomplete combat sample '+[i,n,shots,cues])
     runs.push({slot:i+1,seconds:t,frames:n,shots,kills:lab.state.kills,fps:n/t,ms:t*1000/n,p95:times[Math.floor(n*.95)],
       calls:calls/n,triangles:triangles/n,meanActors:active/n,position:camera.position.toArray()})
   }
   for(let n=0;n<count;n++)for(let j=0;j<3;j++)await run(3+(j+n)%3)
   return {renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
     viewport:[innerWidth,innerHeight],resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],volume:lab.opts.volume,runs}
 },count)
 assert.deepEqual(errors,[])
 results.summary=[3,4,5].map(i=>{
   const runs=results.runs.filter(r=>r.slot===i+1)
   const sum=k=>runs.reduce((n,r)=>n+r[k],0)
   const seconds=sum('seconds'),frames=sum('frames')
   return {name:weapons[i].name,runs:runs.length,seconds,frames,fps:frames/seconds,ms:seconds*1000/frames,shots:sum('shots')}
 })
 if(process.env.RESULT)fs.writeFileSync(process.env.RESULT,JSON.stringify(results,null,2)+'\n')
 console.table(results.summary)
}finally{await browser.close()}
