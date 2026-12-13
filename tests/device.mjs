import {chromium} from 'playwright'
import assert from 'node:assert/strict'

// Exercise the same public path users can run on a real GPU. Leave an
// existing save and personal settings in place to detect accidental writes.
const mesa=process.env.MESA==='1'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:!mesa,
 args:['--no-sandbox','--disable-dev-shm-usage',...mesa?['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl']:['--enable-unsafe-swiftshader']]})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.setDefaultTimeout(100000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await page.addInitScript(()=>{
   localStorage.afterlight=JSON.stringify({mode:'story',quality:'low',volume:80})
   localStorage['afterlight.16.extract']=JSON.stringify({version:1,mode:'extract',time:26,life:80})
 })
 const url=new URL(process.env.GAME_URL||'http://127.0.0.1:3000/')
 url.searchParams.set('benchmark','1')
 await page.goto(url.href)
 const previous=await page.evaluate(()=>JSON.stringify({...localStorage}))
 assert.match(await page.locator('#play').innerText(),/run benchmark/i)
 await page.click('#play')
 await page.waitForSelector('#benchmark[open]')
 console.log(await page.locator('#benchmark').innerText())
 if(process.env.SNAPSHOT)await page.screenshot({path:process.env.SNAPSHOT})
 assert.equal(await page.locator('#benchmark tbody tr').count(),3)
 assert.deepEqual(await page.locator('#benchmark tbody th').allTextContents(),['City','Forest','Horde'])
 assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),previous)
 assert.equal(await page.evaluate(()=>!!window.lab),false)
 await page.click('#benchmark a')
 await page.waitForSelector('#modes')
 assert.equal(await page.locator('[data-mode="story"]').getAttribute('aria-pressed'),'true')
 assert.deepEqual(errors,[])
 console.log('All three scenes completed. Settings, save and return link verified.')
}finally{await browser.close()}
