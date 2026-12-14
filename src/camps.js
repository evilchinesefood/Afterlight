import * as T from 'three'
import {campModel} from './camp-kit'
import {surfaceMap} from './prop-shapes'
import {shelter} from './street-tiles'
import {scenery} from './scenery'

// Both camps face the centre of Main. Local +z is the mouth of the tent.
export function camps(ctx){
 const pi=Math.PI
 const sheet=surfaceMap('camp')
 const material=new T.MeshLambertMaterial({map:sheet,vertexColors:true})
 const props=scenery(ctx,'Field camps',material)
 const glow=new T.MeshBasicMaterial({color:new T.Color(5,1.15,.1)})
 const pages=new T.MeshBasicMaterial({map:sheet})
 function painted(w,h,draw){
   const c=document.createElement('canvas')
   c.width=w;c.height=h;draw(c.getContext('2d',{willReadFrequently:true}))
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
   return t
 }
 const halo=new T.MeshBasicMaterial({map:painted(128,128,g=>{
   const a=g.createRadialGradient(64,64,0,64,64,64)
   a.addColorStop(0,'#ff962eaa');a.addColorStop(.3,'#ff6b1055');a.addColorStop(1,'#f4520000')
   g.fillStyle=a;g.fillRect(0,0,128,128)
 }),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const sites=[1,-1].map(s=>{
   const x=-s*4.14,z=s===1?47:-72
   const group=new T.Group()
   group.position.set(x,0,z);group.rotation.y=s*pi/2
   function place(geo,u,h,v,mat){
     const mesh=new T.Mesh(geo,mat)
     mesh.position.set(u,h,v);group.add(mesh)
     return mesh
   }
   function block(u,v,w,d,h,surface){
     const X=x+s*v,Z=z-s*u
     ctx.solid(X,Z,d,w,h,'prop').surface=surface
     ctx.shadow(X,Z,d*1.65,w*1.65)
   }

   // The four save and collision slots at each site are unchanged.
   const u=-2.36,v=1.42,north=s<0
   block(0,0,3.22,2.06,2,'wood')
   block(-.88,1.397,.16,.16,1.75,'wood')
   block(2.36,.5,1.05,.71,.56,'metal')
   block(u,v,.636,.636,.87,'metal')
   props.place({geo:campModel(north,2),mid:campModel(north,1),far:campModel(north,0)},
     x,0,z,s*pi/2,{near:10,mid:25,range:112})

   // Fix the top edge under the tape, curl the loose lower corners.
   const page=new T.PlaneGeometry(.526,.642,6,5)
   const {position,uv}=page.attributes
   const [left,top,w,h]=shelter[north?'north':'south']
   for(let i=0;i<uv.count;i++){
     const X=uv.getX(i),Y=uv.getY(i)
     position.setZ(i,(1-Y)**2*(.014+.033*(X-.38)**2+.011*Math.sin(9.32*X)))
     uv.setXY(i,(left+X*w)/shelter.width,1-(top+(1-Y)*h)/shelter.height)
   }
   place(page,-.88,1.325,1.556,pages).rotation.z=.027
   place(new T.CylinderGeometry(.074,.086,.176,12),0,1.673,1.243,glow)
   place(new T.PlaneGeometry(.98,.98),0,1.68,1.349,halo)
   place(new T.CylinderGeometry(.289,.289,.022,16),u,.848,v,glow)
   place(new T.PlaneGeometry(3,3),u,.016,v,halo).rotation.x=-pi/2
   ctx.add(group)
   ctx.campFire(x+s*v,z-s*u)
   return {x:-s*2.6,z:z+s*.88,name:s===1?'South Camp':'North Camp'}
 })
 props.bake()
 return sites
}
