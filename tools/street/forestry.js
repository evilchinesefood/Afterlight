import {studio} from './art.js'
import {forestryTiles as tiles} from '../../src/forestry.js'
const {sin,cos,PI}=Math
const tau=2*PI,cream='#ffefbd',green='#153d36',coal='#212323'
const width=192
export function draw(){
 const {g,finish,rand:rnd,wear}=studio({width:8*width,height:8*width},9041)
 function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function ring(c,x,y,r,outline=0){
  g.beginPath();g.arc(x,y,r,0,tau)
  if(outline){g.strokeStyle=c;g.lineWidth=outline;g.stroke()}
  else{g.fillStyle=c;g.fill()}
 }
 function line(c,w,...p){
  g.beginPath();g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function label(s,x,y,size,c,max=254){
  g.fillStyle=c;g.textAlign='center';g.textBaseline='middle'
  g.font='900 '+size+'px sans-serif';g.fillText(s,x,y,max)
 }
 function grad(a,b,...colors){
  const r=g.createLinearGradient(0,a,0,b)
  colors.forEach((c,i)=>r.addColorStop(i/(colors.length-1),c))
  return r
 }
 function tile(name,bg,draw){
  const [id,w=1,h=1]=tiles[name]
  g.save()
  g.translate(id%8*width,(id>>3)*width)
  g.scale(w*width/256,h*width/256)
  g.beginPath();g.rect(0,0,256,256);g.clip()
  if(bg)rect(bg,0,0,256,256)
  draw?.()
  g.restore()
 }
 // Localised flakes of failed paint. Dust accumulates below the chip.
 function rust(count,size=1){
  for(let i=0;i<count;i++){
   const x=rnd()*256,y=i%3?256-220*rnd()**5:rnd()*256
   const s=(1+3.4*rnd()**2)*size
   if(i%5===0)rect('#702a0d44',x,y,s*.87,s*(1+rnd()*10))
   for(let j=0;j<5;j++){
    const u=x+rnd()*s*2,v=y+rnd()*s
    rect('#ffd98689',u,v+.69,s*.8,s*.9)
    rect(j%2?'#833817bb':'#322112bb',u,v,s*.84,s*.83)
   }
   if(i%10===0)line('#54221194',.53,x,y,x+8,y-2,x+21,y-2.8)
  }
 }
 function seal(){
  ring(green,128,128,120)
  ring(cream,128,128,110,4)
  ring(cream,128,128,101,1.5)
  for(const [x,d] of [[128,0],[88,23],[168,23]]){
   for(let y=0;y<=2;y++){
    const h=74+y*22+d,w=19+5*y-d*.21
    g.fillStyle=x===128?'#fab631':cream;g.beginPath()
    g.moveTo(x,h);g.lineTo(x-w,h+43-d*.5);g.lineTo(x+w,h+43-d*.5);g.fill()
   }
   rect(cream,x-3,154,6,10)
  }
  label('GREYHAVEN',128,60,21,cream,128)
  label('D I S T.   7',128,187,19,cream)
 }
 function enamel(){
  rect(grad(0,256,'#ffe289','#eb981e','#de7e0e','#f6981a','#9a4a19'),0,0,256,256)
  for(let j=0;j<90;j++)rect('#562d0916',rnd()*256,180*rnd(),.47+rnd()**3*2,100*rnd())
  for(let i=0;i<29;i++){
   const x=rnd()*256,y=140+rnd()*120
   for(let j=0;j<6;j++)rect('#51251028',x+rnd()*7,y+rnd()*25,rnd()*2,rnd()*67)
  }
 }
 for(const key of ['door','bed','fender']){
  tile(key,null,()=>{
   enamel()
   rect('#e9d49b',0,34,256,58);rect(green,0,37,256,52)
   rect(green,0,96,256,3);rect('#702c101a',0,100,256,4)
   rect('#f9c35f',0,105,256,1.2)
   if(key==='door'){
    label('F O R E S T R Y',128,65,32,cream,144)
    g.save();g.translate(97,101);g.scale(.24,.434);seal();g.restore()
    rect('#1b181343',7,215,242,3);rect('#ffe9b955',7,218,242,2)
   }
   if(key==='bed'){
    label('GREYHAVEN',128,65,32,cream,172)
    rect('#622e1066',0,14,256,10)
    rect('#ffde7650',0,26,256,1.5)
   }
   if(key==='fender')label('0 2 5',128,65,39,cream,68)
   wear(256,256,.29,1.75)
   for(let i=0;i<80;i++){
    const x=rnd()*256,y=256-rnd()**3*119,r=(.06+rnd()**4*2.3)
    for(let j=0;j<8;j++)ring(j%3?'#69422c65':'#bf976664',x+rnd()*r*4,y+rnd()*r*3,r*(.25+rnd()))
   }
   rust(111,.81)
  })
 }
 tile('hood',null,()=>{
  rect(grad(0,256,'#a95713','#f9b435','#eca027','#eda134','#c5791d'),0,0,256,256)
  for(const x of [36,212]){
   rect('#73371058',x,0,6,256);rect('#ffdf8da1',x+6,0,1,256)
  }
  for(let j=0;j<32;j++)rect('#81360929',rnd()*256,0,.4+rnd()*1.1,rnd()*200)
  wear(256,256,.42,.87)
  rust(122,.56)
 })
 tile('gate',null,()=>{
  enamel()
  rect('#b76419',16,81,224,92);rect('#ffdb71',16,172,224,3)
  rect(green,17,84,222,86)
  for(const y of [88,164])rect(cream,17,y,220,2)
  label('F O R E S T R Y',129,132,50,'#09201c',198)
  label('F O R E S T R Y',128,129,50,cream,198)
  label('025',214,195,20,green,25)
  wear(256,256,.44,1.24)
  rust(134,.74)
 })
 tile('grille','#181b1b',()=>{
  for(let y=7;y<256;y+=14){
   rect('#07090b',0,y,256,8)
   rect('#484a48',0,y-2,256,3);rect('#8b8775',0,y-2,256,1.1)
   for(let x=8;x<256;x+=4)rect('#313133',x,y,1,7)
  }
  for(let x=18;x<256;x+=31)rect('#343537',x,0,2,256)
 })
 tile('plate','#dad2b9',()=>{
  rect('#15352e',5,6,246,244);rect('#ddd9be',8,13,240,230)
  rect('#67a08e',12,19,232,53)
  label('GREYHAVEN',128,48,38,'#17362f',105)
  label('R X   025',129,143,120,'#ab9e82',209)
  label('R X   025',128,139,120,'#142b34',209)
  label('OFFICIAL     •     PUBLIC',128,216,20,green,151)
  for(const x of [23,233])for(const y of [41,215])ring('#3d3938',x,y,6)
  rust(29,.57)
 })
 tile('wheel','#302f2f',()=>{
  for(const [r,c] of [[125,'#17191a'],[120,'#373534'],[116,'#363a35'],[111,'#222527'],[91,'#312f2f'],[85,'#15191a'],[78,'#c7bfa5'],[76,'#f3e3be'],[72,'#706d58'],[65,'#34322b'],[60,'#9c9482'],[55,'#d1c49b'],[37,'#ede2c5'],[34,'#7a6b53'],[32,'#bab090'],[22,'#393b37']])ring(c,128,128,r)
  for(let i=0;i<108;i++){
   g.save();g.translate(128,128);g.rotate(i*tau/108)
   rect('#0b0f1199',-1,-127,2,14)
   if(i%9===0){
    ring('#6b5a45',0,-50,8);ring('#15171a',0,-49,7)
    ring('#1e2426',0,-27.5,5.5);ring('#6c7170',0,-27,3.7);ring('#c0b194',0,-26,2)
   }
   g.restore()
  }
  for(let i=0;i<2;i++){
   const s=i?'WILDLAND   A/T':'8   PLY   •   TRAIL'
   for(let j=0;j<s.length;j++){
    g.save();g.translate(128,128);g.rotate(PI*i+(j-s.length*.5)*.123)
    label(s[j],0,-101,13,'#a99873')
    g.restore()
   }
  }
 })
 tile('tread','#33302e',()=>{
  for(let j=0;j<5;j++){
   const y=j*51
   rect('#171819',0,y,256,8)
   for(let i=0;i<6;i++){
    const x=-48+(j%2?18:0)+i*55
    line('#13171a',10,x,y+6,x+15,y+23,x-4,y+53)
    line('#605b51',3,x+7,y+11,x+22,y+23,x+5,y+50)
    line('#191819',3,x+21,y+9,x+33,y+21,x+23,y+39)
   }
  }
 })
 for(const [name,colors] of [
  ['lens',['#8a836d','#e5e2cd','#97937d','#fff0cc','#c0a570']],
  ['amber',['#995829','#ffc84b','#e96213','#8e280b']],
  ['red',['#69211d','#fc5150','#af1013','#64161b']]
 ]){
  tile(name,null,()=>{
   rect(grad(0,256,...colors),0,0,256,256)
   for(let i=0;i<=256;i+=11){
    rect('#1516194f',i,0,2.6,256)
    rect('#ffffb57e',i+3,0,2.5,256)
    rect('#fff8d17f',0,i,256,2)
   }
   for(let i=0;i<3;i++)ring('#fff2af7f',128,132,34+i*18,5)
   rect('#fff4cd7f',11,16,231,8)
  })
 }
 tile('glass',null,()=>{
  rect(grad(0,256,'#4f696e77','#44687e27','#1d232007','#1c2f3912','#75675378'),0,0,256,256)
  for(const edge of [0,256])for(let i=0;i<300;i++){
    const x=edge+(edge?-1:1)*rnd()**3*24
    rect('#dab97033',x,rnd()*256,.2+1.7*rnd(),rnd()*5)
  }
  for(let i=0;i<76;i++){
    const x=rnd()*256
    rect('#f3f2df24',x,0,.2+.52*rnd(),7+50*rnd()**3)
    rect('#60381844',x,256-21*rnd(),rnd()*3,21*rnd())
  }
  for(let i=0;i<8;i++){
    const start=i*tau/8,dist=14+24*rnd()
    let x=29,y=44
    for(let j=0;j<6;j++){
      let a=x+cos(start+rnd()-.5)*dist/6,b=y+sin(start+rnd()-.5)*dist/4
      line('#faf0d6ae',.48,x,y,a,b);x=a;y=b
    }
  }
  ring('#e6e1c8b2',29,44,2.7)
  ring('#cccdc3a4',29,44,8,.59)
 })
 tile('gauge','#151919',()=>{
  for(const [x,r] of [[128,106],[49,65],[207,65]]){
   g.save();g.translate(x,128);g.scale(1/3,1)
   ring('#060b0c',0,0,r*1.12);ring('#bfb392',0,0,r*1.023);ring('#1c2526',0,0,r)
   ring('#081012',0,0,r*.9)
   const main=x===128
   for(let i=0;i<=40;i++){
    g.save();g.rotate(-2.3+i*.115)
    rect(i>33?'#f05413':cream,-1.7,-r*.923,3.4,i%5?7:14)
    if(main&&i%5===0){g.translate(0,-r*.653);g.rotate(2.3-i*.115);label(String(i*2),0,0,16,cream)}
    g.restore()
   }
   if(main){
    label('km/h',0,-23,14,cream)
    rect('#000',-33,22,66,17)
    label('082416',0,31,14,'#ffb457')
   }else{
    label(x<128?'VOLTS':'FUEL',0,21,13,cream)
    line('#fc8538',4,0,0,x<128?23:-30,-34)
    ring('#e7ddd0',0,0,5)
   }
   g.restore()
  }
  for(let i=0;i<6;i++)rect(i===2?'#ff8734':'#596253',32+i*6,211,4,6)
 })
 tile('radio','#141717',()=>{
  rect('#37433e',15,24,225,164)
  rect('#101512',16,35,223,155)
  label('CH 07    91.3',127,98,83,'#ffad4f',190)
  label('F O R E S T   /   D I S P A T C H',128,155,21,'#bb9a65',169)
  for(let i=0;i<10;i++)rect('#928474',22+i*22,208,16,7)
 })
 tile('mirror',null,()=>{
  rect(grad(0,256,'#627783','#adbdc8','#bbc3b7','#65717a','#2a3336','#282a29'),0,0,256,256)
  for(let i=0;i<30;i++)rect('#212e34a4',rnd()*256,93+rnd()*37,rnd()*50,86*rnd())
 })
 tile('console','#33312e',()=>{
   for(let j=0;j<3;j++){
    rect('#0e1113',16,23+j*82,224,55)
    for(let i=0;i<8;i++)rect('#665d51',32+24*i,34+j*82,8,32)
   }
 })
 tile('vent','#252626',()=>{
  for(let y=0;y<255;y+=28){
   rect('#101314',0,y,256,23);rect('#7a7462',0,y,256,4)
   rect('#352c26',0,y+6,256,6)
  }
 })
 for(const [name,bg] of Object.entries({ivory:'#f9e4b5',trim:'#383533',black:'#212220',
  enamel:'#dda13d',steel:'#60655e',leather:'#59473a',rust:'#793b20',chrome:'#babdba',
  strap:'#4c4941',white:'#ffffff',case:'#4d594d',canvas:'#666345',seat:'#6b5845',
  oak:'#b17232',bumper:'#5a6061',crate:'#7f4e25'})){
  tile(name,bg,()=>{
   if(name==='canvas'||name==='seat'||name==='strap'){
    for(let y=0;y<256;y+=5){
     rect('#fff6cd22',0,y,256,2);rect('#1c271a44',y,0,2,256)
    }
    for(let j=0;j<10;j++){
     const x=rnd()*256,y=rnd()*256
     line('#1a1b1d40',1+2*rnd(),x,y,x+22,y+43,x+56,y+61)
    }
   }
   if(name==='ivory'||name==='enamel'||name==='steel'||name==='case'||name==='rust'||name==='bumper')rust(95)
   if(name==='chrome')rect(grad(0,256,'#5a6066','#d2d9da','#b6bebc','#afa289','#676357','#dbd0ad'),0,0,256,256)
   if(name==='crate'||name==='oak'){
    for(let i=0;i<105;i++)rect(i%2?'#29191642':'#e7bd8544',-90+rnd()*290,rnd()*256,40+rnd()*163,rnd()*4)
    for(let i=0;i<3;i++)rect('#27190998',0,i*84,256,5)
    for(const x of [12,244])for(let y=16;y<256;y+=38)ring('#524d46',x,y,4)
    if(name==='crate')label('G H   /   07',128,130,40,'#30231cc2')
   }
  })
 }
 tile('badge',green,seal)
 tile('warning','#ffbc3c',()=>{
  label('CAUTION',128,64,48,coal,204)
  rect(coal,16,95,224,118)
  label('KEEP',128,131,42,cream)
  label('BACK',128,180,42,cream)
 })
 tile('hazard','#e2c99e',()=>{
  for(let x=-256;x<384;x+=80)line('#b0311c',31,x,0,x+179,256)
  rust(102)
 })
 tile('chart','#dcc690',()=>{
  rect('#8d3021',12,13,232,37);label('GREYHAVEN',128,32,24,cream)
  rect('#b0af6e',14,64,227,164)
  for(let i=0;i<5;i++)for(let j=0;j<7;j++)rect(i*j%6?'#d9cda2':'#babe85',17+45*i,66+23*j,42,19)
  line('#69978d',10,0,240,41,183,128,175,151,91,201,76,256,53)
  line('#a82515',5,23,231,113,150,108,87,171,79,231,65)
  for(const [x,y] of [[23,231],[108,87],[231,65]])ring('#321713',x,y,9,4)
  for(let i=0;i<3;i++)rect('#55482945',i*85,0,3,256)
 })
 return finish(.24)
}
