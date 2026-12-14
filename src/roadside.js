import * as T from 'three'
import {shapes,surfaceMap} from './prop-shapes'
import {litter} from './street-tiles'
import {scenery} from './scenery'
import {roadsideModels} from './roadside-models'

const {PI,sin,cos,abs}=Math
const half=PI*.5

export function sharedStreetSurface(ctx){
 return ctx.streetSurface||=new T.MeshLambertMaterial({map:surfaceMap('litter'),vertexColors:true})
}

// Cap the front of each kerb with a chipped bevel. The apron texture has
// separate concrete, red and yellow strips. All blocks share one batch.
export function curbs(ctx){
 const mat=sharedStreetSurface(ctx)
 const stones=Array.from({length:6},(_,i)=>{
   const b=shapes(litter),p=litter.apron
   const j=i%3,t=i<3?.023:.041
   const uv=[p[0],p[1]+j*60+3,p[2],54]
   const a=1.122,z=.112
   const skin=[i<3?0xbbb7ae:0xaaa9a8,uv]
   b.patch([[[-a,-.067,z,0,0,.37],[a,-.067,z,1,0,.42]],
     [[-a,.032-t,z,0,.318,.67],[a,.032-.012,z,1,.315,.71]]],skin,[0,0,1])
   b.quad([-a,.032-t,z],[a,.032-.012,z],[a,.032,z-.017],[-a,.032,z-t],[0xddd6ca,uv],[0,1,1])
   b.quad([-a,.032,z-t],[a,.032,z-.017],[a,.032,-z],[-a,.032,-z],skin,[0,1,0])
   b.quad([-a,-.063,-z],[a,-.063,-z],[a,.032,-z],[-a,.032,-z],[0x74695d,uv],[0,0,-1])
   // End faces are visible at sidewalk joints.
   for(const s of [-1,1])b.quad([a*s,-.07,-z],[a*s,-.07,z],[a*s,.032,z-(s<0?t:.017)],[a*s,.032,-z],[0x625a53,uv],[s,0,0])
   return b.build()
 })
 for(const x of [-54,-18,18,54])for(const z of [-54,-18,18,54]){
   for(const s of [-1,1])for(let i=-5;i<=5;i++)for(let a=0;a<2;a++){
     const red=abs(i)>=4
     const yellow=abs(i)===1&&a===1&&s<0
     const variant=(red?1:yellow?2:0)+(i%2===0?3:0)
     const mesh=new T.Mesh(stones[variant],mat)
     mesh.position.set(x+(a?12.37*s:2.264*i),0,z+(a?2.264*i:12.37*s))
     mesh.rotation.y=a?s*half:s<0?PI:0
     ctx.add(mesh)
   }
 }
}

