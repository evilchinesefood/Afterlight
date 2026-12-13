import * as T from 'three'

// All four interiors share a surface program, a cutout sheet of signs, and
// a floor atlas. Floor wear, pools of light and object contact are baked in.
export function furnishEast(ctx){
 let seed=54623
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {PI}=Math
 function sheet(w,h){
   const c=document.createElement('canvas')
   c.width=w;c.height=h
   const tex=new T.CanvasTexture(c)
   tex.colorSpace=T.SRGBColorSpace
   return [tex,c.getContext('2d',{willReadFrequently:true})]
 }
 const [floorMap,f]=sheet(2048,2048),[labels,g]=sheet(1024,1024)
 const panels=[
  ['EMERGENCY','TRIAGE    /    01', '#973e37'],['OBSERVATION','BEDS   02   –   05','#35696b'],
  ['EMERGENCY EXIT','←    KEEP   CLEAR', '#116053'],['STAFF ONLY','STERILE    AREA','#33505d'],
  ['DISPATCH','GREYHAVEN    PD','#183352'],['EVIDENCE','RESTRICTED    AREA','#92652c'],
  ['BOOKING','DESK    /    02','#234560'], ['EVACUATE','NORTH    VIA    RIVER RD','#873129'],
  ['01  /  WEST','THE   CEDARS','#3b5752'], ['02  /  EAST','THE   CEDARS','#4e453f'],
  ['MISSING','LAST   SEEN    10/12','#89514c'], ['LAUNDRY','TENANTS    ONLY','#596453'],
  ['FRESH','FRUIT     /     PRODUCE','#556928'],['PANTRY','AISLE    /    02','#9e4134'],
  ['DAIRY','COLD    STORAGE','#346976'], ['CHECKOUT','CASH    ONLY','#b65728']
 ]
 panels.forEach(([title,sub,color],i)=>{
  g.save();g.translate((i%2)*512,Math.floor(i/2)*128)
  g.fillStyle=color;g.fillRect(0,0,512,128)
  g.strokeStyle='#dfd7af';g.lineWidth=2;g.strokeRect(9,9,494,110)
  g.fillStyle='#fff1ca';g.textAlign='center';g.font='bold 62px sans-serif'
  g.fillText(title,256,73,454);g.font='bold 24px monospace';g.fillText(sub,256,105,440)
  for(let n=0;n<480;n++){
   g.fillStyle=n%2?'#cdc5a329':'#0a09091a'
   g.fillRect(rnd()*511,rnd()*127,rnd()*12,rnd()*3)
  }
  g.restore()
 })
 const solid=new T.MeshLambertMaterial({vertexColors:true})
 solid.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.085;')
 }
 const light=new T.MeshBasicMaterial({vertexColors:true})
 const floor=new T.MeshLambertMaterial({map:floorMap,emissive:0xffffff,emissiveMap:floorMap,emissiveIntensity:.16})
 const signs=new T.MeshBasicMaterial({map:labels,side:T.DoubleSide})
 const dark=0x1a2125,metal=0x4a5554,linen=0xd2cdb5,oak=0x805635,trim=0xaaa08b,red=0xb63724
 const boxBase=new T.BoxGeometry(),rgba=new T.Color()
 let room,group,cx,cz,part,ax,az
 // z is positive toward the street for each building.
 function box(x,y,z,w,h,d,c,glow=0){
   const shape=boxBase.clone(),colors=new Float32Array(72)
   rgba.set(c)
   for(let i=0;i<24;i++){
     const k=glow||((i<2||i===4||i===5||i===16||i===17||i===20||i===21||i>=8&&i<12)?1:.73)
     colors[i*3]=rgba.r*k;colors[i*3+1]=rgba.g*k;colors[i*3+2]=rgba.b*k
   }
   shape.setAttribute('color',new T.BufferAttribute(colors,3))
   const m=new T.Mesh(shape,glow?light:solid)
   m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m)
   return m
 }
 function uv(w,h,u,v,du,dv,mat){
   const geo=new T.PlaneGeometry(w,h),a=geo.attributes.uv
   for(let i=0;i<4;i++)a.setXY(i,u+a.getX(i)*du,1-v-(1-a.getY(i))*dv)
   const p=new T.Mesh(geo,mat);group.add(p)
   return p
 }
 function label(x,y,z,i,w=1.9){
   const q=uv(w,w/4,(i%2)*.5+.002,Math.floor(i/2)/8+.002,.496,.121,signs)
   q.position.set(x,y,z)
 }
 function footprint(x,z,w,d){
   f.save();f.translate(x*56,z*52)
   f.fillStyle='#140d0866';f.shadowColor='#100907';f.shadowBlur=20
   f.fillRect(-w*27,-d*25,w*54,d*50);f.restore()
 }
 function prop(x,z,w,d,h,build,hp=43,surface='wood'){
   group=new T.Group();group.position.set(cx,0,cz);group.rotation.y=cz>0?PI:0
   build()
   ctx.solid(cx+x*(cz>0?-1:1),cz+z*(cz>0?-1:1),w,d,h,'prop',hp,.05,group).surface=surface
   group=room
   footprint(x,z,w,d)
 }
 function partition(x,z,w,h=3.73,c=0x8a9487){
   box(x,h/2+.05,z,w,h,.16,c)
   box(x,.61,z,w,.92,.182,part)
   for(const y of [.14,1.1])box(x,y,z,w,.084,.215,metal)
   ctx.solid(cx+x*(cz>0?-1:1),cz+z*(cz>0?-1:1),w,.18,h,'wall')
   footprint(x,z,w,.18)
 }
 function desk(x,z,w,d,color=oak){
   box(x,.52,z,w-.12,.93,d-.1,color)
   box(x,1.034,z,w,.104,d,trim)
   box(x,.15,z,w-.06,.16,d-.05,dark)
   for(const s of [-1,1])box(x,.76,z+s*d*.49,w-.1,.09,.032,part)
 }
 function terminal(x,z){
   box(x,1.104,z,.48,.034,.25,dark)
   box(x,1.24,z,.11,.26,.09,metal)
   box(x,1.44,z,.68,.43,.13,dark)
   for(const s of [1,-1]){
    box(x,1.44,z+s*.068,.635,.368,.009,0x255e67,1.1)
    for(let j=0;j<5;j++)box(x-.09+j*.015,1.55-.055*j,z+s*.075,.18+.23*rnd(),.012,.008,0x83debb,1.3)
   }
 }
 function cabinet(x,z,w,n=4,c=metal){
   prop(x,z,w,.59,2.03,()=>{
    box(x,1.06,z,w,2,.52,c)
    for(let j=0;j<n;j++){
     const a=x-w/2+w*(j+.5)/n
     box(a,1.06,z+.27,w/n-.028,1.92,.034,0x687777)
     for(let k=0;k<4;k++)box(a,1.86-.045*k,z+.291,w/n*.55,.018,.01,dark)
     box(a+.11,1.05,z+.3,.043,.168,.036,trim)
    }
   },76,'metal')
 }
 for(let id=0;id<4;id++){
   cx=id%2?126:90;cz=id<2?-18:18;ax=id%2;az=id>>1
   part=[0x356866,0x263a52,0x633c2c,0x94512b][id]
   room=group=new T.Group();room.position.set(cx,0,cz);room.rotation.y=cz>0?PI:0
   const ground=uv(18.28,19.38,ax*.5+.001,az*.5+.001,.498,.498,floor)
   ground.rotation.x=-PI/2;ground.position.y=.058
   f.save();f.translate(ax*1024,az*1024);f.beginPath();f.rect(0,0,1024,1024);f.clip()
   f.fillStyle='#262525';f.fillRect(0,0,1024,1024)
   const wood=id===2
   for(let j=0;j<1024;j+=wood?11:32)for(let i=wood?-rnd()*98:0;i<1024;i+=wood?99:32){
     f.fillStyle=['#788986','#64645c','#794c31','#a59c85'][id];f.fillRect(i,j,wood?98.5:31.5,wood?10.5:31.5)
     f.fillStyle='rgba(15,14,12,'+(.28*rnd())+')';f.fillRect(i,j,wood?98.5:31.5,wood?10.5:31.5)
   }
   for(let i=0;i<17000;i++){
    f.fillStyle=i%2?'#ffffff19':'#06060625'
    f.fillRect(rnd()*1024,rnd()*1024,rnd()*(wood?45:7),rnd()*1.4)
   }
   f.translate(512,512)
   for(const s of [-1,1]){
     if(!wood){
      f.fillStyle=['#61aea1','#c5a24e','','#995538'][id]
      f.fillRect(s*77,-512,6,1024)
     }
     for(let i=-1;i<=1;i++){
       const x=s*3.7,z=i*5.86
       const on=!(s===1&&i===0)
       box(x,3.72,z,2.4,.14,.52,metal)
       for(const j of [-1,1])box(x,3.618,z+.12*j,2.21,.065,.104,on?(wood?0xffce78:0xdaf7ff):0x665e4c,on?2.5:0)
       const grd=f.createRadialGradient(x*56,z*52,10,x*56,z*52,196)
       grd.addColorStop(0,wood?'#ffd2618f':'#e7ffff85');grd.addColorStop(1,'#cfe4f000')
       if(on){f.fillStyle=grd;f.fillRect(x*56-200,z*52-200,400,400)}
     }
   }
   for(let n=0;n<28;n++){
     const x=(1.45+rnd()*6.9)*(rnd()>.5?1:-1)
     box(x,.064+n*.0002,(rnd()-.5)*16,.225,.003,.316,n%5?0xbeb89f:0x655732).rotation.y=rnd()*6
   }
   if(id===0){
     // Emergency department. Intake desk, waiting bench and twin bed bays.
     prop(-4.5,5.2,4.7,1.17,1.15,()=>{
       desk(-4.5,5.2,4.7,1.16,0x476764);terminal(-3.3,5.22)
       for(const [w,h] of [[.48,.144],[.144,.48]])box(-4.5,.52,5.79,w,h,.035,linen,1)
     },83)
     label(-4.6,2.83,5.3,0,3.7)
     for(const x of [-6,-3.2])box(x,3.5,5.28,.024,.64,.03,dark)
     prop(4.55,5.2,4.7,.88,1.22,()=>{
       for(let j=0;j<5;j++){
         const x=2.73+j*.92
         box(x,.51,5.24,.83,.166,.72,part)
         box(x,.87,5.56,.8,.65,.12,part).rotation.x=.15
         box(x,.26,5.2,.15,.43,.34,metal)
       }
     },48,'metal')
     for(const s of [-1,1]){
       partition(s*5.51,2.5,6.48);label(s*5.5,2.36,2.6,s<0?3:1,2.85)
       if(s<0){
         box(-5.45,1.5,2.63,.32,1.66,.04,red,1)
         box(-5.45,1.5,2.63,1.66,.32,.04,red,1)
       }
       cabinet(s*5.55,-8.53,4.8,7)
       for(const z of [-.12,-4.65]){
         const x=s*4.75
         prop(x,z,2.72,1.26,1.08,()=>{
           box(x,.61,z,2.74,.18,1.15,metal)
           box(x,.81,z,2.53,.29,1.05,linen)
           box(x+s*.93,1.01,z,.52,.16,.87,0xe3dcca)
           box(x-.25*s,.97,z,1.28,.08,1.08,0x688f94)
           for(const end of [-1,1]){
             box(x+end*1.28,.91,z,.052,.68,1.13,trim)
             for(const e of [-1,1]){
               box(x+end*1.04,.41,z+e*.38,.064,.49,.067,metal)
               box(x+end*1.04,.16,z+e*.38,.174,.206,.093,dark)
             }
             box(x,.92,z+end*.59,1.65,.043,.04,trim)
           }
         },66,'metal')
         prop(s*6.66,z,.64,.6,1.4,()=>{desk(s*6.66,z,.62,.6,metal);terminal(s*6.66,z)},39,'metal')
         const curtain=s*5.4
         box(curtain,3.68,z-1.4,5.2,.069,.079,trim)
         for(let j=0;j<13;j++)box(s*(7.95-j*.216),1.79,z-1.4+.057*(j%2),.231,2.87,.071,j%2?0x4f716a:0x729493)
         ctx.solid(cx+s*6.65,cz+z-1.4,2.85,.18,3.2,'wall')
       }
     }
   }else if(id===1){
     // Station booking desk, case files and two secured holding rooms.
     for(const s of [-1,1]){
       const x=s*5.52
       partition(x,3.5,6.35)
       label(x,2.45,3.594,s<0?4:6,3.42)
       prop(x,5,5.17,1.07,1.16,()=>{
        desk(x,5,5.15,1.06,part);terminal(x-s*1.31,5)
        for(let i=0;i<7;i++)box(x+.28,1.091+i*.022,5.2,.41,.02,.289,i%2?linen:0x9d7a4f).rotation.y=rnd()*.26
       },82)
       cabinet(s*6.25,.47,3.66,5,part)
       for(const z of [-4,-7.92]){
         const x=s*6
         prop(x,z,5.24,.125,3.73,()=>{
          for(let j=0;j<15;j++)box(x-2.45+j*.35,1.9,z,.047,3.71,.065,dark)
          for(const y of [.18,1.5,3.46])box(x,y,z,5.21,.096,.12,metal)
          if(z===-4)label(x,2.52,z+.084,5)
         },96,'metal')
       }
       prop(s*6,-6.4,3.7,.82,.61,()=>{
        box(s*6,.54,-6.4,3.7,.155,.8,trim)
        for(const e of [-1,1])box(s*6+e*1.4,.27,-6.4,.226,.46,.67,metal)
       })
     }
   }else if(id===2){
     // Two flats off a shared hall. Warm wall lamps and woven rugs.
     for(const s of [-1,1]){
       const x=5.5*s
       partition(x,.77,6.75,3.74,0x988464)
       label(x,2.88,.87,s<0?8:9,2.06)
       prop(x,1.67,4.58,1.22,1.19,()=>{
        box(x,.36,1.63,4.55,.51,1.16,part)
        box(x,.84,1.16,4.5,.88,.35,0x794837)
        for(const e of [-1,1])box(x+2.08*e,.68,1.63,.37,.57,1.21,0x7e5644)
        for(let i=-1;i<=1;i++)box(x+i*1.2,.67,1.67,1.17,.21,.83,0x996a4b)
        box(x+s*1.44,.95,1.46,.67,.49,.19,0xddab5c).rotation.z=.2
       })
       f.fillStyle='#672e24';f.fillRect(x*56-120,136,240,154)
       f.strokeStyle='#c28e5b';f.lineWidth=3
       for(let i=0;i<3;i++)f.strokeRect(x*56-117+i*6,139+i*6,234-i*12,148-i*12)
       prop(x,4.1,2.61,1.17,.56,()=>{
        box(x,.53,4.1,2.6,.082,1.17,oak)
        for(let a of [-1,1])for(let b of [-1,1])box(x+a*1,.29,4.1+b*.42,.11,.48,.11,part)
        box(x+.34,.61,4.07,.324,.079,.481,0x6d7359).rotation.y=.45
       })
       prop(x,-5.94,3.09,3.87,1.2,()=>{
        box(x,.29,-5.94,3.07,.49,3.8,oak)
        box(x,.58,-5.94,3,.3,3.67,linen)
        box(x,.77,-5.4,3.03,.115,2.58,s<0?0x51564a:0x9a6657)
        box(x,1,-7.87,3.08,.98,.136,part)
        for(const a of [-1,1])box(x+a*.69,.84,-7.1,1.17,.26,.61,linen)
       })
       prop(s*7.65,-6.8,.72,.77,1.46,()=>{
        desk(s*7.65,-6.8,.72,.77)
        box(s*7.65,1.26,-6.8,.067,.37,.073,metal)
        box(s*7.65,1.51,-6.8,.47,.42,.47,0xffc26d,2)
       })
     }
   }else{
     // Market. Shelving lanes, price strips, cashier tills, coolers.
     const stock=[0x9b3a23,0xc29234,0xc6bb91,0x63844a,0x566a85]
     for(const s of [-1,1]){
       cabinet(s*5.3,-8.42,5.91,8,0x4a5652)
       for(let i=0;i<2;i++){
        const x=s*(3.03+4.17*i)
        label(x,2.96,-.82,12+(i+(s>0?1:0))%3,2.87)
        for(const a of [-1,1])box(x+a,3.56,-.84,.022,.57,.02,metal)
        prop(x,-1,1.24,8.43,2.14,()=>{
         box(x,1.08,-1,.098,2.08,8.41,metal)
         for(let j=0;j<5;j++){
           const y=.22+j*.47
           box(x,y,-1,1.2,.065,8.37,trim)
           box(x,y,-1,1.215,.05,8.39,red)
           if(j===4)break
           for(const face of [-1,1])for(let k=0;k<13;k++){
             if(rnd()<.4)continue
             const z=2.68-.61*k,h=.19+.21*rnd()
             box(x+face*.35,y+.04+h/2,z,.42,h,.49,stock[(j+i+k)%5])
             box(x+face*.563,y+.03+h*.5,z,.012,.069,.34,linen)
           }
         }
         for(const end of [-1,1])box(x,1.12,-1+end*4.17,1.17,2.15,.13,part)
         label(x,1.72,3.238,12+i,.97)
        },99,'metal')
       }
       const x=s*4.62
       prop(x,6.24,3.95,1.21,1.22,()=>{
        desk(x,6.24,3.9,1.21,part);terminal(x+s,6.24)
        box(x-s*.68,1.12,6.24,2.08,.061,.92,dark)
        label(x,.67,6.85,15,2.1)
       },68,'metal')
     }
   }
   f.restore()
   ctx.add(room)
 }
}
