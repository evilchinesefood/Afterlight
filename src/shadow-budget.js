// The flashlight moves with the player. Keep it independent of the sun's
// much bigger atlas, especially when searching an interior at night.
export function shadowBudget(software){
 let bad=0,good=0,level=1,frames=0,busy=0,seconds=0,preset
 const output={solar:1024,spot:512,period:1/30}
 return function update(quality,dt,cached){
   if(preset!==quality){
     preset=quality;bad=good=frames=busy=seconds=0;level=software?1:2
   }
   if(quality==='auto'&&dt>0&&dt<.25&&!cached){
     frames++
     seconds+=Math.min(.09,dt)
     if(dt>.0205)busy++
     // A one-off compile or shadow change must not cause a resize.
     if(seconds>=.82&&frames>=8){
       bad=busy*6>frames&&seconds>.018*frames?bad+1:0
       good=busy*25<frames&&seconds<.0171*frames?good+1:0
       if(bad===2&&level>0){level--;bad=0;good=0}
       if(good===9&&level<(software?1:2)){level++;good=0;bad=0}
       frames=seconds=busy=0
     }
   }
   const high=quality==='high',auto=quality==='auto'
   output.solar=high?2048:auto&&level===2?1536:auto&&level===0?768:1024
   output.spot=high?768:auto&&level===2?512:auto&&level===0?256:384
   output.period=high?1/60:auto&&level===0?1/20:1/30
   return output
 }
}
