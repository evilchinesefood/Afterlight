// Exercise the shipped title, controls and save slot with normal browser input.
// No test query, injected game state, game API or dev tools required.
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
 const errors=[]
 page.setDefaultTimeout(75000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4174/')
 const launch=async()=>{
   assert.equal(await page.locator('[data-mode=blackout]').getAttribute('aria-pressed'),'true')
   await page.click('#play')
   await page.waitForSelector('#hud')
   assert.equal(await page.evaluate(()=>typeof window.lab),'undefined')
 }
 const press=key=>page.keyboard.press(key)
 const radio=async()=>{
   await press('j')
   await page.waitForSelector('#field .receive-right h4')
   assert.equal(await page.locator('#field .channels span').count(),6)
 }
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage['afterlight.16.blackout']))
 await launch()
 await press('c')
 await page.waitForFunction(()=>/crouched/i.test(document.querySelector('#soundLine').textContent))
 await radio()
 assert.equal(await page.locator('#field h4').innerText().then(s=>s.toLowerCase()),'main street')
 for(let i=0;i<6;i++)await press('d')
 await press('s')
 await press('Enter')
 await page.waitForSelector('#field',{state:'hidden'})
 await press('k')
 await page.waitForFunction(()=>localStorage['afterlight.16.blackout'])
 await press('p')
 await page.waitForSelector('#result')
 const a=await saved()
 assert.equal(a.mode,'blackout')
 assert.equal(a.crouched,true)
 assert.equal(a.blackout.tracking,'grid1')
 await page.reload()
 await page.waitForSelector('#resume')
 assert.match(await page.locator('#play').innerText(),/continue/i)
 await launch()
 await radio()
 await press('s')
 assert.match(await page.locator('#field .field-accept').innerText(),/clear pin/i)
 await press('j')
 await press('p')
 await page.waitForSelector('#result')
 const b=await saved()
 assert.equal(a.seed,b.seed)
 assert.ok(b.time>=a.time)
 assert.equal(b.crouched,true)
 assert.equal(b.blackout.tracking,a.blackout.tracking)
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('afterlight.16.'))),['afterlight.16.blackout'])
 await page.click('#play')
 await page.waitForSelector('#hud')
 await press('c')
 await page.keyboard.down('w')
 try{
   await page.waitForFunction(()=>{
     const action=document.getElementById('use')
     return !action.hidden&&/start generator/i.test(action.textContent)
   },null,{timeout:15500})
 }finally{await page.keyboard.up('w')}
 await press('e')
 await page.waitForFunction(()=>/1 of 4 live/i.test(document.getElementById('gridLine').textContent),null,{timeout:18000})
 await press('p')
 await page.waitForSelector('#result')
 const live=await saved()
 assert.ok(live.blackout.grid[0].on&&live.blackout.grid[0].rewarded)
 assert.equal(live.blackout.fuel,0)
 assert.ok(live.blackout.xp>0)
 assert.deepEqual(errors,[])
 console.log('Fresh launch, six radio tabs, crouch, pin, save, pause, Continue, walking and Main Street power passed')
}finally{await browser.close()}
