// Compare visibility with a full scan while moving, turning, switching
// graphics presets, collecting, breaking, restoring and crossing districts.
// This is an isolated geometry regression. Game FPS uses potato.mjs.
import * as T from 'three'
import assert from 'node:assert/strict'
import {scenery} from '../src/scenery.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,16/9,.05,160)
camera.layers.enable(1)
const renderer={domElement:{height:720},shadowMap:{needsUpdate:false}}
const mat=new T.MeshLambertMaterial()
const layer=scenery({scene},'test street',mat)
let seed=314703
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const geo=new T.BoxGeometry(.64,.94,.72,2,2,2)
const mid=new T.BoxGeometry(.64,.94,.72)
const far=new T.BoxGeometry(.5,.86,.62)
const props=[]
for(let i=0;i<1800;i++){
 const near=i%5===0?0:3+r()*9,range=8+r()*66
 const model=i%3===0?{geo:far}:i%3===1?{geo,far}:{geo,mid,far}
 const options={near,range,mid:9+r()*15,small:i%19?range*.78:0,scale:.63+r(),owner:{}}
 const x=(r()-.5)*184,z=(r()-.5)*184
 const p=layer.place(model,x,.47,z,r()*6.28,options)
 props.push({p,level:-1})
}
const mesh=layer.bake(),frustum=new T.Frustum(),clip=new T.Matrix4()
const eyes=[216,288,396,720,1080,1440]
const setView=i=>{
 camera.position.set(34*Math.sin(i*.017),1.63+.13*Math.sin(i*.18),39*Math.cos(i*.015))
 if(i%199===5)camera.position.set(112,1.5,45)
 camera.rotation.set(-.18*Math.cos(i*.08),i*.046,0,'YXZ')
 renderer.domElement.height=eyes[Math.floor(i/41)%eyes.length]
 scene.userData.software=i%233<146
 scene.userData.fast=i%179<132
 camera.fov=i%307<100?41:72
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 scene.onBeforeRender(renderer,scene,camera)
}
let transitions=0
const selections=[0,0,0,0]
for(let i=0;i<1100;i++){
 for(let j=0;j<5;j++){
   const p=props[Math.floor(r()*props.length)].p
   const key=j%2?'gone':'taken'
   p.owner[key]=!p.owner[key]
 }
 setView(i)
 frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const {fast,software}=scene.userData
 const scale=Math.min(1.65,renderer.domElement.height*camera.projectionMatrix.elements[5]/1080)*(fast?(software?.69:.92):1)
 const k=(fast&&software?.84:1)*scale
 let count=0
 for(const q of props){
   const {p,level}=q,{sphere,owner}=p
   const d=sphere.center.distanceTo(camera.position)
   let next=-1
   if(!owner.gone&&!owner.taken&&d<p.range&&frustum.intersectsSphere(sphere)){
     if(p.hero&&d<k*p.near*(level===2?1.13:1))next=2
     else if(p.parts.length>1&&d<k*p.mid*(level>=1?1.12:1))next=1
     else if(!p.small||d<scale*p.small*(level===0?1.13:1))next=0
   }
   if(next!==level)transitions++
   selections[next+1]++
   if(next===0||next===1)count+=p.parts[next].length
   assert.equal(p.last,next)
   assert.equal(!!p.hero?.parent,next===2)
   q.level=next
 }
 assert.equal(mesh.geometry.drawRange.count,count)
 if(i%37===0){
   const live=mesh.geometry.index
   mesh.onBeforeShadow(renderer,scene,camera,camera)
   let n=0
   for(const {p} of props){
     if(p.owner.gone||p.owner.taken||!frustum.intersectsSphere(p.sphere))continue
     n+=p.parts[p.last===2&&p.parts.length>1?1:0].length
   }
   assert.equal(mesh.geometry.drawRange.count,n)
   mesh.onAfterShadow()
   assert.equal(mesh.geometry.index,live)
   assert.equal(mesh.geometry.drawRange.count,count)
 }
}
assert.ok(selections.every(n=>n>0)&&transitions>1100,'Exercise absent, near, middle and far selections')
console.log('Street visibility, near meshes, owner changes, shadow indices and restores passed',{selections,transitions})
if(process.env.TIMING){
 for(let pass=0;pass<6;pass++){
   const start=performance.now()
   for(let i=0;i<5000;i++)setView(i)
   console.log(((performance.now()-start)*.2).toFixed(1),'µs per view')
 }
}
