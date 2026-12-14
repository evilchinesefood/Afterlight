import * as T from 'three'
import {surfaceMap} from './prop-shapes.js'

const {sin,cos,PI}=Math
const tau=2*PI
// Painted in one pass on a square sheet, with a gutter around each region.
// Side panels run from the bottom of the sill (0.41 m) to the belt (1.16 m).
export const forestryTiles={
 door:[0,2,2],bed:[2,2,2],hood:[4,2,2],fender:[6,2,2],
 glass:[16,2,2],gate:[18,2,2],wheel:[20,2,2],grille:[22,2,1],plate:[30,2,1],
 gauge:[32,3,1],radio:[35,2,1],mirror:[37],console:[38],leather:[39],
 lens:[40],amber:[41],red:[42],ivory:[43],vent:[44],tread:[45],oak:[46],canvas:[47],
 trim:[48],chrome:[49],steel:[50],enamel:[51],black:[52],seat:[53],chart:[54],badge:[55],
 rust:[56],bumper:[57],case:[58],warning:[59],strap:[60],crate:[61],hazard:[62],white:[63]
}
// Each mesh has one index buffer with separate ranges for the road, an
// approaching player, an exterior inspection, and the driver's seat.
const FAR=1,MID=2,NEAR=4,CAB=8
const outer=FAR|MID|NEAR,road=MID|NEAR,detail=NEAR|CAB
const varnish={chrome:.93,steel:.54,bumper:.37,ivory:.31,door:.26,bed:.26,
 gate:.22,hood:.33,fender:.24,enamel:.27,red:.58,lens:.8,amber:.61,glass:1,
 mirror:.61,gauge:-.85,radio:-.95,white:2}
const Y=[0,1,0],Z=[0,0,1]
const normalX=s=>[s,0,0],normalZ=s=>[0,0,s]
const rectUV=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]
const fullUV=rectUV(0,0,1,1)
function shell(){
 const position=[],normal=[],color=[],uv=[],polish=[],sets=[[],[],[],[]]
 let mask=outer
 const a=new T.Vector3(),b=new T.Vector3(),cross=new T.Vector3()
 function face(t,p,axis,k=1,st=fullUV,smooth){
  const base=position.length/3
  a.set(p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2])
  const last=p[p.length-1]
  b.set(last[0]-p[0][0],last[1]-p[0][1],last[2]-p[0][2])
  cross.crossVectors(a,b).normalize()
  const rev=cross.x*axis[0]+cross.y*axis[1]+cross.z*axis[2]<0
  if(rev)cross.negate()
  const [tile,w=1,h=1]=forestryTiles[t]
  for(let j=0;j<p.length;j++){
   const v=p[j],n=smooth?.[j]
   position.push(v[0],v[1],v[2])
   if(n)normal.push(n[0],n[1],n[2]);else normal.push(cross.x,cross.y,cross.z)
   const c=Array.isArray(k)?k[j]:k
   if(Array.isArray(c))color.push(c[0],c[1],c[2]);else color.push(c,c,c)
   uv.push((tile%8+.018+st[j][0]*(w-.036))/8,1-((tile>>3)+h-.018-st[j][1]*(h-.036))/8)
   polish.push(varnish[t]??.025)
  }
  for(let j=0;j<4;j++)if(mask&(1<<j)){
   const ix=sets[j]
   for(let i=1;i<p.length-1;i++)ix.push(base,base+i+(rev?1:0),base+i+(rev?0:1))
  }
 }
 function plate(t,x,y,z,w,h,s=1,k=1,lean=0){
  const u=w*s/2,v=h/2
  face(t,[[x-u,y-v,z-lean*v],[x+u,y-v,z-lean*v],[x+u,y+v,z+lean*v],[x-u,y+v,z+lean*v]],normalZ(s),k)
 }
 function side(t,x,y,z,d,h,s=1,k=1,lean=0){
  const u=d*s/2,v=h/2
  face(t,[[x-lean*v,y-v,z+u],[x-lean*v,y-v,z-u],[x+lean*v,y+v,z-u],[x+lean*v,y+v,z+u]],normalX(s),k)
 }
 function top(t,x,y,z,w,d,k=1,lean=0){
  const u=w/2,v=d/2
  face(t,[[x-u,y+lean*v,z+v],[x+u,y+lean*v,z+v],[x+u,y-lean*v,z-v],[x-u,y-lean*v,z-v]],Y,k)
 }
 function box(t,x,y,z,w,h,d,k=1){
  for(const s of [-1,1]){
   plate(t,x,y,z+d*.5*s,w,h,s,k)
   side(t,x+w*.5*s,y,z,d,h,s,k)
  }
  top(t,x,y+h/2,z,w,d,k)
  const u=w/2,v=d/2,j=y-h/2
  face(t,[[x-u,j,z+v],[x+u,j,z+v],[x+u,j,z-v],[x-u,j,z-v]],[0,-1,0],k)
 }
 // Sweep a rounded rectangle along y for covers, fins and cushions.
 function loaf(t,x,z,rows,k=1){
  let prev
  for(const [y,w,d,r,offset=0] of rows){
   const pts=[[-w+r,-d],[w-r,-d],[w,-d+r],[w,d-r],[w-r,d],[-w+r,d],[-w,d-r],[-w,-d+r]]
     .map(([i,j])=>[x+i,y,z+j+offset])
   if(prev)for(let i=0;i<8;i++){
    const n=(i+1)%8
    face(t,[prev[i],prev[n],pts[n],pts[i]],[pts[i][0]+pts[n][0]-2*x,0,pts[i][2]+pts[n][2]-2*(z+offset)],k)
   }
   prev=pts
  }
  const [,w,d,,o=0]=rows.at(-1)
  face(t,prev,Y,k,prev.map(p=>[.5+(p[0]-x)/(2*w),.5-(p[2]-z-o)/(2*d)]))
 }
 function rod(t,p,q,r,n=6,k=1,end=r,cap=true){
  const dir=new T.Vector3().fromArray(q).sub(a.fromArray(p)).normalize()
  const u=new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.92?a.set(1,0,0):a.set(0,1,0)).normalize()
  const v=new T.Vector3().crossVectors(dir,u)
  const at=(i)=>a.copy(u).multiplyScalar(cos(tau*i/n)).addScaledVector(v,sin(tau*i/n)).toArray()
  const ns=Array.from({length:n},(_,i)=>at(i))
  const ring=(x,j)=>ns.map(xyz=>xyz.map((v,i)=>v*j+x[i]))
  const lo=ring(p,r),hi=ring(q,end)
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   face(t,[lo[i],lo[j],hi[j],hi[i]],ns[i],k,rectUV(i/n,0,(i+1)/n,1),[ns[i],ns[j],ns[j],ns[i]])
  }
  if(cap){
   const uv=ns.map((_,i)=>[.5+.5*cos(tau*i/n),.5+.5*sin(tau*i/n)])
   face(t,hi,dir.toArray(),k,uv)
   face(t,lo,dir.negate().toArray(),k,uv)
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  for(const [key,v,n] of [['position',position,3],['normal',normal,3],['color',color,3],['uv',uv,2],['varnish',polish,1]]){
   g.setAttribute(key,new T.Float32BufferAttribute(v,n))
  }
  const index=[]
  g.userData.ranges=sets.map(list=>{
   const start=index.length
   for(const i of list)index.push(i)
   return [start,list.length]
  })
  g.setIndex(index)
  g.setDrawRange(...g.userData.ranges[2])
  g.computeBoundingSphere()
  return g
 }
 return {face,plate,side,top,box,loaf,rod,show(bits){mask=bits},finish}
}


