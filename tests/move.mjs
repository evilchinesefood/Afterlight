// Real-time strafing and turning test. Reversals keep each run on the road.
import {enter} from './play.mjs'
import fs from 'node:fs'
const {page,browser}=await enter(1280,720,'low')
try{
 const data=await page.evaluate(async()=>{
  const {game,renderer,look,keys,camera,reset}=lab
  const gl=renderer.getContext(),next=()=>new Promise(requestAnimationFrame)
  const out={device:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],volume:lab.opts.volume}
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
    out[name]={seconds:t,frames:n,averageFPS:n/t,medianMs:frames[n>>1],p95Ms:frames[Math.floor(n*.95)],calls:Math.round(calls/n),triangles:Math.round(tris/n),distance}
    if(distance<5)throw Error('Movement stopped')
  }
  return out
 })
 console.log(data)
 fs.writeFileSync(process.env.RESULT||'/tmp/afterlight-motion.json',JSON.stringify(data,null,2))
}finally{await browser.close()}
