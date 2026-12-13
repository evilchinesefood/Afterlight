// Render the actual first-person inspection twice from exactly the same
// checkpoint. Each pair differs only in the selected weapon's saved kit.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {enter} from './play.mjs'
const out=process.env.OUT||'reports/arsenal/preview'
fs.mkdirSync(out,{recursive:true})
const {browser,page}=await enter(1600,900,'high')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450))})
try{
 await page.evaluate(async()=>{
   const {camera,horde,tick,draw,look,pressed,reset,unlock,restore,snapshot,armoryState}=lab
   await document.fonts.ready
   document.querySelector('#hud').style.visibility='hidden'
   const canvas=document.querySelector('canvas#world')
   const scenes=[
     // x, z, yaw, pitch, time, core, control, finish
     [0,14,.2,-.047,11,2,2,1],
     [-1,-81,-.22,-.017,425,3,1,3],
     [0,12,-.37,.017,40,1,1,4],
     [0,14,-.11,-.02,29,1,2,2],
     [0,-86,.08,-.025,453,2,3,5],
     [0,17,.19,.04,54,3,3,4]
   ]
   let start
   window.capture=(index,modified)=>{
     const [x,z,yaw,pitch,time,core,control,finish]=scenes[index]
     if(!modified){
       reset('extract');unlock()
       camera.position.set(x,1.62,z);look(yaw,pitch)
       start=snapshot()
       start.time=time;start.index=index;start.seed=1230764
       start.loot.fill(true);start.blackout.nextCall=9999
     }
     const q=structuredClone(start)
     if(modified)Object.assign(q.arsenal[index],{rank:2,core,control,finish,unlocked:255})
     let seed=index+193
     Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
     restore(q)
     horde.list.forEach((z,i)=>{z.root.position.set(-31,0,40+i);z.hp=0})
     for(let i=0;i<54;i++)tick(1/60)
     draw(.016)
     pressed.add('KeyX')
     for(let i=0;i<37;i++)tick(1/60)
     if(!lab.state.inspect||lab.state.index!==index||armoryState().kits[index].finish!==(modified?finish:0))throw Error('Wrong capture state')
     draw(.016)
     const gl=lab.renderer.getContext()
     if(gl.getError())throw Error('WebGL error')
     return canvas.toDataURL('image/jpeg',.93).split(',')[1]
   }
 })
 const names=['vale','rook','nyx','kite','atlas','lumen']
 for(const [index,name] of names.entries()){
   const captures=[]
   for(const phase of ['before','after']){
     const data=await page.evaluate(({index,phase})=>capture(index,phase==='after'),{index,phase})
     const buf=Buffer.from(data,'base64')
     captures.push(buf)
     fs.writeFileSync(out+'/'+name+'-'+phase+'.jpg',buf)
   }
   assert.ok(!captures[0].equals(captures[1]))
   console.log('Captured '+name)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
