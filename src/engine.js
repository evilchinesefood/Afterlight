// The game and the optional offline film mix share the truck engine.
// Speed is the vehicle's actual displacement rate in metres per second.
export function engineVoice(bus){
 const ac=bus.context
 const gain=ac.createGain(),filter=ac.createBiquadFilter()
 filter.type='lowpass';filter.frequency.value=300
 gain.gain.value=0;filter.connect(gain).connect(bus)
 const oscillators=['sawtooth','triangle'].map((type,i)=>{
   const osc=ac.createOscillator();osc.type=type
   osc.frequency.value=38*(i+1);osc.connect(filter);osc.start()
   return osc
 })
 return {
   update(v){
     const now=ac.currentTime
     gain.gain.setTargetAtTime(.097+v*.005,now,.063)
     filter.frequency.setTargetAtTime(180+v*21,now,.07)
     oscillators.forEach((osc,i)=>osc.frequency.setTargetAtTime((31+v*5.4)*(i===1?2.015:1),now,.094))
   },
   stop(){
     const now=ac.currentTime
     gain.gain.setTargetAtTime(0,now,.021)
     for(const osc of oscillators)osc.stop(now+.1)
   }
 }
}
