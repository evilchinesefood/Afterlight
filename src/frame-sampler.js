// Opt-in measurements only. Never wait for a query in the game loop.
// CPU spans include the time spent submitting the frame. A GPU timer is
// independent and overlaps that work, so the numbers must not be added.
export function frameSampler(gl){
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 const free=[],pending=[],simulation=[],submission=[],gpu=[]
 let start=0,draw=0,current=null,disjoint=0
 const ms=value=>Math.round(value*1000)/1000
 const average=a=>a.length?ms(a.reduce((t,x)=>t+x,0)/a.length):null
 function collect(){
  if(!pending.length)return
  if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
   disjoint+=pending.length
   for(const q of pending)gl.deleteQuery(q)
   pending.length=0
   return
  }
  while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
   const q=pending.shift(),ns=gl.getQueryParameter(q,gl.QUERY_RESULT)
   if(ns>0&&Number.isFinite(ns))gpu.push(ms(ns/1e6))
   free.push(q)
  }
 }
 return {
  begin(){
   if(pending.length&&simulation.length%4===0)collect()
   start=performance.now()
  },
  render(){
   draw=performance.now()
   simulation.push(ms(draw-start))
   if(ext&&simulation.length%4===1&&pending.length<10){
    current=free.pop()||gl.createQuery()
    if(current)gl.beginQuery(ext.TIME_ELAPSED_EXT,current)
   }
  },
  end(){
   if(current){
    gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(current);current=null
   }
   submission.push(ms(performance.now()-draw))
  },
  finish(){
   collect()
   for(const q of [...pending,...free])gl.deleteQuery(q)
   pending.length=free.length=0
   const total=submission.map((v,i)=>v+simulation[i])
   return {cpuMs:average(total),gpuMs:average(gpu),simulationMs:average(simulation),
     submissionMs:average(submission),gpuSamples:gpu.length,disjoint,
     simulation,submission,gpu,querySupported:!!ext}
  }
 }
}
