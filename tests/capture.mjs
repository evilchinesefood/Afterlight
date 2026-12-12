import {mkdirSync} from 'node:fs'
mkdirSync('shots',{recursive:true})
import {chromium} from 'playwright'
const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],executablePath:process.env.CHROME||'/usr/bin/chromium'})
let page=await browser.newPage({viewport:{width:1600,height:900}})
page.on('pageerror',e=>console.error(e));page.on('console',m=>console.log(m.text().slice(0,700)))
try{
await page.goto((process.env.GAME_URL||'http://localhost:3000/')+'?test')
await page.evaluate(()=>{localStorage.afterlight='{"quality":"high","muted":true}'})
await page.reload()
await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(600)
await page.screenshot({path:'shots/00-menu.jpg',quality:95})
await page.click('#play')
await page.waitForFunction(()=>!!window.lab,null,{timeout:90000})
await page.evaluate(()=>{
 const {game,ctx,camera,horde,loot,tick,draw,keys,pressed,reset,shoot,change,look}=lab
 game.pause();reset()
 const pos=camera.position
 const frames=(n)=>{for(let i=0;i<n;i++)tick(1/60)}
 const press=(k)=>{pressed.add(k);frames(1)}
 const view=(x,z,a=0,b=0)=>{pos.set(x,1.62,z);look(a,b);frames(1)}
 const take=(type)=>{let t=loot.items.find(a=>a.type===type&&!a.taken);view(t.x,t.z+1.28);press('KeyE');frames(38)}
 window.fixture={frames,view,take,press}
})
const shot=async(name,fn)=>{
 await page.evaluate(fn)
 await page.evaluate(()=>{lab.draw(.016);console.log(JSON.stringify(lab.state))})
 await page.screenshot({path:'shots/'+name+'.jpg',quality:96,timeout:90000})
 console.log(name)
}
await shot('01-city',()=>{fixture.frames(137)})
await shot('02-infected',()=>{fixture.frames(186);lab.look(.063,-.077)})
await shot('03-salvage',()=>{lab.reset();fixture.view(-13.9,17.4,1.74,-.15);fixture.frames(32)})
await shot('04-breach',()=>{
 lab.reset();fixture.take(1);fixture.view(-18,4.5,Math.PI,-.065);fixture.frames(127);lab.shoot(false);fixture.frames(9)
})
await shot('05-forest',()=>{
 lab.reset();fixture.take('fuse');fixture.take('fuse');fixture.take(2);fixture.view(0,-86,-.23,.046);fixture.frames(125)
})
await shot('06-relay',()=>{fixture.take('relay');fixture.view(15,-100,1.43,-.03);fixture.frames(290);let v=lab.horde.list.filter(a=>a.hp>0).sort((a,b)=>a.root.position.distanceTo(lab.camera.position)-b.root.position.distanceTo(lab.camera.position))[1].root.position;lab.look(Math.atan2(15-v.x,-100-v.z),-.06)})
await shot('07-woods',()=>{fixture.view(42,-92,.47,-.062);fixture.frames(44)})
await shot('08-window',()=>{lab.reset();fixture.take(1);fixture.view(-5.5,21.9,1.44,-.045);lab.shoot(false);fixture.frames(5)})
await shot('09-map',()=>{fixture.press('KeyM')})
}finally{await browser.close()}
