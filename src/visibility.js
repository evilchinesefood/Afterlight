import * as T from 'three'

// These city meshes contain entire blocks, including the inside and outside
// of every room. Keep the original index stream on the CPU for breakables.
// Camera and shadow draws each use a compact buffer of visible faces.
export function visibleFaces(mesh,detail){
 const g=mesh.geometry,ib=g.index,indices=ib.array,p=g.attributes.position.array
 const length=indices.length,full=length-detail,single=mesh.material.side===T.FrontSide
 const buffer=new indices.constructor(length)
 const live=new T.BufferAttribute(buffer,1).setUsage(T.DynamicDrawUsage)
 g.setIndex(live)
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),n=a.clone(),center=a.clone(),edge=a.clone()
 // Plane equations and enclosing spheres are invariant under camera motion.
 // Test both triangles of each coplanar quad at once.
 let data=new Float32Array(length/3*10)
 // Geometry is already in object order. Enclose runs of adjacent faces so
 // a turn can reject a whole room or vehicle before visiting its triangles.
 const blocks=[]
 let size=0,start=0,first=0
 const bounds=new T.Box3(),sphere=new T.Sphere()
 function endBlock(){
   bounds.getBoundingSphere(sphere)
   blocks.push(start,size,first,sphere.center.x,sphere.center.y,sphere.center.z,sphere.radius)
   start=size
   bounds.makeEmpty()
 }
 for(let i=0;i<length;){
   const ia=indices[i],mid=indices[i+1],ic=indices[i+2]
   a.fromArray(p,3*ia);b.fromArray(p,3*mid);c.fromArray(p,3*ic)
   center.copy(a).add(b).add(c).multiplyScalar(1/3)
   let r2=Math.max(center.distanceToSquared(a),center.distanceToSquared(b),center.distanceToSquared(c))
   n.crossVectors(b.sub(a),c.sub(a))
   let area=n.length()*.5
   n.normalize()
   let count=3
   if(i+5<length&&i+3!==full){
     const u=indices[i+3],v=indices[i+4],w=indices[i+5]
     // Three's indexed boxes and planes use (a,b,c), (b,d,c).
     const other=u===mid&&w===ic?v:u===ia&&v===ic?w:-1
     if(other!==-1&&area>1e-8){
       b.fromArray(p,3*other)
       if(Math.abs(n.dot(b)-n.dot(a))<.00001){
         r2=Math.max(r2,center.distanceToSquared(b))
         c.fromArray(p,3*ic).sub(b)
         edge.fromArray(p,3*u).sub(b)
         area=Math.max(area,edge.cross(c).length()*.5)
         count=6
       }
     }
   }
   if(size>start&&(size-start>=320||size-start>=50&&bounds.distanceToPoint(center)>4)){
     endBlock();first=i
   }
   for(let j=0;j<count;j++)bounds.expandByPoint(b.fromArray(p,3*indices[i+j]))
   data[size++]=center.x;data[size++]=center.y;data[size++]=center.z
   data[size++]=Math.sqrt(r2);data[size++]=n.x;data[size++]=n.y;data[size++]=n.z
   data[size++]=n.dot(a);data[size++]=area;data[size++]=count
   i+=count
 }
 if(size>start)endBlock()
 const runs=Float32Array.from(blocks)
 if(size<data.length*.8)data=data.slice(0,size)
 let version=-1,pixels=0
 const origin=new T.Vector3(),orientation=new T.Quaternion()
 const forward=new T.Vector3(),right=forward.clone(),up=forward.clone()
 let aspect=0,far=0
 let visible=0,preset,previous,revision
 function update(camera,height,fast,inView,occlusion){
   if(!inView){visible=0;version=-1;g.setDrawRange(0,0);return}
   const eye=camera.position,rot=camera.quaternion
   const focal=height*camera.projectionMatrix.elements[5]*.5
   if(previous===occlusion&&revision===occlusion?.revision&&version===ib.version&&preset===fast&&origin.distanceToSquared(eye)<.16&&
       Math.abs(rot.dot(orientation))>.99955&&pixels===focal&&aspect===camera.aspect&&far===camera.far)return
   previous=occlusion;revision=occlusion?.revision;preset=fast
   // Shared across batches. Prepare only when the index list changes.
   occlusion?.prepare(eye,camera.far)
   const hidden=occlusion?.hidden,hiddenFace=occlusion?.hiddenFace
   origin.copy(eye);orientation.copy(rot);pixels=focal;aspect=camera.aspect;far=camera.far
   forward.set(0,0,-1).applyQuaternion(rot)
   right.set(1,0,0).applyQuaternion(rot);up.set(0,1,0).applyQuaternion(rot)
   const w=1/camera.projectionMatrix.elements[0],h=1/camera.projectionMatrix.elements[5]
   const sx=Math.sqrt(1+w*w),sy=Math.sqrt(1+h*h)
   // Budget about a 2 x 2 pixel patch for fine, opaque details.
   // Keep two-sided glass and long, thin architectural trim intact.
   const limit=single?(fast?3.75:.12)/(focal*focal):0
   const range=fast?focal*.043:focal*.068
   let dst=0
   for(let i=0;i<runs.length;i+=7){
     const end=runs[i+1]
     let src=runs[i+2]
     const x=runs[i+3]-eye.x,y=runs[i+4]-eye.y,z=runs[i+5]-eye.z
     const r=runs[i+6],d=Math.sqrt(x*x+y*y+z*z)
     if(src>=full&&d>range+r)continue
     const pad=r+.41+.061*d,depth=forward.x*x+forward.y*y+forward.z*z
     if(depth < -pad||depth>far+pad||
        Math.abs(right.x*x+right.y*y+right.z*z)>w*depth+sx*pad||
        Math.abs(up.x*x+up.y*y+up.z*z)>h*depth+sy*pad)continue
     if(hidden&&hidden(x,y,z,r))continue
     for(let k=runs[i];k<end;src+=data[k+9],k+=10){
       const facing=eye.x*data[k+4]+eye.y*data[k+5]+eye.z*data[k+6]-data[k+7]+.41
       if(single&&facing<0)continue
       const x=data[k]-eye.x,y=data[k+1]-eye.y,z=data[k+2]-eye.z
       const d2=x*x+y*y+z*z,r=data[k+3]
       if((src>=full&&d2>range*range)||(r<.6&&data[k+8]<limit*d2))continue
       // Leave enough overlap for the whole reuse interval, even when
       // strafing, turning and looking down at the same time.
       const pad=r+.41+.061*Math.sqrt(d2)
       const depth=forward.x*x+forward.y*y+forward.z*z
       if(depth < -pad||depth>camera.far+pad||
          Math.abs(right.x*x+right.y*y+right.z*z)>w*depth+sx*pad||
          Math.abs(up.x*x+up.y*y+up.z*z)>h*depth+sy*pad)continue
       // Projected area is area * plane distance * focal² / (z0*z1*z2).
       // Facing includes the possible change in incidence while the list
       // is reused. Bound each depth from below and retain long thin bars.
       const close=depth-pad
       if(single&&r<1.4&&close>0&&facing*data[k+8]<limit*.5*close*close*close)continue
       if(hiddenFace&&hiddenFace(x,y,z,p,indices,src,data[k+9]))continue
       for(let j=0;j<data[k+9];j++)buffer[dst++]=indices[src+j]
     }
   }
   visible=dst;g.setDrawRange(0,dst)
   if(dst){live.clearUpdateRanges();live.addUpdateRange(0,dst);live.needsUpdate=true}
   ib.clearUpdateRanges()
   version=ib.version
 }
 // Sunlight covers a small rectangle of the map. Filter against the
 // light's orthographic volume independently of the player's frustum.
 // Only back faces cast into Three's directional shadow map.
 if(mesh.castShadow){
   const shadow=new T.BufferAttribute(new indices.constructor(full),1).setUsage(T.DynamicDrawUsage)
   const clip=new T.Matrix4()
   // Extend each block to enclose the original face tests, including the
   // padding of the triangle spheres. This keeps the shadow index stream
   // identical even for faces just outside the light's orthographic box.
   const radii=new Float32Array(runs.length/7)
   for(let i=0;i<runs.length;i+=7){
     let radius=0
     for(let k=runs[i];k<runs[i+1];k+=10){
       const x=data[k]-runs[i+3],y=data[k+1]-runs[i+4],z=data[k+2]-runs[i+5]
       radius=Math.max(radius,Math.sqrt(x*x+y*y+z*z)+data[k+3])
     }
     radii[i/7]=radius+.001
   }
   mesh.onBeforeShadow=(renderer,object,camera,light,geometry,material)=>{
     // The narrow shoulder-mounted spot points down the camera frustum.
     // The camera stream contains the front faces of its potential casters.
     if(light.isPerspectiveCamera){
       g.setIndex(live);g.setDrawRange(0,visible)
       if(material&&single)material.side=T.FrontSide
       return
     }
     const m=clip.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse).elements
     const texel=(light.right-light.left)/renderer.getRenderTarget().width
     const limit=texel*texel*(preset?2:.25)
     // For an orthographic shadow map projected area is the object
     // area times the absolute cosine to the light. Compute it before
     // copying indices, preserving long poles and thin railings.
     const inv=(light.far-light.near)*.5
     const sx=2/(light.right-light.left),sy=2/(light.top-light.bottom),sz=2/(light.far-light.near)
     let dst=0
     for(let i=0;i<runs.length;i+=7){
       let src=runs[i+2]
       if(src>=full)break
       const x=runs[i+3],y=runs[i+4],z=runs[i+5],r=radii[i/7]
       if(Math.abs(m[0]*x+m[4]*y+m[8]*z+m[12])>1+r*sx||
          Math.abs(m[1]*x+m[5]*y+m[9]*z+m[13])>1+r*sy||
          Math.abs(m[2]*x+m[6]*y+m[10]*z+m[14])>1+r*sz)continue
       for(let k=runs[i];k<runs[i+1]&&src<full;src+=data[k+9],k+=10){
         const r=data[k+3]
         if(data[k+8]<limit&&r<.5)continue
         const incident=m[2]*data[k+4]+m[6]*data[k+5]+m[10]*data[k+6]
         if(single&&incident<0)continue
         if(r<.64&&Math.abs(incident)*inv*data[k+8]<limit*.75)continue
         const x=data[k],y=data[k+1],z=data[k+2]
         if(Math.abs(m[0]*x+m[4]*y+m[8]*z+m[12])>1+r*sx||
            Math.abs(m[1]*x+m[5]*y+m[9]*z+m[13])>1+r*sy||
            Math.abs(m[2]*x+m[6]*y+m[10]*z+m[14])>1+r*sz)continue
         for(let j=0;j<data[k+9];j++)shadow.array[dst++]=indices[src+j]
       }
     }
     if(dst){shadow.clearUpdateRanges();shadow.addUpdateRange(0,dst);shadow.needsUpdate=true}
     g.setIndex(shadow);g.setDrawRange(0,dst)
   }
   mesh.onAfterShadow=()=>{g.setIndex(live);g.setDrawRange(0,visible)}
 }
 return update
}
