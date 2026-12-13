import {Vector3} from 'three'
import {capacity} from './casting.js'
import {fieldRadio} from './radio'
import {cityEquipment} from './utility-art'
import {evidence} from './evidence'
import {
  stations,fuelSites,strongholds,calls,signals,district,rank,points,tiers,gearNames,
  spend,addResource,earnXp,equip,isReady,doorStation,gridSwitch,gridTick,readGrid,
  hash,distance,listenerRadius,advancePack,nextBroadcast,redirect,reserveArmor
} from './grid'

const $=id=>document.getElementById(id)
const put=(id,t)=>{const el=$(id);if(el.textContent!==t)el.textContent=t}
const TAU=Math.PI*2,{sin,cos}=Math
const near=(a,b,r)=>(a.x-b.x)**2+(a.z-b.z)**2<r*r
const clock=s=>Math.max(0,Math.ceil(s))+'s'
const scratch=new Vector3()
const HOLD=45
export function expedition(ctx,supplies,horde,doors,hooks){
 const {audio}=ctx,{tell,save,manage}=hooks,bag=supplies.bag
 const scenery=cityEquipment(ctx,doors),debris=evidence(ctx)
 const senses=ctx.senses={sneak:0,radius:0,lit:false,dx:0,dz:0,packs:[],lure:null}
 let legacyPeople
 let d,p,time,previous,radioText='',showUntil=0,lastHud=0
 let nextHum=0,lastSeen=0,localTime=0,live=0,activeNPC
 const powered=(x,z)=>!!d&&isReady(d.grid[district(x,z)])
 ctx.gridAt=powered
 ctx.powerAt=(x,z)=>powered(x,z)?1.15:1-.94*ctx.climate.outage
 function notify(title,body,seconds=6){
   radioText=title+'\n'+body
   showUntil=time+seconds
 }
 function news(title,body,kind){
   notify(title,body,7.3)
   d.history.unshift({title,body,time})
   if(d.history.length>5)d.history.length=5
   if(kind!=null)audio.play('radio',kind)
 }
 function get(){return {d,p,time}}
 function reward(n){
   if(!earnXp(d,n))return
   notify('Field rank '+rank(d.xp)+'   /   +1 point','J   Skills   ·   Choose an upgrade for this run.',5.5)
   audio.play('rank')
 }
 function nearest(points,ok){
   let best=Infinity,result
   for(let i=0;i<points.length;i++){
     const x=points[i]
     if(!ok(i))continue
     const v=distance(x,p)
     if(v<best){best=v;result=x}
   }
   return result
 }
 const nearestFuel=()=>nearest(fuelSites,i=>!d.fuelTaken[i])
 const nearestVault=()=>nearest(strongholds,i=>!d.vaults[i].opened)
 const nearestGrid=()=>nearest(stations,i=>!isReady(d.grid[i]))
 const goalName=(q)=>q===d.call?calls[q.type]:q?.name||'Fuel'
 function track(key){
   d.tracking=key===d.tracking?'':key
   const q=tracked()
   tell(q?'Tracking  ·  '+goalName(q):'Following main objective',2.1)
   audio.play('pickup')
 }
 function tracked(){
   const k=d.tracking
   if(!k)return null
   if(k.startsWith('grid'))return stations[+k[4]]
   if(k==='fuel')return nearestFuel()
   if(k==='vault')return nearestVault()
   if(k==='call'&&d.call&&!d.call.resolved)return d.call
 }
 function target(){
   if(d.final>=0)return stations[d.final]
   const other=tracked()
   if(other)return other
   if(ctx.mode!=='blackout')return null
   const a=nearestGrid()
   if(a&&!d.fuel&&!d.grid[stations.indexOf(a)].primed)return nearestFuel()||a
   return a
 }
 function goal(){
   if(d.final>=0)return (near(p,stations[d.final],15)?'Hold the circuit':'Return to the circuit')+'  /  '+clock(HOLD-d.sync)
   const n=d.grid.findIndex(g=>g.start>=0)
   if(n>=0)return 'Stay within 12 m  /  '+clock(5+d.grid[n].start-time)
   const q=tracked()
   if(q)return 'Tracking  /  '+goalName(q)
   if(ctx.mode!=='blackout')return ''
   return (fuelSites.includes(target())?'Recover fuel':'Restore power')+'  ·  '+live+' / 4'
 }
 function service(reason,cue,success,i){
   if(reason)return reason
   if(cue==='upgrade'&&i!=null){
     reward(10)
     worldChange()
   }
   audio.play(cue)
   save()
   return success
 }
 const radio=fieldRadio(ctx,supplies,{get,track,tracked,nearestFuel,nearestVault,service,
   feedback:()=>d.tracking?'Signal pinned   /   Select again to clear':''})
 function setPeople(){
   const next=d.call&&!d.call.left&&d.call.type<2?d.call:null
   if(next===activeNPC)return
   activeNPC=next
   ctx.people=next?[...legacyPeople,next]:legacyPeople
 }
 function reset(seed,t,position,saved){
   time=previous=t;p=position
   d=readGrid(seed,t,saved)
   senses.packs=d.packs;senses.lure=d.lure||null;senses.convoy=null;senses.sneak=senses.radius=0;senses.lit=false
   showUntil=nextHum=lastHud=lastSeen=localTime=0
   live=d.grid.filter(isReady).length
   legacyPeople=hooks.people()
   ctx.people=legacyPeople;activeNPC=undefined;setPeople()
   radio.close();audio.generator?.(0,0);debris.invalidate()
   worldChange()
   if(!saved&&ctx.mode==='blackout')notify('GRID FAILURE   /   01–04','Bring four circuits online. Start at the yellow generator and hold for 5 seconds.',9)
   if(saved&&d.call&&!d.call.resolved)notify(calls[d.call.type],signals[d.call.type])
   for(const id of ['receiverLine','gridLine','soundLine'])put(id,'')
 }
 function inRange(q,range,allow){
   if(!q||!near(q,p,range))return false
   scratch.set(q.x,.94,q.z).sub(p)
   const stop=scratch.length()-.35
   if(stop<.2)return true
   const hit=ctx.ray(p,scratch.normalize(),stop)
   return !hit||hit.box===allow
 }
 function pinCleared(key){if(d.tracking===key)d.tracking=''}
 function worldChange(){
   ctx.scene.userData.gridStamp=(ctx.scene.userData.gridStamp||0)+1
 }
 function switchGrid(i){
   const error=gridSwitch(d,i,time)
   if(error){tell(error,3);if(!d.fuel&&!d.grid[i].primed)d.tracking='fuel';return}
   const a=stations[i],g=d.grid[i]
   if(g.on){
     tell('Starting  ·  Stay within 12 m for five seconds',3)
     audio.play('grid',1)
     // Draw the nearest travelling pack. It leaves its route to investigate.
     const pack=nearest(d.packs,id=>d.packs[id].count>0)
     if(pack)redirect(pack,a,time,52)
   }else{
     tell(a.name+'  ·  Power isolated')
     audio.play('grid',0);live--
   }
   worldChange();save()
 }
 function finishCall(text,points=0){
   d.call.resolved=true;d.call.closed=time
   pinCleared('call')
   setPeople()
   if(points){d.cleared++;audio.play('cache');reward(points)}
   tell(text,3.4)
   save()
 }
 function respond(a){
   if(a.type===0){
     const paid=spend(bag,'food',1)||manage(s=>s.packs>0&&(s.packs--,true))
     if(!paid)return tell('June needs a ration or medkit',3)
     d.assisted++;d.fuel++
     addResource(bag,'scrap',2)
     finishCall('June is safe  ·  +1 fuel  ·  +35 XP',35)
   }else if(a.type===1){
     if(!spend(bag,'scrap',1))return tell('No scrap  ·  Back away from the trap')
     finishCall('The toll keeper stands down  ·  +12 XP',12)
   }else if(a.type===2){
     if(time-a.start<7.8)return tell('Convoy inbound  ·  Wait for the trucks')
     hooks.relief();d.fuel+=2;addResource(bag,'scrap',3)
     finishCall('Relief delivered  ·  +2 fuel, ammo and medicine',30)
   }else{
     const g=d.grid[stations.findIndex(q=>q.x===a.x&&q.z===a.z)]
     if(!g.primed)g.primed=true
     d.fuel++;manage(s=>{s.charge=100})
     finishCall('Reserve power routed  ·  +1 fuel and full charge',27)
   }
 }
 function prompt(){
   const a=d.call
   if(a&&!a.resolved&&inRange(a,2.6,a.type===3?scenery.meters[stations.findIndex(q=>q.x===a.x)]?.b:null)){
     return {source:a,label:['Help June  /  Food or medkit','Pay toll  /  1 scrap','Collect convoy supplies','Route emergency power'][a.type],use:()=>respond(a)}
   }
   for(let i=0;i<4;i++){
     const g=d.grid[i]
     if(g.start>=0||d.final>=0||!inRange(stations[i],2.74,scenery.meters[i].b))continue
     const cost=g.primed?'Restart circuit':d.fuel?'Start generator  /  1 fuel':'Locate fuel'
     return {source:stations[i],label:(g.on?'Switch off':cost)+'  ·  '+stations[i].name,use:()=>switchGrid(i)}
   }
   for(let i=0;i<fuelSites.length;i++){
     if(d.fuelTaken[i]||!inRange(fuelSites[i],2.24))continue
     return {source:fuelSites[i],label:'Collect generator fuel',use(){
       d.fuelTaken[i]=true;d.fuel++;pinCleared('fuel');reward(6)
       audio.play('pickup');tell('+1 fuel  ·  '+d.fuel+' carried')
     }}
   }
   for(let i=0;i<strongholds.length;i++){
     const box=strongholds[i],state=d.vaults[i]
     if(state.opened||!inRange(box,2.24))continue
     const key=district(box.x,box.z),online=isReady(d.grid[key])
     return {source:box,label:online?'Open '+tiers[state.tier].toLowerCase()+' cache':'Locked  /  Track '+stations[key].name,use(){
       if(!online){
         d.tracking='grid'+key;tell('Connect '+stations[key].name+' to unlock this case',3);return
       }
       state.opened=true
       const note=equip(d,state.item,state.tier)
       launch(box,3)
       addResource(bag,'scrap',2);pinCleared('vault');reward(38)
       audio.play('cache');tell(note+'  ·  +38 XP',3.1);save()
     }}
   }
 }
 function launch(q,n){
   // Prefer the street outside the building. Local points inside walls,
   // in the player's face, or adjacent to a survivor are rejected.
   for(let j=0;j<28&&n>0;j++){
     const angle=TAU*hash(d.seed+j,Math.floor(time*11))/4294967296
     const radius=11+j%7,x=q.x+radius*sin(angle),z=q.z+radius*cos(angle)
     if(Math.abs(x)>171||Math.abs(z)>171||(p.x-x)**2+(p.z-z)**2<8*8)continue
     if(horde.join(x,z,Math.atan2(p.x-x,p.z-z),-1,true))n--
   }
 }

 function updateGrid(dt){
   for(let i=0;i<4;i++){
     const a=stations[i],g=d.grid[i]
     if(g.start<0)continue
     const result=gridTick(d,i,time,distance(a,p))
     if(!result)continue
     worldChange()
     if(result===-1){audio.play('grid',0);tell('Start interrupted  ·  Fuel retained');continue}
     live++;pinCleared('grid'+i)
     if(!g.rewarded){
       reward(40);g.rewarded=true
       if(ctx.mode==='blackout')hooks.relief(true)
     }
     audio.play('beacon')
     news(a.name+'   /   LIVE','Local lights and cache locks are online. The generator can draw a horde.')
     if(live===4&&ctx.mode==='blackout'){
       d.final=i;d.tracking=''
       for(const pack of d.packs)redirect(pack,a,time,80)
       notify('Final surge   /   45 seconds','Stay within 15 metres of this station to stabilize the grid.',8)
       launch(a,4)
     }
     save()
   }
   if(d.final>=0&&near(stations[d.final],p,15)){
     d.sync=Math.min(HOLD,d.sync+dt)
     if(d.sync>=HOLD-.00001){d.sync=HOLD;d.completion=true}
   }
   const site=ctx.havens.indexOf(supplies.site)
   if(site!==-1&&d.shelters[site].builds[0]){
     const a=ctx.havens[site]
     if(powered(a.x,a.z))manage(s=>{s.charge=Math.min(100,s.charge+dt*7.5)})
   }
 }
 function eventTick(){
   let a=d.call
   if(!a||time>a.end){
     if(a){
       if(!a.resolved&&time-a.end<1)notify('Signal lost',calls[a.type]+' closed.',3)
       d.call=null;pinCleared('call');setPeople()
     }
     if(d.final>=0||time<d.nextCall)return
     a=nextBroadcast(d,time,p);setPeople()
     news('91.3 FM   /   '+calls[a.type],signals[a.type],a.type)
   }
   if(a.resolved){
     if(a.type<2&&!a.left&&!near(a,p,19)){a.left=true;setPeople()}
     return
   }
   if(a.type===2&&time-a.start>6&&!a.notified){
     a.notified=true
     for(const pack of d.packs)if(near(pack,a,40)&&pack.count)redirect(pack,a,time,15)
   }
   if(a.type===1){
     if(!a.sprung&&near(a,p,7.4)){
       a.sprung=time
       notify('Ambush  /  Toll keeper','Pay one scrap, shove the raider or escape the red flare.',5.4)
       audio.play('radio',1);launch(a,3)
     }
     if(a.sprung&&time-a.sprung>1.45&&inRange(a,2.32)){
       const lost=spend(bag,'food',1)?'a ration':spend(bag,'scrap',1)?'one scrap':'nothing'
       if(lost==='nothing')ctx.hurt(8)
       finishCall('Raider escaped  ·  Lost '+lost)
     }
     if(a.sprung&&time-a.sprung>2&&!near(a,p,13))finishCall('Escaped the ambush  ·  +10 XP',10)
   }
 }
 function packTick(dt,noise,night){
   for(const pack of d.packs){
     const dist=distance(p,pack)
     if(pack.count&&dist<70){
       // A flare, a running generator or a loud traveller can pull the
       // group off its current road. A shot has priority over a lure.
       if(noise<.3&&dist<(senses.hush?12:53)||senses.lit&&dist<27||ctx.driving&&dist<45||
          senses.radius>11&&dist<(senses.hush?12:22))redirect(pack,p,time,8)
       else if(senses.lure&&time>=senses.lure.land&&near(pack,senses.lure,32))redirect(pack,senses.lure,time,5)
       else if(time>pack.expire){
         for(let i=0;i<4;i++){
           if(!isReady(d.grid[i])||!near(pack,stations[i],27))continue
           redirect(pack,stations[i],time,11)
           break
         }
       }
     }
     advancePack(pack,time,dt,night)
     if(dist>39||!pack.count||time<pack.nextSpawn)continue
     if(time>pack.announced&&dist<29&&time>lastSeen){
       pack.announced=time+75;lastSeen=time+24
       news('Roadwatch    /    '+pack.count+' infected',stations[district(pack.x,pack.z)].name+' movement. Use C to crouch or L to divert them.',4)
     }
     let here=0
     for(const z of horde.list)if(z.group===pack.id&&z.hp>0)here++
     if(here>=pack.count||horde.list.length>=capacity){pack.nextSpawn=time+.5;continue}
     for(let i=0;i<13;i++){
       const code=hash(d.seed+pack.id,here*32+i)
       const t=TAU*code/4294967296,r=1.2+i*.68
       const x=pack.x+sin(t)*r,z=pack.z+cos(t)*r
       if((p.x-x)**2+(p.z-z)**2<9.7*9.7||Math.abs(x)>=172||Math.abs(z)>=172)continue
       const mob=horde.join(x,z,Math.atan2(pack.x-x,pack.z-z),pack.id,dist<23&&senses.sneak<.7)
       if(mob)break
     }
     pack.nextSpawn=time+.24
   }
 }
 function scavenge(t){
   if(t==='supply'){
     d.fuel++;addResource(bag,'scrap',d.perks[2]);pinCleared('fuel')
   }
   reward(t==='supply'?10:5)
 }
 function noiseLure(dir){
   if(!bag.scrap)return tell('Find one scrap to throw a lure')
   const h=Math.hypot(dir.x,dir.z)
   if(h<.12)return tell('Look toward a clear path')
   scratch.set(dir.x/h,0,dir.z/h)
   const wall=ctx.ray(p,scratch,14)
   let dist=wall?wall.dist-.45:14
   while(dist>=2.4&&!ctx.clear(p.x+scratch.x*dist,p.z+scratch.z*dist,.14))dist-=.33
   if(dist<2.4)return tell('Too close to cover')
   spend(bag,'scrap',1)
   const land=time+.22+dist*.024
   d.lure=senses.lure={x:p.x+scratch.x*dist,z:p.z+scratch.z*dist,until:land+6,
     ox:p.x,oy:p.y-.24,oz:p.z,start:time,land,next:land}
   tell('Noise lure  ·  6 seconds')
 }
 function shove(){
   const a=d.call
   if(a&&!a.resolved&&a.type===1&&inRange(a,2.63))finishCall('Ran off the raider  ·  +12 XP',12)
 }
 function nearbyHum(){
   if(time<nextHum)return
   nextHum=time+1/15
   const i=nearest(stations,j=>d.grid[j].on&&near(stations[j],p,24))
   audio.generator?.(i?Math.max(0,1-distance(i,p)/24)**1.7:0,i?ctx.pan(i):0)
 }
 function step(dt,t,pos,dir,st){
   time=t;p=pos
   const elapsed=t-previous
   previous=t
   const {run,walk,sneak,noise,torch}=st
   senses.sneak=sneak;senses.lit=torch;senses.dx=dir.x;senses.dz=dir.z
   senses.hush=st.softShot&&noise<2.6&&!ctx.driving
   senses.radius=listenerRadius(d,sneak,walk,run,noise,ctx.driving,senses.hush)
   const lure=senses.lure
   if(lure){
     if(lure.until<time)d.lure=senses.lure=null
     else if(time>=lure.next){
       audio.play('metal',+(lure.next===lure.land),ctx.pan(lure))
       lure.next=time+1.34
     }
   }
   const call=d.call
   senses.convoy=call?.type===2&&!call.resolved&&time-call.start>=8&&time<call.end-17?call:null
   if(elapsed>2){
     // A night of rest advances distant patrols. Never credit skipped time
     // to a running defense. Missed radio calls expire on their own clock.
     if(t>d.nextCall)d.nextCall=t+16
     if(d.call&&d.call.end<t){d.call=null;setPeople();pinCleared('call')}
   }
   if(ctx.climate.day>d.lastDay){
      d.lastDay=ctx.climate.day;reward(35)
      d.fuelTaken.forEach((v,i)=>{if(!near(fuelSites[i],p,22))d.fuelTaken[i]=false})
      if(ctx.mode==='endless'){
       const i=hash(d.seed,900+d.lastDay)%d.vaults.length
       if(!near(strongholds[i],p,21)){
         const g=d.vaults[i]
         g.opened=g.awake=false;g.tier=2;g.item=(g.item+1)%3
       }
      }
   }
   updateGrid(dt)
   nearbyHum()
   localTime+=Math.max(0,elapsed)
   if(localTime>=.1||elapsed<0){
     packTick(localTime,noise,ctx.climate.night)
     localTime=0
     if(!st.siege)eventTick()
     for(let i=0;i<d.vaults.length;i++){
       const a=strongholds[i],g=d.vaults[i]
       if(!g.opened&&!g.awake&&near(a,p,7.6)){
         g.awake=true
         launch(a,2)
         notify('Danger cache   /   '+a.name,tiers[g.tier]+' '+gearNames[g.item].toLowerCase()+' detected. Infected are closing in.',5)
       }
     }
   }
   if(run>.45&&walk>.5)wear(1,dt*.33)
   if(torch)wear(2,dt*.197)
 }
 function wear(i,n){
   const gear=d.gear[i]
   if(gear.condition<=0)return
   gear.condition=Math.max(0,gear.condition-n/(1+gear.tier*.37))
   if(!gear.condition){
     audio.play('failure')
     notify('Equipment failed',gearNames[i]+' worn out. Repair at a shelter workbench.')
   }
 }
 function damaged(amount){
   const before=d.gear[0].condition,loss=reserveArmor(d,amount)
   if(before>0&&!d.gear[0].condition){
     audio.play('failure');notify('Equipment failed','Your jacket is torn. Repair it at a shelter workbench.')
   }
   return loss
 }
 function defeated(z){
   d.kills++
   if(z.group>=0){
     const pack=d.packs[z.group]
     pack.count=Math.max(0,pack.count-1)
     if(!pack.count)pack.regroup=time+260
   }
   reward(z.variant==='brute'?12:4)
 }

 function draw(t,pos){
   time=t;p=pos
   scenery.draw(d,time,p,senses.lure)
   debris.show(d,p)
   ctx.roomLights?.(ctx.climate,p)
 }
 function hud(){
   if(time>=lastHud&&time-lastHud<.084)return
   lastHud=time
   const q=points(d)
   const msg=supplies.site?'J  Shelter  ·  '+(powered(p.x,p.z)?'Power on':'Grid offline'):
     'J  Radio   /   '+live+' of 4 live   ·   Fuel '+d.fuel+(q?'   +'+q+' PT':'')
   put('gridLine',msg)
   const loud=senses.radius>11,soft=senses.sneak>.54
   const alert=senses.lure?(time<senses.lure.land?'Lure thrown':'Lure '+clock(senses.lure.until-time)):soft?'Crouched'+(senses.lit?'  /  Exposed':'  /  Quiet'):loud?'Loud':''
   put('soundLine',alert)
   const volume=loud?'LOUD':''
   if($('soundLine').dataset.level!==volume)$('soundLine').dataset.level=volume
   const rx=$('receiverLine'),a=d.call
   let title,body='',note=''
   if(time<showUntil&&radioText){
     ;[title,body]=radioText.split('\n')
     if(a&&!a.resolved&&title.includes('91.3'))note='Y   Track signal   /   '+clock(a.end-time)
   }else if(a&&!a.resolved&&a.end>time){
     title='91.3   /   '+calls[a.type]+'   ·   '+clock(a.end-time)
     note=d.tracking==='call'?'Y   Return to objective':'Y   Track signal'
   }
   if(!title){
     if(rx.firstChild)rx.textContent=''
   }else{
     if(rx.childElementCount!==3)rx.innerHTML='<div></div><span></span><b></b>'
     const values=[title,body,note]
     for(let i=0;i<3;i++){
       const el=rx.children[i]
       if(el.textContent!==values[i])el.textContent=values[i]
       if(el.hidden===!!values[i])el.hidden=!values[i]
     }
   }
 }
 function showMap({g,X,Z,label,rect,mint,paper,gold}){
   const spot=(q,r,col)=>{
     g.beginPath();g.arc(X(q.x),Z(q.z),r,0,TAU)
     g.fillStyle=col;g.fill()
   }
   for(const a of d.packs)if(a.count){
     spot(a,39,'#eb563940')
     spot(a,18,'#bf3729')
     label(String(a.count),X(a.x),Z(a.z),paper,18,'IBM Plex Mono')
   }
   for(let i=0;i<fuelSites.length;i++)if(!d.fuelTaken[i]){
     spot(fuelSites[i],11,'#121512');spot(fuelSites[i],7,'#ffda76')
   }
   for(let i=0;i<strongholds.length;i++)if(!d.vaults[i].opened){
     const q=strongholds[i]
     rect(X(q.x)+34,Z(q.z)+30,23,25,'#9d3126')
     label('!',X(q.x)+34,Z(q.z)+30,paper,23)
   }
   for(let i=0;i<4;i++){
     const q=stations[i],active=isReady(d.grid[i])
     spot(q,21,active?mint:gold)
     label(String(i+1),X(q.x),Z(q.z),'#111915',25,'IBM Plex Mono')
   }
   const a=d.call
   if(a&&!a.resolved){
     spot(a,17,'#7adcff')
     label('FM',X(a.x),Z(a.z),'#111915',14,'IBM Plex Mono')
   }
   label('1–4   POWER        •   FUEL        !   RARE CACHE        FM   SIGNAL        RED   HORDE',696,1413,'#d0e1d6',20,'IBM Plex Mono')
 }
 function reinforce(b,amount){
   if(b.kind!=='barricade')return amount
   const a=doors.anchors.find(a=>a.b===b)
   if(!a)return amount
   const i=doorStation(a,ctx.havens)
   return d.shelters[i]?.builds[1]?amount*.5:amount
 }
 return {
   reset,radio,target,goal,hud,showMap,step,draw,prompt,notify,track,shove,scavenge,noiseLure,
   injured:damaged,defeated,reinforce,signal(){if(d.call&&!d.call.resolved)track('call');else tell('Quiet channel  ·  J  Track a substation')},
   remember(b,point,broken,kind){debris.remember(d,b,point,broken,kind)},
   get state(){return d},get online(){return live},get surge(){return d.final>=0},
   lightUse(){return d.gear[2].condition?.78*(1-.2*d.gear[2].tier):0},
   lampStrength(){return d.gear[2].tier===2?1.23:1},
   sprintCost(){return 13*(1-.16*d.perks[1])*(d.gear[1].condition>0?1:1.25)},
   get snapshot(){return structuredClone(d)}
 }
}
