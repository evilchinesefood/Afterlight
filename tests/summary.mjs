// Aggregate every completed real-time run. Frame and timing averages are
// pooled. P95 is the median of the per-run percentiles, not a pooled P95.
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

function median(list){
 const a=list.slice().sort((a,b)=>a-b)
 return (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2
}
export function summarize(data){
 return ['city','forest','horde'].map(scene=>{
   const runs=data.runs.filter(r=>r.scene===scene)
   assert.ok(runs.length,'Missing scene '+scene)
   const total=key=>runs.reduce((n,r)=>n+r[key],0)
   const frames=total('frames'),seconds=total('seconds')
   const weighted=key=>runs.reduce((n,r)=>n+r.frames*r[key],0)/frames
   return {scene,runs:runs.length,frames,seconds,fps:frames/seconds,ms:1000*seconds/frames,
     p95:median(runs.map(r=>r.p95)),calls:weighted('calls'),triangles:weighted('triangles'),
     peakHeapMiB:Math.max(...runs.map(r=>r.peakHeapMiB)),loadMs:median(runs.map(r=>r.loadMs))}
 })
}
export function comparison(dir,reverse){
 const read=(d,k)=>JSON.parse(fs.readFileSync(d+'/'+k+'/metrics.json','utf8'))
 const check=(a,b)=>{
   for(const key of ['renderer','preset','viewport','resolution','volume']){
     assert.deepEqual(a[key],b[key],key+' changed')
   }
 }
 function collect(k){
   const data=read(dir,k)
   data.startsMs=[data.startMs]
   // Optional second session loads the builds in the opposite order.
   if(reverse){
     const extra=read(reverse,k==='after'?'before':'after')
     check(data,extra)
     data.startsMs.push(extra.startMs)
     data.startMs=median(data.startsMs)
     data.runs.push(...extra.runs)
   }
   return data
 }
 const before=collect('before'),after=collect('after')
 check(before,after)
 const summary={before:summarize(before),after:summarize(after)}
 for(let i=0;i<3;i++)assert.equal(summary.before[i].runs,summary.after[i].runs)
 return {before,after,summary}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=comparison(process.argv[2],process.argv[4])
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n')
 for(const key of ['before','after']){
   console.log(key,report[key].renderer)
   for(const r of report.summary[key])console.log(r.scene,r.fps.toFixed(2)+' FPS',r.ms.toFixed(1)+' ms',r.triangles.toFixed(0)+' triangles')
 }
}
