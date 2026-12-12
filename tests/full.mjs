import {enter} from './play.mjs'
import assert from 'node:assert/strict'
import {run as survival} from './v14.mjs'
import {run as city} from './v15.mjs'
const {page,browser}=await enter(1280,720,'low')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
try{
 await page.evaluate(()=>{
   const frames=n=>{for(let i=0;i<n;i++)lab.tick(1/60)}
   window.qa={frames,press(k){lab.pressed.add(k);frames(1)},view(x,z,a=0,b=0){lab.camera.position.set(x,1.62,z);lab.look(a,b);frames(1)},check(v,s){if(!v)throw Error(s);console.log('pass',s)}}
 })
 const shot=async(name,fn)=>{await page.evaluate(fn);await page.evaluate(()=>lab.draw(1/60))}
 await survival({page,shot})
 await city({page,shot})
 await page.evaluate(()=>{
   lab.reset('endless')
   const {view,press,check,frames}=qa
   let previous
   for(let day=1;day<=8;day++){
     lab.setTime(480*(day-1)+50)
     frames(1)
     const d=lab.drop.target
     check(d&&(!previous||previous.x!==d.x||previous.z!==d.z),'drop day '+day)
     previous={...d}
     view(d.x,d.z+1.6);press('KeyE')
     check(!lab.drop.target,'collected')
     view(-13.5,-90,-Math.PI/2)
     if(!lab.ctx.barricades.length)press('KeyB')
     view(-14.45,-90.5,Math.PI/2,-.12)
     press('KeyG');frames(1)
     check(lab.climate.day===day+1&&lab.climate.hour<7,'rest day '+day)
   }
   lab.reset('story');qa.view(-1.4,47.88,Math.PI/2);lab.game.start()
 })
 await page.keyboard.press('e')
 await page.waitForSelector('#fieldJournal')
 await page.keyboard.press('e')
 await page.waitForSelector('#fieldJournal',{state:'hidden'})
 await page.keyboard.press('i')
 assert.ok(await page.evaluate(()=>lab.supplies.open))
 await page.keyboard.press('i')
 await page.keyboard.press('k')
 await page.waitForFunction(()=>!!localStorage['afterlight.16.story'])
 await page.evaluate(()=>{
   lab.game.pause()
   // Re-open an already completed defense to exercise actual key dispatch and end screen.
   const data=lab.snapshot()
   data.siege=0;data.story={read:[true,true],cal:1,mara:1,ending:''};data.fuses=2
   data.p=[14,1.62,-103.5]
   lab.restore(data);lab.game.start()
 })
 await page.waitForSelector('#fieldJournal')
 await page.keyboard.press('3')
 await page.waitForSelector('#result')
 assert.equal(await page.locator('#summary').innerText().then(s=>s.toLowerCase()),'all aboard')
 assert.ok(await page.locator('#epilogue').isVisible())
 await page.screenshot({path:'/tmp/ending.jpg'})
 await page.click('#play')
 await page.waitForSelector('#hud')
 assert.equal(await page.evaluate(()=>lab.state.fuses),0)
 await page.keyboard.press('p')
 await page.waitForSelector('#result')
 await page.click('#exit')
 await page.waitForSelector('#title')
 assert.deepEqual(errors,[])
 console.log('Play through, rest, controls and restart passed')
}finally{await browser.close()}
