import assert from 'node:assert/strict'
import * as T from 'three'
import {batchCrowd} from '../src/crowd.js'
import {createInfected} from '../src/infected.js'

const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,16/9,.046,56)
const renderer={domElement:{height:396}}
camera.position.set(0,1.62,10)
camera.updateMatrixWorld()
scene.userData.fast=true
let calls=0
scene.onBeforeRender=function(r,s,c){
  assert.equal(this,scene)
  assert.equal(r,renderer)
  assert.equal(s,scene)
  assert.equal(c,camera)
  calls++
}
const list=['walker','siren','stalker','brute'].map((type,i)=>{
  const actor=createInfected(120+i,type)
  actor.root.position.set(i-1.5,0,[7,4,0,-12][i])
  actor.root.rotation.y=i*.81
  scene.add(actor.root)
  return actor
})
batchCrowd(scene,list)

function draw(mask){
  const before=calls
  camera.layers.mask=mask
  scene.updateMatrixWorld()
  scene.onBeforeRender(renderer,scene,camera)
  assert.equal(calls,before+1)
  return scene.getObjectByName('Infected crowd')
}

// Compare every submitted corner to the original sixteen-joint skinning
// math. Preserve face order within an actor, including the eye UV mask.
const point=new T.Vector3(),normal=new T.Vector3(),matrix=new T.Matrix4()
const expectedPoint=new T.Vector3(),expectedNormal=new T.Vector3()
for(let frame=0;frame<3;frame++){
  for(const actor of list)actor.animate(.1+frame/8,1.6,.3,.4,0,.15)
  const batch=draw(frame?1:3)
  assert.ok(batch.visible&&batch.receiveShadow)
  assert.equal(batch.renderOrder,-1)
  const g=batch.geometry,b=g.attributes
  let i=0
  for(const {root} of list){
    assert.equal(root.material,batch.material)
    assert.ok(!root.layers.test(camera.layers))
    const {start,count}=root.geometry.drawRange,a=root.geometry.attributes
    assert.ok(count>0)
    for(let k=start;k<start+count;k++){
      const src=root.geometry.index.array[k],dst=g.index.array[i++]
      matrix.fromArray(root.skeleton.boneMatrices,16*a.skinIndex.getX(src)).premultiply(root.matrixWorld)
      expectedPoint.fromBufferAttribute(a.position,src).applyMatrix4(matrix)
      expectedNormal.fromBufferAttribute(a.normal,src).transformDirection(matrix)
      point.fromBufferAttribute(b.position,dst)
      normal.fromBufferAttribute(b.normal,dst).normalize()
      matrix.fromArray(batch.skeleton.boneMatrices,16*b.skinIndex.getX(dst))
      point.applyMatrix4(matrix)
      normal.transformDirection(matrix)
      assert.ok(point.distanceTo(expectedPoint)<1e-5)
      assert.ok(normal.distanceTo(expectedNormal)<1e-5)
      for(const key of ['color','uv','stain']){
        for(let c=0;c<a[key].itemSize;c++)
          assert.equal(a[key].getComponent(src,c),b[key].getComponent(dst,c))
      }
    }
  }
  assert.equal(g.drawRange.count,i)
  // A camera on just the static layer must skip the crowd on each bake.
  const version=g.index.version
  assert.ok(!draw(2).layers.test(camera.layers))
  assert.equal(g.index.version,version)
}

// The same list and scene survive resets. No previous actor can leak
// into the next frame. High must return every rig to its normal layer.
const cast=list.splice(0)
for(const {root} of cast)scene.remove(root)
assert.ok(!draw(1).visible)
for(const actor of cast){
  list.push(actor)
  scene.add(actor.root)
}
assert.ok(draw(3).visible)
scene.userData.fast=false
assert.ok(!draw(3).visible)
assert.ok(list.every(({root})=>root.layers.isEnabled(0)))

// A model too large for the remap table must fall back as a group.
scene.userData.fast=true
const {root}=list.at(-1)
scene.remove(root)
const position=root.geometry.attributes.position
const oversized=new T.Float32BufferAttribute(new Float32Array(9000*3),3)
oversized.array.set(position.array)
root.geometry.setAttribute('position',oversized)
scene.add(root)
assert.ok(!draw(3).visible)
assert.ok(list.every(({root})=>root.layers.isEnabled(0)))
root.geometry.setAttribute('position',position)
assert.ok(draw(3).visible)
// Occupy every slot, then overflow the pool. Removing one of the original
// actors allows the extra actor to take that slot on the following draw.
while(list.length<17){
  const actor=createInfected(420+list.length)
  actor.root.position.z=-3
  scene.add(actor.root)
  list.push(actor)
}
assert.ok(draw(3).visible)
const extra=createInfected(99,'siren')
list.push(extra)
scene.add(extra.root)
assert.ok(!draw(3).visible)
assert.ok(list.every(({root})=>root.layers.isEnabled(0)))
scene.remove(list.shift().root)
assert.ok(draw(3).visible)
assert.ok(!extra.root.layers.isEnabled(0))
assert.equal(scene.children.filter(o=>o.name==='Infected crowd').length,1)
console.log('Crowd animation, materials, layers, reset and capacity fallback checks passed')
