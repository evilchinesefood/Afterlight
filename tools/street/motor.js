import {studio} from './art.js'
import {motor} from '../../src/street-tiles.js'

export function draw(){
 const {g,rand,pick,lerp,path,type,rotate,circle,ellipse,tile,rect,line,fade,bloom,pi,wear,finish}=studio(motor,348083)
 const navy='#112638',gold='#e6b957',chalk='#ede7cf',ink='#101314'
 const tau=pi*2
 function bolt(x,y,r){
   circle(x,y+2,r*1.21,'#120f0caa');circle(x,y,r,fade(x,y-r,x,y+r,'#ece7d7','#474746','#adb0a5'))
   line(x-r*.66,y+r*.19,x+r*.66,y-r*.22,'#322d2b',r*.3)
 }
 function star(x,y,r,n,c){
   const p=[]
   for(let i=0;i<2*n;i++){
     const a=i*pi/n,l=i%2?r*.47:r
     p.push(x+l*Math.sin(a),y-l*Math.cos(a))
   }
   path(p,c)
 }
 function shield(x,y,r){
   g.save();g.translate(x,y);g.scale(r/100,r/100)
   const outline=[0,-98,35,-83,77,-74,71,28,55,62,0,103,-56,62,-73,28,-77,-74,-35,-83]
   path(outline,navy)
   g.scale(.94,.94);path(outline,gold);g.scale(.91,.91);path(outline,navy)
   type('G H P D',0,-55,24,chalk,128)
   star(0,2,52,7,gold)
   circle(0,2,23,navy);circle(0,2,19,chalk)
   path([-17,8,-6,-6,-1,0,6,-11,16,8],'#236e6b')
   type('1913',0,63,14,chalk,90)
   g.restore()
 }
 function patina(w,h,amount=1){
   // Grime accumulates by the rocker panels and under window seals.
   rect(0,0,w,h,fade(0,0,0,h,[0,'#23222876'],[.06,'#401e0c09'],[.42,'#2a181200'],[.79,'#43291326'],[1,'#201714d1']))
   for(let i=0;i<w*.12*amount;i++){
     const x=w*rand(),l=rand()**2*h*.41
     rect(x,0,rand()*2+1,l,fade(0,0,0,l,'#39231948','#50342700'))
   }
   for(let i=0;i<w*1.08*amount;i++){
     const x=w*rand(),y=h*(1-rand()**3*.35),r=rand()**3*9+1
     ellipse(x,y,r,r*rand()+.4,pick(['#61371d66','#38251b61','#d4b38650','#261e1988']),0,lerp(-.37,.37))
   }
   for(let i=0;i<w*.064*amount;i++){
     const x=w*rand(),y=rand()*h,r=rand()*8
     for(let j=0;j<36;j++){
       const xx=x+lerp(-r,r)*(1+rand()*1.4),yy=y+lerp(-r,r)*.55
       rect(xx,yy,rand()*4,rand()*3,pick(['#1a1512aa','#ab612ca5','#7d331397','#ddd8c4aa']))
     }
   }
   wear(w,h,amount,amount)
 }
 function face(name){
   tile(name,'#ccc',(w,h)=>{
     const fleet=name==='police',cab=name==='taxi',wood=name==='wood'
     const top=fleet?'#dfe5e1':cab?'#f3ae23':wood?'#f2cd8b':'#f8f8f5'
     const bottom=fleet?'#9c9f98':cab?'#d87c0f':wood?'#764327':'#b0ada7'
     rect(0,0,w,h,fade(0,0,0,h,top,bottom))
     if(fleet){
       rect(0,0,w,32,navy);rect(0,15,w,8,gold)
       rect(0,231,w,23,navy);rect(0,236,w,6,gold);rect(0,254,w,56,navy)
       shield(140,130,96)
       g.save();g.transform(1,0,-.205,1,44,0)
       type('POLICE',593,122,180,navy,724,'DejaVu Sans','bold')
       g.restore()
       type('C I T Y    O F    G R E Y H A V E N',556,209,24,navy,688)
     }
     if(cab){
       for(let j=0;j<2;j++)for(let i=0;i<42;i++)if((i+j)%2)rect(i*25,18+j*25,25.5,25.5,ink)
       for(const y of [10,72,236])rect(0,y,w,5,ink)
       ellipse(278,152,168,65,'#272324')
       ellipse(278,152,156,55,'#efbc54',4)
       type('M E T E R',278,126,25,'#fbd77a',272,'serif')
       type('CAB CO.',278,168,61,'#ffdb82',266)
       type('555-0146',748,141,75,ink,415)
       type('GREYHAVEN    •    24 HOURS',748,198,21,ink,381)
       rect(0,250,w,62,'#242427')
     }
     if(wood){
       for(let i=0;i<h;i++){
         const y=rand()*h
         path([0,y,w*.3,y+lerp(-5,5),w*.5,y+lerp(4,8),w,y],'#411c094d',lerp(.2,2.2))
       }
       for(const y of [10,h-26])rect(0,y,w,16,fade(0,y,0,y+16,'#eee5b3','#674432','#2d1e17'))
     }
     if(name==='doors'){
       for(const y of [20,26])rect(0,y,w,2,'#77746888')
       rect(0,205,w,16,fade(0,205,0,221,'#ffffff','#a6a39a','#746c60'))
     }
     patina(w,h)
   })
 }
 for(const key of ['doors','police','taxi','wood'])face(key)
 function fracture(x,y,size){
   for(let i=0;i<26;i++){
     const a=i*.24166+rand()*.083,n=lerp(.4,1.2)*size,steps=15
     let X=x,Y=y
     for(let j=0;j<steps;j++){
       const angle=a+lerp(-.115,.115),r=n*(j+1)/steps
       const u=x+Math.cos(angle)*r,v=y+Math.sin(angle)*r*.72
       const c=j<6?'#cdd8d19e':'#bfced160'
       line(X,Y,u,v,c,lerp(.51,j<3?2:1.16))
       if(rand()<.34&&j<10)line(u,v,x+Math.cos(a+.25)*r,y+Math.sin(a+.25)*r*.72,c,.8)
       X=u;Y=v
     }
   }
   for(let i=0;i<250;i++){
     const r=rand()**3*size*.47,a=rand()*tau
     ellipse(x+Math.sin(a)*r,y+Math.cos(a)*r*.76,rand()*2+.24,rand()*1.6,'#e2efe2bd',0,a)
   }
   ellipse(x,y,6.4,4,'#131d20')
 }
 for(const key of ['wind','side','cracked']){
   tile(key,'#23323a',(w,h)=>{
     rect(0,0,w,h,fade(0,0,0,h,'#0c1d24','#355367','#17232a','#27312e'))
     for(const x of [95,344]){
       rect(x,127,81,77,'#111719')
       g.beginPath();g.roundRect(x-8,65,98,63,21);g.fillStyle='#111719';g.fill()
       g.beginPath();g.roundRect(x-6,66,94,60,20);g.strokeStyle='#57738644';g.lineWidth=3;g.stroke()
     }
     path([0,146,97,165,321,158,503,139,503,270,0,278],'#192124')
     for(let i=0;i<22;i++){
       const x=rand()*w,r=rand()**3*w*.16
       path([x,0,x+r,0,x+r-114,h,x-114,h],'#88b9c216')
     }
     if(key!=='side'){
       rect(249,0,6,34,ink);rect(210,29,83,21,ink)
       for(let i=0;i<70;i++){
         g.beginPath();g.arc(i%2?190:396,257,193-rand()*91,-pi+.11,-.88)
         g.strokeStyle=i%3?'#93a9a728':'#121c192b';g.lineWidth=.55;g.stroke()
       }
     }
     for(let i=0;i<1200;i++)rect(w*rand(),i%2?h*rand()**3:h*(1-rand()**5),rand()*2,rand()*2,'#c3ba9166')
     if(key==='cracked'){fracture(142,113,158);fracture(389,68,59)}
     wear(w,h,.26,.6)
   })
 }
 tile('hood','#193048',(w,h)=>{
   g.save();g.transform(1,0,-.115,1,31,0)
   type('27',w/2,h*.54,257,'#dddcd2',390,'DejaVu Sans','bold');g.restore()
   patina(w,h,.47)
 })
 for(const key of ['alloy','paint','white','chrome','char','rust','trim','seat','tread']){
   tile(key,'#eee',(w,h)=>{
     if(key==='paint'){
       rect(0,0,w,h,fade(0,0,0,h,'#d4d2ca','#f4f0e9','#edede8','#d9d7d3'))
       patina(w,h,.54)
     }else if(key==='chrome'||key==='alloy'||key==='trim'){
       const colors=key==='chrome'?['#687484','#c1d7de','#fff7f1','#575f65','#3c3931','#e1c7a9','#82827e']:['#bebfb7','#fefefc','#adada6']
       rect(0,0,w,h,fade(0,0,0,h,...colors))
       for(let i=0;i<430;i++)rect(rand()*w,rand()*h,rand()*w*.6,rand(),i%2?'#ffffff36':'#190f062d')
       wear(w,h,.63,.65)
     }else if(key==='seat'){
       rect(0,0,w,h,'#9d9b8f')
       for(let y=1;y<h;y+=5)for(let x=0;x<w;x+=7){
         rect(x+y%3,y,4,2,'#c4c5b9');rect(x+y%3+1,y+2,4,2,'#413f38')
       }
       for(const x of [12,w-12])for(let y=0;y<h;y+=6)rect(x,y,2,4,chalk)
     }else if(key==='tread'){
       rect(0,0,w,h,'#424540')
       for(let z=0;z<6;z++)for(let y=-12;y<h;y+=28){
         const x=z*41,d=z<3?1:-1
         path([x,y,x+37,y+d*6,x+37,y+23+d*6,x,y+23],fade(x,y,x+3,y+23,'#ddd9cc','#afafa5','#9c9d95'))
         line(x+4,y+10,x+34,y+10+d*6,'#6b6962',3)
       }
       wear(w,h,1.3,0)
     }else if(key==='char'||key==='rust'){
       const burned=key==='char'
       rect(0,0,w,h,burned?'#433936':'#924722')
       for(let i=0;i<320;i++){
         const x=w*rand(),y=h*rand(),r=lerp(5,53)
         const c=pick(['#d09a5e','#170f09','#685244','#59301b','#d4b78e','#34302a'])
         ellipse(x,y,r,r,bloom(x,y,r,c+(burned?'55':'8a'),c+'00'))
       }
       wear(w,h,3,2)
       rect(0,0,w,h,fade(0,0,0,h,'#191514ae','#0a0a090a','#1415128a'))
     }
   })
 }
 for(const key of ['tire','spoke','hub','rotor']){
   tile(key,'#272a2a',(w,h)=>{
     g.save()
     g.translate(w/2,h/2);g.scale(w/500,h/500)
     circle(0,0,246,bloom(0,0,246,'#121314','#0c1113','#212426','#44423b','#201d19'))
     if(key==='tire'){
       for(let i=0;i<128;i++)rotate(0,0,i*tau/128,()=>{
         rect(-4,-247,9,17,i%3?'#1a1b19':'#1e201f')
         line(4,-246,5,-232,'#565754',2)
       })
       for(const r of [147,153,166,204,219,221,229])circle(0,0,r,'#0f1415',3)
       for(const r of [145,159,169,207,224,230])circle(0,0,r,'#66635b',1.5)
       for(const s of ['C A S C A D I A','ALL  TERRAIN   205 / 65']){
         const step=s.length>20?.073:.1
         Array.from(s).forEach((c,i)=>rotate(0,0,(i-s.length*.5)*step,()=>{
           type(c,0,-187,19,'#1b1c1b',22)
           type(c,0,-188,19,'#777166',22)
         }))
         g.rotate(pi)
       }
     }else{
       circle(0,0,242,bloom(5,-6,246,'#626766','#d9d9c7','#5c5e5c','#cbc6b7','#696860','#e0dfcf'))
       for(let i=0;i<21;i++)circle(0,0,119+i*5,lerp(0,1)<.4?'#1a141644':'#dcd9d030',1)
       if(key==='hub'){
         circle(0,0,182,'#23292a')
         for(let i=0;i<12;i++)rotate(0,0,i*tau/12,()=>{
           ellipse(0,-171,32,40,'#454a46')
           ellipse(0,-170,27,34,'#111716')
           line(-22,-182,18,-196,'#cbc4a4',3)
         })
       }else if(key==='spoke'){
         circle(0,0,201,'#35383a')
         for(let i=0;i<5;i++)rotate(0,0,i*tau/5,()=>{
           path([-42,-52,-32,-204,32,-204,42,-52],fade(-42,0,42,0,'#484a47','#dfdfd2','#858986','#f8f2de','#65635e'))
           rect(-12,-199,24,98,'#535855')
         })
       }
       for(const r of [242,227,202,85,76])circle(0,0,r,'#444743',5)
       circle(0,0,key==='hub'?116:76,bloom(-24,-41,155,'#f7f7ed','#bfc2c0','#555952','#bebdb0'))
       for(let i=0;i<6;i++)rotate(0,0,i*tau/6,()=>bolt(0,-63,10))
       circle(0,0,39,'#454844');circle(0,0,36,'#c7c6bd',3);star(0,0,32,4,'#ded8c9')
     }
     g.restore();wear(w,h,1.5,1)
   })
 }
 for(const key of ['beam','tail','spot','rack']){
   tile(key,ink,(w,h)=>{
     const clear=key==='spot'||key==='beam'
     for(let i=0;i<3;i++)rect(3+i*2,3+i*2,w-6-i*4,h-6-i*4,['#818889','#262725','#484947'][i])
     for(let i=0;i<(key==='spot'?1:2);i++){
       const x=key==='spot'?w/2:w*(i?.73:.27),r=h*.48
       circle(x,h/2,r,bloom(x,h/2,r,'#fffcf3','#d8d5c6','#756c5c','#fff6e4','#696e70','#373c40'))
       circle(x,h/2,r*.17,'#faead2')
     }
     for(let x=6;x<w-5;x+=4){
       rect(x,6,2,h-12,x%8===2?'#ffffff71':'#fff9ec37')
       rect(x+2,6,1,h-12,'#080d174c')
     }
     for(let j=12;j<h-8;j+=clear?20:6)rect(7,j,w-14,2,'#fff6d778')
     if(!clear)rect(6,6,w-12,h-12,'#f1e5d655')
     wear(w,h,.72,.57)
   })
 }
 const plates={plate:'7J   126',unit:'GH   827',cab:'2P   419',rescue:'E8   920',works:'G4   012',silver:'8X   073',fastback:'3L   254',wagon:'6F   316',wreck:'9D   462'}
 for(const [key,text] of Object.entries(plates)){
   tile(key,'#dad8c9',(TW,TH)=>{
     const w=374,h=150
     g.scale(TW/w,TH/h)
     for(let i=0;i<2;i++){
       g.strokeStyle=i?'#908877':'#323732';g.lineWidth=3;g.beginPath();g.roundRect(4+3*i,4+3*i,w-8-6*i,h-8-6*i,11);g.stroke()
     }
     path([22,99,71,60,100,79,140,48,225,102,289,67,353,115,354,122,21,122],'#83978b6b')
     for(let j=0;j<5;j++){
       const l=16+j*6,k=33+j*17
       path([w*.5-l,k+25,w*.5,k,w*.5+l,k+25],'#46745b8c')
     }
     type(key==='unit'?'PUBLIC   SERVICE':'O R E G O N',w/2,24,21,'#174031',250)
     type(text,w/2,84,85,'#192638',306,'monospace')
     for(const i of [31,w-31])bolt(i,23,7)
     rect(14,108,52,26,'#e8ad45');type('08',39,121,21,ink,45)
     wear(w,h,key==='wreck'?2.37:.87,key==='wreck'?5:.4)
   })
 }
 tile('grille','#141818',(w,h)=>{
   for(let x=0;x<w;x+=23)rect(x,0,3,h,'#434b4d')
   for(let i=0;i<10;i++){
     const y=i*15
     rect(0,y,w,10,fade(0,y,0,y+10,'#979b9a','#3c4243','#16181b'))
   }
   for(let i=0;i<200;i++)rect(w*rand(),h*rand(),rand()*8,rand()*3,'#0a0906ab')
   wear(w,h)
 })
 tile('cowl','#393731',(w,h)=>{
   for(let i=0;i<49;i++){
     const x=rand()*w,y=rand()*h
     rect(x,y,rand()*47,rand()*21,pick(['#82634b','#232826','#1a1d20','#60605b']))
   }
   for(let j=0;j<10;j++){
     rect(161,40+j*15,168,13,fade(0,36+j*15,0,55+j*15,'#46433e','#a1784d','#1b1d1b'))
     bolt(163+(j%2)*154,44+j*15,5)
   }
   for(let i=0;i<26;i++){
     const x=rand()*w,y=rand()*h
     path([x,y,x+rand()*40,y+23,x+rand()*72,y+124],i%3?'#1a1816':'#564838',6+rand()*8)
   }
   wear(w,h,1.6)
 })
 tile('dash','#282522',(w,h)=>{
   for(const x of [50,122,192]){
     circle(x,96,41,'#787976');circle(x,96,37,ink)
     for(let j=-8;j<9;j++)rotate(x,96,j*.26,()=>rect(-1,-35,2,6,chalk))
     line(x,96,x-22,83,'#f23620',3)
   }
   rect(14,151,w-28,42,'#101415');type('G H    91.3   FM',w/2,172,21,'#e9b55e',216,'monospace')
 })
 tile('taxiLight','#f7cc58',(w,h)=>{
   rect(0,7,w,6,ink);rect(0,h-13,w,6,ink)
   type('T A X I',w/2,h/2+3,112,ink,w-34)
   wear(w,h,.76,.8)
 })
 // An artist-authored panoramic strip for the moving glass and clearcoat.
 tile('skyline','#ccdce2',(w,h)=>{
   rect(0,0,w,h,fade(0,0,0,h,'#9ab9d4','#e4edf0','#fbeacc','#ba8878','#433126','#3c4241'))
   for(let i=0;i<59;i++){
     const x=rand()*w,y=rand()*100+.33*h
     ellipse(x,y,rand()*125,rand()*4,'#e6e3d34d')
   }
   for(let i=0;i<4;i++){
     let x=i*w*.25+42
     while(x<(i+1)*w*.25-70){
       const ww=lerp(45,107),y=lerp(50,128)
       rect(x,y,ww,208-y,fade(x,y,x+ww,y,pick(['#4d5662','#695747','#303b49']),'#1a2529'))
       rect(x-2,y-1,ww+4,3,'#524d49')
       if(i%2)rect(x+ww*.43,y-15,15,19,'#2a2d30')
       for(let xx=x+4;xx<x+ww-5;xx+=11)
         for(let yy=y+7;yy<165;yy+=17)
           rect(xx,yy,7,13,pick(['#c7b7a7','#a4b5bc','#15191f','#22242a','#617682']))
       if(x%3<1)rect(x,176,ww,4,pick(['#4fe3dd','#ff7754','#ffd7a9']))
       x+=ww
     }
   }
   for(let i=0;i<37;i++){
     const x=rand()*w,y=lerp(119,182)
     line(x+1,205,x,y,'#272626',3)
     for(let j=0;j<166;j++)circle(x+lerp(-17,17),y+lerp(-26,24),rand()*7,pick(['#202b22','#36402a','#51462d']))
   }
   rect(0,202,w,44,fade(0,198,0,246,'#2b302d','#575656','#201e1f'))
   for(let x=0;x<w;x+=94)rect(x,217,67,3,'#937d51')
 })
 return finish(.69)
}
