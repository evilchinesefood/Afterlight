import {rookDuration} from './timing.js'
import {spend} from './grid.js'

// All inventory quantities are expressed in the same units, including
// supplies collected before their matching slot is unlocked. Apply the
// scale once to rewards and capacity, never to spending or transfers.
export const ammoScale=2
const rounds=n=>n*ammoScale
export const ammoRewards={
 start:rounds(48),bonus:rounds(12),
 small:[18,5,24,15,5,4].map(rounds),
 relief:[30,12,60,42,12,9].map(rounds),
 relay:[36,12,75,48,16,12].map(rounds),
 supply:[24,8,45,30,8,6].map(rounds)
}

// Stable save IDs and hotkeys. Every run starts with independent equipment.
export const weapons=[
 {name:'V09 Vale',role:'Sidearm',place:'Starting kit',hint:'Quick draw and controlled single shots.',mag:12,delay:.235,load:1.50,damage:39,spread:.007,kick:.036,steady:.65,bloom:.79,recover:1.9},
 {name:'Rook 12',role:'Scatter',place:'Western Arms',hint:'Ten hits per shot. Fire during a reload to break it off.',mag:6,delay:.78,load:rookDuration,damage:24,spread:.079,kick:.082,steady:1,bloom:0,recover:0,pack:18},
 {name:'NYX 4',role:'Automatic',place:'Auto Parts',hint:'Hold fire for a continuous volley.',mag:30,delay:.095,load:1.85,damage:31,spread:.018,kick:.021,steady:.52,bloom:.36,recover:1.62,pack:90,auto:true},
 {name:'Kite 3',role:'Burst',place:'Main Street',hint:'Tap for three quick shots. Hold to repeat.',mag:21,delay:.39,load:1.65,damage:29,spread:.010,kick:.016,steady:.62,bloom:.29,recover:2.45,pack:63,auto:true,burst:3,gap:.083},
 {name:'Atlas 8',role:'Precision',place:'Pine Watch crossing',hint:'Single heavy shot. Hold aim for a closer view.',mag:8,delay:.82,load:2.15,damage:114,spread:.004,kick:.058,steady:.68,bloom:.8,recover:1.7,pack:24,zoom:37},
 {name:'Lumen 6',role:'Arc',place:'East district',hint:'Lightning jumps to two more infected within 6 m.',mag:6,delay:.67,load:2.05,damage:68,spread:.012,kick:.027,steady:.6,bloom:.51,recover:2,pack:18,chain:2}
].map(w=>({
 ...w,mag:rounds(w.mag),pack:rounds(w.pack??0),
 // Round before scaling so the previous 32-count Kite upgrade becomes 64.
 extended:rounds(Math.ceil(w.mag*1.5))
}))
// Keep these after the original caches to preserve the 1.6 and 1.7 loot indices.
export const newCaches=[
 {type:3,x:5.8,z:6,color:'#ff7861'},
 {type:4,x:6,z:-87,color:'#ffd27a'},
 {type:5,x:105,z:-6,color:'#72efff'}
]
export const finishes=[
 {name:'Factory',color:'#43474a'},
 {name:'Signal',color:'#f65529',trim:'#ffc986'},
 {name:'Glacier',color:'#d6e4e6',trim:'#00adcd'},
 {name:'Canopy',color:'#718550',trim:'#d7c376'},
 {name:'Indigo',color:'#5964c1',trim:'#ff99ca'},
 {name:'Carbon',color:'#333c48',trim:'#6aeeda'}
]
export const slots={
 core:[
  {name:'Stock',cost:0,hint:'Remove the core. Unlocked cores stay in your kit.'},
  {name:'Surge',cost:2,color:'#ff8350',hint:'+20% damage on every hit, including arc jumps.'},
  {name:'Reserve',cost:2,color:'#f1c367',hint:'Carry 50% more per load. Reload to fill the extra space.'},
  {name:'Leech',cost:3,color:'#f4677b',hint:'Recover 3 health for each infected killed with this gun.'}
 ],
 control:[
  {name:'Stock',cost:0,hint:'Remove the control mod. Keep it to use again later.'},
  {name:'Anchor',cost:1,color:'#8addca',hint:'35% less spread and 30% less kick.'},
  {name:'Hush',cost:2,color:'#95a5ff',hint:'Cut the sound radius from 39 m to 12 m. Avoid waking distant packs.'},
  {name:'Focus',cost:2,color:'#66defe',hint:'Zoom in further and raise your sights 35% faster.'}
 ]
}
export const ranks=['I','II','III']
export const costByRank=[0,2,3]
const valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n
export function readKits(saved){
 return weapons.map((_,i)=>{
   const v=saved?.[i]
   const unlocked=(v?.unlocked&0xee)|0x11
   const get=(s,offset)=>valid(v?.[s],slots[s].length)&&unlocked&(1<<(offset+v[s]))?v[s]:0
   return {unlocked,core:get('core',0),control:get('control',4),
     finish:valid(v?.finish,finishes.length)?v.finish:0,rank:valid(v?.rank,ranks.length)?v.rank:0}
 })
}
// Only calculate these on a loadout change. The simulation and the preview
// use the same rounded stats, including the Rook's three refill beats.
export function configure(i,kit){
 const w=weapons[i],focus=kit.control===3,anchor=kit.control===1
 const mag=kit.core===2?w.extended:w.mag
 return {...w,mag,groupSize:mag/3,
   damage:Math.round(w.damage*(1+kit.rank*.125)*(kit.core===1?1.2:1)),
   spread:w.spread*(anchor?.65:1),kick:w.kick*(anchor?.7:1),leech:kit.core===3?3:0,
   hush:kit.control===2,zoom:(w.zoom??17)+(focus?11:0),aimSpeed:focus?23:17}
}
// Generate the cost and proposed state without mutating any live data.
// Recalculate at purchase time so neither preview nor double click can spend twice.
export function proposal(kit,slot,id){
 const after={...kit}
 let price=0,bench=false,name,hint
 if(slot==='rank'){
   id=Math.min(kit.rank+1,2)
   bench=kit.rank===1
   name='Grade '+ranks[id]
   if(id!==kit.rank)price=costByRank[id]
   hint=kit.rank===2?'Maximum grade reached.':bench?'Permanent +25% base damage. Requires a safehouse workbench.':'Permanent +12.5% base damage. Keeps all mods and finishes.'
 }else if(slot==='finish'&&valid(id,finishes.length)){
   name=finishes[id].name;hint='Free finish. Repaint any time.'
 }else if(Object.hasOwn(slots,slot)&&valid(id,slots[slot].length)){
   const mod=slots[slot][id]
   name=mod.name;hint=mod.hint
   const flag=1<<(id+(slot==='control'?4:0))
   if(!(kit.unlocked&flag))price=mod.cost
   after.unlocked|=flag
 }else return null
 after[slot]=id
 return {after,price,bench,slot,id,name,hint,installed:kit[slot]===id}
}
export function customize(state,i,slot,id){
 const {kits,owned,arms,mag,reserve,bag,bench}=state
 if(!valid(i,weapons.length)||!owned[i])return 'Find this gun first'
 const item=proposal(kits[i],slot,id)
 if(!item||item.installed)return 'Already fitted'
 if(item.bench&&!bench)return 'Build a workbench with J and use it inside a safehouse'
 if(!spend(bag,'scrap',item.price))return 'Find more scrap'
 kits[i]=item.after
 arms[i]=configure(i,kits[i])
 // Shrinking a full Reserve load returns only its excess to the pack.
 const extra=Math.max(0,mag[i]-arms[i].mag)
 reserve[i]+=extra;mag[i]-=extra
 return ''
}
