import {enter} from './play.mjs'
import {measure} from './measure.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const release=Number(process.env.RELEASE||6)
const folder=process.env.OUT||'/tmp/nightfall'
fs.mkdirSync(folder,{recursive:true})
const {page,browser}=await enter(1280,720,'low')
const errors=[]
page.on('pageerror',err=>errors.push(err.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,600))})
try{
 if(!process.env.SKIP_FPS){
   const stats=await measure(page)
   fs.writeFileSync(folder+'/fps.json',JSON.stringify(stats,null,2))
   console.log('FPS',stats.averageFPS,'p95',stats.p95Ms)
   for(let j=0;j<3;j++)for(const name of ['shot','reload'])assert.ok(stats.hits.some(([s,i])=>s===name&&i===j),name+' '+j)
 }
 await page.evaluate(async()=>{
   lab.game.pause();lab.opts.quality='high'
   const {tick,keys,reset,look,camera,pressed,draw}=lab
   const frames=n=>{for(let i=0;i<n;i++)tick(1/60)}
   const press=k=>{pressed.add(k);frames(1)}
   const view=(x,z,a=0,b=0)=>{camera.position.set(x,1.62,z);look(a,b);frames(1)}
   const check=(v,s)=>{if(!v)throw Error(s);console.log('pass',s)}
   window.qa={frames,press,view,check}
   await document.fonts.ready
   reset();frames(32)
   const door=lab.doors.anchors[0],{x,z}=door.pos
   view(x+1.4,z,Math.PI/2)
   press('KeyB')
   check(!door.b.gone&&lab.state.boards===1,'barricade raised')
   check(!lab.ctx.clear(x,z,.25),'blocked entrance')
   press('KeyB')
   check(door.b.gone&&lab.state.boards===2,'barricade recovered')
   press('KeyT');frames(60)
   check(lab.state.battery<100&&lab.state.torch,'lamp charge')
   lab.setTime(80);frames(1)
   check(lab.climate.night>.65&&lab.climate.rain>.7,'night storm')
   lab.setTime(360);frames(1)
   check(lab.climate.day===2&&lab.climate.night===0,'next day')
 })
 const shot=async(name,fn)=>{
  await page.evaluate(fn)
  await page.evaluate(()=>{lab.draw(1/60);lab.draw(1/60)})
  await page.screenshot({path:folder+'/'+name+'.jpg',quality:95})
  console.log('Saved',name)
 }
 if(release===3){
   await shot('01-late-afternoon',()=>{lab.reset();qa.frames(165)})
   await shot('02-sundown',()=>{lab.setTime(53);qa.frames(20)})
   await shot('03-nightfall',()=>{lab.setTime(97);qa.press('KeyT');qa.frames(46)})
   await shot('04-shelter',()=>{lab.reset();lab.setTime(74);qa.view(-12,18,-Math.PI/2,-.03);qa.frames(24);qa.view(-10.65,18,-Math.PI/2);qa.press('KeyB');qa.press('KeyT');qa.frames(25)})
  }else await (await import('./v1'+release+'.mjs')).run({page,shot,folder})
 assert.deepEqual(errors,[])
 console.log('Release pass',release)
}finally{await browser.close()}
