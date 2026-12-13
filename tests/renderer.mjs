import {makeOcclusion} from '../src/occlusion.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import {resolution} from '../src/quality.js'
import './cast-fixture.mjs'
import {createInfected} from '../src/infected.js'
import {visibleFaces} from '../src/visibility.js'

// A sustained slowdown must lower the actual pixel count even at 4K.
// Tab suspension, a single missed frame and cheap cached frames must not
// trigger costly render target reallocations.
for(const software of [true,false]){
 const sample=resolution(software)
 function pixels(n=1,dt=0,cached=false){
   let ratio
   for(let i=0;i<n;i++)ratio=sample('auto',3840,2160,2,dt,cached)
   return Math.round(3840*ratio)
 }
 const initial=pixels()
 assert.equal(pixels(1,.1),initial)
 assert.equal(pixels(25,1/60),initial)
 assert.equal(pixels(10,1),initial)
 const floor=pixels(150,1/30)
 assert.ok(floor<initial)
 assert.equal(pixels(300,1/60,true),floor)
 assert.ok(pixels(300,1/60)>floor)
 assert.equal(sample('high',1920,1080,2,0,false),1.5)
 assert.equal(sample('low',1280,720,1,0,false),.55)
}

// One face toward the camera, one behind the camera, and the reverse face
// of the first panel. The reverse face still needs to cast a shadow.
const g=new T.BufferGeometry()
g.setAttribute('position',new T.Float32BufferAttribute([
 -1,-1,-4, 1,-1,-4, 1,1,-4, -1,1,-4,
 -1,-1,4, 1,-1,4, 1,1,4, -1,1,4
],3))
g.setIndex([0,1,2,0,2,3,4,7,6,4,6,5,0,3,2,0,2,1])
const original=g.index
const mesh=new T.Mesh(g,new T.MeshLambertMaterial())
mesh.castShadow=true
const update=visibleFaces(mesh,0)
const camera=new T.PerspectiveCamera(72,16/9,.046,56)
const visible=()=>Array.from(g.index.array.slice(0,g.drawRange.count))
const front=[0,1,2,0,2,3]
update(camera,396,true,true)
assert.deepEqual(visible(),front)
const version=g.index.version
camera.position.x=.02
update(camera,396,true,true)
assert.equal(g.index.version,version)
const light=new T.OrthographicCamera(-5,5,5,-5,.5,40)
light.position.z=12
light.updateMatrixWorld()
mesh.onBeforeShadow({getRenderTarget:()=>({width:1024})},mesh,camera,light)
assert.deepEqual(visible(),[4,7,6,4,6,5,0,3,2,0,2,1])
mesh.onAfterShadow()
assert.deepEqual(visible(),front)
original.array.fill(0,0,6)
original.needsUpdate=true
update(camera,396,true,true)
assert.ok(visible().every(i=>i===0))
original.array.set(front)
original.needsUpdate=true
update(camera,396,true,true)
assert.deepEqual(visible(),front)
update(camera,396,true,false)
assert.equal(g.drawRange.count,0)
camera.rotation.y=Math.PI
update(camera,396,true,true)
assert.deepEqual(visible(),[4,7,6,4,6,5])
console.log('Resolution, camera visibility, shadow and breakable checks passed')

// A narrow reveal on a building is subpixel when viewed almost edge-on.
// A lateral step makes it visible. The detailed preset keeps the original.
camera.rotation.set(0,0,0)
camera.position.set(0,0,0)
const reveal=new T.BufferGeometry()
reveal.setAttribute('position',new T.Float32BufferAttribute([
 .003,-.16,-20, .003,.16,-20, .003,-.16,-20.5
],3))
reveal.setIndex([0,1,2])
const edge=visibleFaces(new T.Mesh(reveal,new T.MeshLambertMaterial()),0)
edge(camera,396,true,true)
assert.equal(reveal.drawRange.count,0)
edge(camera,396,false,true)
assert.equal(reveal.drawRange.count,3)
camera.position.x=-2
edge(camera,396,true,true)
assert.equal(reveal.drawRange.count,3)

// Large glass batches include both sides and span multiple blocks. Turning
// around swaps the visible building. A broken pane stays gone after a turn.
const panes=new T.BufferGeometry()
const vertices=[],indices=[]
for(let side=0;side<2;side++){
  for(let i=0;i<48;i++){
    const x=(i%8)-4,y=Math.floor(i/8)-3,z=side?10:-10,base=vertices.length/3
    vertices.push(x,y,z,x+1,y,z,x+1,y+1,z,x,y+1,z)
    indices.push(base,base+1,base+2,base,base+2,base+3)
  }
}
panes.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
panes.setIndex(indices)
const source=panes.index
const glazing=visibleFaces(new T.Mesh(panes,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true})),0)
const half=indices.length/2
const glass=()=>Array.from(panes.index.array.slice(0,panes.drawRange.count))
camera.position.set(0,0,0)
glazing(camera,396,true,true)
assert.deepEqual(glass(),indices.slice(0,half))
source.array.fill(0,0,6)
source.needsUpdate=true
camera.rotation.y=Math.PI
glazing(camera,396,true,true)
assert.deepEqual(glass(),indices.slice(half))
camera.rotation.y=0
glazing(camera,396,true,true)
assert.deepEqual(glass(),Array.from(source.array.slice(0,half)))
console.log('Subpixel surface and double-sided glass checks passed')

