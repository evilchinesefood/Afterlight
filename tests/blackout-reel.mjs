// In-engine feature tour. The camera and inputs are scripted, including
// encounter placement. Time is fixed at two simulation ticks per video frame.
// All event audio is replayed at those same ticks by tests/mix.mjs.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {enter} from './play.mjs'
const out=process.env.OUT||'/tmp/afterlight-frames',draft=process.env.DRAFT==='1'
const fps=30,seconds=36
fs.mkdirSync(out,{recursive:true})
const {page,browser}=await enter(1280,720,'high')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
try{
await page.evaluate(async()=>{
 const {audio,horde,camera,pressed,keys,trigger,look,tick,draw,reset,unlock,field,ctx}=lab
 await document.fonts.ready
 let seed=70195,clock=0,part=-1,t=0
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
 const starts=[0,4.5,11,14.5,18,21,24,26.5,30,36].map(s=>s*60)
 const titles=[
   ['MAIN STREET','BLACKOUT','A storm cuts power across four districts.'],
   ['SUBSTATION  01','RESTORE THE GRID','Start the generator. Guard it for five seconds.'],
   ['MAIN STREET','DISTRESS CALL','Spend a ration to get a survivor out.'],
   ['SOUTH HIGHWAY','RELIEF CONVOY','Follow the trucks to recover fuel and supplies.'],
   ['EAST DISTRICT','DANGER CACHE','Power the district to unlock rare equipment.'],
   ['ORBIT DINER','SHELTER',''],
   ['ORBIT DINER','BUILD A REFUGE','Restore the lights. Repair your gear. Keep supplies here.'],
   ['NORTH FOREST','THE LAST CIRCUIT','A running generator draws roaming packs.'],
   ['PINE WATCH','HOLD THE LINE','Stay near the last station for 45 seconds.']
 ]
 let a=0,b=0,oldPart=-1
 function towards(x,z,y=1.28){
   return [Math.atan2(p.x-x,p.z-z),Math.atan2(y-p.y,Math.hypot(x-p.x,z-p.z))]
 }
 function enemy(i,h=1.18){
   const q=horde.list[i].root.position
   return towards(q.x,q.z,h)
 }
 function take({x,z,cx,cz,y=1.24,time,gun=0,torch=false,live=[],mutate,actors=[]}){
   reset('blackout');unlock();lab.setAim(false)
   p.set(x,1.62,z)
   ;[a,b]=towards(cx,cz,y)
   look(a,b)
   const q=lab.snapshot()
   q.time=time;q.index=gun;q.torch=torch
   const d=q.blackout
   d.nextCall=9999;d.xp=live.length*42;d.fuel=1
   for(const i of live)Object.assign(d.grid[i],{primed:true,on:true,start:-1,rewarded:true})
   mutate?.(d,time,q)
   lab.restore(q)
   while(horde.list.length<actors.length)horde.spawnVariant(['walker','siren','stalker','brute'][horde.list.length%4],0,0)
   horde.list.forEach((mob,i)=>{
     const [xx,zz,speed]=actors[i]||[x+24+.86*i,z+21,.65]
     mob.root.position.set(xx,0,zz)
     mob.root.rotation.y=Math.atan2(x-xx,z-zz)
     Object.assign(mob,{hp:mob.variant==='brute'?183:86,attack:0,alert:20,speed,corpse:0,pain:0,
       stagger:0,cooldown:0,pushX:0,pushZ:0,nextCheck:0,growl:.56+i*1.33})
   })
   // Finish drawing the selected model before the cut. Input after this
   // point is handled by the unmodified gameplay simulation.
   for(let k=0;k<24;k++)tick(1/60)
 }
 const call=(d,type,x,z,start)=>{
   d.call={x,z,type,start,end:start+78,resolved:false,sprung:0}
   d.tracking='call'
 }
 function setup(scene){
   switch(scene){
     case 0:
       take({x:0,z:14,cx:0,cz:-18,y:3.68,time:20.78,
         actors:[[-.96,6.06,.85],[1.23,4.68,.96],[-.52,-.44,1.1],[1.63,-3,1.12],[3.46,-5,.76],[-3.1,-4,1.3]]})
       break
     case 1:
       take({x:-4.25,z:9.15,cx:-6.48,cz:8.95,y:1.54,time:37.16})
       break
     case 2:
       take({x:-24.14,z:5.35,cx:-28,cz:4,time:9.6,live:[0],mutate:(d,s)=>call(d,0,-28,4,s)})
       audio.play('radio',0);break
     case 3:
       take({x:-59.6,z:81.9,cx:-68,cz:90,time:2,live:[0],mutate:(d,s)=>call(d,2,-57,87,s-5.16)})
       audio.play('radio',2);break
     case 4:
       take({x:90.45,z:-17.87,cx:90,cz:-21,y:.77,time:32.7,torch:true,live:[0,2]})
       break
     case 5:
       take({x:-22.68,z:-22.35,cx:-26.7,cz:-22.35,y:1.17,time:47.5,live:[0,1,2],
         mutate:(d,t,q)=>{
           d.xp=313;d.perks=[1,1,0]
           d.gear[1]={condition:96,tier:2}
           d.shelters[0].builds=[false,true,true,true]
           Object.assign(q.supplies.bag,{scrap:6,cloth:3,level:1})
         }})
       draw(1/30);field.radio.open(1);field.radio.input('KeyS')
       break
     case 6:
       take({x:-21.53,z:-22.41,cx:-26.86,cz:-22.3,y:1.02,time:50.5,live:[0,1,2],torch:true,
         mutate:d=>d.shelters[0].builds.fill(true)})
       break
     case 7:
       take({x:1.6,z:-81.33,cx:-5.45,cz:-87,y:2.26,time:17.19,live:[0,1,2,3],gun:1,torch:true,
         actors:[[-1.1,-90.31,1.16],[.68,-94,1.37],[2.74,-96,1.35],[-3.64,-98,1.5]]})
       break
     case 8:
       take({x:-.43,z:-85.34,cx:-1,cz:-100,y:1.82,time:43.51,live:[0,1,2,3],gun:2,torch:true,
         mutate:d=>{d.final=3;d.sync=38.39},
         actors:[[-1.7,-94.5,.76],[1.21,-96.3,1.1],[-.14,-99,1.04],[2.86,-100.1,1.37],
          [-3.5,-98,.78],[3.87,-103,1.14],[1.32,-105.2,1.56],[-2.6,-103,1.31],[-.97,-110.5,1.53],
          [3.72,-107,1.39],[-3.4,-108,1.54],[-1.64,-100.9,1.18],[2.6,-113.5,1.42]]})
       break
   }
 }
 function advance(n){
   clock=n
   while(n>=starts[part+1])part++
   const u=n-starts[part]
   t=u/60
   if(!u)setup(part)
   let goal=[a,b],shoot=false
   keys.clear()
   switch(part){
     case 0:
       goal=t<.8?[.104*sin(t*2),.094-.091*t]:t<1.47?enemy(0):t<2.28?enemy(1):[.048*sin(t*1.67),-.042]
       if(t<.53)keys.add('KeyW')
       shoot=[57,73,92,107,125].includes(u)
       if(u===138)pressed.add('KeyR')
       break
     case 1:
       if(t<.08)keys.add('KeyD')
       if(u===26){
         if(!lab.state.interact?.includes('Start generator'))throw Error('Missed generator '+lab.state.interact+' '+p.x+' '+p.z)
         pressed.add('KeyE')
       }
       goal=t<2.3?towards(-6.48,8.95,1.31-.17*sin(t*2)):t<4.67?[.95+.14*cos(t*2),.039]:towards(-6.48,8.95,1.4+.13*sin(t*2))
       if(u===361&&field.online!==1)throw Error('Missed switch')
       break
     case 2:
       goal=towards(-28,4,1.37)
       if(t<.486)keys.add('KeyW')
       if(u===121)pressed.add('KeyE')
       if(u===142&&!field.state.assisted)throw Error('Missed distress call '+lab.state.interact+' '+p.x+' '+p.z)
       break
     case 3:
       goal=towards(-57.4-1.5*Math.max(0,2.29-t)**2,89.53,.9)
       if(t>2.78)keys.add('KeyW')
       break
     case 4:
       goal=t<1.96?towards(90,-21,.6):towards(88.3,-25.6,1.82)
       if(t<.42)keys.add('KeyW')
       if(u===82)pressed.add('KeyE')
       if(u===100&&!field.state.vaults[2].opened)throw Error('Missed hospital cache '+lab.state.interact+' '+p.x+' '+p.z)
       break
     case 5:
       if(u===83)field.radio.input('KeyD')
       if(u===119)field.radio.input('Enter')
       if(u===166&&!field.state.shelters[0].builds[0])throw Error('Missed circuit upgrade')
       return
     case 6:
       goal=towards(-26.86,-22.22+.38*sin(t*2),1.05+.15*sin(t*1.8))
       if(t<.22)keys.add('KeyW')
       break
     case 7:
       goal=t<.52?towards(-5.45,-87,1.86):t<1.4?enemy(0):t<2.07?enemy(1):[.24+.13*sin(t*2),-.015]
       shoot=u===58||u===111
       if(u===120)pressed.add('KeyR')
       break
     case 8:
       goal=t<1.12?enemy(0):t<1.76?enemy(1):t<2.67?enemy(2):t<4.69?[-.061*cos(t*3),.005]:enemy(3)
       shoot=u>=31&&u<57||u>=72&&u<98||u>=112&&u<148||u>286
       if(u===155)pressed.add('KeyR')
       if(t<1.53)lab.setAim(t>.38)
       if(u===93)lab.setAim(false)
       break
   }
   const dx=Math.atan2(sin(goal[0]-a),cos(goal[0]-a))
   a+=dx*.153;b+=(goal[1]-b)*.16
   look(a,b)
   trigger(shoot)
   tick(1/60)
 }

 function overlay(){
   const gold='#ffb344',paper='#fff3df',mint='#91efca'
   const [place,headline,caption]=titles[part]
   const line=(s,x,y,font,color=paper,align='left')=>{
     g.fillStyle=color;g.textAlign=align;g.font=font;g.fillText(s,x,y)
   }
   g.drawImage(canvas,0,0,1280,720)
   const shade=g.createLinearGradient(0,0,0,720)
   shade.addColorStop(0,'#040a0bd4');shade.addColorStop(.17,'#03060600')
   shade.addColorStop(.61,'#00000000');shade.addColorStop(1,'#020706ef')
   g.fillStyle=shade;g.fillRect(0,0,1280,720)
   g.save()
   line('AFTERLIGHT',49,57,'26px Anton')
   line('1.7    /    BLACKOUT',190,54,'500 15px "IBM Plex Mono"',gold)
   line(place+'    /    '+lab.climate.clock,1231,54,'500 15px "IBM Plex Mono"',paper,'right')
   g.fillStyle='#e4efea38';g.fillRect(49,79,1182,2)
   g.fillStyle=gold;g.fillRect(49,79,1182*clock/(36*60),2)
   g.translate(0,Math.pow(Math.max(0,1-t*2.6),3)*27)
   const label=part===1?(field.online?'01    /    ONLINE':'01    /    STARTING'):part===2&&field.state.assisted?'91.3 FM    /    RESCUED':
    part===4&&field.state.vaults[2].opened?'EQUIPMENT    /    RECOVERED':part===8?'FINAL SURGE    /    '+Math.ceil(45-field.state.sync)+' SEC':
     ['GREYHAVEN    /    OREGON','','91.3 FM    /    SURVIVOR','91.3 FM    /    EMERGENCY','HOSPITAL    /    HIGH RISK','','SAFEHOUSE    /    ONLINE','04    /    PINE WATCH'][part]
   const online=label.includes('ONLINE')||label.includes('RESCUED')||label.includes('RECOVERED')
   line(label,49,571,'500 16px "IBM Plex Mono"',online?mint:gold)
   line(headline,47,637,'58px Anton')
   line(caption,49,674,'600 24px "Barlow Condensed"',paper)
   g.restore()
   const {index,mag,loading}=lab.state
   if([0,7,8].includes(part)){
     line(loading?'RELOADING':['V09 VALE','ROOK 12','NYX 4'][index],1231,621,'500 16px "IBM Plex Mono"',gold,'right')
     line(String(mag[index]).padStart(2,'0'),1231,675,'46px Anton',paper,'right')
     g.save();g.translate(640,360)
     const gap=parseFloat(document.querySelector('#crosshair').style.getPropertyValue('--gap'))||8
     g.fillStyle=paper;g.beginPath();g.arc(0,0,1.5,0,PI*2);g.fill()
     for(let j=0;j<4;j++){g.fillRect(-1,gap,2,6);g.rotate(PI*.5)}
     const hit=document.querySelector('#hit')
     if(+hit.style.opacity>0){
       g.globalAlpha=+hit.style.opacity
       for(const path of hit.querySelectorAll('path')){
         const style=getComputedStyle(path)
         if(style.display==='none')continue
         g.strokeStyle=style.stroke;g.lineWidth=parseFloat(style.strokeWidth)
         g.stroke(new Path2D(path.getAttribute('d')))
       }
     }
     g.restore()
   }
 }
 let last=-1
 window.sample=(frame,show)=>{
   advance(frame*2);advance(frame*2+1)
   if(show){
     if(part===5)return 'panel'+(t<83/60?0:t<119/60?1:2)
     draw(oldPart===part?(frame-last)/30:1/30)
     oldPart=part;last=frame
     overlay()
     if(lab.renderer.getContext().getError())throw Error('WebGL error in shot '+part)
     return output.toDataURL('image/jpeg',.955).split(',')[1]
   }
 }
})
const start=Date.now(),panels={}
for(let i=0;i<seconds*fps;i++){
 const show=process.env.LOGIC_ONLY==='1'?false:!draft||i%10===0
 const data=await page.evaluate(([i,show])=>sample(i,show),[i,show])
 if(data){
   const img=data.startsWith('panel')?panels[data]||=await page.screenshot({type:'jpeg',quality:96}):Buffer.from(data,'base64')
   fs.writeFileSync(out+'/'+String(i).padStart(4,'0')+'.jpg',img)
 }
 if(i%30===0)console.log(i,((Date.now()-start)/1000).toFixed(1))
}
const log=await page.evaluate(()=>events)
fs.writeFileSync(out+'/events.json',JSON.stringify(log))
fs.writeFileSync(out+'/timeline.json',JSON.stringify({fps,seconds}))
for(const action of ['shot','reload'])for(let i=0;i<3;i++)
 assert.ok(log.some(e=>e[2]===action&&e[3]===i),'Missing '+action+' on '+i)
for(const cue of ['radio','grid','cache','upgrade'])assert.ok(log.some(e=>e[2]===cue),'Missing '+cue)
assert.ok(log.some(e=>e[1]==='generator'&&e[2]>.1))
assert.deepEqual(errors,[])
console.log(log.filter(e=>e[1]==='play').map(e=>[e[0].toFixed(2),e[2],e[3]].join(' ')).join('\n'))
}finally{await browser.close()}