// Pressed steel. A fender is built around each tire opening rather than
// overlapping a solid box. Both doors have their own correctly oriented marks.
const cabEnd=.604,frontAxle=-1.455,rearAxle=1.428,hubY=.37
function body(m){
 const {face,show,box,plate,side,top,rod}=m
 const inset=z=>Math.max(0,-2.087-z)*.59+Math.max(0,z-2.11)*.615
 const shoulder=z=>1.163-Math.max(0,-.968-z)*.087
 const sill=.408
 for(const s of [-1,1]){
  const out=normalX(s),end=x=>[s*x[0],x[1],x[2]]
  function panel(t,a,b,axle){
   const steps=axle?[a,axle<0?-2.087:2.11,b].sort((i,j)=>i-j):[a,b]
   const sideUV=([x,y,z])=>[s<0?(z-a)/(b-a):(b-z)/(b-a),(y-sill)/.755]
   function facet(p0,p1,p2,p3,k=1){
    const pts=[p0,p1,p2,p3].map(end)
    face(t,pts,out,k,pts.map(sideUV))
   }
   show(road)
   for(let i=1;i<steps.length;i++){
    const u=steps[i-1],v=steps[i],h=shoulder
    const row=(z,x,y)=>[x-inset(z),y,z]
    for(const [x0,y0,x1,y1,k] of [[.968,.854,.989,.901,1.16],[.989,.901,.99,.933,.9],[.99,.933,.976,.968,1.07]]){
     facet(row(u,x0,y0),row(v,x0,y0),row(v,x1,y1),row(u,x1,y1),k)
    }
    facet(row(u,.976,.968),row(v,.976,.968),row(v,.959,h(v)-.047),row(u,.959,h(u)-.047),.95)
    facet(row(u,.959,h(u)-.047),row(v,.959,h(v)-.047),row(v,.914,h(v)),row(u,.914,h(u)),1.1)
   }
   const lip=(z,y)=>[.932+(y-sill)*.081-inset(z),y,z]
   const cuts=[[a,sill]]
   if(axle){
    const n=10
    for(let j=0;j<=n;j++){
     const f=.078+(PI-.156)*j/n
     cuts.push([axle-.449*cos(f),hubY+.449*sin(f)])
    }
   }
   cuts.push([b,sill])
   for(let i=1;i<cuts.length;i++){
    const [za,ya]=cuts[i-1],[zb,yb]=cuts[i]
    const q=lip(za,ya),r=lip(zb,yb)
    const light=y=>.55+(y-sill)*.56
    facet(q,r,lip(zb,.854),lip(za,.854),[light(ya),light(yb),.97,.97])
    if(ya<.47&&yb<.47){
     face('black',[q,r,[.75,yb-.03,zb],[.75,ya-.03,za]].map(end),[0,-1,0],.67)
    }
   }
   show(FAR)
   const low=axle?[[a,sill],[axle-.41,sill],[axle-.31,.717],[axle+.31,.717],[axle+.41,sill],[b,sill]]:cuts
   for(let j=1;j<low.length;j++){
    const [z,y]=low[j-1],[w,h]=low[j]
    facet(lip(z,y),lip(w,h),[.966-inset(w),shoulder(w),w],[.966-inset(z),shoulder(z),z],[.6,.6,1,1])
   }
  }
  panel('fender',-2.213,-.877,frontAxle)
  panel('door',-.877,cabEnd)
  panel('bed',cabEnd,2.219,rearAxle)
  show(road|CAB)
  // Inside door cards and the continuous sill.
  side('leather',s*.884,.774,-.141,1.536,.743,-s,.64)
  top('trim',s*.9,1.166,-.128,.117,1.623,.83)
  show(detail)
  box('trim',s*.842,.934,-.096,.101,.071,.573)
  side('seat',s*.883,.858,-.104,1.406,.351,-s,.64)
  side('trim',s*.879,1.085,-.104,1.471,.034,-s,.56)
  side('steel',s*.875,1.098,-.104,1.446,.009,-s,.67)
  box('steel',s*.83,1.021,-.464,.09,.058,.177)
  box('black',s*.83,1.024,-.466,.102,.039,.121)
  show(road)
  // Panel gaps and the lock hardware.
  for(const z of [-.875,.578]){
   side('black',s*.953,.63,z,.015,.44,s,.45,s*.081)
   side('black',s*.992,.916,z,.015,.128,s,.45)
   side('black',s*.968,1.046,z,.015,.136,s,.45,-s*.132)
  }
  box('black',.966*s,1.032,.434,.047,.069,.211)
  box('chrome',.993*s,1.044,.434,.039,.032,.173)
  show(NEAR)
  rod('chrome',[s*.977,.967,.496],[s*.995,.967,.496],.023,8)
  box('black',s*.996,.968,.496,.004,.024,.006)
  for(const z of [-.751,.623])box('steel',s*.893,.338,z,.178,.052,.073)
  box('trim',s*.979,.335,-.058,.202,.054,1.786)
  side('chrome',s*1.082,.34,-.053,1.754,.023,s)
  for(let j=-1;j<=1;j++)top('vent',s*(.976+j*.046),.364,-.066,.03,1.651,.58)
  if(s<0){
   rod('trim',[-.925,.695,2.006],[-.955,.695,2.006],.088,14,.61)
   rod('enamel',[-.955,.695,2.006],[-.959,.695,2.006],.081,14,.71)
   box('trim',-.961,.697,2.068,.009,.034,.015)
  }
 }
 show(outer)
 box('black',0,.426,0,1.522,.234,4.29,.61)
 show(road|CAB)
 top('trim',0,.567,-.174,1.79,1.77,.38)
 plate('trim',0,.859,.57,1.86,.614,-1,.55)
 show(NEAR)
 for(const s of [-1,1])box('black',.577*s,.34,0,.11,.215,4.418)
 for(const z of [frontAxle,rearAxle]){
  rod('black',[-.83,hubY,z],[.83,hubY,z],.094,8)
  rod('steel',[-.155,hubY,z],[.155,hubY,z],.145,8,.61)
 }
 rod('steel',[-.675,.282,1.924],[-.684,.259,2.314],.061,10,.59)
 rod('black',[-.684,.259,2.314],[-.684,.259,2.318],.051,10,.38)
}
function wheels(m){
 const {face,box,show,rod}=m
 for(const z of [frontAxle,rearAxle])for(const s of [-1,1]){
  const axis=normalX(s),r=.38
  const flat=(u,v,w)=>[u*s,hubY+w*sin(v),z+w*cos(v)]
  // A folded lip and a recessed inner tub follow the tire all the way round.
  show(road)
  const arch=(i,x,w)=>flat(x,.078+(PI-.156)*i/10,w)
  const edge=(x,w)=>x+(w-.4)*.012
  for(let i=0;i<10;i++){
   const a=arch(i,1.01,.435),b=arch(i+1,1.01,.435)
   face('black',[a,b,arch(i+1,.661,.435),arch(i,.661,.435)],[0,-1,0],.32)
   face('trim',[a,b,arch(i+1,1.013,.486),arch(i,1.013,.486)],axis,[.39,.39,.97,.97])
   const d=arch(i+1,.925,.506),e=arch(i,.925,.506)
   d[0]=s*edge(.925,d[1]);e[0]=s*edge(.925,e[1])
   face('enamel',[arch(i,1.013,.486),arch(i+1,1.013,.486),d,e],Y,[1.06,1.06,.36,.36])
  }
  const tub=Array.from({length:11},(_,i)=>arch(i,.67,.481))
  face('black',tub,axis,.23,tub.map(p=>[.5+p[2]-z,p[1]]))
  show(NEAR)
  const flap=z+.486
  box('trim',.889*s,.288,flap,.226,.37,.039,.69)
  box('black',.889*s,.112,flap,.21,.043,.045,.53)
  for(const [mode,n] of [[NEAR,24],[MID,12],[FAR,8]]){
   show(mode)
   const nested=mode===NEAR
   const ring=(i,x,r)=>flat(x,tau*i/n,r)
   const radial=i=>[0,sin(tau*i/n),cos(tau*i/n)]
   function outside(i,x1,r1,x2,r2,t,k,slope=false){
    const p=[ring(i,x1,r1),ring(i+1,x1,r1),ring(i+1,x2,r2),ring(i,x2,r2)]
    const u=i%4*.25
    const uv=t==='wheel'?p.map(q=>[.5-s*(q[2]-z)/.774,.5+(q[1]-hubY)/.774]):rectUV(u,0,u+.25,1)
    const a=radial(i),b=radial(i+1)
    face(t,p,slope?a:axis,k,uv,slope?[a,b,b,a]:null)
   }
   const disc=(x,r,t,k,out=axis)=>{
    const pts=Array.from({length:n},(_,i)=>ring(i,x,r))
    face(t,pts,out,k,pts.map(p=>[.5-s*(p[2]-z)/.774,.5+(p[1]-hubY)/.774]))
   }
   disc(nested?.768:.758,nested?.353:r,'trim',.47,normalX(-s))
   if(nested){
    for(let i=0;i<n;i++){
     outside(i,.768,.353,.8,r,'trim',.68,true)
     outside(i,.8,r,.986,r,'tread',.92,true)
     outside(i,.986,r,1.024,.352,'wheel',1.12)
     outside(i,1.024,.352,1.042,.286,'wheel',1.05)
     outside(i,1.042,.286,1.025,.223,'wheel',.95)
     outside(i,1.025,.223,1.048,.212,'chrome',.75)
     outside(i,1.048,.212,1.025,.19,'wheel',1)
    }
    disc(1.025,.19,'wheel',.89)
    rod('steel',[s*1.025,hubY,z],[s*1.047,hubY,z],.074,12,.88)
    rod('chrome',[s*1.047,hubY,z],[s*1.061,hubY,z],.054,12,.74,.047)
    rod('trim',[s*1.061,hubY,z],[s*1.064,hubY,z],.035,10,.75)
   }else{
    for(let i=0;i<n;i++)outside(i,.758,r,1.026,r,'tread',.84,true)
    disc(1.026,r,'wheel',.98)
   }
  }
 }
}


