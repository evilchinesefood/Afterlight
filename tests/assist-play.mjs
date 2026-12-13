// Exercise the actual graphics controls with and without SIMD support.
// Works with either a production page or the single-file offline build.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const env=process.env,mesa=env.MESA==='1',standalone=env.STANDALONE==='1'
const flags=mesa?['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl']:['--enable-unsafe-swiftshader']
const browser=await chromium.launch({headless:!mesa,args:['--no-sandbox','--disable-dev-shm-usage',...flags],
 executablePath:env.CHROME||'/usr/bin/chromium'})
try{
 for(const failed of [false,true]){
   const page=await browser.newPage({viewport:{width:1280,height:720}})
   const errors=[],urls=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
   page.on('request',r=>{if(/^https?:/.test(r.url()))urls.push(r.url())})
   page.setDefaultTimeout(95000)
   if(failed)await page.addInitScript(()=>{
     // Simulate a device unable to compile this particular WebAssembly module.
     WebAssembly.instantiate=async()=>{throw new WebAssembly.CompileError('SIMD unavailable')}
   })
   const url=env.GAME_URL||'http://127.0.0.1:3000/'
   await page.goto(url)
   if(standalone){
     assert.ok(await page.evaluate(()=>!!window.packedTextures))
     await page.context().setOffline(true)
   }
   const choose=async value=>{
     await page.click('#settings')
     await page.selectOption('#quality',value)
     assert.equal(await page.isVisible('#cpuHint'),value==='cpu')
     await page.click('#close')
   }
   async function run(){
     await page.click('#play')
     await page.waitForSelector('#hud')
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   }
   async function pause(){
     await page.keyboard.press('p')
     await page.waitForSelector('#menu')
   }
   const width=()=>page.locator('#world').evaluate(el=>el.width)
   await choose('cpu')
   await run()
   if(failed){
     assert.equal(await width(),704)
     await pause()
     await page.click('#settings')
     assert.equal(await page.inputValue('#quality'),'low')
     assert.ok(await page.locator('option[value="cpu"]').isDisabled())
     assert.match(await page.textContent('#cpuHint'),/unavailable/)
   }else{
     const assistWidth=await width()
     assert.ok(assistWidth>320&&assistWidth<640)
     await page.keyboard.down('d')
     await page.mouse.down()
     await page.waitForFunction(()=>document.getElementById('mag').textContent==='11')
     await page.mouse.up()
     await page.keyboard.up('d')
     await page.setViewportSize({width:900,height:700})
     await page.waitForFunction(w=>document.getElementById('world').width!==w,assistWidth)
     await page.setViewportSize({width:1280,height:720})
     await page.waitForFunction(w=>document.getElementById('world').width===w,assistWidth)
     for(const option of ['high','low','cpu']){
       await pause()
       await choose(option)
       await run()
       assert.equal(await width(),{high:1280,low:704,cpu:assistWidth}[option])
       assert.equal(await page.evaluate(()=>document.getElementById('world').getContext('webgl2').getError()),0)
     }
   }
   if(standalone)assert.deepEqual(urls,[url])
   else assert.equal(urls.filter(u=>u.endsWith('/assist.wasm')).length,1)
   assert.deepEqual(errors,[])
   console.log(failed?'Unsupported SIMD fell back to Performance':'CPU assist, resize, combat and preset changes passed')
   await page.close()
 }
}finally{await browser.close()}
