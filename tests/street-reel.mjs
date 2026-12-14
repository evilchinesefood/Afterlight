// Staged camera moves through the production game. The two interactions
// and Route 8 drive go through the normal input, inventory and movement.
// Record the audio events on simulation time for tests/mix.mjs.
import {enter} from './play.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const env=process.env,dir=env.OUT||'/tmp/afterlight-frames'
const draft=env.DRAFT==='1',width=+(env.W||(draft?800:1920)),seconds=26,fps=30
const {browser,page}=await enter(width,Math.round(width*9/16),'high')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
fs.mkdirSync(dir,{recursive:true})
try{
 await page.waitForLoadState('networkidle')
 await page.evaluate(async()=>{
  const {reset,tick,look,renderer,draw,horde,drive,setTime,audio,keys,pressed,loot,supplies,camera}=lab
  const {sin,cos,atan2,PI}=Math
  const p=camera.position,canvas=renderer.domElement
  const project=camera.updateProjectionMatrix.bind(camera),render=renderer.render.bind(renderer)
  let lens=54
  camera.updateProjectionMatrix=()=>{camera.fov=lens;project()}
  renderer.render=(s,c,...args)=>{
    if(c.isPerspectiveCamera&&c!==camera)return
    render(s,c,...args)
  }
  document.querySelector('#hud').hidden=true
  const film=document.createElement('canvas')
  film.width=canvas.width;film.height=canvas.height
  const g=film.getContext('2d',{alpha:false})
  await Promise.all([document.fonts.load('81px Anton'),document.fonts.load('500 23px "IBM Plex Mono"')])
  let part=-1,clock=0,t=0,record=false,seed=6429
  const events=window.events=[],log=window.actions=[]
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  performance.now=()=>clock*1000/60
  for(const name of ['play','update','generator','cancelReload']){
    const fn=audio[name].bind(audio)
    audio[name]=(...args)=>{
      if(record&&(name!=='update'||clock%4===0))events.push([clock/60,name,...args])
      return fn(...args)
    }
  }
  const seconds=[0,2.7,4.6,6.4,8.2,9.5,11.2,12.7,14.2,15.9,17.6,19.2,21.7,23.3,26]
  const cuts=seconds.map(s=>Math.round(s*60))
  const start=[3,37,17,3,23,29,19,2,12,9,37,16,26,19]
  const shot=[
    [[-.25,1.866,15.595,-.731,1.16,6.428,62],[.22,1.137,12.292,-.761,1.17,6.158,58]],
    [[-2.459,1.083,13.38,-3.547,.76,7.977,40],[-.362,.994,11.146,-3.569,.758,7.856,45]],
    [[-.914,1.093,18.144,3.74,.77,22.736,38],[-1.726,1.23,20.141,3.61,.719,22.634,40]],
    [[2.447,1.462,9.67,6.382,.93,11.68,49],[2.933,1.067,12.549,6.227,.811,13.115,52]],
    [[3.346,.847,13.759,5.07,.108,12.633,41],[4.162,.797,13.043,5.18,.108,12.611,46]],
    [[1.056,1.053,12.94,1.78,.392,11.155,39],[1.567,.778,12.278,1.78,.334,11.155,45]],
    [[-4.237,1.159,14.366,-5.14,.331,12.84,44],[-3.463,.771,13.067,-5.14,.33,12.84,42]],
    [[19.413,1.425,15.897,21.105,1.112,14.889,53],[18.983,1.218,13.758,21.133,1.065,13.228,53]],
    [[-17.817,1.554,-14.238,-14.861,1.12,-13.728,46],[-17.409,1.246,-13.498,-14.723,1.204,-13.858,42]],
    [[84.943,1.175,1.137,84,1.172,-3.796,46],[88.144,1.341,-.161,84.06,1.129,-3.721,44]],
    [[.783,1.255,12.798,-3.082,1.064,17.44,39],[1.379,1.081,14.919,-3.05,1.003,17.461,46]],
    null,
    [[11.34,1.318,89.164,17.519,1.438,82.38,51],[15.195,1.539,90.217,17.871,1.694,82.51,53]],
    [[11.202,1.746,-100.056,14,1.721,-105.06,49],[13.353,1.359,-103.017,14,1.012,-105.01,56]]
  ]
  function stage(i){
    record=false;part=i;keys.clear()
    reset('extract')
    horde.update=()=>{}
    setTime(start[i]-.55)
    for(const a of horde.list){
      a.root.position.set(42,0,-55)
      a.root.visible=false;a.alert=0;a.growl=99
    }
    horde.groundShadows?.()
    if(i===11){
      drive.restore({driver:1,cars:[drive.snapshot().cars[0],{x:2.38,z:88.144,a:-PI/2}]})
      look(-PI/2+.054,-.091)
      keys.add('KeyW')
    }else{
      p.set(...shot[i][0].slice(0,3))
    }
    for(let j=0;j<33;j++)tick(1/60)
    record=true
    if(i===12)events.push([clock/60,'engine',-1])
  }
  function place(f){
    const [a,b]=shot[part]
    const u=.67*f+.33*f*f*(3-2*f)
    const [x,y,z,tx,ty,tz,fov]=a.map((v,k)=>v+u*(b[k]-v))
    p.set(x,y,z)
    look(atan2(x-tx,z-tz),atan2(ty-y,Math.hypot(x-tx,z-tz)))
    p.set(x,y,z)
    lens=fov
  }
  function step(n){
    clock=n
    if(n===cuts[part+1])stage(part+1)
    t=n-cuts[part]
    const f=t/(cuts[part+1]-cuts[part])
    if(part===11){
      lens=78
      // A browser focus change clears the live key set on blur. Supply
      // the held input on every recorded tick, including segment retakes.
      keys.add('KeyW')
      tick(1/60)
      // Turn the lens toward the bus without feeding a second movement
      // update to the driver on the same simulation tick.
      camera.rotation.set(-.078+.01*cos(PI*f),-PI/2+.269*sin(PI*f)-.013,0,'YXZ')
      if(t%3===0)events.push([clock/60,'engine',drive.speed/3.6])
      if(t===149)log.push({part,speed:drive.speed,x:p.x})
      return
    }
    place(f)
    const pickup=part===5&&t===83||part===6&&t===73
    if(pickup)pressed.add('KeyE')
    tick(1/60)
    place(f)
    if(pickup){
      const item=part===5?supplies.items.find(a=>a.type==='pack'):loot.items.find(a=>a.type==='supply'&&a.x===-5.14)
      log.push({part,name:item?.title,found:!!item?.taken})
    }
    if(part===0&&t===52)audio.play('groan',.46,.31)
    if(part===3&&t===36)audio.play('growl',.324,-.55)
    if(part===9&&t===42)audio.play('groan',.34,.431)
    if(part===13&&t===39)audio.play('beacon')
  }
  const captions=['','','','MAIN STREET','','FIELD SUPPLIES','','THE PHARMACY','ORBIT DINER','GREYHAVEN EMERGENCY','','ROUTE 8','','NORTH RELAY']
  function overlay(){
    g.drawImage(canvas,0,0)
    g.save()
    g.scale(film.width/1600,film.height/900)
    const gold='#ffb648',paper='#f7f3e9'
    const fade=(a,b,f)=>Math.max(0,Math.min(1,(f-a)/(b-a)))
    const left=cuts[part+1]-clock
    g.textAlign='left';g.textBaseline='alphabetic'
    if(part===0){
      const alpha=fade(0,22,t)*fade(0,25,left)
      g.globalAlpha=alpha
      const shade=g.createLinearGradient(0,515,0,900)
      shade.addColorStop(0,'#040b0e00');shade.addColorStop(1,'#06090def')
      g.fillStyle=shade;g.fillRect(0,516,1600,384)
      g.translate(64,19*(1-alpha))
      g.fillStyle=gold;g.font='500 22px "IBM Plex Mono"'
      g.fillText('AFTERLIGHT     /     1.10',4,692)
      g.fillStyle=paper;g.font='115px Anton'
      g.fillText('STREET LEVEL',0,824)
    }else if(captions[part]){
      g.globalAlpha=fade(0,11,t)*fade(0,16,left)
      const shade=g.createLinearGradient(0,725,0,900)
      shade.addColorStop(0,'#06101500');shade.addColorStop(1,'#020609ad')
      g.fillStyle=shade;g.fillRect(0,725,1600,175)
      g.translate(57,841)
      g.fillStyle=gold;g.fillRect(0,-21,33,4)
      g.fillStyle=paper;g.font='500 23px "IBM Plex Mono"'
      g.shadowColor='black';g.shadowBlur=7;g.fillText(captions[part],51,0)
    }
    g.restore()
    if(clock<15||clock>=1518){
      g.globalAlpha=clock<15?1-clock/15:(clock-1518)/41
      g.fillStyle='#080e10';g.fillRect(0,0,film.width,film.height);g.globalAlpha=1
    }
  }
  window.sample=(i,render)=>{
    step(i*2);step(i*2+1)
    if(!render)return null
    draw(1/30,0)
    if(renderer.getContext().getError())throw Error('WebGL error at '+i)
    overlay()
    return film.toDataURL('image/jpeg',.962).split(',')[1]
  }
 })
 const start=Date.now()
 for(let i=0;i<fps*seconds;i++){
    const show=(!draft||i%12===4)&&i>=Number(env.FIRST||0)&&i<Number(env.LAST||Infinity)
    const data=await page.evaluate(([i,t])=>sample(i,t),[i,show])
    if(data)fs.writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
    if(i%60===0)console.log('Film frame',i,Math.round((Date.now()-start)/100)/10)
 }
 const {events,actions}=await page.evaluate(()=>({events,actions}))
 fs.writeFileSync(dir+'/events.json',JSON.stringify(events))
 fs.writeFileSync(dir+'/timeline.json',JSON.stringify({seconds,fps,actions},null,2))
 console.log(actions)
 assert.equal(actions.filter(a=>a.found).length,2)
 assert.ok(actions.some(a=>a.x>20&&a.speed>30))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
