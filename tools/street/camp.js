import {shelter} from '../../src/street-tiles.js'
import {studio} from './art.js'

export function draw(){
 const {g,tile,rand,lerp,pick,rect,line,ellipse,circle,fade,bloom,path,type,pi,rotate,wear,finish}=studio(shelter,78247)
 const cream='#f2e6c9',red='#a33221',ink='#232924',oil='#242222',gold='#fbb84d'
 const stitch=(x,y,w,h)=>{
   rect(x-3,y,w+6,h,'#23190657')
   for(const xx of [x+2,x+w-2])for(let j=y;j<y+h;j+=9){
     line(xx,j,xx+.8,j+6,'#fce9bdc2',1.78)
   }
 }
 const screw=(x,y,r=8)=>{
   circle(x-1,y+3,r+1,'#000000b2')
   circle(x,y,r,fade(x-r,y-r,x,y+r,cream,'#787570','#d6cbb8','#504938'))
   rotate(x,y,rand()*pi,()=>line(-r*.615,0,r*.615,0,'#282420',r*.264))
 }
 const cross=(x,y,s,c)=>{
   rect(x-s,y-.335*s,2*s,s*.67,c);rect(x-.335*s,y-s,s*.67,s*2,c)
 }
 for(const north of [0,1]){
   // Preserve both pieces of the broadcast story in the handwriting
   // used by the inventory journal. Add folds, a stain and old tape.
   tile(north?'north':'south','#f2ebd4',(w,h)=>{
     rect(0,0,w,h,fade(0,0,w,h,'#7d420e42','#d7ab6c0e','#ede2c011','#824b2026'))
     for(let y=64;y<h;y+=54)line(0,y,w,y,'#31598957',2)
     rect(54,0,2,h,'#b44e465f')
     for(let y=38;y<h;y+=110){
       circle(21,y,9,'#fff2ca');circle(21,y-2,9,'#4c3924')
     }
     rect(0,0,w,h,fade(0,0,w,0,'#fffbda00',[.485,'#fffff311'],[.495,'#fffac764'],[.5,'#76563a38'],[.542,'#3b251100'],'#fffefd08'))
     for(let i=0;i<7;i++)ellipse(474,567,116+rand()*6,101+rand()*7,'#7f431415',lerp(2,5))
     for(let i=0;i<16;i++){
       const x=421+rand()*77,y=452+rand()*51
       circle(x,y,lerp(2,9),'#74431135')
     }
     const words=north?['North Camp','We heard them','on the radio.','','They kept calling','the same names.','','I had to turn','it off.']:['South Camp','Three more left','at first light.','','Keep the fire','burning.','','They know to','look for smoke.']
     for(let i=0;i<words.length;i++){
       rotate(71+rand()*16,99+54*i,lerp(-.054,.01),()=>{
         type(words[i],0,0,i?54:72,i?'#272c38':'#8e291b',399,'Caveat',600,'left')
       })
     }
     path([69,138,348,121,278,131],'#84231e',3)
     if(!north){
       path([337,324,360,298,359,324,397,274,389,322,411,312,406,353,359,355,337,324],'#883626',4)
       line(328,371,413,356,'#543d34',6);line(337,359,404,375,'#543d34',6)
     }else{
       g.strokeStyle='#364069';g.lineWidth=4;g.strokeRect(314,467,122,71)
       for(let i=0;i<7;i++)line(326,480+i*7,379,480+i*7,'#364069',3)
       circle(408,503,16,'#364069',3);line(328,468,289,421,'#364069',4)
     }
     wear(w,h,.55,.7)
   })
 }
 for(const name of ['canvas','flap','strap','weave','stitched']){
   tile(name,'#e3dac4',(w,h)=>{
     const cord=name==='strap'
     for(let i=0;i<w;i+=3)line(i,0,i,h,cord?'#35282143':'#3822041c')
     for(let i=0;i<h;i+=4)line(0,i,w,i,'#3417091e')
     for(let k=0;k<31;k++){
       const a=lerp(-.58,.58),x=rand()*w
       rotate(x,k%2?h:0,a,()=>{
        const e=3+rand()*18
        rect(-e,-h*.7,e*2,h*1.4,fade(-e,0,e,0,'#00000000','#25180c16','#fff8ef49','#00000000'))
       })
     }
     // Mud splashes concentrate at the skirt, with lighter sun wear at the ridge.
     rect(0,0,w,h,fade(0,0,0,h,'#fff7d636','#fffce617','#19090108','#4729103e'))
     for(let k=0;k<h*1.13;k++)ellipse(rand()*w,h*(1-.35*rand()**4),.3+rand()**3*13,.4+rand()*6,'#48311d36',0,rand()*1.5)
     for(const a of [5,w-24])stitch(a,0,19,h)
     if(name==='flap'){
       rect(0,144,w,31,'#47423455');rect(0,144,w,25,'#fffff2b7')
       path([102,314,212,314,158,209],cream,6)
       path([157,232,127,285,156,260,189,284],'#30363489')
       type('G H   /   0 8',157,334,19,'#453726a6',140,'monospace')
     }
     if(name==='stitched'){
       for(const y of [31,h-33])for(let x=7;x<w;x+=12)line(x,y,x+8,y,'#faf8f2d0',2)
       for(const x of [30,w-30])for(const y of [30,h-30])screw(x,y,9)
     }
     wear(w,h,.73,1.6)
   })
 }
 tile('timber','#d2a66e',(w,h)=>{
   for(let i=0;i<780;i++){
     const y=rand()*h,x=rand()*w,c=pick(['#4b210f35','#fff7bd5b','#5534176d'])
     const l=rand()**2*380
     path([x-l,y,x-l*.73,y+rand()*4,x-l*.53,y+2,x,y],c,rand()*3.4)
   }
   for(let x of [112,341]){
     const y=lerp(64,148)
     for(let i=1;i<25;i++)ellipse(x,y,i*2.31,i*.67,'#38291855',.9,-.048)
     ellipse(x,y,9,3.67,'#37220d64')
   }
   rect(0,0,w,8,'#ffe4ad42');rect(0,h-9,w,9,'#25191453')
   for(const x of [28,w-28])screw(x,h*.5,7)
   wear(w,h,1.9,1.67)
 })
 tile('noteTape','#dcc58e',(w,h)=>{
   for(let k=0;k<h;k+=4)line(0,k,w,k,'#46322335')
   for(let i=0;i<11;i++)rect(rand()*w,0,.9+rand()*5,h,'#fff4d733')
   wear(w,h)
 })
 tile('barrel','#975036',(w,h)=>{
   for(let i=0;i<w*1.6;i++){
     const x=rand()*w,y=rand()*h
     rect(x,y,1+rand()**5*32,rand()*47,pick(['#351c1352','#e3935d35','#9350314d','#f1d7911f']))
   }
   rect(0,0,w,h,fade(0,0,0,h,'#191818','#100e0fcc','#32140811','#20130f1d','#1b100e8a'))
   for(let i=0;i<900;i++)rect(rand()*w,0,rand()**2*18,32+rand()**4*113,'#0e09061a')
   for(let i=0;i<13;i++){
     const x=rand()*w,y=rand()*h
     for(let j=0;j<15;j++)ellipse(x+rand()*51,y+rand()*38,rand()*13,rand()*4,'#300e0771')
   }
   rect(0,154,w,78,'#e7d7a5ab')
   for(let k=0;k<3;k++)type('GREYHAVEN    •    PUBLIC WORKS',w*(k+.5)/3,193,23,ink,w/3-21,'sans-serif')
   for(const y of [119,257,379])rect(0,y-9,w,33,fade(0,y-9,0,y+20,'#140e0500','#1b100cca','#140e0500'))
   for(let j=0;j<40;j++){
     const x=j*w/40
     circle(x,330,8,'#e3cba2')
     circle(x,327,8,'#161311')
   }
   wear(w,h,2.9,3.3)
 })
 tile('metal','#aaa79b',(w,h)=>{
   for(let i=0;i<640;i++){
     const x=rand()*w,y=rand()*h
     rect(x,y,lerp(.2,28),.3+rand()**3*3,pick(['#3623135a','#cbc7b98a','#fff7c955']))
   }
   wear(w,h,2.3)
 })
 tile('crackle','#221719',(w,h)=>{
   for(let i=0;i<240;i++)ellipse(rand()*w,rand()*h,2+rand()*18,2+rand()*5,pick(['#893920','#d54e19','#160c09','#4a2e21']),0,rand())
   wear(w,h,1)
 })
 tile('foil','#e3e0c8',(w,h)=>{
   rect(0,0,w,h,fade(0,0,w,h,'#ae9874','#fffaed','#968775','#f1e6c9'))
   wear(w,h,2)
 })
 tile('relief','#0b484a',(w,h)=>{
   rect(7,7,w-14,h-14,cream);rect(11,11,w-22,h-22,'#254946')
   cross(82,h*.5,47,cream)
   type('GREYHAVEN COUNTY',w*.61,41,26,cream,w*.6,'sans-serif')
   type('RELIEF',w*.61,94,77,cream,w*.6)
   type('SURVIVOR CAMP    /    08',w*.61,145,19,cream,w*.68,'monospace')
   for(const x of [27,w-27])for(const y of [24,h-24])screw(x,y,7)
   wear(w,h,1.7)
 })
 tile('kit',red,(w,h)=>{
   g.strokeStyle='#edd6ae';g.lineWidth=4;g.strokeRect(9,9,w-18,h-18)
   cross(100,h*.49,68,cream)
   type('MEDICAL',w*.699,88,37,cream,w*.441)
   type('UNIT  07',w*.699,127,24,cream,w*.41,'monospace')
   for(let k=0;k<34;k++)rect(195+k*4,154,lerp(1,3),29,cream)
   wear(w,h,2)
 })
 tile('zip','#41382f',(w,h)=>{
   for(let i=0;i<w;i+=7)for(const s of [-1,1])rect(i+s*2,89+s*22,4,26,'#c6c0a5')
   for(const y of [6,h-13])for(let i=1;i<w;i+=10)line(i,y,i+6,y,'#e3dbca')
   wear(w,h)
 })
 tile('transceiver','#302e24',(w,h)=>{
   for(let y=13;y<h-13;y+=7)line(13,y,152,y,'#120f0f',4)
   rect(167,9,186,58,oil);rect(172,14,176,48,'#b3bd79')
   type('FM   91.3',262,38,31,oil,163,'monospace',600)
   type('WESTERN',215,90,15,cream,91)
   for(let i=0;i<6;i++)rect(274+i*14,81,11,18,i===0?gold:ink)
   wear(w,h,.62)
 })
 tile('tin','#d1b257',(w,h)=>{
   rect(0,19,w,53,'#903525')
   for(const f of [0,.5,1]){
     type('ORBIT',w*f,47,38,cream,w*.362)
     type('BEANS',w*f,96,26,ink,w*.322);type('14 oz',w*f,134,20,red,63,'monospace')
   }
   for(const x of [54,169])for(let i=0;i<7;i++)rect(x+i*3,72,1.41,41,ink)
   wear(w,h,1.44)
 })
 tile('polish','#ffffff',(w,h)=>rect(0,0,w,h,fade(0,0,0,h,'#3b3830','#968a78','#fffefd','#c4b7a7','#605951')))
 tile('white','#fdfdfd')
 tile('bolt',ink,()=>screw(59,59,51))
 return finish(1.13)
}