// Crown of the bonnet, recessed light surrounds and the painted front clip.
function front(m){
 const {face,box,show,top,plate,side,rod,loaf}=m
 const nose=normalZ(-1)
 show(outer|CAB)
 const rows=[[-2.213,.846,1.054],[-2.112,.914,1.073],[-1.091,.914,1.154],[-.97,.914,1.163]]
 const ridges=[[-1,0],[-.876,.018],[-.72,.018],[-.674,.035],[-.53,.035],[-.477,.028],[0,.038]]
 ridges.push(...ridges.slice(0,-1).reverse().map(([u,h])=>[-u,h]))
 for(let i=1;i<rows.length;i++){
  for(let j=1;j<ridges.length;j++){
   const point=(a,b)=>{
    const [z,w,y]=rows[a],[scale,h]=ridges[b]
    return [scale*w,y+h*(a===0?.18:a===1?.58:1),z]
   }
   const pts=[point(i-1,j-1),point(i-1,j),point(i,j),point(i,j-1)]
   // The hood map is projected over the whole stamping.
   face('hood',pts,Y,1,pts.map(([x,y,z])=>[.5+x/1.89,(z+2.213)/1.243]))
  }
 }
 show(road|CAB)
 for(const s of [-1,1]){
  rod('trim',[.781*s,1.082,-2.117],[.775*s,1.183,-1.081],.006,4,.77)
 }
 box('black',0,1.161,-.982,1.825,.039,.117)
 for(const x of [-.556,.509])top('vent',x,1.182,-.989,.46,.094,.9)
 show(outer)
 plate('enamel',0,.737,-2.212,1.773,.647,-1)
 plate('black',0,.724,-2.22,1.759,.461,-1)
 plate('grille',0,.74,-2.232,1.002,.344,-1)
 box('bumper',0,.446,-2.266,1.93,.185,.154,.87)
 plate('plate',0,.438,-2.377,.467,.155,-1)
 for(const s of [-1,1]){
  plate('lens',s*.681,.795,-2.24,.273,.159,-1,.97)
  plate('amber',s*.681,.614,-2.238,.284,.07,-1)
  side('amber',s*.978,.791,-1.994,.155,.067,s)
 }
 show(road)
 box('chrome',0,.952,-2.228,1.78,.033,.054,.79)
 box('chrome',0,.535,-2.238,1.763,.027,.054,.67)
 box('enamel',0,1.016,-2.224,1.729,.081,.028)
 box('trim',0,.502,-2.326,1.896,.046,.07)
 box('trim',0,.438,-2.349,.498,.17,.049,.72)
 box('trim',0,.324,-2.245,1.794,.091,.105,.65)
 box('steel',0,.736,-2.239,1.027,.02,.015)
 box('chrome',0,.736,-2.253,.13,.095,.03,.93)
 plate('badge',0,.736,-2.272,.116,.084,-1)
 for(const s of [-1,1]){
  box('chrome',s*.513,.735,-2.239,.027,.422,.041,.77)
  box('chrome',s*.872,.744,-2.22,.019,.395,.043,.71)
  box('steel',s*.683,.793,-2.232,.313,.204,.012,.94)
  box('steel',s*.687,.606,-2.229,.306,.102,.012,.79)
  loaf('trim',s*.915,-2.216,[[.351,.048,.121,.024],[.371,.066,.148,.046],
    [.513,.066,.148,.046],[.54,.058,.144,.037]],.86)
  plate('steel',s*.904,.499,-2.367,.066,.016,-1,.8)
  box('black',s*.457,.445,-2.333,.104,.226,.073)
  box('chrome',s*.455,.445,-2.375,.016,.171,.013,.74)
  plate('amber',s*.846,.785,-2.243,.025,.185,-1)
 }
 show(NEAR)
 for(const s of [-1,1]){
  for(const y of [.653,.825])box('chrome',s*.251,y,-2.241,.472,.007,.017,.49)
  for(const x of [.6,.752])rod('steel',[x*s,.447,-2.343],[x*s,.447,-2.352],.023,6,.79)
  box('steel',s*.572,.335,-2.275,.154,.09,.097)
  for(const d of [-1,1])rod('rust',[s*.572+.043*d,.34,-2.309],[s*.572+.023*d,.255,-2.339],.017,6,.94)
  rod('rust',[s*.572+.027,.255,-2.339],[s*.572-.027,.255,-2.339],.018,6,.89)
 }
}
function cargo(m){
 const {show,box,plate,side,top,loaf,rod}=m
 show(outer)
 plate('gate',0,.824,2.225,1.755,.69,1)
 box('bumper',0,.446,2.268,1.926,.161,.164,.87)
 plate('plate',0,.438,2.368,.467,.155,1)
 box('trim',0,1.045,2.225,.274,.107,.024)
 box('chrome',0,1.035,2.244,.227,.026,.026,.73)
 top('steel',0,.678,1.369,1.762,1.635,.49)
 // The forestry bed carries an equipment trunk, a lashed canvas roll,
 // a pallet of survey stakes, and a service can.
 // Leave the front of the bed open above the low trunk. Convoy clones
 // carry their larger supply crate here (z=1.145, y=1.055).
 box('case',0,.851,1.182,1.52,.348,.886,.84)
 box('case',0,1.036,1.182,1.555,.095,.902)
 box('crate',-.343,.951,1.863,.858,.545,.458)
 box('crate',.188,.852,1.875,.165,.352,.434)
 for(const s of [-1,1]){
  side('steel',s*.851,.884,1.415,1.511,.524,-s,.58)
  top('ivory',s*.898,1.169,1.411,.145,1.601)
  plate('red',s*.837,.816,2.234,.096,.397,1)
 }
 show(road)
 top('ivory',0,1.173,2.152,1.748,.146)
 plate('enamel',0,.925,2.113,1.731,.47,-1,.79)
 plate('enamel',0,.894,.665,1.784,.56,1,.81)
 plate('hazard',0,.582,2.232,1.443,.059)
 box('trim',0,.502,2.32,1.887,.031,.085)
 for(const s of [-1,1]){
  box('trim',s*.84,.832,2.222,.163,.539,.013)
  plate('lens',s*.838,.706,2.24,.102,.074)
  plate('amber',s*.838,.989,2.24,.103,.089)
  loaf('trim',s*.914,2.231,[[.355,.051,.119,.022],[.368,.068,.138,.046],
    [.5,.068,.138,.046],[.53,.059,.13,.038]],.86)
  box('chrome',s*.302,.467,2.351,.025,.029,.021,.58)
  box('strap',s*.443,.99,1.182,.063,.216,.916,.64)
  box('steel',s*.443,1.021,1.64,.106,.147,.04)
  box('strap',-.343+s*.293,.973,1.863,.052,.522,.464,.82)
 }
 // Handled auxiliary fluid can, with rolled shoulders and a filler cap.
 loaf('rust',.549,1.857,[[.684,.154,.219,.033],[1.281,.154,.219,.034],[1.341,.138,.185,.026]])
 for(const z of [1.777,1.964])box('rust',.54,1.376,z,.083,.086,.044)
 box('rust',.54,1.425,1.867,.075,.039,.229)
 rod('black',[.581,1.335,1.699],[.581,1.397,1.699],.046,8,.83)
 rod('canvas',[-.744,1.374,1.824],[.042,1.374,1.824],.131,12)
 for(const x of [-.591,-.137])rod('strap',[x-.022,1.374,1.824],[x+.022,1.374,1.824],.139,12,.52,.139,false)
 show(NEAR)
 for(const x of [-.591,-.137])box('steel',x,1.509,1.864,.073,.024,.059)
 for(const z of [1.103,1.438,1.676])for(const s of [-1,1])box('rust',s*.918,1.164,z,.057,.018,.08,.56)
 for(const [x,z] of [[.157,1.919],[.211,1.905],[.148,1.867],[.212,1.824],[.163,1.8],[.182,1.717]]){
  const y=1.286+.105*sin(z*13)
  box('oak',x,(1+y)/2,z,.047,y-1,.047)
  box('red',x,y,z,.048,.043,.048,.66)
  top('ivory',x,y+.023,z,.035,.035,.8)
 }
 plate('warning',.546,1.167,2.077,.181,.132,1,.79)
 top('badge',0,1.087,1.154,.279,.283,.69)
 for(const s of [-1,1]){
  rod('rust',[.549+s*.102,.789,2.074],[.549-s*.102,1.063,2.074],.015,6,.71)
  box('strap',-.343+.26*s,1.231,1.865,.059,.031,.457)
 }
 for(const s of [-1,1]){
  plate('black',s*.733,.831,2.228,.019,.616)
  for(const y of [.65,.753,.94,1.042])plate('steel',s*.837,y,2.241,.124,.013)
 }
 box('black',0,.301,2.246,.131,.124,.21)
 plate('steel',0,.301,2.354,.097,.074)
 plate('black',0,.301,2.356,.075,.052)
}


