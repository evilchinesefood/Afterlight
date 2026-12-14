import * as T from 'three'

// Each sheet owns a single draw of the visible low and middle distance
// objects. The high mesh stays in local coordinates, shared by all copies.
// Separate shadow indices let offscreen props cast onto the street without
// submitting their chrome, labels, bolts or dashboard to the shadow map.
const layers=new WeakMap()
// Precompute the plane of each face once per source mesh. Even when a
// model appears dozens of times its planes are shared in local space.
// The .12 m guard band covers eye motion between index refreshes.
function planesFor(g,memo){
 if(g.index.count<120)return null
 if(memo.has(g))return memo.get(g)
 const idx=g.index.array,pos=g.attributes.position
 const planes=new Float32Array(idx.length/3*4)
 const a=new T.Vector3(),b=a.clone(),n=a.clone()
 for(let i=0,j=0;i<idx.length;i+=3,j+=4){
   a.fromBufferAttribute(pos,idx[i])
   b.fromBufferAttribute(pos,idx[i+1]).sub(a)
   n.fromBufferAttribute(pos,idx[i+2]).sub(a).cross(b).normalize()
   n.negate().toArray(planes,j)
   planes[j+3]=n.dot(a)
 }
 memo.set(g,planes)
 return planes
}
function facing(p,eye,out,count){
 const indices=p.parts[p.last],planes=p.planes[p.last]
 if(!planes){
   out.set(indices,count)
   return count+indices.length
 }
 const m=p.mat.elements,scaleInv=p.scaleInv
 const dx=eye.x-m[12],dy=eye.y-m[13],dz=eye.z-m[14]
 const x=(dx*m[0]+dz*m[2])*scaleInv*scaleInv
 const y=dy*scaleInv
 const z=(dx*m[8]+dz*m[10])*scaleInv*scaleInv
 const pad=.12*scaleInv
 for(let j=0,k=0;j<indices.length;j+=3,k+=4){
   if(x*planes[k]+y*planes[k+1]+z*planes[k+2]+pad<planes[k+3])continue
   out[count++]=indices[j];out[count++]=indices[j+1];out[count++]=indices[j+2]
 }
 return count
}
function watch(scene,layer,select){
 let list=layers.get(scene)
 if(!list){
   const previous=scene.onBeforeRender
   const frustum=new T.Frustum(),clip=new T.Matrix4()
   layers.set(scene,list=[])
   scene.onBeforeRender=function(renderer,world,camera,target){
     previous.call(this,renderer,world,camera,target)
     const vis=world.userData.occlusion,eye=camera.position
     vis?.prepare(eye,camera.far)
     frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
     const focal=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5
     const {fast,software}=world.userData
     const scale=Math.min(1.65,focal/540)*(fast?(software?.69:.92):1)
     for(const batch of list)if(camera.layers.isEnabled(batch.layer)){
       batch.select(eye,frustum,vis?.hidden,scale,renderer.shadowMap.needsUpdate,fast&&software)
     }
   }
 }
 list.push({layer,select})
}

