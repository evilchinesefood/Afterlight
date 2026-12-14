import * as T from 'three'

// Sidewalk furniture occupies the narrow strip just inside the curb. Keep
// door approaches, crossings, supply locations and utility panels clear.
// All counts and positions are independent of saves and of the loot seed.
export function sidewalks(ctx,items,props,models){
 const sizes={parking:[.226,.19,1.4],bench:[1.825,.6,.798],newspaper:[.558,.51,1.232],mail:[.642,.663,1.217]}
 const shadows=[],m=new T.Matrix4(),a=Math.PI/2
 function put(type,x,z,yaw){
   const [w,d,h]=sizes[type],sx=Math.abs(Math.sin(yaw)),sz=Math.abs(Math.cos(yaw))
   const W=w*sz+d*sx,D=w*sx+d*sz
   if(items.some(i=>Math.abs(i.x-x)<W/2+.76&&Math.abs(i.z-z)<D/2+.76))return
   for(const b of ctx.boxes){
     if(b.min.y>h||b.max.y<=.065)continue
     if(b.max.x>x-W/2-.18&&b.min.x<x+W/2+.18&&b.max.z>z-D/2-.18&&b.min.z<z+D/2+.18)return
   }
   const wood=type==='bench',meter=type==='parking'
   const owner=ctx.solid(x,z,W,D,h,'prop',wood?52:meter?28:72)
   owner.surface=wood?'wood':'metal'
   props.place(models[type],x,-.017,z,yaw,{near:wood?12:9.8,range:meter?49:82,small:meter?41:72,owner})
   shadows.push({owner,matrix:m.makeScale(W*1.48+.38,1,D*1.48+.38).setPosition(x,.007,z).clone()})
 }
 // Transit stop opposite the pharmacy, a pair of downtown paper stands,
 // collection boxes, and a broken run of meters outside the hotel.
 put('newspaper',6.128,11.21,-a)
 put('mail',6.235,12.15,-a)
 put('bench',6.36,14.51,-a)
 put('parking',6.061,16.44,-a)
 put('mail',-6.229,15.62,a)
 put('newspaper',-6.16,16.458,a)
 put('parking',-6.009,20.84,a)
 put('bench',-6.369,-10.328,a)
 put('parking',-6.038,-12.447,a)
 put('newspaper',6.239,-9.88,-a)
 put('bench',6.174,-11.647,-a)
 put('mail',6.269,-20.734,-a)
 put('parking',5.986,-24.005,-a)
 put('parking',5.986,-27.118,-a)
 for(const s of [-1,1]){
   put('newspaper',s*10.31,-6.194,0)
   put('bench',s*12.128,-6.197,0)
   put('mail',s*20.52,6.241,Math.PI)
   put('bench',s*31.018,22.89,-a)
   for(const z of [-36,36]){
     put('newspaper',s*6.142,z+12.57,-s*a)
     put('mail',s*6.23,z-10.24,-s*a)
     put('bench',s*23.64,z-6.209,0)
     put('parking',s*20.97,z-6.018,0)
     put('parking',s*15.93,z-6.018,0)
     put('mail',s*41.983,z*.55,-s*a)
     put('newspaper',s*29.814,z*.343,s*a)
     put('parking',s*42.081,z+23.46,-s*a)
   }
 }
 for(const x of [76.01,99.25,116.95,136.25]){
   const k=x<108?-1:1
   put('mail',x,-6.28,0)
   put('newspaper',x+k*.831,-6.22,0)
   put('bench',x,6.239,Math.PI)
   put('parking',x-k*1.695,6.01,Math.PI)
 }
 // Compact the inexpensive ground occlusion stamps on break or restore.
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-a),ctx.shade,shadows.length)
 mesh.layers.set(1)
 mesh.name='Curbside contact shadows'
 function update(){
   let k=0
   for(const s of shadows)if(!s.owner.gone)mesh.setMatrixAt(k++,s.matrix)
   mesh.count=k
   mesh.instanceMatrix.needsUpdate=true
 }
 update()
 for(const s of shadows)s.owner.updateScenery=update
 ctx.scene.add(mesh)
}
