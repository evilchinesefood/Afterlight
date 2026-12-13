import * as T from 'three'
import {facadeMaterials} from './buildings'

// District station lettering and weathered enamel wayfinding plates.
// Each row has one wide marquee and one small curbside sign.
const names=[
 ['GREYHAVEN  HOSPITAL','EMERGENCY','24 H','#104448','#e44733',0xacc9c1],
 ['P O L I C E','PRECINCT','07','#112637','#d9a641',0x404c59],
 ['A L D E R   C O U R T','RENTALS','6B','#322b2b','#cc8b59',0xb46445],
 ['FAIRWAY  MARKET','GROCERY','OPEN','#114636','#ed6424',0x30604e]
]
function enamel(rand){
 const c=document.createElement('canvas');c.width=2048;c.height=1024
 const g=c.getContext('2d',{willReadFrequently:true})
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function label(x,y,size,text,w){
   g.font='900 '+size+'px sans-serif';g.textAlign='center';g.textBaseline='middle'
   g.fillStyle='#171e1e';g.fillText(text,x+3,y+5,w)
   g.fillStyle='#fff2ca';g.fillText(text,x,y,w)
 }
 names.forEach(([main,side,unit,bg,trim],i)=>{
   g.save();g.translate(0,i*256)
   rect(0,0,2048,256,bg)
   rect(0,197,1536,30,trim)
   rect(0,232,1536,5,'#deccaf')
   rect(1536,0,512,256,trim)
   rect(1551,13,481,228,bg)
   label(1792,76,69,side,449);label(1792,175,104,unit,443)
   label(862,107,135,main,1274)
   g.fillStyle=trim
   if(i===0){
     rect(74,23,59,149,trim);rect(28,68,151,59,trim)
   }else if(i===1){
     g.beginPath()
     for(let k=0;k<12;k++){
       const r=k%2?45:88,t=k*Math.PI/6
       g.lineTo(112+r*Math.sin(t),105-r*Math.cos(t))
     }
     g.closePath();g.fill();g.fillStyle='#fff1c0'
     g.beginPath();g.arc(112,105,26,0,Math.PI*2);g.fill()
   }else if(i===2){
     for(let k=0;k<3;k++)rect(44+k*46,29+(k-1)**2*46,34,150-(k-1)**2*46,trim)
   }else{
     g.beginPath();g.arc(103,117,63,0,Math.PI*2);g.fill()
     g.fillStyle='#aed859';g.beginPath();g.ellipse(127,37,42,17,-.38,0,Math.PI*2);g.fill()
   }
   for(let k=0;k<5400;k++)rect(rand()*2048,rand()*256,rand()*8,rand()*3,rand()<.5?'#190e154c':'#efe6bc32')
   for(let k=0;k<220;k++)rect(rand()*2048,rand()*108,rand()*3,rand()*134,'#100e1126')
   g.restore()
 })
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return new T.MeshLambertMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:1.03})
}

