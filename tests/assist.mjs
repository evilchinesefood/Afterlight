// Test the exact binary distributed with the game, including a moving
// two-joint actor, so layout changes cannot silently break the JS bridge.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolution} from '../src/quality.js'
import {crowdStride} from '../src/crowd.js'
import {capacity} from '../src/casting.js'

const binary=readFileSync(new URL('../public/assist.wasm',import.meta.url))
const {instance}=await WebAssembly.instantiate(binary)
const e=instance.exports,heap=e.memory.buffer
assert.ok(e.maxPoints()>=crowdStride*capacity)
const sample=resolution(true)
for(const [w,h] of [[1280,720],[5760,1440],[440,812],[1920,1080],[264,208]]){
  const r=sample('cpu',w,h,1.5,0,false)
  assert.ok(Math.round(w*r)*Math.round(h*r)<=e.maxPixels())
}

const a=new Uint32Array(heap,e.camera()),b=new Float32Array(heap,e.camera())
const u=new Uint32Array(heap,e.stream()),v=new Float32Array(heap,e.stream())
const w=32,h=32,mid=16*w+16
const image=new Uint32Array(heap,e.buffer(),w*h)
const depth=new Float32Array(heap,e.depth(),w*h)
const identity=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]
let ptr=e.__heap_base.value
function allocate(Type,n){
  const data=new Type(heap,ptr,n)
  ptr=(ptr+data.byteLength+15)&-16
  return data
}
function map(tint){
  const table=allocate(Uint32Array,16),data=allocate(Uint32Array,96)
  table[0]=table[1]=8;data.fill(tint)
  assert.ok(e.pyramid(table.byteOffset,data.byteOffset)<=ptr)
  return table.byteOffset
}
a[0]=w;a[1]=h
b[2]=b[3]=.5;b.set(identity,4)
b.fill(1,20,28);b[40]=.1;b[41]=50
const points=allocate(Float32Array,9)
points.set([-1,-1,-2, 1,-1,-2, 0,1,-2])
u[2]=3;u[4]=points.byteOffset
u[15]=3;v.set([1,0,0,1],20);v.set(identity,24)
e.begin();e.mesh()
assert.equal(depth[mid],.5)
assert.equal(image[mid],0xff0000ff)
assert.equal(depth[0],0)
// Far geometry and a back face may not colour the foreground.
u[19]=1;v[38]=-1;v.set([0,1,0,1],20)
e.mesh()
assert.equal(image[mid],0xff0000ff)
u[14]=1;v[38]=1;e.mesh()
assert.equal(image[mid],0xff0000ff)
u[14]=0;e.mesh()
assert.equal(image[mid],0xff00ff00)
// A triangle straddling the near clip plane should not disappear.
e.begin()
v[38]=0;points[8]=.35;e.mesh()
assert.ok(depth[mid]>0&&depth.every(x=>Number.isFinite(x)&&x>=0&&x<=10))
// The window sign has one map for diffuse colour and illumination.
u[19]=0;u[15]=1;u[16]=map(0xffeeeeee)
const uv=allocate(Float32Array,6)
u[6]=uv.byteOffset;v.set([0,0,0,1],20)
v.set([0,.6,0],44)
points[8]=-2
e.begin();e.mesh()
assert.ok((image[mid]>>>8&255)>160&&(image[mid]&255)===0)
v.fill(0,44,47)
// Two 16-bit index orderings, two joints, one blend, an opaque injury map.
const bones=allocate(Float32Array,32),actor=allocate(Float32Array,3*19)
bones.set(identity);bones.set(identity,16)
const index=allocate(Uint16Array,6)
index.set([2,1,0,0,1,2])
u[0]=index.byteOffset;u[1]=3;u[3]=1
u[4]=actor.byteOffset;u[5]=u[4]+12;u[6]=u[4]+36
u[8]=u[4]+44;u[9]=bones.byteOffset;u[10]=u[4]+60;u[11]=u[4]+68
u[12]=19;u[15]=2;u[16]=map(0xff1111dd);u[17]=map(0xffdd1111)
v.set([1,1,1,1],20)
points[8]=-2
for(let i=0;i<3;i++){
  actor.set(points.subarray(3*i,3*i+3),19*i)
  actor.set([0,0,1, 1,1,1, .5,.5, .5,.5,1,0, 0,1,.5,.5],19*i+3)
}
e.begin();e.mesh()
assert.equal(depth[mid],.5)
assert.ok((image[mid]>>>16&255)>200&&(image[mid]&255)<30)
bones[28]=3
e.begin();e.mesh()
assert.equal(depth[mid],0)
assert.ok(depth[mid+11]>0)
u[1]=0;e.begin();e.mesh()
assert.ok(depth.every(q=>q===0))
console.log('CPU assist passed clipping, depth, culling, atlas, two-joint motion and buffer limits')
