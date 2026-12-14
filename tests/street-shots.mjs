// Real game, High. Same camera, lens and game clock on each build.
// Pause the cast and hide the view model so close props stay unobstructed.
import {enter} from './play.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const angles={
  spawn:[0,1.62,14,0,1,6,66,2],
  street:[1.4,1.16,12.86,0.06,0.03,9.41,54,33],
  police:[-0.25,1.26,11.3,-3.43,0.76,7.83,41,34],
  cab:[0.43,1.27,-2.1,3.87,0.75,1.18,42,20],
  coupe:[-1.701,1.274,19.286,3.629,0.712,22.817,39,19],
  truck:[0.92,1.22,13.16,-3.05,1.02,17.37,42,37],
  cockpit:[-3.54,1.627,17.47,-3.29,1.31,15,75,14],
  gate:[13.32,1.4,90.24,17.59,1.31,82.37,53,22],
  freight:[39.23,1.43,88.33,44.89,1.29,93.97,51,380],
  clinic:[84.047,1.382,0.857,84.003,1.061,-3.763,43,7],
  fieldvan:[118.359,1.534,0.132,121,1.133,3.478,43,19],
  stop:[2.64,1.36,10.42,6.24,0.77,12.48,48,447],
  drain:[3.713,0.978,13.313,5.171,0,12.694,35,26],
  cart:[2.01,1.362,-2.142,4.691,0.423,-4.179,41,1],
  bike:[1.874,1.425,12.318,3.649,0.151,10.496,37,27],
  bin:[-3.41,1.26,11.48,-6.21,0.68,13.44,43,2],
  bag:[1.46,0.83,12.3,1.78,0.34,11.13,50,32],
  can:[-1.16,0.6,12.05,-1.73,0.21,11.14,41,445],
  med:[4,0.78,-6.58,4.46,0.25,-7.74,42,445],
  fuse:[16.11,1.05,-17.26,18,0.332,-18,38,17],
  fuelcan:[5.418,0.727,23.251,6,0.316,21.953,37,19],
  pharmacy:[11.47,1.458,17.57,16.51,1.353,13.899,64,2],
  coffee:[-17.629,1.49,-13.628,-14.861,1.015,-13.764,45,13],
  relay:[16,1.42,-101.72,14,0.81,-105,46,19],
  camp:[0.798,1.52,46.32,-3.37,1.11,47.05,59,5],
  campDawn:[-1.123,1.05,-74.115,2.134,1.01,-71.34,48,342],
  coals:[-0.133,1.283,48.338,-2.75,0.769,49.233,44,45],
  post:[0.516,1.648,47.747,-2.766,1.315,47.881,29,39],
  outfit:[-0.757,1.035,45.522,-3.213,0.392,44.599,39,18],
  wireless:[1.54,1.15,-69.923,3.46,0.611,-69.463,34,13],
}
const env=process.env,base=env.BASE==='1',version=base?'before':'after'
const dir=env.OUT||'reports/street',width=+(env.W||1920)
const {page,browser}=await enter(width,Math.round(width*9/16),'high')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
fs.mkdirSync(dir,{recursive:true})
try{
 await page.waitForLoadState('networkidle')
 await page.evaluate(async()=>{
   const {look,camera,renderer,horde,reset,tick,draw,setTime,loot,supplies}=lab
   await document.fonts.ready
   reset('extract')
   for(let i=0;i<24;i++)tick(1/60)
   for(const z of horde.list){
     z.root.position.set(40,0,-57)
     z.root.visible=false
   }
   horde.groundShadows?.()
   document.querySelector('#hud').hidden=true
   const render=renderer.render.bind(renderer)
   renderer.render=(s,c,...args)=>{
     if(c.isPerspectiveCamera&&c!==camera)return
     return render(s,c,...args)
   }
   const project=camera.updateProjectionMatrix.bind(camera),p=camera.position
   let lens=50
   camera.updateProjectionMatrix=()=>{camera.fov=lens;project()}
   window.shootView=([x,y,z,tx,ty,tz,fov,time])=>{
     setTime(time)
     lens=fov
     p.set(x,y,z)
     look(Math.atan2(x-tx,z-tz),Math.atan2(ty-y,Math.hypot(tx-x,tz-z)))
     p.set(x,y,z)
     loot.update(time,p)
     supplies.tick(p,0,false,lab.climate.day)
     for(let i=0;i<3;i++)draw(1/60,1/60)
     const data=renderer.domElement.toDataURL('image/webp',.925)
     if(renderer.getContext().getError())throw Error('WebGL failure')
     if(!data.startsWith('data:image/webp;'))throw Error('WebP not supported')
     return data.split(',')[1]
   }
 })
 for(const key of env.SHOTS?.split(',')||Object.keys(angles)){
   const data=await page.evaluate(spec=>shootView(spec),angles[key])
   assert.ok(data.length>1024)
   fs.writeFileSync(dir+'/'+key+'-'+version+'.webp',Buffer.from(data,'base64'))
   console.log(version,key,data.length)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
