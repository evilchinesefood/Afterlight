// Compare like for like, and report the extra 24-person workload separately.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const dir=process.env.OUT||'reports/restless'
const sources=process.argv.slice(2)
if(![3,5].includes(sources.length))throw Error('Pass metrics for 1.8, 1.9, 24 infected, optionally followed by both CPU assist runs')
const names=['before','after','horde-24','cpu','uncapped']
const [before,after,large,assist,uncapped]=sources.map((url,i)=>{
  const log=JSON.parse(fs.readFileSync(url,'utf8'))
  fs.writeFileSync(path.join(dir,names[i]+'.json'),JSON.stringify(log,null,2)+'\n')
  return log
})
const metrics=(report,scene,actors)=>{
  const runs=report.runs.filter(s=>s.scene===scene)
  assert.ok(runs.length>=3)
  for(const r of runs){
    if(actors)assert.ok(r.count===actors&&r.shots>0)
    assert.ok(r.dist>7&&r.seconds>=6&&r.frames>0)
    if(r.sizes)assert.deepEqual(Object.keys(r.sizes),[report.resolution.join('x')])
  }
  const total=k=>runs.reduce((n,r)=>n+(r[k]||0),0)
  const median=k=>runs.map(r=>r[k]).sort((a,b)=>a-b)[Math.floor(runs.length/2)]
  return {fps:+(total('frames')/total('seconds')).toFixed(3),p95:median('p95'),runs:runs.length}
}
const rows=[['City','city'],['Forest','forest'],['17 infected','horde',17],['24 infected','horde',24]].map(([name,key,count])=>{
 const ref=count===24?null:metrics(before,key,count)
 const now=metrics(count===24?large:after,key,count)
 return {name,oldFps:ref?.fps??null,...now}
})
for(const log of [before,large]){
 for(const k of ['renderer','resolution','viewport','volume','preset'])assert.deepEqual(log[k],after[k],k)
}
assert.ok(large.runs.every(r=>r.peakVisible===24))
assert.ok(rows.every(r=>r.runs===rows[0].runs))
const method=rows[0].runs+' runs per scene in Chromium with audio on. The '+after.preset+' preset rendered at '+after.resolution.join(' × ')+' using software WebGL (llvmpipe). '+(rows.every(r=>r.fps<60)?'All scenes fell short of 60 FPS here.':'The target is 60 FPS in each scene.')
const result={method,rows}
if(assist){
 for(const log of [assist,uncapped]){
   for(const k of ['renderer','viewport','volume'])assert.deepEqual(log[k],after[k],k)
   assert.equal(log.preset,'CPU assist')
   assert.deepEqual(log.resolution,assist.resolution)
   assert.ok(log.runs.filter(r=>r.scene==='horde').every(r=>r.peakVisible===24))
 }
 assert.ok(uncapped.uncapped&&!assist.uncapped)
 const rows=[['City','city'],['Forest','forest'],['24 infected','horde',24]].map(([name,key,count])=>{
   const now=metrics(assist,key,count),raw=metrics(uncapped,key,count)
   assert.equal(now.runs,raw.runs)
   return {name,rawFps:raw.fps,...now}
 })
 const size=assist.resolution.join(' × ')
 const method='CPU assist renders a smaller image at '+size+' with simpler lighting. The highlighted results and P95 use normal browser pacing. The uncapped column shows throughput with the frame limit disabled. Both tests use software WebGL with audio.'
 result.assist={method,rows}
}
console.log(result)
fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify(result,null,2)+'\n')