function cab(m,windows){
 const {face,box,show,loaf,plate,side,rod}=m
 show(outer|CAB)
 // The pillar slope follows the windshield rake. The roof sweeps into
 // a curved shoulder above the door openings and a separate rain gutter.
 loaf('ivory',0,0,[[1.842,.857,.622,.062,.047],[1.896,.928,.672,.07,.047],
  [1.947,.883,.649,.073,.047],[1.976,.733,.58,.084,.047]])
 face('leather',[[-.863,1.84,-.579],[.863,1.84,-.579],[.863,1.84,.669],[-.863,1.84,.669]],[0,-1,0],.58)
 windows.show(outer|CAB)
 windows.face('glass',[[-.878,1.179,-.943],[.878,1.179,-.943],[.782,1.858,-.551],[-.782,1.858,-.551]],
   normalZ(-1),1,rectUV(1,0,0,1))
 windows.plate('glass',0,1.51,.535,1.548,.61)
 plate('enamel',0,1.19,.563,1.785,.125)
 plate('trim',0,1.19,.55,1.785,.119,-1,.67)
 box('trim',0,1.25,.538,1.54,.033,.066)
 box('trim',0,1.811,.538,1.54,.08,.075)
 for(const s of [-1,1]){
  windows.face('glass',[[.906*s,1.165,-.914],[.906*s,1.165,.486],[.812*s,1.85,.486],[.812*s,1.85,-.548]],normalX(s),1,rectUV(.15,.03,.95,.95))
  rod('enamel',[s*.899,1.134,-.966],[s*.799,1.872,-.525],.074,7,1,.069)
  face('enamel',[[s*.921,1.15,.413],[s*.921,1.15,.606],[s*.817,1.862,.602],[s*.817,1.862,.41]],normalX(s),.89)
  face('enamel',[[s*.921,1.15,.606],[s*.718,1.15,.59],[s*.705,1.854,.574],[s*.817,1.862,.602]],Z)
  face('trim',[[s*.883,1.15,.417],[s*.883,1.15,.592],[s*.79,1.862,.575],[s*.79,1.862,.41]],normalX(-s),.63)
  box('black',s*.921,1.176,-.246,.068,.052,1.361)
  box('trim',s*.993,1.304,-.733,.255,.038,.064)
  show(FAR)
  box('trim',1.127*s,1.387,-.716,.246,.205,.081)
  show(road|CAB)
  loaf('trim',1.127*s,-.721,[[1.285,.107,.033,.022],[1.304,.127,.049,.022],
    [1.474,.127,.049,.018],[1.492,.11,.041,.018]],.84)
  plate('steel',s*1.127,1.447,-.772,.178,.011,-1,.67)
  show(outer|CAB)
  plate('mirror',s*1.127,1.394,-.667,.199,.151,1,.51)
 }
 show(road|CAB)
 rod('black',[-.791,1.819,-.568],[.791,1.819,-.568],.033,6)
 for(const s of [-1,1]){
  rod('trim',[s*.849,1.162,-.929],[s*.737,1.873,-.499],.047,7,.66)
  rod('trim',[s*.902,1.174,-.614],[s*.818,1.847,-.477],.017,5)
  rod('black',[s*.904,1.16,.415],[s*.792,1.865,.416],.019,5)
  box('trim',.84*s,1.812,-.074,.071,.081,1.036)
  box('chrome',s*.952,1.183,-.208,.019,.027,1.232,.67)
  box('trim',s*.91,1.875,.051,.041,.037,1.264)
  rod('chrome',[s*1.003,1.251,-.792],[s*1.11,1.289,-.777],.018,6,.76)
  box('trim',s*.943,1.263,-.771,.057,.161,.103)
  // Parked wipers with blades sitting just off the sloping glass.
  const u=s*.408
  rod('black',[u-.194,1.178,-.959],[u+.101,1.213,-.933],.011,5,.72)
  rod('black',[u-.186,1.223,-.929],[u+.408,1.265,-.906],.013,5,.62)
 }
 // Restrained service beacon and a rack protect the rear window.
 show(outer)
 box('trim',0,1.866,.708,1.851,.071,.074)
 for(const s of [-1,1])box('trim',s*.889,1.523,.705,.067,.73,.076)
 rod('trim',[.406,1.982,.32],[.406,2.021,.32],.116,10)
 rod('amber',[.406,2.021,.32],[.406,2.17,.32],.106,12,1.31,.089)
 show(road)
 for(let i=-3;i<=3;i++)box('steel',i*.218,1.543,.718,.025,.623,.037,.81)
 for(const y of [1.266,1.672])box('steel',0,y,.692,1.747,.028,.032,.73)
 rod('trim',[.406,2.168,.32],[.406,2.184,.32],.092,10)
 rod('trim',[-.616,1.947,.349],[-.667,2.707,.574],.009,5,.84,.0035)
 rod('black',[-.616,1.946,.349],[-.619,2.02,.377],.031,8,.79,.021)
 plate('red',0,1.912,.723,.302,.047)
 show(NEAR)
 for(const s of [-1,1]){
  box('steel',.889*s,1.188,.722,.118,.139,.118)
  side('chrome',s*.952,1.191,.722,.086,.068,s,.44)
 }
}
const cx=-.39,cy=1.245,cz=-.644
function cockpit(m,windows,wheel){
 const {face,show,box,plate,top,rod,loaf}=m
 show(FAR|MID)
 // Twin canvas bucket seats and a low center console.
 for(const s of [-1,1]){
  const x=s*.418
  box('seat',x,1.009,.383,.674,.589,.158,.55)
  box('leather',x,1.421,.412,.423,.224,.164,.64)
 }
 show(detail)
 for(const s of [-1,1]){
  const x=s*.418
  box('black',x,.709,.106,.531,.254,.639,.57)
  loaf('seat',x,.081,[[.81,.334,.351,.062],[.903,.351,.346,.072],[.961,.314,.326,.089]],.86)
  loaf('seat',x,.359,[[.826,.319,.068,.023,-.037],[1.002,.334,.084,.035,-.014],
   [1.262,.317,.082,.033,.029],[1.309,.28,.061,.041,.033]],.73)
  loaf('leather',x,.415,[[1.338,.172,.054,.022,-.002],[1.369,.206,.078,.031],
   [1.515,.195,.072,.036,.015],[1.541,.164,.059,.031,.016]],.76)
  for(const u of [-1,1]){
   rod('chrome',[x+u*.119,1.286,.396],[x+u*.119,1.347,.411],.016,6,.64)
   loaf('leather',x+u*.281,.272,[[.875,.054,.075,.025,-.068],[.981,.059,.099,.029,-.033],
     [1.241,.05,.072,.026,.056],[1.297,.036,.053,.022,.073]],.82)
   const sx=x+u*.218
   rod('strap',[sx,.964,.25],[sx,1.253,.301],.006,4,.69,.006,false)
  }
  for(let i=-2;i<=2;i++)plate('seat',x+.086*i,1.105,.275,.079,.299,-1,.94,.15)
  plate('trim',x,1.432,.336,.24,.075,-1,.74,.084)
  plate('strap',x,1.432,.331,.219,.061,-1,.92,.084)
  const r=.776*s
  box('trim',r,1.073,.242,.077,.395,.144)
  box('steel',r,1.166,.161,.088,.057,.045)
 }
 // Marked-up district map, folded over a survey notebook on the seat.
 box('leather',.455,.977,-.012,.247,.026,.302,.71)
 top('chart',.452,.992,-.013,.213,.272,.92)
 rod('enamel',[.509,.999,-.108],[.335,.999,-.159],.006,5,.93)
 rod('oak',[.335,.999,-.159],[.309,.999,-.167],.006,5,.92,.001)
 plate('black',0,.731,-.894,1.782,.471)
 box('black',0,.805,.047,.181,.475,.841)
 top('leather',0,1.047,.087,.181,.586)
 rod('trim',[.031,.832,-.426],[.018,1.064,-.389],.021,8)
 loaf('leather',.018,-.39,[[1.035,.026,.028,.012],[1.064,.049,.052,.027],
   [1.09,.044,.047,.026],[1.099,.034,.037,.016]])
 rod('steel',[.018,1.099,-.391],[.018,1.101,-.391],.025,10,.82)
 // Cowl and hooded instrument recess.
 show(road|CAB)
 box('trim',0,1.052,-.826,1.768,.236,.369,.77)
 box('trim',0,1.194,-.818,1.774,.101,.326,.85)
 plate('leather',.078,1.136,-.632,1.57,.194,1,.56,-.164)
 box('leather',cx,1.264,-.798,.736,.208,.237,.53)
 show(detail)
 box('black',cx,1.368,-.776,.692,.047,.254)
 box('steel',cx,1.352,-.646,.658,.012,.014,.62)
 for(const s of [-1,1]){
  box('trim',cx+s*.322,1.24,-.744,.045,.191,.224)
  top('black',cx+s*.311,1.343,-.72,.071,.199)
 }
 // Put illuminated readouts on the transparent pass. This preserves
 // their backlight even when the opaque pass is CPU-assisted.
 windows.show(detail)
 windows.plate('gauge',cx,cy,cz,.516,.17,1,1.19,-.304)
 windows.plate('radio',.111,1.213,-.583,.211,.092,1,1.15)
 for(const [x,r] of [[cx,.072],[cx-.158,.045],[cx+.158,.045]]){
  for(let i=0;i<20;i++){
   const edge=(j,v)=>{
    const y=v*sin(tau*j/20)
    return [x+v*cos(tau*j/20),cy+y,cz-.304*y+.004]
   }
   face('chrome',[edge(i,r),edge(i+1,r),edge(i+1,r+.004),edge(i,r+.004)],Z,.8)
  }
 }
 // The transparent pass also carries a tiny live needle. This keeps it
 // on the GPU even when CPU assist draws the opaque cab.
 windows.show(CAB)
 const at=(x,y)=>[cx+x,cy+y,cz-.304*y+.009]
 windows.face('white',[at(-.004,-.015),at(.004,-.015),at(.0017,.062),at(-.0017,.062)],Z,
  Array(4).fill([2.1,.37,.074]))
 rod('chrome',[cx,cy,cz+.005],[cx,cy,cz+.018],.009,12)
 rod('black',[cx,cy-.127,-.659],[cx,1.232,-.391],.051,10,.58)
 // Knurled radio dials, a frequency readout, push keys and heater ducts.
 box('trim',.111,1.179,-.638,.315,.221,.081,.71)
 box('steel',.111,1.212,-.598,.293,.116,.026,.69)
 for(const s of [-1,1]){
  rod('black',[.111+.121*s,1.209,-.586],[.111+.121*s,1.209,-.564],.02,9)
  rod('chrome',[.111+.121*s,1.209,-.564],[.111+.121*s,1.209,-.562],.014,9,.73)
 }
 for(let i=0;i<8;i++)box(i===5?'red':'trim',.006+i*.03,1.139,-.59,.021,.018,.041)
 plate('vent',.111,1.092,-.593,.278,.052)
 plate('vent',-.808,1.167,-.62,.102,.089)
 plate('vent',.728,1.172,-.62,.173,.09)
 box('leather',.453,1.141,-.629,.322,.163,.043)
 box('chrome',.45,1.179,-.603,.098,.018,.027,.7)
 plate('warning',.347,1.117,-.602,.065,.053)
 plate('console',.696,1.086,-.606,.141,.079,1,.71)
 for(const s of [-1,1]){
  box('leather',s*.431,1.817,-.499,.546,.079,.138,.82)
  if(s<0){
   plate('warning',-.543,1.818,-.427,.081,.059,1,.62)
   box('strap',-.339,1.814,-.491,.04,.084,.142,.8)
   plate('chart',-.311,1.791,-.422,.092,.097,1,.64)
   plate('strap',-.339,1.814,-.418,.04,.082,1,.68)
  }
 }
 box('trim',.058,1.754,-.533,.304,.099,.058)
 box('steel',.059,1.794,-.568,.032,.161,.026,.62)
 plate('mirror',.058,1.754,-.5,.28,.079,1,.52)
 // The third child rotates about its own hub, as expected by pose().
 wheel.show(detail)
 const ringPoint=(i,r,h)=>[(r+.014)*cos(tau*i/32),(r+.014)*sin(tau*i/32),h]
 const arc=[[.196,-.005],[.201,-.016],[.221,-.014],[.229,.001],[.222,.016],[.202,.018],[.196,.006],[.196,-.005]]
 for(let i=0;i<32;i++)for(let j=1;j<arc.length;j++){
  const [q,w]=arc[j-1],[r,h]=arc[j]
  const a=ringPoint(i,q,w),b=ringPoint(i+1,q,w),c=ringPoint(i+1,r,h),d=ringPoint(i,r,h)
  const v=(i+.5)*tau/32
  const out=[(h-w)*cos(v),(h-w)*sin(v),q-r]
  wheel.face(j===4?'trim':'leather',[a,b,c,d],out,j===4?.91:.68)
 }
 for(const s of [-1,1]){
  wheel.face('trim',[[s*.034,-.043,0],[s*.229,.011,.004],[s*.221,.053,.004],[s*.033,.024,0]],Z)
  wheel.face('steel',[[s*.042,-.024,.004],[s*.197,.017,.008],[s*.191,.039,.008],[s*.042,.014,.004]],Z)
  wheel.face('trim',[[s*.041,-.017,0],[s*.087,-.211,.002],[s*.045,-.227,.002],[s*.008,-.061,0]],Z)
  for(const k of [0,1,2,3]){
   const x=(.071+.03*k)*s
   wheel.rod('black',[x,.009*k-.002,.004],[x,.009*k-.002,.012],.009,6)
  }
 }
 wheel.rod('black',[0,0,-.067],[0,0,.016],.075,18)
 wheel.rod('chrome',[0,0,.017],[0,0,.021],.061,18,.94)
 wheel.plate('badge',0,0,.024,.082,.082)
}


