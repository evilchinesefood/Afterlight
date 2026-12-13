// A real-time run (no simulated clock). Read consecutive rAF timestamps
// during movement, shots, reloads and swaps. Audio runs on the live context.
import {enter} from './play.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {page,browser}=await enter(1280,720,'low')
try{
 const result=await page.evaluate(async()=>{
   const {game,audio,reset,unlock,trigger,pressed,keys,change,renderer}=lab
   const gl=renderer.getContext()
   const {width,height}=renderer.domElement
   const wait=()=>new Promise(requestAnimationFrame)
   let hits=[]
   const play=audio.play
   audio.play=(s,...args)=>{hits.push([s,args[0]]);play(s,...args)}
   reset();unlock()
   game.start()
   // Warm shader compilation and audio buffers.
   for(let i=0;i<10;i++)await wait()
   const start=await wait(),times=[],states=[]
   let prev=start
   const cues=[
    [.10,()=>keys.add('KeyW')],[.54,()=>keys.clear()],
    [.69,()=>trigger(true)],[.90,()=>trigger(false)],[1.02,()=>pressed.add('KeyR')],
    [2.83,()=>change(1)],[3.57,()=>trigger(true)],[3.83,()=>trigger(false)],
    [4.28,()=>pressed.add('KeyR')],[6.95,()=>change(2)],
    [7.76,()=>trigger(true)],[8.24,()=>trigger(false)],
    [8.48,()=>pressed.add('KeyR')],[10.46,()=>keys.add('KeyD')],[11.16,()=>keys.clear()]
   ]
   do{
    const t=await wait()
    times.push(t-prev);prev=t
    const now=(t-start)*.001
    while(cues.length&&cues[0][0]<=now)cues.shift()[1]()
    if(!states.length||now-states.at(-1).t>.5)states.push({t:now,tris:renderer.info.render.triangles,draws:renderer.info.render.calls})
   }while(prev-start<11500)
   game.pause()
   times.sort((a,b)=>a-b)
   return {device:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),viewport:[innerWidth,innerHeight],internal:[width,height],volume:lab.opts.volume,frames:times.length,duration:(prev-start)/1000,averageFPS:1000*times.length/(prev-start),medianMs:times[Math.floor(.5*times.length)],p95Ms:times[Math.floor(.95*times.length)],hits,states}
 })
 console.log(JSON.stringify(result,null,2))
 fs.writeFileSync(process.env.RESULT||'/tmp/afterlight-combat.json',JSON.stringify(result,null,2))
 for(let j=0;j<3;j++)for(const name of ['shot','reload'])assert.ok(result.hits.some(([s,i])=>s===name&&i===j),name+' '+j)
}finally{await browser.close()}
