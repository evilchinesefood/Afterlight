import * as T from 'three'

import {capacity} from './casting.js'

// Each resident actor has a row in a single world-space joint texture.
// The second joint and its weight keep sleeves and skin attached across
// the entire range of motion, including on the inexpensive crowd path.
// Allow the densest combinations of hair, collar linings and gear to
// coexist. A single actor exceeding the slot would undo the entire batch.
export const crowdStride=8960
const joints=18,stride=crowdStride,fields=19
function createBatch(material){
  const layout={position:[3,0],normal:[3,3],color:[3,6],uv:[2,9],wear:[4,11],skinIndex:[2,15],skinWeight:[2,17]}
  const vertices=new Float32Array(capacity*stride*fields)
  const data=new T.InterleavedBuffer(vertices,fields).setUsage(T.DynamicDrawUsage)
  data.onUpload(()=>data.clearUpdateRanges())
  const ib=new T.BufferAttribute(new Uint32Array(capacity*32768),1).setUsage(T.StreamDrawUsage)
  const geo=new T.BufferGeometry().setIndex(ib)
  for(const [name,[size,offset]] of Object.entries(layout))
    geo.setAttribute(name,new T.InterleavedBufferAttribute(data,size,offset))
  geo.setDrawRange(0,0)
  const batch=new T.SkinnedMesh(geo,material)
  batch.name='Infected crowd'
  // Fill the depth buffer before the streets, especially in a close fight.
  batch.renderOrder=-1
  batch.visible=false
  batch.receiveShadow=true
  batch.frustumCulled=false
  batch.boundingSphere=new T.Sphere()
  batch.matrixAutoUpdate=false
  batch.matrixWorldAutoUpdate=false
  // The actor skeletons evaluate poses. Three uploads the completed
  // world-space palette once using the same two-joint shader as individuals.
  const skeleton=new T.Skeleton()
  const poses=new Float32Array(capacity*joints*16)
  skeleton.boneMatrices=poses
  skeleton.boneTexture=new T.DataTexture(poses,4*joints,capacity,T.RGBAFormat,T.FloatType)
  batch.bindMode=T.DetachedBindMode
  batch.bind(skeleton,new T.Matrix4())
  return batch
}

