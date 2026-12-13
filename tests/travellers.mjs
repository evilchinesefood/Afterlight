// Check both travellers in their actual Blackout encounters, on either
// side of the conversation. Leave the NPCs in their real scene hierarchy.
import {enter} from './play.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const out=process.env.OUT||'/tmp/afterlight-travellers'
const {page,browser}=await enter(1440,810,'high')
fs.mkdirSync(out,{recursive:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
try{
 for(const [role,name] of ['June','Toll keeper'].entries()){
   const id=await page.evaluate(role=>{
     const {camera,reset,ctx,horde,look,field,tick,setTime}=lab
     reset('blackout')
     setTime(34)
     const d=field.state
     const x=role?1.1:-1.35,z=3
     d.call={type:role,x,z,start:0,end:68,sprung:0,resolved:false}
     d.nextCall=83
     camera.position.set(x,1.62,z+4.14)
     look(0,-.153)
     for(const a of horde.list)a.root.position.set(34,0,-24)
     for(let i=0;i<18;i++)tick(1/60)
     lab.draw(.016)
     const actor=ctx.scene.children.find(a=>a.visible&&a.userData.appearance?.npc)
     if(!actor)throw Error('No visible traveller')
     return actor.name
   },role)
   assert.equal(id,name)
   for(const [i,d] of [4.1,2.3,1.08].entries()){
     await page.evaluate(({d,role})=>{
       const {camera,look,field,tick,draw,renderer}=lab
       const {x,z}=field.state.call
       camera.position.set(x-.23*d,1.62,z+d)
       look(-.225,Math.atan((d>2?-.66:role?.038:-.19)/d))
       for(let i=0;i<17;i++)tick(1/60)
       draw(.016)
       if(renderer.getContext().getError())throw Error('WebGL error')
     },{d,role})
     await page.screenshot({path:out+'/'+role+'-'+i+'.jpg',quality:94})
   }
   await page.evaluate(()=>{
     const {camera,field,tick,draw}=lab
     const a=field.state.call
     a.resolved=true
     a.closed=lab.state.time
     camera.position.set(a.x-.5,1.62,a.z+2.05)
     lab.look(-.24,-.19)
     for(let i=0;i<52;i++)tick(1/60)
     draw(.016)
   })
   await page.screenshot({path:out+'/'+role+'-3.jpg',quality:94})
   console.log(id,'visible in Blackout')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