export function east(ctx){
 const {concrete,brick,worn,metal,glow,atlas,glass}=facadeMaterials()
 let seed=107
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const signs=enamel(rand),iron=0x232d31,steel=0x9da1a0,amber=0xffaa52,white=0xd9d4c3
 const pi=Math.PI
 for(let id=0;id<4;id++){
   const X=id%2?126:90,Z=id<2?-18:18,s=Z<0?1:-1
   const levels=[5,3,6,1][id],roof=4.25+levels*3.22
   const accent=names[id][5],body=id===2?brick:concrete,wall=[0xc8d7d0,0xb4aca0,0xdba38c,0xe1d6c9][id]
   function group(){
     const o=new T.Group();o.position.set(X,0,Z);o.rotation.y=s===1?0:pi
     return o
   }
   const fixed=group()
   function hit(x,z,w,d,h,bottom=0,kind='wall',hp=0,parent){
     const solid=ctx.solid(X+s*x,Z+s*z,w,d,h,kind,hp,bottom,parent)
     // Only solid masonry with an exact visual depth is a safe blocker.
     if(hp&&parent&&(kind==='door'||kind==='wall'))solid.shutter=true
     if(kind==='wall'&&!hp&&bottom===0&&h>=3.8&&Math.max(w,d)>3)solid.occluder=true
     if(kind==='wall'&&hp)solid.surface='stone'
     return solid
   }
   function box(x,y,z,w,h,d,col,m=metal,parent=fixed){
     const geo=new T.BoxGeometry(w,h,d),color=new T.Color(col)
     const a=geo.attributes.position,uv=geo.attributes.uv,c=[]
     for(let j=0;j<a.count;j++){
       const shade=a.getY(j)<0&&h>1?.7:1
       c.push(color.r*shade,color.g*shade,color.b*shade)
       if(m.map)uv.setXY(j,uv.getX(j)*(j<8?d:w)/4.2,uv.getY(j)*(j>=8&&j<16?d:h)/4.2)
     }
     geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
     const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o
   }
   function plate(x,y,z,w,h,u,v,U,V,yaw=0,m=atlas,parent=fixed){
     const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv,n=m===atlas?2048:1024
     for(let j=0;j<4;j++)uv.setXY(j,(u+2+uv.getX(j)*(U-4))/2048,1-(v+2+(1-uv.getY(j))*(V-4))/n)
     const o=new T.Mesh(geo,m);o.rotation.y=yaw;o.position.set(x,y,z);parent.add(o);return o
   }
   // Both entrances are separate destructibles that match the board anchors.
   box(0,.002,0,19,.096,20,0x9c9b8c,concrete)
   box(0,3.95,0,19,.2,20,0x989489,concrete)
   box(0,(roof+4)/2,0,19,roof-4,20,wall,body)
   hit(0,0,19,20,roof-3.85,3.85)
   for(const k of [-1,1]){
     const p=group(),z=k*9.84
     box(0,1.3,z,1.64,2.6,.16,iron,metal,p)
     for(const q of [-1,1]){
       plate(0,1.33,z+q*.085,1.56,2.48,1280,1024,256,512,q===1?0:pi,atlas,p)
       box(.59,1.25,z+q*.122,.065,.48,.071,steel,metal,p)
       box(0,1.98,z+q*.096,.91,.11,.013,accent,metal,p)
     }
     hit(0,z,1.64,.16,2.6,0,'door',32,p)
     box(0,3.3,z,1.72,1.4,.32,wall,body)
     hit(0,z,1.72,.32,1.4,2.6)
     box(0,2.74,z+.19*k,.56,.13,.11,0xff7338,glow)
     for(const q of [-1,1])box(q*.88,1.36,z,.12,2.72,.39,iron)
     // Side walls sandwich a brittle infilled opening, with intact lintel.
     const x=k*9.35
     for(const q of [-1,1]){
       box(x,2,5.56*q,.3,4,8.24,wall,body)
       hit(x,5.56*q,.3,8.24,4)
       box(x+ k*.13,.21,5.56*q,.19,.4,8.24,iron)
     }
     box(x,3.46,0,.3,1.08,2.88,wall,body)
     hit(x,0,.3,2.88,1.08,2.92)
     const brittle=group()
     box(x,1.46,0,.24,2.92,2.88,0xbd9a82,worn,brittle)
     for(const q of [-1,1]){
       box(x+k*.15,1.46,q*1.28,.06,2.89,.16,0x78604d,metal,brittle)
       box(x+k*.18,1.46,q*.57,.055,.185,1.76,0x8b6554,metal,brittle).rotation.x=q*.52
     }
     hit(x,0,.24,2.88,2.92,0,'wall',88,brittle)
     box(5.16*k,2,-9.84,8.68,4,.32,wall,body)
     hit(5.16*k,-9.84,8.68,.32,4)
     plate(5.25*k,2.36,-10.01,2.42,1.1,1280,1536,256,256,pi)
     for(const [a,b] of [[.82,2],[8.46,9.5]]){
       const center=k*(a+b)/2
       box(center,2,9.84,b-a,4,.32,wall,body)
       hit(center,9.84,b-a,.32,4)
       box(center,.19,10,b-a,.38,.17,accent)
     }
     plate(k*1.45,1.71,10.03,.76,1.04,1536+id%2*256,1024+Math.floor(id/2)*256,256,256)
     for(const [y,h] of [[.212,.424],[3.45,1.10]]){
       box(k*5.23,y,9.84,6.46,h,.32,wall,concrete)
       hit(k*5.23,9.84,6.46,.32,h,y-h/2)
     }
     box(k*5.23,.42,9.84,6.55,.09,.47,iron)
     const span=6.46/3
     for(let j=0;j<3;j++){
       const u=k*(2+(j+.5)*span),pane=group()
       for(const q of [-1,1])plate(u,1.66,9.84+.022*q,span-.07,2.44,512*((j+id)%4),0,512,512,q===1?0:pi,glass,pane)
       box(u,1.02,9.84,span-.06,.08,.048,accent,metal,pane)
       hit(u,9.84,span-.065,.045,2.46,.43,'glass',12,pane)
       box(u-k*span/2,1.65,9.84,.073,2.48,.22,iron)
       hit(u-k*span/2,9.84,.073,.22,2.48,.42)
     }
     // Service conduits, standpipe clips and vents.
     box(k*9.568,roof*.47,-8.3,.135,roof*.94,.135,steel)
     for(let l=0;l<levels;l++)box(k*9.563,3.45+l*3.22,-8.3,.18,.09,.26,iron)
   }
   // Upper floors. Balconies on Alder Court; the hospital's curtain wall
   // has narrower mullions and horizontal ice-blue spandrels.
   for(let side=0;side<4;side++){
     const angle=side*pi/2,A=Math.round(Math.sin(angle)),B=Math.round(Math.cos(angle)),depth=A?9.5:10
     const bays=id===0?7:id===3?4:5
     for(let l=0;l<levels;l++){
       const y=5.74+l*3.22,width=(A?18.9:17.84)/bays
       for(let j=0;j<bays;j++){
         const u=(j+.5-bays*.5)*width,win=rand()<.07?10:Math.floor(10*rand())
         const w=width*[.955,.58,.64,.8][id]
         plate(B*u+A*(depth+.02),y,B*(depth+.02)-A*u,w,2.04,1280+win%3*256,Math.floor(win/3)*256,256,256,angle)
         if(!side&&id===2&&j%2===0){
           box(u,y-1.14,10.48,3.15,.15,1.17,0x857f73,concrete)
           box(u,y-.15,11,3.15,.08,.06,iron)
           for(let i=-5;i<=5;i++)box(u+i*.30,y-.61,11,.042,.94,.042,iron)
           if(rand()>.44)box(u+.3,y-.47,11.06,1.18,.73,.038,rand()>.34?0x566464:0xa88166)
         }
       }
       if(id===0||id===1||id===3)
         box(A*(depth+.05),y-1.11,B*(depth+.05),A?.19:19,.21,A?20:.19,accent)
     }
   }
   // Entrance architecture.
   box(0,roof,0,19.43,.32,20.39,accent)
   box(0,roof+.23,0,19.66,.15,20.61,iron)
   for(const q of [-1,1]){
     box(q*5.3,roof+.84,-2.6,4.1,1.28,4.11,0x82786e,concrete)
     plate(q*5.3,roof+.88,-.53,3.68,.91,1280,1536,256,256)
     box(q*5.3,roof+1.48,-2.6,4.24,.13,4.28,iron)
   }
   if(id===0){
     box(0,12.25,10.23,4,16.29,.56,0x87a5a6,concrete)
     for(let l=0;l<4;l++)box((l-1.5)*.87,10.42,10.59,.16,10.86,.22,steel)
     for(const v of [false,true])box(0,18,10.68,v?.89:3.1,v?3.1:.89,.32,0xff210d,glow)
     box(0,3.01,11.06,15.94,.32,2.4,0x934844)
     for(let j=-3;j<=3;j++)box(j*2,2.83,11.87,.88,.08,.22,0xfff4cb,glow)
   }else if(id===1){
     for(let j=-3;j<=3;j++)box(j*3,8.57,10.19,.49,9.4,.53,0xded2ba,concrete)
     for(let j=-2;j<=2;j++)box(j*.39,roof+2.67,1.8,.054,5.8-Math.abs(j),.054,iron)
     for(const q of [-1,1])for(let j=0;j<5;j++){
       const x=q*(3+j*1.21)
       box(x,1.32,11.47,.24,2.64,.25,0xaeac9c,concrete)
       hit(x,11.47,.24,.25,2.64)
     }
     box(0,2.96,10.84,16.6,.43,1.8,accent)
   }else if(id===3){
     for(let j=-10;j<=10;j++)box(j*.82,2.88,10.89,.82,.085,2.13,j%2?0xe9cf9c:0x963225).rotation.x=.24
     box(0,2.61,11.92,17.22,.18,.115,0x863219)
   }
   const width=[11.6,9.91,7.2,14.21][id]
   box(0,3.92,10.56,width+.24,1.54,.31,iron)
   plate(0,3.92,10.74,width,1.39,0,id*256,1536,256,0,signs)
   for(const q of [-1,1]){
     const x=q*8.9
     box(x,2.36,10.64,.09,2.15,.88,iron)
     box(x,2.38,11.06,1.13,.66,.133,iron)
     plate(x,2.38,11.15,1.08,.58,1536,id*256,512,256,0,signs)
     box(x,2.36,10.81,.91,.092,.71,iron)
     box(x,1.96,11.12,.31,.11,.11,amber,glow)
   }
   ctx.add(fixed);ctx.shadow(X,Z,30,31)
 }
}
