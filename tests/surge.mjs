// Blackout-only stress scene. The matched release comparison uses Extraction.
// Stage an active defense, then exercise live movement, fire, rain, light
// and full AI on the default Adaptive setting, using actual rAF intervals.
import {enter} from './play.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const {browser,page}=await enter(1280,720,process.env.QUALITY||'auto')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
try{
 const runs=await page.evaluate(async n=>{
   const {frameSampler}=await import('/src/frame-sampler.js')
   const {game,renderer,field,look,camera,horde,keys,trigger,draw,tick,climate}=lab
   const gl=renderer.getContext(),frame=()=>new Promise(requestAnimationFrame)
   const report={renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
    viewport:[innerWidth,innerHeight],quality:lab.opts.quality,volume:lab.opts.volume,runs:[]}
   for(let run=0;run<n;run++){
     let seed=1701
     Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
     lab.reset('blackout')
     lab.setTime(37)
     camera.position.set(-.7,1.62,-82.8)
     look(.08,-.05)
     const s=lab.snapshot()
     s.torch=true
     for(const g of s.blackout.grid)Object.assign(g,{on:true,primed:true,rewarded:true,start:-1})
     Object.assign(s.blackout,{final:3,sync:0,nextCall:120})
     lab.restore(s)
     lab.unlock()
     lab.change(2)
     const types=['walker','siren','stalker','walker','brute']
     for(let i=horde.list.length;i<17;i++)horde.spawnVariant(types[i%5],0,0,0,20)
     horde.list.forEach((z,i)=>{
       z.root.position.set((i%4-1.5)*1.47-1+(i>>2)%2*.44,0,-92-(i>>2)*2.54-(i%3)*.25)
       z.alert=20;z.root.rotation.y=0
     })
     for(let i=0;i<54;i++)tick(1/60)
     for(let i=0;i<10;i++){look(.012*i,-.056);draw(1/60,0);await frame()}
     const startShots=lab.state.fireId,startSync=field.state.sync,startActors=horde.list.length
     const old=camera.position.clone(),times=[],sizes=new Set()
     game.sampler=frameSampler(gl)
     const start=await frame()
     let prev=start,t=0,calls=0,tris=0,dist=0
     game.start()
     while(t<6&&lab.state.life>0){
       keys.clear();keys.add(Math.cos(3.7*t)>0?'KeyD':'KeyA')
       look(.03+.22*Math.sin(1.5*t),-.046+.046*Math.sin(2*t))
       trigger(t%1<.6)
       const now=await frame()
       times.push(now-prev);prev=now;t=(now-start)/1000
       calls+=renderer.info.render.calls;tris+=renderer.info.render.triangles
       dist+=old.distanceTo(camera.position);old.copy(camera.position)
       sizes.add(gl.drawingBufferWidth+'×'+gl.drawingBufferHeight)
     }
     trigger(false);game.pause()
     const sampler=game.sampler;game.sampler=null
     await frame();await frame()
     const profile=sampler.finish()
     const frames=times.length,shots=lab.state.fireId-startShots,sync=field.state.sync-startSync
     if(startActors!==17||shots<2||dist<8||sync<3||!lab.state.life||climate.rain<.6||
       !lab.state.torch||field.online!==4||gl.getError())
        throw Error('Inactive surge '+JSON.stringify({startActors,shots,dist,sync,life:lab.state.life,rain:climate.rain,online:field.online}))
     report.runs.push({frames,seconds:t,fps:frames/t,p95:times.slice().sort((a,b)=>a-b)[Math.floor(frames*.95)],
       ms:t*1000/frames,shots,startActors,dist,sync,sizes:[...sizes],rain:climate.rain,torch:lab.state.torch,
       active:field.online,calls:calls/frames,triangles:tris/frames,frameTimesMs:times.map(a=>+a.toFixed(3)),profile})
   }
   return report
 },Number(process.env.RUNS||3))
 assert.deepEqual(errors,[])
 if(process.env.RESULT)await writeFile(process.env.RESULT,JSON.stringify(runs,null,2)+'\n')
 if(process.env.SNAPSHOT)await page.screenshot({path:process.env.SNAPSHOT})
 console.log(runs.renderer,runs.quality)
 for(const a of runs.runs)console.log('Pine Watch',a.fps.toFixed(1)+' FPS',a.ms.toFixed(1)+' ms',a.sizes,a.shots,'shots',a.profile.cpuMs,'CPU ms',a.profile.gpuMs,'GL ms')
}finally{await browser.close()}
