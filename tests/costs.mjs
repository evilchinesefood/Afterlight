// Diagnostic only. Time isolated GPU submissions between explicit readbacks,
// independent of rAF display scheduling. Never count this as gameplay FPS.
export async function costs(page){
 return page.evaluate(()=>{
   const {renderer:r,draw,tick,camera,look}=lab
   const orig=r.renderBufferDirect
   let enabled=0
   r.renderBufferDirect=function(cam,s,geo,m,o,...rest){
     const group=cam.isOrthographicCamera?1:!cam.isPerspectiveCamera?64:cam!==camera?32:
       o.isSkinnedMesh?16:m.userData.ground?2:o.isInstancedMesh?4:o.layers.isEnabled(1)?8:16
     if(group&enabled)return orig.call(this,cam,s,geo,m,o,...rest)
   }
   const all={}
   for(const scene of ['city','forest','horde']){
     enabled=127
     setup(scene)
     const samples={}
     for(let i=0;i<2;i++)for(const [key,mask] of Object.entries({
       complete:127,submit:0,grade:64,hands:32,ground:2,instances:4,static:8,actorsAndEffects:16,shadow:1
     })){
       enabled=mask
       const n=key==='shadow'?2:10
       let submit=0,calls=0,tris=0
       const frame=j=>{
         look(.15+.03*j,-.06)
         if(key==='shadow')r.shadowMap.needsUpdate=true
         tick(1/60)
         draw(1/60,0)
       }
       frame(0);syncFrame()
       let start=performance.now()
       for(let j=0;j<n;j++){
         frame(j)
         calls+=r.info.render.calls;tris+=r.info.render.triangles
       }
       submit=performance.now()-start
       syncFrame()
       ;(samples[key]||=[]).push({ms:(performance.now()-start)/n,submit:submit/n,calls:calls/n,tris:tris/n})
     }
     all[scene]=samples
   }
   r.renderBufferDirect=orig
   return all
 })
}