export function batchCrowd(scene,list){
  const slots=Array(capacity).fill(null),remaps=[]
  const unsupported=new WeakSet()
  const joint=new T.Matrix4(),clip=new T.Matrix4(),frustum=new T.Frustum()
  const visible=[]
  const point=new T.Vector3()
  let batch=null,previous=null
  function release({target}){
    slots[slots.indexOf(target)]=null
    target.removeEventListener('removed',release)
  }
  // Copy only the union of the fast LODs once per actor. The immutable
  // High indices and original skin remain available on a preset change.
  function pack(root){
    const g=root.geometry,a=g.attributes,src=g.userData.crowdIndices
    if(unsupported.has(a.position)||root.skeleton.bones.length>joints||!src)return -1
    const slot=slots.indexOf(null)
    if(slot<0)return -1
    const remap=remaps[slot] ||= new Uint32Array(24576)
    if(a.position.count>remap.length){unsupported.add(a.position);return -1}
    remap.fill(0xffffffff,0,a.position.count)
    const data=batch.geometry.attributes.position.data,vertices=data.array
    const p=a.position.array,norm=a.normal.array,rgb=a.color.array
    const uv=a.uv.array,wear=a.wear.array,bone=a.skinIndex.array,weight=a.skinWeight.array
    const base=slot*stride
    let n=0
    for(let i=0;i<src.length;i++){
      const id=src[i]
      if(remap[id]!==0xffffffff)continue
      if(n>=stride){unsupported.add(a.position);return -1}
      const index=base+n++,k=id*3,o=index*fields
      remap[id]=index
      vertices[o]=p[k];vertices[o+1]=p[k+1];vertices[o+2]=p[k+2]
      vertices[o+3]=norm[k];vertices[o+4]=norm[k+1];vertices[o+5]=norm[k+2]
      vertices[o+6]=rgb[k];vertices[o+7]=rgb[k+1];vertices[o+8]=rgb[k+2]
      vertices[o+9]=uv[id*2];vertices[o+10]=uv[id*2+1]
      const j=id*4
      vertices[o+11]=wear[j];vertices[o+12]=wear[j+1]
      vertices[o+13]=wear[j+2];vertices[o+14]=wear[j+3]
      vertices[o+15]=bone[j]+joints*slot;vertices[o+16]=bone[j+1]+joints*slot
      vertices[o+17]=weight[j]/255;vertices[o+18]=weight[j+1]/255
    }
    data.addUpdateRange(base*fields,n*fields);data.needsUpdate=true
    slots[slot]=root
    root.addEventListener('removed',release)
    return slot
  }

  const original=scene.onBeforeRender
  scene.onBeforeRender=function(renderer,scene,camera,target){
    original.call(this,renderer,scene,camera,target)
    if(!camera.layers.isEnabled(0))return
    if(batch)batch.visible=false
    const fast=scene.userData.fast&&list.length<=capacity
    const eye=camera.position,occlusion=scene.userData.occlusion
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    visible.length=0
    let prepared=false,priority=-1,best=Infinity
    for(const z of list){
      const root=z.root
      root.userData.portrait=false
      root.layers.enable(0)
      root.castShadow=!!scene.userData.castActors
      z.offscreen=!root.visible||!frustum.intersectsObject(root)
      if(z.offscreen)continue
      const x=root.position.x-eye.x,dz=root.position.z-eye.z
      // Test the entire animated bounds. A visible extremity or a gap
      // through the wall keeps the actor in the draw and pose stream.
      if(occlusion&&x*x+dz*dz>100&&root.boundingSphere){
        if(!prepared){occlusion.prepare(eye,camera.far);prepared=true}
        const b=root.boundingSphere
        if(occlusion.hidden(x,root.position.y+b.center.y*root.scale.y-eye.y,dz,b.radius*root.scale.y)){
          root.layers.disable(0);z.offscreen=true
          continue
        }
      }
      // On Adaptive, give one face at conversation distance the complete
      // rig. Keep its live eyelids and lip motion out of the static stream.
      if(fast&&scene.userData.portraits&&z.hp>0){
        const height=root.userData.appearance.height
        point.copy(root.position);point.y+=height*.87
        point.applyMatrix4(camera.matrixWorldInverse)
        const d=-point.z,proj=camera.projectionMatrix.elements
        const keep=root===previous
        if(d>0&&d<(keep?3.6:3.2)&&Math.abs(point.x*proj[0])<d*.88&&Math.abs(point.y*proj[5])<d&&
           renderer.domElement.height*proj[5]*height>(keep?580:680)*d){
          const score=(d+Math.abs(point.x)*.63)*(keep?.78:1)
          if(score<best){priority=visible.length;best=score}
        }
      }
      if(fast)visible.push(root)
    }
    previous=priority<0?null:visible.splice(priority,1)[0]
    if(previous){
      previous.userData.portrait=true
      previous.skeleton.update()
      previous.onBeforeRender(renderer,scene,camera)
    }
    if(!visible.length)return
    if(!batch){
      batch=createBatch(visible[0].material)
      scene.add(batch)
    }
    visible.sort((a,b)=>a.position.distanceToSquared(eye)-b.position.distanceToSquared(eye))
    const ib=batch.geometry.index,indices=ib.array,poses=batch.skeleton.boneMatrices
    let dst=0
    for(const root of visible){
      root.skeleton.update()
      root.onBeforeRender(renderer,scene,camera)
      let slot=slots.indexOf(root)
      if(slot<0)slot=pack(root)
      if(slot<0)return
      const g=root.geometry,{start,count}=g.drawRange
      if(dst+count>indices.length)return
      const bones=root.skeleton.boneMatrices
      for(let j=0;j<root.skeleton.bones.length*16;j+=16){
        joint.fromArray(bones,j).premultiply(root.matrixWorld).toArray(poses,slot*joints*16+j)
      }
      const src=g.index.array,remap=remaps[slot]
      for(let end=start+count,i=start;i<end;i++)indices[dst++]=remap[src[i]]
    }
    // Only suppress native draws after the entire stream fits. Any
    // overflow falls back atomically, so an actor can never go missing.
    if(!dst)return
    for(const root of visible)root.layers.disable(0)
    batch.geometry.setDrawRange(0,dst)
    batch.boundingSphere.center.copy(visible[0].position)
    ib.clearUpdateRanges();ib.addUpdateRange(0,dst);ib.needsUpdate=true
    batch.visible=true
  }
}
