// The cut uses the game's camera, shader, rig, clothing and audio engine.
// Stage the tracking shots. The encounters run the regular AI and damage
// simulation. Two 60 Hz simulation ticks per film frame, never an FPS test.
import {enter} from './play.mjs'
import {castList} from './cast-list.mjs'
import {prepareStage} from './cast-stage.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const env=process.env
const dir=env.OUT||'/tmp/afterlight-frames'
const draft=env.DRAFT==='1',width=+(env.W||(draft?896:1920))
const fps=30,seconds=26
const {page,browser}=await enter(width,Math.round(width*9/16),'high')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
fs.mkdirSync(dir,{recursive:true})
try{
 await page.evaluate(prepareStage)
 await page.evaluate(async picks=>{
   const {reset,ctx,camera,horde,look,tick,draw,audio,renderer,setTime,lens,keys}=lab
   const canvas=renderer.domElement,p=camera.position
   await document.fonts.ready
   let rand=81881,clock=0,part=-1,local=0,arrangement=[]
   let recording=false
   Math.random=()=>((rand=Math.imul(1664525,rand)+1013904223>>>0)/4294967296)
   performance.now=()=>clock*1000/60
   const events=window.events=[],motion=window.motion=[]
   for(const name of ['play','update','generator','cancelReload']){
     const fn=audio[name].bind(audio)
     audio[name]=(...args)=>{
       if(recording&&(name!=='update'||clock%4===0))events.push([clock/60,name,...args])
       return fn(...args)
     }
   }
   const frame=document.createElement('canvas')
   frame.width=canvas.width;frame.height=canvas.height
   const g=frame.getContext('2d',{alpha:false})
   const times=[0,4,7,11,15,18.5,20.5,22.5,26].map(s=>s*60)
   const {sin,cos,atan2,PI}=Math
   const base=horde.update
   const empty=()=>{}
   const personal=i=>i===5||i===6
   const encounter=i=>i===3||i===4||i===7
   function cut(i){
     recording=false
     part=i
     horde.update=base
     if(i===2)lab.crowd(picks)
     else reset(personal(i)?'story':'extract')
     keys.clear()
     if(!encounter(i))horde.update=empty
     if(!personal(i))p.set(0,1.62,9.55)
     const time=[21,31,14,29,357,32,37,19][i]
     setTime(time-.55)
     if(!encounter(i))for(let n=0;n<33;n++)tick(1/60)
     look(0,-.046)
     for(const z of horde.list){
       z.root.visible=false
       z.root.position.set(54,0,51)
       z.alert=0;z.growl=99
     }
     arrangement=[]
     const set=(id,x,z,speed=0,yaw=0,voice=.4,alert=20)=>{
       const a=horde.list[id]
       a.root.visible=true
       a.root.position.set(x,0,z)
       a.root.rotation.y=yaw
       Object.assign(a,{attack:0,cooldown:0,growl:voice,speed,alert,age:0,nextCheck:0,
          stagger:0,corpse:0,pain:0,pushX:0,pushZ:0,ability:0,rest:0})
       a.animate(0)
       if(!encounter(i)){
         for(let n=1;n<31;n++)a.animate(groundTime(i)+n/60,speed)
       }
       arrangement.push({a,x,z,speed,yaw})
     }
     if(i===0){
       set(0,-1.23,2.76,.85,.014)
       set(1,-.26,3.1,.66,-.017)
       set(2,.856,2.77,.91,.03)
       set(5,1.93,1.32,.83,-.055)
       set(4,-1.89,.35,.76,.09)
     }
     if(i===1){
       set(0,-.302,5.79,0,.19)
       set(1,.301,5.805,0,-.13)
     }
     if(i===2){
       let id=0
       for(const [count,space,depth] of [[7,.855,4.7],[8,1.071,7.01],[9,1.118,9.87]]){
         for(let n=0;n<count;n++){
           const x=(n-(count-1)*.5)*space+.055*sin(id*2.6)
           set(id++,x,2.29-depth+.097*sin(n*2.3),.582+.06*sin(id*5.9),-.026*x)
         }
       }
     }
     if(i===3){
       p.set(.35,1.62,9.95)
       set(2,.28,5.59,1.24,.01,.22)
       set(0,-1.41,4.07,.77,.23,.98)
       set(1,1.772,3.67,.95,-.19,1.61)
       set(4,-.541,.25,.83,.1,2.22)
     }
     if(i===4){
       p.set(-.14,1.62,-4.9)
       set(3,-.06,1.9,1.78,PI,.27)
       set(1,-1.93,1.9,.88,PI-.22,.52)
       set(0,1.19,2.78,.93,PI+.23,1.61)
     }
     if(i===7){
       p.set(0,1.62,8.63)
       set(5,.18,5.15,1.15,0,.38)
       set(4,-1.39,2.38,1.24,.18,.89)
       set(1,1.589,3.45,1.17,-.183,1.23)
     }
     if(encounter(i)){
       for(let k=0;k<33;k++){look(i===4?PI:0,-.094);tick(1/60)}
     }
     recording=true
   }
   function groundTime(i){return i===2?10.15:12.15}
   function place(x,y,z,targetX,targetY,targetZ,fov){
     lens(fov)
     p.set(x,y,z)
     look(atan2(x-targetX,z-targetZ),atan2(targetY-y,Math.hypot(x-targetX,z-targetZ)))
     p.set(x,y,z)
   }
   function step(n){
     clock=n
     if(n===times[part+1])cut(part+1)
     local=n-times[part]
     const t=local/60,f=local/(times[part+1]-times[part])
     if(encounter(part)){
       const lead=arrangement[0].a
       lens(72,true)
       keys.clear()
       if(part===3&&local>164&&local<179)keys.add('KeyS')
       const q=lead.root.position
       const yaw=atan2(p.x-q.x,p.z-q.z)
       const angle=part===4?-.146-.115*Math.sin(Math.PI*f):part===7?-.04:-.122
       look(yaw+.029*sin(t*2.89),angle)
       tick(1/60)
       const prev=motion.at(-1)
       if(!prev||prev.life!==lab.state.life||prev.i!==part||!prev.hit&&lead.attack>=.47)
         motion.push({i:part,t:n/60,life:lab.state.life,hit:lead.attack>=.47})
       return
     }
     tick(1/60)
     if(personal(part)){
        const i=part===5?0:1
        const a=ctx.people[i]
        const dx=i?.442-.695*f:-.044+.281*f
        const z=(i?1.49:1.475)-.155*f
        place(a.x+dx,i?1.49:1.51,a.z+z,a.x,i?1.415:1.536,a.z,35)
        return
     }
     for(const {a,x,z,yaw,speed} of arrangement){
       a.root.position.set(x+t*speed*sin(yaw),0,z+t*speed*cos(yaw))
       a.root.rotation.y=yaw
       a.animate(groundTime(part)+.5+t,speed)
     }
     horde.groundShadows()
     if(!part){
       const x=1.16-2.42*f
       place(x,1.01+.13*f,6.99+2.56*f,.077,1.009,3+t*.8,38)
       if(local===21)audio.play('groan',.56,-.44)
       if(local===116)audio.play('growl',.54,.52)
     }else if(part===1){
       place(-.21+.445*f,1.608+.039*f,6.957-.16*f,0,1.532,5.79,38)
       if(local===4)audio.play('growl',.67,-.28)
       if(local===86)audio.play('groan',.53,.31)
     }else{
       place(.09+.15*f,4.43-1.21*f,1.88+2.41*f,.081,1.04,-5.44+2.35*f,43)
       if(local%57===13)audio.play(local%2?'groan':'growl',.51,.51*sin(local*.073))
     }
   }

   function finish(){
     const colours=['#f7f1df','#ffb447','#b3e1cf']
     const labels=['MAIN STREET','THE INFECTED','24 INFECTED','WALKER','STALKER','CAL    /    SOUTH CAMP','MARA    /    GREYHAVEN HOSPITAL','BRUTE']
     g.drawImage(canvas,0,0)
     g.save()
     g.scale(canvas.width/1600,canvas.height/900)
     const top=g.createLinearGradient(0,0,0,130)
     top.addColorStop(0,'#080e10bd');top.addColorStop(1,'#080e1000')
     g.fillStyle=top;g.fillRect(0,0,1600,130)
     g.textAlign='left';g.font='33px Anton';g.fillStyle=colours[0]
     g.fillText('AFTERLIGHT',46,65)
     g.font='500 18px "IBM Plex Mono"'
     g.fillStyle=colours[1];g.fillText('1.9   /   RESTLESS',226,62)
     g.textAlign='right';g.fillStyle=personal(part)?colours[2]:colours[0]
     g.fillText(labels[part],1551,62)
     if(encounter(part)){
       const alpha=Math.min(1,local/18)
       g.globalAlpha=alpha;g.fillStyle='#0d1417c2'
       g.fillRect(48,801,202,57)
       g.fillStyle=lab.state.life<55?'#fa8458':colours[0]
       g.textAlign='left';g.font='30px Anton'
       g.fillText(String(lab.state.life),93,841)
       g.fillStyle=colours[1]
       g.fillRect(63,826,20,6);g.fillRect(70,819,6,20)
       g.fillRect(154,826,80*lab.state.life/100,6)
       g.fillStyle='#fff4';g.fillRect(154,826,80,6)
       g.fillStyle=colours[0]
       for(let i=0;i<4;i++){
         g.translate(800,450);g.rotate(Math.PI*.5);g.fillRect(-1,7,2,6);g.translate(-800,-450)
       }
     }
     g.restore()
     if(clock<28||clock>=1515){
       g.globalAlpha=clock<28?1-clock/28:(clock-1515)/44
       g.fillStyle='#050807';g.fillRect(0,0,canvas.width,canvas.height);g.globalAlpha=1
     }
   }
   let lastPart=-1,lastFrame=-1
   window.sample=(i,show)=>{
     step(i*2);step(i*2+1)
     if(!show)return null
     draw(lastPart!==part?1/30:Math.min(.11,(i-lastFrame)/30),0)
     lastPart=part;lastFrame=i
     if(renderer.getContext().getError())throw Error('WebGL error at frame '+i)
     finish()
     return frame.toDataURL('image/jpeg',.958).split(',')[1]
   }
 },castList().slice(6).map(a=>a.seed))
 const start=Date.now()
 for(let frame=0;frame<fps*seconds;frame++){
   const visible=(!draft||frame%10===0)&&frame>=Number(env.FIRST||0)&&frame<Number(env.LAST||Infinity)
   const data=await page.evaluate(([i,show])=>sample(i,show),[frame,visible])
   if(data)fs.writeFileSync(dir+'/'+String(frame).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
   if(frame%60===0)console.log(frame,((Date.now()-start)/1000).toFixed(1))
 }
 const {log,contacts}=await page.evaluate(()=>({log:events,contacts:motion}))
 console.log(contacts)
 fs.writeFileSync(dir+'/events.json',JSON.stringify(log))
 fs.writeFileSync(dir+'/timeline.json',JSON.stringify({fps,seconds,contacts},null,2))
 assert.ok(log.some(e=>e[2]==='attack')&&log.some(e=>e[2]==='hurt'))
 for(const i of [3,4,7])assert.ok(contacts.some(e=>e.i===i&&e.hit),'Missing contact in scene '+i)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
