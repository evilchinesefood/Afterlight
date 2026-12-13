import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
const root=process.env.GAME_URL||'http://127.0.0.1:3000/'
const arsenal=process.env.FILM==='arsenal'
const feature=arsenal?'Afterlight-1.8-Arsenal':'Afterlight-1.9-Restless'
const path=arsenal?'arsenal.html':'watch.html'
const tabs=arsenal?['vale','rook','nyx','atlas','lumen','kite']:['faces','cal','attack','mara','medic','lineup']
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
   await page.goto(new URL(path,root).href)
   await page.waitForSelector('#start')
   await page.evaluate(()=>document.fonts.ready)
   assert.equal(await page.locator('video').getAttribute('src'),null)
   const size=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth])
   assert.equal(size[0],size[1],'page should fit '+width)
   assert.equal(await page.locator('tbody tr').count(),arsenal?3:4)
   if(!arsenal){
     for(const [group,pixels] of [['portraits',3456],['street',2560]]){
       const button=page.locator('[data-group="'+group+'"]')
       await button.click()
       assert.equal(await button.getAttribute('aria-pressed'),'true')
       await page.locator('.wide img').evaluate(async(img,w)=>{
         img.scrollIntoView()
         await img.decode()
         if(img.naturalWidth!==w||document.querySelector('#full').href!==img.src)throw Error('Wrong group view')
         if(document.documentElement.scrollWidth>innerWidth)throw Error('Horizontal overflow')
       },pixels)
     }
     for(const [profile,count,label] of [['assist',3,'Uncapped'],['webgl',4,'1.8']]){
       const button=page.locator('[data-profile="'+profile+'"]')
       await button.click()
       assert.equal(await button.getAttribute('aria-pressed'),'true')
       assert.equal(await page.locator('tbody tr').count(),count)
       assert.equal(await page.locator('thead tr').evaluate(row=>row.cells[1].textContent),label)
       assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
     }
   }
   if(frames)await page.screenshot({path:frames+'/watch-'+width+'.png',fullPage:true})
   for(const scene of tabs){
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
   assert.deepEqual(data.slice(0,2),arsenal?[1280,720]:[1920,1080])
   assert.ok(Math.abs(data[2]-(arsenal?32.8:26))<.04&&!data[3])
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
 const original=await readFile(new URL('../media/'+feature+'.mp4',import.meta.url))
 assert.ok(downloaded.equals(original),'Video download differs from the master file')
 console.log(download.suggestedFilename(),bytes,'bytes downloaded')
 const downloads=[
   ['arsenal-guide','reports/arsenal/Afterlight-1.8-Arsenal.pdf'],
   ['guide','reports/blackout/Afterlight-1.7-Blackout.pdf'],
   ['offline','releases/'+(arsenal?'1.8':'1.9')+'/'+feature+'.zip']
 ]
 if(arsenal)downloads.push(['blackout','media/Afterlight-1.7-Blackout.mp4'],['previous','releases/1.7/Afterlight.zip'])
 else await page.locator('.wide img').evaluate(async img=>{
   img.scrollIntoView()
   await img.decode()
   if(img.closest('a').href!==img.src||document.querySelector('#full').href!==img.src)throw Error('Missing full resolution link')
   if(img.naturalWidth!==2560)throw Error('Missing full size street shot')
 })
 for(const [id,file] of downloads){
   const original=await readFile(new URL('../'+file,import.meta.url))
   if(process.env.FIXTURE){
     // Chrome does not route navigational downloads through page.route().
     // Check the linked bytes on disk for the in-memory Vite fixture. The
     // deployed check below uses a browser download and compares its bytes.
     const url=new URL(await page.locator('#'+id).evaluate(el=>el.href))
     assert.ok((await readFile(process.env.FIXTURE+url.pathname)).equals(original))
     continue
   }
   const [item]=await Promise.all([page.waitForEvent('download'),page.click('#'+id)])
   assert.equal(item.suggestedFilename(),id==='previous'?'Afterlight-1.7-Blackout.zip':file.split('/').pop())
   assert.ok((await readFile(await item.path())).equals(original),'Download differs from '+file)
   console.log(item.suggestedFilename(),original.length,'bytes downloaded')
 }
 // An interrupted transfer should allow another try without leaving the page.
 await page.goto(new URL(path,root).href)
 await page.waitForSelector('#start')
 await page.route('**/'+feature+'.mp4',route=>route.abort('failed'),{times:1})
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
