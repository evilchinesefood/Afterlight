// Original Greyhaven dispatch, grid and workshop sounds. The worker and
// standalone build bake the same samples without advancing the game RNG.
const {sin,cos,PI,min,max}=Math, tau=2*PI
export function bakeBlackout(save,sound,resonator,rate){
  let seed=0x91f371
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648)-1
  const clip=seconds=>sound(seconds,noise)
  const step=tau/rate

  // The handset always opens with the same squelch. Different rhythms and
  // contours make the five dispatches legible even with the HUD hidden.
  for(let kind=0;kind<5;kind++){
    const end=[1.44,.95,.62,1.37,1.11][kind]
    const s=clip(end+.17), radio=resonator(2170,1.36),hiss=resonator(3400,3)
    s.latch(0,.24,1.15,.57)
    s.burst(.006,.162,.83,2180,1.81)
    s.mix(.01,end+.12,(t,u)=>{
      const flutter=.86+.14*sin(t*39)+.15*sin(t*71)
      return (radio(noise())+.5*hiss(noise()))*.076*flutter*min(1,35*u,11*(1-u))
    })
    function call(at,duration,hz,to=hz,level=.29,rasp=.12){
      let phase=0
      s.mix(at,duration,(t,u)=>{
        phase+=step*(hz+(to-hz)*u+3.5*sin(t*47)+noise()*6)
        const carrier=sin(phase)+rasp*(sin(phase*2)+.5*sin(phase*3))
        return level*carrier*min(1,t*175,(duration-t)*103)*(1+.054*sin(t*141))
      })
    }
    call(.039,.059,1670,1140,.15)
    if(kind===0){
      // Distress. Three short, three long, three short.
      let at=.144
      for(let i=0;i<9;i++){
        const d=i>=3&&i<6?.141:.047
        call(at,d,824,822)
        at+=d+(i%3===2?.129:.047)
      }
    }else if(kind===1){
      for(const at of [.137,.411,.685]){
        call(at,.174,790,455,.31,.56)
        s.burst(at,.112,.28,1320,3)
      }
    }else if(kind===2){
      call(.132,.16,550)
      call(.34,.21,824)
    }else if(kind===3){
      for(const [i,hz] of [742,588,495].entries()){
        call(.141+i*.35,.32,hz,hz-3,.223)
        call(.141+i*.35,.32,hz*1.495,hz*1.49,.117)
      }
    }else{
      for(const at of [.146,.59]){
        call(at,.36,514,239,.27,.69)
        call(at+.08,.24,432,313,.19)
        s.burst(at+.217,.17,.42,2270,2)
      }
    }
    s.burst(end-.026,.159,.91,2700,1.57)
    s.latch(end+.027,.25,.86,.5)
    save('radio'+kind,s,.197,1.54)
  }

  // The convoy is outside the radio channel. Two detuned air horns sweep
  // past the listener over the noise of wet tyres and a low diesel rumble.
  const pass=clip(2.16)
  pass.brush(.01,2.1,.161,195,.96)
  pass.brush(.34,1.68,.136,1280,.64)
  pass.brush(.55,.94,.081,3760,1.08)
  for(const [at,duration] of [[.205,.245],[.55,1.07]]){
    for(const hz of [164.8,206.9]){
      let phase=0
      pass.mix(at,duration,(t,u)=>{
        const glide=.97+.047*Math.tanh((.969-at-t)*6.9)
        phase+=step*hz*glide*(1-.061*Math.exp(-72*t)+.002*sin(t*27))
        const brass=sin(phase)+.67*sin(2*phase)+.39*sin(3*phase)+.13*sin(5*phase)
        return brass*.21*min(1,t*29,10*(duration-t))*(1-.28*u)
      })
    }
  }
  save('convoy',pass,.221,1.24)

  // Alternator whine, loose belt, uneven cylinder pulses and low exhaust.
  // Crossfade 80 ms of overlap into the start for a seamless idle loop.
  function motor(s,shaftHz,envelope){
    const exhaust=resonator(141,1.18), belt=resonator(907,2.01)
    let phase=0
    for(let j=0;j<s.data.length;j++){
      const t=j/rate
      phase+=step*shaftHz(t)*(1+.008*sin(t*11)+.004*sin(t*54))
      const pulse=.52+.48*cos(2*phase)
      const body=.28*sin(phase)+.41*sin(2*phase)+.21*sin(4*phase)+.078*sin(8*phase)
      const grit=.35*exhaust(noise())+.139*belt(noise())*pulse
      s.data[j]+=envelope(t)*(body*(1+.135*sin(phase*1.5))+grit)
    }
  }
  const hum=clip(2.08),n=rate*2
  motor(hum,()=>30,t=>.89+.067*sin(t*9.1))
  for(let j=0;j<hum.data.length-n;j++){
    const a=j/(hum.data.length-n)
    hum.data[j]=hum.data[j]*a+hum.data[n+j]*(1-a)
  }
  save('generator',{data:hum.data.subarray(0,n)},.14)
  for(const on of [0,1]){
    const grid=clip(1.11)
    grid.latch(.008,1,.73,1.3)
    grid.tone(.019,.32,.68,318,95)
    if(on){
      for(const at of [.083,.189,.275,.341]){
        grid.burst(at,.137,.58,225,1.71)
        grid.tone(at,.141,.42,156,86)
      }
      motor(grid,t=>min(32,7+t*41),t=>min(1,t*2.6,max(0,1.1-t)*1.75))
      grid.latch(.61,.58,1.28,.67)
      grid.tone(.686,.365,.23,823)
    }else{
      motor(grid,t=>30*Math.exp(-t*2.1),t=>min(1,t*20,(1.11-t)*12)*Math.exp(-t*4.2))
      grid.burst(.054,.37,.45,2681,1.5)
      grid.latch(.574,.44,.59)
    }
    save('grid'+on,grid,.31)
  }

  const build=clip(.98)
  build.brush(0,.184,.42,620)
  for(const [at,v] of [[.127,.87],[.31,.61],[.51,1]]){
    build.burst(at,.168,v,462,1.34)
    build.tone(at,.25,.64*v,201,111)
    build.latch(at,.55*v,.49,1.24)
  }
  build.ring(.51,.184,.58)
  build.tone(.538,.409,.17,466)
  save('upgrade',build,.274)

  const fix=clip(.81)
  fix.cloth(.002,.19,.46)
  for(let i=0;i<8;i++)fix.latch(.084+i*.018+i*i*.002,.24,1.32-i*.044,.61)
  fix.brush(.326,.109,.61,1130,2)
  fix.latch(.42,.89,.83)
  fix.ring(.429,.237,.72)
  fix.tone(.476,.319,.23,622)
  save('restore',fix,.261)

  const chest=clip(.96)
  chest.latch(.002,.79,.89)
  chest.latch(.16,.99,.83)
  chest.burst(.191,.286,.82,247,1.54)
  chest.brush(.223,.333,.341,876,12)
  chest.tone(.239,.359,.17,1093,709,.037)
  chest.latch(.521,.74,.55,1.43)
  chest.cloth(.54,.392,.55)
  save('cache',chest,.294)

  const rank=clip(1.72)
  for(const [i,f] of [311.13,466.16,622.25,932.33].entries()){
    const at=i*.123
    rank.tone(at,1.29,.41,f,f,.009)
    rank.tone(at+.018,.99,.15,f*1.005,f*1.005,.024)
    rank.tone(at,.42,.089,f*3.01)
  }
  rank.brush(.003,.519,.16,2790,1.88)
  rank.tone(.368,1.11,.37,155.56,155.56,.069)
  save('rank',rank,.216)

  const fail=clip(.574)
  for(const at of [0,.071,.176]){
    fail.burst(at,.062,.88,4030,1.21)
    fail.tone(at,.074,.28,1910,423)
    fail.burst(at,.098,.58,463,2)
  }
  fail.latch(.207,.48,1.14)
  fail.tone(.191,.38,.52,718,88)
  save('failure',fail,.224)
}
