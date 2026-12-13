import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import './cast-fixture.mjs'
import {createInfected} from '../src/infected.js'
import {survivor} from '../src/people.js'
import {crowdStride} from '../src/crowd.js'
import {capacity,casting,reserveSeed} from '../src/casting.js'
import {castList} from './cast-list.mjs'

const distinct=(people,key)=>new Set(people.map(key)).size
const wardrobe=a=>[a.outfit,a.lower,a.top,a.pants,a.gear,a.hat||a.hair].join()
for(let i=0;i<64;i++){
  const people=castList(33131+i*254)
  assert.equal(people.length,capacity)
  assert.equal(distinct(people,a=>a.seed),capacity)
  assert.equal(distinct(people,wardrobe),capacity)
  assert.ok(distinct(people,a=>a.face)>=10)
  assert.ok(distinct(people,a=>a.hair)>=5)
  assert.ok(distinct(people,a=>a.outfit)>=7)
  assert.ok(distinct(people,a=>a.wounds)>=5)
  assert.ok(distinct(people,a=>a.age)===3)
}

// Include the least varied case, a single role filling all 24 slots.
// Ignore gear, hair and damage when checking the visible outfits.
for(const type of ['walker','siren','stalker','brute']){
  for(let pass=0;pass<48;pass++){
    const people=[]
    for(let i=0;i<capacity;i++){
      const seed=reserveSeed(101+pass*3465+i,type,people)
      people.push(casting(seed,type))
    }
    assert.equal(distinct(people,a=>[a.outfit,a.lower,a.top,a.pants].join()),capacity,type)
    assert.equal(distinct(people,a=>a.seed),capacity)
  }
}

function between(value,min,max,name){
  assert.ok(value>=min-1e-5&&value<=max+1e-5,name+' '+value+' outside '+min+'..'+max)
}
function inspect(root){
  root.updateMatrixWorld(true)
  root.skeleton.update()
  const bones=root.skeleton.bones
  assert.equal(bones.length,18)
  const g=root.geometry
  assert.ok(g.attributes.position.count<=24576)
  assert.ok(new Set(g.userData.crowdIndices).size<=crowdStride)
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
  const weights=g.attributes.skinWeight
  for(let i=0;i<weights.count;i++)
    assert.equal(weights.array[4*i]+weights.array[4*i+1],255)
  const widths=[]
  for(const height of [2000,428,208,86,28]){
    root.onBeforeRender({domElement:{height}},{userData:{}},
      {position:{x:0,y:1,z:2.3},projectionMatrix:{elements:[0,0,0,0,0,1.5]}})
    const {start,count}=g.drawRange
    assert.ok(count>0&&count%3===0&&start+count<=g.index.count)
    for(const id of g.index.array.subarray(start,start+count))assert.ok(id<weights.count)
    widths.push(count)
  }
  assert.equal(new Set(widths).size,5)
  return (j,y=0)=>new Vector3(0,y,0).applyMatrix4(bones[j].matrixWorld)
}
// All figures use a uniformly scaled 1.737 m bind. Measure *posed* bones in
// this local space so tall and short characters must pass the same checks.
function relaxed(p){
  between(p(9).distanceTo(p(12)),.30,.455,'shoulder span')
  between(p(2,.23).y,1.52,1.8,'crown')
  for(const j of [9,12]){
    between(p(j).distanceTo(p(j+1)),.30,.30,'humerus')
    between(p(j+1).distanceTo(p(j+2)),.25,.25,'forearm')
    between(p(j+2).y,.69,1.11,'idle wrist')
    between(p(j+2,-.16).y,.52,1.07,'relaxed fingers')
    between(Math.abs(p(j+1).x-p(j).x),0,.14,'arm abduction')
  }
  for(const j of [3,6]){
    between(p(j).distanceTo(p(j+1)),.435,.435,'thigh')
    between(p(j+1).distanceTo(p(j+2)),.407,.407,'calf')
  }
}
const scene=new Scene()
const alive=['cal','mara','hiker','raider'].map(id=>survivor({scene},id,0,0))
for(const {root,update} of alive){
  update(2,new Vector3(0,1.62,2.25),true)
  const p=inspect(root)
  relaxed(p)
  assert.ok(root.userData.appearance.npc)
}
assert.equal(distinct(alive,a=>a.root.userData.appearance.face),4)
assert.equal(distinct(alive,a=>wardrobe(a.root.userData.appearance)),4)

const strikes=new Set(),gaits=new Set(),falls=new Set()
for(const {seed,variant} of [...castList(),...castList(7560)]){
  const {root,animate}=createInfected(seed,variant)
  const {appearance:a}=root.userData
  strikes.add(a.strike);gaits.add(a.stride);falls.add(a.collapse)
  const p=inspect(root)
  const reach=()=>Math.max(p(11,-.14).z,p(14,-.14).z)
  for(let i=0;i<10;i++){
    animate(i*.12,0)
    root.skeleton.update()
    relaxed(p)
    between(Math.min(p(5,-.095).y,p(8,-.095).y),-.01,.02,'planted sole')
  }
  let min=1,max=-1
  for(let i=0;i<120;i++){
    animate(1.2+i/60,1.04)
    root.skeleton.update()
    const swing=p(5).z-p(8).z
    min=Math.min(min,swing);max=Math.max(max,swing)
  }
  assert.ok(min<-.14&&max>.14,'alternating strides')
  for(let i=0;i<=100;i++){
    animate(3.2+i/100,0,i/100)
    root.skeleton.update()
    if(i===25&&a.strike==='slam'){
      for(const j of [11,14])between(p(j,-.13).y,1.46,2.14,'raised hand before slam')
    }
    if(i===47){
      between(reach(),.94,1.25,'forward reach on contact')
      if(a.strike==='pounce'){
        between(p(2,.13).y,1.39,1.67,'head height at the top of the lunge')
        const high=Math.max(p(11,-.14).y,p(14,-.14).y)
        between(high,1.37,1.80,'lead hand reaches chest height')
        for(const j of [9,12])between(p(j).distanceTo(p(j+2)),.44,.547,'bent elbow')
      }
    }
    if(i===100)between(reach(),-.05,.5,'wrist recovery')
  }
  for(let i=0;i<=50;i++){
    animate(4.2+i/60,0,0,0,i/50)
    root.skeleton.update()
    assert.ok(root.skeleton.boneMatrices.every(Number.isFinite))
  }
  root.geometry.dispose();root.skeleton.dispose()
}
assert.equal(strikes.size,4)
assert.equal(gaits.size,3)
assert.equal(falls.size,3)
console.log('64 mixed and 192 single-role casts, 48 animated infected and all four survivors passed')