// Large props, small solid debris and partially transparent markings get
// separate ranges. Only the first set can enter a light's shadow map.
export function roadside(ctx,items,sites){
 let seed=9151744
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const r=(a,b)=>a+(b-a)*random(),pick=a=>a[Math.floor(random()*a.length)]
 const solid=sharedStreetSurface(ctx),map=solid.map
 const decal=new T.MeshLambertMaterial({map,vertexColors:true,transparent:true,depthWrite:false})
 decal.name='Rain-darkened gutter deposits'
 const props=scenery(ctx,'Roadside salvage',solid)
 const scraps=scenery(ctx,'Loose debris',solid,{cast:false})
 const marks=scenery(ctx,'Gutter deposits',decal,{cast:false})
 const make=roadsideModels(),stamps=new Map()
 const clear=(x,z,r)=>!items.some(a=>Math.abs(x-a.x)<r+.45&&Math.abs(z-a.z)<r+.45)
 function ground(x,z){
   if(abs(z-88)<8.98)return -.005
   if(abs(x)<5.5)return -.005
   if(abs(z)<5.5||abs(x)<72&&(abs(z-36)<5.5||abs(z+36)<5.5))return 0
   if(abs(x)<72&&abs(z)<72){
     if(abs(abs(x)-36)<5.5)return -.005
     return -.016
   }
   if(x>=72&&x<146&&abs(z)<37){
     if(abs(x-Math.round(x/36)*36)<5)return -.005
     return -.016
   }
   return -.039
 }
 function mark(name,x,z,yaw,w,d,range=63,tint=0xffffff,owner){
   const key=[name,w,d,tint].join()
   if(!stamps.has(key)){
     const b=shapes(litter)
     const a=w*.5,c=d*.5
     b.quad([-a,0,c],[a,0,c],[a,0,-c],[-a,0,-c],[tint,name],[0,1,0])
     stamps.set(key,{geo:b.build()})
   }
   const y=ground(x,z)+.012
   marks.place(stamps.get(key),x,y,z,yaw,{near:0,range,small:range,owner})
 }
 function debris(name,x,z,yaw=random()*6.28,scale=1,variant=0){
   const thin=name==='rubble'||name==='glass'||name==='leaves'
   const drain=name==='drain'||name==='sewer'
   const small=thin?20:drain?44:32
   const y=ground(x,z)+(thin?.006:.008)
   const model=make(name,variant)
   scraps.place(model,x,y,z,yaw,{near:name==='leaves'?3.7:thin?0:drain?7:4.9,mid:5.6,range:small,small,scale})
 }
 function stage(name,x,z,yaw,variant=0){
   const model=make(name,variant)
   const w={refuse:1.08,trolley:.57,parcel:.884,luggage:.936,bike:1.71,meal:.647}[name]
   const d={refuse:.702,trolley:1.13,parcel:.54,luggage:.517,bike:.938,meal:.374}[name]
   const W=w*abs(cos(yaw))+d*abs(sin(yaw)),D=w*abs(sin(yaw))+d*abs(cos(yaw))
   const high=name==='refuse'||name==='trolley'
   if(!clear(x,z,Math.min(w*.52,d*.67)))return
   if(high){
     for(const c of ctx.boxes){
       if(c.min.y>.59||c.max.y<=.065)continue
       if(c.max.x>x-W/2-.042&&c.min.x<x+W/2+.042&&c.max.z>z-D/2-.042&&c.min.z<z+D/2+.042)return
     }
   }
   const owner=high?ctx.solid(x,z,W,D,name==='trolley'?1:.51,'prop',name==='trolley'?48:23):null
   if(owner)owner.surface=name==='trolley'?'metal':'wood'
   const y=ground(x,z)
   props.place(model,x,y,z,yaw,{near:name==='bike'||name==='trolley'?11.3:8.9,range:74,small:high?52:43,owner})
   mark('crushed',x,z,yaw,w*1.51,d*1.69,63,0x4e392e,owner)
 }
 function skid(x,z,yaw,w,len){
   for(const k of [-1,1]){
     const a=x+k*cos(yaw)*w*.5,c=z-k*sin(yaw)*w*.5
     mark('skid',a,c,yaw+half,len,.329,68)
   }
 }
 function pile(name,x,z,yaw,size=1){
   const dims={glass:[2.2,1.1],rubble:[2.45,1.16],leaves:[3.36,.869]}
   const [w,h]=dims[name]
   mark(name,x,z,yaw,w*size,h*size,67)
   debris(name,x,z,yaw,size,pick([0,1,2]))
 }
 function papers(x,z,a,name='paper'){
   if(clear(x,z,.202)){
     debris(name,x,z,a,r(.85,1.13),pick([0,1,2]))
     if(name==='paper')mark('crushed',x,z,a,.772,.69,35,0x665942)
   }
 }
 // Sides of each block collect the leaves, silt and litter. Gaps between
 // stretches let the road wear and wet reflections show through.
 function verge(x,z,yaw,length){
   const put=(f,t,o)=>f(x+t*cos(yaw)+o*sin(yaw),z-t*sin(yaw)+o*cos(yaw))
   for(let i=0;i<Math.floor(length/5.4);i++){
     const t=length*(-.5+(i+.5)/Math.floor(length/5.4))+r(-1,1)
     put((X,Z)=>{
       mark('crushed',X,Z,yaw,r(4.3,6.9),r(.66,1.59))
       if(random()<.54)pile('leaves',X,Z,yaw+r(-.14,.14),r(.77,1.32))
     },t,r(-.049,.11))
     if(random()<.51)put((X,Z)=>papers(X,Z,yaw+r(-2,2),pick(['receipt','map','pass','flyer','wrapper'])),t+r(-2,2),r(-.43,.77))
   }
   const j=r(-.33,.33)*length
   if(random()<.51)put((X,Z)=>{
     if(Math.abs(X-5.17)<.8&&Math.abs(Z-12.665)<2.15)return
     debris('drain',X,Z,yaw)
     mark('oil',X,Z,yaw,1.28,.81,46,0x67665e)
   },j,0)
 }
 const pavement=(road,center,length)=>{
   for(const s of [-1,1]){
     verge(road+s*5.219,center,half*s,length)
     verge(center,road+s*5.207,s<0?0:PI,length)
   }
 }
 for(const m of [-36,0,36])for(const c of [-54,-18,18,54])pavement(m,c,20.7)
 for(const x of [89,126])for(const s of [-1,1])verge(x,5.116*s,0,22.2)

 // Loose material follows the old litter sites but uses a fresh seed. The
 // car and barricade generators keep their original random sequence.
 for(const [x,z] of sites){
   const a=r(-PI,PI)
   for(let i=0;i<4;i++){
     const X=x+r(-2.73,2.73),Z=z+r(-1.938,1.938)
     papers(X,Z,a+r(-1.83,1.66),pick(['receipt','flyer','paper','pass','map','wrapper']))
   }
   const X=x+.462*cos(a),Z=z+.462*sin(a)
   if(clear(X,Z,.331))debris('snack',X,Z,a,1,pick([0,1,2,3]))
   if(random()<.68)pile('rubble',x,z,a,r(.61,1.49))
   mark('crushed',x,z,a,3.11,1.47)
 }
 // Checkpoint. Braking marks end under the patrol car and the spun taxi.
 // The drained bottle, folded paper and windblown flyers frame the two
 // starter items, leaving an open sight line down the yellow stripes.
 skid(-3.09,5.044,-.169,1.64,7.88)
 skid(3.166,-2.495,.215,1.591,9.11)
 skid(-3.258,-15.82,-.126,1.59,7.21)
 debris('sewer',.911,7.57,.332)
 debris('drain',5.173,12.665,half)
 debris('drain',-5.207,7.113,-half)
 mark('oil',-3.738,9.943,.162,2.793,2.307)
 mark('oil',3.669,-.425,-.528,2.627,2.199)
 mark('oil',-4.341,-10.261,-1.386,3.198,2.775)
 pile('glass',-2.171,8.438,-.937,.817)
 pile('glass',-2.996,-10.969,.4,1.319)
 pile('glass',5.186,1.836,half)
 pile('leaves',-2.763,10.627,.22,.92)
 pile('leaves',3.696,8.652,-.42,.916)
 pile('leaves',4.838,13.055,1.833)
 pile('leaves',-4.817,14.117,1.734)
 pile('leaves',-1.244,5.18,-.78,.82)
 pile('rubble',1.316,8.715,-.095,.893)
 debris('leaves',-.309,10.318,.817,1.28)
 debris('leaves',1.025,11.194,-.23,1.104)
 papers(-.806,11.626,-.352)
 papers(.705,9.482,.31,'flyer')
 papers(-1.565,9.978,2.123,'receipt')
 papers(1.31,12.36,-1.067,'pass')
 debris('snack',-1.033,10.482,.71,1,1)
 stage('bike',3.682,10.763,.222)
 stage('luggage',2.917,6.243,.31)
 stage('refuse',-6.987,11.453,1.261,1)
 stage('parcel',-5.08,14.791,1.513)
 stage('meal',6.219,13.047,-.785)
 stage('refuse',6.416,17.176,-half,2)
 stage('trolley',4.64,-4.16,-.531)
 stage('refuse',-6.675,-12.892,1.646,1)
 stage('parcel',-5.03,-13.941,1.021)
 stage('luggage',-2.429,-13.765,-.637,1)
 stage('refuse',6.484,-8.46,-1.599)
 stage('refuse',6.36,20.979,-1.529,2)
 stage('meal',-4.015,19.752,1.233)
 stage('refuse',-6.451,-26.921,half)
 stage('luggage',1.808,-23.94,.792,2)
 debris('snack',5.094,11.511,-.904,1.05,3)
 papers(5.083,10.825,-.777)
 papers(5.289,11.913,-.462,'flyer')
 papers(5.09,11.118,-.66,'receipt')
 papers(5.303,12.098,-1.648,'pass')

 // Outlying districts, abandoned crossings, loading bays and road shoulders.
 for(const [x,z,yaw] of [
   [-9.6,1.922,-.391],[12,1.78,.941],[.97,-10.226,.34],[-1.06,24.118,1.32],
   [-.83,-29.51,-.66],[35.33,-15.888,.182],[37.46,27,.595],[-37.53,-24.979,.443],[-34.76,23.347,.543],
   [-12.667,36.953,.561],[9.812,-37.216,1.482],[81.338,1.666,1.837],[115.78,-1.168,.127]
 ])debris('sewer',x,z,yaw)
 for(const s of [-1,1]){
   stage('bike',10.832*s,-4.546,s*.32)
   stage('refuse',s*22.23,6.127,2.93,1)
   stage('parcel',22.21*s,5.124,-.093)
   stage('refuse',s*25.52,-6.267,.086,2)
   stage('luggage',s*38.739,21.006,.791*s,1)
   stage('trolley',s*33.095,-13.746,s*1.911)
   stage('refuse',s*6.24,-43,-s*1.52)
   stage('refuse',s*30.061,49.083,half*s,1)
   for(const z of [-36,36]){
     stage('refuse',s*28.991,z-6.36,0)
     stage('parcel',s*26.366,z-5.108,.123)
     stage('refuse',s*6.344,z+2.924,-s*1.532,1)
     pile('glass',s*18.46,z-2.946,0)
     mark('oil',s*18.792,z-3.591,.136,3.29,2.28)
     stage('meal',s*19.091,z-2.3,1.37)
   }
 }
 for(const s of [-1,1]){
   stage('refuse',s===1?133.346:79.774,-6.081,.008,2)
   stage('refuse',s===1?119.669:103.811,6.271,3.044,1)
   stage('parcel',s===1?133.69:80.11,-5.037,.422)
   stage('trolley',128+s*2.163,5.173,s*1.355)
   stage('luggage',90+s*2.588,-5.018,1.358*s)
 }
 stage('trolley',122.892,5.869,.157)
 for(const [x,z] of [[18.179,84],[22.662,83.71],[-29.86,84.672],[46.837,91.442],[88.76,84.02],[-77.744,84.336],[143.172,83.376]]){
   stage('luggage',x,z,r(-3,3),pick([0,1,2]))
   pile('glass',x+1,z,r(-1,1))
   papers(x-.742,z+.163,r(-1,2),'map')
   papers(x-1.335,z+.221,r(-2,3),'pass')
   mark('oil',x-1.31,z-1.316,-.828,2.74,1.855)
 }
 for(let i=0;i<17;i++){
   const x=i*18-145,s=i%2?1:-1
   pile('rubble',x,88+s*r(2.939,6.26),r(-.52,.52))
   mark('crushed',x,88+s*7.619,.014,12.76,2.117)
   if(i%3===1)skid(x,88+3.008*s,1.68,1.589,13.25)
 }
 for(let i=0;i<27;i++){
   const z=-171+i*3.624,s=i%2?1:-1
   pile('leaves',s*r(3.83,5.16),z,r(1.31,1.77),r(1,1.68))
   if(i%4===3)pile('rubble',s*r(2.9,4.6),z-2.21,1.533)
   if(i%6===1)papers(s*3.11,z+.735,.744,'map')
 }
 stage('luggage',4.321,-88.71,.098,2)
 stage('bike',-4.219,-94.66,half)
 stage('parcel',12.471,-104.171,.098)
 stage('refuse',15.813,-105.138,-1.164)
 debris('snack',12.94,-104.24,.961,1,2)
 papers(13.22,-103.621,.088,'map')
 // Soot and leaf litter settle under the two tent edges, away from
 // the firelight and the clear approach to the handwritten notes.
 for(const s of [-1,1]){
   const x=-s*4.14,z=s===1?47:-72
   const local=(u,v,fn)=>fn(x+s*v,z-s*u)
   local(2.392,1.278,(X,Z)=>mark('crushed',X,Z,.04,1.04,1.62,45,0x493128))
   local(-2.36,1.42,(X,Z)=>mark('crushed',X,Z,.81,2.32,1.573,37,0x31231d))
   local(-2.717,.08,(X,Z)=>pile('leaves',X,Z,-.822,.734))
   local(1.189,1.244,(X,Z)=>pile('leaves',X,Z,-1.191,.534))
   local(-1.913,1.899,(X,Z)=>debris('rubble',X,Z,2.769,.409,2))
   local(.323,1.892,(X,Z)=>papers(X,Z,-s*1.332,s>0?'flyer':'map'))
   local(.689,1.652,(X,Z)=>papers(X,Z,s*.34,'pass'))
   local(1.693,1.479,(X,Z)=>papers(X,Z,s*.65,'wrapper'))
   local(3.343,.47,(X,Z)=>stage(s>0?'parcel':'luggage',X,Z,s*1.273,1))
 }
 props.bake()
 scraps.bake()
 const decals=marks.bake()
 decals.renderOrder=1
}
