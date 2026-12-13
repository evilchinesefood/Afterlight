import './benchmark.css'
import {frameSampler} from './frame-sampler.js'

// Match the real-time route in tests/potato.mjs. The regular game loop
// schedules each frame before this observer, including on Adaptive.
async function measure(api,scene,frame,progress){
 const {camera,game,horde,look,tick,draw,keys,trigger,renderer}=api
 const fight=scene==='Horde',canvas=renderer.domElement
 api.reset('extract')
 if(scene==='Forest')camera.position.z=-87
 if(fight){
   api.unlock();api.change(2)
   const types=['walker','siren','walker','brute','stalker']
   for(let i=horde.list.length;i<24;i++)horde.spawnVariant(types[i%5],0,0,0,20)
   horde.list.forEach((z,i)=>{
     z.root.position.set((i%5-2)*1.46+(i>>2)%2*.41,0,7-Math.floor(i/5)*1.53-(i%3)*.4)
     z.alert=20;z.root.rotation.y=0
   })
 }
 look(0,-.044)
 for(let i=0;i<54;i++)tick(1/60)
 // Prime actual shader variants and uploads before timing movement.
 for(let i=0;i<10;i++){look(i*.02,-.044);draw(1/60,0);await frame()}
 look(0,-.044)
 const times=[],initialShots=api.state.fireId,pos=camera.position.clone()
 let t=0,calls=0,triangles=0,distance=0,low=Infinity,high=0,minSize,maxSize
 const initialActors=horde.list.length
 let peakVisible=0,visible=0
 game.sampler=frameSampler(renderer.getContext())
 const start=await frame()
 let prev=start
 game.start()
 while(t<6){
   keys.clear();keys.add(Math.cos(3.7*t)>0?'KeyD':'KeyA')
   look((fight?.25:.64)*Math.sin(t*1.5),-.046+.052*Math.sin(t*2))
   if(fight)trigger(t%1<.6)
   const now=await frame()
   times.push(now-prev);prev=now;t=(now-start)/1000
   calls+=renderer.info.render.calls;triangles+=renderer.info.render.triangles
   distance+=pos.distanceTo(camera.position);pos.copy(camera.position)
   let inView=0
   for(const z of horde.list)if(z.root.visible&&!z.offscreen)inView++
   peakVisible=Math.max(peakVisible,inView)
   visible+=inView
   const {width:w,height:h}=canvas
   if(w<low){low=w;minSize=w+'×'+h}
   if(w>high){high=w;maxSize=w+'×'+h}
   if(!api.state.life)throw Error('The survival run ended early.')
   const seconds=Math.max(0,Math.ceil(6-t))
   if(progress.textContent!==seconds+'s')progress.textContent=seconds+'s'
 }
 game.pause()
 const profile=game.sampler.finish()
 game.sampler=null
 if(distance<.1||(fight&&api.state.fireId-initialShots<2))throw Error('The scene did not complete.')
 const frameTimesMs=times.map(x=>+x.toFixed(3))
 times.sort((a,b)=>a-b)
 const n=times.length
 return {scene,profile,budgetPercent:100*times.filter(v=>v<=16.85).length/n,fps:n/t,p95:times[Math.floor(.95*n)],calls:calls/n,minSize,maxSize,
   frames:n,seconds:t,meanMs:t*1000/n,triangles:triangles/n,initialActors,peakVisible,meanVisible:visible/n,
   shots:api.state.fireId-initialShots,distance,frameTimesMs}
}

export async function benchmark(api){
 const status=document.createElement('aside')
 status.id='bench-status'
 document.body.append(status)
 const listeners=new AbortController(),{signal}=listeners
 let reason=''
 const stop=()=>{reason='Keep the game tab visible and the window size fixed during the test.'}
 document.addEventListener('visibilitychange',stop,{signal})
 window.addEventListener('resize',stop,{signal})
 window.addEventListener('keydown',e=>{if(e.code==='Escape')reason='You stopped the test.'},{signal})
 const gl=api.renderer.getContext()
 const frame=async()=>{
   const now=await new Promise(requestAnimationFrame)
   if(document.hidden)stop()
   if(reason)throw Error(reason)
   if(gl.isContextLost())throw Error('The browser lost its graphics context.')
   return now
 }
 const results=[]
 try{
   for(const scene of ['City','Forest','Horde']){
     status.innerHTML=`<small>Test ${results.length+1}/3</small> ${scene} <span>Warm-up</span>`
     results.push(await measure(api,scene,frame,status.querySelector('span')))
   }
 }catch(e){
   reason=e.message
 }finally{
   listeners.abort()
   api.game.pause()
   api.game.sampler?.finish()
   api.game.sampler=null
   status.remove()
 }
 const preset={low:'Performance',auto:'Adaptive',high:'High',cpu:'CPU assist'}[api.opts.quality]
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 const software=info&&/llvmpipe|swiftshader|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 const dialog=document.createElement('dialog')
 dialog.id='benchmark'
 dialog.setAttribute('aria-labelledby','bench-title')
 dialog.innerHTML=`
   <small>Afterlight &nbsp; / &nbsp; Device benchmark</small>
   <h3 id="bench-title">${reason?'Test interrupted':'Frame report'}</h3>
   ${reason?'':`<div>${preset} &nbsp; · &nbsp; ${innerWidth}×${innerHeight} window &nbsp; · &nbsp; ${software?'Software WebGL':'WebGL 2'}</div>
   <table>
     <thead><tr><th>Scene</th><th>Avg FPS</th><th>P95 ms</th><th>CPU ms</th><th>GPU ms</th><th>Calls</th><th>Render size</th></tr></thead>
     <tbody>${results.map(r=>`<tr><th scope="row">${r.scene}</th>
       <td>${r.fps.toFixed(1)}</td><td>${r.p95.toFixed(1)}</td><td>${r.profile.cpuMs?.toFixed(1)??'—'}</td><td>${r.profile.gpuMs?.toFixed(1)??'—'}</td><td>${Math.round(r.calls)}</td>
       <td>${r.minSize}${r.minSize!==r.maxSize?' – '+r.maxSize:''}</td></tr>`).join('')}</tbody>
   </table>`}
   <p></p><div class="bench-actions"><button>Run again</button><a>Back to game</a></div>`
 dialog.querySelector('p').textContent=reason||`Each route ran for six seconds. The fight started with ${results[2].initialActors} infected, with up to ${results[2].peakVisible} in view. Aim for 16.7 ms at 60 FPS. P95 covers 95% of frames. CPU and GPU work overlap. A dash means GPU timings were unavailable.`
 dialog.querySelector('button').onclick=()=>location.reload()
 const back=new URL(location.href)
 back.searchParams.delete('benchmark')
 dialog.querySelector('a').href=back.href
 if(!reason){
   // A local file only. No account data, save slots or network requests.
   const data={version:'1.9',preset,viewport:[innerWidth,innerHeight],software:info?!!software:null,
     audio:!api.opts.muted&&api.opts.volume>0,scenes:results}
   const file=new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'})
   const link=document.createElement('a')
   link.href=URL.createObjectURL(file)
   link.download='Afterlight-benchmark.json'
   link.textContent='Save results'
   link.id='save-results'
   dialog.querySelector('.bench-actions').insertBefore(link,dialog.querySelector('a'))
 }
 dialog.oncancel=e=>e.preventDefault()
 document.body.append(dialog)
 dialog.showModal()
}
