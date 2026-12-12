// Capture with 60 Hz game simulation and a fixed 30 Hz film clock.
import fs from 'node:fs'
import {enter} from '../tests/play.mjs'
const draft=!!process.env.DRAFT,out=process.env.OUT||'/tmp/campaign'
const part=Number(process.env.PART??-1)
fs.mkdirSync(out,{recursive:true})
const {browser,page}=await enter(draft?864:1280,draft?486:720,'high')
try{
 await page.addStyleTag({content:'#hud{background:none!important}#hud>:not(#bagUI):not(#fieldJournal){display:none!important} #bagUI,#fieldJournal,#bagUI *,#fieldJournal *{animation:none!important;transition:none!important}'})
 await page.evaluate(async()=>{
  const {audio,horde,ctx,camera,pressed,keys,trigger,tick,draw,reset,look,unlock,change,setTime,bagKey}=lab
  const {sin,cos,PI,atan2,hypot}=Math
  const p=camera.position,canvas=document.getElementById('world')
  await document.fonts.ready
  const events=window.events=[]
  let seed=829,clock=0,mute=false
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(const method of ['play','update']){
   audio[method]=(...args)=>{
    if(mute||method==='update'&&clock%4!==0)return
    events.push([clock/60,method,...args])
   }
  }
  let marks=[],caseX=0,caseZ=0
  function place(x,z,a=0,b=0){
   p.set(x,1.62,z)
   look(a,b)
  }
  function prep(mode,time,x,z,a,b,index=0){
   mute=true
   reset(mode);unlock()
   place(x,z,a,b)
   if(index)change(index)
   for(let i=0;i<42;i++)tick(1/60)
   setTime(time)
   place(x,z,a,b)
   mute=false
  }
  const clear=()=>{
   for(const z of horde.list){z.root.position.set(-140,0,100)}
   mute=true;tick(1/60);mute=false
  }
  const group=(list)=>{
   clear()
   marks=list.map(([type,x,z,v],i)=>{
    const m=horde.spawnVariant(type,x,z,atan2(p.x-x,p.z-z),25)
    m.speed=v;m.growl=.17+i*.61
    return m
   })
  }
  const follow=(i,y)=>{
    const q=marks[i].root.position
    return [atan2(p.x-q.x,p.z-q.z),atan2(y-p.y,hypot(p.x-q.x,p.z-q.z))]
  }
  const ease=v=>(v=Math.max(0,Math.min(1,v)),v*v*(3-2*v))
  let a=0,b=0
  function aim(yaw,pitch,s=.13){
    a+=atan2(sin(yaw-a),cos(yaw-a))*s
    b+=(pitch-b)*s
    look(a,b)
  }
  const coords=[]
  window.coords=coords
  function play(n){
   clock=n
   if(n<240){
    if(!n){
      prep('extract',0,0,17,.075,.115)
      horde.list.forEach((z,i)=>{z.speed*=.42;z.growl=4.45+.6*i})
    }
    const t=n/240
    setTime(2+83*(.5*t+.5*ease(t)))
    place(.28-.46*t,16.3-3.6*t,.073-.112*ease(t),.084-.106*t)
   }else if(n<360){
    const f=n-240
    if(!f){
     prep('extract',90,0,14,0,-.04,1)
     group([['walker',.17,7.85,1.58],['brute',-1.67,6.5,1.25],['stalker',1.8,4.7,1.79],['siren',.8,1,1.22]])
     a=.16;b=-.042;pressed.add('KeyT')
    }
    aim(...follow(f<75?0:1,1.42),.105)
    trigger(f===68)
    if(f===81)keys.add('KeyS')
   }else if(n<480){
    const f=n-360
    if(!f){
     prep('extract',85,-10.63,18,-PI/2,-.04);clear()
     group([['brute',-4.8,18.3,.85]])
     pressed.add('KeyT')
     const d=lab.doors.nearby(p,camera.getWorldDirection(p.clone()))
     if(d)ctx.hide(d.door)
    }
    look(-PI/2+.14*(1-ease(f/50))-.072*ease((f-67)/44),-.067-.089*ease(f/55)+.112*ease((f-62)/45))
    if(f===54)pressed.add('KeyB')
    if(f===87)keys.add('KeyS')
   }else if(n<600){
    const f=n-480
    if(!f){prep('extract',9,0,14,-.31,-.085);clear()}
    const k=ease(f/88)
    place(.02+.78*k,14.88-2.1*k,-.291-.245*k,-.1-.514*k+.13*ease((f-96)/24))
    if(f===95)pressed.add('KeyE')
   }else if(n<720){
    const f=n-600
    if(!f){bagKey('KeyI');bagKey('KeyS');bagKey('KeyS')}
    if(f===26)bagKey('KeyS')
    if(f===60)bagKey('Enter')
    return
   }else if(n<840){
    const f=n-720
    if(!f){
     bagKey('KeyI')
     prep('extract',68,-3.5,-89.6,PI/2,.047);clear()
     pressed.add('KeyT')
    }
    place(-3.5-f*.031,-88.3-f*.012,PI/2-.19+.18*ease(f/120),.057-.081*f/120)
   }else if(n<960){
    const f=n-840
    if(!f){
     prep('endless',25,0,14,0,0);clear()
     const d=lab.drop.target
     caseX=d.x;caseZ=d.z
     coords.push(['drop',caseX,caseZ])
    }
    const r=5.22-f*.024,angle=-.54+.81*f/120
    place(caseX+r*sin(angle),caseZ+r*cos(angle),angle+.03,-.061-f*.00113)
   }else if(n<1110){
    const f=n-960
    if(!f){
      prep('extract',16,32,86.3,PI,0)
      clear();pressed.add('KeyV');tick(1/60)
      keys.add('KeyW')
      mute=true;for(let i=0;i<66;i++)tick(1/60);mute=false
    }else {
      keys.add('KeyW')

    }
   }else if(n<1230){
    const f=n-1110
    if(!f){
      prep('extract',17,90,-6.65,0,.11)
      clear();pressed.add('KeyE')
    }
    if(f===10)keys.add('KeyW')
    look(.018+.328*ease(f/58)-.445*ease((f-52)/70),.145-.242*ease(f/80))
   }else if(n<1440){
    const f=n-1230
    if(!f){
     prep('extract',26,107,2.64,0,-.04,2)
     group([['siren',105.07,-4.1,1.12],['brute',107,-3.57,1.05],['stalker',109.15,-4.7,1.62],['walker',104.5,-9,.97],['walker',110.3,-8,1.43]])
     a=.148;b=-.023
    }
    const target=f<65?1:f<132?2:0
    aim(...follow(target,f<44?1.64:1.37),.093)
    if(f===80)keys.add('KeyS')
    if(f===159)keys.clear()
    trigger(f>=41&&f<69||f>=95&&f<130||f>=166&&f<201)
   }else if(n<1560){
    const f=n-1440
    if(!f){prep('story',35,1,48,PI/2,-.076);clear()}
    const k=.54*f/120+.46*ease(f/120)
    place(1.45-2.68*k,47.72+.16*k,PI/2-.285*ease(f/64)+.285*ease((f-49)/65),-.078-.184*ease((f-53)/62))
   }else if(n<1680){
    if(n===1560){pressed.add('KeyE');tick(1/60)}
    return
   }else if(n<1800){
    const f=n-1680
    if(!f){
      lab.answer('KeyE')
      prep('story',32,89.48,-13.49,-.662,-.076)
      clear()
    }
    if(f<=16){
      place(89.81+f*.014,-13.97-f*.021,-.671-.073*ease(f/16),-.061+.035*ease(f/16))
      if(f===16)pressed.add('KeyE')
    }else return
   }else if(n<2160){
    const f=n-1800
    if(!f){
      lab.answer('Digit3')
      prep('extract',72.16,10,-93.5,-.27,.265)
      clear()
    }
    const t=f/120,orbit=t<=1?t:1+.45*(1-Math.exp(-(t-1)/.45))
    place(11.9-4.2*orbit,-94.6-3.4*orbit,-.19-.541*orbit,.293+.58*ease(t)+.035*Math.max(0,t-1))
   }else return
   tick(1/60)
  }
  window.getFrame=(i,show)=>{
   play(i*2);play(i*2+1)
   if(i%15===0||[287,298,780,860].includes(i))coords.push([i,lab.state.time,p.x,p.z,lab.state.interact,lab.supplies.bag.level,lab.supplies.open,lab.story.active,lab.ctx.barricades.length,lab.drive.speed])
   if(!show)return
   const driving=ctx.driving
   if(i<120||i>=360&&i<480||i>=720)ctx.driving=true
   draw(1/30)
   ctx.driving=driving
   if(lab.supplies.open||lab.story.active)return 'ui'
   return canvas.toDataURL('image/jpeg',.965).split(',')[1]
  }
 })
 const a=Date.now()
 let last=''
 const must=new Set([119,120,145,154,163,179,180,204,209,239,286,295,300,313,330,359,471,479,554,610,672,730,779,780,839,855,860,899,959])
 for(let i=0;i<1080;i++){
  const show=(!draft||i%15===0||must.has(i))&&(part<0||part===Math.floor(i/240))
  let data=await page.evaluate(([i,show])=>getFrame(i,show),[i,show])
  if(data){
    let path=out+'/'+String(i).padStart(4,'0')+'.jpg'
    if(data==='ui'){
     if(!last||i===313||i===330||i===848||i===780||i===300){
      await page.screenshot({path,quality:97})
      last=path
     }else fs.copyFileSync(last,path)
    }else{last='';fs.writeFileSync(path,Buffer.from(data,'base64'))}
   }
   if(i%60===59)console.log('captured',i,((Date.now()-a)/1000).toFixed(1))
 }
 const [log,coords]=await page.evaluate(()=>[events,window.coords])
 fs.writeFileSync(out+'/events.json',JSON.stringify(log))
 fs.writeFileSync(out+'/coords.json',JSON.stringify(coords))
 console.log(log.filter(e=>e[1]==='play').map(e=>[e[0].toFixed(2),e[2]].join(' ')).join(', '))
}finally{await browser.close()}
