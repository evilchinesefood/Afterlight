// Repeatable real-time test with audio. Keep the drawing buffer constant.
// Run the same script against the before/after Vite server via GAME_URL.
import {chromium} from 'playwright'
import fs from 'node:fs'
const env=process.env, dir=env.OUT||'/tmp/afterlight-profile', n=Number(env.RUNS||1)
const seconds=Number(env.SECONDS_PER_SCENE||6),capture=env.SHOTS==='1'
const mesa=env.MESA==='1',uncapped=env.UNCAPPED==='1'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({headless:!mesa,executablePath:env.CHROME||'/usr/bin/chromium',
 args:['--no-sandbox','--disable-dev-shm-usage','--enable-precise-memory-info',
  ...uncapped?['--disable-frame-rate-limit','--disable-gpu-vsync']:[],...mesa?['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl']:['--enable-unsafe-swiftshader']]})
const errors=[]
async function load(url,output){
fs.mkdirSync(output,{recursive:true})
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,500))}})
page.setDefaultTimeout(100000)
await page.addInitScript(preferred=>{
  let s=432124
  window.reseed=()=>s=313543
  Math.random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
  localStorage.afterlight=JSON.stringify({quality:preferred,volume:80})
  document.addEventListener('click',()=>window.loadStart=performance.now(),{capture:true,once:true})
},env.QUALITY||'low')
await page.goto(url+'?test')
await page.click('#play')
await page.waitForFunction(()=>!!window.lab)
const data=await page.evaluate(({actors,preferred})=>{
 const {game,renderer}=lab
 if(preferred==='cpu'&&!lab.ctx.scene.userData.assist)throw Error('Inactive CPU assist')
 game.pause()
 const gl=renderer.getContext()
 window.syncFrame=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
 syncFrame()
 const startMs=performance.now()-loadStart
 // Verify a playable viewport, including the HTML above the WebGL canvas.
 // A broken overlay can occlude the scene and distort compositor timings.
 const score=document.querySelector('.score').getBoundingClientRect()
 const ammo=document.querySelector('.ammo').getBoundingClientRect()
 if(!score.width||!ammo.width||score.width>innerWidth*.45||ammo.height>innerHeight*.36)
   throw Error('Unexpected HUD dimensions')
 const report={startMs,renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
   viewport:[innerWidth,innerHeight],resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],preset:{low:'Performance',high:'High',auto:'Adaptive',cpu:'CPU assist'}[preferred],volume:80,
   bytes:performance.getEntriesByType('resource').reduce((s,t)=>s+t.encodedBodySize,0),runs:[]}
 window.setup=(scene,quality=preferred)=>{
  const {reset,look,tick,draw,camera,horde,unlock,change,opts}=lab
  reseed();opts.quality=quality;reset()
  if(scene==='forest')camera.position.z=-87
  if(scene==='horde'||scene==='hold'){
    unlock();change(2)
    for(let i=horde.list.length;i<actors;i++)horde.spawnVariant(['walker','siren','walker','brute','stalker'][i%5],0,0,0,20)
    horde.list.forEach((z,i)=>{
      if(actors>17)z.root.position.set((i%5-2)*1.46+(i>>2)%2*.41,0,7-Math.floor(i/5)*1.53-(i%3)*.4)
      else z.root.position.set((i%4-1.5)*1.52+(i>>2)%2*.41,0,7-(i>>2)*2.07-(i%3)*.53)
      z.alert=20;z.root.rotation.y=0
    })
  }
  if(scene==='rain'){lab.setTime(79);lab.pressed.add('KeyT')}
  look(0,-.044)
  for(let i=0;i<54;i++)tick(1/60)
  draw(.016,0)
 }
 return report
},{actors:Number(env.ACTORS||17),preferred:env.QUALITY||'low'})
if(uncapped)data.uncapped=true
console.log('Start',data)
if(env.COSTS){const {costs}=await import('./costs.mjs');fs.writeFileSync(output+"/costs.json",JSON.stringify(await costs(page),null,2))}
return {page,data,output}
}
async function focus(page){
  await page.bringToFront()
  if(await page.locator('#play').isVisible()){
    await page.click('#play')
    await page.waitForSelector('#hud')
  }
  await page.evaluate(()=>lab.game.pause())
}
try{
const pair=Boolean(env.BEFORE)
const builds=[]
if(pair)builds.push(await load(env.BEFORE,dir+'/before'))
builds.push(await load(env.GAME_URL||'http://127.0.0.1:3000/',pair?dir+'/after':dir))
const scenes=(env.SCENES||'city,forest,horde').split(',')
// Alternate the order in every scene and again on the next repetition.
for(let i=0;i<n;i++)for(const scene of scenes)
for(const {page,data,output} of ((i+scenes.indexOf(scene))%2?[...builds].reverse():builds)){
 await focus(page)
 if(pair)await page.requestGC()
 const result=await page.evaluate(async({scene,seconds,actors})=>{
   const {game,renderer,keys,look,camera,horde,trigger,pressed}=lab
   const frame=()=>new Promise(requestAnimationFrame)
   const entry=performance.now();setup(scene);syncFrame()
   const loadMs=performance.now()-entry
   const count=horde.list.length,initialShots=lab.state.fireId
   const gl=renderer.getContext()
   // Warm shaders and draw at moving viewpoints without advancing enemies.
   for(let i=0;i<10;i++){look(i*.02,-.044);lab.draw(1/60,0);await frame()}
   look(0,-.044)
   const start=await frame()
   game.start()
   const times=[],renders=renderer.info.render
   let prev=start,t=0,calls=0,tris=0,dist=0,shooting=false,active=0,heap=0,visible=0,peakVisible=0
   const pos=camera.position.clone(),sizes={}
   while(t<seconds){
     keys.clear()
     if(scene!=='hold')keys.add(Math.cos(3.7*t)>0?'KeyD':'KeyA')
     const fight=scene==='horde'||scene==='hold'
     look((fight?.25:.64)*Math.sin(t*1.5),-.046+.052*Math.sin(t*2))
     if(fight){
       const fire=t%1<.6
       if(shooting!==fire)trigger(shooting=fire)
     }
     const now=await frame();times.push(now-prev);prev=now;t=(prev-start)/1000
     const size=gl.drawingBufferWidth+'x'+gl.drawingBufferHeight
     sizes[size]=(sizes[size]||0)+1
     const drawn=horde.list.reduce((n,z)=>n+(!z.offscreen&&z.root.visible?1:0),0)
     visible+=drawn;peakVisible=Math.max(peakVisible,drawn)
     if(!lab.state.life||lab.state.life<0)throw Error('Died before end of run')
     dist+=pos.distanceTo(camera.position);pos.copy(camera.position)
     calls+=renders.calls;tris+=renders.triangles;active+=horde.list.length
     if(times.length%8===1)heap=Math.max(heap,performance.memory.usedJSHeapSize)
   }
   const shots=lab.state.fireId-initialShots
   trigger(false);game.pause()
   times.sort((a,b)=>a-b)
   const f=times.length
   if(scene!=='hold'&&dist<seconds*1.2||(scene==='horde'||scene==='hold')&&(count!==actors||shots<2))throw Error('Inactive simulation '+[dist,count,shots])
   const err=gl.getError()
   if(err)throw Error('WebGL '+err)
   return {scene,seconds:t,frames:f,sizes,fps:f/t,ms:t*1000/f,p95:times[Math.floor(.95*f)],slowFrames:times.filter(d=>d>17).length,calls:calls/f,triangles:tris/f,peakHeapMiB:heap/1048576,...renderer.info.memory,loadMs,count,peakVisible,meanVisible:visible/times.length,meanActors:active/f,shots,dist}
 },{scene,seconds,actors:Number(env.ACTORS||17)})
 for(const k in result)if(typeof result[k]==='number')result[k]=+result[k].toFixed(3)
 console.log(output,JSON.stringify(result));data.runs.push(result)
 fs.writeFileSync(output+'/metrics.json',JSON.stringify(data,null,2)+'\n')
}
if(env.CULL){
 const {compareOcclusion}=await import('./occlusion.mjs')
 const {page,output}=builds.at(-1)
 await focus(page)
 const rows=await page.evaluate(compareOcclusion,Number(env.CULL))
 fs.writeFileSync(output+'/visibility.json',JSON.stringify(rows,null,2)+'\n')
 const bad=rows.filter(r=>r.changed)
 if(bad.length)throw Error('World visibility changed in '+bad.length+' views. First mismatch '+JSON.stringify(bad[0]))
 console.log('Identical world color in',rows.length,'views')
}
if(capture)for(const {page,output} of builds){
 await focus(page)
 for(const quality of env.QUALITY==='cpu'?['cpu','low','high']:['low','high'])for(const scene of ['city','forest','horde','rain']){
  await page.evaluate(({scene,quality})=>{
   setup(scene,quality)
   if(scene==='horde'){
     lab.horde.list.forEach((a,i)=>{a.root.position.z+=3.2})
     for(let i=0;i<16;i++)lab.tick(1/60)
     lab.look(-.036,-.083)
   }
   lab.draw(.016,0);syncFrame()
   if(lab.renderer.getContext().getError())throw Error('WebGL error')
  },{scene,quality})
  if(quality==='high'&&scene==='city'){
    // On a live switch the High-only normal maps are requested lazily.
    await page.waitForLoadState('networkidle')
    await page.evaluate(()=>{lab.draw(.016,0);syncFrame()})
  }
  await page.screenshot({path:output+'/'+scene+'-'+quality+'.png'})
}
}
if(errors.length)throw Error(errors.join('\n').slice(0,480))
}finally{await browser.close()}
