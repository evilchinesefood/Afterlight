// Original Greyhaven rain gear. One cloth sheet also supplies the seams,
// armband and leather panels. No decal draws or additional samplers.
import * as T from 'three'

const tau=2*Math.PI, v=(...a)=>new T.Vector3(...a)
const white=0xffffff,fabric='fabric',rubber='polymer'
const ink=0x262923,umber=0x573e2d
const sand='#e6bd78',flax='#f7e1b3',black='#201f1c',orange='#ff9b39'

// The top half of the 1024 sheet is addressed in pixels. On the bottom
// half regular pieces retain their tiled fabric grain and random offsets.
export function sew(ctx){
 const canvas=document.createElement('canvas')
 canvas.width=1024; canvas.height=512
 const g=canvas.getContext('2d')
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const disk=(c,x,y,r)=>{
   g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()
 }
 function path(points,fill,line,width=1,dashes=[]){
   g.beginPath()
   for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
   if(fill){g.closePath();g.fillStyle=fill;g.fill()}
   if(line){g.setLineDash(dashes);g.strokeStyle=line;g.lineWidth=width;g.stroke()}
 }
 g.lineJoin='round'
 // Weathered olive shell with reinforced side panels and a felled seam.
 rect('#867457',0,0,1024,386)
 for(let x of [0,512]){
   rect('#4d4a3c',x+6,0,66,386)
   rect('#615741',x+74,0,49,386)
   rect('#554936',x+410,0,95,386)
   for(let u of [82,115,401,418]){
     rect('#3d3224',x+u-4,0,5,386)
     path([x+u,0,x+u,386],null,sand,2,[6,4])
   }
   // Diagonal reinforcing tape immediately below the cuff.
   for(let y of [76,87])path([x+115,y,x+250,y+29,x+400,y-2],null,black,6)
 }
 // Original rescue patch, seen down the outer surface of the left sleeve.
 // The sun, two snow lines and evergreens resolve before the fine thread.
 const border=[179,204,249,190,320,204,312,270,293,295,249,318,204,295,185,270]
 path(border,'#20241f','#342619',14)
 path(border,'#283b37',flax,5)
 path(border,null,black,1.5,[1.7,2.4])
 disk(orange,260,240,32)
 for(let y of [235,245,255])rect('#283b37',222,y,74,3)
 path([190,264,219,226,234,241,251,216,306,270,249,300],black,black,4)
 path([190,264,219,226,234,241,251,216,306,270,274,249,281,262,251,236,243,247,247,236,226,260,220,242],flax)
 path([196,267,249,292,304,267,292,282,249,304,207,282],orange)
 function tree(x,y,s){
   const outline=[0,-42,-11,-23,-6,-24,-14,-13,-8,-14,-18,-1,18,-1,8,-14,14,-13,6,-24,11,-23]
   path(outline.map((a,i)=>a*s+(i%2?y:x)),black,'#19211d',1)
 }
 tree(202,267,.8);tree(293,268,1.27);tree(275,270,.76)
 // Slanted twill stitches across the embroidered area only.
 g.globalAlpha=.18
 for(let x=182;x<321;x+=3)path([x,190,x-14,316],null,flax,1.2)
 g.globalAlpha=1
 // Two short reflective safety flashes and an overlapping repair panel.
 for(const x of [144,341,667,853]){
   rect('#413626',x-8,163,33,115)
   for(let i=0;i<4;i++)path([x,174+25*i,x+17,165+25*i,x+17,174+25*i,x,183+25*i],i<2?orange:sand)
   for(let u of [x-4,x+21])path([u,163,u,278],null,sand,2,[5,5])
 }
 path([707,191,823,172,834,297,722,326],'#564932',black,5)
 path([707,191,823,172,834,297,722,326,707,191],null,sand,2,[6,4])
 for(let i=0;i<9;i++)path([736+7*i,273-4*i,729+7*i,258-4*i],null,flax,3)
 // Fingers. The dorsal surface is at x=108. Wrap the seam under the pad.
 rect('#44392e',0,387,214,125)
 path([45,387,162,387,159,485,145,500,52,494],'#aa8057',black,4)
 for(const x of [54,151])path([x,390,x,480],null,sand,2,[6,4])
 for(const y of [430,460]){
   path([35,y,107,y+4,183,y],null,'#382c24',5)
   path([35,y+4,107,y+7,183,y+4],null,'#dbab77',2)
 }
 path([0,478,65,477,75,484,132,484,148,477,215,478,215,511,0,511],'#363934',black,3)
 path([45,480,65,480,75,487,132,487,148,480,170,480],null,sand,2,[6,3])
 for(let x=25;x<183;x+=7)rect('#62584e',x,491,3,9)
 // Elastic webbing, double stitch and pull tab.
 rect('#413b31',215,386,809,126)
 for(let x=218;x<1024;x+=8)rect('#615944',x,390,4,120)
 for(const y of [408,493]){
   rect(black,215,y-7,809,14)
   path([215,y,1024,y],null,sand,5,[11,6])
 }
 rect(black,222,419,790,64)
 rect(orange,222,425,790,48)
 for(let x=222;x<1002;x+=33)path([x,471,x+18,428],null,'#b95c2a',3)
 rect('#70452c',222,448,790,6)
 ctx.save()
 ctx.globalAlpha=1
 ctx.globalCompositeOperation='multiply'
 ctx.drawImage(canvas,0,0)
 ctx.restore()
}

