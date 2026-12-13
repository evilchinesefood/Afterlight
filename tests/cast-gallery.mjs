// Run on each release with the same poses, lens, location and time.
// BASE=1 skips the 24-person street which was unavailable in 1.8.
import {enter} from './play.mjs'
import {prepareStage} from './cast-stage.mjs'
import {castList} from './cast-list.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const env=process.env,dir=env.OUT||'reports/restless'
const before=env.BASE==='1',side=before?'before':'after'
const w=Number(env.W||2560)
const {page,browser}=await enter(w,Math.round(w*9/16),'high')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
fs.mkdirSync(dir,{recursive:true})
try{
 if(!before){
   // First person with the production HUD, camera and normal AI.
   for(const [label,frames] of [['street',54],['charge',123]]){
     await page.evaluate(frames=>{
       const {horde,camera,reset,setTime,look,tick,draw}=lab
       reset('extract')
       setTime(26)
       camera.position.set(0,1.62,8.15)
       horde.list.forEach((z,i)=>{
         const [x,depth]=[[.22,3.65],[-1.75,3.57],[1.7,2.97],[-.78,.23],[2.2,-1.2],[-2.9,1.39]][i]||[17,10]
         z.root.position.set(x,0,depth)
         z.root.rotation.y=-.17*x
         z.alert=20
       })
       for(let i=0;i<frames;i++){look(0,-.081);tick(1/60)}
       draw(.016,0)
       const gl=lab.renderer.getContext()
       if(gl.getError())throw Error('WebGL error in '+frames)
     },frames)
     await page.screenshot({path:dir+'/'+label+'.jpg',quality:94})
   }
 }
 await page.evaluate(prepareStage)
 async function save(name,key,params=[],pair=true){
   const d=await page.evaluate(([key,args])=>lab[key](...args),[key,params])
   const path=dir+'/'+name+(pair?'-'+side:'')
   if(d.ids){
     assert.equal(new Set(d.ids.map(a=>a[0])).size,24)
     fs.writeFileSync(path+'.json',JSON.stringify(d.ids,null,1)+'\n')
   }
   fs.writeFileSync(path+'.jpg',Buffer.from(d.data??d,'base64'))
   console.log(path)
 }
 await page.evaluate(()=>lab.street())
 await save('lineup','line',[350,true])
 await save('faces','study',[[0,1],36,1.1,1.532,.59,9])
 await save('attack','study',[[4,2,1],14,1.52,1.49,.595,12.5,.42])
 await page.evaluate(()=>lab.people())
 await save('cal','person',[0])
 await save('mara','person',[1])
 await save('medic','person',[1,true])
 if(!before){
   await save('mechanic','person',[0,true],false)
   await page.evaluate(s=>lab.crowd(s),castList().slice(6).map(a=>a.seed))
   await save('horde','company',[{time:25,z:1.74,y:4.16,d:4.52,tilt:-.443,frame:10.8}],false)
   if(env.EXTRA)for(const [key,args] of Object.entries(JSON.parse(env.EXTRA)))await save(key,'company',[args],false)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
