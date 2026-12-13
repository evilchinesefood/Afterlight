// Photograph the same 24 in-game residents in the street shot's reading
// order. The camera follows the head bone, so stature and posture may vary.
import {enter} from './play.mjs'
import {prepareStage} from './cast-stage.mjs'
import {castList} from './cast-list.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const side=576,dir=process.env.OUT||'reports/restless'
const {page,browser}=await enter(side,side,'high')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
try{
 await page.evaluate(prepareStage)
 const seeds=castList().map(a=>a.seed)
 const rows=JSON.parse(fs.readFileSync('reports/restless/horde.json','utf8'))
 assert.deepEqual(rows.map(a=>a[0]),seeds)
 const shot=await page.evaluate(({side,seeds,light,reverse})=>{
   const {horde,renderer,camera,draw,setTime,look}=lab
   lab.crowd(seeds.slice(6))
   const sheet=document.createElement('canvas')
   sheet.width=side*6;sheet.height=side*4
   const ctx=sheet.getContext('2d',{alpha:false})
   for(const {root} of horde.list){
     root.visible=false
     root.position.set(40,0,-40)
   }
   const yaw=reverse?Math.PI:0
   setTime(light)
   lab.lens(30)
   const ids=[]
   for(let i=0;i<24;i++){
     const {root,animate}=horde.list[i]
     const a=root.userData.appearance
     ids.push(a.seed)
     root.visible=true
     root.position.set((i%6-2.5)*.72,0,6-Math.floor(i/6)*1.24)
     root.rotation.y=yaw+.195*Math.sin((i+1)*1.84)
     animate(0)
     for(let j=0;j<16;j++)animate(9.8+j/30+i*.28,.45,.12+.12*Math.sin(i*2.24))
     root.skeleton.update()
     root.updateMatrixWorld(true)
     const head=root.skeleton.bones[2]
     const p=root.position.clone().set(0,.045,.052)
       .applyMatrix4(head.matrixWorld).applyMatrix4(root.matrixWorld)
     p.z+=Math.cos(yaw)*.918*root.scale.y
     camera.position.copy(p);look(yaw,0);camera.position.copy(p)
     horde.groundShadows()
     draw(.016,.016)
     draw(.016,.016)
     if(renderer.getContext().getError())throw Error('WebGL error with actor '+i)
     ctx.drawImage(renderer.domElement,(i%6)*side,Math.floor(i/6)*side,side,side)
     root.visible=false
     root.position.set(40,0,-40)
   }
   return {ids,image:sheet.toDataURL('image/jpeg',.96).split(',')[1]}
 },{side,seeds,light:Number(process.env.LIGHT||324),reverse:process.env.FRONT!=='1'})
 assert.deepEqual(shot.ids,seeds)
 assert.deepEqual(errors,[])
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(dir+'/portraits.jpg',Buffer.from(shot.image,'base64'))
 console.log('Saved 24 matching portraits at',6*side,4*side)
}finally{await browser.close()}