// A stitched surface wraps at the first and last column of each row.
// Neighbouring rings share normals, including the UV seam.
function cloth(positions,uv,n,keep){
 const geometry=new T.BufferGeometry()
 const stride=n+1,rows=positions.length/(stride*3)
 const connect=(bands,step)=>{
   const indices=[]
   for(let j=1;j<bands.length;j++)for(let i=0;i<n;i+=step){
     const a=bands[j-1]*stride+i,b=bands[j]*stride+i
     indices.push(a,a+step,b,b,a+step,b+step)
   }
   return indices
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(connect(Array.from({length:rows},(_,i)=>i),1))
 geometry.computeVertexNormals()
 const normal=geometry.attributes.normal,unit=v(),other=v()
 for(let i=0;i<rows;i++){
   const a=i*stride,b=a+n
   unit.fromBufferAttribute(normal,a).add(other.fromBufferAttribute(normal,b)).normalize()
   normal.setXYZ(a,unit.x,unit.y,unit.z)
   normal.setXYZ(b,unit.x,unit.y,unit.z)
 }
 geometry.userData.pattern=true
 geometry.userData.stitches=connect(keep,2)
 return geometry
}

// Use a moving frame for each digit. It follows the bend through all
// three joints, with a flattened contact side and a rounded tip guard.
const rings=[
 [-.105,.04],[-.08,.68],[-.04,.95],[0,1.05],[.13,1.02],[.23,.95],
 [.295,.98],[.322,.91],[.347,1.005],[.409,.975],[.536,.89],[.61,.88],
 [.64,.84],[.665,.93],[.747,.92],[.825,.87],[.85,.82],[.88,.91],
 [.968,.89],[1,.81],[1.041,.71],[1.073,.5],[1.09,.25],[1.095,.018]
]
const coarse=[0,1,3,5,8,10,13,15,18,20,23]
export function finger(b,points,radius,back,joint){
 const centers=points.map(p=>v(...p))
 const path=new T.CatmullRomCurve3(centers,false,'catmullrom',.39)
 const pos=[],uv=[],up=v(...back),side=v(),tangent=v(),center=v(),prev=v(),rot=new T.Quaternion()
 const n=12
 for(const [u,r] of rings){
   const t=Math.min(1,Math.max(0,u))
   path.getPoint(t,center)
   path.getTangent(t,tangent)
   if(t!==u)center.addScaledVector(tangent,(u-t)*radius*8)
   if(prev.lengthSq()>0)up.applyQuaternion(rot.setFromUnitVectors(prev,tangent))
   side.crossVectors(tangent,up).normalize()
   up.crossVectors(side,tangent).normalize()
   prev.copy(tangent)
   for(let k=0;k<=n;k++){
     const theta=tau*(k/n-.5)
     const s=Math.sin(theta),c=Math.cos(theta)
     const f=radius*r*(1+.025*Math.sin(3*theta+t*13))
     const x=s*f*(1+.12*c*c),y=c*f*(c<0?.81:1.04)
     pos.push(center.x+x*side.x+y*up.x,center.y+x*side.y+y*up.y,center.z+x*side.z+y*up.z)
     uv.push((9+196*k/n)/1024,1-(400+94*u)/1024)
   }
 }
 const shape=cloth(pos,uv,n,coarse)
 if(joint!=null)shape.userData.joint=joint
 b.piece(shape,fabric,white,0,0,0)
}

// A gathered cuff, a raised elbow seam and soft diagonal folds. Keep the
// knitted wrinkles in the silhouette while dropping minor rings at low LOD.
const widths=[[0,3.71],[2,4.68],[3,5.02],[5,5.24],[5.32,4.87],[6.35,5.98],[7,6.26],
 [8.8,6.64],[10,5.8],[11,6.54],[13,6.29],[15.3,7.34],[16.8,7.51],[18,7.28],
 [20,7.45],[22.2,7.62],[24.2,7.82],[25.2,7.39],[26.4,7.56],[28.6,8.32],[30,7.91],
 [32,8.4],[34,7.38],[37,8.46],[39,8.21],[44,8.85],[50,9]]
const folds=[0,1,3,4,6,7,8,10,11,13,15,16,17,19,21,22,24,26,27]
export function shell(place,len,left){
 const pos=[],uv=[],ao=[],n=32
 for(const [z,r] of [...widths,[len,9]]){
   const soft=z<=5.32?0:1
   for(let k=0;k<=n;k++){
     const theta=tau*k/n,c=Math.cos(theta),s=Math.sin(theta)
     const seam=Math.cos(3*theta+.058*z)
     const pleat=.46*Math.cos(4*theta+z*.31)+.21*Math.cos(7*theta-z*.12)+.17*Math.cos(2*theta+z)
     const reinforce=z>=14&&z<=25&&s>.84
     const f=r+soft*(pleat*(reinforce?.36:1)+.17*seam)+(reinforce?.21:0)
     const ripple=soft*(1.15*Math.cos(theta+z*.11)+.25*Math.sin(3*theta+z*.31))
     pos.push(c*f,s*f*.92,z+ripple)
     uv.push((left?.5:1)-k/n,1-(9+Math.min(z*12,z+286))/1024)
     const shade=left&&z<15.5?.59:z<7?.65:1
     ao.push(shade*Math.min(1.16,.91+pleat*.28)*(z===25.2||z===34?.73:1))
   }
 }
 const sleeve=cloth(pos,uv,n,folds)
 place(sleeve,white)
 const color=sleeve.attributes.color
 for(let i=0;i<ao.length;i++){
   const f=ao[i]
   color.setXYZ(i,color.getX(i)*f,color.getY(i)*f,color.getZ(i)*f)
 }
 // The web strap sits in a shallow pressed channel. Two edge beads cover
 // the join, so the webbing itself needs no hidden caps.
 if(!left)return
 const strap=new T.CylinderGeometry(7.19,7.19,3.8,28,1,true).rotateX(Math.PI/2).translate(0,0,11.75)
 const chart=strap.attributes.uv
 for(let i=0;i<chart.count;i++)chart.setXY(i,(232+764*chart.getX(i))/1024,1-(396+110*chart.getY(i))/1024)
 strap.userData.pattern=true
 place(strap,white)
}

// Four consecutive segments in the existing emissive batch. Update the
// vertex tint only on a charge threshold crossing.
export function watchFace(place){
 for(let i=0;i<4;i++){
   const cell=new T.PlaneGeometry(.65,1.61).rotateX(-Math.PI/2)
   cell.translate(-1.315+.875*i,8.314,11.81)
   cell.userData.meter=i===0
   place(cell,white,'glow')
 }
 const pip=new T.PlaneGeometry(1.22,.18).rotateX(-Math.PI/2)
 pip.translate(-1.02,8.315,10.59)
 place(pip,0xffc977,'glow')
 for(const side of [-1,1]){
   const trim=new T.BoxGeometry(.13,.10,1.98).translate(side*1.88,8.29,11.81)
   place(trim,0x76756b,'steel')
 }
}
export function gauge(geometry){
 const attr=geometry.attributes.color,base=geometry.userData.meter
 const colors=[0x2d3335,0xff4723,0xffba45,0x8dffe2,0x8dffe2].map(c=>new T.Color(c))
 attr.setUsage(T.DynamicDrawUsage)
 let last=-1
 return charge=>{
   const level=Math.max(0,Math.min(4,Math.ceil(charge/25)))
   if(level===last)return
   last=level
   for(let i=0;i<16;i++){
     const c=colors[i<level*4?level:0]
     attr.setXYZ(base+i,c.r,c.g,c.b)
   }
   attr.clearUpdateRanges()
   attr.addUpdateRange(base*3,48)
   attr.needsUpdate=true
 }
}

export function reachPalm(b){
 // Local zero is the left wrist. Spread the fingertips asymmetrically, so
 // the ring and little finger fold behind the middle finger on contact.
 const pos=[],uv=[],n=16
 for(const [z,w,h,y] of [[-9,1,.5,-.48],[-8.37,3.62,1.27,-.3],[-7.14,4.31,1.97,0],
   [-5,4.43,2.14,.04],[-2.7,4.18,2.04,.16],[-.6,3.67,2.16,.36],[2,3.29,2.82,.45]]){
   for(let k=0;k<=n;k++){
     const a=k*tau/n,c=Math.cos(a),s=Math.sin(a)
     pos.push(c*w*(1+.31*s*s),y+s*h*(1+.2*c*c),z+.39*c)
     uv.push(1-k/n,.19-z/48)
   }
 }
 b.piece(cloth(pos,uv,n,[0,2,3,5,6]),fabric,0x967353,0,0,0)
 for(let i=0;i<4;i++){
   const x=2.94-i*2,l=[7.39,8.35,7.84,6.29][i],z=-7.28+(i===3?.76:0)
   const turn=[1.26,.32,-.57,-1.36][i]
   finger(b,[[x,0,z],[x+.36*turn,.12,z-l*.41],[x+.75*turn,-.38,z-l*.74],
    [x+turn,-1.17-.15*i,z-l]],i===3?1.01:1.13,[0,1,0],i)
   b.pad(rubber,ink,x,1.46,z+.17,.96,.61,1.4,-.22,0,.05)
 }
 finger(b,[[2.63,-.44,-2.55],[4.75,-.7,-4.11],[6.1,-1.4,-6.74],
   [6.95,-2.28,-8.82]],1.62,[0,1,0],4)
 b.pad(fabric,umber,3,-.89,-3.26,1.98,1.72,3.44,-.24,-.46)
 b.box(rubber,ink,0,2,-4.03,6.47,.79,3.71,.39,.1,0,-.01)
 for(let i=0;i<3;i++){
   b.box(rubber,i===0?0xc07c36:0x6d604a,0,2.28,-5.26+i*1.11,5.24,.46,.72,.2,.14,0,-.01)
 }
}

// Precompute the second pose once for each LOD. Sweep the fingers around
// a shortening radius, starting at the knuckle crease. The little finger
// hooks earlier and farther than the index. No per-frame skinning at rest.
export function curlDigits(g){
 const {joints}=g.userData
 if(!joints)return
 const {position,normal}=g.attributes
 const offset=3*joints[0][1],end=3*joints[joints.length-1][2]
 const xyz=position.array.slice(offset,end)
 const normals=normal.array.slice(offset,end)
 const delta=new Float32Array(xyz.length),tilt=new Float32Array(xyz.length)
 // Rotate the opposing thumb from its web. Only these five contiguous
 // pieces move. The cuff and watch never need a position buffer update.
 const web=v(2.63,-.44,-2.55),point=v()
 const oppose=new T.Quaternion().setFromUnitVectors(
   v(4.32,-1.84,-6.27).normalize(),v(1.81,-3.01,-7.04).normalize()
 )
 for(const [joint,a,b] of joints){
   const radius=[4.9,4.5,4.1,3.6][joint]
   for(let i=3*a-offset;i<3*b-offset;i+=3){
     if(joint===4){
       point.fromArray(xyz,i).sub(web).applyQuaternion(oppose).add(web)
       delta[i]=point.x-xyz[i];delta[i+1]=point.y-xyz[i+1];delta[i+2]=point.z-xyz[i+2]
       point.fromArray(normals,i).applyQuaternion(oppose)
       tilt[i]=point.x-normals[i];tilt[i+1]=point.y-normals[i+1];tilt[i+2]=point.z-normals[i+2]
       continue
     }
     const d=-8.74-xyz[i+2]
     if(d<0)continue
     const theta=d/radius,c=Math.cos(theta),s=Math.sin(theta)
     delta[i+1]=(radius+xyz[i+1])*(c-1)
     delta[i+2]=d-(radius+xyz[i+1])*s
     tilt[i+1]=(c-1)*normals[i+1]+s*normals[i+2]
     tilt[i+2]=(c-1)*normals[i+2]-s*normals[i+1]
   }
 }
 position.setUsage(T.DynamicDrawUsage)
 normal.setUsage(T.DynamicDrawUsage)
 let lastCurl=-1
 return curl=>{
   if(lastCurl===curl)return
   lastCurl=curl
   for(let i=0;i<xyz.length;i++){
     position.array[offset+i]=xyz[i]+curl*delta[i]
     normal.array[offset+i]=normals[i]+curl*tilt[i]
   }
   for(const a of [position,normal]){
     a.clearUpdateRanges()
     a.addUpdateRange(offset,xyz.length)
     a.needsUpdate=true
   }
 }
}
