import assert from 'node:assert/strict'
import {ammoRewards,weapons,readKits,configure,proposal,customize,slots,finishes,ranks,costByRank} from '../src/arsenal.js'
import {pairStart} from '../src/timing.js'

const baseCounts=[24,12,60,42,16,12],upgraded=[36,18,90,64,24,18]
assert.deepEqual(weapons.map(w=>w.mag),baseCounts)
assert.deepEqual(weapons.map(w=>w.pack),[0,36,180,126,48,36])
assert.deepEqual(ammoRewards,{
 start:96,bonus:24,small:[36,10,48,30,10,8],relief:[60,24,120,84,24,18],
 relay:[72,24,150,96,32,24],supply:[48,16,90,60,16,12]
})

const state=()=>{
 const kits=readKits()
 return {kits,arms:kits.map((k,i)=>configure(i,k)),owned:weapons.map(()=>true),
    mag:weapons.map(w=>w.mag),reserve:weapons.map(()=>10),bag:{used:9,scrap:6},bench:false}
}
for(let i=0;i<weapons.length;i++){
 const s=state(),base=s.arms[i].mag
 assert.equal(proposal(s.kits[i],'rank',0).price,2)
 assert.equal(customize(s,i,'core',2),'')
 assert.equal(s.mag[i],base)
 assert.equal(s.arms[i].mag,upgraded[i])
 s.mag[i]=s.arms[i].mag
 const total=s.mag[i]+s.reserve[i]
 assert.equal(customize(s,i,'core',0),'')
 assert.equal(s.mag[i],base)
 assert.equal(s.mag[i]+s.reserve[i],total)
 assert.equal(customize(s,i,'core',2),'')
 assert.deepEqual(s.bag,{used:7,scrap:4})
 assert.equal(customize(s,i,'control',1),'')
 assert.equal(s.arms[i].spread,weapons[i].spread*.65)
 assert.equal(customize(s,i,'rank'),'')
 const before=structuredClone(s)
 assert.ok(customize(s,i,'rank'))
 assert.deepEqual(s,before)
 s.bench=true
 assert.ok(customize(s,i,'rank'))
 s.bag.used+=2;s.bag.scrap+=2
 assert.equal(customize(s,i,'rank'),'')
 assert.equal(s.arms[i].damage,Math.round(weapons[i].damage*1.25))
 assert.ok(customize(s,i,'rank'))
 assert.equal(customize(s,i,'finish',3),'')
 assert.deepEqual(readKits(JSON.parse(JSON.stringify(s.kits))),s.kits)
}
assert.equal(pairStart(9,12,3),0)
assert.equal(pairStart(3,12,3),.94)
assert.deepEqual(readKits([{core:999,control:1,rank:4,finish:-42}]),readKits())
console.log('All six kits passed purchase, free swap, ammo conservation, grade and serialization tests')

// Exercise every selection including bare slots. Generate the save solely
// through purchases, then reload it just as a player continuing a run would.
let total=0
for(const [i,w] of weapons.entries()){
 for(const rank of ranks.keys())for(const core of slots.core.keys())
 for(const control of slots.control.keys())for(const finish of finishes.keys()){
   const s=state()
   s.bench=true
   const price=costByRank.slice(0,rank+1).reduce((a,b)=>a+b,0)+slots.core[core].cost+slots.control[control].cost
   s.bag.used=s.bag.scrap=price
   for(let n=0;n<rank;n++)assert.equal(customize(s,i,'rank'),'')
   for(const [slot,id] of Object.entries({core,control,finish})){
     if(!id)continue
     const preview=proposal(s.kits[i],slot,id)
     assert.equal(customize(s,i,slot,id),'')
     assert.deepEqual(s.kits[i],preview.after)
     assert.deepEqual(s.arms[i],configure(i,preview.after))
   }
   const kits=readKits(JSON.parse(JSON.stringify(s.kits)))
   assert.deepEqual(kits,s.kits)
   assert.deepEqual(kits.map((k,j)=>configure(j,k)),s.arms)
   assert.deepEqual(s.bag,{used:0,scrap:0})
   for(const [slot,id] of Object.entries({core,control,finish})){
     if(!id)continue
     assert.equal(customize(s,i,slot,0),'')
     assert.equal(customize(s,i,slot,id),'')
   }
   assert.deepEqual(kits,s.kits)
   assert.equal(s.arms[i].damage,Math.round(w.damage*(1+rank*.125)*(core===1?1.2:1)))
   assert.equal(s.arms[i].mag,core===2?upgraded[i]:baseCounts[i])
   assert.equal(s.arms[i].leech,core===3?3:0)
   assert.equal(s.arms[i].hush,control===2)
   assert.equal(s.arms[i].zoom,(w.zoom??17)+(control===3?11:0))
   assert.equal(s.mag[i],w.mag)
   assert.equal(s.reserve[i],10)
   assert.deepEqual(s.bag,{used:0,scrap:0})
   total++
 }
}
console.log(total,'loadouts passed preview, cost, save, stat and free re-equip checks')
