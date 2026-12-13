// Real-time strafing and turning test. Reversals keep each run on the road.
import {enter} from './play.mjs'
import fs from 'node:fs'
import {measure as combat} from './measure.mjs'
const {page,browser}=await enter(1280,720,process.env.PRESETS?.split(',')[0]||process.env.QUALITY||'low')
try{
 const measure=quality=>page.evaluate(async quality=>{
  lab.opts.quality=quality
  const {game,renderer,look,keys,camera,reset}=lab
  const gl=renderer.getContext(),next=()=>new Promise(requestAnimationFrame)
  const out={quality:lab.opts.quality,device:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),initial:[gl.drawingBufferWidth,gl.drawingBufferHeight],volume:lab.opts.volume}
  for(const [name,z] of [['street',14],['woods',-87]]){
    reset()
    camera.position.z=z;look(0)
    game.start()
    for(let i=0;i<12;i++)await next()
    const begin=await next(),frames=[]
    let last=begin,t=0,calls=0,tris=0,distance=0
    const pos=camera.position.clone()
    while(t<7){
      keys.clear();keys.add(Math.cos(t*3.7)>0?'KeyD':'KeyA')
      look(.64*Math.sin(1.5*t),-.038+.06*Math.sin(t*2))
      const now=await next()
      distance+=pos.distanceTo(camera.position);pos.copy(camera.position)
      frames.push(now-last)
      calls+=renderer.info.render.calls;tris+=renderer.info.render.triangles
      last=now;t=(now-begin)/1000
    }
    game.pause()
    const n=frames.length
    frames.sort((a,b)=>a-b)
    out[name]={resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],seconds:t,frames:n,averageFPS:n/t,medianMs:frames[n>>1],p95Ms:frames[Math.floor(n*.95)],calls:Math.round(calls/n),triangles:Math.round(tris/n),distance}
    if(distance<5)throw Error('Movement stopped')
  }
  return out
 },quality)
 const data=[]
 const repeats=Number(process.env.RUNS||1)
 for(let i=0;i<repeats;i++){
   for(const mode of (process.env.PRESETS||process.env.QUALITY||'low').split(',')){
     const run=await measure(mode)
     if(process.env.COMBAT==='1')run.combat=await combat(page)
     data.push(run)
     console.log(mode,run.street.averageFPS.toFixed(1),run.woods.averageFPS.toFixed(1),run.combat?.averageFPS.toFixed(1)??'')
   }
 }
 if(data.length===1)console.log(data[0])
 fs.writeFileSync(process.env.RESULT||'/tmp/afterlight-motion.json',JSON.stringify(data.length===1?data[0]:data,null,2))
}finally{await browser.close()}
