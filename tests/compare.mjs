import {enter} from './play.mjs'
import {mkdirSync} from 'node:fs'
const out=process.env.SHOTS||'/tmp/afterlight-review'
mkdirSync(out,{recursive:true})
for (const mode of ['low','high']){
 const {page,browser}=await enter(1280,720,mode)
 try{
  await page.evaluate(()=>{
   const {reset,tick,draw,look,camera,unlock}=lab
   document.getElementById("menu").hidden=true;document.getElementById("hud").hidden=false
   window.stage=(x,z,yaw,pitch=0)=>{
     reset();unlock()
     camera.position.set(x,1.62,z);look(yaw,pitch)
     for(let i=0;i<115;i++)tick(1/60)
     draw(1/60)
     return lab.state.stats
   }
  })
  for(const [name,x,z,yaw,pitch] of [['street',0,14,0,0],['outskirts',0,-86,-.23,.046],['interior',-13.9,17.4,1.74,-.15]]){
    console.log(name,await page.evaluate(a=>stage(...a),[x,z,yaw,pitch]))
    await page.screenshot({path:out+'/'+mode+'-'+name+'.jpg',quality:96})
    if(mode==='low'){
      console.log('cached',await page.evaluate(()=>{for(let i=0;i<5;i++)lab.draw(1/60);return lab.state.stats}))
      await page.screenshot({path:out+'/'+mode+'-'+name+'-cache.jpg',quality:96})
    }
  }
 }finally{await browser.close()}
}
