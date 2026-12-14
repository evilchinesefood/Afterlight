import * as T from 'three'
import {shapes,surfaceMap} from './prop-shapes'
import {stores} from './street-tiles'
import {addRelayMast} from './mast'
import {scenery} from './scenery'

const {PI,sin,cos}=Math
const metal=[0xc0c2bd,'metal'],brass=[0xe0b568,'metal'],dark=[0x212624,'polymer']
const strap=[0x443e31,'strap'],wood=[0xeacf9d,'wood'],black=[0x0e1311,'white'],white=0xffffff
const up=[0,1,0],face=[0,0,1],toolColor=[0,0xfe9e31,0x43b4ac,0xf3653a,0xcca656,0x4acce4]
const front=(s)=>[0,0,s]
function workshop(){
 const parts=shapes(stores,{shade(x,y,z,n){
   return (1-.51*Math.max(0,1-y*4))*(1-.32*Math.max(-n.y,0))
 }})
 const {box,quad,patch,fan}=parts
 function print(x,y,z,w,h,material,s=1){
   const a=x-w*.5,b=x+w*.5,p=y-h*.5,q=y+h*.5
   quad([a,p,z],[b,p,z],[b,q,z],[a,q,z],material,front(s),s<0)
 }
 function top(x,y,z,w,d,material){
   const a=x-w*.5,b=x+w*.5,p=z+d*.5,q=z-d*.5
   quad([a,y,p],[b,y,p],[b,y,q],[a,y,q],material,up)
 }
 // Moulded case with bevels around the top, bottom and vertical corners.
 function shell(x,y,z,w,h,d,corner,m,t=.012){
   const half=w/2,depth=d/2
   const points=[[1,1,corner,0],[1,1,0,corner],[1,-1,0,corner],[1,-1,corner,0],
     [-1,-1,corner,0],[-1,-1,0,corner],[-1,1,0,corner],[-1,1,corner,0]]
   function loop(a,b,c){
     return points.map(([sx,sz,q,r])=>{
       const u=sx*(half-q-a),v=sz*(depth-r-a)
       return [x+u,y+b,z+v,u/w+.5,.5-v/d,c]
     })
   }
   const edges=[loop(t,0,.72),loop(0,t,.915),loop(0,h-t,1),loop(t,h,1.17)]
   for(let i=0;i<8;i++){
     const j=(i+1)%8
     const normal=[points[i][0]+points[j][0],0,points[i][1]+points[j][1]]
     patch(edges.map(([...row],v)=>[i,j].map((n,a)=>{
       const [X,Y,Z,,,gain]=row[n]
       return [X,Y,Z,a,[0,.09,.91,1][v],gain]
     })),m,normal)
   }
   fan([x,y+h,z],edges[3],m,up)
 }
 function grip(x,y,z,w,sign){
   for(const q of [-1,1]){
     box(x+(w-.022)*.5*q,y,z,.036,.093,.077,dark)
     box(x+(w-.022)*.5*q,y+.022,z+sign*.041,.018,.021,.014,metal)
   }
   box(x,y+.011,z+sign*.047,w,.034,.044,metal)
   box(x,y+.011,z+sign*.047,w*.741,.045,.052,dark)
 }
 return {...parts,print,top,shell,grip}
}

