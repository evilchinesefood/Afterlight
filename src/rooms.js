import * as T from 'three'
import {roomArt,finishFloor} from './room-art'

// All four interiors share a surface program, a sheet of printed art, and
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
 const [floorMap,f]=sheet(2048,2048),[labels,g]=sheet(2048,1024)
 const art=roomArt(g)
 // Reuse one transparent grain tile for each surface. Stamping it into
 // the sheets saves tens of thousands of individual Canvas operations.
 function grain(span){
   const c=document.createElement('canvas')
   c.width=c.height=256
   const t=c.getContext('2d',{willReadFrequently:true})
   for(let n=0;n<1100;n++){
     t.fillStyle=n%2?'#fff9df1c':'#130d0a23'
     t.fillRect(rnd()*256,rnd()*256,rnd()*span,rnd()*1.6)
   }
   return c
 }
 const stoneGrain=grain(7),oakGrain=grain(45)
 const panels=[
  ['EMERGENCY','TRIAGE    /    01', '#973e37'],['OBSERVATION','BEDS   02   –   05','#35696b'],
  ['EMERGENCY EXIT','←    KEEP   CLEAR', '#116053'],['STAFF ONLY','STERILE    AREA','#33505d'],
  ['DISPATCH','GREYHAVEN    PD','#183352'],['EVIDENCE','RESTRICTED    AREA','#92652c'],
  ['BOOKING','DESK    /    02','#234560'], ['EVACUATE','NORTH    VIA    RIVER RD','#873129'],
  ['01  /  WEST','ALDER   COURT','#3b5752'], ['02  /  EAST','ALDER   COURT','#4e453f'],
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
  g.restore()
 })
 g.fillStyle=g.createPattern(stoneGrain,'repeat');g.fillRect(0,0,2048,1024)
 const solid=new T.MeshLambertMaterial({vertexColors:true,map:labels})
 solid.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.14;')
 }
 const light=new T.MeshBasicMaterial({vertexColors:true})
 const floor=new T.MeshLambertMaterial({map:floorMap,emissive:0xffffff,emissiveMap:floorMap,emissiveIntensity:.16})
 const signs=new T.MeshBasicMaterial({map:labels})
 const retail=solid.clone()
 retail.onBeforeCompile=solid.onBeforeCompile
 // All four facilities are on the East circuit. Only emissive fixtures
 // and the ambient fill dim. Printed objects still react to the torch.
 let brightness=-1
 ctx.roomLights=(_climate,eye)=>{
   if(eye){
     // Downtown blocks lie on a 36 m grid. A small overlap keeps the
     // counter details visible from the sidewalk outside each entrance.
     const x=Math.abs(eye.x),z=Math.abs(eye.z),range=retail.visible?14:13.5
     retail.visible=x<54+range&&z<54+range&&Math.abs(x%36-18)<range&&Math.abs(z%36-18)<range
   }
   const p=ctx.powerAt?.(90,-18)??1
   if(p===brightness)return
   brightness=p
   signs.color.setScalar(p)
   light.color.setScalar(p)
   solid.color.setScalar(.72+.28*p)
   floor.emissiveIntensity=.16*p
   floor.color.setScalar(.7+.3*p)
 }
 const dark=0x1a2125,metal=0x4a5554,linen=0xd2cdb5,oak=0x805635,trim=0xaaa08b,red=0xb63724
 const boxBase=new T.BoxGeometry(),rgba=new T.Color()
 const paint=art.paint
 function coat(geo){
   const a=geo.attributes.uv
   for(let i=0;i<a.count;i++)a.setXY(i,(paint[0]+3+a.getX(i)*(paint[2]-6))/2048,
     1-(paint[1]+3+(1-a.getY(i))*(paint[3]-6))/1024)
   return geo
 }
 coat(boxBase)
 let surface=solid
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
   const m=new T.Mesh(shape,glow?light:surface)
   m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m)
   return m
 }
 function uv(w,h,u,v,du,dv,mat,segments=1){
   const geo=new T.PlaneGeometry(w,h,segments),a=geo.attributes.uv
   for(let i=0;i<a.count;i++)a.setXY(i,u+a.getX(i)*du,1-v-(1-a.getY(i))*dv)
   const p=new T.Mesh(geo,mat);group.add(p)
   return p
 }
 function label(x,y,z,i,w=1.9,hanging=false){
   for(const s of hanging?[1,-1]:[1]){
     const q=uv(w,w/4,(i%2)*.25+.001,Math.floor(i/2)/8+.002,.248,.121,signs)
     q.position.set(x,y,z+(hanging?.035*s:0))
     if(s<0)q.rotation.y=PI
   }
   if(hanging)box(x,y,z,w+.038,w/4+.04,.06,dark)
 }
 function card(name,x,y,z,w,h,angle=0,material=surface,segments=1){
   const [a,b,W,H]=art[name]
   const q=uv(w,h,(a+3)/2048,(b+3)/1024,(W-6)/2048,(H-6)/1024,material,segments)
   q.position.set(x,y,z);q.rotation.y=angle
   return q
 }
 function framed(name,x,y,z,w,h,trim=metal){
   box(x,y,z,w+.1,h+.1,.06,trim)
   card(name,x,y,z+.035,w,h)
 }
 function flat(name,x,y,z,w,h,turn=0){
   card(name,x,y,z,w,h).rotation.set(-PI/2,0,turn)
 }
 function folders(x,y,z){
   for(let i=0;i<3;i++){
     const a=(i%2?.16:-.12)+i*.04
     box(x,y+.024+.047*i,z,.44,.047,.32,i===1?linen:0xb58554).rotation.y=a
   }
   flat('sheet',x,y+.146,z,.3,.27,.2)
 }
 function mug(x,y,z,c){
   const geo=coat(new T.CylinderGeometry(.076,.067,.17,8))
   const n=geo.attributes.normal,colors=new Float32Array(n.count*3),coffee=new T.Color(0x25140c)
   rgba.set(c)
   for(let i=0;i<n.count;i++)(n.getY(i)>.9?coffee:rgba).toArray(colors,i*3)
   geo.setAttribute('color',new T.BufferAttribute(colors,3))
   const m=new T.Mesh(geo,surface);m.position.set(x,y+.085,z);group.add(m)
   box(x+.087,y+.095,z,.059,.092,.027,c)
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
   // End caps cover the cuts at both ends. Flush faces would flicker
   // as the player passes the partition in the central aisle.
   const span=w-.22
   box(x,h/2+.05,z,span,h,.16,c)
   box(x,.61,z,span,.92,.182,part)
   for(const y of [.14,1.1])box(x,y,z,span,.084,.215,metal)
   for(const e of [-1,1])box(x+e*(w/2-.058),h/2+.05,z,.116,h,.24,part)
   box(x,h-.21,z,span,.154,.23,part)
   box(x,1.215,z,span,.041,.207,linen)
   ctx.solid(cx+x*(cz>0?-1:1),cz+z*(cz>0?-1:1),w,.18,h,'wall')
   footprint(x,z,w,.18)
 }
 function desk(x,z,w,d,color=oak){
   box(x,.52,z,w-.12,.93,d-.1,color)
   box(x,1.034,z,w,.104,d,trim)
   box(x,.15,z,w-.06,.16,d-.05,dark)
   for(const s of [-1,1])box(x,.76,z+s*d*.49,w-.1,.09,.032,part)
 }
 function terminal(x,z,screen){
   box(x,1.104,z,.48,.034,.25,dark)
   box(x,1.24,z,.11,.26,.09,metal)
   box(x,1.44,z,.68,.43,.13,dark)
   for(const s of [1,-1])card(screen,x,1.44,z+s*.067,.614,.368,s===1?0:PI,signs)
   box(x+.25,1.25,z+.07,.049,.011,.008,0x72fccc,2)
   if(screen!=='pulse'||z>3){
     box(x,1.106,z-.32,.49,.034,.197,dark)
     flat('keys',x,1.125,z-.32,.47,.18,PI)
   }
 }
 function cabinet(x,z,w,n,c,id){
   prop(x,z,w,.59,2.03,()=>{
    box(x,1.06,z,w,2,.52,c)
    for(let j=0;j<n;j++){
     const a=x-w/2+w*(j+.5)/n
     card('locker'+id,a,1.06,z+.268,w/n-.028,1.92)
     box(a+w/n*.34,1.05,z+.293,.04,id===2?.65:.178,.046,trim)
     if(j===0&&id!==2)card(id?'calendar':'sheet',a,1.05,z+.28,.31,.37).rotation.z=-.19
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
   f.fillStyle=f.createPattern(wood?oakGrain:stoneGrain,'repeat');f.fillRect(0,0,1024,1024)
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
     flat(n%3?'sheet':'paint',x,.064+n*.0002,(rnd()-.5)*16,.225,.316,rnd()*6)
   }
   if(id===0){
     // Emergency department. Intake desk, waiting bench and twin bed bays.
     prop(-4.5,5.2,4.7,1.17,1.15,()=>{
       desk(-4.5,5.2,4.7,1.16,0x476764);terminal(-3.3,5.22,'pulse')
       folders(-5.51,1.086,5.23);mug(-6.1,1.086,5.29,linen)
       flat('sheet',-4.25,1.091,5.52,.25,.317,-.31)
       for(const x of [-6.6,-2.4])box(x,.61,5.76,.07,.74,.078,trim)
       for(const [w,h] of [[.48,.144],[.144,.48]])box(-4.5,.52,5.746,w,h,.035,linen,1)
     },83)
     label(-4.6,2.83,5.3,0,3.7,true)
     for(const x of [-6,-3.2])box(x,3.5,5.28,.024,.64,.03,dark)
     prop(4.55,5.2,4.7,.88,1.22,()=>{
       for(let j=0;j<5;j++){
         const x=2.73+j*.92
         box(x,.51,5.24,.83,.166,.72,part)
         box(x,.87,4.93,.8,.65,.12,part).rotation.x=-.15
         box(x,.26,5.2,.15,.43,.34,metal)
         if(j===1||j===3)flat('sheet',x,.6,5.26,.28,.37,j*.35)
       }
     },48,'metal')
     for(const s of [-1,1]){
       partition(s*5.51,2.5,6.48)
       if(s<0){
         label(-5.5,2.96,-9.67,3,2.85)
         box(-7.2,2,2.61,.33,1.16,.07,0x17645e,1)
         box(-7.2,2,2.61,1.16,.33,.07,0x17645e,1)
         framed('board',-4.54,2,2.615,2.81,1.26)
       }else{
         label(5.5,2.96,2.6,1,2.85)
         framed('coast',5.5,1.88,2.617,2.68,1.2)
         card('boat',3.62,1.82,2.591,.71,.71).rotation.z=.13
         card('sheet',7.32,1.84,2.591,.51,.63).rotation.z=-.09
       }
       cabinet(s*5.55,-8.53,4.8,7,metal,0)
       for(const z of [-.12,-4.65]){
         const x=s*4.75
         prop(x,z,2.72,1.26,1.08,()=>{
           box(x,.61,z,2.74,.18,1.15,metal)
           box(x,.81,z,2.53,.29,1.05,linen)
           box(x+s*.93,1.01,z,.52,.16,.87,0xe3dcca)
           box(x-.25*s,.97,z,1.28,.08,1.08,0x688f94)
           flat('curtain',x-.25*s,1.014,z,1.27,1.07)
           // Bent drip stand, line, fluid pouch and a coloured wrist band.
           box(x+1.09*s,1.49,z-.464,.038,1.72,.038,trim)
           box(x+.93*s,2.34,z-.464,.36,.04,.038,metal)
           box(x+.82*s,2.15,z-.464,.177,.36,.099,linen)
           box(x+.82*s,2.07,z-.464,.184,.076,.107,part)
           box(x+.82*s,1.48,z-.464,.015,.99,.015,trim)
           for(const end of [-1,1]){
             box(x+end*1.28,.91,z,.052,.68,1.13,trim)
             for(const e of [-1,1]){
               box(x+end*1.04,.41,z+e*.38,.064,.49,.067,metal)
               box(x+end*1.04,.16,z+e*.38,.174,.206,.093,dark)
             }
             box(x,.92,z+end*.59,1.65,.043,.04,trim)
           }
         },66,'metal')
         prop(s*6.66,z,.64,.6,1.4,()=>{desk(s*6.66,z,.62,.6,metal);terminal(s*6.66,z,'pulse')},39,'metal')
         const curtain=s*5.4
         box(curtain,3.68,z-1.4,5.2,.069,.079,trim)
         for(const side of [-1,1]){
           const geo=card('curtain',s*6.65,1.79,z-1.4,2.85,2.87,side===1?0:PI,surface,18).geometry
           const colors=new Float32Array(geo.attributes.position.count*3)
           for(let j=0;j<geo.attributes.position.count;j++){
             const fold=(j%19)%2?1:-1
             geo.attributes.position.setZ(j,.004+side*fold*.062)
             colors.fill(fold*side>0?1:.48,3*j,3*j+3)
           }
           geo.setAttribute('color',new T.BufferAttribute(colors,3))
           geo.computeVertexNormals()
         }
         for(const e of [-1,0,1])box(s*6.65+e*1.24,3.45,z-1.4,.023,.5,.02,trim)
         ctx.solid(cx+s*6.65,cz+z-1.4,2.85,.18,3.2,'wall')
       }
     }
   }else if(id===1){
     // Station booking desk, case files and two secured holding rooms.
     for(const s of [-1,1]){
       const x=s*5.52
       partition(x,3.5,6.35)
       label(x,2.97,3.594,s<0?4:6,3.12)
       if(s<0)framed('dispatch',x,1.835,3.62,3.01,1.26,dark)
       else{
         box(x,1.84,3.624,3.12,1.32,.072,dark)
         box(x,1.84,3.661,3.04,1.24,.012,oak)
         label(x-.45,2.06,3.674,10,1.73)
         card('person',x+.94,1.85,3.674,.92,.93).rotation.z=-.08
         for(let i=0;i<4;i++)card('sheet',x-1.16+i*.413,1.528,3.677+i*.004,.39,.41).rotation.z=i*.076-.103
       }
       card(s<0?'calendar':'evac',x-s*2.23,1.93,3.592,.91,s<0?.87:.56).rotation.z=.058*s
       for(let j=0;j<3;j++)card(j===0?'person':'sheet',x+s*(2.09+.16*j),1.66+.194*j,3.592+.007*j,.57,.55).rotation.z=.51-.39*j
       prop(x,5,5.17,1.07,1.16,()=>{
        desk(x,5,5.15,1.06,part);terminal(x-s*1.31,5,'radio')
        folders(x+.28,1.086,5.2);mug(x-.51,1.086,5.22,linen)
        // Portable dispatch console left on the counter.
        const rx=x+s*1.66
        box(rx,1.256,5,.83,.344,.43,dark)
        box(rx+s*.3,1.675,5,.03,.54,.03,metal)
        card('radio',rx-.13,1.26,5.22,.451,.251,0,signs)
        for(let j=0;j<4;j++)box(rx+.217,1.164+.063*j,5.223,.235,.021,.018,metal)
        card('band',x,.246,5.509,5.03,.102)
        card('evac',x,.513,5.488,1.07,.335).rotation.z=-.061
       },82)
       cabinet(s*6.25,.47,3.66,5,part,1)
       for(const z of [-4,-7.92]){
         const x=s*6
         prop(x,z,5.24,.125,3.73,()=>{
          for(let j=0;j<15;j++)box(x-2.45+j*.35,1.9,z,.047,3.71,.065,dark)
          for(const y of [.18,1.5,3.46])box(x,y,z,5.21,.096,.12,metal)
          if(z===-4){
            label(x,2.52,z+.084,5)
            card('band',x,1.5,z+.068,5.18,.102)
            card('sheet',x+s*1.4,1.63,z+.078,.42,.545).rotation.z=.084
          }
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
       if(s>0){
         framed('coast',x,1.92,.891,2.26,1.11,oak)
         framed('person',x-1.76,1.94,.891,.67,.704,part)
         framed('boat',x+1.88,1.9,.891,.93,.96,part)
       }else{
         for(const a of [-1,0,1])framed(['calendar','boat','person'][a+1],x+a*1.32,1.97,.893,a?1:1.2,a?.94:1.17,part)
       }
       prop(x,1.67,4.58,1.22,1.19,()=>{
        box(x,.36,1.63,4.55,.51,1.16,part)
        box(x,.84,1.16,4.5,.88,.35,0x794837)
        for(const e of [-1,1])box(x+2.08*e,.68,1.63,.37,.57,1.21,0x7e5644)
        for(let i=-1;i<=1;i++)box(x+i*1.2,.67,1.67,1.17,.21,.83,0x996a4b)
        box(x+s*1.44,.95,1.46,.67,.49,.19,0xddab5c).rotation.z=.2
        flat('plaid',x-s*1.18,.782,1.82,1.075,.81)
        card('plaid',x-s*1.18,.537,2.227,1.075,.49)
       })
       f.fillStyle='#672e24';f.fillRect(x*56-120,136,240,154)
       f.strokeStyle='#c28e5b';f.lineWidth=3
       for(let i=0;i<3;i++)f.strokeRect(x*56-117+i*6,139+i*6,234-i*12,148-i*12)
       prop(x,4.1,2.61,1.17,.56,()=>{
        box(x,.53,4.1,2.6,.082,1.17,oak)
        for(let a of [-1,1])for(let b of [-1,1])box(x+a*1,.29,4.1+b*.42,.11,.48,.11,part)
        box(x+.34,.61,4.07,.324,.079,.481,0x6d7359).rotation.y=.45
        flat('coast',x+.34,.654,4.07,.29,.437,.45)
        mug(x-.779,.571,4.19,s<0?part:linen)
        flat(s<0?'person':'boat',x-.22,.576,4.13,.328,.336,-.345)
        flat('sheet',x+.874,.576,3.914,.273,.342,.29)
       })
       prop(x,-5.94,3.09,3.87,1.2,()=>{
        box(x,.29,-5.94,3.07,.49,3.8,oak)
        box(x,.58,-5.94,3,.3,3.67,linen)
        box(x,.77,-5.4,3.03,.115,2.58,s<0?0x51564a:0x9a6657)
        flat(s<0?'plaid':'curtain',x,.835,-4.55,3.02,1.06)
        card(s<0?'plaid':'curtain',x,.641,-4.018,3.01,.403)
        box(x,1,-7.87,3.08,.98,.136,part)
        for(const a of [-1,1])box(x+a*.69,.84,-7.1,1.17,.26,.61,linen)
       })
       framed(s<0?'coast':'boat',x,2.24,-9.64,s<0?2.61:1.3,1.23,part)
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
       cabinet(s*5.3,-8.42,5.91,8,0x4a5652,2)
       for(let i=0;i<2;i++){
        const x=s*(3.03+4.17*i)
        label(x,2.96,-.82,12+(i+(s>0?1:0))%3,2.87,true)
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
             const pack=(j+i+k+(s>0?3:0))%6
             box(x+face*.35,y+.04+h/2,z,.42,h,.49,stock[pack%5])
             card('food'+pack,x+face*.564,y+.04+h*.5,z,.49,h,face*PI/2)
           }
         }
         for(const end of [-1,1])box(x,1.12,-1+end*4.17,1.17,2.15,.13,part)
         label(x,1.72,3.238,12+i,.97)
         card(i?s<0?'food0':'food4':'produce',x,1.014,3.241,1.017,1.017)
         card('band',x,.375,3.241,1.019,.123)
        },99,'metal')
       }
       const x=s*4.62
       prop(x,6.24,3.95,1.21,1.22,()=>{
        desk(x,6.24,3.9,1.21,part);terminal(x+s,6.24,'till')
        box(x-s*.68,1.12,6.24,2.08,.061,.92,dark)
        box(x,.67,6.823,2.14,.565,.061,dark)
        label(x,.67,6.858,15,2.1)
        const basket=x-1.18*s
        box(basket,1.28,6.26,.77,.244,.58,part)
        for(const y of [1.173,1.379])box(basket,y,6.26,.806,.045,.603,red)
        for(let j=-4;j<=4;j++)box(basket+j*.084,1.28,6.556,.036,.211,.023,red)
        for(let i=0;i<3;i++){
          const a=basket+(i-1)*.235
          box(a,1.479,6.291,.208,.224,.197,stock[i*2])
          card('food'+(i+(s<0?3:0)),a,1.479,6.393,.208,.224)
        }
        flat('sheet',x-s*.29,1.154,6.28,.19,.423,.137)
       },68,'metal')
     }
   }
   finishFloor(f,id)
   f.restore()
   ctx.add(room)
 }

 // The original downtown counters and booths are fixed. Only dress
 // those surfaces, never the breakable cases sharing their floor plan.
 // The entire retail batch uses the existing projected detail range.
 surface=retail
 for(const site of ctx.sites){
   if(Math.abs(site.x)>54)continue
   const eatery=['ORBIT DINER','STAR HOTEL','BLUE BIRD','HAVEN','GOLDEN GATE'].includes(site.name)
   const clinic=['PHARMACY','MEDICAL'].includes(site.name)
   group=new T.Group()
   group.position.set(site.x,0,site.z)
   group.rotation.y=-Math.sign(site.x)*PI/2
   card(clinic?'pulse':'evac',5.1,1.55,4.73,.56,.312)
   flat('sheet',4.15,1.116,4.66,.282,.385,-.343)
   if(eatery){
     for(const s of [-1,1]){
       mug(s*4.2,1.07,-3.134,linen)
       flat(s<0?'person':'sheet',s*4.65,1.074,-3.1,.258,.303,s*.28)
     }
     framed('coast',4.6,1.893,-9.093,3.41,1.59,oak)
   }else{
     folders(3.26,1.11,4.63)
     const sign=clinic?'board':site.name==='MARKET'||site.name==='QUICK STOP'?'produce':'dispatch'
     framed(sign,clinic?-2.5:4.7,2.309,-9.093,clinic?2.59:sign==='produce'?.88:1.92,.842)
   }
   for(const m of group.children)m.geometry.userData.detail=m.geometry.index.count
   ctx.add(group)
 }
}
