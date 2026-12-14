import {stores} from '../../src/street-tiles.js'
import {studio} from './art.js'

export function draw(){
 const {g,rand,lerp,pick,path,type,rotate,circle,rect,ellipse,tile,line,fade,pi,bloom,wear,finish}=studio(stores,155812)
 const milk='#f7eed5',ink='#1a2624',gold='#ffb431',red='#bf371e'
 const tau=pi*2
 function rivet(x,y,r=5){
   circle(x+1,y+2,r+2,'#110e0dc2')
   circle(x,y,r,fade(x,y-r,x,y+r,'#f2edda','#8c9392','#c2b7a7','#57534a'))
   rotate(x,y,rand()*pi,()=>{line(-r*.77,0,r*.77,0,'#383125',1.7)})
 }
 function plus(x,y,r,c){
   rect(x-r,y-.34*r,r*2,r*.68,c)
   rect(x-.34*r,y-r,r*.68,2*r,c)
 }
 function barcode(x,y,w,h,c){
   for(let a=0;a<w;){
     const n=rand()<.17?4:1.4
     rect(a+x,y,n,h,c)
     a+=n+1+rand()*3
   }
 }
 function crest(x,y,r,c,k){
   const points=[]
   for(let i=0;i<12;i++){
     const a=pi*i/6,l=i%2?r*.57:r
     points.push(x+l*Math.sin(a),y-l*Math.cos(a))
   }
   path(points,c)
   circle(x,y,r*.32,k)
   circle(x,y,r*.21,c,2.4)
 }
 const prints=[
  ['1','ROOK 12','02','#fdb052','QUARTERMASTER'],
  ['2','NYX 4','03','#60d2c5','QUARTERMASTER'],
  ['3','KITE 3','04','#fc7652','QUARTERMASTER'],
  ['4','ATLAS 8','05','#fbce65','QUARTERMASTER'],
  ['5','LUMEN 6','06','#76d1e7','QUARTERMASTER'],
  ['supply','SUPPLIES','G7','#fcd078','CITY OF GREYHAVEN'],
  ['med','MEDICAL','+','#f9ead1','EMERGENCY RESPONSE'],
  ['fuse','RADIO FUSE','FM',gold,'GREYHAVEN ELECTRIC'],
  ['relief','RELIEF','+','#e1ece3','COUNTY RESCUE']
 ]
 for(const [name,text,code,c,brand] of prints){
   const bg=name==='med'?red:name==='relief'?'#196865':ink
   tile(name,bg,(w,h)=>{
     rect(5,5,w-10,h-10,c);rect(9,9,w-18,h-18,bg)
     rect(12,12,120,h-24,c)
     if(code==='+')plus(72,74,45,bg)
     else{
       type(code,72,69,84,bg,101,'sans-serif',900)
       type(name==='fuse'?'91.3 MHz':name==='supply'?'FIELD UNIT':'KIT NO.',72,119,15,bg,102,'monospace')
     }
     type(brand,296,29,22,c,270,'monospace',800)
     type(text,301,81,69,milk,300)
     type('SHIPPING AUTH.  •  OR  /  GH-28',299,122,15,c,291,'monospace',600)
     barcode(w-43,18,24,114,c)
     for(const a of [18,w-18])for(const b of [18,h-18])rivet(a,b,4)
     wear(w,h,1.8,.64)
   })
 }
 tile('polymer','#e5e1da',(w,h)=>{
   rect(0,0,w,h,fade(0,0,0,h,'#958e7b','#f2f2ef','#e3e5df','#f7f8f4','#cec5b4','#857460'))
   for(let i=0;i<1700;i++){
     const x=rand()*w,y=rand()*h
     circle(x,y,rand()*.8+.21,rand()<.5?'#29292747':'#fffefaab')
   }
   wear(w,h,2,2)
 })
 tile('metal','#8a857d',(w,h)=>{
   rect(0,0,w,h,fade(0,0,w*.23,h,'#676c6c','#a4a598','#eeede7','#777970','#c6bda8','#696459'))
   for(let i=0;i<460;i++)line(rand()*w,rand()*h,w,rand()*h,pick(['#fff8ec12','#12141214']),rand()*.72)
   wear(w,h,2,1.5)
 })
 tile('wood','#b88451',(w,h)=>{
   for(let i=0;i<560;i++){
     const k=lerp(-w,w),y=rand()*h,j=rand()*6
     path([k,y,k+w*.37,y-j,k+w*.81,y+j*.22,k+w,y-j*.44],pick(['#2817124b','#d5a27599','#f3dbb444','#5b2c1544']),lerp(.31,3.4))
   }
   for(let i=0;i<7;i++){
     const x=rand()*w,y=rand()*h,r=rand()*11
     for(let n=0;n<7;n++)ellipse(x,y,r+n*4,r*.44+n*.838,'#562a1848',1)
   }
   for(const x of [16,w-16])for(const y of [18,h-18])rivet(x,y,4)
   rect(0,0,w,4,'#f9daa197');rect(0,h-8,w,8,'#1e1c1c63')
   wear(w,h,1.5)
 })
 for(const m of ['strap','canvas','fabric'])tile(m,m==='strap'?'#e7dcc0':'#c0b8a4',(w,h)=>{
   for(let i=0;i<w;i+=3)line(i,0,i,h,'#1418194a',1)
   for(let i=0;i<h;i+=4)line(0,i,w,i,'#fff8ef4f',2)
   for(let x of [w*.05,w*.95]){
     rect(x-2,0,5,h,'#19151492')
     for(let y=0;y<h;y+=15)line(x,y,x,y+9,'#ffedccbd',2)
   }
   wear(w,h,1.2)
 })
 tile('cross','#eeeadd',(w,h)=>{
   const x=w*.5
   circle(x,x,x-9,red);circle(x,x,x-16,milk,3)
   plus(x,x,78,milk)
   wear(w,h,1.9)
 })
 tile('foam','#121619',(w,h)=>{
   for(let i=0;i<2800;i++)circle(rand()*w,rand()*h,rand()*1.8,i%3?'#4041408a':'#010200de')
 })
 tile('tag','#e2d3ae',(w,h)=>{
   type('G H   /   0117',w*.5,24,28,ink,211,'monospace')
   rect(14,42,w-28,3,ink)
   barcode(14,52,w-31,53,ink)
   type('58134 • 271006 • 4',w*.5,122,17,ink,w-36,'monospace')
   wear(w,h)
 })
 tile('bolt','#52534e',(w,h)=>rivet(w*.5,h*.5,w*.38))
 tile('caution','#201d19',(w,h)=>{
   for(let x=-h;x<w;x+=72)path([x,0,x+32,0,x+32+h*.7,h,x+h*.7,h],gold)
   wear(w,h,2)
 })
 tile('circuit','#204935',(w,h)=>{
   for(let i=0;i<80;i++){
     const x=rand()*w,y=rand()*h,r=rand()*91
     path([x,y,x+r,y,x+r+13,y+13,x+r+13,y+82],'#a5aa60',1.21)
     circle(x,y,2.6,milk)
   }
   for(const x of [41,140])for(const y of [48,145]){
     for(let i=-5;i<=5;i++)rect(x-32,y+i*6,68,3,'#baad8a')
     rect(x-22,y-36,45,72,'#17191c')
     circle(x-11,y-21,4,'#353430')
   }
   for(let i=0;i<11;i++)rect(i*20+15,h-44,12,44,'#cca454')
 })
 tile('band','#efdbc0',(w,h)=>{
   rect(0,29,w,143,'#266167')
   circle(w/2,102,62,milk)
   plus(w/2,102,46,red)
   type('STERILE',w/2,209,48,'#122526',w-11)
   type('EMERGENCY CARE',w/2,249,23,ink,w-16,'monospace')
   wear(w,h)
 })
 tile('arrow',ink,(w,h)=>{
   for(const x of [37,83])path([x-18,49,x,16,x+18,49,x+7,49,x+7,88,x-7,88,x-7,49],milk)
   rect(18,95,84,9,milk);wear(w,h)
 })
 tile('signal','#0e2119',(w,h)=>{
   for(let i=0;i<10;i++)rect(12+i*23,17,15,h-34,i<7?'#9ed942':i<9?gold:'#ef351f')
   rect(0,0,w,h,fade(0,0,0,h,'#00000084','#ffffff2d','#00141294'))
 })
 tile('white','#f9f8ef')
 tile('foil','#959998',(w,h)=>{
   for(let i=0;i<320;i++){
     const x=rand()*w,y=rand()*h
     path([x,y,x+rand()*74,y+rand()*5,x+rand()*31,y+rand()*29],i%3?'#ccded67c':'#1720234b')
   }
   wear(w,h)
 })

 tile('radio','#2d3739',(w,h)=>{
   rect(0,0,w,h,fade(0,0,0,h,'#1d2727','#44524e','#303836','#414845','#222c2c'))
   rect(20,26,718,57,'#172325')
   type('GREYHAVEN   /   CIVIL DEFENSE',290,55,34,milk,498,'monospace')
   rect(565,26,173,57,'#e2c07d')
   type('TX   08',648,54,39,ink,156)
   for(const [x,label] of [[118,'SIGNAL'],[329,'POWER']]){
     rect(x-97,96,194,180,'#1a2424')
     type(label,x,295,21,milk,166,'monospace')
     rect(x-91,321,181,24,'#172122')
     for(let j=0;j<31;j++)rect(x-84+j*5.6,323,2,21,'#797264')
   }
   type('EMERGENCY   /   UHF',587,122,20,milk,235,'monospace')
   for(let x=475;x<=703;x+=26)for(let i=0;i<28;i++){
     circle(x,152+i*6,2.6,ink)
     circle(x,151+i*6,2,'#010307')
   }
   for(const x of [14,w-14])for(const y of [14,h-14])rivet(x,y,7)
   wear(w,h,.81)
 })
 for(const [name,theme] of [['dial','dB'],['dial2','V']])tile(name,ink,(w,h)=>{
   const x=w*.5,y=h*.5
   circle(x,y,120,'#53554c')
   circle(x,y,114,'#151a18')
   circle(x,y,105,bloom(122,154,152,'#f8ebbd','#ebddac','#a09371'))
   type(theme,x,y+1,36,ink,112)
   type('GREYHAVEN',x,y+71,15,ink,145,'monospace')
   for(let i=0;i<=44;i++){
     const a=(i-22)*.083
     const col=i<36?ink:red
     const u=Math.sin(a),v=-Math.cos(a)
     line(x+u*91,y+v*91,x+u*(i%4?83:75),y+v*(i%4?83:75),col,i%4?1.6:3.12)
     if(!(i%4))type(i,x+u*61,y+v*61,14,col,24,'monospace')
   }
   line(x,y+30,name==='dial'?89:179,59,red,4.5)
   circle(x,y+30,11,ink)
   ellipse(x-42,y-74,66,15,'#ffffff57',0,-.51)
   wear(w,h,.41)
 })
 tile('speaker','#121918',(w,h)=>{
   for(let i=0;i<h;i+=5)for(let j=0;j<w;j+=6){
     circle(j+(i%2)*3,i,2.32,'#454945')
     circle(j+(i%2)*3,i-.92,2.29,'#101311')
   }
 })
 tile('vent','#47534f',(w,h)=>{
   for(let y=18;y<h-14;y+=29){
     rect(6,y-3,w-12,25,fade(0,y-3,0,y+22,'#b5b9a5','#4d5554','#192529','#111512','#202325'))
   }
   wear(w,h)
 })
 tile('switches','#1d2524',(w,h)=>{
   type('CONTROL',124,29,26,milk,w-15,'monospace')
   for(const [y,label] of [[62,'GAIN'],[172,'MODE']]){
     type(label,164,y+23,22,milk,86,'monospace')
     for(let i=0;i<=14;i++)rotate(75,y+24,(i-7)*.31,()=>rect(-2,-41,4,10,milk))
     circle(75,y+24,24,'#050b0b')
   }
   wear(w,h)
 })
 tile('ac','#dfd0a9',(w,h)=>{
   rect(8,8,w-16,h-16,'#191e1e')
   rect(13,13,w-26,h-26,'#e4d8b8')
   rect(18,18,w-36,51,red)
   type('DANGER',123,44,42,milk,199)
   path([122,76,48,176,196,176],ink)
   path([126,93,100,130,121,130,106,163,146,119,123,119,138,93],gold)
   type('HIGH VOLTAGE',123,202,26,ink,185)
   wear(w,h,1.5)
 })
 tile('channel','#101c19',(w,h)=>{
   type('91.3',164,62,93,'#ffce69',231,'monospace')
   type('FM',329,76,45,'#ffce69',78,'monospace')
   for(let i=0;i<5;i++)rect(386+i*18,79-i*11,12,i*11+19,i<4?'#aeef86':'#698473')
   rect(0,0,w,h,fade(0,0,0,h,'#d8f1fb2d','#46281e00','#17150ed4'))
 })
 tile('panel','#c5c0a7',(w,h)=>{
   crest(53,h*.5,44,ink,milk)
   type('PROPERTY OF',168,34,18,ink,126,'monospace')
   type('GH RADIO',169,63,25,ink,138)
   barcode(102,83,131,19,ink)
   wear(w,h)
 })
 return finish(.86)
}
