import {trade} from '../../src/street-tiles.js'
import {studio} from './art.js'

export function draw(){
 const {g,rand,pick,lerp,path,type,rotate,circle,rect,ellipse,tile,line,fade,bloom,pi,wear,finish}=studio(trade,833817)
 const red='#bc3321',white='#fcf3db',blue='#146085',ink='#172323',gold='#f5be46',grey='#686969'
 const teal='#175958',sun='#e79025',wine='#87252a'
 function lettering(t,x,y,sz,col,w,font='sans-serif'){
   type(t,x,y,sz,col,w,font,900)
 }
 function logo(x,y,r,c){
   for(let i=0;i<3;i++)rotate(x,y,pi/3*i,()=>rect(-r*.254,-r,r*.508,r*2,c))
   ellipse(x,y,r*.077,r*.774,white)
   g.strokeStyle=white;g.lineWidth=r*.075;g.beginPath()
   g.moveTo(x,y-r*.537);g.bezierCurveTo(x-r*.57,y-r*.328,x+r*.514,y+.15*r,x,y+.284*r);g.stroke()
 }
 function bolt(x,y,r,c){
   rotate(x,y,.22,()=>{
     g.scale(r/100,r/100);path([-15,-95,39,-95,13,-16,54,-16,-25,96,-8,19,-58,19],c)
   })
 }
 function bar(x,y,w,h,c=ink){
   for(let j=0;j<w;){
     const n=rand()<.27?3:1
     rect(x+j,y,n,h,c)
     j+=n+1+rand()*3
   }
 }
 function stripe(w,h,service){
   const c=service?gold:red
   rect(0,0,w,h,fade(0,0,0,h,'#cccdc0','#fcfcfa','#f3efdc','#e2dfd3','#c6b598'))
   rect(0,h*.769,w,h*.172,c)
   rect(0,h*.74,w,5,c)
   rect(0,h*.962,w,4,c)
   for(let i=0;i<25;i++)rect(rand()*w,0,lerp(1,3),rand()*h,'#59483920')
   for(const y of [9,h-11])for(let j=10;j<w;j+=62)circle(j,y,3.4,'#62574386')
 }
 for(const [name,service] of [['ambulance',false],['service',true]]){
   const accent=service?ink:blue
   tile(name,null,(w,h)=>{
     stripe(w,h,service)
     if(service){
       circle(152,148,110,'#fbaf13');circle(152,148,106,ink,9)
       bolt(152,151,90,ink)
     }else logo(160,145,106,blue)
     lettering('G R E Y H A V E N',652,81,53,accent,639)
     lettering(service?'ELECTRIC':'PARAMEDIC',646,163,86,accent,667)
     lettering(service?'MUNICIPAL   •   FIELD SERVICE':'E M E R G E N C Y     M E D I C A L',644,238,31,accent,631,'monospace')
     lettering(service?'POWER DISPATCH     /     01':'AMBULANCE     /     08',w/2,h*.854,45,service?ink:white,w*.77,'monospace')
     for(const x of [24,w-23])rect(x,0,2,h,'#7a715f99')
     wear(w,h,1.57,1.57)
   })
   tile(service?'electric':'aid',null,(w,h)=>{
     const c=service?gold:red
     rect(0,0,w,h,fade(0,0,0,h,'#c4c7c2','#f8f6ec','#e4dfd2','#c6b99f'))
     rect(0,47,w,67,c)
     rect(0,41,w,3,c)
     rect(0,117,w,3,c)
     lettering(service?'G R I D   01':'E M S  •  08',w/2,80,38,service?ink:white,w-48)
     if(service){
       circle(w/2,166,39,gold)
       bolt(w/2,166,37,ink)
     }else logo(w/2,166,41,accent)
     lettering(service?'G H E':'R E S C U E',w/2,226,29,accent,w-40)
     wear(w,h,2)
   })
   tile(service?'county':'medic',service?ink:red,(w,h)=>{
     lettering(service?'SERVICE':'AMBULANCE',w/2,53,65,white,w-28)
     lettering(service?'G H  /  P O W E R':'G R E Y H A V E N',w/2,108,25,white,w-41,'monospace')
     wear(w,h)
   })
 }
 tile('plus','#e8e4d3',(w,h)=>{logo(w/2,h/2,107,blue);wear(w,h)})
 tile('brake','#fff6cb',(w,h)=>{
   for(let i=-1;i<7;i++)path([i*83,0,i*83+34,0,i*83+113,h,i*83+79,h],red)
   wear(w,h)
 })
 tile('van',null,(w,h)=>{
   stripe(w,h,false)
   for(const y of [22,146])rect(0,y,w,4,'#8354326d')
   wear(w,h,1.3,2.65)
 })
 tile('burnish','#787b78',(w,h)=>{
   rect(0,0,w,h,fade(0,0,0,h,'#474645','#93928a','#626665','#283131','#909086'))
   for(let i=0;i<85;i++)rect(0,rand()*h,w,1,rand()>.5?'#15151227':'#efeee54d')
   wear(w,h)
 })
 const brands=[
   ['balm','ALPINE','FIRST AID',teal,'#8dc4aa','+'],
   ['red','CIVIC','DRUG STORE',red,'#d88f65','+'],
   ['vita','VITA','DAILY CARE','#b16820',gold,'leaf'],
   ['milk','VALLEY','DAIRY  •  MILK','#295174','#92b3b9','sun'],
   ['oat','MILL','WHOLE OATS','#963d24','#ecaf4d','sun'],
   ['tea','HAVEN','BLACK TEA','#23614e','#a0ab73','leaf'],
   ['mint','ALTO','FRESH MINT','#15789e','#70d3c2','leaf'],
   ['wash','BLUE','DETERGENT','#264590','#f98229','spark'],
   ['auto','OCTO','MOTOR OIL','#2a322e','#ba2c17','bolt'],
   ['coffee','ORBIT','DARK ROAST',wine,'#733c29','sun'],
   ['cola','BREEZE','LIME SODA','#2d6544','#94be4b','leaf'],
   ['cherry','WILD','CHERRY COLA','#9a261c','#e95836','spark'],
   ['pasta','LUNA','PASTA','#b33522',gold,'sun'],
   ['can','RED HILL','TOMATOES','#7f2e26','#d5743d','leaf'],
   ['napkin','LILY','TISSUE','#57747d','#bbceca','spark'],
   ['sauce','EAST','KETCHUP','#aa2319','#b54f2d','leaf']
 ]
 for(const [key,title,sub,c,a,icon] of brands)tile(key,null,(w,h)=>{
   const x=w*.5,y=86
   rect(0,0,w,h,fade(0,0,w,h,a,c))
   rect(0,0,w,19,c);rect(0,23,w,3,white)
   if(icon==='sun'||icon==='spark'){
     for(let i=0;i<12;i++)rotate(x,y,i*pi/6,()=>path([0,0,-17,-160,17,-160],'#fff8cb29'))
   }
   circle(x,y,52,white);circle(x,y,45,a);circle(x,y,41,c)
   if(icon==='+'){
     rect(x-30,y-9,60,18,white);rect(x-9,y-30,18,60,white)
   }else if(icon==='bolt')bolt(x,y,33,white)
   else if(icon==='sun'){
     circle(x,78,21,white)
     path([x-39,89,x-11,77,x+35,89,x+21,114,x-25,114],a)
     for(let i=0;i<3;i++)rect(x-24,96+i*5,49,3,c)
   }else if(icon==='leaf'){
     ellipse(x+5,y-8,21,9,white,0,-.962)
     ellipse(x-11,y+8,16,7,'#babf65',0,.521)
     line(x+3,y-4,x-8,y+22,white,2)
   }else for(let i=0;i<4;i++)rotate(x,y,i*pi*.5,()=>path([0,-32,9,-7,0,11,-9,-8],white))
   rect(0,145,w,54,c)
   lettering(title,x,171,46,white,w-24,icon==='+'?'sans-serif':'serif')
   rect(0,202,w,32,white)
   lettering(sub,x,219,21,ink,w-33,'monospace')
   lettering('GREYHAVEN',x,254,14,white,136,'monospace')
   wear(w,h,.74)
 })
 tile('keyboard','#343a39',(w,h)=>{
   for(let i=0;i<5;i++)for(let j=0;j<8;j++){
     const x=12+44*j,y=11+i*45,c=j===7?i===4?'#74b28c':'#9d5541':j>4?'#7c7568':'#cdc8b8'
     rect(x+1,y+1,40,43,'#171b18')
     rect(x,y,39,39,c)
     rect(x+1,y,38,3,'#fdfbef82')
     lettering(j<=4?(i*5+j)%10:['X','C','>'][j-5],x+19,y+19,19,j>4?white:ink,25,'monospace')
   }
   wear(w,h,.91)
 })
 tile('till','#161e1b',(w,h)=>{
   rect(7,7,w-14,h-14,fade(0,0,w,h,'#24383b','#040b08','#042116'))
   lettering('LAST SALE',147,58,46,'#77bf82',246,'monospace')
   lettering('$ 24.17',w/2,157,93,'#9ee8a0',428,'monospace')
   for(let y=4;y<h;y+=4)rect(5,y,w-10,2,'#11181143')
   rect(6,9,w-12,71,fade(0,0,0,h,'#c1eaf11d','#c1eaf100'))
 })
 tile('bill','#eee8d8',(w,h)=>{
   lettering('GREYHAVEN',w/2,35,35,ink,196,'monospace')
   for(let i=0;i<12;i++){
     rect(26,81+i*17,rand()*72+44,8,'#67645c')
     rect(165,81+i*17,47,8,'#474138')
   }
   lettering('TOTAL   24.17',w/2,303,22,ink,w-64,'monospace')
   bar(31,332,w-72,28)
   wear(w,h)
 })
 tile('tray','#b3b6ac',(w,h)=>{
   for(let i=0;i<16;i++){
     rect(i*28+1,0,25,h,fade(0,0,0,h,'#c9cbc0','#a79e87','#dfdfd6','#aeaca0'))
     rect(i*28+1,0,4,h,'#797568')
   }
   wear(w,h,2.3)
 })
 tile('sale',red,(w,h)=>{
   lettering('S A L E',w*.5,85,89,white,w-32)
   lettering('THIS WEEK',w*.5,179,53,gold,w-69,'monospace')
   wear(w,h)
 })
 tile('price','#dbd5b3',(w,h)=>{
   bar(16,19,153,67)
   lettering('REG • 17340',94,99,16,ink,147,'monospace')
   lettering('$1.99',268,59,58,ink,177)
   wear(w,h)
 })
 tile('panel','#393c3d',(w,h)=>{
   for(let i=0;i<36;i++)rect(9+13.7*i,17,6,82,'#121619')
   wear(w,h)
 })
 tile('label','#f1d9aa',(w,h)=>{
   bar(17,24,121,h-46)
   lettering('RETAIL',280,42,37,ink,251,'monospace')
   lettering('GH-004-27',280,83,27,ink,224,'monospace')
   wear(w,h)
 })
 tile('pricebar','#f0ddae',(w,h)=>{
   for(let i=0;i<4;i++){
     const x=16+i*124
     rect(x,10,109,42,pick([red,ink,teal]));bar(x,65,98,42)
     lettering('$'+(rand()*12).toFixed(2),x+48,143,26,ink,95,'monospace')
   }
   wear(w,h,2)
 })

 tile('carton','#cfa671',(w,h)=>{
   for(let i=0;i<w;i+=4.72)rect(i,0,2,h,'#6f4a2d36')
   rect(24,37,226,124,white)
   lettering('NORTHLINE',137,68,34,ink,211)
   bar(37,104,192,37)
   rect(372,0,67,h,'#916e44a6')
   rect(403,0,5,h,'#3d261875')
   lettering('L O T   4 2',197,264,44,ink,306,'monospace')
   lettering('GREYHAVEN   /   OR',198,311,26,ink,297,'monospace')
   for(let i=0;i<5;i++)rect(0,h-37+i*5,w,2,'#694b3077')
   wear(w,h,2.21)
 })
 tile('fabric','#ddd7cf',(w,h)=>{
   for(let y=0;y<h;y+=3)rect(0,y,w,1,'#605751a4')
   for(let x=0;x<w;x+=5)rect(x,0,1,h,'#ffffffb7')
   wear(w,h)
 })
 tile('chair','#a4a29d',(w,h)=>{
   for(let i=0;i<7;i++){
     const x=i*72
     rect(x,0,72,h,fade(x,0,x+72,0,'#433c36','#a59f96','#f2efe3','#abada8','#3c3e3d'))
     rect(x+4,0,2,h,'#413835')
     for(let y=3;y<h;y+=14)line(x+5,y,x+5,y+7,'#f4e9d3',2)
   }
   for(let i=0;i<21;i++){
     const x=rand()*w,y=rand()*h
     circle(x,y,61,bloom(x,y,61,pick(['#15130f46','#40210b48','#fffed549']),'#15100b00'))
   }
   wear(w,h,1.8)
 })
 tile('timber','#9c6240',(w,h)=>{
   for(let i=0;i<870;i++){
     const x=lerp(-w*.4,w),y=rand()*h
     path([x,y,x+86,y+1,x+219,y-lerp(1,6),x+382,y+.7],pick(['#46271445','#e8ae7682','#52291160']),rand()*1.7)
   }
   wear(w,h)
 })
 tile('menu','#f0dfb7',(w,h)=>{
   rect(18,18,w-36,75,wine)
   lettering('ORBIT',w*.5,55,53,white,227,'serif')
   lettering('ALL DAY DINER',w*.5,120,28,wine,246,'monospace')
   for(let i=0;i<7;i++){
     const y=167+33*i
     type(['COFFEE','HOME FRIES','WAFFLE','TWO EGGS','HAMBURGER','MILKSHAKE','CHERRY PIE'][i],29,y,22,ink,154,'monospace',800,'left')
     lettering((2+rand()*6).toFixed(2),238,y,23,red,61,'monospace')
   }
   rect(23,401,w-46,11,wine)
   wear(w,h)
 })
 tile('chrome',null,(w,h)=>{
   rect(0,0,w,h,fade(0,0,w*.3,h,'#827b70','#e3e2d9','#514940','#636055','#d3c8ba'))
   wear(w,h)
 })
 tile('white','#f0ede4',(w,h)=>wear(w,h))
 return finish(.67)
}
