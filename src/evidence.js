import * as T from 'three'
import {hash} from './grid'

// Collision edits are permanent. Keep a small, independent visual history
// too, so a save retains splinters and marks after the short FX pool expires.
export function evidence(ctx){
 const model=new T.Object3D(),tint=new T.Color()
 const chips=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),520)
 chips.count=0;chips.frustumCulled=false;chips.visible=false
 chips.receiveShadow=true;chips.instanceMatrix.setUsage(T.DynamicDrawUsage)
 ctx.scene.add(chips)
 const ids=new WeakMap(ctx.boxes.map((b,i)=>[b,i]))
 let lastX=1e4,lastZ=1e4,dirty=true
 function remember(d,b,p,broken,kind){
   const id=ids.get(b)
   if(id===undefined||p.y>10||!broken&&kind==='glass')return
   if(broken){
     d.scars=d.scars.filter(s=>s.id!==id)
   }else if(d.scars.length>=96){
     const i=d.scars.findIndex(s=>!s.broken)
     if(i!==-1)d.scars.splice(i,1)
   }
   const dx=Math.min(Math.abs(p.x-b.min.x),Math.abs(p.x-b.max.x))
   const dz=Math.min(Math.abs(p.z-b.min.z),Math.abs(p.z-b.max.z))
   d.scars.push({id,x:p.x,y:p.y,z:p.z,broken,kind,axis:dx<dz?0:1})
   if(d.scars.length>192)d.scars.shift()
   dirty=true
 }
 function place(x,y,z,w,h,depth,turn,roll,color){
   model.position.set(x,y,z);model.scale.set(w,h,depth);model.rotation.set(0,turn,roll)
   model.updateMatrix()
   chips.setMatrixAt(chips.count,model.matrix)
   chips.setColorAt(chips.count++,tint.set(color))
 }
 function show(d,p){
   if(!dirty&&(lastX-p.x)**2+(lastZ-p.z)**2<6.25)return
   dirty=false;lastX=p.x;lastZ=p.z;chips.count=0
   for(let i=d.scars.length-1;i>=0&&chips.count<500;i--){
     const s=d.scars[i],b=ctx.boxes[s.id]
     if(!b||s.broken!==b.gone||(s.x-p.x)**2+(s.z-p.z)**2>29*29)continue
     if(!s.broken){
       const x=s.axis===0
       place(s.x,s.y,s.z,.061,.052,.025,x?Math.PI/2:0,s.x+s.y,0x15110e)
       continue
     }
     let k=0
     const u=()=>hash(s.id,++k)/4294967296
     const wood=['door','wood','barricade'].includes(s.kind),glass=s.kind==='glass'
     const centerX=(b.min.x+b.max.x)*.5,centerZ=(b.min.z+b.max.z)*.5
     for(let j=0;j<14;j++){
       const size=(.04+u()*.25)*(glass?.61:1)
       const c=glass?[0x799ea5,0xb9e0ce,0x78949a]:wood?[0x58402b,0x93684b,0xba8d5d]:[0x756e60,0x514b40,0x948978]
       place(centerX+u()*2.3-1.15,glass?.059:.074,centerZ+u()*2.3-1.15,size*(wood?2:1),
         glass?.012:.038+u()*.104,wood?.065:size*.81,6.28*u(),(u()-.5)*.51,c[j%3])
     }
   }
   chips.visible=chips.count>0
   if(chips.visible){
     for(const a of [chips.instanceMatrix,chips.instanceColor]){
       a.clearUpdateRanges();a.addUpdateRange(0,chips.count*a.itemSize);a.needsUpdate=true
     }
   }
 }
 return {show,remember,invalidate(){dirty=true}}
}
