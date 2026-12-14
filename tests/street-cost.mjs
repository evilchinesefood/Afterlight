// Diagnostic only. Keep the same scene, pose and camera arc, alternating
// complete frames with selected draws omitted. Hook renderBufferDirect
// from inside render so submissions routed through CPU assist are included.
// Time each block through the final synchronous readback. These numbers
// exclude most simulation and all display scheduling. Use potato.mjs for FPS.
import {enter} from './play.mjs'
import fs from 'node:fs'
const {browser,page}=await enter(1280,720,process.env.QUALITY||'cpu')
try{
 const result=await page.evaluate(({reps,n,scene})=>{
   const {renderer:r,camera,reset,draw,tick,look,horde,ctx}=lab
   let seed=313543
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
   reset('extract')
   if(scene==='horde'){
     for(let i=horde.list.length;i<24;i++)horde.spawnVariant(['walker','siren','walker','brute','stalker'][i%5],0,0,0,20)
     horde.list.forEach((z,i)=>{
       z.root.position.set((i%5-2)*1.46+(i>>2)%2*.41,0,7-Math.floor(i/5)*1.53-(i%3)*.4)
       z.alert=20;z.root.rotation.y=0
     })
   }
   look(0,-.044)
   for(let i=0;i<54;i++)tick(1/60)
   draw(.016,0)
   const costs={},g=r.getContext(),px=new Uint8Array(4)
   const sync=()=>g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)
   const original=r.render,stamp={},startX=camera.position.x
   let filter='warm',cpu=0
   const groups=/motor pool|Street furniture|Loose debris|Gutter|Roadside|Field supplies|Scavenging|Emergency cases|contact shadows|Relay station|Field camps|Market goods|Jersey barriers|Route 8/i
   r.render=function(scene,cam){
     const old=r.renderBufferDirect
     r.renderBufferDirect=function(c,s,geo,m,o,...args){
       const world=c===camera,newProp=world&&groups.test(o.name),topic=o.name||m.name||(m.userData.ground?'ground':m.userData.contact?'contact':m.type)
       let entry
       if(filter==='all'){
        entry=stamp[(world?'w/':c.isPerspectiveCamera?'f/':'p/')+topic]||={tris:0,verts:0,calls:0,ms:0,alpha:m.transparent,skinned:!!o.isSkinnedMesh}
        const count=Math.min(geo.drawRange.count,geo.index?.count??geo.attributes.position?.count??0)
        entry.tris+=count*(o.isInstancedMesh?o.count:1)/3
        entry.verts+=geo.attributes.position?.count||0
        entry.calls++
       }
       if(filter==='none'||filter==='wo'&&newProp||filter==='new'&&!newProp)return
       if(filter==='noCrowd'&&o.isSkinnedMesh)return
       if(filter==='noAlpha'&&world&&m.transparent)return
       if(filter==='noStatic'&&world&&o.layers.isEnabled(1))return
       if(filter==='noVeh'&&/motor pool/i.test(o.name))return
       const t=performance.now()
       old.call(this,c,s,geo,m,o,...args)
       const dt=performance.now()-t
       cpu+=dt
       if(entry)entry.ms+=dt
     }
     try{return original.call(r,scene,cam)}finally{r.renderBufferDirect=old}
   }
   const doFrame=i=>{
     look(.25*Math.sin(i*.31),-.05+.04*Math.cos(i*.31))
     camera.position.x=startX+.95*Math.sin(i*.33)
     draw(1/60,1/60)
   }
   // 'wo' skips the named street groups. 'new' draws only those groups.
   // The latter omits the CPU assist composite. Use 'all' and 'wo' to
   // compare visual cost in a complete frame, particularly on CPU assist.
   const keys=['all','wo','noVeh','noAlpha','noStatic','noCrowd','new','none']
   filter='warm'
   for(let i=0;i<15;i++)doFrame(i)
   for(let k=0;k<reps;k++){
     for(const key of keys){
       filter='warm';doFrame(-1);sync()
       filter=key;cpu=0
       const t=performance.now()
       for(let i=0;i<n;i++)doFrame(i)
       const a=performance.now()
       sync()
       const d=(performance.now()-t)/n
       ;(costs[key]||=[]).push({ms:d,submit:(a-t)/n,cpu:cpu/n})
     }
     keys.reverse()
   }
   r.render=original
   return {costs,stamp,scene,frames:n*reps,assist:ctx.scene.userData.assist,gl:g.getError()}
 },{scene:process.env.SCENE||'horde',reps:Number(process.env.REPS||5),n:Number(process.env.BLOCK||16)})
 if(result.gl!==0)throw Error('WebGL error '+result.gl)
 if((process.env.QUALITY||'cpu')==='cpu'&&!result.assist)throw Error('CPU assist unavailable')
 fs.writeFileSync((process.env.OUT||'/tmp/street-cost')+'.json',JSON.stringify(result,null,2)+'\n')
 console.log({assist:result.assist,scene:result.scene,gl:result.gl})
 const med=a=>a.sort((a,b)=>a-b)[a.length>>1]
 for(const [key,set]of Object.entries(result.costs))console.log(key,...['ms','submit','cpu'].map(k=>med(set.map(x=>x[k])).toFixed(2)))
 const f=result.frames
 for(const [key,st]of Object.entries(result.stamp).sort((a,b)=>b[1].ms-a[1].ms)){
   console.log(key,st.alpha?'alpha':'solid',Math.round(st.tris/f),Math.round(st.verts/f),Math.round(st.calls/f*10)/10,(st.ms/f).toFixed(3))
 }
}finally{await browser.close()}
