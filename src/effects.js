import * as T from 'three'
import {texture} from './world'
const V=T.Vector3,r=Math.random
export function effects(ctx){
 const {scene}=ctx
 const count=380,mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),count)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false
 scene.add(mesh)
 const shards=new T.InstancedMesh(new T.TetrahedronGeometry(.9),new T.MeshPhongMaterial({color:0xaed3d9,emissive:0x476b82,transparent:true,opacity:.66,specular:0xffffff,shininess:6}),count)
 shards.frustumCulled=false;shards.count=0;scene.add(shards)
 let debris=[];mesh.count=0;
 const dummy=new T.Object3D(),shade=new T.Color()
 function burst(origin,dir,kind,b=null,n=8){
  const blood=kind==='blood',glass=kind==='glass'
  const tones=blood?[0x5f0906,0x890804,0x480807]:glass?[0xc3eafa,0x85b6cd,0xe8ffff]:kind==='wall'||kind==='door'?[0x967146,0x433129,0x775135]:[0x5b5756,0x302920,0xa8865b]
  for(let i=0;i<n;i++){
    const p=origin.clone()
    if(b){
      p.set(T.MathUtils.lerp(b.min.x,b.max.x,r()),T.MathUtils.lerp(b.min.y,b.max.y,r()),T.MathUtils.lerp(b.min.z,b.max.z,r()))
    }
    const v=new V((r()-.5)*5,r()*4,(r()-.5)*5).addScaledVector(dir,b?1+r()*2:-1)
    const s=(.16+r())*(b?.21:blood?.065:.055)
    const size=new V(s,s*(glass?.09:.7),s*(b?1.7:1.2))
    debris.push({p,v,size,glass,color:tones[i%3],spin:r()*11-6,t:b?3+r()*4:.44+r()*.5})
  }
  if(debris.length>count)debris.splice(0,debris.length-count)
 }
 // Windborne ash and occasional leaves
 const dust=new T.BufferGeometry(),puffs=new Float32Array(3*640)
 for(let i=0;i<puffs.length;i++)puffs[i]=r()*30-15
 dust.setAttribute('position',new T.BufferAttribute(puffs,3))
 const dustMap=texture(64,(g,n)=>{
   const shade=g.createRadialGradient(32,32,0,32,32,31)
   shade.addColorStop(0,'white');shade.addColorStop(1,'#ffffff00')
   g.fillStyle=shade;g.fillRect(0,0,n,n)
 })
 const points=new T.Points(dust,new T.PointsMaterial({map:dustMap,size:.045,color:0xffd591,transparent:true,opacity:.68,depthWrite:false,blending:T.AdditiveBlending}))
 points.frustumCulled=false;scene.add(points)
 const rainGeo=new T.BufferGeometry(),drops=new Float32Array(6*690)
 for(let i=0;i<drops.length;i+=6){drops[i]=r()*28-14;drops[i+1]=r()*12;drops[i+2]=r()*28-14}
 rainGeo.setAttribute('position',new T.BufferAttribute(drops,3))
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({transparent:true,opacity:.19,color:0xe5f1fc,depthWrite:false}))
 rain.visible=false;rain.frustumCulled=false;scene.add(rain)
 function tick(dt,p,time){
  const wet=T.MathUtils.smoothstep(Math.sin(time*.06-1.45),-.3,.72)
  rain.visible=wet>0
  if(rain.visible){
    rain.material.opacity=wet*.14
    rain.position.set(p.x,0,p.z)
    for(let i=0;i<drops.length;i+=6){
      drops[i+1]-=dt*(8+i%7);drops[i]+=dt*1.45
      if(drops[i+1]<0){drops[i]=r()*28-14;drops[i+1]=12;drops[i+2]=r()*28-14}
      drops[i+3]=drops[i]-.036;drops[i+4]=drops[i+1]+.24;drops[i+5]=drops[i+2]
      const x=p.x+drops[i],z=p.z+drops[i+2]
      if(Math.abs(x)<64&&Math.abs(z)<64&&Math.abs(x-36*Math.round(x/36))>8.5&&Math.abs(z-36*Math.round(z/36))>8)drops[i+4]=drops[i+1]=-1
    }
    rainGeo.attributes.position.needsUpdate=true
  }
  let n=0,solid=0,glassN=0
  for(let d of debris){
   d.t-=dt;if(d.t<0)continue
   d.v.y-=11*dt;d.p.addScaledVector(d.v,dt)
   if(d.p.y<.055){d.p.y=.055;d.v.y*=-.29;d.v.multiplyScalar(.56);d.spin=0}
   dummy.position.copy(d.p);dummy.scale.copy(d.size).multiplyScalar(Math.min(1,d.t*4));dummy.rotation.set(d.spin*d.t,d.p.x+d.t*d.spin,d.spin*d.t*.42)
   dummy.updateMatrix()
   if(d.glass)shards.setMatrixAt(glassN++,dummy.matrix)
   else{mesh.setMatrixAt(solid,dummy.matrix);mesh.setColorAt(solid++,shade.set(d.color))}
   debris[n++]=d
  }
  debris.length=n;mesh.count=solid;shards.count=glassN
  if(glassN)shards.instanceMatrix.needsUpdate=true
  if(solid){mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true}
  for(let i=0;i<puffs.length;i+=3){
   puffs[i]+=dt*(i%5*.17+.37);puffs[i+1]-=dt*(.33+i%7*.12)
   if(puffs[i]<p.x-15)puffs[i]+=30;if(puffs[i]>p.x+15)puffs[i]-=30
   if(puffs[i+1]<0||puffs[i+1]>12)puffs[i+1]=r()*5+7
   if(puffs[i+2]<p.z-15)puffs[i+2]+=30;if(puffs[i+2]>p.z+15)puffs[i+2]-=30
  }
  dust.attributes.position.needsUpdate=true
 }
 return {tick,burst,reset(){debris.length=0}}
}
export function caches(ctx){
 const {scene}=ctx
 const items=[]
 const options={1:['Rook 12','#ed9632'],2:['NYX 4','#ed9632'],fuse:['Radio fuse','#ffb315'],supply:['Supplies','#ebd2a5'],med:['Medkit','#dd4233'],relay:['Activate relay','#ffb315']}
 const mats={}
 function draw(type){
   const [title,color]=options[type]
   const tex=texture(256,(g,s)=>{
    g.fillStyle='#252721';g.fillRect(0,0,s,s);g.fillStyle='#494b39';g.fillRect(11,12,234,232)
    g.fillStyle='#171811'
    for(const x of [26,204])g.fillRect(x,0,25,256)
    g.fillStyle=color;g.fillRect(0,98,256,60)
    g.fillStyle='#090a07';g.textAlign='center';g.font='bold 34px sans-serif'
    g.fillText(title.toUpperCase(),128,140,220)
    for(let j=0;j<10000;j++){g.globalAlpha=Math.random()*.38;g.fillRect(Math.random()*s,Math.random()*s,2,2)}
   })
   return new T.MeshLambertMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.28})
 }
 function add({x,z,type}){
   const [title,color]=options[type]
   const o=new T.Group();o.position.set(x,.055,z);scene.add(o)
   if(type!=='relay'){
    mats[type]??=draw(type)
    const chest=new T.Mesh(new T.BoxGeometry(1.18,.65,.78),mats[type])
    chest.position.y=.33;chest.rotation.y=x>0?-1.57:1.57
    o.add(chest)
    const g=new T.Mesh(new T.PlaneGeometry(2,2),ctx.shade)
    g.position.y=.011;g.rotation.x=-Math.PI/2;o.add(g)
   }
   let mark=new T.Mesh(new T.OctahedronGeometry(.098),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(2.6)}));o.add(mark)
   items.push({x,z,o,mark,title,type,taken:false,d:0})
 }
 for(let site of ctx.sites)add(site)
 for(const [x,z,type] of [[-6.42,13,'supply'],[6.6,-25,'supply'],[-6.3,-43,'med'],[6.4,-57,'supply'],[-3,-82,'supply'],[11,-101,'med'],[17,-108,'supply'],[14,-105,'relay']])add({x,z,type})
 function update(t,p){
   for(let a of items){
     a.d=Math.hypot(a.x-p.x,a.z-p.z)
     a.o.visible=!a.taken&&a.d<29
     if(a.o.visible){
       a.mark.rotation.y=t*1.6
       a.mark.position.y=(a.type==='relay'?1.86:1.02)+Math.sin(t*3.5)*.067
     }
   }
 }
 return {items,update,reset(){for(const a of items)a.taken=false}}
}
