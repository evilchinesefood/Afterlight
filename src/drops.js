import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Rotate districts so that consecutive drops never land on the same street.
const districts=[
 [[-2,-18],[14,-1],[-19,1],[35,18],[-35,-22],[1,-39],[18,36],[-14,-36]],
 Array.from({length:24},(_,i)=>[-144+i*12,88+(i%2?3:-3)]),
 Array.from({length:12},(_,i)=>[i%2?2:-2,i<6?-84-i*12:108+(i-6)*10]),
 [[78,-1],[92,1],[105,-1],[116,1],[129,-1],[137,1]]
]
function landing(ctx,day,seed){
 const index=(day-1)%districts.length
 let hash=Math.imul(seed^Math.imul(day,747796405),1597334677)
 hash=(hash^(hash>>>16))>>>0
 for(const radius of [1.85,1.2])for(let k=0;k<districts.length;k++){
  const road=districts[(index+k)%districts.length]
  for(let i=0;i<road.length;i++){
   const [x,z]=road[(hash+i)%road.length]
   // The collision hash uses a one-metre margin. Check adjacent cells too.
   const a=radius-.85
   if(ctx.clear(x,z,radius)&&ctx.clear(x-a,z-a,.85)&&ctx.clear(x+a,z+a,.85)&&
      ctx.clear(x-a,z+a,.85)&&ctx.clear(x+a,z-a,.85))return {day,seed,x,z,taken:false}
  }
 }
 return {day,seed,taken:true}
}

function reliefCase(){
 const parts=[]
 function tint(g,color){
  const count=g.attributes.position.count,c=new T.Color(color),rgb=new Float32Array(count*3)
  for(let i=0;i<count;i++)c.toArray(rgb,i*3)
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g)
 }
 function box(x,y,z,w,h,d,color){
  tint(new T.BoxGeometry(w,h,d).translate(x,y,z),color)
 }
 const metal=0x353831,orange=0xe86722,buckle=0xb4a991,linen=0xffedcb
 for(let i=-2;i<=2;i++)box(i*.32,.074,0,.29,.11,1.1,0x806246)
 box(0,.47,0,1.42,.69,.94,0x606951)
 box(0,.795,0,1.5,.06,1,metal)
 box(0,.90,0,1.5,.16,1,orange)
 for(const s of [-1,1]){
  box(.68*s,.46,0,.1,.64,.99,metal)
  box(0,.46,s*.477,.41,.4,.021,0x155b5e)
  box(0,.46,s*.49,.3,.085,.012,linen)
  box(0,.46,s*.49,.085,.3,.012,linen)
  box(s*.73,.45,0,.11,.1,.33,buckle)
  box(s*.73,.45,0,.12,.045,.25,metal)
  box(s*.42,.58,0,.105,.85,1.03,metal)
  for(const end of [-1,1]){
   box(s*.42,.73,end*.524,.155,.185,.044,buckle)
   box(s*.42,.73,end*.551,.081,.109,.018,metal)
   box(s*.42,.71,end*.565,.059,.05,.016,orange)
  }
  for(let i=0;i<3;i++)box(s*(.1+i*.11),.984,0,.065,.026,.87,0xb44d1d)
 }
 // Pleated, collapsed canopy trailing over the back of the lid.
 for(let i=0;i<9;i++){
  const g=new T.PlaneGeometry(1,1,5,12),a=g.attributes.position
  for(let j=0;j<a.count;j++){
   const v=.5-a.getY(j),u=(i+.5+a.getX(j))/9
   const z=.23+v*1.39+.07*Math.sin(u*24)*v
   const y=Math.max(.06,1.007-Math.max(0,z-.48)*1.7)
   a.setXYZ(j,(u-.5)*(1+v*.79)+v*.25,y+(.04+.22*v)*Math.sin(u*9*Math.PI)**2+.071*v*Math.sin(z*18+u*7),-z)
  }
  g.computeVertexNormals();tint(g,i%3===1?linen:orange)
 }
 box(-.59,1.04,.28,.133,.2,.133,metal)
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8}))
 mesh.receiveShadow=true
 return mesh
}

// Camera-facing puffs with a soft core, grown and advected entirely on the GPU.
function smoke(){
 const count=18,planes=[]
 for(let i=0;i<count;i++)planes.push(new T.PlaneGeometry(1,1).translate(0,0,i/count))
 const geo=mergeGeometries(planes)
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),5)
 return new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{clock:{value:0}},transparent:true,depthWrite:false,
  vertexShader:`
    uniform float clock;
    varying vec2 q;
    varying float alpha;
    void main(){
      float t=fract(position.z+clock*.29);
      float phase=position.z*62.832+clock*1.3;
      vec3 drift=vec3(t*(1.3+.48*sin(phase)),t*4.6,t*.44*cos(phase));
      vec4 center=modelViewMatrix*vec4(drift,1.);
      center.xy+=position.xy*(.31+2.7*t);
      gl_Position=projectionMatrix*center;
      q=position.xy*2.;
      alpha=.58*(1.-t);
    }`,
  fragmentShader:`
    varying vec2 q;
    varying float alpha;
    void main(){
      float r=max(0.,1.-dot(q,q));
      gl_FragColor=vec4(1.,.09,.014,r*r*alpha);
      #include <colorspace_fragment>
    }`
 }))
}
export function makeDrop(ctx){
 const root=new T.Group()
 root.name='Relief drop'
 const flare=new T.Mesh(new T.CylinderGeometry(.058,.062,.095,10),new T.MeshBasicMaterial({color:0xff6022,toneMapped:false}))
 const plume=smoke()
 flare.position.set(-.59,1.18,.28)
 plume.position.copy(flare.position)
 root.add(reliefCase(),flare,plume)
 if(ctx.shade){
  const shadow=new T.Mesh(new T.PlaneGeometry(2.8,2.5),ctx.shade)
  shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.036,-.2);root.add(shadow)
 }
 ctx.scene.add(root)
 root.visible=false
 let state=null,target=null
 function hide(){root.visible=false;target=null}
 function update(time,day,seed,p,enabled){
  if(!enabled){hide();return}
  if(state?.day!==day||state.seed!==seed)state=landing(ctx,day,seed)
  if(state.taken){hide();return}
  const {x,z}=state
  target??={title:'Open relief crate'}
  target.x=x;target.z=z;target.d=Math.hypot(p.x-x,p.z-z)
  root.visible=target.d<78
  if(!root.visible)return
  root.position.set(x,.012,z)
  root.rotation.y=Math.sin(seed+day)*.63
  plume.material.uniforms.clock.value=time
  const pulse=.5+.5*Math.sin(time*4.4)
  flare.scale.setScalar(1+(.3+.85*(ctx.climate?.night||0))*pulse)
  flare.material.color.setRGB(1,.05+.65*pulse,.027)
 }
 return {
  update,get target(){return target},
  take(){if(!target)return false;state.taken=true;hide();return true},
  snapshot(){return state&&{...state}},
  restore(data){state=data&&{...data};hide()},
  reset(){state=null;hide()}
 }
}
