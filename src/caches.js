import {newCaches,weapons} from './arsenal.js'
import {placeStores} from './stores'

const labels={fuse:'Radio fuse',supply:'Supplies',med:'Medkit',relay:'Activate relay'}
const title=t=>weapons[t]?.name??labels[t]

export function caches(ctx){
 const items=[]
 function add({x,z,type}){
   items.push({x,z,title:title(type),type,taken:false,d:0})
 }
 for(const site of ctx.sites)add(site)
 // Preserve the cached item IDs. The first street crate used to intersect
 // the dumpster, so it now sits on the road just beyond the curb.
 for(const [x,z,type] of [[-5.14,12.84,'supply'],[6.6,-25,'supply'],[-6.3,-43,'med'],[6.4,-57,'supply'],[-3,-82,'supply'],[11,-101,'med'],[17,-108,'supply'],[14,-105,'relay']])add({x,z,type})
 for(const a of newCaches)add(a)
 const present=placeStores(ctx,items)
 return {items,present,update(t,p){
   for(const a of items)a.d=Math.hypot(a.x-p.x,a.z-p.z)
 },reset(){for(const a of items)a.taken=false}}
}
