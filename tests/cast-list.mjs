import {casting,reserveSeed} from '../src/casting.js'

// Repeat the game's choice of residents for a known random starting value.
export function castList(base=2918){
 const roles=['walker','stalker','walker','siren','walker','brute','walker','walker','stalker','walker','walker','siren']
 const lead=['walker','walker','walker','stalker','siren','brute']
 const cast=[10,30,3,9,7,15].map((seed,i)=>casting(seed,lead[i]))
 for(let i=0;i<18;i++){
   const type=roles[i%roles.length]
   cast.push(casting(reserveSeed(base+i,type,cast),type))
 }
 return cast
}
