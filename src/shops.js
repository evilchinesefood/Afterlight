import * as T from 'three'
import {shapes,surfaceMap} from './prop-shapes'
import {trade} from './street-tiles'
import {scenery} from './scenery'

export function shopSurface(ctx){
 if(ctx.retail)return ctx.retail
 const mat=new T.MeshLambertMaterial({map:surfaceMap('trade'),vertexColors:true})
 mat.name='Greyhaven goods'
 mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     float lit=step(1.21,max(max(vColor.r,vColor.g),vColor.b));
     totalEmissiveRadiance+=diffuseColor.rgb*(.117+lit*.55);
   `)
 }
 return ctx.retail=mat
}

const PI=Math.PI,front=[0,0,1],up=[0,1,0]
const print=key=>[0xffffff,key],ink=color=>[color,'white']
const white=ink(0xe6e0ca),coal=ink(0x252b2a),tin=print('chrome')
const assortments=[
 ['balm','red','vita','wash','mint','napkin','balm','tea'],
 ['auto','wash','auto','napkin','auto','red','coffee','wash'],
 ['milk','oat','coffee','cherry','can','tea','cola','sauce','pasta','mint','napkin'],
 ['mint','cherry','cola','red','wash','napkin','coffee','balm']
]
// A display has its own shelf plan. It never consumes the building's seed.
function fixtures(type,variant,high){
 const b=shapes(trade,{shade:(x,y,z,n)=>.83+.17*Math.max(0,n.y)+.072*Math.abs(n.z)})
 const {box,at,patch,quad,rod,fan}=b
 function sign(x,y,z,w,h,key,face=1,m=print(key)){
   const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2
   quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],m,[0,0,face],face<0)
 }
 function sheet(x,y,z,w,d,key){
   const l=x-w/2,r=x+w/2,t=z-d/2,b=z+d/2
   quad([l,y,b],[r,y,b],[r,y,t],[l,y,t],print(key),up)
 }
 function item(key,w,h,d){
   const r=w*.5
   if(high&&['coffee','can','cherry','cola','sauce'].includes(key)){
     const ring=(y,rad)=>Array.from({length:11},(_,i)=>{
       const angle=(i-5)*PI*.2
       return [rad*Math.sin(angle),y,rad*Math.cos(angle),Math.max(0,Math.min(1,.5+(i-5)*.166))]
     })
     const bottle=key==='sauce',H=bottle?h*.64:h
     const top=ring(H,r*.97)
     patch([ring(0,r*.95),ring(.016,r),ring(H-.016,r),top],print(key))
     fan([0,H,0],top,tin,up)
     if(bottle){
       patch([top,ring(h*.82,r*.58),ring(h*.9,r*.45)],ink(0xab3013))
       rod([0,h*.884,0],[0,h,0],r*.54,white,9)
     }else rod([0,H-.012,0],[0,H+.002,0],r*1.018,tin,9)
     return
   }
   const hasCap=high&&['auto','balm','wash','milk'].includes(key)
   const body=hasCap?h-.041:h
   box(0,body/2,0,w,body,d,key==='auto'?coal:white)
   sign(0,body/2,d*.5+.001,w,body,key)
   if(!high)return
   sign(0,body/2,-d*.5-.001,w,body,key,-1)
   if(hasCap){
     box(0,body+.006,0,w*.878,.018,d*.86,white)
     rod([.021,body,0],[.021,h,0],.036,key==='milk'?ink(0x3978ae):ink(0xa3381b),8)
   }else sheet(0,h+.001,0,w*.97,d*.89,'label')
 }
 function stock(){
   const goods=assortments[variant>>2]
   let seed=77877+variant*811
   const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
   for(const flip of [0,PI])at(0,0,0,flip,()=>{
     for(let n=0;n<4;n++){
       const y=.14+n*.41
       const row=rnd()
       if(high){
         sign(0,y,.368,3.52,.057,'panel')
         for(let j=0;j<5;j++)if((j+n+variant)%4!==0)
           sign(-1.46+j*.706,y,.372,.171,.055,j%2?'pricebar':'price')
       }
       const clusters=n===0||row<.34?1:2
       const start=rnd()>.5?0:1
       for(let g=0;g<clusters;g++){
         const group=g?1-start:start,key=goods[(rnd()*goods.length)|0]
         const num=1+Math.floor(rnd()*3)
         const tin=['cherry','coffee','cola','can','sauce'].includes(key)
         const w=tin?.121+rnd()*.032:.17+rnd()*.085
         const h=tin?(key==='sauce'?.292:.152+rnd()*.062):.213+rnd()*.104
         const d=tin?w:.128+rnd()*.041
         const x=-1.527+1.667*group+rnd()*(1.29-num*w)
         for(let j=0;j<num;j++){
           const z=.186+rnd()*.06,a=rnd()-.5
           const x0=x+j*(w+.039)
           if(high)at(x0,y+.035,z,a*(j===num-1?.99:.32),()=>item(key,w,h,d))
           else{
             const l=x0-w*.5,r=l+w,b=y+.035,t=b+h,f=z+d*.5
             quad([l,b,f],[r,b,f],[r,t,f],[l,t,f],print(key),front)
             quad([l,t,f],[r,t,f],[r,t,f-d],[l,t,f-d],white,up)
           }
         }
       }
     }
     if(high){
       sign(0,1.78,.369,3.51,.06,'panel')
       for(const s of [-1,1])sign(s*1.771,.931,.372,.044,1.79,'chrome')
     }
   })
 }
 function checkout(){
   const clay=ink(0xb8b8a7),black=ink(0x111513)
   const screen=[new T.Color(2.31,2.36,2.39),'till']
   at(.86,1.111,0,.036,()=>{
     box(0,.082,0,.619,.161,.553,coal)
     box(0,.203,0,.565,.125,.504,clay)
     box(0,.321,.132,.546,.152,.211,clay)
     box(0,.437,.166,.052,.259,.069,coal)
     box(0,.596,.166,.48,.239,.084,black)
     for(const s of [-1,1])sign(0,.601,.166+s*.043,.436,.189,null,s,screen)
     if(!high)return
     box(0,.089,-.28,.598,.104,.022,black)
     box(-.13,.089,-.295,.231,.03,.015,tin)
     box(.19,.089,-.295,.048,.03,.015,tin)
     box(0,.269,-.099,.543,.09,.315,clay,-.212)
     at(.061,.313,-.101,PI,()=>sheet(0,.003,0,.382,.271,'keyboard'),.211)
     box(-.211,.364,.021,.101,.025,.183,coal,-.11)
     box(-.211,.379,.02,.113,.021,.007,black)
     patch([0,.25,.5,.75,1].map(t=>[-1,1].map(s=>[-.211+s*.044,.389+.104*t,.022+.075*t*t])) ,print('bill'),[0,0,-1],true)
     for(let i=0;i<7;i++)box(.113+i*.021,.317,.241,.01,.071,.009,coal)
     for(const side of [-1,1])box(0,.493,.166+.044*side,.475,.006,.006,black)
   })
   if(!high)return
   // Readout on the customer side, loose thermal strip on the counter.
   at(.231,1.11,.33,-.087,()=>{
     box(0,.042,0,.21,.084,.311,coal,-.21)
     at(0,.091,0,0,()=>sheet(0,0,0,.189,.277,'keyboard'),-.21)
   })
   at(1.557,1.113,.052,.371,()=>sheet(0,0,0,.183,.326,'bill'))
   box(0,.947,.542,3.878,.162,.036,coal)
   sign(0,.947,.566,3.851,.121,'timber')
   sign(0,1.049,.629,3.997,.098,'panel')
   for(const s of [-1,1])box(s*1.879,.541,.545,.035,.866,.033,tin)
   at(-1.577,1.112,.314,-.142,()=>{
     box(0,.168,0,.5,.334,.027,tin)
     sign(0,.172,.016,.484,.302,'sale')
     box(0,.021,0,.578,.04,.181,coal)
   })
 }
 function booth(){
   for(const s of [-1,1])at(s*1.6,0,0,-s*PI/2,()=>{
     for(const side of [-1,1]){
       sign(0,.958,.092*side,1.371,.601,'chair',side,[variant?0x907963:0x9e3d30,'chair'])
       if(high)box(0,1.236,side*.093,1.38,.023,.02,tin)
     }
     if(high){
       box(0,.569,.303,1.39,.046,.679,tin)
       quad([-.68,.725,.602],[.68,.725,.602],[.68,.725,.098],[-.68,.725,.098],[variant?0x806b55:0x9e3d30,'fabric'],up)
       for(const u of [-1,1])box(u*.693,.963,0,.019,.594,.196,tin)
     }
   })
   sheet(0,1.073,0,1.798,1.355,'timber')
   for(const f of [0,PI])at(0,0,0,f,()=>sign(0,1.018,.684,1.791,.081,'panel'))
   if(!high)return
   at(-.572,1.077,.119,-1.714,()=>sheet(0,0,0,.329,.471,'menu'))
   at(.573,1.077,-.17,1.448,()=>sheet(0,0,0,.283,.39,'menu'))
   at(0,1.077,.51,-.134,()=>{
     item('sauce',.097,.264,.091)
     at(-.142,0,0,.13,()=>item('napkin',.161,.137,.126))
     box(-.142,.16,0,.09,.076,.008,white,.31,.093)
     for(const x of [.102,.178]){
       rod([x,0,0],[x,.099,0],.031,white,9)
       rod([x,.09,0],[x,.126,0],.036,tin,9)
     }
   })
   at(.439,1.077,.262,.317,()=>{
     rod([0,0,0],[0,.124,0],.063,white,14)
     rod([0,.124,0],[0,.126,0],.055,ink(0x2d140b),14)
     for(const y of [.024,.096])box(.081,y,0,.051,.016,.017,white)
     box(.099,.061,0,.014,.084,.017,white)
   })
 }
 function vendor(){
   const metal=ink(0x5d6560),red=ink(0x95271b)
   const x=.421
   for(const side of [-1,1])box(side*.486,1.421,.485,.035,1.344,.051,coal)
   for(const h of [.775,2.021])box(0,h,.509,.969,.038,.092,metal)
   box(x,1.39,.553,.169,1.288,.133,coal)
   sign(x,1.431,.621,.155,.147,'keyboard')
   box(0,.246,.489,.773,.217,.051,coal)
   box(0,.333,.54,.752,.032,.085,tin)
   box(0,.248,.53,.733,.123,.037,metal,-.42)
   if(!high)return
   sign(-.062,1.38,.467,.775,1.211,null,1,ink(0x101e1e))
   for(let row=0;row<6;row++){
     const h=1.826-row*.2
     box(-.062,h,.489,.766,.021,.058,tin)
     for(let j=0;j<5;j++){
       if((j*17+row*7+variant)%5===3||((row+j*13)%4===0))continue
       const key=['cherry','cola','coffee','cola','cherry'][(j+row+variant)%5]
       at(-.383+j*.143,h+.012,.496,.06*(j-row),()=>item(key,.093,.135,.09))
     }
   }
   for(const x of [-.536,.536])at(x,.98,0,x<0?-PI/2:PI/2,()=>{
     box(0,-.752,.013,.851,.413,.022,red)
     for(let j=0;j<6;j++)box(0,-.88+j*.046,.036,.706,.026,.022,coal)
   })
   for(let i=0;i<3;i++)sign(x,1.016+i*.076,.628,.133,.052,'price')
   sign(x,1.665,.625,.157,.079,null,1,[new T.Color(2.1,2.1,2.1),'till'])
   box(x,1.309,.631,.058,.014,.018,metal)
   box(x,1.277,.642,.059,.012,.021,tin)
   box(-.06,2.049,.513,.82,.021,.042,[new T.Color(3,3.6,4),'white'])
   for(const s of [-1,1])box(s*.492,.281,.471,.037,.433,.015,tin)
 }
 function parcel(){
   const kraft=ink([0xd9b17e,0xc6976c,0xe5c797,0xc98955][variant])
   box(0,.5,0,.997,.997,.997,kraft)
   for(let i=0;i<4;i++)at(0,0,0,i*PI/2,()=>{
     if(!(i%2))sign(0,.5,.501,.995,.995,'carton')
     else sign(0,.5,.501,.997,.997,'carton',1,[0xccae8c,'carton'])
     if(high){
       sign(0,.881,.504,.13,.237,'timber')
       if(i%2)sign(-.137,.264,.506,.51,.154,'label')
       if(i===2)sign(.205,.634,.506,.431,.153,'label')
     }
   })
   if(!high)return
   box(0,.998,0,.14,.008,1.006,ink(0x865d3b))
   box(0,1.003,0,.007,.005,1.006,coal)
   at(-.249,1.005,.083,-.05,()=>sheet(0,0,0,.298,.43,'bill'))
   for(const s of [-1,1])box(.293*s,.998,.379,.403,.009,.013,ink(0xc9955a))
 }
 if(type==='stock')stock()
 if(type==='parcel')parcel()
 if(type==='vendor')vendor()
 if(type==='checkout')checkout()
 if(type==='booth')booth()
 return b.build()
}
export function shopDisplays(ctx){
 const layer=scenery(ctx,'Market goods',shopSurface(ctx),{cast:false})
 const loaded=new Map()
 return {
   put(type,x,z,angle,id,slot=0,owner,scale=1){
     let variant=0
     if(type==='stock'){
       const aisle=id===1||id===9?0:id===5||id===8?1:[4,12,14].includes(id)?2:3
       variant=aisle*4+(id+slot)%4
     }
     if(type==='parcel')variant=(id+slot)%4
     if(type==='booth')variant=+(id!==2)
     if(type==='vendor')variant=id%3
     const key=type+variant
     if(!loaded.has(key))loaded.set(key,{geo:fixtures(type,variant,true),far:fixtures(type,variant,false)})
     layer.place(loaded.get(key),x,type==='parcel'?.049:0,z,angle,{
       owner,scale,near:type==='parcel'?5.8:8,range:36,small:type==='stock'?29:0
     })
   },
   bake:layer.bake
 }
}
