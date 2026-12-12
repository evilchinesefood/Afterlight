import {fieldSupplies} from './scavenge'
import {makeBagUI} from './bagui'
const names={food:'Rations',battery:'Battery',cloth:'Cloth',scrap:'Scrap'}
const initial=()=>({hunger:78,food:1,battery:1,cloth:2,scrap:2,level:0,selection:0})
const recipes=[
 {food:1},{battery:1},{},{cloth:2,scrap:1},{scrap:2},{scrap:3},{cloth:2,scrap:3}
]
export function survival(ctx){
 const bag=initial(),items=fieldSupplies(ctx),render=makeBagUI()
 let starve=0,lastDay=1,msg='',open=false,site,rest
 function updateLoad(){
  bag.capacity=[12,20,30][bag.level]
  bag.used=bag.food+bag.battery+bag.cloth+bag.scrap
 }
 function redraw(s){updateLoad();render(open,bag,{...s,msg})}
 function toggle(on,s){
  open=on;msg='';redraw(s)
 }
 function reset(){
  Object.assign(bag,initial());toggle(false);starve=0;lastDay=1;site=rest=null
  for(const a of items){a.taken=false;a.d=Infinity;a.o.visible=false}
 }
 function take(a,s){
  const t=a.type
  let message
  if(t==='pack'){
   if(bag.level===2)return 'Already carrying expedition pack'
   bag.level++;message=bag.level===1?'Daypack  ·  20 slots':'Expedition pack  ·  30 slots'
  }else if(t==='medicine'){
   s.packs++;message='+1 Medkit'
  }else{
   const n=Math.min(bag.capacity-bag.used,t==='cloth'||t==='scrap'?2:1)
   if(!n)return 'Pack full  ·  I   Use or craft items'
   bag[t]+=n;message='+'+n+' '+names[t]
  }
  updateLoad();a.taken=true;a.o.visible=false;ctx.audio.play('pickup')
  return message
 }
 function use(i,s){
  const cost=recipes[i]
  if(i===0&&bag.hunger>=99.5)return 'Already full'
  if(i===1&&s.charge>=99.5)return 'Battery fully charged'
  if(i===2&&(s.life>=100||!s.packs))return s.life>=100?'Already healthy':'Need a medkit'
  if(i===6&&bag.level===2)return 'Maximum capacity reached'
  for(const name in cost)if(cost[name]>bag[name])return 'Need more '+names[name].toLowerCase()
  for(const name in cost)bag[name]-=cost[name]
  if(i===0)bag.hunger=Math.min(100,bag.hunger+38)
  if(i===1)s.charge=Math.min(100,s.charge+70)
  if(i===2){s.life=Math.min(100,s.life+55);s.packs--}
  if(i===3)s.packs++
  if(i===4)s.boards++
  if(i===5)bag.battery++
  if(i===6)bag.level++
  updateLoad();ctx.audio.play(i===2?'heal':'pickup')
  return ['Ration eaten','Battery replaced','Wound treated','Medkit crafted','Boards assembled','Battery repaired','Backpack upgraded'][i]
 }
 function input(code,s){
  if(code==='Enter'||code==='Space')msg=use(bag.selection,s)
  else{
   let delta=['ArrowUp','KeyW'].includes(code)?-1:['ArrowDown','KeyS'].includes(code)?1:0
   if(!delta)return
   bag.selection=(bag.selection+delta+recipes.length)%recipes.length;msg=''
  }
  redraw(s)
 }
 const indoors=p=>ctx.havens.find(a=>Math.abs(p.x-(a.cx??a.x))<(a.hw??a.w)&&Math.abs(p.z-(a.cz??a.z))<(a.hd??a.d))
 function tick(p,dt,running,day){
  site=indoors(p);rest=site&&Math.hypot(site.x-p.x,site.z-p.z)<site.r?site:null
  if(day!==lastDay){
    lastDay=day
    for(const a of items)if(a.type!=='pack'&&a.d>20)a.taken=false
  }
  bag.hunger=Math.max(0,bag.hunger-dt*(.155+.12*running))
  if(bag.hunger<=0){
   starve-=dt
   if(starve<=0){ctx.hurt(5);starve=5}
  }else starve=0
  for(const a of items){
   a.d=Math.hypot(a.x-p.x,a.z-p.z)
   a.o.visible=!a.taken&&a.d<19
  }
 }
 return {bag,items,reset,redraw,take,input,use,toggle,tick,indoors,
  get open(){return open},get site(){return site},get rest(){return rest},
  snapshot:()=>({bag:{...bag},lastDay,starve,taken:items.map(a=>a.taken)}),
  restore(data){Object.assign(bag,data.bag);starve=data.starve;lastDay=data.lastDay;items.forEach((a,i)=>a.taken=!!data.taken[i]);updateLoad()}
 }
}
