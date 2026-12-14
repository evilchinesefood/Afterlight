import {expedition} from './expedition'
import {addResource} from './grid.js'
import {weapons,ammoScale,ammoRewards,readKits,configure,customize,ranks} from './arsenal.js'
import {armory} from './armory.js'
import {pairTimes,pairStart,rookDuration,cancelTime,inspectTime} from './timing.js'
import {broadcast} from './broadcast'
import {pickupSigns} from './pickup-signs'
import {makeDrop} from './drops'
import {writeSlot,record} from './saves'
import {vehicles} from './drive'
import {survival} from './survival'
import {climateAt,thresholds} from './night'
import {districtMap} from './map'
import * as T from 'three'
import {createWorld} from './world'
import {display,loadNormals} from './render'
import {loadCast} from './character-library.js'
import {makeHorde} from './horde'
import {effects} from './effects'
import {caches} from './caches.js'
const V=T.Vector3, {damp,clamp}=T.MathUtils, PI=Math.PI,rand=Math.random
const $=id=>document.getElementById(id)
const welcome='U   Armory    ·    M   Map    ·    E   Search    ·    J   Radio'
const impactResult=['','hit','critical','kill','critical-kill']
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
function text(id,v){const el=$(id);if(el.textContent!==String(v))el.textContent=v}
const meters=(x,z,p)=>Math.hypot(x-p.x,z-p.z)
function compass(){
 // The overlapping ends keep the one moving strip continuous across north.
 const strip=document.createElement('div')
 strip.style.cssText='position:absolute;inset:0;will-change:transform'
 $('bearing').append(strip)
 for(let i=-9;i<=57;i++){
  const b=document.createElement('b')
  b.textContent=i%6?'':['N','NE','E','SE','S','SW','W','NW'][(i/6+8)%8]
  b.style.left=50+i*PI/24*50+'%'
  strip.append(b)
 }
 const markers=[0,1].map(()=>{let el=document.createElement('span');$('waypoints').append(el);return el})
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 let heading
 return function update(yaw,p,items,fov){
  if(heading!==yaw){
    heading=yaw
    const offset=((yaw%(2*PI))-2*PI)%(2*PI)
    strip.style.transform='translateX('+offset*50+'%)'
  }
  const halfWidth=Math.tan(fov*PI/360)*innerWidth/innerHeight
  markers.forEach((el,i)=>{
    const item=items[i]
    if(!item||item.d<2.45){if(!el.hidden)el.hidden=true;return}
    if(el.hidden)el.hidden=false
    const a=wrap(Math.atan2(item.x-p.x,p.z-item.z)+yaw)
    const left=a>PI/2?150:a<-PI/2?-50:50+50*Math.tan(a)/halfWidth
    el.classList.toggle('side',left<4||left>96)
    const top=el.className?36+i*9:38-Math.min(8,70/item.d)
    el.style.transform='translate('+clamp(left,4,96)+'vw,'+top+'vh) translate(-50%,-50%)'
    const label=Math.ceil(item.d)+' m'
    if(el.textContent!==label)el.textContent=label
  })
 }
}
export async function createGame(opts,audio,end,profiling=false){
 const {camera,scene,renderer,render,tracers,presentation,cpuReady}=display($('world'),opts)
 if(window.packedTextures)T.DefaultLoadingManager.setURLModifier(url=>window.packedTextures[url]||url)
 const ready=new Promise(resolve=>{T.DefaultLoadingManager.onLoad=resolve})
 const castReady=loadCast()
 const ctx=createWorld(scene),fx=effects(ctx),loot=caches(ctx),bear=compass(),map=districtMap(ctx,loot.items)
 const climate=ctx.climate=climateAt(0),doors=thresholds(ctx)
 const supplies=survival(ctx),allItems=[...loot.items,...supplies.items]
 let battery,boards,anchor,sneak=0,crouched=false,reach=0
 const vital=()=>({charge:battery,life,packs,boards,stamina})
 function manage(action){
   const s=vital(),out=action(s)
   battery=s.charge;life=s.life;packs=s.packs;boards=s.boards
   return out
 }
 function bagKey(code){
   if(code==='KeyI'){
     mapping=false;clearInput();drive.stopSound();supplies.toggle(!supplies.open,vital())
     return true
   }
   if(!supplies.open)return false
   manage(s=>supplies.input(code,s));return true
 }
 function sleep(){
   if(!supplies.rest){tell('Rest at a green safehouse marker');return}
   if(siege>=0||field.surge||nearest<6){tell('Cannot rest  ·  Danger nearby');return}
   if(climate.hour>6&&climate.hour<17){tell('Rest after 17:00');return}
   if(!ctx.barricades.some(b=>b.distanceToPoint(p)<20)){tell('Barricade a safehouse door first');return}
   if(!supplies.bag.food){tell('Need one ration to rest');return}
   supplies.bag.food--;supplies.bag.used--;supplies.bag.hunger=Math.min(100,supplies.bag.hunger+25)
   time+=((6.75-climate.hour+24)%24)*20;updateClimate()
   life=Math.min(100,life+45);stamina=100;torch=false;noise=90
   renderer.shadowMap.needsUpdate=true;audio.play('heal');tell('Dawn  ·  Rested and recovered',4)
 }
 const p=camera.position,dir=new V(),v=new V(),up=new V(0,1,0)
 let time,life,packs,fuses,kills,siege,noise,stamina,broken,walk,aim,run,sway,recoil,hurt,invuln,hit,lockout
 let holster=0,nextGun=0,fireId=0,foot=1,indoor=false,airborne=false,buffered=0
 let bloom=0,presentedShot=0,burst=0,softShot=false
 let arms,kits,pin=-1
 const currentFov=()=>72-arms[index].zoom*aim
 let inspect=0,loadStart=0,returning=0,dry=0
 let jumpBuffer=0,reloadBuffer=0,landed=-1
 let index,mag,reserve,owned,loading,cool,swap,kick,flash,heal,shove,torch
 let yaw,pitch,lookX,lookY,step,jump,velocity,interact,note,notice,nearest,win
 let mapping=false,active=false,firing=false,click=false,scope=false,last=0,frames=0,elapsed=0,fps=0,request
 const keys=new Set(),pressed=new Set()
 function clearInput(){
   keys.clear();pressed.clear()
   firing=click=scope=false;inspect=0
   lookX=lookY=buffered=burst=jumpBuffer=reloadBuffer=0
 }
 function trigger(down){
   // A down/up pair can arrive between consecutive animation frames.
   if(down&&!firing)click=true
   firing=down
 }
 function tell(s,duration=1.8){note=s;notice=duration}
 function damage(amount){
  if(invuln>0)return
  life=Math.max(0,life-field.injured(amount));hurt=1;invuln=.42;audio.play('hurt')
 }
 function pan(pos){
   const dx=pos.x-p.x,dz=pos.z-p.z
   return .83*(Math.cos(yaw)*dx-Math.sin(yaw)*dz)/Math.max(.1,Math.hypot(dx,dz))
 }
 function surface(pos){
   if(supplies.indoors(pos)||ctx.sites.some(a=>Math.abs(a.x-pos.x)<9.5&&Math.abs(a.z-pos.z)<10))return 2
   if(Math.abs(pos.z-88)<9||pos.x>72&&pos.x<149&&Math.abs(pos.z)<40)return 0
   if(Math.max(Math.abs(pos.x),Math.abs(pos.z))<=72||Math.abs(pos.x)<5.5)return 0
   return Math.sin(.6*pos.x)+Math.cos(.7*pos.z)>.15?3:1
 }
 function breakPart(b,dmg,point,vec=up){
  if(b.gone)return
  dmg=field.reinforce(b,dmg)
  const destroy=b.hp>0&&(b.hp-=dmg)<=0
  const kind=b.surface||(b.kind==='prop'||b.kind==='relay'?'metal':b.kind==='wall'&&!b.initial?'stone':b.kind)
  fx.burst(point,vec,kind,destroy?b:null,destroy?50:9,b)
  field.remember(b,point,destroy,kind)
  if(destroy){
    broken++;ctx.hide(b);if(b.kind==="barricade")doors.sync()
    if(kind!=='glass')renderer.shadowMap.needsUpdate=true
  }
  audio.play(kind==='door'?'wood':kind==='wall'?'stone':kind,+destroy,pan(point))
 }
 Object.assign(ctx,{player:p,audio,pan,hurt:damage,break:breakPart})
 const drive=ctx.drive=vehicles(ctx)
 await castReady
 const story=broadcast(ctx),drop=makeDrop(ctx)
 const horde=makeHorde(ctx)
 let mode=opts.mode||'extract',endless,isStory,blackout,seed,checkpoint,bestDay,lastSupply
 function restock(quantities){
   for(let i=0;i<reserve.length;i++)reserve[i]+=quantities[i]
 }
 const field=expedition(ctx,supplies,horde,doors,{tell,save,manage,people:()=>isStory?story.people:[],relief(small){
   restock(small?ammoRewards.small:ammoRewards.relief);packs++
   if(!small){boards++;battery=100}
 }})
 // Save files refer to historic breakables by index. Append the new
 // curbside obstacles only once those and the district grid exist.
 ctx.finishStreet(allItems)
 loot.showSigns=pickupSigns(ctx,allItems)
 function updateClimate(){climateAt(time+(blackout?48:0),climate)}
 const findGun=i=>loot.items.filter(a=>a.type===i&&!a.taken).sort((a,b)=>a.d-b.d)[0]
 function target(){
   if(pin>=0&&siege<0&&!field.surge)return findGun(pin)
   const objective=siege<0&&field.target()
   if(objective)return objective
   return endless?drop.target:isStory&&siege<0?story.objective(fuses).target:null
 }
 ctx.mapExtras=api=>{
   const {g,label,rect,X,Z,gold}=api
   field.showMap(api)
   const a=target()
   if(!a)return
   const x=X(a.x),z=Z(a.z)
   g.strokeStyle=gold;g.lineWidth=5;g.beginPath();g.arc(x,z,21,0,2*PI);g.stroke()
   const lx=x+(x<780?88:-88)
   rect(lx,z,142,35,'#141613')
   label(a===drop.target?'RELIEF':(a.name||(typeof a.type==='number'?a.title:null)||('type' in a?'FM 91.3':'Fuel')).toUpperCase(),lx,z,gold,21,'Barlow Condensed',134)
 }
 function answer(code){
   if(!story.active)return
   manage(s=>story.choose(code,s,supplies.bag,tell));clearInput()
   if(story.ending)win=true
   else if(!story.active)save()
 }
 function syncDrops(){
   drop.update(time,climate.day,seed,p,endless)
   if(!endless||lastSupply===climate.day)return
   if(lastSupply){
     for(const item of loot.items)if(item.type==='supply'&&item.d>20)item.taken=false
     tell('Day '+climate.day+'  ·  New relief drop',4)
   }
   lastSupply=climate.day
   bestDay=record(climate.day)
 }
 function snapshot(){
   const edits=[]
   ctx.boxes.forEach((b,i)=>{
     if(b.hp!==b.initial||b.gone!==(b.kind==='barricade'))edits.push([i,b.hp,b.gone])
   })
   return {version:1,mode,time,day:climate.day,life,stamina,packs,boards,battery,torch,noise,kills,fuses,siege,broken,index,
    ammoScale,mag:[...mag],reserve:[...reserve],owned:[...owned],arsenal:kits.map(k=>({...k})),pin,softShot,p:p.toArray(),yaw,pitch,jump,airborne,velocity,seed,
    blackout:field.snapshot,crouched,sneak,edits,loot:loot.items.map(a=>a.taken),supplies:supplies.snapshot(),story:structuredClone(story.snapshot()),
    drive:drive.snapshot(),horde:horde.snapshot(),drop:drop.snapshot()}
 }
 function save(){
   if(profiling||win||life<=0)return false
   checkpoint=time
   return writeSlot(mode,snapshot())
 }
 function restore(data){
   reset(data.mode,true)
   ;({time,life,stamina,packs,boards,battery,torch,noise,kills,fuses,siege,broken,index,
      yaw,pitch,jump,airborne,velocity,seed}=data)
   // 1.6 and 1.7 have three numbered slots and no customization record.
   initArms(data.arsenal)
   // Upgrade older checkpoints once. Missing slots already use the new
   // capacity, and an empty slot must remain empty on resume.
   const scale=data.ammoScale==null?ammoScale:1
   for(let i=0;i<arms.length;i++){
     mag[i]=data.mag[i]==null?arms[i].mag:Math.min(arms[i].mag,data.mag[i]*scale)
     reserve[i]=(data.reserve[i]??0)*scale
     owned[i]=!!data.owned[i]
   }
   softShot=!!data.softShot
   for(const [i,hp,gone] of data.edits){
     const b=ctx.boxes[i]
     if(b.gone!==gone)ctx.hide(b,gone)
     b.hp=hp
   }
   crouched=!!data.crouched;sneak=data.sneak||0
   p.fromArray(data.p);camera.rotation.set(pitch,yaw,0,'YXZ');camera.getWorldDirection(dir)
   loot.items.forEach((a,i)=>a.taken=!!data.loot[i])
   if(Number.isInteger(data.pin)&&!owned[data.pin]&&findGun(data.pin))pin=data.pin
   updateClimate();doors.sync()
   drive.restore(data.drive);supplies.restore(data.supplies);story.restore(structuredClone(data.story))
   if(!horde.restore(data.horde))throw Error('Invalid horde save')
   drop.restore(data.drop);syncDrops();loot.update(time,p)
   field.reset(seed,time,p,data.blackout)
   supplies.tick(p,0,0,climate.day);indoor=surface(p)===2
   checkpoint=time;renderer.shadowMap.needsUpdate=true
   tell('Resumed  ·  Day '+climate.day+'   /   '+climate.clock)
   draw(0)
 }
 function initArms(saved){
  kits=readKits(saved)
  arms=kits.map((kit,i)=>configure(i,kit))
 }
 function reset(nextMode,restoring=false){
  if(typeof nextMode==='string')mode=nextMode
  ctx.mode=mode;endless=mode==='endless';isStory=mode==='story';blackout=mode==='blackout'
  crouched=false;sneak=reach=0
  ctx.people=isStory?story.people:[]
  seed=Math.floor(rand()*2147483647);checkpoint=lastSupply=0;bestDay=record()
  story.reset();drop.reset()
  clearInput()
  p.set(0,1.62,14);camera.rotation.set(0,0,0,'YXZ')
  life=stamina=100;packs=1;fuses=kills=broken=time=0;siege=-1;noise=90
  initArms()
  mag=arms.map(w=>w.mag);reserve=arms.map((_,i)=>i===0?ammoRewards.start:0);owned=arms.map((_,i)=>i===0)
  pin=-1;softShot=false;locker.close(false)
  holster=nextGun=0;foot=1;landed=-1;airborne=indoor=false;swap=1;tracers.reset()
  loadStart=returning=dry=0;audio.cancelReload?.()
  bloom=0;presentedShot=fireId
  index=loading=cool=kick=flash=heal=shove=yaw=pitch=lookX=lookY=step=jump=velocity=0
  walk=aim=run=sway=recoil=hurt=invuln=hit=lockout=0
  mapping=torch=win=false;interact=null;nearest=100
  ctx.resetWorld();drive.reset();doors.reset();supplies.reset();battery=100;boards=2;anchor=null;ctx.sheltered=ctx.indoor=false;updateClimate();fx.reset();loot.reset();if(!restoring)horde.reset()
  if(!restoring)field.reset(seed,time,p)
  if(endless||blackout)for(const item of loot.items)if(['fuse','relay'].includes(item.type))item.taken=true
  syncDrops()
  if(isStory||blackout){yaw=isStory?PI:.9;camera.rotation.set(0,yaw,0,'YXZ');camera.getWorldDirection(dir)}
  loot.update(time,p)
  renderer.shadowMap.needsUpdate=true
  tell(blackout?'E   Start generator   ·   U   Armory   ·   J   Field radio':welcome,6)
 }
 const inWoods=()=>Math.max(Math.abs(p.x),Math.abs(p.z))>72
 function zone(){
  if(supplies.site)return supplies.site.name
  if(Math.abs(p.z-88)<10)return 'South highway'
  if(p.x>72&&p.x<149&&Math.abs(p.z)<40)return ctx.sites.find(a=>Math.abs(a.x-p.x)<9.5&&Math.abs(a.z-p.z)<10)?.name||'East district'
  if(inWoods())return meters(14,-105,p)<19?'North relay':'Greyhaven forest'
  let inside=ctx.sites.find(a=>Math.abs(a.x-p.x)<9.5&&Math.abs(a.z-p.z)<10)
  return inside?.name||(Math.abs(p.x)<8?'Main Street':p.z<0?'North district':'South district')
 }
 function armoryState(){
  const id=ctx.havens.indexOf(supplies.site)
  return {kits,arms,mag,reserve,owned,pin,index:holster?nextGun:index,bag:supplies.bag,
    bench:id>=0&&field.state.shelters[id].builds[2],site:supplies.site?.name,
    locations:arms.map((w,i)=>{
      if(owned[i])return null
      const a=findGun(i)
      return a?{name:ctx.sites.find(s=>s.x===a.x&&s.z===a.z)?.name||w.place,d:Math.ceil(a.d)}:null
    })}
 }
 const locker=armory({
  presentation,state:armoryState,
  install(i,slot,id){
    const error=customize(armoryState(),i,slot,id)
    if(error)return error
    lastWeapon=-1
    if(i===index&&loading&&slot==='core'){
      audio.cancelReload?.();loading=loadStart=returning=0
    }
    audio.play('tune')
    return save()?'':'Fitted  ·  Storage unavailable'
  },
  use(i){
    if(!owned[i]){
      pin=pin===i?-1:i
      tell(pin<0?'Tracking off':'Follow the marker  ·  '+arms[i].name+'   /   M   Map',3)
      save()
    }else{
      if(heal){tell('Finish healing first');return}
      if(holster)nextGun=i
      else change(i)
    }
  },
  resume(){
    clearInput();last=performance.now()
    if(active&&!document.pointerLockElement)$('world').requestPointerLock?.()?.catch(()=>{})
  }
 })
 function enterArmory(){
   if(ctx.driving){tell('Leave the truck to open the armory');return}
   clearInput();mapping=false
   game.locked=false
   if(document.pointerLockElement)document.exitPointerLock?.()
   locker.open()
 }
 function change(i){
  if(i===index||heal)return
  if(!owned[i]){tell('U   Track '+arms[i].name+'  ·  '+weapons[i].place);return}
  if(holster){nextGun=i;return}
  if(loading)audio.cancelReload?.()
  loadStart=returning=inspect=dry=0
  nextGun=i;holster=.001;swap=kick=loading=buffered=burst=reloadBuffer=bloom=0;cool=.54;audio.play('switch',index)
 }
 function reload(){
  if(loading||holster||swap||heal||shove||mag[index]===arms[index].mag)return
  if(!reserve[index]){tell('Out of ammo  ·  Search for supplies');return}
  loadStart=index===1?pairStart(arms[index].mag-mag[index],reserve[index],arms[index].groupSize):0
  burst=returning=inspect=0
  loading=(loadStart+.001)/arms[index].load
  audio.play('reload',index,0,loadStart)
 }
 function take(item){
   if(supplies.items.includes(item)){tell(manage(s=>supplies.take(item,s)));if(item.taken)field.scavenge(item.type);return}
   const t=item.type
   if(t==='relay'){
    if(isStory&&story.objective(fuses).index<5){tell(story.objective(fuses).title);return}
    if(fuses<2){tell('Two radio fuses needed');return}
    siege=45;audio.play('beacon');tell('Signal sent  ·  Stay within 18 m of the relay',4)
    restock(ammoRewards.relay);packs++
   }else{
    let msg=''
    if(t==='fuse'){fuses++;if(fuses>=2)for(const cache of loot.items)if(cache.type==='fuse')cache.taken=true;msg=fuses===2&&isStory?story.objective(fuses).title:fuses===2?'Fuses ready  ·  Reach the northern relay':'Radio fuse recovered'}
    if(t==='med'){packs+=2;msg='+2 medkits'}
    if(typeof t==='number'){
      const scrap=addResource(supplies.bag,'scrap',owned[t]?1:2)
      owned[t]=true;reserve[t]+=arms[t].pack;change(t)
      if(pin===t)pin=-1
      msg=arms[t].name+'  +  Ammo'+(scrap?'  +  '+scrap+' scrap':'')+'  ·  U   Customize'
    }
    if(t==='supply'){restock(ammoRewards.supply);packs++;battery=100;boards++;msg='Ammo  +  Medkit  +  Charge  +  Boards'}
    if(t==='fuse'||t==='med')reserve[0]+=ammoRewards.bonus
    field.scavenge(t)
    tell(t==='supply'?'Ammo, medicine, boards  ·  +1 fuel':msg);audio.play('pickup')
   }
   item.taken=true
 }
 function actions(carry){
   interact=null
   if(pressed.has('KeyK'))tell(save()?'Progress saved':'Cannot save  ·  Check browser storage')
   if(pressed.has('KeyY')){field.signal();if(field.state.tracking==='call')pin=-1}
   if(pressed.has('KeyV')){
    const facing=drive.toggle(p,yaw)
    if(facing!=null){
     yaw=facing;pitch=ctx.driving?-.135:0;torch=false;airborne=false
     crouched=false;sneak=reach=0
     velocity=jump=aim=run=walk=0;camera.rotation.set(pitch,yaw,0,'YXZ');camera.getWorldDirection(dir)
     clearInput()
     tell(ctx.driving?'W S   Drive   ·   A D   Turn   ·   Space   Brake':'On foot')
     return
    }else tell(ctx.driving?'No room to exit':'Move closer to a utility truck')
   }
   if(ctx.driving){
     if(pressed.has('KeyM'))mapping=!mapping
     pressed.clear();click=firing=scope=false;return
   }
   if(pressed.has('KeyC'))crouched=!crouched
   if(pressed.has('KeyL')){field.noiseLure(dir);reach=1}
   // Keep proximity pickup, but give the object under the reticle priority
   // when two supplies, or a station and a supply, overlap.
   function score(a,d){
     const dx=a.x-p.x,dz=a.z-p.z
     const alignment=(dir.x*dx+dir.z*dz)/Math.max(.001,Math.hypot(dx,dz)*Math.hypot(dir.x,dir.z))
     return d-(alignment>.92?1.5+.8*alignment:Math.max(0,alignment)*.6)
   }
   let best=Infinity
   for(const a of allItems){
    if(a.taken||a.d>2.35)continue
    const priority=score(a,a.d)-(loot.items.includes(a)?.34:0)
    if(priority>=best)continue
    v.set(a.x,1,a.z).sub(p)
    const limit=v.length()-.3
    const obstruction=ctx.ray(p,v.normalize(),limit)
    if(obstruction&&obstruction.box.kind!=='relay')continue
    best=priority;interact={label:a.title,use:()=>take(a)}
   }
   const b=!interact&&ctx.ray(p,dir,2.55)?.box
   if(b?.kind==='door')interact={label:'Open door',use:()=>{
     ctx.hide(b);renderer.shadowMap.needsUpdate=true;audio.play('wood',0,pan(b.min))
   }}
   if(drop.target?.d<2.35)interact={label:drop.target.title,use(){
     if(!drop.take())return
     restock(ammoRewards.relief);boards+=2;packs++;battery=100
     const bag=supplies.bag
     bag.hunger=100
     const n=Math.min(2,bag.capacity-bag.used);bag.food+=n;bag.used+=n
     tell('Relief  ·  Ammo, charge, food and medicine',3);audio.play('pickup')
   }}
   if(!interact||best!==Infinity){
     const other=field.prompt()
     if(other){
       const a=other.source
       if(!interact||score(a,meters(a.x,a.z,p))<best)interact=other
     }
   }
   if(isStory)interact=story.prompt(p,dir,fuses)||interact
   if(pressed.has('KeyE')&&interact){reach=1;interact.use();interact=null}
   if(story.active){mapping=false;clearInput();return}
   if(pressed.has('KeyQ'))tell(manage(s=>supplies.use(0,s)))
   if(pressed.has('KeyG'))sleep()
   if(pressed.has('KeyM'))mapping=!mapping
   if(pressed.has('KeyT')){
    if(!field.lightUse())tell('Lamp broken  ·  Repair at a workbench')
    else if(battery>0)torch=!torch
    else tell('Flashlight empty  ·  Search supplies')
   }
   anchor=doors.nearby(p,dir)
   if(pressed.has('KeyB')){
    if(!anchor)tell('Face a doorway to barricade it')
    else if(!anchor.b.gone){
     doors.change(anchor,false);boards++;tell('Boards recovered')
    }else if(!boards)tell('Need boards  ·  Search supplies')
    else if(anchor.b.distanceToPoint(p)<.36)tell('Step back from the doorway')
    else{
     boards--;doors.change(anchor,true);renderer.shadowMap.needsUpdate=true
     interact=null;tell('Barricade installed  ·  B to remove')
    }
   }
   if(pressed.has('KeyH')&&!burst&&!heal&&!loading&&!holster&&!swap&&!shove&&life<100){
     if(!packs)tell('No medkits')
     else {heal=1;packs--;life=Math.min(life+55,100);audio.play('heal');tell('Wound treated')}
   }
   for(let i=0;i<arms.length;i++)if(pressed.has('Digit'+(i+1)))change(i)
   if(pressed.has('KeyR')){reloadBuffer=.13;buffered=0}
   if(click){buffered=.13;reloadBuffer=0}
   // A Rook top-up can be cut short. Ease the hands home, retain only
   // the pairs already collected and preserve the initiating click.
   if(index===1&&loading&&!returning&&buffered>0&&mag[index]&&cool<=.13){
     audio.cancelReload?.()
     returning=cancelTime;buffered=.16
   }
   if(reloadBuffer>0&&!holster&&!swap&&!heal&&!shove){
     reloadBuffer=0;reload()
   }
   if(pressed.has('KeyF')&&!shove&&!heal&&!holster&&!swap){
    if(loading)audio.cancelReload?.()
    burst=returning=loadStart=0;shove=1;loading=0;cool=.48;audio.play('shove')
    field.shove();shoot(true)
   }else if((buffered>0||(burst>0||firing&&arms[index].auto&&(mag[index]||reserve[index])))&&cool<=0&&!loading&&!holster&&!swap&&!heal&&!shove){
    buffered=0
    if(mag[index]>0){
      if(arms[index].burst&&!burst)burst=Math.min(arms[index].burst,mag[index])
      shoot(false,carry)
    }
    else{dry=1;audio.play('empty',index);cool=.3;if(reserve[index])reload()}
   }
   if(firing||burst||click||scope||loading||shove||heal||holster||swap||run>.1||cool>0||ctx.driving)inspect=0
   else if(pressed.has('KeyX')){
     inspect=inspect?0:inspectTime
     if(inspect)audio.play('inspect',index)
   }
   if(note===welcome&&(inspect||click||scope||shove||loading))notice=0
   click=false;pressed.clear()
 }
 const ray=new T.Ray(),point=new V(),vector=new V()
 let contactId=0
 function spreadFor(){
   const gun=arms[index]
   return gun.spread*(gun.steady+bloom*.85)*(1-aim*(index===1?.24:.78))*(1+run)
 }
 function hitInfected(z,dir,at,damage,head,gun,first){
   z.damage(damage,dir,at)
   fx.burst(at,dir,'blood',null,head?16:9)
   const killed=z.hp<=0
   if(killed){
     kills++;field.defeated(z);audio.play('kill',1,pan(at))
     if(gun?.leech)life=Math.min(100,life+gun.leech)
   }else if(first)audio.play('hit',1,pan(at))
   return (killed?3:1)+Number(head&&!!gun)
 }
 const arcFrom=new V(),arcTo=new V(),arcDir=new V(),arcTest=new V(),struck=new Set()
 function arc(first,gun,score){
   struck.clear();struck.add(first);arcFrom.copy(point)
   for(let jump=1;jump<=gun.chain;jump++){
     let next,nearest=6
     for(const z of horde.list){
       if(z.hp<=0||struck.has(z))continue
       arcTest.copy(z.root.position);arcTest.y+=z.height*.64
       arcDir.subVectors(arcTest,arcFrom)
       const d=arcDir.length()
       if(d>nearest||d<.001||ctx.ray(arcFrom,arcDir.multiplyScalar(1/d),d))continue
       next=z;nearest=d;arcTo.copy(arcTest)
     }
     if(!next)break
     struck.add(next)
     tracers.spawn(arcTo,index,arcFrom)
     arcDir.subVectors(arcTo,arcFrom).normalize()
     score=Math.max(score,hitInfected(next,arcDir,arcTo,Math.round(gun.damage*.78**jump),false,gun,false))
     arcFrom.copy(arcTo)
   }
   return score
 }
 function shoot(melee,carry=0){
   const gun=arms[index]
   const spread=spreadFor(),pattern=index===1&&!melee,turn=pattern?rand()*2*PI:0
   if(!melee){
    inspect=0;fireId++;mag[index]--
    const delay=burst>0?(--burst?gun.gap:gun.delay-(gun.burst-1)*gun.gap):gun.delay
    cool=Math.max(0,delay-carry)
    // Firing a quiet shot cannot erase a louder recent shot.
    if(!gun.hush||softShot||noise>=2.6){noise=0;softShot=gun.hush}
    flash=kick=1;recoil+=gun.kick
    bloom=Math.min(1,bloom+gun.bloom);audio.play('shot',index,0,+gun.hush)
   }
   let score=0
   contactId++
   for(let i=0;i<(pattern?10:1);i++){
    vector.copy(dir)
    if(!melee&&(!pattern||i>0)){
      // Rook keeps its center point. Distribute the rest across nine
      // equal-area bands and nine sectors to avoid random clumps.
      const d=spread*Math.sqrt(pattern?((i*5)%9+rand())/9:rand())
      const a=pattern?turn+(i-1+rand()*.45)*(2*PI/9):rand()*2*PI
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
     const hit=z.contact(ray,distance,melee?.29:0,contactId)
     if(!hit)continue
     distance=hit.distance;target=z;head=hit.part==='head'
    }
    ray.at(distance,point)
    if(!melee&&i<5)tracers.spawn(point,index)
    if(target){
     score=Math.max(score,hitInfected(target,vector,point,melee?42:gun.damage*(head?3:1),head,melee?null:gun,!score))
     if(!melee&&gun.chain)score=arc(target,gun,score)
    }else if(solid)breakPart(solid.box,melee?36:gun.damage,point,vector)
    else if(distance===floor){
      const kind=[1,3].includes(surface(point))?'dirt':'stone'
      fx.burst(point,vector,kind,null,10)
      if(i<2)audio.play(kind,0,pan(point))
    }
   }
   if(score){hit=.22;text('kills',kills);$('hit').dataset.result=impactResult[score]}
 }
 const held=k=>+(keys.has(k)||pressed.has(k))
 function move(dt){
  if(ctx.driving){
    yaw=drive.update(dt,p,yaw,keys)
    pitch=clamp(pitch,-.6,.47)
    camera.rotation.set(pitch,yaw,0,'YXZ')
    camera.getWorldDirection(dir);indoor=false;anchor=null
    if(drive.speed>3){noise=0;softShot=false}
    return
  }
  yaw+=dt*2*(held('ArrowLeft')-held('ArrowRight'));pitch=clamp(pitch+dt*1.5*(held('ArrowUp')-held('ArrowDown')),-1.45,1.45)
  const x=held('KeyD')-held('KeyA'),z=held('KeyS')-held('KeyW')
  const moving=!!(x||z)
  if(held('ShiftLeft')||held('ShiftRight')||pressed.has('Space'))crouched=false
  sneak=damp(sneak,+crouched,13,dt)
  let fast=moving&&!burst&&!crouched&&(held('ShiftLeft')||held('ShiftRight'))&&!scope&&!firing&&!click&&!buffered&&!lockout&&stamina>0
  if(fast){stamina=Math.max(0,stamina-field.sprintCost()*dt);if(stamina===0)lockout=1}
  else{stamina=Math.min(100,stamina+(supplies.bag.hunger<20?4:10)*dt);if(stamina>21)lockout=0}
  run=damp(run,+fast,10,dt)
  aim=damp(aim,scope&&!loading&&!holster&&!swap&&!shove&&!heal?1:0,arms[index].aimSpeed,dt)
  v.set(x,0,z).normalize().applyAxisAngle(up,yaw).multiplyScalar(dt*(3.85+run*2.82-1.74*aim)*(1-.52*sneak))
  const oldX=p.x,oldZ=p.z
  ctx.move(p,v.x,v.z,.32,jump)
  for(const person of ctx.people){
   const x=p.x-person.x,z=p.z-person.z
   if(x*x+z*z>=.49)continue
   const r=Math.hypot(x,z)||.001
   ctx.move(p,x*(.7-r)/r,z*(.7-r)/r,.32,jump)
  }
  const distance=Math.hypot(p.x-oldX,p.z-oldZ)
  const terrain=surface(p)
  indoor=terrain===2
  if(pressed.has('Space'))jumpBuffer=.12
  if(jumpBuffer>0&&!airborne&&stamina>9){
   jumpBuffer=0;velocity=4.4;stamina-=9;airborne=true;audio.play('jump',terrain)
  }
  jumpBuffer=Math.max(0,jumpBuffer-dt)
  // Semi-open ledges support the feet until the player walks off the edge.
  if(!airborne&&jump>0&&ctx.clear(p.x,p.z,.32,jump-.0001))airborne=true
  if(airborne&&dt){
   // Integrate constant gravity analytically for the same arc at any frame rate.
   const previous=jump
   jump=Math.max(0,jump+dt*(velocity-7*dt))
   velocity-=14*dt
   const overlap=!ctx.clear(p.x,p.z,.32,jump)
   if(overlap&&jump>previous){
    jump=previous;velocity=0
   }else if(overlap||jump===0){
    if(overlap){
     // Find the landing height against the local collision grid.
     let low=jump,high=previous
     for(let i=0;i<12;i++){
      const mid=(low+high)*.5
      if(ctx.clear(p.x,p.z,.32,mid))high=mid
      else low=mid
     }
     jump=high
    }
    airborne=false;velocity=0;landed=time;step=.5;audio.play('land',terrain)
   }
  }
  // Tie strides to actual displacement so the camera and feet stay still
  // when blocked. Camera roll and vertical motion settle while aiming.
  walk=damp(walk,+(!airborne&&distance>0),12,dt)
  if(!airborne&&distance>0){
   const stride=distance/(1.425+run*.24)
   sway+=stride*PI
   step-=stride
   if(step<=0){foot*=-1;audio.play('step',terrain,.14*foot);step+=1}
  }
  const bob=walk*(1-.72*aim)*(1-.53*sneak),u=(time-landed)/.057
  const settle=u<9?.036*u*Math.exp(1-u):0
  p.y=1.62-.536*sneak+jump-Math.cos(sway*2)*.022*bob-settle
  camera.rotation.set(pitch+recoil, yaw+recoil*.11,Math.sin(sway)*bob*.006+hurt*.04,'YXZ')
  camera.getWorldDirection(dir)
 }
 function tick(dt){
   if(story.active||supplies.open||field.radio.active||locker.active)return
   reach=Math.max(0,reach-2*dt)
   time+=dt;noise+=dt;notice-=dt;hit-=dt;invuln-=dt
   // Carry fractional ticks only for an input already waiting for its
   // cooldown. An idle frame or a brand-new click earns no time credit.
   const waiting=buffered>0||burst>0||(firing&&arms[index].auto&&!click)
   const carry=waiting&&cool>0&&!loading&&!holster&&!swap&&!heal&&!shove?Math.max(0,dt-cool):0
   cool=cool<=dt+1e-8?0:cool-dt
   bloom=Math.max(0,bloom-arms[index].recover*dt)
   kick=Math.max(0,kick-dt*4);flash=Math.max(0,flash-dt*14);swap=Math.max(0,swap-dt/.36)
   if(holster){
    holster+=dt/.18
    if(holster>=1){
      // Preserve the leftover part of a long frame during the transition.
      index=nextGun;swap=1-(holster-1)*.18/.36;holster=0
      audio.play('draw',index)
    }
   }
   shove=Math.max(0,shove-dt*1.93);heal=Math.max(0,heal-dt*1.45)
   recoil*=Math.exp(-dt*11);hurt=Math.max(0,hurt-dt*1.7)
   dry=Math.max(0,dry-dt*10)
   inspect=Math.max(0,inspect-dt)
   if(returning){
     returning=Math.max(0,returning-dt)
     if(!returning)loading=loadStart=0
   }else if(loading){
     const before=loading
     loading+=dt/arms[index].load
     if(index===1){
       for(const at of pairTimes){
         if(before*rookDuration>=at||loading*rookDuration<at)continue
         const n=Math.min(arms[1].groupSize,arms[1].mag-mag[1],reserve[1])
         mag[1]+=n;reserve[1]-=n
       }
     }
     if(loading>=1){
       if(index!==1){
         const n=Math.min(arms[index].mag-mag[index],reserve[index])
         mag[index]+=n;reserve[index]-=n
       }
       loading=loadStart=0
     }
   }
   // Let a tap through if its blocker ended on this tick, even if the
   // buffer would expire between the simulation step and presentation.
   if(cool||loading||holster||swap||heal||shove)buffered=Math.max(0,buffered-dt)
   if(holster||swap||heal||shove)reloadBuffer=Math.max(0,reloadBuffer-dt)
   updateClimate()
   move(dt);supplies.tick(p,dt,run,climate.day);ctx.indoor=indoor;loot.update(time,p);syncDrops();actions(carry)
   if(story.active)return
   ctx.sheltered=indoor&&(!!supplies.site||ctx.barricades.some(b=>b.distanceToPoint(p)<12))
   field.step(dt,time,p,dir,{run,walk,sneak,noise,softShot,torch,siege:siege>=0})
   if(field.state.completion)win=true
   if(torch&&!field.lightUse())torch=false
   if(torch){
     battery=Math.max(0,battery-dt*field.lightUse())
     if(!battery){torch=false;tell('Flashlight empty  ·  Search supplies')}
   }
   horde.update(dt,time,p,siege>=0||field.surge,noise)
   nearest=100
   for(let z of horde.list){
    if(z.hp<=0)continue
    const pos=z.root.position,d=meters(pos.x,pos.z,p)
    nearest=Math.min(nearest,d)
    if(!ctx.driving&&d<.7&&d>.001)ctx.move(p,(p.x-pos.x)*(.7-d)/d,(p.z-pos.z)*(.7-d)/d,.32,jump)
   }
   if(siege>=0&&meters(14,-105,p)<=18){
     siege=Math.max(0,siege-dt);if(siege===0){
       if(isStory&&life>0){mapping=false;clearInput();story.finish()}
       else win=true
     }
   }
   fx.tick(dt,p,time)
   const woods=T.MathUtils.smoothstep(Math.max(Math.abs(p.x),Math.abs(p.z)),65,84)
   audio.update(Math.max(siege>=0?.7:0,1-nearest/15),woods,life/100,indoor,climate.rain)
 }
 // The HUD reuses two strips of typeset digits for the whole run.
 $('tens').textContent=$('ones').textContent='0\n1\n2\n3\n4\n5\n6\n7\n8\n9'
 let mapVisible=false,mapStamp=-1,lastWeapon=-1,lastCount=-1,lastCapacity=-1
 function hud(){
  const visible=mapping||keys.has('Tab')
  // The map redraws a million pixels. Refresh only while open, at 20 Hz.
  if(visible!==mapVisible||(visible&&time-mapStamp>=.05)){
   map(p,yaw,fuses,siege,visible)
   mapVisible=visible;mapStamp=time
  }
  const n=mag[index]
  text('mag',String(n).padStart(2,'0'));text('reserve',String(reserve[index]).padStart(2,'0'))
  const canBreak=index===1&&loading&&!returning&&n>0&&cool<=.13
  text('weapon',canBreak?'Reloading  ·  Click to fire':loading?'Reloading':arms[index].name+(kits[index].rank?'  /  '+ranks[kits[index].rank]:''))
  if(index!==lastWeapon||n!==lastCount||arms[index].mag!==lastCapacity){
   lastWeapon=index;lastCount=n;lastCapacity=arms[index].mag
   $('tens').style.transform='translateY(-'+Math.floor(n/10)+'em)'
   $('ones').style.transform='translateY(-'+n%10+'em)'
   $('bullets').style.setProperty('--fill',n/arms[index].mag)
  }
  text('hp',life);$('life').style.width=life+'%';$('energy').style.transform='scaleX('+(stamina*.01).toFixed(3)+')';text('packs',packs)
  text('kills',kills);text('elapsed',clock(time));text('zone',zone())
  field.hud()
  text('mission',pin>=0&&siege<0&&!field.surge?'Track  ·  '+arms[pin].name+'   /   U   Armory':siege<0&&field.goal()|| (endless?(drop.target?'Reach the relief drop':'Survive  ·  Best day '+bestDay):isStory&&siege<0?story.objective(fuses).title:siege>=0?(meters(14,-105,p)>18?'Return to relay':'Hold the relay  ·  '+clock(Math.ceil(siege))):fuses>=2?'Activate the forest relay':'Find radio fuses  ·  '+fuses+' / 2'))
  text('note',notice>0?note:!n&&!loading?(reserve[index]?'R   Reload':'No ammo  ·  F   Shove'):'')
  if($('use').hidden!==!interact)$('use').hidden=!interact
  if(interact&&$('use').textContent!=='E'+interact.label)$('use').innerHTML='<kbd>E</kbd>'+interact.label
  $('hit').style.opacity=clamp(hit*7,0,1)
  const focused=kits[index].control===3&&aim>.82
  $('crosshair').classList.toggle('focused',focused)
  $('crosshair').style.opacity=inspect?0:focused?.76:(1-aim*(index===2?1:.86)).toFixed(3)
  if(hit>0)$('hit').style.setProperty('--pulse',(hit/.22).toFixed(3))
  const cone=spreadFor()*innerHeight*.5/Math.tan(currentFov()*PI/360)
  $('crosshair').style.setProperty('--gap',(4+Math.min(28,cone*.55)+walk*(1-aim)+kick*(index===1?14:8)).toFixed(2)+'px')
  const bag=supplies.bag
  text('bagstatus','I  Pack '+bag.used+'/'+bag.capacity+'   ·   Q  Food '+Math.ceil(bag.hunger)+'%')
  $('bagstatus').style.color=bag.hunger<20?'#ff7748':''
  text('refuge',supplies.rest?'G   Rest until dawn   /   1 ration':supplies.site?'Safehouse   /   Find the bunks':'')
  text('forecast','Day '+climate.day+'  /  '+climate.clock+'  ·  '+climate.weather)
  text('charge',anchor?(anchor.b.gone?'B   Barricade  ×'+boards:'B   Recover boards   '+Math.ceil(anchor.b.hp/1.4)+'%'):(ctx.sheltered?'Sheltered   /   ':'')+'T   Light '+Math.ceil(battery)+'%')
  $('charge').style.color=(torch||anchor)?'#ffd281':''
  $('hud').classList.toggle('driving',!!ctx.driving)
  text('drivehint',ctx.driving?Math.round(Math.abs(drive.speed))+' KM/H   ·   V  Exit truck':drive.near(p)?'V   Drive truck':'')
  text('fps',opts.showfps?fps+' FPS':'')
  let targets=loot.items.filter(a=>fuses>=2?a.type==='relay'&&(siege<0||a.d>18):a.type==='fuse'&&!a.taken)
  const goal=target()
  if(goal)targets=[{x:goal.x,z:goal.z,d:meters(goal.x,goal.z,p)}]
  else if(endless)targets=[]
  bear(yaw,p,targets.sort((a,b)=>a.d-b.d).slice(0,2-fuses||1),currentFov())
 }
 function draw(dt,rawDt=dt){
  hud()
  story.update(time,p,isStory)
  ctx.updateStreet?.(time,climate,p)
  field.draw(time,p)
  // Present the flash at full strength once, even on multi-step frames.
  const pulse=presentedShot!==fireId&&flash>0?1:flash
  presentedShot=fireId
  render({dt,rawDt,time,loot,climate,sneak,interact:reach,battery,lampStrength:field.lampStrength(),gridStamp:scene.userData.gridStamp,driving:ctx.driving,airborne,landing:clamp(1-(time-landed)*4,0,1),stamina,stride:sway,kit:kits[index],capacity:arms[index].mag,fov:currentFov(),strafe:+keys.has('KeyD')-+keys.has('KeyA'),advancing:+keys.has('KeyW')-+keys.has('KeyS'),index,holster,fireId,ammo:mag[index],reserve:reserve[index],dry,inspect,loadStart,returning,move:walk,run,aim,kick,flash:pulse*(arms[index].hush?.52:1),reload:loading,swap,lookX,lookY,heal,shove,torch,damage:Math.max(hurt,(1-life/26)*.52)})
  lookX=lookY=0
 }
 function loop(now){
   if(!active)return
   if(story.active||supplies.open||field.radio.active||locker.active){last=now;request=requestAnimationFrame(loop);return}
   const raw=Math.max(.001,(now-last)*.001),dt=Math.min(raw,.1)
   last=now;elapsed+=raw;frames++
   if(elapsed>.65){fps=Math.round(frames/elapsed);elapsed=frames=0}
   // Keep gameplay near wall time through short stalls without allowing
   // a single large movement or an unbounded backlog of updates.
   const timer=game.sampler
   timer?.begin()
   const steps=Math.ceil(dt/.034)
   for(let i=0;i<steps&&life>0&&!win;i++){
     ctx.intermediate=i<steps-1
     tick(dt/steps)
   }
   ctx.intermediate=false
   if(time-checkpoint>20&&life>0&&!win&&!save())tell("Cannot save  ·  Check browser storage")
   timer?.render()
   draw(dt,raw)
   timer?.end()
   if(life<=0||win)end(win&&life>0)
   else request=requestAnimationFrame(loop)
 }
 function mouse(e){
  if(!active||story.active||supplies.open||field.radio.active||locker.active)return
  const gain=opts.sens*.000028*(1-.42*aim)*(currentFov()/(72-17*aim))
  lookX+=e.movementX;lookY+=e.movementY
  yaw-=e.movementX*gain;pitch=clamp(pitch-e.movementY*gain,-1.45,1.45)
 }
 if(!profiling){
  document.addEventListener('mousemove',mouse)
  window.addEventListener('keydown',e=>{
   if(active){
    if(story.active){e.preventDefault();if(!e.repeat)answer(e.code);return}
    if(locker.active||e.code==='KeyU'&&!supplies.open&&!field.radio.active){
     e.preventDefault()
     if(e.code==='Tab')return locker.tab(e.shiftKey)
     if(!e.repeat){
       if(locker.active)locker.input(e.code)
       else enterArmory()
     }
     return
    }
    if(field.radio.active||e.code==='KeyJ'&&!supplies.open){
     e.preventDefault()
     if(e.repeat)return
     clearInput();mapping=false;drive.stopSound()
     if(field.radio.active){
       const old=field.state.tracking
       field.radio.input(e.code)
       if(old!==field.state.tracking&&field.state.tracking)pin=-1
     }
     else field.radio.open()
     return
    }
    if((e.code==='KeyI'||supplies.open)){
     e.preventDefault();if(!e.repeat)bagKey(e.code);return
    }
    if(!e.repeat)pressed.add(e.code)
    keys.add(e.code)
    if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
   }
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  $('world').onmousedown=e=>{
    if(!active||story.active||supplies.open||field.radio.active||locker.active)return
    if(!document.pointerLockElement)$('world').requestPointerLock?.()?.catch(()=>{})
    if(e.button===0)trigger(true)
    if(e.button===2)scope=true
  }
  window.addEventListener('mouseup',e=>{if(e.button===0)trigger(false);if(e.button===2)scope=false})
  $('world').oncontextmenu=e=>e.preventDefault()
  $('world').onwheel=e=>{
    if(!active||story.active||supplies.open||field.radio.active||locker.active)return
    for(let i=1;i<=arms.length;i++){let n=(index+i*Math.sign(e.deltaY)+arms.length)%arms.length;if(owned[n]){change(n);break}}
  }
 }
 const game={
  reset,zone,save,restore,get armoryOpen(){return locker.active},get ending(){return blackout&&field.state.completion?['Lights on','All four districts hold. Lights return to Greyhaven.'+(field.state.assisted?' You saved '+field.state.assisted+' survivor'+(field.state.assisted===1?'':'s')+' along the way.':'')]:story.ending},
  stats:()=>clock(time)+' survived  ·  '+kills+' kills  ·  '+ (blackout?field.online+' / 4 circuits':endless?'Day '+climate.day+'  /  Best '+bestDay:fuses+' fuses'),
  start(){if(!time)audio.play('draw',index);active=true;frames=elapsed=0;last=performance.now();request=requestAnimationFrame(loop)},
  pause(){locker.close(false);drive.stopSound();audio.generator?.(0,0);field.radio.close();active=false;mapping=false;supplies.toggle(false);cancelAnimationFrame(request);clearInput()}
 }
 if(opts.quality==='high')loadNormals(scene)
 reset();await Promise.all([ready,audio.ready,cpuReady])
 $('loadtext').textContent='Preparing the district…'
 draw(0)
 // The opt-in test uses the normal game loop without installing player
 // inputs or saving. Its controls stay private to this game instance.
 if(profiling)game.testScene={game,renderer,opts,camera,horde,tick,draw,keys,reset,trigger,change,
   unlock(){owned.fill(true);reserve.fill(99)},look(a,b=0){yaw=a;pitch=b;move(0)},
   get state(){return {life,fireId}}}
 if(import.meta.env.DEV&&location.search.includes('test')){
   window.lab={story,field,armoryState,locker,enterArmory,breakPart,drop,snapshot,restore,answer,game,opts,ctx,audio,renderer,damage,climate,doors,drive,supplies,bagKey,setTime(t){time=t;updateClimate();renderer.shadowMap.needsUpdate=true},
    trigger,unlock(){owned.fill(true);reserve.fill(99)},setAim(on){scope=on},camera,horde,loot,tick,draw,keys,pressed,reset,shoot,change,
    look(a,b=0){yaw=a;pitch=b;move(0)},get state(){return {time,life,kills,packs,battery,boards,torch,crouched,sneak,indoor,loading,swap,holster,fireId,inspect,loadStart,returning,dry,burst,softShot,noise,mag,reserve,owned,index,fuses,broken,siege,win,interact:interact?.label,stats:renderer.info.render}}}
 }
 return game
}
