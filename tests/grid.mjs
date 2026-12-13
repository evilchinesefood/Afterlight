import assert from 'node:assert/strict'
import {
 freshGrid,readGrid,gridSwitch,gridTick,isReady,nextBroadcast,advancePack,redirect,district,
 fuelSites,stations,strongholds,listenerRadius,reserveArmor,addResource,equip,earnXp,rank,points,
 unlock,build,repair,transfer
} from '../src/grid.js'
import {frameSampler} from '../src/frame-sampler.js'
import {shadowBudget} from '../src/shadow-budget.js'

const d=freshGrid(717,0),p={x:0,z:14}
assert.deepEqual(stations.map(s=>district(s.x,s.z)),[0,1,2,3])
assert.deepEqual(strongholds.map(s=>district(s.x,s.z)),[0,1,2,2,3])
assert.ok(fuelSites.length>=4)
assert.equal(gridSwitch(d,0,3),'')
assert.equal(d.fuel,0)
assert.equal(isReady(d.grid[0]),false)
assert.equal(gridTick(d,0,6,13),-1)
assert.match(gridSwitch(d,1,8),/fuel/)
assert.equal(gridSwitch(d,0,7),'')
const reloaded=readGrid(717,9,JSON.parse(JSON.stringify(d)))
assert.equal(gridTick(reloaded,0,11.99,8),0)
assert.equal(gridTick(reloaded,0,12,8),1)
assert.equal(isReady(reloaded.grid[0]),true)
assert.equal(isReady(d.grid[0]),false)
assert.equal(gridSwitch(reloaded,0,13),'')
assert.equal(reloaded.fuel,0)
assert.equal(isReady(reloaded.grid[0]),false)
assert.deepEqual(readGrid(1,474),freshGrid(1,474))
for(let seed=0;seed<48;seed++){
 const state=freshGrid(seed,0),copy=structuredClone(state)
 for(let cycle=0;cycle<5;cycle++){
   const types=new Set()
   for(let j=0;j<4;j++){
     const a=nextBroadcast(state,state.nextCall,p)
     assert.deepEqual(a,nextBroadcast(copy,copy.nextCall,p))
     assert.ok(a.end>a.start&&state.nextCall>a.end)
     assert.ok(Math.hypot(p.x-a.x,p.z-a.z)>12)
     types.add(a.type)
   }
   assert.equal(types.size,4)
 }
}
const pack=d.packs[0]
advancePack(pack,8,8,1)
assert.ok(pack.x> -62)
redirect(pack,p,8,56)
advancePack(pack,62,54,1)
assert.deepEqual([pack.x,pack.z],[p.x,p.z])
advancePack(pack,69,7,1)
assert.equal(pack.destination,null)
pack.count=0;pack.regroup=380
advancePack(pack,100,7,0)
assert.equal(pack.count,0)
advancePack(pack,390,4,0)
assert.ok(pack.count>0&&pack.x< -62)
const ordinary=listenerRadius(d,0,1,0,9,false)
assert.ok(ordinary>listenerRadius(d,1,1,0,9,false)*3)
assert.ok(listenerRadius(d,1,0,0,.1,false)>ordinary*3)
assert.ok(earnXp(d,40))
assert.equal(rank(d.xp),2)
assert.equal(points(d),1)
unlock(d,0);unlock(d,1)
assert.deepEqual(d.perks,[1,0,0])
assert.ok(listenerRadius(d,0,1,0,9,false)<ordinary)
assert.equal(reserveArmor(d,20),19)
equip(d,0,2)
assert.equal(reserveArmor(d,20),12)
const bag={used:5,capacity:6,scrap:4,cloth:1,food:0}
assert.equal(build(d,bag,0,2),'')
assert.match(build(d,bag,0,2),/Already/)
assert.equal(bag.scrap,2)
assert.match(repair(d,bag,1,0),/workbench/)
assert.equal(repair(d,bag,0,0),'')
assert.equal(bag.scrap,1)
assert.equal(d.gear[0].condition,100)
assert.equal(build(d,bag,0,3),'')
assert.equal(transfer(d,bag,0,3,false),'')
assert.match(transfer(d,bag,1,3,true),/locker/)
assert.equal(addResource(bag,'food',10),6)
assert.match(transfer(d,bag,0,3,true),/full/)
assert.equal(d.shelters[0].storage[3],1)
assert.equal(bag.scrap,0)
const budget=shadowBudget(false)
const sample=(n,dt,cached=false)=>{
 let v
 for(let i=0;i<n;i++)v=budget('auto',dt,cached)
 return {...v}
}
const top=sample(90,1/60)
assert.deepEqual(sample(1,.09),top)
const lower=sample(220,1/32)
assert.ok(lower.solar<top.solar&&lower.period>=top.period)
assert.deepEqual(sample(960,1/60,true),lower)
assert.deepEqual(sample(1024,1/60),top)
assert.ok(budget('high',.08).solar>top.solar)
// Simulate the extension being unavailable, ready, or invalidated.
for(const result of ['unsupported','ready','disjoint']){
 let allocated=0,released=0
 const timer=frameSampler({
  getExtension:()=>result==='unsupported'?null:{},getParameter:()=>result==='disjoint',
  getQueryParameter:()=>2000000,createQuery(){allocated++;return {}},
  beginQuery(){},endQuery(){},deleteQuery(){released++}
 })
 for(let f=0;f<24;f++){timer.begin();timer.render();timer.end()}
 const data=timer.finish()
 assert.equal(data.simulation.length,24)
 assert.equal(allocated,released)
 assert.equal(data.gpuMs,result==='ready'?2:null)
 assert.equal(data.disjoint,result==='disjoint'?6:0)
}
console.log('Grid, patrol, encounters, equipment, skills, storage, shadows and frame timing passed')