function container(type,near){
 const b=workshop(),{box,top,print,shell,grip,rod}=b
 const med=type==='med',fuse=type==='fuse'
 const w=med?.915:fuse?.949:1.17,d=med?.58:fuse?.69:.727,H=med?.554:fuse?.497:.59
 const X=w/2,Z=d/2,t=H*.693
 const accent=[med?0xe4e1cc:fuse?0xffbd32:toolColor[type],'polymer']
 const base=[med?0xcc3823:fuse?0x596457:type===2||type===5?0x2b5052:0x444b44,'polymer']
 const lid=med?[0xe5dac6,'polymer']:fuse?[0xe98d18,'polymer']:base
 const code=[white,String(type)]
 if(near){
   shell(0,.015,0,w-.026,t-.015,d-.024,.048,base)
   shell(0,t-.022,0,w,.056,d,.038,dark)
   shell(0,t+.029,0,w-.006,H-t-.029,d-.011,.048,lid)
   // Rubber feet and reinforced corner bumpers.
   for(const s of [-1,1])for(const k of [-1,1]){
     box(s*(X-.081),.031,k*(Z-.047),.135,.062,.102,dark)
     box(s*(X-.056),t*.55,k*(Z-.041),.072,t-.015,.091,med?base:dark)
     box(s*(X-.053),H-.068,k*(Z-.041),.067,.122,.09,dark)
   }
   for(const x of [-1,1]){
     for(let i=0;i<3;i++)box(x*(X-.011),t*.46,(i-1)*.204,.038,t*.735,.055,base)
     box(x*X,t+.015,0,.029,.081,d*.72,dark)
     box(x*(X-.021),H+.011,0,.053,.037,d-.126,dark)
   }
 }else{
   box(0,t/2,0,w,t,d,base)
   box(0,t+(H-t)/2,0,w+.004,H-t,d+.005,lid)
   if(!med)box(0,t,0,w+.011,.047,d+.012,dark)
 }
 for(const s of [-1,1]){
   const z=s*Z
   if(near){
     box(0,t*.49,z,w*.569,.211,.024,dark)
     box(0,t*.146,z+s*.009,w*.47,.024,.034,accent)
     for(let i=0;i<6;i++){
       const x=(i<3?-1:1)*w*(.326+(i%3)*.031)
       box(x,t*.53,z,.018,t*.69,.034,dark)
     }
     // Fold-down side handle, two raised steel toggle catches.
     grip(0,H-.089,z+.017*s,w*.224,s)
     for(const q of [-1,1]){
       const x=q*w*.345
       box(x,H*.507,z+s*.024,.075,H-.012,.047,strap)
       box(x,t,z+s*.051,.112,.166,.048,dark)
       box(x,t+.008,z+s*.081,.089,.121,.029,metal)
       box(x,t-.028,z+s*.098,.07,.041,.027,black)
       box(x,t-.016,z+s*.119,.053,.028,.038,brass)
       print(x,t+.045,z+s*.098,.019,.019,[white,'bolt'],s)
     }
   }else{
     for(const x of [-w*.343,w*.343])box(x,t,z+s*.009,.096,.141,.032,metal)
   }
   print(0,t*.5,z+s*.017,w*.505,w*.143,code,s)
 }
 if(near){
   for(const s of [-1,1]){
     for(const k of [0,1,2,3]){
       box(0,H+.012,s*(Z-.065-.054*k),w*(k===0?.901:.71),.031,.033,lid)
     }
     box(w*.345*s,H+.031,0,.076,.031,d+.055,strap)
     box(w*.345*s,H+.058,.031,.105,.038,.119,metal)
     box(w*.345*s,H+.077,.031,.059,.014,.066,strap)
   }
   box(0,H+.021,0,w*.601,.054,d*.632,dark)
   box(0,H+.041,0,w*.573,.036,d*.589,med?base:lid)
   top(w*.209,H+.061,-d*.176,.099,.067,[white,'tag'])
   top(-w*.241,H+.061,-d*.176,.076,.067,[white,'arrow'])
   top(0,H+.06,d*.231,w*.486,.047,med?[0xf9e9c0,'white']:accent)
 }
 const y=H+(near?.064:.007)
 if(med)top(0,y,0,.282,.282,[white,'cross'])
 else top(0,y,.007,w*.515,w*.151,code)
 if(fuse&&near){
   // Twin sealed glass cylinders and cloth-insulated copper leads.
   for(const c of [-1,1]){
     const x=.425*c
     rod([x,H+.034,-.173],[x,H+.034,.173],.038,[0x8fbaae,'foil'],10)
     for(const k of [-1,1])rod([x,H+.034,.125*k],[x,H+.034,.188*k],.045,brass,10)
   }
   const points=[[-.439,-.167],[-.456,-.261],[-.413,-.298],[-.171,-.275],[.002,-.225],[.164,-.257],[.409,-.299],[.454,-.253],[.433,-.163]]
   for(let i=1;i<points.length;i++){
     const [x,z]=points[i-1],[X,Z]=points[i]
     rod([x,H+.087,z],[X,H+.087,Z],.012,[0xb44624,'white'],6)
   }
   top(0,H+.059,-.142,.218,.082,[white,'circuit'])
 }
 return b.build()
}