// CPU assist understands the standard diffuse map and vertex colours.
// In the regular renderer add a restrained horizon reflection to paint and
// a sharper roll-off on stamped steel. The gauge faces also remain legible
// under the roof when the road has gone dark.
function enamelMaterial(map){
 const solid=new T.MeshLambertMaterial({map,vertexColors:true})
 solid.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float varnish; varying float finish;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    finish=varnish;
  `)
  shader.fragmentShader='varying float finish;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(finish>.03){
      vec3 eye=normalize(vViewPosition);
      vec3 ray=reflect(-eye,normal);
      float sky=smoothstep(-.36,.42,dot(ray,viewMatrix[1].xyz));
      float grazing=1.-clamp(dot(eye,normal),0.,1.);
      vec3 wash=mix(vec3(.053,.041,.03),vec3(.112,.18,.25),sky);
      #if NUM_HEMI_LIGHTS > 0
        wash*=hemisphereLights[0].skyColor;
      #endif
      float edge=grazing*grazing*grazing;
      outgoingLight+=wash*finish*(.39+.87*edge);
      #if NUM_DIR_LIGHTS > 0
        float glint=max(0.,dot(directionalLights[0].direction,ray));
        glint*=glint; glint*=glint; glint*=glint; glint*=glint;
        outgoingLight+=glint*glint*reflectedLight.directDiffuse*finish*1.7;
      #endif
    }
    #include <opaque_fragment>
  `)
 }
 return solid
}
function windshield(ctx,map){
 const glass=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
 glass.forceSinglePass=true
 const speed={value:0},brightness={value:1}
 glass.onBeforeRender=()=>{
  speed.value=ctx.drive?.speed||0
  brightness.value=1-.88*(ctx.climate?.night||0)
 }
 glass.onBeforeCompile=shader=>{
  shader.uniforms.speedKmh=speed
  shader.uniforms.skyLevel=brightness
  shader.vertexShader='attribute float varnish; varying float film; uniform float speedKmh;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    film=varnish;
    if(film>1.5){
      float a=2.3-clamp(speedKmh,0.,80.)*.0575;
      vec2 hub=vec2(${cx},${cy});
      vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy-hub);
      transformed=vec3(hub+p,${cz+.009}-.304*p.y);
    }
  `)
  shader.fragmentShader='varying float film; uniform float skyLevel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(film>=0.&&film<1.5){
      outgoingLight*=skyLevel;
      if(gl_FrontFacing){
        diffuseColor.a=min(.94,.27+diffuseColor.a);
        outgoingLight=mix(outgoingLight,skyLevel*vec3(.052,.092,.117),.52);
      }
    }
    #include <opaque_fragment>
  `)
 }
 return glass
}
// Object3D.copy preserves the class prototype, unlike a callback assigned
// to a single instance. Pick the range again for each clone before its draw.
class TruckPart extends T.Mesh {
 onBeforeRender(renderer,scene,camera,g){
  const p=this.parent.position,q=camera.position,dx=q.x-p.x,dz=q.z-p.z
  const d=dx*dx+dz*dz+(q.y-1)*(q.y-1)
  const size=renderer.domElement.height*camera.projectionMatrix.elements[5]
  const near=T.MathUtils.clamp(size*.011,3.7,13)
  const mid=T.MathUtils.clamp(size*.024,11,30)
  const i=d<1&&q.y>1.24&&q.y<1.86?3:d<near*near?2:d<mid*mid?1:0
  const range=g.userData.ranges[i]
  g.setDrawRange(range[0],range[1])
 }
}
function footprint(ctx){
 const v=[],uv=[],ix=[]
 function oval(x,z,w,d){
  const i=v.length/3
  for(const [u,t] of fullUV){
   v.push(x+w*(u-.5),0,z+d*(.5-t));uv.push(u,t)
  }
  ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 oval(0,0,3.71,6.34)
 oval(0,0,2.68,5.67)
 for(const x of [-.895,.895])for(const z of [frontAxle,rearAxle])oval(x,z,.849,1.028)
 const g=new T.BufferGeometry()
 g.setIndex(ix)
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const mesh=new T.Mesh(g,ctx.shade)
 mesh.position.y=.028
 return mesh
}
export function fleet(ctx){
 const group=new T.Group(),bodywork=shell(),glass=shell(),wheel=shell()
 body(bodywork)
 wheels(bodywork)
 front(bodywork)
 cargo(bodywork)
 cab(bodywork,glass)
 cockpit(bodywork,glass,wheel)
 const atlas=surfaceMap('forestry'),finish=enamelMaterial(atlas)
 const main=new TruckPart(bodywork.finish(),finish)
 const panes=new TruckPart(glass.finish(),windshield(ctx,atlas))
 const steering=new TruckPart(wheel.finish(),finish)
 main.name='District 7 forestry truck'
 panes.name='Cab windows and speedometer'
 steering.name='Steering wheel'
 main.receiveShadow=steering.receiveShadow=true
 steering.position.set(cx,1.234,-.38);steering.rotation.x=-.34
 group.add(main,panes,steering,footprint(ctx))
 return group
}
