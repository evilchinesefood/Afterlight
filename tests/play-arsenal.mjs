// Run against the production URL, dev server or offline HTML. Only use
// normal inputs and the stored save, without test hooks.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const mesa=process.env.MESA==='1'
const browser=await chromium.launch({
 executablePath:process.env.CHROME||'/usr/bin/chromium',headless:!mesa,
 args:['--no-sandbox','--disable-dev-shm-usage',...mesa?
   ['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl']:['--enable-unsafe-swiftshader']]
})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[],requests=[]
 const offline=process.env.STANDALONE==='1'
 const url=process.env.GAME_URL||'http://127.0.0.1:3000/'
 page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 await page.goto(url)
 if(offline){
   assert.ok(await page.evaluate(()=>!!window.packedTextures),'Expected a self-contained game')
   await page.context().setOffline(true)
 }
 const press=k=>page.keyboard.press(k)
 const save=()=>page.evaluate(()=>JSON.parse(localStorage['afterlight.16.blackout']))
 const launch=async()=>{
   await page.click('#play')
   await page.waitForSelector('#hud')
   assert.ok(await page.evaluate(()=>!window.lab))
   await press('u')
   await page.waitForSelector('#armory canvas')
   await page.waitForFunction(()=>!document.pointerLockElement)
 }
 await launch()
 const clock=await page.innerText('#elapsed')
 const box=await page.locator('#armory canvas').boundingBox()
 await page.mouse.move(box.x+100,box.y+100)
 await page.mouse.down()
 await page.mouse.move(box.x+160,box.y+60,{steps:4});await page.mouse.up()
 await page.mouse.wheel(0,-90)
 await page.click('[data-action=reset]')
 await page.click('[data-slot=finish][data-id="2"]')
 await page.click('[data-action=apply]')
 assert.equal((await save()).arsenal[0].finish,2)
 await press('ArrowUp');await press('ArrowRight')
 await press('Enter')
 assert.equal((await save()).arsenal[0].control,1)
 assert.equal((await save()).supplies.bag.scrap,1)
 await page.click('[data-slot=control][data-id="0"]');await press('Enter')
 await page.click('[data-slot=control][data-id="1"]');await press('Enter')
 assert.equal((await save()).arsenal[0].control,1)
 assert.equal((await save()).supplies.bag.scrap,1)
 assert.equal(await page.innerText('#elapsed'),clock)
 assert.ok(await page.isHidden('#menu'))
 for(let i=1;i<=6;i++){
   await press(String(i))
   assert.equal(await page.getAttribute('[data-gun="'+(i-1)+'"]','aria-pressed'),'true')
 }
 await press('4')
 await press('e')
 await page.waitForSelector('#armory',{state:'hidden'})
 await page.waitForFunction(()=>/Kite 3/i.test(document.querySelector('#mission').innerText))
 assert.equal((await save()).pin,3)
 await press('u')
 await press('Escape')
 await page.waitForSelector('#armory',{state:'hidden'})
 assert.ok(await page.isHidden('#menu'))
 await press('p')
 await page.waitForSelector('#menu')
 const checkpoint=await save()
 if(offline)await page.context().setOffline(false)
 await page.reload()
 if(offline)await page.context().setOffline(true)
 await launch()
 assert.equal(await page.innerText('[data-fitted=finish]'),'GLACIER')
 assert.equal(await page.innerText('[data-fitted=control]'),'ANCHOR')
 assert.equal((await save()).seed,checkpoint.seed)
 await press('4')
 assert.match(await page.innerText('[data-action=use]'),/stop tracking/i)
 await page.click('[data-action=use]')
 assert.equal((await save()).pin,-1)
 await page.waitForSelector('#armory',{state:'hidden'})
 await press('u')
 await page.click('[data-action=close]')
 await page.waitForSelector('#armory',{state:'hidden'})
 await page.mouse.click(450,300)
 await page.waitForFunction(()=>document.getElementById('mag').textContent==='23')
 assert.deepEqual(errors,[])
 if(offline){
   assert.deepEqual(requests,url.startsWith('file:')?[]:[url,url])
   console.log('Both armory sessions worked offline. Only the initial HTML and its reload used the local server.')
 }
 console.log('Normal input passed. Rotation, keyboard, purchases, pause, tracking, reload from storage and returning to fire')
}finally{await browser.close()}