function provisionCrate(near){
 const b=workshop(),{box,print,top,shell,rod}=b
 const wood2=[0xcebb9d,'wood'],web=[0xc89f57,'strap']
 box(0,.065,0,1.096,.112,.691,dark)
 for(const s of [-1,1]){
   for(const k of [-1,1])box(.519*s,.282,.338*k,.089,.54,.092,wood2)
   if(near){
     for(let j=0;j<3;j++){
       const y=.113+j*.168
       box(0,y,.385*s,1.164,.158,.045,j%2?wood2:wood)
       box(s*.569,y,0,.049,.159,.768,wood2)
     }
     box(0,.261,s*.41,.593,.216,.027,dark)
     for(const k of [-1,1]){
       const x=.435*k
       box(x,.278,.418*s,.071,.526,.025,web)
       box(x,.392,.441*s,.098,.064,.033,metal)
       box(x,.39,.457*s,.065,.034,.011,web)
       box(s*.594,.28,k*.248,.03,.57,.085,wood)
       for(const z of [-.327,.327])box(s*.581,k>0?.513:.06,z,.045,.108,.121,metal)
     }
   }else{
     box(0,.261,.38*s,1.154,.458,.064,wood)
     box(.564*s,.28,0,.053,.471,.75,wood2)
   }
   print(0,.268,.428*s,.561,.172,[white,'supply'],s)
 }
 if(near){
   box(0,.23,0,1.086,.298,.713,[0x49372e,'fabric'])
   const olive=[0x9b995e,'fabric'],linen=[0xd8d3b1,'canvas']
   shell(-.228,.357,0,.476,.257,.601,.048,olive,.031)
   for(const s of [-1,1])box(-.228,.506,s*.208,.487,.238,.052,strap)
   top(-.217,.617,.014,.277,.14,[white,'tag'])
   for(const x of [.088,.259,.418])for(const z of [-.214,-.045]){
     const h=x>.26?.687:.622
     rod([x,.362,z],[x,h,z],.076,linen,10)
     rod([x,h-.051,z],[x,h+.003,z],.079,x>.15?metal:brass,10)
     rod([x,h+.002,z],[x,h+.013,z+.019],.019,dark,6)
   }
   shell(.239,.381,.169,.432,.271,.232,.012,[0xc5ae83,'polymer'])
   top(.238,.655,.16,.248,.115,[white,'arrow'])
   for(const x of [-.435,.435]){
     box(x,.628,0,.071,.024,.68,web)
     for(const s of [-1,1])box(x,.572,.366*s,.071,.185,.022,web,-.539*s)
   }
   // Loose top plank, pushed to one side.
   box(.461,.62,0,.117,.039,.921,wood2,-.168,.218,.051)
 }else{
   box(0,.521,0,1.065,.147,.648,[0x9b995e,'fabric'])
   top(0,.596,0,.679,.205,[white,'supply'])
 }
 return b.build()
}


