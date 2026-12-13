// The four circuits are identified by array position in a saved run.
export const district=(x,z)=>z< -70?3:x>=35?2:x< -30?1:0
export const stations=[
 {name:'Main Street',x:-6.48,z:8.95,turn:Math.PI/2,sign:'01   MAIN'},
 {name:'West End',x:-40.4,z:5.64,turn:Math.PI,sign:'02   WEST'},
 {name:'East District',x:77.3,z:-5.51,turn:0,sign:'03   EAST'},
 {name:'Pine Watch',x:-5.45,z:-87,turn:Math.PI/2,sign:'04   PINE'}
]
export const fuelSites=[
 {x:6,z:22},{x:-13,z:-33},{x:-48,z:-1.1},{x:41,z:4.9},
 {x:84,z:4},{x:4,z:-79},{x:3,z:-114},{x:-5,z:84}
]
export const strongholds=[
 {name:'North Bank',x:18,z:-21,item:0},
 {name:'Hardware',x:-54,z:15,item:1},
 {name:'Hospital',x:90,z:-21,item:2},
 {name:'Police Station',x:124,z:-20,item:0},
 {name:'Relay ridge',x:15,z:-102.75,item:1}
]
export const gearNames=['Field jacket','Trail boots','Hand lamp']
export const tiers=['Standard','Rare','Relic']
export const abilities=[
 ['Soft steps','Cut movement noise by 18% per point.'],
 ['Second wind','Reduce sprint drain by 16% per point.'],
 ['Salvager','Recover one extra scrap per point from supply crates.']
]
export const stationNames=['Lamp & charger','Reinforced doors','Workbench','Supply locker']
export const builds=[
 ['Draw light and recharge your battery from this district.','scrap',1],
 ['Barricades here resist twice as much damage.','scrap',2],
 ['Repair gear and unlock grade III in the armory (U).','scrap',2],
 ['Stash up to 24 items here between visits.','cloth',1]
]
export const resources=['food','battery','cloth','scrap']
export const resourceNames=['Rations','Batteries','Cloth','Scrap']
export const calls=['Distress call','False signal','Relief convoy','Emergency broadcast']
export const signals=[
 'I’m out here alone. Bring food or a medkit. Look for the blue flare.',
 'We have batteries to trade. Come to the red flare. Come alone.',
 'Two trucks inbound on the south highway. Find the marked supply case.',
 'Surge warning. Reach the marked relay while the emergency band is open.'
]
export const steps=[0,40,105,190,295,420,565,730,920,1140]
export function rank(xp){
 let n=1
 while(n<steps.length&&xp>=steps[n])n++
 return n
}
export function points(d){
 return rank(d.xp)-1-d.perks[0]-d.perks[1]-d.perks[2]
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function hash(seed,n){
 let x=seed^Math.imul(n+137,0x9e3779b1)
 x=Math.imul(x^(x>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 return (x^(x>>>16))>>>0
}
// Road junctions, in walking order. Only visible members need bones.
// Off-screen packs continue along these streets even across a load or sleep.
export const patrols=[
 [[-71,0],[-36,0],[-36,-36],[0,-36],[0,36],[-36,36],[-36,0]],
 [[141,0],[108,0],[72,0],[36,0],[36,36],[0,36],[0,88],[36,88],[0,88],[0,0]],
 [[0,-135],[0,-84],[0,-36],[36,-36],[36,0],[0,0],[0,-36]],
 [[-139,88],[0,88],[125,88],[0,88],[0,36],[0,88]]
]
export function freshGrid(seed,time){
 const offset=hash(seed,12)%4
 return {version:1,seed,fuel:1,grid:stations.map(()=>({primed:false,on:false,start:-1})),
  sync:0,final:-1,completion:false,tracking:'',xp:0,perks:[0,0,0],kills:0,
  gear:gearNames.map(()=>({tier:0,condition:100})),
  shelters:Array.from({length:3},()=>({builds:[false,false,false,false],storage:[0,0,0,0]})),
  fuelTaken:fuelSites.map(()=>false),vaults:strongholds.map((site,i)=>({
    tier:i===3?2:1+(hash(seed,23+i)%4===0?1:0),item:(site.item+offset)%3,opened:false,awake:false
  })),lastDay:1,call:null,eventIndex:0,nextCall:time+18+hash(seed,5)%11,
  assisted:0,cleared:0,lure:null,history:[],scars:[],packs:patrols.map((path,id)=>{
    const [x,z]=path[0]
    return {id,x,z,next:1,speed:1.04+.067*(hash(seed,50+id)%7),count:8+hash(seed,id)%5,
     destination:null,expire:-1,nextSpawn:0,regroup:0,announced:0}
  })}
}
export function readGrid(seed,time,data){
 if(!data||data.version!==1)return freshGrid(seed,time)
 return structuredClone(data)
}
export function listenerRadius(d,sneak,walk,run,noise,driving,softShot=false){
 if(driving)return 50
 if(noise<2.6)return softShot?12:39
 const gear=d.gear[1],quality=gear.condition>0?gear.tier:0
 return (1.55+walk*6+run*10)*(1-sneak*.78)*(1-.18*d.perks[0])*(1-.13*quality)
}
// The radio playlist shuffles every four calls. Each cycle includes all
// four events, with a fixed order and location once that run has been saved.
export function nextBroadcast(d,now,p){
 const i=d.eventIndex++,round=i>>2
 const order=[0,1,2,3]
 for(let k=3;k;k--){
   const j=hash(d.seed,round*4+91+k)%(k+1)
   ;[order[k],order[j]]=[order[j],order[k]]
 }
 const type=order[i%4]
 // Leave both the centre lines and the run-up to every story door clear.
 const road=[[-28,4],[5,-38],[-7,30],[6,53],[-5,-62],[46,-4],[-41,-26],[83,4],[5,-91],[17,86]]
 const choose=type===2?[[-57,87],[17,86],[62,87]]:type===3?stations.map(s=>[s.x,s.z]):road
 let choices=choose.filter(([x,z])=>{const r=Math.hypot(x-p.x,z-p.z);return r>=15&&r<83})
 if(!choices.length)choices=choose.filter(([x,z])=>Math.hypot(x-p.x,z-p.z)>12)
 const [x,z]=choices[hash(d.seed,i+211)%choices.length]
 d.call={type,x,z,start:now,end:now+(type===2?84:68),sprung:0,resolved:false}
 d.nextCall=d.call.end+13+hash(d.seed,i+146)%16
 return d.call
}
export function advancePack(pack,time,dt,night){
 if(!pack.count){
   if(time<pack.regroup)return
   pack.count=9;pack.next=1
   ;[pack.x,pack.z]=patrols[pack.id][0]
   pack.destination=null
 }
 const path=patrols[pack.id]
 // Day skips can cross several junctions. Limit very large reload jumps.
 let travel=Math.min(3000,dt)*pack.speed*(1+night*.42)
 if(time>pack.expire)pack.destination=null
 while(travel>.00001){
   const x=pack.destination?.x??path[pack.next][0]
   const z=pack.destination?.z??path[pack.next][1]
   const dx=x-pack.x,dz=z-pack.z,r=Math.hypot(dx,dz)
   if(r>travel){pack.x+=dx*travel/r;pack.z+=dz*travel/r;break}
   pack.x=x;pack.z=z;travel-=r
   if(pack.destination)break
   pack.next=(pack.next+1)%path.length
 }
}
export function redirect(pack,point,time,duration){
 pack.destination={x:point.x,z:point.z}
 pack.expire=time+duration
}
export const isReady=g=>g.on&&g.start<0
export const doorStation=(a,sites)=>sites.findIndex(h=>Math.abs(h.cx-a.pos.x)<=h.hw+1&&Math.abs(h.cz-a.pos.z)<=h.hd+1)
export function earnXp(d,n){
 const old=rank(d.xp)
 d.xp+=n
 return rank(d.xp)>old
}
export function addResource(bag,name,n){
 const delta=Math.min(n,Math.max(0,bag.capacity-bag.used))
 bag[name]+=delta;bag.used+=delta
 return delta
}
export function unlock(d,i){
 if(points(d)<=0)return 'Earn a rank to learn a skill'
 if(d.perks[i]>=3)return 'Skill already mastered'
 d.perks[i]++
 return abilities[i][0]+' improved'
}
export function equip(d,index,tier){
 const gear=d.gear[index]
 if(tier>=gear.tier){
   gear.tier=tier
   gear.condition=100
   return tiers[tier]+' '+gearNames[index].toLowerCase()+' equipped'
 }
 gear.condition=Math.min(100,gear.condition+45)
 return 'Recovered material for your '+gearNames[index].toLowerCase()
}
export function spend(bag,name,n){
 if(bag[name]<n)return false
 bag[name]-=n;bag.used-=n
 return true
}
export function build(d,bag,id,index){
 if(id<0)return 'Enter a safehouse to build'
 const f=d.shelters[id]
 if(f.builds[index])return 'Already installed'
 const [,key,cost]=builds[index]
 if(!spend(bag,key,cost))return 'Find '+cost+' '+key+' to build this'
 f.builds[index]=true
 return ''
}
export function repair(d,bag,id,i){
 if(id<0||!d.shelters[id].builds[2])return 'Build a workbench in this safehouse'
 if(d.gear[i].condition>=100)return 'Already in perfect condition'
 if(!spend(bag,'scrap',1))return 'Find one scrap to repair'
 d.gear[i].condition=100
 return ''
}
export function transfer(d,bag,id,i,take){
 if(id<0||!d.shelters[id].builds[3])return 'Build a locker in this safehouse'
 const stock=d.shelters[id].storage
 if(take){
   if(!stock[i])return 'No '+resourceNames[i].toLowerCase()+' stored'
   if(!addResource(bag,resources[i],1))return 'Backpack full'
   stock[i]--
 }else{
   if(stock.reduce((n,v)=>n+v,0)>=24)return 'Locker full'
   if(!spend(bag,resources[i],1))return 'None left in your pack'
   stock[i]++
 }
 return ''
}
export function gridSwitch(d,i,time){
 const cell=d.grid[i]
 if(d.final>=0)return 'All lines live  ·  Stay close to the last substation'
 if(cell.start>=0)return 'Starting  ·  Stay near the generator'
 if(!cell.primed&&!d.fuel)return 'Out of fuel  ·  Find a can on the map'
 if(!cell.primed){cell.primed=true;d.fuel--}
 cell.on=!cell.on
 cell.start=cell.on?time:-1
 return ''
}
export function gridTick(d,i,time,dist){
 const cell=d.grid[i]
 if(!cell.on||cell.start<0)return 0
 if(dist>12){cell.on=false;cell.start=-1;return -1}
 if(time-cell.start<5)return 0
 cell.start=-1
 return 1
}
export function reserveArmor(d,amount){
 const gear=d.gear[0]
 if(!gear.condition)return amount
 const protection=[.06,.24,.4][gear.tier]
 gear.condition=Math.max(0,gear.condition-amount*(.93-.22*gear.tier))
 return Math.round(amount*(1-protection))
}
