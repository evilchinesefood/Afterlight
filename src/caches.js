import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {newCaches,weapons} from './arsenal.js'
import {texture} from './world'

const colors={1:'#ffad4c',2:'#74daca',fuse:'#ffb315',supply:'#ebd2a5',med:'#ff6861',relay:'#ffb315'}
for(const a of newCaches)colors[a.type]=a.color
const labels={fuse:'Radio fuse',supply:'Supplies',med:'Medkit',relay:'Activate relay'}
const title=t=>weapons[t]?.name??labels[t]
const kinds=[1,2,3,4,5,'fuse','supply','med']

// Each cell covers the lid and both long sides of a case. Guard bands
// keep neighboring tiles from leaking through the mip chain at a distance.
function caseAtlas(){
 let seed=908
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 return texture(768,g=>{
   for(const [n,t] of kinds.entries()){
     g.save();g.translate(n%3*256,Math.floor(n/3)*256)
     const color=colors[t]
     const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
     rect(0,0,256,256,'#171b1d')
     const grad=g.createLinearGradient(0,13,11,228)
     grad.addColorStop(0,'#696e61');grad.addColorStop(.5,'#3c453f');grad.addColorStop(1,'#202724')
     rect(10,15,236,226,grad)
     rect(48,39,160,166,'#1c2524')
     rect(49,41,158,5,color)
     rect(46,91,164,68,color)
     g.textAlign='center'
     g.font='bold 20px monospace'
     g.fillStyle='#dedaca';g.fillText(typeof t==='number'?'GH   //   0'+(t+1):'GH   //   AID',128,78,145)
     g.font='900 37px sans-serif'
     g.fillStyle='#101914';g.fillText(title(t).toUpperCase(),128,138,145)
     g.font='bold 17px monospace'
     g.fillStyle=color;g.fillText(weapons[t]?.role.toUpperCase()||'GREYHAVEN',128,187,144)
     for(const x of [18,215]){
       rect(x,5,23,246,'#111717');rect(x+3,6,17,244,'#303c3e')
       for(let i=0;i<4;i++)rect(x+4,52+i*39,14,14,'#0a1314')
       rect(x+5,121,12,30,color)
     }
     for(let i=0;i<12;i++)rect(54+i*12,216,6,12,i%3?'#121817':color)
     for(let i=0;i<4900;i++){
       g.globalAlpha=random()*.3
       rect(random()*256,random()*256,1+random()*3,1+random()*3,random()<.35?'#fff':'#050905')
     }
     g.restore()
   }
 })
}
function caseMesh(count){
 const base=new T.BoxGeometry(1.18,.65,.78).translate(0,.33,0),parts=[base]
 // The short ends use solid ribbing rather than squeezing the type.
 for(let i=0;i<8;i++)base.attributes.uv.setX(i,i%2?.17:.015)
 function trim(x,y,z,w,h,d){
   const b=new T.BoxGeometry(w,h,d).translate(x,y,z)
   const uv=b.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setX(i,.073+uv.getX(i)*.088)
   parts.push(b)
 }
 for(const x of [-.477,.477]){
   trim(x,.33,0,.111,.685,.811)
   trim(x,.45,0,.132,.125,.836)
 }
 trim(0,.669,0,.41,.034,.065)
 const geo=mergeGeometries(parts)
 const tile=new T.InstancedBufferAttribute(new Float32Array(count*2),2)
 geo.setAttribute('caseTile',tile.setUsage(T.DynamicDrawUsage))
 const tex=caseAtlas()
 const mat=new T.MeshLambertMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.3})
 mat.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec2 caseTile;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vMapUv = (caseTile + .026 + vMapUv * .948) / 3.;
      vEmissiveMapUv = vMapUv;
   `)
 }
 return {geo,mat,tile}
}
export function caches(ctx){
 const items=[]
 function add({x,z,type}){
   const body=new T.Matrix4().makeRotationY(x>0?-Math.PI/2:Math.PI/2).setPosition(x,.055,z)
   items.push({x,z,title:title(type),type,taken:false,d:0,body,
     tint:new T.Color(colors[type]).multiplyScalar(2.6),cell:kinds.indexOf(type),
     bounds:new T.Sphere(new T.Vector3(x,.74,z),type==='relay'?1.38:1.14)})
 }
 for(const site of ctx.sites)add(site)
 for(const [x,z,type] of [[-6.42,13,'supply'],[6.6,-25,'supply'],[-6.3,-43,'med'],[6.4,-57,'supply'],[-3,-82,'supply'],[11,-101,'med'],[17,-108,'supply'],[14,-105,'relay']])add({x,z,type})
 for(const a of newCaches)add(a)
 const {geo,mat,tile}=caseMesh(items.length)
 function batch(geometry,material){
   const mesh=new T.InstancedMesh(geometry,material,items.length)
   mesh.count=0;mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   ctx.scene.add(mesh)
   return mesh
 }
 const bodies=batch(geo,mat),shades=batch(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),ctx.shade)
 const gems=batch(new T.OctahedronGeometry(.098),new T.MeshBasicMaterial())
 gems.setColorAt(0,new T.Color())
 const matrix=new T.Matrix4(),shadow=new T.Matrix4(),frustum=new T.Frustum()
 let lastCount=-1
 const previous=[]
 function present(camera,time){
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   matrix.makeRotationY(time*1.6)
   const bob=Math.sin(time*3.5)*.067
   let changed=false,count=0,crates=0
   for(const a of items){
     if(a.taken||a.d>=29||!frustum.intersectsSphere(a.bounds))continue
     const relay=a.type==='relay'
     if(previous[count]!==a){
       changed=true;previous[count]=a
     }
     gems.setMatrixAt(count,matrix.setPosition(a.x,(relay?1.915:1.075)+bob,a.z))
     if(changed){
       gems.setColorAt(count,a.tint)
       if(!relay){
         bodies.setMatrixAt(crates,a.body)
         shades.setMatrixAt(crates,shadow.setPosition(a.x,.066,a.z))
         tile.setXY(crates,a.cell%3,2-Math.floor(a.cell/3))
       }
     }
     count++;if(!relay)crates++
   }
   if(changed||count!==lastCount){
     lastCount=previous.length=count
     bodies.count=shades.count=crates;gems.count=count
     bodies.visible=shades.visible=!!crates;gems.visible=!!count
     bodies.instanceMatrix.needsUpdate=shades.instanceMatrix.needsUpdate=tile.needsUpdate=gems.instanceColor.needsUpdate=true
   }
   if(count)gems.instanceMatrix.needsUpdate=true
 }
 return {items,present,update(t,p){
   for(const a of items)a.d=Math.hypot(a.x-p.x,a.z-p.z)
 },reset(){for(const a of items)a.taken=false}}
}