// Weatherproof transmitter cabinet below the northern radio mast.
function receiver(near){
 const b=workshop(),{box,print,shell,rod,fan,grip}=b
 const olive=[0x626e5d,'polymer'],cream=[0xd5cbb4,'polymer'],orange=[0xee8332,'polymer']
 const face=0.382
 if(near){
   shell(0,.022,0,1.623,1.422,.701,.052,olive,.035)
   shell(0,1.423,.02,1.755,.098,.877,.053,orange)
   shell(0,.017,0,1.702,.143,.796,.038,dark)
   box(0,.861,.346,1.489,1.148,.057,black)
   box(.002,.88,.373,1.385,1.044,.018,dark)
 }else box(0,.751,0,1.637,1.512,.76,olive)
 const gauge=(x,y,mat,r)=>{
   const n=near?16:8
   if(near)rod([x,y,.407],[x,y,.445],r+.012,dark,n)
   fan([x,y,.449],Array.from({length:n},(_,i)=>[x+r*cos(i*2*PI/n),y+r*sin(i*2*PI/n),.449]),[white,mat],[0,0,1])
 }
 print(-.114,1.047,face+.006,1.062,.532,[white,'radio'])
 print(-.132,.586,face+.008,1.028,.362,[white,'vent'])
 print(.416,.561,face+.017,.222,.222,[white,'ac'])
 print(.477,1.055,face+.019,.228,.237,[white,'switches'])
 print(.474,1.259,.402,.211,.088,[white,'panel'])
 gauge(-.493,1.049,'dial',.116)
 gauge(-.181,1.049,'dial2',.116)
 print(.095,1.061,.406,.367,.199,[white,'speaker'])
 box(0,1.382,.39,1.374,.084,.046,metal)
 print(0,1.385,.418,1.344,.061,[white,'caution'])
 if(near){
   for(const s of [-1,1]){
     const x=.727*s
     box(x,.854,.386,.049,1.131,.085,metal)
     grip(x,.269,.343,.136,1)
     box(x,1.507,.019,.079,.074,.598,dark)
     box(x,.13,.426,.116,.125,.062,metal)
     print(x,.138,.458,.068,.068,[white,'bolt'])
     box(x,.954,.445,.064,.614,.046,dark)
     for(const q of [-1,1])rod([x,1+.172*q,.437],[x,1+.172*q,.517],.025,metal)
     rod([x,.829,.517],[x,1.173,.517],.028,cream)
     // Louvered side doors and latch pins.
     for(let j=0;j<9;j++)box(.818*s,.298+j*.05,0,.033,.036,.449,dark,0,0,-.33*s)
     for(const y of [.195,1.06])box(.816*s,y,.152,.051,.147,.031,metal)
     box(.829*s,1.043,-.047,.023,.177,.188,cream)
   }
   for(let i=0;i<6;i++)box(-.142,.443+i*.048,.403,.974,.014,.038,metal,-.37)
   for(const y of [.989,1.097]){
     rod([.434,y,.397],[.434,y,.467],.037,dark,13)
     rod([.434,y,.465],[.434,y,.475],.031,metal,13)
     box(.438,y+.014,.477,.008,.024,.007,black,0,0,-.35)
   }
   for(let i=0;i<8;i++)box(-.544+i*.072,.878,.405,.038,.039,.041,i===4?orange:cream,-.343)
   for(const x of [-.597,-.212])rod([x,.283,.351],[x,.283,.438],.043,metal)
   box(0,1.547,.116,.992,.077,.432,dark)
   box(0,1.542,.139,.906,.043,.411,metal)
   rod([-.48,1.531,0],[-.509,1.854,0],.029,metal)
   rod([-.509,1.841,0],[-.649,2.554,0],.011,dark)
   // Cables loop down from the outlets and disappear behind the mast.
   const cord=[[.576,.806,.41],[.586,.681,.592],[.499,.221,.667],[.714,.077,.55],[.94,.039,.399],[1.04,.047,.049],[1.021,.31,-.6],[1.16,1.28,-.973]]
   for(const s of [-1,1]){
     const p=cord.map(([x,y,z])=>[x*s,y,z])
     for(let j=1;j<p.length;j++)rod(p[j-1],p[j],.024,s<0?dark:[0x913819,'polymer'])
     rod([.576*s,.806,.378],[.576*s,.806,.486],.046,dark)
   }
 }
 box(.066,.307,.401,.479,.136,.096,black)
 box(.226,.81,.414,.727,.164,.088,dark)
 print(.414,.815,.461,.312,.121,[white,'channel'])
 return b.build()
}

function relayDisplay(ctx,texture,item){
 const b=workshop()
 b.print(.414,.815,.463,.312,.121,[white,'channel'])
 b.print(.065,.307,.453,.411,.088,[white,'signal'])
 for(let i=0;i<5;i++)b.box(-.086+i*.057,.811,.462,.036,.04,.024,[i<4?0xff702c:0x72d89a,'white'])
 const material=new T.MeshBasicMaterial({map:texture,vertexColors:true})
 const m=new T.Mesh(b.build(),material)
 m.name='North relay · receiver lights'
 m.position.set(item.x,0,item.z)
 ctx.scene.add(m)
 return (camera,time)=>{
   m.visible=item.d<45
   if(m.visible){
     const pulse=.5+.5*Math.sin(time*(item.taken?6.5:2.4))
     material.color.setScalar((item.taken?2.25:1.23)+pulse*.89)
   }
 }
}