export function scenery(ctx,name,material,{moving=false,cast=true}={}){
 const props=[],layer=moving?0:1
 let closed=false
 function place(model,x,y,z,yaw=0,{near=7,mid=19,range=100,owner,tint,scale=1,small=0}={}){
   if(closed)throw Error('Cannot add to a baked set')
   const mat=new T.Matrix4().makeRotationY(yaw)
   if(scale!==1)mat.scale(new T.Vector3(scale,scale,scale))
   mat.setPosition(x,y,z)
   const {geo}=model
   if(!geo.boundingSphere)geo.computeBoundingSphere()
   const sphere=geo.boundingSphere.clone().applyMatrix4(mat)
   const item={model,sphere,mat,near,mid,range,small,owner,scaleInv:1/scale,tint:tint==null?null:new T.Color(tint),last:-1}
   props.push(item)
   return item
 }
 function bake(){
   if(closed||!props.length)return
   closed=true
   const layout={position:3,normal:3,uv:2,color:3}
   if(props[0].model.geo.hasAttribute('finish'))layout.finish=2
   const root=new T.BufferGeometry()
   const scene=ctx.scene
   const memo=new Map()
   let nv=0,ni=0
   for(const p of props){
     const {geo,mid,far}=p.model
     const levels=[far||mid||geo]
     if(mid&&mid!==levels[0])levels.push(mid)
     p.levels=levels
     p.planes=levels.map(g=>material.side===T.FrontSide?planesFor(g,memo):null)
     for(const g of levels){
       nv+=g.attributes.position.count
       ni+=g.index.count
     }
   }
   const Index=nv>65535?Uint32Array:Uint16Array
   for(const [key,n] of Object.entries(layout))
     root.setAttribute(key,new T.BufferAttribute(new Float32Array(nv*n),n))
   const live=new T.BufferAttribute(new Index(ni),1).setUsage(T.DynamicDrawUsage)
   const shadow=cast?new T.BufferAttribute(new Index(ni),1).setUsage(T.DynamicDrawUsage):null
   const src=new Index(ni),normalMatrix=new T.Matrix3()
   let offset=0,k=0
   const tint=(p,g,colors)=>{
     if(!p.tint)return
     const dye=g.userData.dye
     for(let i=0,j=0;i<colors.length;j++,i+=3){
       const mix=dye?dye[j]:1
       if(!mix)continue
       colors[i]*=1+(p.tint.r-1)*mix
       colors[i+1]*=1+(p.tint.g-1)*mix
       colors[i+2]*=1+(p.tint.b-1)*mix
     }
   }
   for(const p of props){
     const {geo}=p.model
     normalMatrix.getNormalMatrix(p.mat)
     p.parts=[]
     for(const g of p.levels){
       const n=g.attributes.position.count
       for(const [key,stride] of Object.entries(layout)){
         const data=root.attributes[key].array.subarray(offset*stride,(offset+n)*stride)
         const attribute=g.attributes[key]
         if(attribute)data.set(attribute.array)
         else if(key==='color')data.fill(1)
         if(key==='position')new T.BufferAttribute(data,3).applyMatrix4(p.mat)
         if(key==='normal')new T.BufferAttribute(data,3).applyNormalMatrix(normalMatrix)
         if(key==='color')tint(p,g,data)
       }
       const start=k
       for(const i of g.index.array)src[k++]=offset+i
       offset+=n
       p.parts.push(src.subarray(start,k))
     }
     if(!p.levels.includes(geo)&&p.near>0){
       let high=geo
       if(p.tint){
         high=new T.BufferGeometry()
         for(const [key,value] of Object.entries(geo.attributes))high.setAttribute(key,key==='color'?value.clone():value)
         high.setIndex(geo.index)
         tint(p,geo,high.attributes.color.array)
         high.boundingSphere=geo.boundingSphere
       }
       const hero=p.hero=new T.Mesh(high,material)
       hero.name=name+' · close'
       hero.receiveShadow=true
       hero.matrixAutoUpdate=hero.matrixWorldAutoUpdate=false
       hero.matrix.copy(p.mat);hero.matrixWorld.copy(p.mat)
       hero.layers.set(layer)
       // Only attach a close mesh while it is inside the near band.
     }
     // Upper bound includes both the near band and LOD hysteresis.
     // A small item can remain in the near band beyond its lowest LOD.
     p.span=p.small?1.13*Math.max(p.small,p.hero?p.near:0,p.parts.length>1?p.mid:0):Infinity
     p.levels=null;p.model=null
   }
   const cull=memo.size>0,origin=new T.Vector3(Infinity,0,0)
   root.setIndex(live)
   root.setDrawRange(0,0)
   const mesh=new T.Mesh(root,material)
   mesh.name=name
   mesh.frustumCulled=false
   mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
   mesh.layers.set(layer)
   mesh.castShadow=cast;mesh.receiveShadow=true
   mesh.boundingSphere=new T.Sphere()
   scene.add(mesh)
   let count=0
   const upload=(ib,n)=>{
     ib.clearUpdateRanges()
     if(n){ib.addUpdateRange(0,n);ib.needsUpdate=true}
     root.setIndex(ib);root.setDrawRange(0,n)
   }
   // Keep the order of overlapping decals stable. A four-metre movement
   // margin lets a short walk or a full turn reuse this candidate list.
   // Retain previously drawn items for one last visibility/owner check.
   const local=props.length>45?[]:props,anchor=new T.Vector3()
   let bound=0
   watch(scene,layer,(eye,frustum,hidden,scale,refresh,software)=>{
     if(local!==props&&(scale>bound||anchor.distanceToSquared(eye)>=16)){
       anchor.copy(eye)
       bound=Math.ceil(scale*8)/8
       local.length=0
       for(const p of props){
         const d=Math.min(p.range,p.span*bound)+4
         if(p.last!==-1||p.sphere.center.distanceToSquared(eye)<=d*d)local.push(p)
       }
     }
     let dirty=cull&&origin.distanceToSquared(eye)>.014
     const cutoff=(software?.84:1)*scale
     for(const p of local){
       const {center:c,radius}=p.sphere
       const x=c.x-eye.x,y=c.y-eye.y,z=c.z-eye.z
       const d2=x*x+y*y+z*z
       const reach=Math.min(p.range,p.span*scale)
       const show=d2<reach*reach&&!p.owner?.gone&&!p.owner?.taken&&
         frustum.intersectsSphere(p.sphere)&&!hidden?.(x,y,z,radius)
       let selected=-1
       if(show){
         const distance=Math.sqrt(d2)
         if(p.hero&&distance<cutoff*p.near*(p.last===2?1.13:1))selected=2
         else if(p.parts.length>1&&distance<cutoff*p.mid*(p.last>=1?1.12:1))selected=1
         else if(!p.small||distance<scale*p.small*(p.last===0?1.13:1))selected=0
       }
       if(selected===p.last)continue
       p.last=selected;dirty=true
       if(p.hero){
         if(selected===2)scene.add(p.hero)
         else if(p.hero.parent)scene.remove(p.hero)
       }
     }
     if(dirty){
       origin.copy(eye);count=0
       for(const p of local){
         if(p.last<0||p.last===2)continue
         count=facing(p,eye,live.array,count)
       }
       upload(live,count)
     }
     mesh.visible=!!count||cast&&refresh
   })
   if(cast){
     const clip=new T.Matrix4(),frustum=new T.Frustum()
     mesh.onBeforeShadow=(_renderer,_scene,camera,light)=>{
       frustum.setFromProjectionMatrix(clip.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse))
       let n=0
       for(const p of props){
         if(p.owner?.gone||p.owner?.taken||!frustum.intersectsSphere(p.sphere))continue
         const indices=p.parts[p.last===2&&p.parts.length>1?1:0]
         shadow.array.set(indices,n);n+=indices.length
       }
       upload(shadow,n)
     }
     mesh.onAfterShadow=()=>{root.setIndex(live);root.setDrawRange(0,count)}
   }
   return mesh
 }
 return {place,bake}
}
