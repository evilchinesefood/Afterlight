// Motion graphics in a separate pass so changing an intertitle never
// requires recapturing the simulation. All typography is local to the game.
import {chromium} from 'playwright'
import fs from 'node:fs'
const out=process.env.TITLES||'/tmp/camp-overlay'
const preview=process.env.PREVIEW
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage'],executablePath:'/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 const fonts=['anton/anton-latin-400-normal','ibm-plex-mono/ibm-plex-mono-latin-500-normal','barlow-condensed/barlow-condensed-latin-700-normal'].map(k=>{
  let [family,name]=k.split('/')
  return fs.readFileSync('node_modules/@fontsource/'+family+'/files/'+name+'.woff2').toString('base64')
 })
 await page.evaluate(async fonts=>{
  for(const [i,f] of fonts.entries()){
    let font=new FontFace(['Anton','Plex','Barlow'][i],"url(data:font/woff2;base64,"+f+")")
    await font.load();document.fonts.add(font)
  }
  const cvs=(w=1280,h=720)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c}
  const canvas=cvs(),g=canvas.getContext('2d')
  const gold='#ffae36',ivory='#fff6e5'
  let seed=202616
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const {sin,cos,pow,max,min,floor,abs,PI}=Math
  const clamp=x=>min(1,max(0,x)),ease=x=>(x=clamp(x),x*x*(3-2*x))
  const title=cvs(1740,366),q=title.getContext('2d')
  q.fillStyle=ivory;q.font='320px Anton';q.textAlign='center';q.letterSpacing='-6px';q.fillText('AFTERLIGHT',863,318)
  q.globalCompositeOperation='destination-out'
  for(let i=0;i<33200;i++){
    const x=1740*rand(),y=350*rand(),s=.75+rand()**6*4.8
    q.globalAlpha=.12+rand()*.87
    for(let j=0;j<s*3;j++)q.fillRect(x+rand()*s*1.8,y+rand()*s*.62,rand()*s,s*.32)
  }
  for(let i=0;i<120;i++){q.globalAlpha=rand()*.56;q.fillRect(rand()*1740,rand()*330,3+rand()*80,.6+rand())}
  const dust=Array.from({length:106},()=>[rand()*1370-100,rand()*850,rand()*1.3+.37,rand()*2*PI,rand()])
  const text=(s,x,y,font,fill=ivory,align='left',spacing=0)=>{
    g.fillStyle=fill;g.font=font;g.textAlign=align;g.letterSpacing=spacing+'px'
    g.fillText(s,x,y)
  }
  function rect(x,y,w,h,fill){
    g.fillStyle=fill;g.fillRect(x,y,w,h)
  }
  function slashes(x,y,k){
    g.save();g.translate(x,y);g.transform(k,0,-k*.344,k,0,0)
    rect(0,0,6,22,gold);rect(10,0,6,22,gold)
    g.restore()
  }
  const captions=[
   [.14,3.88,'1.3    /    GREYHAVEN, OREGON','NIGHTFALL'],
   [6.01,7.99,'AFTER DARK','BARRICADE THE DOORS'],
   [8.06,9.98,'1.4    /    SURVIVAL','SCAVENGE & CRAFT'],
   [12.04,13.98,'PINE WATCH    /    SAFEHOUSE','REST UNTIL DAWN'],
   [14.02,15.98,'ENDLESS SURVIVAL','DAILY RELIEF DROPS'],
   [16.06,18.48,'1.5    /    DEAD CITY','DRIVE THE HIGHWAY'],
   [20.56,23.78,'SIREN    /    BRUTE    /    STALKER','NEW INFECTED'],
   [24.04,25.99,'1.6    /    THE LAST BROADCAST','FIND SURVIVORS'],
   [30.04,31.99,'YOUR CHOICES','THREE ENDINGS']
  ]
  function lower(t,s,e,top,bottom){
    const k=1-(1-clamp((t-s)/.43))**4,f=ease((t-s)/.14)*ease((e-t)/.135)
    g.save()
    g.globalAlpha=f
    const shade=g.createRadialGradient(105,751,18,140,738,541)
    shade.addColorStop(0,'rgba(3,6,6,.88)');shade.addColorStop(.43,'rgba(3,6,6,.64)');shade.addColorStop(1,'rgba(3,6,6,0)')
    rect(0,0,830,720,shade)
    g.translate(51,660+17*(1-k))
    g.shadowColor='#040808ef';g.shadowBlur=10;g.shadowOffsetY=2
    slashes(5,-103,.89)
    text(top,32,-86,'17px Plex',gold,'left',2.02)
    g.globalAlpha*=ease((t-s)/.19)
    text(bottom,-1,0,'66px Anton',ivory,'left',.24)
    g.restore()
  }
  function timecode(t){
    const u=t/4,minutes=floor((15.5+(2+83*(u+ease(u))*.5)/20)*60)
    const fmt=v=>String(floor(v)).padStart(2,'0')
    const value=fmt(minutes/60)+':'+fmt(minutes%60)
    g.save();g.globalAlpha=ease((t-.39)/.42)*ease((3.97-t)/.2)
    g.translate(1226,59)
    g.shadowColor='#030604';g.shadowBlur=9;g.shadowOffsetY=2
    text(value,0,8,'25px Plex',ivory,'right',.7)
    g.strokeStyle=gold;g.lineWidth=2.3
    g.translate(-101,-2)
    g.beginPath();g.arc(0,0,10,0,PI*2);g.stroke()
    g.beginPath();g.moveTo(4.3*sin(PI*minutes/360),-4.3*cos(PI*minutes/360));g.lineTo(0,0);g.lineTo(7*sin(PI*minutes/30),-7*cos(PI*minutes/30));g.stroke()
    g.restore()
  }
  function finale(t){
    const a=t-32
    const k=1+.19*(1-clamp(a/.36))**4-.0115*a
    const blackout=ease((a-2.18)/1.56)
    rect(0,0,1280,720,'rgba(4,9,11,'+(.47+.27*ease(a/2.9))+')')
    const vign=g.createRadialGradient(640,340,101,640,340,724)
    vign.addColorStop(0,'#0b111300');vign.addColorStop(1,'#040607de')
    rect(0,0,1280,720,vign)
    g.save()
    for(const [x,y,r,w,m] of dust){
     let left=x+a*(18+34*m)+11*sin(a*1.4+w),top=(y+860-a*39*r)%860-30
     g.globalAlpha=(.33+.27*sin(a*3+w))*(1-blackout)
     g.shadowBlur=8;g.shadowColor='#ff7300'
     rect(left,top,1.7*r,r,m<.8?'#ffac44':'#ffedbf')
    }
    g.restore()
    if(blackout>0)rect(0,0,1280,720,'rgba(3,5,6,'+blackout+')')
    g.save()
    g.translate(640,311);g.scale(k,k)
    g.shadowBlur=34;g.shadowColor='#000a'
    g.drawImage(title,-429,-88,858,180)
    g.restore()
    g.save()
    const f=ease((a-.11)/.37)
    g.globalAlpha=f
    const y=455+(1-f)*8
    text('THE LAST BROADCAST',644,y,'31px Barlow',gold,'center',8)
    rect(395-f*128,y-12,128*f,2,gold);rect(885,y-12,128*f,2,gold)
    g.globalAlpha=ease((a-.46)/.45)
    const y2=570
    text('STORY',420,y2,'20px Plex',ivory,'center',3)
    text('EXTRACTION',640,y2,'20px Plex',ivory,'center',3)
    text('ENDLESS',860,y2,'20px Plex',ivory,'center',3)
    for(const x of [515,765]){g.save();g.translate(x,y2-7);g.rotate(PI/4);rect(-3,-3,6,6,gold);g.restore()}
    g.restore()
    if(a<.14)rect(0,0,1280,720,'rgba(255,195,112,'+.195*(1-a/.14)**2+')')
  }
  window.layer=i=>{
   const t=i/30
   g.clearRect(0,0,1280,720)
   if(t>=32)finale(t)
   else{
    for(const c of captions)if(t>=c[0]&&t<c[1])lower(t,...c)
    if(t<4)timecode(t)
    if(t>=23.72&&t<24.24)rect(0,0,1280,720,'rgba(5,7,8,'+(.9*ease(1-abs(t-24)/.26))+')')
   }
   if(t<.23)rect(0,0,1280,720,'rgba(5,6,7,'+(1-ease(t/.23))+')')
   if(t>=35.55)rect(0,0,1280,720,'rgba(0,0,0,'+ease((t-35.55)/.4)+')')
   return canvas.toDataURL('image/png').split(',')[1]
  }
 },fonts)
 const prior=new Map()
 const picks=preview?preview.split(',').map(Number):Array.from({length:1080},(_,i)=>i)
 for(const i of picks){
   const path=out+'/'+String(i).padStart(4,'0')+'.png'
   const region=[[120,180],[195,235],[256,294],[300,359],[376,414],[435,474],[495,549],[555,615],[632,707],[729+7,775],[780,899],[916,955]].find(([a,b])=>i>=a&&i<=b)
   if(region&&prior.has(region[0])){fs.copyFileSync(prior.get(region[0]),path);continue}
   const data=await page.evaluate(i=>layer(i),i)
   fs.writeFileSync(path,Buffer.from(data,'base64'))
   if(region)prior.set(region[0],path)
 }
}finally{await browser.close()}
