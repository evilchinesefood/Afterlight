// Scripted in-engine capture. Use a simulation clock so slow software WebGL
// cannot stretch animation or move a transient away from its sound cue.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {enter} from './play.mjs'
const folder=process.env.OUT||'/tmp/afterlight-frames',draft=process.env.DRAFT==='1'
const fps=30,seconds=27
fs.mkdirSync(folder,{recursive:true})
const {page,browser}=await enter(draft?768:1280,draft?432:720)
try{
await page.evaluate(async({fps,seconds,draft})=>{
 const {audio,horde,camera,pressed,keys,trigger,look,tick,draw,reset,unlock,change}=lab
 await document.fonts.ready
 let seed=8421
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let clock=0
 // Advance wind on the capture clock as well.
 performance.now=()=>clock*1000/60
 const events=[]
 for(const name of ['play','update','cancelReload']){
   const method=audio[name]
   audio[name]=(...args)=>{
     if(name!=='update'||clock%4===0)events.push([clock/60,name,...args])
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
   const scene=Math.floor(frame/540),u=frame%540,t=u/60
   if(!u){
     lab.setAim(false)
     if(scene===0)arrange(0,14,0,[[-1.08,9.5,.78],[1.24,10.9,.86],[-.32,16,1.21],[1.6,20,1]])
     if(scene===1){
       arrange(-18,4.5,PI,[[.24,9.5,.73],[-1.4,12,1.07],[1.73,15,1.08],[.34,18.4,1.61]])
       lab.state.mag[1]=2
       change(1)
     }
     if(scene===2){
       arrange(0,-87,0,[[-1.68,10.7,.85],[1.41,12,.96],[.09,16,1.07],[2.2,18,1.13],[-2.3,19,.91]])
       change(2)
     }
   }
   if(u===49)pressed.add('KeyX')
   let goal=[.064*sin(t*2),-.025]
   if(scene===0){
     if(t>=3&&t<4.1)goal=track(0,1.24)
     else if(t>=4.1&&t<5.26)goal=track(1,1.27)
     else if(t>=5.26&&t<7.5)goal=[.16*sin(t*1.67),-.085]
     else if(t>=7.5)goal=track(2,1.23)
   }else if(scene===1){
     goal=[PI-.05*cos(t*2),-.046]
     if(t>=3.1&&t<3.96)goal=track(0,1.21)
     else if(t>=3.96&&t<4.73)goal=track(1,1.23)
     else if(t>=4.73&&t<5.52)goal=[PI+.12*sin(t*2),-.089]
     else if(t>=5.52&&t<6.43)goal=track(2,1.24)
     else if(t>=6.43&&t<8.34)goal=[PI+.16*sin(t*2),-.086]
     else if(t>=8.34)goal=track(3,1.26)
   }else{
     goal=[-.133+.064*sin(t*2),-.017]
     if(t>=3&&t<4.22)goal=track(1,1.23)
     else if(t>=4.22&&t<5.12)goal=track(0,1.24)
     else if(t>=5.12&&t<7.19)goal=[-.133+.095*sin(t*2),-.04]
     else if(t>=7.19)goal=track(2,1.21)
     lab.setAim(t>=3.34&&t<5.04)
   }
   if(!u){a=goal[0];b=goal[1]}
   const dx=Math.atan2(sin(goal[0]-a),cos(goal[0]-a))
   a+=dx*.16;b+=(goal[1]-b)*.16
   look(a,b)
   if(!u)keys.add('KeyW')
   if(u===31)keys.clear()
   trigger(scene===0?[211,230,266,286,307,331,478,501].includes(u):
     scene===1?[216,266,356,523].includes(u):
     u>=221&&u<244||u>=274&&u<295||u>=451&&u<477)
   if(scene===1&&(u===282||u===383)||scene===2&&u===312)pressed.add('KeyR')
   tick(1/60)
   // Losing window focus pauses the game. Reject incomplete takes even
   // when the captured audio includes the initial inspection cue.
   if(u>=49&&u<200&&!(lab.state.inspect>0))throw Error('Interrupted inspection in scene '+scene+' at tick '+u)
 }
 let a=0,b=0
 function hud(t){
   const {index,mag,loading,holster,swap,inspect,returning}=lab.state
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
   title(' /   '+['MAIN STREET','WESTERN ARMS','NORTH FOREST'][Math.floor(t/9)],160,54,'500 15px "IBM Plex Mono"',color)
   title('IN-ENGINE CAPTURE   /   CLOSE QUARTERS',1234,54,'500 14px "IBM Plex Mono"',paper,'right')
   title(['01    /    PISTOL','02    /    SHOTGUN','03    /    CARBINE'][index],46,608,'500 16px "IBM Plex Mono"',color)
   title(['V09 VALE','ROOK 12','NYX 4'][index],44,674,'56px Anton')
   const amt=inspect?'X   /   INSPECT':returning?'RETURN':loading?'RELOADING':holster||swap?'DRAWING':index===2?'AUTO':''
   title(amt,1234,611,'700 19px "Barlow Condensed"',color,'right')
   title(String(mag[index]).padStart(2,'0'),1234,675,'54px Anton',paper,'right')
   g.fillStyle=color;g.fillRect(1156,685,78*mag[index]/[12,6,30][index],3)
   if(!(holster||swap||loading||inspect)){
     g.globalAlpha=+document.getElementById('crosshair').style.opacity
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
 let last=-1
 window.sample=(i,show)=>{
   for(let n=0;n<60/fps;n++)playFrame(i*(60/fps)+n)
   if(show){
    draw((i-last)/fps);last=i
    hud(i/fps)
    return c.toDataURL('image/jpeg',draft?.88:.955).split(',')[1]
   }
 }
}, {fps,seconds,draft})
const start=Date.now()
for(let i=0;i<seconds*fps;i++){
 const show=!draft||i%10===0||[106,133,154,378,401,432,436,450,458,581,597,616,631].includes(i)
 const jpg=await page.evaluate(([i,show])=>window.sample(i,show),[i,show])
 if(jpg)fs.writeFileSync(folder+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(jpg,'base64'))
 if(i%30===0)console.log(i,((Date.now()-start)/1000).toFixed(1))
}
const log=await page.evaluate(()=>events)
for(const action of ['shot','reload','inspect']){
 for(const item of [0,1,2])assert.ok(log.some(e=>e[2]===action&&e[3]===item),action+' missing on '+item)
}
assert.ok(log.some(e=>e[1]==='cancelReload'&&e[0]>9&&e[0]<18),'Missing reload interruption')
fs.writeFileSync(folder+'/events.json',JSON.stringify(log))
console.log(log.filter(e=>e[1]!=='update').map(e=>[e[0].toFixed(2),e[2],String(e[3]).slice(0,5)].join(' ')).join('\n'))
}finally{await browser.close()}
