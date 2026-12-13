import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
const root=process.env.GAME_URL||'http://127.0.0.1:3000/'
const errors=[]
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 let clips=0
 page.on('request',r=>{if(/^https?:.*\.mp4$/.test(r.url()))clips++})
 const frames=process.env.CHECK_IMAGES
 for(const [width,height] of [[1420,950],[921,690],[768,920],[390,844],[320,640]]){
   const initial=clips
   await page.setViewportSize({width,height})
   await page.goto(new URL('watch.html',root).href)
   await page.waitForSelector('#start')
   await page.evaluate(()=>document.fonts.ready)
   assert.equal(await page.locator('video').getAttribute('src'),null)
   const size=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth])
   assert.equal(size[0],size[1],'page should fit '+width)
   assert.equal(await page.locator('tbody tr').count(),3)
   if(frames)await page.screenshot({path:frames+'/watch-'+width+'.png',fullPage:true})
   for(const scene of ['vale','rook','nyx','atlas','lumen','kite']){
     await page.click('[data-scene="'+scene+'"]')
     await page.locator('.show').scrollIntoViewIfNeeded()
     const urls=await page.evaluate(async()=>{
       const images=[...document.querySelectorAll('.show img')]
       await Promise.all(images.map(img=>img.decode()))
       return images.map(img=>img.currentSrc)
     })
     assert.notEqual(...urls)
     assert.ok(urls.every(url=>url.includes(scene+'-')))
   }
   await page.focus('input[type=range]')
   await page.keyboard.press('End')
   assert.equal(await page.locator('.show').evaluate(el=>el.style.getPropertyValue('--split')),'100%')
   assert.equal(clips,initial,'The gallery should not fetch the movie until Play')
   await page.click('#start')
   await page.waitForFunction(()=>document.querySelector('video').currentTime>.35)
   const data=await page.evaluate(()=>{
     const v=document.querySelector('video')
     v.pause()
     v.currentTime=19.6
     return [v.videoWidth,v.videoHeight,v.duration,v.muted]
   })
   assert.deepEqual(data.slice(0,2),[1280,720])
   assert.ok(Math.abs(data[2]-32.8)<.04&&!data[3])
   await page.waitForFunction(()=>!document.querySelector('video').seeking)
   const position=()=>page.evaluate(()=>document.querySelector('video').currentTime)
   assert.ok(Math.abs(await position()-19.6)<.04)
   await page.evaluate(()=>{document.querySelector('video').currentTime=2.3})
   await page.waitForFunction(()=>!document.querySelector('video').seeking)
   assert.ok(Math.abs(await position()-2.3)<.04)
   await page.evaluate(()=>document.querySelector('video').play())
   await page.waitForFunction(()=>document.querySelector('video').currentTime>2.5)
   await page.evaluate(()=>document.querySelector('video').pause())
   assert.equal(clips,initial+1)
   console.log(width+' px playback, forward and backward seeks and comparison controls passed')
 }
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#download')])
 const downloaded=await readFile(await download.path())
 const bytes=downloaded.length
 const original=await readFile(new URL('../media/Afterlight-1.8-Arsenal.mp4',import.meta.url))
 assert.ok(downloaded.equals(original),'Video download differs from the master file')
 console.log(download.suggestedFilename(),bytes,'bytes downloaded')
 for(const [id,file,ext] of [['arsenal-guide','reports/arsenal/Afterlight-1.8-Arsenal.pdf','pdf'],['blackout','media/Afterlight-1.7-Blackout.mp4','mp4'],['guide','reports/blackout/Afterlight-1.7-Blackout.pdf','pdf'],['previous','releases/1.7/Afterlight.zip','zip'],['offline','releases/1.8/Afterlight-1.8-Arsenal.zip','zip']]){
   const [item]=await Promise.all([page.waitForEvent('download'),page.click('#'+id)])
   const original=await readFile(new URL('../'+file,import.meta.url))
   assert.equal(item.suggestedFilename(),(['offline','arsenal-guide'].includes(id)?'Afterlight-1.8-Arsenal.':'Afterlight-1.7-Blackout.')+ext)
   assert.ok((await readFile(await item.path())).equals(original),'Download differs from '+file)
   console.log(item.suggestedFilename(),original.length,'bytes downloaded')
 }
 // An interrupted transfer should allow another try without leaving the page.
 await page.goto(new URL('watch.html',root).href)
 await page.waitForSelector('#start')
 await page.route('**/Afterlight-1.8-Arsenal.mp4',route=>route.abort('failed'),{times:1})
 await page.click('#start')
 await page.waitForSelector('#video-status:not([hidden])')
 await page.waitForFunction(()=>document.querySelector('#video-status').textContent.includes('retry'))
 assert.equal(await page.isDisabled('#start'),false)
 await page.click('#start')
 await page.waitForFunction(()=>document.querySelector('video').currentTime>.15)
 assert.equal(await page.isHidden('#video-status'),true)
 console.log('Failed video request recovered on retry')
 await page.click('header .action')
 await page.waitForSelector('#play')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
