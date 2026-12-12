import {chromium} from 'playwright'
export async function enter(width=960,height=540,quality='high'){
 const mesa=process.env.MESA==='1'
 const args=mesa?['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl']:['--enable-unsafe-swiftshader']
 const browser=await chromium.launch({headless:!mesa,args:['--no-sandbox','--disable-dev-shm-usage',...args],executablePath:process.env.CHROME||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>console.error(e));page.on('console',m=>console.log(m.text().slice(0,450)))
  page.setDefaultTimeout(80000)
  await page.addInitScript(q=>{localStorage.afterlight=JSON.stringify({quality:q,volume:80})},quality)
  await page.goto((process.env.GAME_URL||'http://127.0.0.1:3000/')+'?test')
  await page.click('#play')
  await page.waitForFunction(()=>!!window.lab)
  await page.evaluate(()=>{
    const {game,renderer}=lab
    game.pause()
    const gl=renderer.getContext()
    console.log(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL))
  })
  return {browser,page}
 }catch(e){await browser.close();throw e}
}
