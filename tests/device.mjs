import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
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
 await page.addInitScript(quality=>{
   localStorage.afterlight=JSON.stringify({mode:'story',quality,volume:80})
   localStorage['afterlight.16.extract']=JSON.stringify({version:1,mode:'extract',time:26,life:80})
 },process.env.QUALITY||'low')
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
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save-results')])
 const data=JSON.parse(await readFile(await download.path(),'utf8'))
 if(process.env.RESULT)await writeFile(process.env.RESULT,JSON.stringify(data,null,2)+'\n')
 assert.equal(data.scenes.length,3)
 for(const run of data.scenes){
   assert.equal(run.frames,run.frameTimesMs.length)
   assert.equal(run.frames,run.profile.simulation.length)
   assert.equal(run.frames,run.profile.submission.length)
   assert.equal(run.profile.gpuSamples,run.profile.gpu.length)
   assert.ok(run.profile.cpuMs>=0)
   if(run.profile.gpuSamples)assert.ok(run.profile.gpuMs>0)
   else assert.equal(run.profile.gpuMs,null)
   assert.ok(run.fps>0&&run.calls>0&&run.triangles>0)
   assert.ok(Math.abs(run.frameTimesMs.reduce((a,b)=>a+b,0)-run.seconds*1000)<1)
 }
 assert.equal(data.version,'1.9')
 assert.equal(data.scenes[2].initialActors,24)
 assert.equal(data.scenes[2].peakVisible,24)
 assert.ok(data.scenes[2].meanVisible>15)
 if(process.env.QUALITY==='cpu')assert.equal(data.preset,'CPU assist')
 assert.ok(data.scenes[2].shots>1)
 await page.click('#benchmark a:not([download])')
 await page.waitForSelector('#modes')
 assert.equal(await page.locator('[data-mode="story"]').getAttribute('aria-pressed'),'true')
 await page.click('#settings')
 await page.waitForSelector('#device-test')
 assert.equal(await page.locator('#device-test').getAttribute('href'),'?benchmark=1')
 assert.deepEqual(errors,[])
 console.log('All three scenes completed. Settings, save and return link verified.')
}finally{await browser.close()}
