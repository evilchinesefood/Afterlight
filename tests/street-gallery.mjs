import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
const env=process.env,base=env.GAME_URL||'http://127.0.0.1:3000/'
const layout=env.LAYOUT==='1'
const browser=await chromium.launch({headless:true,executablePath:env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const page=await browser.newPage({acceptDownloads:true})
 const errors=[]
 let calls=0
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(r.url().includes('.mp4'))calls++})
 if(env.OUT)await mkdir(env.OUT,{recursive:true})
 async function complete(){
   await page.waitForSelector('.show[aria-busy="false"]')
   assert.equal(await page.isVisible('#problem'),false)
 }
 for(const [width,height] of [[1440,960],[1024,768],[768,1024],[390,844],[320,660]]){
   await page.setViewportSize({width,height})
   await page.goto(base+'street.html')
   await complete()
   await page.evaluate(()=>Promise.all([document.fonts.ready,...Array.from(document.images,i=>i.decode())]))
   const sizes=await page.evaluate(()=>[innerWidth,document.body.scrollWidth,document.documentElement.scrollWidth])
   assert.ok(sizes[0]>=sizes[2],sizes.join(' / '))
   assert.equal(await page.textContent('#place'),'Patrol car')
   if(env.OUT)await page.screenshot({path:env.OUT+'/page-'+width+'.jpg',quality:90,fullPage:true})
   await page.locator('#groups button').nth(1).click()
   await page.click('[data-id="bike"]')
   await complete()
   assert.equal(await page.textContent('#place'),'Fallen bicycle')
   const input=page.locator('.show input')
   await input.press('End')
   assert.equal(await input.inputValue(),'100')
   await input.press('Home')
   assert.equal(await input.inputValue(),'0')
   await input.click({position:{x:width>500?155:78,y:48}})
   assert.ok(Number(await input.inputValue())>5&&Number(await input.inputValue())<95)
   await page.click('#next')
   await complete()
   assert.equal(await page.textContent('#place'),'Shopping cart')
   await page.click('#prev')
   await complete()
   await page.reload()
   await complete()
   assert.equal(await page.textContent('#place'),'Fallen bicycle')
   console.log(width+' px, selection, drag, keyboard, previous, next and deep link passed')
 }
 const seen=new Set()
 for(let n=0;n<30;n++){
   const current=await page.evaluate(async()=>{
     const a=document.querySelector('#before'),b=document.querySelector('#after')
     await Promise.all([a.decode(),b.decode()])
     const id=document.querySelector('#scenes [aria-pressed=true]').dataset.id
     if(a.src===b.src||![a,b].every(i=>i.naturalWidth===1920&&i.naturalHeight===1080&&i.src.includes(id+'-')))throw Error('Wrong pair '+id)
     if(a.src!==document.querySelector('#oldImage').href||b.src!==document.querySelector('#newImage').href)throw Error('Broken full-size link')
     return id
   })
   seen.add(current)
   await page.click('#next')
   await complete()
 }
 assert.equal(seen.size,30)
 assert.equal(calls,0)
 if(!layout){
   for(const [width,height] of [[390,844],[1366,768]]){
     await page.setViewportSize({width,height})
     // Reusing only the same fragment keeps the paused mobile video and
     // native controls alive. Start a fresh document at each size.
     await page.goto(base+'street.html'+(width===390?'?view=camp':'')+'#tour')
     await complete()
     assert.equal(await page.textContent('#place'),width===390?'South Camp':'Patrol car')
     await page.click('#start')
     await page.waitForFunction(()=>document.querySelector('video').currentTime>.28)
     const result=await page.locator('video').evaluate(v=>{
       v.pause()
       return [v.videoWidth,v.videoHeight,v.duration,v.muted]
     })
     assert.deepEqual(result,[1920,1080,26,false])
     for(const t of [20.7,1.1]){
       await page.locator('video').evaluate((v,t)=>v.currentTime=t,t)
       await page.waitForFunction(t=>{const v=document.querySelector('video');return !v.seeking&&Math.abs(v.currentTime-t)<.1},t)
     }
     console.log(width+' px, play with audio and seek passed')
   }
   assert.equal(calls,2)
   for(const [selector,path] of [['#download','media/Afterlight-1.10-Street-Level.mp4'],['#offline','releases/1.10/Afterlight-1.10-Street-Level.zip']]){
     // A direct navigation to a download bypasses page.route in Chromium.
     // In a built fixture, check the anchor, exact target and archive bytes.
     // The buffered film and both downloads on a host use real download events.
     if(selector==='#offline'&&env.FIXTURE){
       const [url,filename]=await page.locator(selector).evaluate(a=>[a.href,a.download])
       const file=path.split('/').pop()
       assert.equal(url,new URL('downloads/'+file,base).href)
       assert.equal(filename,file)
       const copy=await readFile(env.FIXTURE+new URL(url).pathname)
       assert.ok(copy.equals(await readFile(path)))
       console.log(file,copy.length,'linked bytes in fixture')
       continue
     }
     const [d]=await Promise.all([page.waitForEvent('download'),page.click(selector)])
     const file=await readFile(await d.path())
     assert.ok(file.equals(await readFile(path)))
     assert.equal(d.suggestedFilename(),path.split('/').pop())
     console.log(d.suggestedFilename(),file.length)
   }
 }
 assert.deepEqual(errors,[])
 console.log('30 comparisons passed')
}finally{await browser.close()}