export function storesMaterial(ctx){
 if(!ctx.storeSurface){
   const map=surfaceMap('stores')
   const material=new T.MeshLambertMaterial({map,vertexColors:true})
   material.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
       #include <emissivemap_fragment>
       totalEmissiveRadiance+=diffuseColor.rgb*.09;
     `)
   }
   material.name='Emergency stores'
   ctx.storeSurface=material
 }
 return ctx.storeSurface
}

export function placeStores(ctx,items){
 const material=storesMaterial(ctx)
 const cases=scenery(ctx,'Emergency cases',material,{moving:true,cast:false})
 const tower=scenery(ctx,'Relay station',material)
 const models={}
 let update
 for(const [idx,a] of items.entries()){
   const {type,x,z}=a,relay=type==='relay'
   const make=relay?receiver:type==='supply'?provisionCrate:n=>container(type,n)
   const model=models[type]||={geo:make(true),far:make(false)}
   const rot=x>0?-Math.PI/2:Math.PI/2
   const yaw=relay?0:rot+.086*Math.sin(idx*5.67)
   const city=Math.abs(x)<72&&Math.abs(z)<72||x>72&&Math.abs(z)<=38
   const y=idx<ctx.sites.length?.056:Math.abs(x)<5.53?-.006:city?-.016:-.04
   const bounds=model.geo.boundingBox
   if(!bounds)model.geo.computeBoundingBox()
   const size=model.geo.boundingBox.getSize(new T.Vector3())
   a.display={width:size.x,height:relay?1.579:size.y,depth:size.z,yaw,y,range:29}
   if(relay){
     tower.place(model,x,0,z,0,{near:12,range:124})
     addRelayMast(tower,x,z-1)
     update=relayDisplay(ctx,material.map,a)
   }else cases.place(model,x,y,z,yaw,{near:8.3,range:a.display.range,owner:a})
 }
 cases.bake();tower.bake()
 return update
}

export function reliefCase(ctx){
 const b=workshop(),{box,rod,shell,top,print,patch,grip}=b
 const green=[0x667052,'fabric'],orange=[0xff7d1e,'fabric'],whiteCloth=[0xfaf7df,'fabric']
 for(let i=-2;i<=2;i++)box(i*.315,.072,0,.297,.077,1.138,wood)
 for(const s of [-1,1])box(0,.023,s*.409,1.571,.05,.122,wood)
 shell(0,.111,0,1.426,.624,.961,.051,green,.034)
 shell(0,.715,0,1.51,.076,1.03,.047,dark)
 shell(0,.79,0,1.473,.18,1.007,.036,[0xf87821,'polymer'])
 for(const s of [-1,1]){
   box(.689*s,.491,0,.091,.73,1.001,dark)
   for(const end of [-1,1]){
     const x=.456*s,z=.537*end
     box(x,.565,0,.094,.912,1.044,strap)
     box(x,.739,z,.148,.211,.055,metal)
     box(x,.735,z+.031*end,.084,.133,.017,dark)
     box(x,.701,z+.048*end,.056,.079,.029,brass)
     box(x,.113,z,.132,.074,.069,dark)
     box(.696*s,.168,.438*end,.09,.106,.147,metal)
     rod([.699*s,.77,.441*end],[.683*s,.14,.454*end],.018,metal)
   }
   box(0,.419,s*.492,.681,.286,.051,dark)
   print(0,.425,s*.524,.635,.206,[white,'relief'],s)
   grip(0,.724,.523*s,.292,s)
   print(0,.884,.51*s,1.267,.079,[white,'caution'],s)
   print(s*.583,.434,s*.485,.133,.131,[white,'arrow'],s)
   box(.737*s,.476,0,.05,.321,.354,metal)
   const x=.765*s
   b.quad([x,.339,.141],[x,.339,-.141],[x,.618,-.141],[x,.618,.141],[white,'cross'],[s,0,0],s<0)
 }
 top(0,.973,.123,.626,.182,[white,'relief'])
 for(let i=0;i<8;i++){
   const folds=Array.from({length:12},(_,j)=>{
     const v=j/11
     return Array.from({length:5},(_,q)=>{
       const u=(i+q/4)/8
       const z=.217+v*1.39+.073*sin(u*24)*v
       const y=Math.max(.036,1.018-Math.max(0,z-.48)*1.68)
       return [(u-.5)*(1.13+v*.76)+v*.21,y+(.045+.186*v)*sin(u*8*PI)**2+.053*v*sin(z*18+u*7),-z]
     })
   })
   patch(folds,i%3===1?whiteCloth:orange,up)
 }
 rod([-.59,.977,.28],[-.59,1.157,.28],.076,dark,10)
 rod([-.59,1.138,.28],[-.59,1.172,.28],.076,metal,10)
 const mesh=new T.Mesh(b.build(),storesMaterial(ctx))
 mesh.receiveShadow=true
 return mesh
}
