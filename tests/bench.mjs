import {chromium} from 'playwright'
const mesa=process.env.MESA==='1'
const glArgs=mesa?['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl']:['--enable-unsafe-swiftshader']
const browser=await chromium.launch({headless:!mesa,args:['--no-sandbox',...glArgs,'--disable-dev-shm-usage'],executablePath:process.env.CHROME||'/usr/bin/chromium'})
let page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',e=>console.error(e));page.on('console',m=>console.log(m.text().slice(0,300)))
page.setDefaultTimeout(100000)
try{
await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/Afterlight.html')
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
await page.mouse.down();await page.mouse.up()
await page.waitForFunction(()=>document.querySelector('#mag').textContent==='11')
await page.keyboard.press('p')
await page.waitForSelector('#menu')
console.log(await page.locator('#summary').textContent())
await page.click('#play')
await page.waitForSelector('#hud')
console.log('resumed')
}finally{await browser.close()}
