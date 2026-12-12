import {districtMap} from './map'
import * as T from 'three'
import {createWorld} from './world'
import {display} from './render'
import {makeHorde} from './horde'
import {effects,caches} from './effects'
const V=T.Vector3, {damp,clamp}=T.MathUtils, PI=Math.PI,rand=Math.random
const $=id=>document.getElementById(id)
const arms=[
 {name:'V09 Vale',mag:12,delay:.235,load:1.50,damage:39,spread:.007,kick:.036},
 {name:'Rook 12',mag:6,delay:.78,load:2.40,damage:24,spread:.079,kick:.082},
 {name:'NYX 4',mag:30,delay:.095,load:1.85,damage:31,spread:.018,kick:.021}
]
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
function text(id,v){const el=$(id);if(el.textContent!==String(v))el.textContent=v}
const meters=(x,z,p)=>Math.hypot(x-p.x,z-p.z)
function compass(){
 const ticks=[]
 for(let i=0;i<48;i++){
  const b=document.createElement('b')
  b.textContent=i%6?'':['N','NE','E','SE','S','SW','W','NW'][i/6]
  $('bearing').append(b);ticks.push(b)
 }
 const markers=[0,1].map(()=>{let el=document.createElement('span');$('waypoints').append(el);return el})
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 return function update(yaw,p,items){
  for(let i=0;i<48;i++){
    let a=wrap(i*PI/24+yaw)
    const el=ticks[i];el.hidden=Math.abs(a)>1.1
    if(!el.hidden)el.style.left=50+a*50+'%'
  }
  markers.forEach((el,i)=>{
    const item=items[i]
    if(!item||item.d<2.45){el.hidden=true;return}
    el.hidden=false
    const a=wrap(Math.atan2(item.x-p.x,p.z-item.z)+yaw)
    const left=a>PI/2?150:a<-PI/2?-50:50+50*Math.tan(a)/(.725*innerWidth/innerHeight)
    el.style.left=clamp(left,4,96)+'%'
    el.className=left<4||left>96?'side':''
    el.style.top=(el.className?36+i*9:38-Math.min(8,70/item.d))+'%'
    const label=Math.ceil(item.d)+' m'
    if(el.textContent!==label)el.textContent=label
  })
 }
}
export async function createGame(opts,audio,end){
 const {camera,scene,renderer,render,tracers}=display($('world'),opts)
 if(window.packedTextures)T.DefaultLoadingManager.setURLModifier(url=>window.packedTextures[url]||url)
 const ready=new Promise(resolve=>{T.DefaultLoadingManager.onLoad=resolve})
 const ctx=createWorld(scene),fx=effects(ctx),loot=caches(ctx),bear=compass(),map=districtMap(ctx,loot.items)
 const p=camera.position,dir=new V(),v=new V(),up=new V(0,1,0)
 let time,life,packs,fuses,kills,siege,noise,stamina,broken,walk,aim,run,sway,recoil,hurt,invuln,hit,lockout
 let holster=0,nextGun=0,fireId=0,foot=1,indoor=false,airborne=false,buffered=0
 let index,mag,reserve,owned,loading,cool,swap,kick,flash,heal,shove,torch
 let yaw,pitch,lookX,lookY,step,jump,velocity,interact,note,notice,nearest,win
 let mapping=false,active=false,firing=false,click=false,scope=false,last=0,frames=0,elapsed=0,fps=0,request
 const keys=new Set(),pressed=new Set()
 function tell(s,duration=1.8){note=s;notice=duration}
 function damage(amount){
  if(invuln>0)return
  life=Math.max(0,life-amount);hurt=1;invuln=.42;audio.play('hurt')
 }
 function pan(pos){
   const dx=pos.x-p.x,dz=pos.z-p.z
   return .83*(Math.cos(yaw)*dx-Math.sin(yaw)*dz)/Math.max(.1,Math.hypot(dx,dz))
 }
 function surface(pos){
   if(ctx.sites.some(a=>Math.abs(a.x-pos.x)<9.5&&Math.abs(a.z-pos.z)<10))return 2
   if(Math.max(Math.abs(pos.x),Math.abs(pos.z))<=72||Math.abs(pos.x)<5.5)return 0
   return Math.sin(.6*pos.x)+Math.cos(.7*pos.z)>.15?3:1
 }
 function breakPart(b,dmg,point,vec=up){
  if(b.gone)return
  const destroy=b.hp>0&&(b.hp-=dmg)<=0
  const kind=b.surface||(b.kind==='prop'||b.kind==='relay'?'metal':b.kind==='wall'&&!b.initial?'stone':b.kind)
  fx.burst(point,vec,kind,destroy?b:null,destroy?50:9,b)
  if(destroy){
    broken++;ctx.hide(b)
    if(kind!=='glass')renderer.shadowMap.needsUpdate=true
  }
  audio.play(kind==='door'?'wood':kind==='wall'?'stone':kind,+destroy,pan(point))
 }
 Object.assign(ctx,{audio,pan,hurt:damage,break:breakPart})
 const horde=makeHorde(ctx)
 function reset(){
  p.set(0,1.62,14);camera.rotation.set(0,0,0,'YXZ')
  life=stamina=100;packs=1;fuses=kills=broken=time=0;siege=-1;noise=90
  mag=[12,6,30];reserve=[48,0,0];owned=[true,false,false]
  holster=nextGun=buffered=0;foot=1;airborne=indoor=false;swap=1;tracers.reset()
  index=loading=cool=kick=flash=heal=shove=yaw=pitch=lookX=lookY=step=jump=velocity=0
  walk=aim=run=sway=recoil=hurt=invuln=hit=lockout=0
  mapping=torch=win=false;interact=null;nearest=100
  ctx.resetWorld();fx.reset();loot.reset();horde.reset()
  renderer.shadowMap.needsUpdate=true
  tell('M   Map    ·    E   Search    ·    F   Shove    ·    P   Pause',5)
 }
 const inWoods=()=>Math.max(Math.abs(p.x),Math.abs(p.z))>72
 function zone(){
  if(inWoods())return meters(14,-105,p)<19?'North relay':'Greyhaven forest'
  let inside=ctx.sites.find(a=>Math.abs(a.x-p.x)<9.5&&Math.abs(a.z-p.z)<10)
  return inside?.name||(Math.abs(p.x)<8?'Main Street':p.z<0?'North district':'South district')
 }
 function change(i){
  if(i===index||holster||heal)return
  if(!owned[i]){tell('Search stores for the '+arms[i].name);return}
  if(loading)audio.cancelReload?.()
  nextGun=i;holster=.001;swap=kick=loading=buffered=0;cool=.54;audio.play('switch',index)
 }
 function reload(){
  if(loading||holster||swap||heal||shove||mag[index]===arms[index].mag)return
  if(!reserve[index]){tell('Out of ammo  ·  Search for supplies');return}
  loading=.001;audio.play('reload',index)
 }
 function take(item){
   const t=item.type
   if(t==='relay'){
    if(fuses<2){tell('Two radio fuses needed');return}
    siege=45;audio.play('beacon');tell('Signal sent  ·  Stay within 18 m of the relay',4)
    reserve[0]+=36;reserve[1]+=12;reserve[2]+=75;packs++
   }else{
    let msg=''
    if(t==='fuse'){fuses++;if(fuses>=2)for(const cache of loot.items)if(cache.type==='fuse')cache.taken=true;msg=fuses===2?'Fuses ready  ·  Reach the northern relay':'Radio fuse recovered'}
    if(t==='med'){packs+=2;msg='+2 medkits'}
    if(typeof t==='number'){owned[t]=true;reserve[t]+=t===1?18:90;change(t);msg=arms[t].name+'  +  Ammo'}
    if(t==='supply'){reserve[0]+=24;reserve[1]+=8;reserve[2]+=45;packs++;msg='Ammo  +  Medkit'}
    if(t==='fuse'||t==='med')reserve[0]+=12
    tell(msg);audio.play('pickup')
   }
   item.taken=true;item.o.visible=false
 }
 function actions(){
   let b=ctx.ray(p,dir,2.55)?.box
   interact=null
   for(const a of loot.items){
    if(a.taken||a.d>2.35)continue
    v.set(a.x,1,a.z).sub(p)
    const obstruction=ctx.ray(p,v.clone().normalize(),v.length()-.3)
    if(obstruction&&obstruction.box.kind!=='relay')continue
    interact={label:a.title,use:()=>take(a)}
   }
   if(!interact&&b?.kind==='door')interact={label:'Open door',use:()=>{
     ctx.hide(b);renderer.shadowMap.needsUpdate=true;audio.play('wood',0,pan(b.min))
   }}
   if(pressed.has('KeyE')&&interact){interact.use();interact=null}
   if(pressed.has('KeyM'))mapping=!mapping
   if(pressed.has('KeyT'))torch=!torch
   if(pressed.has('KeyH')&&!heal&&!loading&&!holster&&!swap&&!shove&&life<100){
     if(!packs)tell('No medkits')
     else {heal=1;packs--;life=Math.min(life+55,100);audio.play('heal');tell('Wound treated')}
   }
   for(let i=0;i<3;i++)if(pressed.has('Digit'+(i+1)))change(i)
   if(pressed.has('KeyR'))reload()
   if(click)buffered=.13
   if(pressed.has('KeyF')&&!shove&&!heal&&!holster&&!swap){
    if(loading)audio.cancelReload?.()
    shove=1;loading=0;cool=.48;audio.play('shove')
    shoot(true)
   }else if((buffered>0||(firing&&index===2))&&cool<=0&&!loading&&!holster&&!swap&&!heal&&!shove){
    buffered=0
    if(mag[index]>0)shoot(false)
    else{audio.play('empty',index);cool=.3;if(reserve[index])reload()}
   }
   click=false;pressed.clear()
 }
 const ball=new T.Sphere(new V(),.3),ray=new T.Ray(),touch=new V(),point=new V(),vector=new V()
 function shoot(melee){
   const gun=arms[index]
   if(!melee){
    fireId++;mag[index]--;cool=gun.delay+Math.max(-.012,cool);noise=0;flash=kick=1;recoil+=gun.kick;audio.play('shot',index)
   }
   let score=0,spread=gun.spread*(1-aim*(index===1?.24:.78))*(1+run)
   for(let i=0;i<(index===1&&!melee?10:1);i++){
    vector.copy(dir)
    if(!melee&&(index!==1||i>0)){
      const d=spread*Math.sqrt(rand()),a=rand()*2*PI
      vector.add(v.set(Math.cos(a)*d,Math.sin(a)*d,0).applyQuaternion(camera.quaternion)).normalize()
    }
    let distance=melee?2.05:78
    const floor=vector.y<-.001?(p.y-.05)/-vector.y:Infinity
    distance=Math.min(distance,floor)
    const solid=ctx.ray(p,vector,distance);if(solid)distance=solid.dist
    ray.set(p,vector)
    let target,head=false
    for(const z of horde.list){
     if(z.hp<=0)continue
     const center=z.root.position
     for(let j=0;j<5;j++){
      ball.center.copy(center);ball.center.y=z.height*[.92,.735,.57,.38,.16][j]
      if(!j){ball.center.z+=Math.cos(z.root.rotation.y)*.16;ball.center.x+=Math.sin(z.root.rotation.y)*.16}
      ball.radius=[.21,.317,.295,.249,.22][j]+(melee?.29:0)
      if(!ray.intersectSphere(ball,touch))continue
      let d=p.distanceTo(touch)
      if(d<distance){distance=d;target=z;head=!j}
     }
    }
    ray.at(distance,point)
    if(!melee&&i<5)tracers.spawn(point,index)
    if(target){
     target.damage(melee?42:gun.damage*(head?3:1),vector)
     fx.burst(point,vector,'blood',null,head?16:9)
     if(target.hp<=0){
       kills++;score=2;audio.play('kill',1,pan(point))
     }else if(!score){score=1;audio.play('hit',1,pan(point))}
    }else if(solid)breakPart(solid.box,melee?36:gun.damage,point,vector)
    else if(distance===floor){
      const kind=[1,3].includes(surface(point))?'dirt':'stone'
      fx.burst(point,vector,kind,null,10)
      if(i<2)audio.play(kind,0,pan(point))
    }
   }
   if(score){hit=.22;text('kills',kills);$('hit').style.color=score===2?'#ff6829':'white'}
 }
 function move(dt){
  const held=k=>+keys.has(k)
  yaw+=dt*2*(held('ArrowLeft')-held('ArrowRight'));pitch=clamp(pitch+dt*1.5*(held('ArrowUp')-held('ArrowDown')),-1.45,1.45)
  const x=held('KeyD')-held('KeyA'),z=held('KeyS')-held('KeyW')
  const moving=!!(x||z)
  let fast=moving&&(held('ShiftLeft')||held('ShiftRight'))&&!scope&&!firing&&!lockout&&stamina>0
  if(fast){stamina=Math.max(0,stamina-13*dt);if(stamina===0)lockout=1}
  else{stamina=Math.min(100,stamina+10*dt);if(stamina>21)lockout=0}
  walk=damp(walk,+moving,12,dt);run=damp(run,+fast,10,dt)
  aim=damp(aim,scope&&!loading&&!holster&&!swap&&!shove&&!heal?1:0,17,dt)
  v.set(x,0,z).normalize().applyAxisAngle(up,yaw).multiplyScalar(dt*(3.85+run*2.82-1.74*aim))
  ctx.move(p,v.x,v.z,.32,jump)
  const terrain=surface(p)
  indoor=terrain===2
  if(pressed.has('Space')&&jump===0&&stamina>9){velocity=4.4;stamina-=9;airborne=true;audio.play('jump',terrain)}
  velocity-=dt*14;jump=Math.max(0,jump+velocity*dt);if(velocity<0&&!ctx.clear(p.x,p.z,.32,jump)){
   for(const b of ctx.boxes)if(!b.gone&&b.max.y<.75&&p.x+.32>b.min.x&&p.x-.32<b.max.x&&p.z+.32>b.min.z&&p.z-.32<b.max.z)jump=Math.max(jump,b.max.y)
   velocity=0
  }
  if(!jump)velocity=0
  if(airborne&&!velocity){airborne=false;step=.18;audio.play('land',terrain)}
  sway+=dt*(9+run*4.6)*walk
  if(moving&&jump===0&&(step-=dt)<=0){foot*=-1;audio.play('step',terrain,.14*foot);step=.37-run*.12}
  p.y=1.62+jump+Math.cos(sway*2)*.027*walk
  camera.rotation.set(pitch+recoil, yaw+recoil*.11,Math.sin(sway)*walk*.009+hurt*.04,'YXZ')
  camera.getWorldDirection(dir)
 }
 function tick(dt){
   time+=dt;noise+=dt;notice-=dt;cool-=dt;hit-=dt;invuln-=dt
   kick=Math.max(0,kick-dt*4);flash=Math.max(0,flash-dt*14);swap=Math.max(0,swap-dt/.36)
   buffered-=dt
   if(holster){
    holster+=dt/.18
    if(holster>=1){
      index=nextGun;swap=1;holster=0
      audio.play('draw',index)
    }
   }
   shove=Math.max(0,shove-dt*1.93);heal=Math.max(0,heal-dt*1.45)
   recoil*=Math.exp(-dt*11);hurt=Math.max(0,hurt-dt*1.7)
   if(loading){
     loading+=dt/arms[index].load
     if(loading>=1){
      let n=Math.min(arms[index].mag-mag[index],reserve[index])
      mag[index]+=n;reserve[index]-=n;loading=0
     }
   }
   move(dt);loot.update(time,p);actions()
   horde.update(dt,time,p,siege>=0,noise)
   nearest=100
   for(let z of horde.list){
    if(z.hp<=0)continue
    const pos=z.root.position,d=meters(pos.x,pos.z,p)
    nearest=Math.min(nearest,d)
    if(d<.7&&d>.001)ctx.move(p,(p.x-pos.x)*(.7-d)/d,(p.z-pos.z)*(.7-d)/d,.32)
   }
   if(siege>=0&&meters(14,-105,p)<=18){
     siege=Math.max(0,siege-dt);if(siege===0)win=true
   }
   fx.tick(dt,p,time)
   const woods=T.MathUtils.smoothstep(Math.max(Math.abs(p.x),Math.abs(p.z)),65,84)
   audio.update(Math.max(siege>=0?.7:0,1-nearest/15),woods,life/100,indoor,T.MathUtils.smoothstep(Math.sin(time*.06-1.45),-.3,.72))
 }
 function hud(){
  map(p,yaw,fuses,siege,mapping||keys.has('Tab'))
  const n=mag[index],amt=100*n/arms[index].mag
  text('mag',String(n).padStart(2,'0'));text('reserve',String(reserve[index]).padStart(2,'0'))
  text('weapon',loading?'Reloading':arms[index].name)
  $('bullets').style.background='linear-gradient(90deg,#ffac30 '+amt+'%,#fff5 '+amt+'%)'
  text('hp',life);$('life').style.width=life+'%';$('energy').style.width=stamina+'%';text('packs',packs)
  text('kills',kills);text('elapsed',clock(time));text('zone',zone())
  text('mission',siege>=0?(meters(14,-105,p)>18?'Return to relay':'Hold the relay  ·  '+clock(Math.ceil(siege))):fuses>=2?'Activate the forest relay':'Find radio fuses  ·  '+fuses+' / 2')
  text('note',notice>0?note:!n&&!loading?(reserve[index]?'R   Reload':'No ammo  ·  F   Shove'):'')
  $('use').hidden=!interact
  if(interact&&$('use').textContent!=='E'+interact.label)$('use').innerHTML='<kbd>E</kbd>'+interact.label
  $('hit').style.opacity=Math.max(hit*7,0);$('crosshair').style.opacity=1-aim*.86
  $('crosshair').style.setProperty('--gap',5+walk*2+kick*12+(index===1?9:0)+'px')
  text('fps',opts.showfps?fps+' FPS':'')
  let targets=loot.items.filter(a=>fuses>=2?a.type==='relay'&&(siege<0||a.d>18):a.type==='fuse'&&!a.taken)
  bear(yaw,p,targets.sort((a,b)=>a.d-b.d).slice(0,2-fuses||1))
 }
 function draw(dt){
  ctx.tickForest(p.x,p.z);hud()
  render({dt,time,index,holster,fireId,move:walk,run,aim,kick,flash,reload:loading,swap,lookX,lookY,heal,shove,torch,damage:Math.max(hurt,(1-life/26)*.52)})
  lookX=lookY=0
 }
 function loop(now){
   if(!active)return
   const raw=Math.max(.001,(now-last)*.001),dt=Math.min(raw,.067)
   last=now;elapsed+=raw;frames++
   if(elapsed>.65){fps=Math.round(frames/elapsed);elapsed=frames=0}
   if(dt>.042){
     const steps=Math.ceil(dt/.035)
     for(let i=0;i<steps;i++)tick(dt/steps)
   }else tick(dt)
   draw(dt)
   if(life<=0||win)end(win&&life>0)
   else request=requestAnimationFrame(loop)
 }
 function mouse(e){
  if(!active)return
  const gain=opts.sens*.000028*(1-.42*aim)
  lookX+=e.movementX;lookY+=e.movementY
  yaw-=e.movementX*gain;pitch=clamp(pitch-e.movementY*gain,-1.45,1.45)
 }
 document.addEventListener('mousemove',mouse)
 window.addEventListener('keydown',e=>{
  if(active){
   if(!e.repeat)pressed.add(e.code)
   keys.add(e.code)
   if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
  }
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 $('world').onmousedown=e=>{
   if(!active)return
   if(!document.pointerLockElement)$('world').requestPointerLock?.()?.catch(()=>{})
   if(e.button===0)click=firing=true
   if(e.button===2)scope=true
 }
 window.addEventListener('mouseup',e=>{if(e.button===0)firing=false;if(e.button===2)scope=false})
 $('world').oncontextmenu=e=>e.preventDefault()
 $('world').onwheel=e=>{
   if(!active)return
   for(let i=1;i<=3;i++){let n=(index+i*Math.sign(e.deltaY)+3)%3;if(owned[n]){change(n);break}}
 }
 const game={
  reset,zone,stats:()=>clock(time)+' survived  ·  '+kills+' kills  ·  '+fuses+' fuses',
  start(){if(!time)audio.play('draw',index);active=true;last=performance.now();request=requestAnimationFrame(loop)},
  pause(){active=false;mapping=false;cancelAnimationFrame(request);keys.clear();pressed.clear();firing=click=scope=false}
 }
 reset();await Promise.all([ready,audio.ready])
 $('loadtext').textContent='Preparing the district…'
 draw(0)
 if(import.meta.env.DEV&&location.search.includes('test')){
   window.lab={game,opts,ctx,audio,renderer,damage,
    trigger(down){click=down&&!firing;firing=down},unlock(){owned.fill(true);reserve.fill(99)},setAim(on){scope=on},camera,horde,loot,tick,draw,keys,pressed,reset,shoot,change,
    look(a,b=0){yaw=a;pitch=b;move(0)},get state(){return {time,life,kills,loading,swap,holster,fireId,mag,reserve,owned,index,fuses,broken,siege,win,interact:interact?.label,stats:renderer.info.render}}}
 }
 return game
}
