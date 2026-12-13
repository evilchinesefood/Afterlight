// In-engine capture, using a fixed camera script and staged infected. The
// armory is the live DOM. Gameplay and its audio run on the same clock.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {enter} from './play.mjs'
const out=process.env.OUT||'/tmp/afterlight-frames',draft=process.env.DRAFT==='1'
const fps=30,seconds=28
fs.mkdirSync(out,{recursive:true})
const {page,browser}=await enter(1280,720,'high')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
try{
await page.evaluate(async()=>{
 const {audio,horde,camera,pressed,keys,trigger,look,tick,draw,reset,unlock,locker}=lab
 await document.fonts.ready
 let seed=731814,clock=0,part=-1,t=0,u=0,a=0,b=0,panel=0,kit
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 performance.now=()=>clock*1000/60
 const events=window.events=[]
 for(const name of ['play','update','cancelReload','generator']){
   const f=audio[name].bind(audio)
   audio[name]=(...args)=>{
     if(name!=='update'||clock%4===0)events.push([clock/60,name,...args])
     return f(...args)
   }
 }
 const {sin,cos,PI}=Math,p=camera.position
 const output=document.createElement('canvas')
 output.width=1280;output.height=720
 const g=output.getContext('2d',{alpha:false})
 const canvas=document.getElementById('world')
 const starts=[0,3,10,16,22,28].map(s=>s*60)
 const titles=[
   ['MAIN STREET','ARSENAL','Three new guns to find in Greyhaven.'],
   ['ORBIT DINER','ARMORY',''],
   ['MAIN STREET','KITE 3','Three shots per burst. Hold to keep firing.'],
   ['PINE WATCH','ATLAS 8','A longer view through the glass.'],
   ['GREYHAVEN','LUMEN 6','One charge can hit three infected.']
 ]
 function towards(x,z,y=1.2){
   return [Math.atan2(p.x-x,p.z-z),Math.atan2(y-p.y,Math.hypot(x-p.x,z-p.z))]
 }
 function enemy(i,h=1.18){
   const q=horde.list[i].root.position
   return towards(q.x,q.z,h)
 }
 function take(x,z,cx,cz,y,time,gun,actors=[]){
   reset('extract');unlock();lab.setAim(false)
   p.set(x,1.62,z)
   ;[a,b]=towards(cx,cz,y)
   look(a,b)
   const q=lab.snapshot()
   q.time=time;q.index=gun;q.torch=part===4
   q.blackout.nextCall=9999
   if(part===0)q.owned[3]=false
   else q.loot=q.loot.map(()=>true)
   if(part===1){
     q.blackout.shelters[0].builds[2]=true
     Object.assign(q.supplies.bag,{level:2,scrap:13,used:17})
   }
   if(part===2)q.arsenal[3]=kit
   lab.restore(q)
   while(horde.list.length<actors.length)horde.spawnVariant(['walker','siren','stalker','brute'][horde.list.length%4],0,0)
   horde.list.forEach((mob,i)=>{
     const [xx,zz,speed]=actors[i]||[x+24+.86*i,z+21,.65]
     mob.root.position.set(xx,0,zz)
     mob.root.rotation.y=Math.atan2(x-xx,z-zz)
     Object.assign(mob,{hp:mob.variant==='brute'?183:86,attack:0,alert:20,speed,corpse:0,pain:0,
       stagger:0,cooldown:0,pushX:0,pushZ:0,nextCheck:0,growl:.7+i*1.12})
   })
   for(let k=0;k<28;k++)tick(1/60)
 }
 function cut(i){
   if(i===2){
     kit=lab.snapshot().arsenal[3]
     if(kit.rank!==2||kit.finish!==2||kit.core!==1||kit.control!==2)throw Error('Armory setup incomplete')
     locker.close(false)
   }
   part=i
   if(i===0)take(3.18,6.95,5.9,6,1.73,46,0)
   if(i===1){
     take(-24.4,-22.35,-23,-24,1.2,46,3)
     lab.enterArmory()
   }
   if(i===2)take(0,14,-1.5,6.6,1.28,7,3,[[-1.55,6.5,.9],[1.3,4.7,1.08],[.02,1.5,1.16],[-1.16,-3,1.12],[2.1,-6,1.2]])
   if(i===3)take(-.16,-80,.34,-96,1.22,453,4,[[-1.18,-93,1.13],[1.8,-96,1.23],[.2,-90.7,.89],[2.91,-103,1.21]])
   if(i===4)take(0,14,-1.63,7.6,1.25,66.2,5,[[-1.65,7.4,1],[.16,6.8,.81],[2.15,5.98,.9],[-.86,2.7,1.12],[1.97,2.59,1.03],[-2.18,1.7,1.2],[.54,1,1.15]])
 }
 const steps=new Map([
   [28,'core:1'],[73,'apply'],[107,'control:2'],[148,'apply'],
   [180,'finish:2'],[221,'apply'],[249,'rank:0'],[290,'apply'],
   [321,'rank:0'],[362,'apply']
 ])
 function step(n){
   clock=n
   if(n===starts[part+1])cut(part+1)
   u=n-starts[part];t=u/60
   let goal,shoot=false
   keys.clear()
   switch(part){
     case 0:
       if(u>=11&&u<26)keys.add('KeyW')
       goal=t<1.58?towards(5.8,6,.64):towards(1.7,2.1,1.18)
       if(u===76)pressed.add('KeyE')
       if(u===148&&lab.state.index!==3)throw Error('Did not collect Kite 3')
       break
     case 1:{
       if(!steps.has(u))return
       const [slot,id]=steps.get(u).split(':')
       const choice=slot==='apply'?'[data-action=apply]':'[data-slot='+slot+'][data-id="'+id+'"]'
       const button=document.querySelector(choice)
       if(button.disabled)throw Error('Unavailable '+choice)
       button.click();panel++
       return
     }
     case 2:
       goal=t<1.12?enemy(0):t<1.98?enemy(1):t<2.96?enemy(2):t<4.71?[.16+.023*cos(t*2),-.027]:enemy(3)
       shoot=u===38||u===98||u===142||u===312
       if(u===172)pressed.add('KeyR')
       if(u>42&&u<70)keys.add('KeyD')
       if(u>156&&u<200)keys.add('KeyA')
       break
     case 3:
       goal=t<1.35?enemy(0):t<2.4?enemy(1):t<4.76?[.14*sin(t),-.034]:enemy(2)
       lab.setAim(u>37&&u<139)
       shoot=u===65||u===124||u===322
       if(u===147)pressed.add('KeyR')
       break
     case 4:
       goal=t<1.25?enemy(0):t<2.48?enemy(1):t<4.67?[-.12*cos(t),-.036]:enemy(3)
       shoot=u===39||u===95||u===298||u===344
       if(u===137)pressed.add('KeyR')
       if(u>75&&u<117)keys.add('KeyD')
       if(u>130&&u<174)keys.add('KeyA')
       break
   }
   a+=Math.atan2(sin(goal[0]-a),cos(goal[0]-a))*.122
   b+=(goal[1]-b)*.127
   look(a,b);trigger(shoot);tick(1/60)
 }
 function overlay(){
   const gold='#ffb344',paper='#fff3df',mint='#9df0df'
   const [place,headline,caption]=titles[part]
   const line=(s,x,y,font,color=paper,align='left')=>{
     g.fillStyle=color;g.textAlign=align;g.font=font;g.fillText(s,x,y)
   }
   g.drawImage(canvas,0,0,1280,720)
   const shade=g.createLinearGradient(0,0,0,720)
   shade.addColorStop(0,'#030708d4');shade.addColorStop(.17,'#02050500')
   shade.addColorStop(.64,'#00000000');shade.addColorStop(1,'#020706ef')
   g.fillStyle=shade;g.fillRect(0,0,1280,720)
   g.save()
   line('AFTERLIGHT',49,57,'26px Anton')
   line('1.8    /    ARSENAL',190,54,'500 15px "IBM Plex Mono"',gold)
   line(place+'    /    '+lab.climate.clock,1231,54,'500 15px "IBM Plex Mono"',paper,'right')
   g.fillStyle='#e4efea38';g.fillRect(49,79,1182,2)
   g.fillStyle=gold;g.fillRect(49,79,1182*clock/starts.at(-1),2)
   g.translate(0,Math.pow(Math.max(0,1-t*2.6),3)*27)
   const label=part===0?'U    /    OPEN THE ARMORY':part===2?'III    /    SURGE  +  HUSH    /    GLACIER':part===3?'05    /    PRECISION':'06    /    ARC'
   line(label,49,568,'500 16px "IBM Plex Mono"',part===2?mint:gold)
   line(headline,47,635,'58px Anton')
   line(caption,49,674,'600 24px "Barlow Condensed"')
   g.restore()
   const {index,mag,loading}=lab.state
   if(part>1){
     line(loading?'RELOADING':part===4?'CHARGE':'AMMO',1231,621,'500 16px "IBM Plex Mono"',gold,'right')
     line(String(mag[index]).padStart(2,'0'),1231,675,'46px Anton',paper,'right')
     g.save();g.translate(640,360)
     g.globalAlpha=Number(document.querySelector('#crosshair').style.opacity)
     const gap=parseFloat(document.querySelector('#crosshair').style.getPropertyValue('--gap'))||8
     g.fillStyle=paper;g.beginPath();g.arc(0,0,1.5,0,PI*2);g.fill()
     for(let j=0;j<4;j++){g.fillRect(-1,gap,2,6);g.rotate(PI*.5)}
     const hit=document.querySelector('#hit')
     if(+hit.style.opacity>0){
       g.globalAlpha=+hit.style.opacity
       for(const path of hit.querySelectorAll('path')){
         const style=getComputedStyle(path)
         if(style.display==='none')continue
         g.strokeStyle=style.stroke;g.lineWidth=2
         g.stroke(new Path2D(path.getAttribute('d')))
       }
     }
     g.restore()
   }
 }
 let oldPart=-1,last=-1
 window.sample=(frame,show)=>{
   step(frame*2);step(frame*2+1)
   if(!show)return
   if(part===1)return 'panel'+panel
   draw(oldPart===part?(frame-last)/30:1/30)
   oldPart=part;last=frame
   overlay()
   if(lab.renderer.getContext().getError())throw Error('WebGL error in shot '+part)
   return output.toDataURL('image/jpeg',.955).split(',')[1]
 }
})
const start=Date.now(),panels={}
for(let i=0;i<seconds*fps;i++){
 const show=process.env.LOGIC_ONLY==='1'?false:!draft||i%10===0
 const data=await page.evaluate(([i,show])=>sample(i,show),[i,show])
 if(data){
   if(data.startsWith('panel')&&!panels[data]){
     await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
     panels[data]=await page.screenshot({type:'jpeg',quality:96})
   }
   fs.writeFileSync(out+'/'+String(i).padStart(4,'0')+'.jpg',panels[data]||Buffer.from(data,'base64'))
 }
 if(i%60===0)console.log(i,((Date.now()-start)/1000).toFixed(1))
}
const log=await page.evaluate(()=>events)
fs.writeFileSync(out+'/events.json',JSON.stringify(log))
fs.writeFileSync(out+'/timeline.json',JSON.stringify({fps,seconds}))
for(const action of ['shot','reload'])for(const i of [3,4,5])
 assert.ok(log.some(e=>e[2]===action&&e[3]===i),'Missing '+action+' on '+i)
assert.equal(log.filter(e=>e[2]==='tune').length,5)
assert.deepEqual(errors,[])
console.log(log.filter(e=>e[1]==='play').map(e=>[e[0].toFixed(2),e[2],e[3]].join(' ')).join('\n'))
}finally{await browser.close()}
