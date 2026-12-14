import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const mesa=process.env.MESA==='1'
const glArgs=mesa?['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl']:['--enable-unsafe-swiftshader']
const browser=await chromium.launch({headless:!mesa,args:['--no-sandbox',...glArgs,'--disable-dev-shm-usage'],executablePath:process.env.CHROME||'/usr/bin/chromium'})
let page=await browser.newPage({viewport:{width:1280,height:720}})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/Afterlight.html'
const errors=[],workers=[],blocked=process.env.NO_WORKER==='1'
const requests=[]
page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
page.on('worker',w=>workers.push(w.url()))
page.on('response',r=>{
 if(r.status()>=400||/\.mp4$/.test(r.url()))errors.push(r.status()+' '+r.url().slice(0,150))
})
await page.addInitScript(blocked=>{
 if(blocked)window.Worker=undefined
 const start=AudioBufferSourceNode.prototype.start
 window.soundsPlayed=0
 AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.length)window.soundsPlayed++
   return start.apply(this,args)
 }
},blocked)
page.setDefaultTimeout(100000)
try{
await page.goto(url)
const offline=await page.evaluate(()=>!!window.packedTextures)
if(offline)await page.context().setOffline(true)
if(process.env.STANDALONE==='1')assert.ok(offline,'Expected a self-contained build')
await page.click('#credits')
assert.ok(await page.locator('#watch').isVisible())
const videoPage=new URL(await page.locator('#watch').evaluate(a=>a.href))
assert.equal(videoPage.protocol,offline?'https:':new URL(url).protocol)
assert.ok(videoPage.pathname.endsWith('/watch.html'))
await page.click('#close')
await page.click('#settings')
await page.selectOption('#quality','low')
await page.check('#showfps')
await page.click('#close')
await page.click('#play')
await page.waitForSelector('#hud')
console.log(await page.evaluate(()=>{
 const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl2')
 return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),canvas.width,canvas.height,!!document.pointerLockElement]
}))
console.log(await page.evaluate(async()=>{
 const frame=()=>new Promise(requestAnimationFrame)
 for(let i=0;i<4;i++)await frame()
 const start=performance.now()
 for(let i=0;i<14;i++)await frame()
 return {fps:14000/(performance.now()-start)}
}))
if(process.env.SNAPSHOT)await page.screenshot({path:process.env.SNAPSHOT})
const initial=await page.evaluate(()=>window.soundsPlayed)
await page.mouse.down();await page.mouse.up()
await page.waitForFunction(()=>document.querySelector('#mag').textContent==='23')
await page.keyboard.press('p')
await page.waitForSelector('#menu')
console.log(await page.locator('#summary').textContent())
await page.click('#play')
await page.waitForSelector('#hud')
const played=await page.evaluate(()=>window.soundsPlayed)
if(offline){
 assert.deepEqual(requests,url.startsWith('file:')?[]:[url])
 console.log('Standalone game tested offline without external requests')
}
assert.ok(played>initial,'Firing should schedule audio')
const worker=workers.some(w=>w.includes('sound-worker'))
assert.equal(worker,!offline&&!blocked,'Unexpected audio generation path')
assert.deepEqual(errors,[])
console.log('Resumed with sound.',worker?'Worker':'Local fallback',played,'sounds scheduled')
}finally{await browser.close()}
