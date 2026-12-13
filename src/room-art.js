// Original signs, sketches, upholstery and packaging on the same sheet as
// the room names. Rectangles use canvas coordinates with a top-left origin.
export function roomArt(g){
 const art={}
 const paper='#eddfba',ink='#17242a',scarlet='#ae3a30',amber='#ecac4f',blue='#164357'
 let seed=13733
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function fill(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function tile(name,x,y,w,h,bg,draw){
   art[name]=[x,y,w,h]
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
   fill(0,0,w,h,bg)
   draw?.()
   // Edge grime and sun bleaching. Leave an inset
   // around each UV so neighbouring controls don't bleed into the print.
   const wash=g.createLinearGradient(0,0,w*.09,h)
   wash.addColorStop(0,'#130d102a');wash.addColorStop(.12,'#ffeca407')
   wash.addColorStop(.77,'#f7eeb000');wash.addColorStop(1,'#11111834')
   fill(0,0,w,h,wash)
   g.restore()
 }
 function line(points,c,weight=2,closed=false){
   g.beginPath()
   for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
   if(closed){g.closePath();g.fillStyle=c;g.fill()}
   else{g.strokeStyle=c;g.lineWidth=weight;g.stroke()}
 }
 const shape=(points,c)=>line(points,c,0,true)
 function dot(x,y,r,c){
   g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()
 }
 function title(t,x,y,size,c,max=460,face='bold'){
   g.textAlign='center'
   g.font=face+' '+size+'px sans-serif'
   g.fillStyle=c;g.fillText(t,x,y,max)
 }
 function tape(x,y,a){
   g.save();g.translate(x,y);g.rotate(a)
   fill(-42,-10,84,21,'#dbbd76b8')
   for(let k=0;k<3;k++)fill(-42,-7+k*5,84,1,'#feefb654')
   g.restore()
 }
 // The board preserves Mara's account of the two patients left behind.
 tile('board',1024,0,512,256,'#eee6ce',()=>{
   fill(7,7,498,57,'#235852')
   fill(26,19,15,33,paper);fill(17,28,34,15,paper)
   title('PATIENT TRANSFERS',267,50,34,paper,379)
   title('BED            LAST NAME                TRANSPORT',252,86,14,ink,446)
   for(const x of [88,289])fill(x,68,2,168,'#45597899')
   for(let j=0;j<4;j++){
     const y=123+j*34,c=j%2?'#7b3224':'#285252'
     fill(13,y-26,485,2,'#5a626798')
     title('0'+(j+1),53,y,22,blue,75)
     title(['WELLS','BELL','PARK','FOSTER'][j],188,y,22,ink,160,'italic bold')
     title(j%2?'WAITING':'BUS   02',380,y,22,c,150,'italic bold')
     if(j%2){
       g.beginPath();g.ellipse(381,y-7,77,16,-.043,0,Math.PI*2)
       g.strokeStyle=scarlet;g.lineWidth=3;g.stroke()
     }else line([104,y-1,436,y-16],'#15232bb5',4)
   }
 })
 tile('dispatch',1536,0,512,256,'#b09c73',()=>{
   fill(6,6,500,244,'#6d4b2f');fill(19,17,313,222,'#36231d')
   fill(16,14,313,222,'#d5c9ab')
   const khaki='#aeac87'
   for(let j=0;j<6;j++)for(let i=0;i<8;i++)fill(27+i*36,39+j*28,30,22,khaki)
   shape([119,14,160,14,233,123,204,147,250,236,214,236,174,152,196,120],'#608a8d')
   line([18,111,277,111,328,58],paper,8)
   for(const x of [60,169,276])line([x,26,x,221],paper,5)
   line([60,204,60,110,276,110,276,53,176,53,160,21],scarlet,4)
   for(const [x,y] of [[60,199],[276,110],[165,29]]){
     dot(x,y,9,ink);dot(x-1,y-1,7,scarlet);dot(x-3,y-4,2,paper)
   }
   title('TOWER',221,36,17,ink,84);title('CAMP',104,212,16,ink,68)
   title('HOSPITAL',266,142,17,ink,112)
   fill(343,19,151,88,blue);title('CHANNEL',417,48,23,paper,137)
   title('08',416,94,52,amber);tape(392,15,-.11)
   g.save();g.translate(413,176);g.rotate(.12)
   fill(-63,-49,138,111,'#2a1718');fill(-67,-53,138,111,'#edc062')
   title('BUS  02',3,-12,23,ink,121)
   title('OVERDUE',3,25,23,'#922b20',121,'italic bold')
   line([-47,32,57,31],scarlet,3);dot(0,-44,7,scarlet);g.restore()
   tape(63,20,-.19);tape(303,221,-.48)
 })
 // A remembered coast. The same silhouette recurs on the canned goods.
 tile('coast',1024,256,512,256,paper,()=>{
   const sky=g.createLinearGradient(0,9,0,233)
   sky.addColorStop(0,'#496477');sky.addColorStop(.58,'#ef994d');sky.addColorStop(1,'#f9cf74')
   fill(0,0,512,256,sky);dot(306,106,54,'#ffe7a0')
   for(let i=0;i<24;i++)fill(rand()*500,35+rand()*76,rand()*144,2,'#fff1b333')
   for(let j=0;j<3;j++){
     const color=['#735961','#334955','#182d36'][j]
     const ridge=[0,170]
     for(let i=0;i<=512;i+=8)ridge.push(i,69+31*j+28*Math.sin(i*.021+j*2)+rand()*10)
     shape([...ridge,512,185,0,185],color)
   }
   fill(0,173,512,83,'#385d69')
   for(let i=0;i<130;i++)fill(rand()*512,175+75*rand(),rand()*64,1.7,'#efd7a958')
   for(let i=0;i<30;i++)fill(269+rand()*55,174+91*rand(),rand()*35,1+rand()*2,'#f6a767bc')
   shape([215,193,260,193,253,199,220,199],ink)
   shape([217,189,239,148,239,189],'#ffe6ad')
   shape([242,158,255,189,242,189],amber)
   line([239,193,239,142],ink)
   for(let j=0;j<36;j++){
     const x=j%2?rand()*121:390+rand()*122,y=212+rand()*51,h=42+rand()*107
     for(let a=0;a<5;a++)shape([x-8-a*3,y-h+a*21+32,x,y-h+a*21,x+8+a*3,y-h+a*21+32],ink)
   }
   for(let i=0;i<5;i++){
     const x=178+i*17,y=58+Math.sin(i*3.4)*10
     line([x-7,y,x,y+4,x+7,y],ink)
   }
 })
 tile('boat',1536,256,256,256,paper,()=>{
   for(let y=119;y<247;y+=8){
     const points=[]
     for(let x=15;x<244;x+=6)points.push(x,y+9*Math.sin(x*.06)+rand()*7)
     line(points,'#1767a464',4)
   }
   dot(202,43,18,'#e49c39')
   for(let i=0;i<11;i++){
     const x=Math.sin(i*.57),y=Math.cos(i*.57)
     line([202+x*24,43+y*24,202+x*36,43+y*36],'#eca933',5)
   }
   line([18,48,52,44,78,53,95,43],'#587c8d86',9)
   shape([33,137,215,132,181,167,61,167],scarlet)
   shape([61,136,68,105,173,100,196,135],'#c89e46')
   for(let i=0;i<4;i++)dot(79+27*i,121,8,blue)
   for(let i=0;i<3;i++){
     const x=98+20*i,y=85+(i%2)*10
     dot(x,y-9,6,ink);line([x,y,x,y+14],ink,4)
     line([x-9,y-5,x,y+6,x+8,y-6],ink,3)
   }
   title('SAVE ME A SEAT!',127,211,26,ink,225,'italic bold')
   tape(31,19,-.37);tape(225,235,-.39)
 })
 tile('produce',1792,256,256,256,'#1f3330',()=>{
   g.lineWidth=2;g.strokeStyle='#a5a885';g.strokeRect(9,9,238,238)
   title('LOCAL HARVEST',128,47,27,paper,215)
   for(let i=0;i<3;i++){
     const x=70+i*56,y=i%2?121:109
     const c=i%2?amber:'#d95637'
     dot(x-10,y,29,c);dot(x+11,y,29,c)
     dot(x-18,y-9,7,'#ffefb774')
     line([x,y-19,x-4,y-51],'#9d8160',7)
     shape([x,y-39,x+16,y-53,x+31,y-52,x+24,y-42], '#9cb44d')
   }
   title('APPLES',128,196,38,paper,196)
   title('SOLD OUT',128,230,25,'#ffc152',208,'italic bold')
 })
 // Locker vents, paper labels and the inside of a broken chiller replace
 // hundreds of tiny mechanical faces. All panels stay with the prop.
 for(let n=0;n<3;n++)tile('locker'+n,1024+n*128,512,128,256,n===2?'#182127':'#84908a',()=>{
   if(n<2){
     const side=g.createLinearGradient(1,0,126,0)
     side.addColorStop(0,'#fffce05e');side.addColorStop(.58,'#e7efe100');side.addColorStop(1,'#1016165e')
     fill(0,0,128,256,side)
     for(let i=0;i<7;i++){
       const y=i*7+17
       fill(18,y,92,4,'#c1c8b3');fill(18,y-1,92,3,'#243333')
     }
     fill(38,80,53,21,ink);fill(40,81,48,18,paper)
     title(n?'PD':'GH',64,96,17,ink,44)
     fill(14,205,100,20,n?blue:'#316f68')
     for(let i=0;i<5;i++)fill(rand()*120,230-rand()*25,1.6,rand()*35,'#57382491')
   }else{
     for(let i=0;i<5;i++){
       const y=40+i*47
       fill(0,y,128,5,'#597171')
       for(let j=0;j<4;j++)if(rand()<.52){
         const x=8+27*j
         fill(x,y-30,19,30,'#e6cf99');fill(x,y-20,19,14,i%2?scarlet:blue)
       }
     }
     shape([0,0,93,0,39,256,0,256],'#defff62e')
     fill(122,2,4,250,'#d2f2e4')
   }
 })
 tile('curtain',1408,512,128,256,'#6d9390',()=>{
   fill(0,19,128,3,paper);fill(0,23,128,3,paper)
   for(let i=0;i<16;i++)fill(i*8,0,2,256,'#d2fff02a')
   for(let i=0;i<22;i++)fill(0,i*12,128,1,'#d2fff01e')
   fill(0,230,128,10,'#34585a')
   for(let i=0;i<8;i++)dot(8+i*16,10,3,ink)
 })
 tile('pulse',1536,512,256,128,'#0a1d22',()=>{
   for(let i=0;i<18;i++)fill(i*12,0,1,128,'#4cb3a53d')
   for(let i=0;i<10;i++)fill(0,i*12,256,1,'#4cb3a53d')
   for(let j=0;j<2;j++){
     const c=j?'#99d3fa':'#7aff8a',points=[]
     for(let x=7;x<184;x++){
       const t=x%52
       const y=j?81+Math.sin(x/11)*9:37-31*Math.max(0,1-Math.abs(t-7)*.43)+12*Math.max(0,1-Math.abs(t-11)*.48)+Math.sin(x/4)*4
       points.push(x,y)
     }
     line(points,c,3);title(j?'97':'64',216,j?94:46,30,c,56)
   }
   title('OBSERVATION     02',112,118,14,paper,186)
 })
 tile('radio',1536,640,256,128,'#14272e',()=>{
   title('NO SIGNAL',129,51,36,amber,230)
   for(let i=0;i<32;i++)fill(14+i*7.3,65,4,i%4?8:16,'#79d4c6')
   title('COAST    /    CH 08',128,110,21,'#a4eee7',225)
 })
 tile('till',1792,512,256,128,'#10223a',()=>{
   title('FAIRWAY',128,34,25,paper)
   fill(12,46,232,42,scarlet)
   title('CLOSED',128,79,35,paper)
   title('TERMINAL    02',128,113,15,'#7beace')
 })
 tile('band',1792,640,256,128,'#dea02a',()=>{
   for(let k=-2;k<7;k++)shape([k*58,0,k*58+29,0,k*58-36,128,k*58-65,128],ink)
 })
 const foods=['OATS','LEMON','RICE','TEA','BEANS','MILK']
 for(let i=0;i<6;i++)tile('food'+i,1024+i*128,768,128,128,[scarlet,'#eca332','#ba753a','#386548',blue,'#81acb0'][i],()=>{
   fill(0,8,128,4,paper);fill(0,115,128,3,paper)
   dot(64,40,20,amber);shape([10,61,40,33,56,48,79,29,117,62],paper)
   shape([9,62,40,45,64,56,79,42,118,62],ink)
   title(foods[i],64,94,28,'#fff4d4',107)
   title('VALLEY   CO.',64,111,10,paper,101)
 })
 tile('plaid',1792,768,256,128,'#954128',()=>{
   for(let i=0;i<4;i++){
     fill(i*64+11,0,25,128,'#12272caa');fill(i*64+4,0,3,128,paper)
     fill(0,i*40+13,256,19,'#17202abf');fill(0,i*40+9,256,3,paper)
   }
   for(let i=0;i<115;i++)fill(i*2.33,0,1,128,'#ebd3b93e')
 })
 tile('sheet',1024,896,128,128,paper,()=>{
   fill(7,13,111,15,blue)
   for(let i=0;i<10;i++)fill(11,36+i*8,62+rand()*42,2,ink)
   g.translate(75,90);g.rotate(-.32)
   g.strokeStyle=scarlet;g.lineWidth=3;g.strokeRect(-44,-15,88,30)
   title('LATE',0,9,24,scarlet,74)
 })
 tile('calendar',1152,896,128,128,'#e6dfbd',()=>{
   fill(0,0,128,32,scarlet);title('OCTOBER',64,26,20,paper,116)
   for(let i=0;i<31;i++){
     const x=16+16*(i%7),y=49+16*Math.floor(i/7)
     title(i+1,x,y,10,ink)
     if(i<18)line([x-6,y+1,x+7,y-11],scarlet,3)
   }
   g.beginPath();g.ellipse(80,76,10,10,0,0,2*Math.PI);g.lineWidth=3;g.strokeStyle=scarlet;g.stroke()
 })
 tile('keys',1280,896,128,128,'#292e2b',()=>{
   for(let i=0;i<11;i++)for(let j=0;j<5;j++)fill(6+i*10.8,9+j*21,9,18,'#a6a296')
   fill(29,98,67,18,paper)
 })
 tile('person',1408,896,128,128,paper,()=>{
   fill(10,10,108,92,'#566869')
   dot(57,40,22,'#201e1d');dot(62,46,18,'#ce9d6f')
   shape([41,41,58,20,79,30,86,41,68,34],'#261e20')
   shape([19,102,32,76,61,64,96,76,110,102],scarlet)
   dot(57,44,2,ink);dot(69,44,2,ink);line([59,55,63,57,68,54],ink)
   title('SUMMER CAMP',64,119,10,ink,99)
 })
 tile('evac',1536,896,256,128,'#e8b94f',()=>{
   title('EVACUATE',128,65,45,ink,226)
   title('LAST  BUS   /   19 OCT',128,104,20,ink,230)
 })
 tile('paint',1792,896,256,128,'#ffffff',()=>{
   fill(0,0,8,128,'#38130d26');fill(248,0,8,128,'#31100929')
   fill(0,0,256,8,'#ffffee50');fill(0,122,256,6,'#140d1030')
   for(let k=0;k<200;k++)fill(rand()*256,rand()*125,rand()*13,1.1,'#35251315')
 })
 return art
}

// Work in the local, centred 1024² floor tile. No transparent decal passes.
export function finishFloor(f,id){
 let r=2719+id*17
 const rand=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296)
 const rect=(x,y,w,h,c)=>{f.fillStyle=c;f.fillRect(x,y,w,h)}
 f.save()
 const corners=f.createRadialGradient(0,40,226,0,40,638)
 corners.addColorStop(0,'#150e0900');corners.addColorStop(1,'#150e0990')
 rect(-512,-512,1024,1024,corners)
 const dim='#20191241'
 if(id===2){
   // Small diamonds woven into each of the two rugs.
   for(const x of [-308,308]){
     for(let i=0;i<9;i++)for(const y of [160,266]){
       f.save();f.translate(x-88+i*22,y);f.rotate(Math.PI/4)
       rect(-5,-5,10,10,'#d5b98199');rect(-3,-3,6,6,'#332a27');f.restore()
     }
     for(let i=0;i<60;i++)for(const side of [-1,1])rect(x+120*side,137+i*2.5,side*(8+rand()*9),1,'#e7bc94a3')
   }
 }else{
   // Colour-coded wayfinding chevrons along the intake / checkout aisle.
   const paint=['#88ead4b0','#f4b844bf','','#f0bd6ba8'][id]
   for(const s of [-1,1]){
     for(const y of [-234,340])for(let j=0;j<3;j++){
       f.save();f.translate(s*46,y+22*j)
       f.beginPath()
       for(const [a,b] of [[-16,10],[0,0],[16,10],[16,17],[0,7],[-16,17]])f.lineTo(a,b)
       f.fillStyle=paint;f.fill();f.restore()
     }
     if(id===0){
       // Gurney wheels leave twin, curving tracks around the partition.
       for(let i=0;i<2;i++){
         f.beginPath();f.moveTo(s*(49-3*i),512)
         f.bezierCurveTo(s*(42-3*i),-10,s*(48-4*i),-100,s*(368-6*i),-121+s*44)
         f.strokeStyle=dim;f.lineWidth=2;f.stroke()
       }
     }
   }
   for(const s of [-1,1]){
     f.save();f.translate(s*(id===3?258:285),id===3?411:365)
     f.setLineDash([13,7]);f.lineWidth=4;f.strokeStyle=paint
     f.strokeRect(-105,-18,210,36)
     f.fillStyle=paint;f.textAlign='center';f.font='bold 21px sans-serif'
     f.fillText(['KEEP CLEAR','WAIT HERE','','QUEUE'][id],0,8,182);f.restore()
   }
 }
 // Muddy prints lead from the doorway to a different alcove in each room.
 for(let j=0;j<26;j++){
   const turn=[-.95,.84,-.86,.7][id],dx=turn*Math.max(0,j-8)
   const mirrored=j%2?1:-1
   f.save()
   f.translate(13+dx*19+mirrored*8,485-j*27+Math.abs(dx)*10)
   f.rotate(Math.atan(turn*Math.min(1,j*.1))+mirrored*.095)
   f.globalAlpha=.38+rand()*.62
   for(const y of [-7,-5,-3,-1,1,5,7])rect(-3,y,7,1.5,'#2b241cb0')
   for(let i=0;i<8;i++)rect(rand()*18-9,rand()*19-9,1+rand()*3,1+rand()*2,dim)
   f.restore()
 }
 for(let j=0;j<280;j++){
   const x=(rand()-.5)*1024,y=(rand()-.5)*1024
   rect(x,y,rand()*32,1.5,j%3?dim:'#f9f0d532')
 }
 f.restore()
}