// The dynamic skin draw range must never overwrite immutable High indices.
// Exercise both sides of each animated model while changing distance.
for(const [i,type] of ['walker','siren','stalker','brute'].entries()){
  const {root,animate}=createInfected(300+i,type)
  const renderer={domElement:{height:396}}
  const scene={userData:{fast:false}}
  const geo=root.geometry
  camera.position.set(0,1.62,1.1)
  root.onBeforeRender(renderer,scene,camera)
  const original=geo.index.array.slice(0,geo.drawRange.count)
  scene.userData.fast=true
  for(let frame=0;frame<15;frame++){
    const distance=[1.5,6,12,22,4][frame%5]
    camera.position.set(0,1.62,distance)
    animate(frame/15,1.5,.2,.3)
    root.skeleton.update()
    root.rotation.y=frame*.68
    root.updateMatrixWorld()
    root.onBeforeRender(renderer,scene,camera)
    const {start,count}=geo.drawRange
    assert.ok(start>=original.length&&count>0&&count<original.length&&count%3===0)
    assert.ok(start+count<=geo.index.count)
    for(const j of geo.index.array.subarray(start,start+count)){
      assert.ok(j<geo.attributes.position.count)
      const w=geo.attributes.skinWeight
      assert.ok(Math.abs(w.getX(j)+w.getY(j)-1)<.00001)
    }
  }
  scene.userData.fast=false
  camera.position.z=1
  root.onBeforeRender(renderer,scene,camera)
  assert.equal(geo.drawRange.start,0)
  assert.deepEqual(geo.index.array.slice(0,geo.drawRange.count),original)
  root.skeleton.dispose()
  geo.dispose()
}
console.log('Infected LOD, skin index and quality switch checks passed')

await import('./crowd.mjs')

// The same city index list may serve a slightly displaced eye. A region
// can disappear only if every ray between the two volumes hits masonry.
{
 const permanent=new T.Box3(new T.Vector3(-5,0,-5.4),new T.Vector3(5,3.88,-5))
 permanent.occluder=true
 const eye=new T.Vector3(0,1.65,0)
 const wall=makeOcclusion([permanent])
 wall.prepare(eye,56)
 assert.equal(wall.hidden(0,0,-10,.5),true)
 assert.equal(wall.hidden(-9,0,-10,2),false)
 assert.equal(wall.hidden(0,0,-4.9,.4),false)
 assert.equal(wall.hidden(0,0,10,.2),false)
 assert.equal(wall.hidden(0,0,-10,3.1),false)
 const gap=makeOcclusion([{...permanent,initial:70},{...permanent,occluder:false}])
 gap.prepare(eye,56)
 assert.equal(gap.hidden(0,0,-10,.5),false)
 const door={...permanent,initial:30,shutter:true}
 const moving=makeOcclusion([door])
 moving.prepare(eye,56)
 assert.equal(moving.hidden(0,0,-10,.5),true)
 door.gone=true
 moving.invalidate();moving.prepare(eye,56)
 assert.equal(moving.hidden(0,0,-10,.5),false)
 const panel=new Float32Array([-6,.9,-10, 6,.9,-10, 6,2.8,-10, -6,2.8,-10])
 const quad=[0,1,2,2,3,0]
 assert.equal(wall.hiddenFace(0,0,-10,panel,quad,0,6),true)
 assert.equal(gap.hiddenFace(0,0,-10,panel,quad,0,6),false)
 // One visible corner is sufficient to keep the entire panel.
 panel[9]=-11
 assert.equal(wall.hiddenFace(0,0,-10,panel,quad,0,6),false)
 const overhang=permanent.clone()
 overhang.occluder=true
 overhang.min.y=3.87;overhang.max.y=13
 const joined=makeOcclusion([permanent,overhang])
 joined.prepare(eye,56)
 panel[9]=-6;panel[7]=8
 assert.equal(joined.hiddenFace(0,0,-10,panel,quad,0,6),true)
 assert.equal(permanent.max.y,3.88,'collision bounds remain intact')
 // Check all four directions with a deterministic sweep from either
 // side of the wall. Include diagonal views and slopes near the edges.
 const ray=new T.Ray(),point=new T.Vector3(),hit=new T.Vector3()
 let hidden=0
 for(let turn=0;turn<4;turn++){
   const m=new T.Matrix4().makeRotationY(Math.PI*.5*turn)
   const block=permanent.clone().applyMatrix4(m)
   block.occluder=true
   const test=makeOcclusion([block])
   for(let i=0;i<240;i++){
     eye.set(7*Math.sin(i*.7),.5+2.5*Math.cos(i*.37),3*Math.cos(i*.54)).applyMatrix4(m)
     test.prepare(eye,56)
     const target=new T.Vector3(11*Math.sin(i*.32),2+4*Math.sin(i),-9-3*Math.sin(i*.92)).applyMatrix4(m)
     const delta=target.clone().sub(eye),r=.06+(i%12)*.067
     if(!test.hidden(delta.x,delta.y,delta.z,r))continue
     hidden++
     for(let a=0;a<8;a++)for(let b=0;b<8;b++){
       ray.origin.set(a&1?.4:-.4,a&2?.4:-.4,a&4?.4:-.4).add(eye)
       point.set(b&1?r:-r,b&2?r:-r,b&4?r:-r).setLength(r).add(target)
       ray.lookAt(point)
       assert.ok(ray.intersectBox(block,hit))
       assert.ok(hit.distanceToSquared(ray.origin)<point.distanceToSquared(ray.origin))
     }
   }
 }
 assert.ok(hidden>70)
}
