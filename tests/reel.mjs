// Scripted in-engine capture. Use a simulation clock so slow software WebGL
// cannot stretch animation or move a transient away from its sound cue.
import fs from 'node:fs'
import {enter} from './play.mjs'
const folder=process.env.OUT||'/tmp/afterlight-frames',draft=process.env.DRAFT==='1'
const fps=30,seconds=20
fs.mkdirSync(folder,{recursive:true})
const {page,browser}=await enter(draft?768:1280,draft?432:720)
try{
await page.evaluate(async({fps,seconds,draft})=>{
 const {audio,horde,camera,pressed,keys,trigger,look,tick,draw,reset,unlock,change}=lab
 await document.fonts.ready
 const rnd=Math.random
 let seed=8421
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let clock=0
 const events=[]
 for(const name of ['play','update']){
   const method=audio[name]
   audio[name]=(...args)=>{
     if(name==='play'||clock%4===0)events.push([clock/60,name,...args])
     method(...args)
   }
 }
 window.events=events
 reset();unlock();lab.state.mag[0]=5;audio.play('draw',0)
 const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false})
 c.width=1280;c.height=720
 const canvas=document.getElementById('world')
 const {sin,cos,PI}=Math,p=camera.position
 // Each slate uses the same combat state machine as live play.
 function arrange(x,z,angle,positions){
   keys.clear();p.set(x,1.62,z);look(angle)
   for(let i=0;i<horde.list.length;i++){
     let a=horde.list[i],spot=positions[i]
     if(!spot){a.root.position.set(x+30,0,z+16);continue}
     const [sx,sz,speed]=spot
     a.root.position.set(x+sx*cos(angle)-sz*sin(angle),0,z-sx*sin(angle)-sz*cos(angle))
     a.root.rotation.y=angle
     Object.assign(a,{hp:86,alert:20,attack:0,speed,corpse:0,stagger:0,pain:0,cooldown:0,pushX:0,pushZ:0,nextCheck:0,growl:.65+i*1.15})
   }
 }
 const pick=(i)=>horde.list[i].root.position
 function track(i,y){
   const q=pick(i)
   return [Math.atan2(p.x-q.x,p.z-q.z),Math.atan2(y-p.y,Math.hypot(q.x-p.x,q.z-p.z))]
 }
 function playFrame(frame){
   clock=frame
   const t=frame/60
   if(frame===0)arrange(0,14,0,[[-.88,8,.86],[1.06,9.4,.99],[-.32,12.65,2.07],[1.5,19,1]])
   if(frame===360){arrange(-18,4.5,PI,[[.06,7,.79],[1.12,11,1.24]]);change(1)}
   if(frame===750){arrange(0,-87,0,[[-1.85,9,1.06],[1.41,10,1.38],[.09,14,1.2],[2.2,17,1.32],[-2.3,19,.93]]);change(2)}
   let goal=[0,-.045]
   if(t<6){
    if(t>.48&&t<1.28)goal=[.49,-.135]
    else if(t>=1.28&&t<2.23)goal=track(0,1.19)
    else if(t>=2.23&&t<3.28)goal=track(1,1.22)
    else if(t>=3.28)goal=[.045*sin(t*3),-.035]
   }else if(t<12.5){
    goal=[PI-.03*cos(t*2),-.055]
    if(t>=7.4&&t<9.14)goal=track(0,1.21)
    if(t>=9.14)goal=[PI+.066*sin(t*2),-.097]
   }else{
    goal=[-.20,-.017]
    if(t>13.46&&t<14.67)goal=track(1,1.16)
    if(t>=14.67&&t<15.71)goal=track(0,1.16)
    if(t>=15.71&&t<18.25)goal=[-.17+.093*Math.sin(t*2),.01]
    if(t>=18.25)goal=track(2,1.25)
   }
   if([0,360,750].includes(frame)){a=goal[0];b=goal[1]}
   let dx=Math.atan2(sin(goal[0]-a),cos(goal[0]-a))
   a+=dx*.16;b+=(goal[1]-b)*.16
   look(a,b)
   if(frame===4||frame===769)keys.add('KeyW')
   if(frame===24||frame===795)keys.clear()
   trigger([65,104,125,157,181,203,429,502].includes(frame)||
     (frame>=846&&frame<869)||(frame>=906&&frame<933)||(frame>=1120&&frame<1144))
   if([543,949].includes(frame))pressed.add('KeyR')
   tick(1/60)
 }
 let a=0,b=0
 function hud(t){
   const {index,mag,loading,holster,swap}=lab.state
   const color='#ffb13f',paper='#fff5e2'
   const title=(s,x,y,font,fill=paper,align='left')=>{
     g.font=font;g.fillStyle=fill;g.textAlign=align;g.fillText(s,x,y)
   }
   g.drawImage(canvas,0,0,1280,720)
   const shade=g.createLinearGradient(0,0,0,720)
   shade.addColorStop(0,'#0007');shade.addColorStop(.21,'#0000');shade.addColorStop(.71,'#0000');shade.addColorStop(1,'#000b')
   g.fillStyle=shade;g.fillRect(0,0,1280,720)
   g.save()
   g.shadowBlur=6;g.shadowColor='black';g.shadowOffsetY=1
   title('AFTERLIGHT',46,57,'26px Anton')
   title(' /   '+['MAIN STREET','WESTERN ARMS','NORTH FOREST'][t<6?0:t<12.5?1:2],160,54,'500 15px "IBM Plex Mono"',color)
   title('IN-ENGINE CAPTURE   /   FIREFIGHT',1234,54,'500 14px "IBM Plex Mono"',paper,'right')
   title(['01    /    PISTOL','02    /    SHOTGUN','03    /    CARBINE'][index],46,608,'500 16px "IBM Plex Mono"',color)
   title(['V09 VALE','ROOK 12','NYX 4'][index],44,674,'56px Anton')
   const amt=loading?'RELOADING':holster||swap?'DRAWING':index===2?'AUTO':''
   title(amt,1234,611,'700 19px "Barlow Condensed"',color,'right')
   title(String(mag[index]).padStart(2,'0'),1234,675,'54px Anton',paper,'right')
   g.fillStyle=color;g.fillRect(1156,685,78*mag[index]/[12,6,30][index],3)
   if(!(holster||swap||loading)){
     g.fillStyle=paper
     const gap=parseFloat(document.getElementById('crosshair').style.getPropertyValue('--gap'))
     g.translate(640,360)
     g.beginPath();g.arc(0,0,1.5,0,PI*2);g.fill()
     for(let j=0;j<4;j++){g.fillRect(-1,gap,2,6);g.rotate(PI*.5)}
     // Reuse the in-game vector markers on the capture's clean HUD.
     const hit=document.getElementById('hit')
     if(+hit.style.opacity>0){
       g.globalAlpha=+hit.style.opacity
       const size=.91+parseFloat(hit.style.getPropertyValue('--pulse'))*.24
       g.scale(size,size)
       for(const p of hit.querySelectorAll('path')){
         const style=getComputedStyle(p)
         if(style.display==='none')continue
         g.strokeStyle=style.stroke;g.lineWidth=parseFloat(style.strokeWidth)
         g.stroke(new Path2D(p.getAttribute('d')))
       }
     }
   }
   g.restore()
 }
 window.sample=(i,show)=>{
   for(let n=0;n<60/fps;n++)playFrame(i*(60/fps)+n)
   if(show){
    draw(1/fps)
    hud(i/fps)
    return c.toDataURL('image/jpeg',draft?.88:.955).split(',')[1]
   }
 }
}, {fps,seconds,draft})
const start=Date.now()
for(let i=0;i<seconds*fps;i++){
 const show=!draft||i%10===0||[33,34,53,215,216,217,220,252,425,426,428].includes(i)
 const jpg=await page.evaluate(([i,show])=>window.sample(i,show),[i,show])
 if(jpg)fs.writeFileSync(folder+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(jpg,'base64'))
 if(i%30===0)console.log(i,((Date.now()-start)/1000).toFixed(1))
}
let log=await page.evaluate(()=>events)
fs.writeFileSync(folder+'/events.json',JSON.stringify(log))
console.log(log.filter(e=>e[1]==='play').map(e=>[e[0].toFixed(2),e[2],String(e[3]).slice(0,5)].join(' ')).join('\n'))
}finally{await browser.close()}
