import * as T from 'three'

// Shapes echo the inventory. The edge stays dark on a bright road and
// the middle stays luminous at night. Symbols also identify the category
// without requiring the player to distinguish red from green.
const accents={
 food:'#ffbf63',pack:'#bad875',battery:'#4edbdc',medicine:'#ff7968',
 cloth:'#dfd4b6',scrap:'#f6904d',med:'#ff7968',relay:'#ffc445',fuse:'#ffc445',supply:'#f6deb4',
 1:'#ffad4c',2:'#74daca',3:'#ff7861',4:'#ffd27a',5:'#72efff'
}
const types=Object.keys(accents)
function signs(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const g=canvas.getContext('2d')
 const stroke=(p,w=6)=>{g.lineWidth=w;g.stroke(new Path2D(p))}
 const art={
   food:'M-16 -17v11q0 11 9 11t9-11v-11M-7 -16v33M15 17v-34q-13 19 0 19',
   pack:'M-17 17v-24q0-7 7-7H10q7 0 7 7v24zM-7-14v-6H7v6M-9 16V5H9v11M-7 -4H7',
   battery:'M5 -20L-13 2H0L-5 20 14 -3H1Z',
   cloth:'M-17-8L6-18Q18-20 18-8V8L-4 18Q-19 20-19 5Q-19-9-5-9Q7-7 2 4Q-4 11-9 6',
   scrap:'M-18 0L-10-15H10L18 0 10 15H-10ZM-5 0a5 5 0 1 1 10 0a5 5 0 1 1-10 0',
   relay:'M0-3V18M-8 17H8M-9-13Q-15-6-9 1M9-13Q15-6 9 1M-15-19Q-27-6-15 7M15-19Q27-6 15 7',
   fuse:'M-17 15l6-6M11-9l6-6M-15 6L6-15L15-6L-6 15ZM-6 1L0 0 6-1',
   supply:'M-18-9L0-18L18-9V10L0 19L-18 10ZM-18-9L0 0L18-9M0 0V18'
 }
 g.lineJoin=g.lineCap='round'
 for(const [i,t] of types.entries()){
   const color=accents[t]
   g.save();g.translate(64+(i%4)*128,62+Math.floor(i/4)*128)
   const frame=new Path2D('M0-50L50 0L0 50L-50 0Z')
   g.fillStyle='#0b1214ee';g.fill(frame)
   g.lineWidth=13;g.strokeStyle='#100e0cee';g.stroke(frame)
   g.strokeStyle=color;g.lineWidth=6;g.stroke(frame)
   g.strokeStyle=g.fillStyle='#fff8db'
   if(t==='med'||t==='medicine'){
     g.fillStyle='#ff9b8f'
     g.fillRect(-6,-19,12,38);g.fillRect(-19,-6,38,12)
   }else if(t==='battery')g.fill(new Path2D(art[t]))
   else if(art[t])stroke(art[t])
   else{
     g.font='bold 44px sans-serif';g.textAlign='center';g.textBaseline='middle'
     g.fillText(String(+t+1),0,2)
   }
   g.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return map
}

// One camera-facing pass for every pickup. Emit just the live, visible
// badges. Standard depth testing keeps labels behind doors and walls.
export function pickupSigns(ctx,items){
 const n=items.length
 const geo=new T.BufferGeometry(),index=[]
 const positions=new T.BufferAttribute(new Float32Array(n*12),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(n*8),2).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<n;i++)index.push(4*i,4*i+1,4*i+2,4*i,4*i+2,4*i+3)
 geo.setIndex(index)
 geo.setAttribute('position',positions);geo.setAttribute('uv',uv)
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:signs(),transparent:true,depthWrite:false,fog:false,toneMapped:false}))
 mesh.frustumCulled=false;mesh.renderOrder=4;mesh.name='Scavenging markers'
 const shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),ctx.shade,n)
 shadow.frustumCulled=false;shadow.renderOrder=2;shadow.name='Supply contact shadows'
 shadow.instanceMatrix.setUsage(T.DynamicDrawUsage)
 ctx.scene.add(mesh,shadow)
 const clip=new T.Matrix4(),frustum=new T.Frustum()
 const right=new T.Vector3(),up=new T.Vector3(),point=new T.Vector3()
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
 const list=items.map(a=>{
   const {x,z,type}=a,{width,height,depth,yaw,y,range}=a.display
   const tile=types.indexOf(String(type))
   const s=new T.Matrix4().makeRotationY(yaw)
     .scale(new T.Vector3(width*1.63+.1,1,depth*1.74+.1))
     .setPosition(x,y+.021,z)
   const bounds=new T.Sphere(new T.Vector3(x,y+height*.6,z),Math.max(height*.69+.38,width*.79))
   return {a,h:y+height,s,range,bounds,u:(tile%4+.5)/4,v:1-(Math.floor(tile/4)+.5)/4}
 })
 return (camera,time)=>{
   frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   right.setFromMatrixColumn(camera.matrixWorld,0)
   up.setFromMatrixColumn(camera.matrixWorld,1)
   const view=1/camera.projectionMatrix.elements[5]
   let count=0,num=0
   for(const entry of list){
     const {a,bounds,h,range,u,v,s}=entry
     if(a.taken||a.d>=range||!frustum.intersectsSphere(bounds))continue
     if(a.type!=='relay')shadow.setMatrixAt(num++,s)
     const distance=bounds.center.distanceTo(camera.position)
     const size=Math.min(.267,Math.max(.029,(distance*.035+.026)*view))
     const y=h+.11+size*.87+.014*Math.sin(time*2.7+a.x)
     for(const [x,z] of corners){
       point.set(a.x,y,a.z).addScaledVector(right,x*size).addScaledVector(up,z*size)
       positions.setXYZ(count,point.x,point.y,point.z)
       uv.setXY(count++,u+x*.122,v+z*.122)
     }
   }
   shadow.visible=!!num;shadow.count=num
   if(num){
     shadow.instanceMatrix.clearUpdateRanges()
     shadow.instanceMatrix.addUpdateRange(0,16*num);shadow.instanceMatrix.needsUpdate=true
   }
   mesh.visible=!!count
   if(count){
     geo.setDrawRange(0,count*1.5)
     for(const attr of [positions,uv]){
       attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true
     }
   }
 }
}
