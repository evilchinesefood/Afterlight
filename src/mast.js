import {shapes} from './prop-shapes'
import {stores} from './street-tiles'

const {sin,cos,PI}=Math
const steel=[0x969b91,'metal'],enamel=[0xede6d4,'metal']
const red=[0xb03924,'metal'],yellow=[0xe8b244,'metal'],dark=[0x393938,'metal']
const ink=[0x1c1b19,'polymer'],up=[0,1,0]
const feet=[[-1.17,0],[1.17,0],[0,-1.94]]
const center=-.648

// The original two front anchor points are fixed. Return each leg to
// a common axis as it climbs. All cross-members meet a mounting plate.
function lattice(lod){
 const fine=lod>1,mid=lod>0
 const b=shapes(stores,{shade:(x,y,z,n)=>1-.39*Math.max(0,1-y*1.6)+.12*n.y})
 const {box,at,rod,patch,fan,quad}=b
 const pt=([x,z],y)=>[x*(1-y*.022),y,center+(z-center)*(1-y*.022)]
 for(let i=0;i<feet.length;i++){
   const v=feet[i],next=feet[(i+1)%feet.length]
   const [x,z]=v
   box(x,.186,z,.521,.462,.521,[0x9c978b,'metal'])
   if(mid){
     box(x,.45,z,.408,.068,.408,dark)
     for(const dx of [-1,1])for(const dz of [-1,1])
       rod([x+.157*dx,.474,z+.157*dz],[x+.157*dx,.537,z+.157*dz],.031,steel,6)
     if(i!==2){
       quad([x-.223,.148,.264],[x+.223,.148,.264],[x+.223,.272,.264],[x-.223,.272,.264],[0xffffff,'caution'])
       rod([x,.503,z],[x,.574,z],.159,red,9)
     }
   }
   for(let j=0;j<8;j++){
     const coat=j%2?red:enamel
     const low=j*2.5,high=low+2.5
     const a=pt(v,low),c=pt(v,high),d=pt(next,high)
     const r=.107-j*.004
     rod(a,c,r,coat,mid?7:4,true)
     rod(c,d,.058,coat,mid?6:4,true)
     rod(a,d,.043,coat,4,true)
     if(mid){
       rod(pt(next,low),c,.041,coat,4,true)
       rod(pt(v,high-.073),pt(v,high+.061),r*1.28,steel,7,true)
       if(fine&&j<4){
         rod(pt(v,high-.094),pt(v,high-.067),r*1.38,dark,7,true)
         rod(pt(v,high+.049),pt(v,high+.071),r*1.38,dark,7,true)
         for(const x of [-1,1])rod([c[0]+x*.092,c[1],c[2]],[c[0]+x*.157,c[1],c[2]],.035,dark,6)
       }
     }
   }
 }
 if(mid){
   // Service ladder, cage hoops and feed lines up to the antenna deck.
   for(const s of [-1,1])box(s*.207,10.137,-.713,.04,19.973,.048,steel)
   for(let j=0;j<63;j++)box(0,.53+j*.314,-.703,.45,.032,.042,j%5===1?yellow:steel)
   if(fine){
     for(let j=0;j<10;j++){
       const h=2.78+j*1.804
       for(let i=0;i<8;i++){
         const arc=t=>[.433*cos(t*PI/8),h,-.74-.446*sin(t*PI/8)]
         rod(arc(i),arc(i+1),.022,dark,5,true)
       }
     }
     for(const u of [-.29,.29])rod([u,2.77,-1.081],[u,19.04,-1.081],.019,steel,5,true)
   }
   for(const s of [-1,1]){
     const end=s<0?0:1
     const line=y=>{
       const [x,_,z]=pt(feet[end],y)
       return [x-s*.124,y,z-.037]
     }
     rod([s*1.16,1.245,0],line(1.868),.044,ink)
     rod(line(1.849),line(19.869),.042,ink,6,true)
     if(fine)for(let t=2;t<16;t+=1.64)rod(line(t),line(t+.05),.058,steel)
   }
 }
 // Platform, guard rails and vertical aerials.
 box(0,20,center,2.641,.24,2.33,dark)
 box(0,20.134,center,2.656,.063,2.359,steel)
 for(const s of [-1,1]){
   if(mid){
     for(const y of [20.549,20.986]){
       box(1.289*s,y,center,.037,.042,2.269,yellow)
       box(0,y,center+1.116*s,2.619,.042,.047,yellow)
     }
     for(const side of [-1,1])box(1.296*s,20.573,center+1.114*side,.049,.877,.049,steel)
   }
   box(1.07*s,19.084,center,.132,.109,1.89,steel)
   box(1.07*s,19.094,center,.213,2.26,.269,enamel)
   box(.719*s,19.077,center,.891,.186,.148,dark)
   box(.804*s,21.234,center,.072,2.237,.082,steel)
 }
 rod([0,20.03,center],[0,23.18,center],.092,red,8)
 rod([0,22.942,center],[0,23.066,center],.213,dark,10)
 // A concave reflector with a raised rim, receiver and radial brackets.
 function dish(h,dir,r){
   at(0,h,center,dir,()=>{
     box(0,0,.615,.141,.156,1.535,steel)
     at(0,0,1.023,0,()=>{
       const n=mid?20:10
       const ring=(radius,z)=>Array.from({length:n+1},(_,i)=>{
         const t=2*PI*i/n
         return [r*radius*cos(t),r*radius*sin(t),z*r]
       })
       const rim=ring(1,.343),rear=ring(1,.26)
       fan([0,0,-.068*r],rear,[0x81827c,'metal'],[0,0,-1])
       fan([0,0,0],ring(.55,.076),enamel,[0,0,1])
       patch([rim,ring(.55,.076)],enamel,[0,0,1])
       patch([rear,rim],steel,[1,0,0])
       if(mid){
         for(const i of [1,8,14])rod(rim[i],[0,0,.871*r],.024,dark,5,true)
         rod([0,0,.773*r],[0,0,.947*r],.103*r,dark)
         for(const i of [0,5,10,15])rod([0,0,-.126*r],rear[i],.042,steel,5,true)
       }
     },-.256)
   })
 }
 dish(12.234,.482,.976)
 dish(16.892,-1.29,.811)
 return b.build()
}
export function addRelayMast(tower,x,z){
 tower.place({geo:lattice(2),mid:lattice(1),far:lattice(0)},x,0,z,0,{near:23,mid:52,range:205})
}
