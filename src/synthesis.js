import {pairTimes,rookDuration} from './timing.js'
import {bakeBlackout} from './blackout-audio.js'
import {bakeArmory} from './armory-sounds.js'
// Original game Foley. Render once to mono buffers, then vary layers independently.
const SR = 32000, tau = 2*Math.PI
const random = (a,b) => a+Math.random()*(b-a)
const noise = () => Math.random()*2-1

// Constant-peak bandpass with approximate RMS compensation across bandwidths.
function resonator(hz, q) {
  const w=tau*hz/SR, a=Math.sin(w)/(2*q), b=a/(1+a)
  const c=2*Math.cos(w)/(1+a), d=2*b-1, scale=.45*Math.sqrt(b)
  let x1=0, x2=0, y1=0, y2=0
  return x=>{
    const y=scale*(x-x2)+c*y1+d*y2
    x2=x1; x1=x; y2=y1; y1=y
    return y
  }
}

function sound(length,white=noise) {
  const data=new Float32Array(Math.ceil(SR*length))
  function mix(at,duration,fn) {
    const start=Math.round(SR*at)
    const size=Math.min(data.length-start, Math.round(SR*duration))
    for(let i=0;i<size;i++) data[start+i]+=fn(i/SR,i/size)*Math.min(1,(size-i)/80)
  }
  // Exponential decays. Durations are the time to -60 dB.
  function burst(at,duration,level,hz,q=.65,attack=.001) {
    const filter=resonator(hz,q)
    const decay=Math.exp(-6.9/(SR*duration))
    mix(at,duration,t=>filter(white())*(level*=decay)*Math.min(t/attack,1))
  }
  function tone(at,duration,level,start,end=start,attack=.001) {
    const decay=Math.exp(-6.9/(SR*duration)), slide=Math.exp(-17/(SR*duration))
    let phase=0, delta=start-end
    mix(at,duration,t=>{
      phase+=tau/SR*(end+(delta*=slide))
      return Math.sin(phase)*(level*=decay)*Math.min(t/attack,1)
    })
  }
  // Friction from cloth, surfaces, straps, and sliding parts.
  function brush(at,duration,level,hz,q=1,grit=.4) {
    const a=resonator(hz,q), b=resonator(hz*.7,q*1.4)
    let rough=0
    mix(at,duration,(t,u)=>{
      rough=rough*.978+.022*white()
      return ((1-u)*a(white())+u*b(white()))*level*Math.sin(u*Math.PI)*(1+grit*rough*6)
    })
  }
  // A cluster of inharmonic resonances and a second, duller contact.
  function latch(at,level,p=1,weight=1) {
    burst(at,.024,level*1.12,5720*p,.77,.00012)
    burst(at+.002,.038,level*.88,1970*p,2)
    burst(at+.009,.063,level*weight*1.08,540*p,1.4)
    tone(at+.008,.077,level*.28*weight,392*p,292*p)
    tone(at,.061,level*.21,1350*p,1240*p,.00035)
    tone(at+.001,.095,level*.137,3103*p)
    tone(at+.002,.13,level*.067,4885*p)
    burst(at+.017,.047,level*.5,3210*p,2)
    burst(at+.031,.052,level*.24,1100*p,1.7)
  }
  function ring(at,level,p=1) {
    for(const [hz,amp,s] of [[1890,.37,.16],[3057,.6,.21],[4417,.26,.28],[7522,.14,.19]]) {
      tone(at,s,level*amp,hz*p,hz*p,.00035)
    }
  }
  function cloth(at,duration,level) {
    brush(at,duration,level,503,1)
    brush(at,duration*.84,level*.45,3280,.65)
    brush(at+.014,duration*.87,level*.36,960,2)
  }
  return {data,mix,tone,burst,brush,latch,ring,cloth}
}

function bakeWeapons(save) {
  const cues=[
    [.25,.79,1.10,1.20],
    [...pairTimes,1.87,2.10],
    [.36,1.03,1.28,1.45]
  ]
  for(let i=0;i<3;i++) {
    const p=[1.12,.73,.91][i]
    const time=[1.50,rookDuration,1.85][i]
    const low=[73,49,88][i], sustain=[.37,.66,.285][i]
    for(let j=0;j<3;j++) {
      const a=sound(sustain*1.96+.23)
      const {tone,burst,latch}=a
      const f=random(.952,1.048)
      // Acoustic snap, a short tear and a layered low impact.
      burst(0,.018,3.3,7200,.63,.00006)
      burst(.0007,.043,2.6,3200*f,.83,.00016)
      burst(.001,.056,1.5,1250*p,1.2,.00019)
      burst(.002,sustain*.52,1.24,[1170,620,1970][i]*f,1.9)
      burst(.007,sustain,1.73,[335,173,490][i]*f,1.18)
      tone(.0004,.042,.75,1270*f,310*p,.00024)
      tone(.002,sustain,.83,234*p,low*f,.001)
      tone(.011,sustain*.74,.5,low*2.85,low*1.57)
      burst(.022,sustain*.94,.97,low*1.63,2)
      if(i===1) {
        burst(.009,.202,2.25,2170)
        burst(.021,.31,1.69,435)
        burst(.054,.21,.89,3810)
        tone(.039,.52,.69,107,52)
        burst(.089,.34,.89,277,.85,.014)
      } else {
        latch(.032,.42,p)
        burst(.045,.076,.6,1870)
      }
      // Diffuse body under the longer stereo room reflections.
      burst(.067,sustain*1.93,.64,355,.89,.017)
      burst(.129,sustain*1.35,.28,1230,.86,.024)
      burst(.18,sustain*1.35,.25,205,1,.031)
      save('shot'+i+j,a,[.85,.98,.74][i],1.38)
    }

    // Independent ejection motion, so the Rook has a pronounced second beat.
    const e=sound(i===1?.48:.18)
    if(i===1) {
      e.brush(0,.117,.83,1070,1.25,1)
      e.brush(.019,.093,.6,4310)
      e.latch(.08,1,.77,1.25)
      e.ring(.08,.11,1.04)
      e.brush(.15,.143,.79,1800,1,1)
      e.brush(.165,.12,.67,520)
      e.latch(.265,1.11,.81,1.46)
      e.latch(.285,.57,.92)
    } else {
      e.latch(0,.66,p)
      e.ring(.008,.18,p)
      e.burst(.03,.08,.48,4400,2.3)
    }
    save('cycle'+i,e,i===1?.395:.17)

    // Casing bounces use independent delays, pans, gain and pitch per shot.
    const c=sound(.77)
    for(let n=0;n<5;n++) {
      const at=[0,.16,.255,.312,.344][n], level=.66**n
      c.burst(at,.024,level*1.11,4160*p,1.3,.0003)
      c.burst(at+.003,.045,level*.81,1470*p,2.1,.0002)
      c.ring(at,level*(i===1?.29:.62),p*(1+noise()*.012))
      if(i===1) {
        c.tone(at,.09,level*.28,941,813)
        c.burst(at+.011,.047,level*.6,630)
      }
    }
    c.brush(.34,.22,.073,3200,2)
    save('case'+i,c,[.18,.194,.153][i])

    const dry=sound(.22)
    dry.latch(0,1,p,.7)
    dry.latch([.065,.098,.045][i],.37,p*1.19,.52)
    dry.tone(.003,.095,.17,1114*p)
    save('empty'+i,dry,.264)

    const holster=sound(.267)
    holster.cloth(0,.184,.71)
    holster.brush(.018,.123,.46,1860*p,1.23,.81)
    holster.burst(.117,.117,.67,311*p)
    holster.latch(.137,.54,p*.86,1.23)
    save('switch'+i,holster,.215)

    const draw=sound(.51)
    draw.cloth(0,.205,.79)
    draw.brush(.05,.127,.62,1470,1.1,.88)
    draw.latch(.12,.5,p*.91)
    draw.latch(.197,.85,p,i===1?1.54:1)
    draw.burst(.208,.17,.67,278*p)
    draw.ring(.211,.058,p*.8)
    save('draw'+i,draw,.274)

    const r=sound(time)
    r.cloth(0,cues[i][0],.38)
    r.brush(.03,.12,.39,1690)
    r.latch(.116,.29,p)
    if(i===1) {
      // Match the successive insertions and final motion in the Rook animation.
      for(const at of cues[i].slice(0,3)) {
        const pitch=random(.96,1.05)
        r.cloth(at-.28,.185,.3)
        r.ring(at-.174,.067,.86*pitch)
        r.brush(at-.127,.13,.41,1930)
        r.latch(at-.063,.31,1.2*pitch,.5)
        r.latch(at,.79,.76*pitch)
        r.burst(at+.031,.078,.56,3030)
        r.tone(at+.012,.145,.145,678*pitch,570*pitch)
        r.cloth(at+.067,.14,.19)
      }
    } else {
      const [release,seat]=cues[i]
      r.latch(release,.87,p)
      r.brush(release+.004,.137,.47,1550*p,1.7,.91)
      r.latch(release+.084,.48,p*.9)
      r.cloth(release+.13,(seat-release)*.58,.38)
      r.latch(seat-.192,.27,p*1.18)
      r.brush(seat-.13,.146,.59,1960*p,1.45,.87)
      r.burst(seat,.112,.85,344*p,.89)
      r.latch(seat,1,p*.86,1.53)
      r.tone(seat+.004,.137,.38,214*p,150*p)
      r.ring(seat+.006,.057,p)
      r.latch(seat+.038,.34,p*1.15)
    }
    const back=cues[i].at(-2), forward=cues[i].at(-1)
    r.brush(back-.123,.131,.55,1800*p,1.4,.88)
    r.latch(back,.86,p*.91)
    r.brush(back+.019,forward-back,.5,2770*p,1.9,.9)
    r.latch(forward,1.03,p,1.28)
    r.ring(forward+.002,.075,p)
    r.cloth(forward+.022,time-forward-.022,.3)
    save('reload'+i,r,.419)
  }
}

function bakeMovement(save) {
  // Alternate heel and sole timing. Add surface-specific contact, grit and scuff.
  for (let i=0;i<4;i++) for(let j=0;j<4;j++) {
    const s=sound(.46), f=random(.9,1.08), at=random(.042,.078)
    const {tone,burst,brush}=s
    const hard=i===0||i===2
    tone(0,.155,.36,126*f,74*f,.004)
    burst(0,.16,.91,153*f,1.8,.002)
    burst(.009,.112,.65,381*f,1.1)
    burst(at,.177,.95,259*f,1.5)
    tone(at,.17,.2,104*f,61*f,.004)
    brush(at+.018,.094,.28,464*f,2)
    if(i===0) {
      burst(.001,.067,.85,1780*f)
      brush(at-.026,.152,.34,1770*f,.9,.82)
      burst(at,.089,.55,910*f,1.4)
    } else if(i===1) {
      burst(.014,.27,.74,810*f)
      brush(.027,.2,.5,3720*f,.84,.96)
      brush(at,.27,.38,2250*f,1.78)
      const snap=random(.067,.125)
      burst(snap,.044,.69,1740*f,2)
      burst(snap+.006,.062,.48,4820*f)
    } else if(i===2) {
      tone(.01,.18,.22,335*f,254*f)
      burst(.005,.082,.7,2780*f,1.6)
      burst(at,.117,.62,737*f,2.6)
      burst(at+.024,.17,.54,1340*f,1.9)
      brush(at+.021,.099,.22,1900*f,2.7,.73)
    } else {
      brush(0,.24,.48,2610*f,1.6,.8)
      brush(.046,.241,.32,1420*f,2.3)
      burst(at,.203,.68,533*f,1.4)
    }
    for(let k=0;k<[24,63,4,42][i];k++) {
      const t=random(.006,hard?.159:.225)
      burst(t,random(.017,.042),random(.09,.41)*(1-t*3),random(1030,6120),2.9)
    }
    save('step'+i+j,s,[.178,.186,.166,.153][i])
  }

  for(let i=0;i<3;i++) {
    const a=sound(.4)
    a.cloth(0,.19,.84)
    a.cloth(.102,.13,.35)
    a.latch(random(.05,.11),.29,random(.8,1.3))
    a.ring(.137,.066,.77)
    save('gear'+i,a,.061)
    const water=sound(.4)
    water.brush(.02,.157,.52,3720,1,.67)
    water.burst(.004,.149,.93,1200)
    for(let j=0;j<18;j++) {
      const t=random(.015,.21)
      const p=random(630,1450)
      water.tone(t,.041,.085,p,p*1.77)
      water.burst(t,.04,.24,p*2.2)
    }
    save('water'+i,water,.092)
  }

  const jump=sound(.54)
  jump.cloth(.01,.29,.75)
  jump.brush(0,.12,.71,1100,.88,.73)
  jump.tone(0,.24,.44,130,73)
  jump.latch(.099,.29,.77)
  jump.latch(.182,.14,.99)
  save('jump',jump,.198)
  const land=sound(.68)
  land.tone(.002,.29,.75,116,51,.003)
  land.burst(0,.24,1.03,217,1.3)
  land.burst(.051,.22,.94,132,1.8)
  land.burst(.067,.26,.86,380)
  land.cloth(.05,.33,.64)
  land.cloth(.215,.26,.27)
  land.latch(.091,.42,.7)
  land.ring(.136,.075,.83)
  save('land',land,.366)
}

function bakePlayer(save) {
  for(let i=0;i<3;i++) {
    const exhale=sound(1.27)
    const p=random(.9,1.09)
    exhale.brush(.003,.363,.4,1160*p,4)
    exhale.brush(.03,.319,.27,2690*p,3)
    exhale.brush(.423,.54,.77,627*p,2.7)
    exhale.brush(.462,.55,.43,1160*p,4)
    exhale.brush(.51,.581,.14,2756*p,2.4)
    save('breath'+i,exhale,.132)

    const voice=sound(.695)
    const a=resonator(564*p,5.5), b=resonator(1212*p,8), c=resonator(2427*p,7)
    let phase=0, air=0
    voice.mix(.004,.31+i*.056,(t,u)=>{
      air=.951*air+.049*noise()
      phase+=tau/SR*p*(94+61*Math.sin(Math.PI*u*1.53)+3*Math.sin(162*t)+air*41)
      const drive=Math.max(0,Math.sin(phase))**4+noise()*(.114+.19*u)
      const tract=a(drive)+.73*b(drive)+.26*c(drive)
      return (tract+.32*Math.sin(phase))*Math.min(1,32*t)*(1-u)**1.52
    })
    voice.brush(.114,.42,.45,612*p,2.4)
    save('grunt'+i,voice,.236)

    const hit=sound(.49)
    hit.tone(.001,.153,.5,267,71)
    hit.burst(.003,.118,1.33,510*p)
    hit.burst(.007,.077,1.37,2040*p)
    hit.burst(.029,.167,1.12,924*p)
    hit.burst(.042,.166,.63,263*p)
    for(let j=0;j<21;j++) {
      const t=random(.017,.176), f=random(350,1400)
      hit.tone(t,.038,.129,f*1.82,f)
      hit.burst(t,.052,.34,f*2)
    }
    save('hit'+i,hit,.457)
  }

  const shove=sound(.514)
  shove.cloth(0,.21,.69)
  shove.brush(.036,.166,.66,184)
  shove.brush(.066,.136,.4,940)
  shove.latch(.091,.34,.74)
  shove.cloth(.25,.183,.41)
  save('shove',shove,.238)
  const pulse=sound(.498)
  pulse.tone(.003,.21,.88,83,47,.023)
  pulse.tone(.162,.25,.59,102,56,.014)
  pulse.burst(0,.36,.68,106,1.2,.04)
  save('pulse',pulse,.208)
  const kill=sound(.55)
  kill.burst(.001,.145,1.31,1225)
  kill.burst(.021,.311,1.12,305)
  kill.tone(.008,.211,.78,490,62)
  kill.tone(.026,.161,.19,2081,1240)
  kill.ring(.027,.073,.63)
  save('kill',kill,.36)
  const hurt=sound(1.26)
  hurt.burst(0,.142,1.31,1170)
  hurt.burst(.01,.397,1.27,294)
  hurt.tone(.008,.68,.91,146,42)
  hurt.tone(.036,1.19,.052,2380,2120,.052)
  hurt.cloth(.105,.41,.46)
  save('hurt',hurt,.563)
}

function bakeSignals(save) {
  const pickup=sound(.67)
  pickup.cloth(0,.233,.67)
  pickup.latch(.033,.72,1.1)
  pickup.ring(.089,.131,.77)
  pickup.tone(.03,.28,.23,622)
  pickup.tone(.131,.43,.19,932)
  save('pickup',pickup,.237)
  const heal=sound(1.15)
  heal.cloth(0,.173,.52)
  heal.latch(.026,.35,1.25)
  for(let i=0;i<32;i++) {
    const at=.125+.0037*i+random(0,.003)
    heal.burst(at,.022,random(.21,.58),random(1470,4860),1.3)
  }
  heal.cloth(.244,.22,.68)
  heal.burst(.36,.49,.59,1190,1.34,.035)
  heal.brush(.414,.322,.29,3710)
  heal.tone(.485,.49,.11,622,622,.015)
  heal.tone(.582,.518,.105,1244,1244,.021)
  save('heal',heal,.26)
  const beacon=sound(1.68)
  beacon.latch(.013,.68,.77)
  beacon.brush(.053,.194,.55,2770,1.3)
  for(let j=0;j<3;j++) {
    beacon.burst(.176+.18*j,.197,.36,2860,2,.02)
    beacon.tone(.176+.18*j,.44,.39,1244,1244,.014)
  }
  beacon.brush(.681,.46,.19,1680,2.4)
  save('beacon',beacon,.291)
  for(const win of [true,false]) {
    const s=sound(4.53)
    const notes=win?[77.78,233.08,311.13,466.16,622.25]:[73.42,146.83,138.59,69.3,36.71]
    notes.forEach((f,j)=>{
      s.tone(j*.23,3.48,.41,f*1.01,f,.073)
      s.tone(j*.23,2.96,.17,f*2.01,f*2.01,.046)
      s.tone(j*.23+.012,2.48,.16,f*.997,f*.997,.029)
    })
    s.burst(0,2.34,1.39,128,.5,.065)
    save(win?'win':'lose',s,win?.355:.361)
  }
}

export function synthesize() {
  const clips={}
  function save(key,{data},level,drive=1.09) {
    let peak=.0001
    for(let i=0;i<data.length;i++) {
      data[i]=Math.tanh(data[i]*drive)
      peak=Math.max(peak,Math.abs(data[i]))
    }
    for(let i=0;i<data.length;i++)data[i]=data[i]*level/peak
    clips[key]=data
  }
  bakeWeapons(save)
  bakeMovement(save)
  bakePlayer(save)
  bakeSignals(save)
  bakeBlackout(save,sound,resonator,SR)
  bakeArmory(save,sound,SR)
  let seed=0x7b6d29
  const environment=palette(()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296))
  return {clips,environment,seed,rate:SR}
}

// Greyhaven wildlife, weather and debris.
function palette(rnd) {
  const clips = new Map()
  const range=(a,b)=>a+(b-a)*rnd()
  function begin(name,length,peak,draw) {
    const data = new Float32Array(Math.floor(length*SR))
    function layer(at,duration,level,attack,fn) {
      const start=Math.round(at*SR)
      const n=Math.min(data.length-start,Math.ceil(duration*SR))
      for(let j=0;j<n;j++) {
        const t=j/SR, f=fn(t,j/n)
        data[start+j]+=level*f*Math.min(1,t/attack,(n-j)/100)
      }
    }
    // A freely decaying vibration at one of the material's resonant frequencies.
    function mode(at,freq,duration,level,attack=.00033,drop=0) {
      let phase=0
      const step=tau*freq/SR
      if(!drop) {
        const start=Math.round(at*SR)
        const n=Math.min(data.length-start,Math.ceil(duration*SR))
        const r=Math.exp(-6.9/n),a=2*r*Math.cos(step),b=r*r
        let y0=Math.sin(step),y1=0
        for(let j=0;j<n;j++){
          data[start+j]+=level*y0*Math.min(1,j/(attack*SR),(n-j)/100)
          const next=a*y0-b*y1
          y1=y0;y0=next
        }
        return
      }
      layer(at,duration,level,attack,(t,u)=>{
        phase+=step*(1+drop*Math.exp(-21*u))
        return Math.sin(phase)*Math.exp(-6.9*u)
      })
    }
    // Damped band of texture, used for both the initial strike and falling dust.
    function rasp(at,freq,duration,level,q=.7,attack=.0004) {
      const w=tau*freq/SR, alpha=Math.sin(w)/(2*q)
      const a=2*Math.cos(w)/(1+alpha),b=(alpha-1)/(1+alpha)
      const c=Math.sqrt(alpha)/(1+alpha)
      let y0=0,y1=0,x1=0,x2=0
      layer(at,duration,level,attack,(t,u)=>{
        const x=2*rnd()-1
        const y=a*y0+b*y1+c*(x-x2)
        x2=x1;x1=x;y1=y0;y0=y
        return y*Math.exp(-6.7*u)
      })
    }
    draw({mode,rasp,layer})
    let max=.00001
    for(let j=0;j<data.length;j++) {
      data[j]=Math.tanh(data[j]*1.65)
      max=Math.max(max,Math.abs(data[j]))
    }
    for(let j=0;j<data.length;j++)data[j]*=peak/max
    clips.set(name,data)
  }
  for(let k=0;k<2;k++) {
    const pitch=k?1.16:.94
    for(let i=0;i<2;i++) {
      const suffix=i+'-'+k
      begin('glass'+suffix,i?1.68:.49,i?.41:.25,({mode,rasp})=>{
        // First a flexing pane and central fracture, then a widening avalanche
        // with three distinct bounces for each of the larger shards.
        mode(0,309*pitch,.18,.29,.0006,1.2)
        rasp(0,2700,.06,.94);rasp(.005,6200,.13,.76)
        for(const f of [730,1840,2960,4240])mode(.004,f*pitch,.17,.094)
        if(i){
          rasp(.053,4300,.64,.48,.71,.054)
          rasp(.24,7400,.9,.29,.9,.087)
          rasp(.33,1050,.55,.26,1,.036)
        }
        for(let j=0;j<(i?86:7);j++) {
          const at=i?.023+rnd()**1.2*.85:rnd()*.16
          const f=range(1420,6770),v=range(.03,.14)*(1-at*.65)
          const interval=range(.029,.112)
          for(let n=0;n<(i&&j%4===0?3:1);n++){
            const a=at+interval*(n===2?1.54:n),gain=v*(.56**n)
            mode(a,f,range(.089,.36),gain)
            mode(a,f*1.652,range(.068,.17),gain*.43)
            rasp(a,7080,.059,gain*2.25,1.1)
          }
        }
      })
      begin('wood'+suffix,i?1.28:.35,i?.44:.23,({mode,rasp})=>{
        mode(0,143*pitch,.29,.45,.0007,.43)
        mode(.006,404*pitch,.175,.24)
        rasp(.001,817,.097,1.08)
        rasp(.002,3800,.054,.54)
        if(!i)return
        // A bent board tears along the grain, drops and rolls to a stop.
        rasp(.021,210,.51,.62,.56,.021)
        for(let j=0;j<42;j++){
          const a=.014+rnd()**1.6*.315
          const f=range(350,810)*(1.5-a*2.2)
          mode(a,f,.065,.16,.0003,.53)
          rasp(a,range(1030,4830),.042,range(.22,.51),2)
        }
        for(let j=0;j<6;j++) {
          let a=range(.17,.42),f=range(132,410)
          for(let b=0;b<4;b++){
            const v=.33*(.66**b)
            mode(a,f,.165,v,.0006,.088)
            mode(a,f*2.73,.086,v*.64)
            rasp(a,f*4,.065,v*1.8)
            a+=range(.116,.175)*.57**b
          }
        }
      })
      begin('metal'+suffix,i?1.95:.98,i?.43:.235,({mode,rasp})=>{
        const f=(i?111:300)*pitch
        const ring=(a,base,g,sustain)=>{
          rasp(a,4700,.069,.75*g)
          rasp(a+.004,870,.195,.69*g)
          // Inharmonic modes and closely spaced doublets create beating.
          for(const [j,m] of [1,1.47,2.92,4.08,6.79,9.3,12.67,15.91,23.14].entries()){
            const gain=g*(j===1?.28:.15)/(1+.071*j)
            const freq=m*base
            mode(a,freq,sustain*(1-j*.06),gain)
            mode(a+.004,freq+range(1,6),sustain*.87,gain*.72)
          }
        }
        ring(0,f,1,i?1.54:.86)
        if(i) {
          rasp(.041,241,.58,.79,.6,.036)
          ring(.187,f*.763,.69,1.53)
          ring(.393,f*1.51,.48,.94)
          for(let j=0;j<16;j++) {
            const a=range(.21,.74)
            mode(a,range(710,4400),range(.18,.43),.054)
            rasp(a,2700,.06,.22,1.27)
          }
        }
      })
      begin('stone'+suffix,i?1.76:.49,i?.45:.24,({mode,rasp})=>{
        mode(0,(i?58:135)*pitch,.26,.51,.001,1.89)
        rasp(.001,930,.112,.94,.78)
        rasp(.006,4290,.17,.58)
        if (i){
          rasp(.028,86,1.1,1.16,.73,.039)
          rasp(.098,290,.86,.79,.65,.083)
          rasp(.15,4100,1.49,.31,.41,.13)
        }
        for(let j=0;j<(i?73:7);j++){
          const a=rnd()**1.6*(i?1.22:.22)
          const f=range(i?104:277,935)
          const v=range(.06,.39)*(1-.63*a)
          rasp(a,f*1.5,range(.059,.129),v*2,1.8)
          mode(a,f,.074,v,.0006,.22)
          rasp(a+.006,range(1440,4680),.035,v,2.1)
        }
      })
    }
  }
  // A distant siren with reflected overtones and high frequencies lost to distance.
  begin('siren',6.5,.061,({layer})=>{
    let phase=0
    layer(0,6.5,1,.79,(t,u)=>{
      const rise=.5-.5*Math.cos(tau*u*2.42)
      phase+=tau/SR*(334+rise**.82*301)*(.996+.012*Math.sin(t))
      return (Math.sin(phase)+.28*Math.sin(phase*2)+.055*Math.sin(phase*3))*Math.sin(Math.PI*u)**1.3
    })
  })
  begin('rattle',1.76,.09,({mode,rasp})=>{
    for(let j=0;j<11;j++){
      const a=.046*j+.0038*j*j
      const v=.15*Math.sin(1.18*j)**2
      rasp(a,2420,.137,v)
      mode(a,431,.61,v*.27)
      mode(a,674,.43,v*.28)
      mode(a,940,.28,v*.14)
    }
    rasp(.28,370,.64,.074,1.9,.042)
  })
  begin('rook',.66,.14,({layer})=>{
    let phase=0
    layer(0,.66,.5,.068,(t,u)=>{
      const arch=Math.sin(Math.PI*u)
      phase+=tau*(343+149*arch+5*Math.sin(123*t)+range(-68,68))/SR
      const throat=Math.sin(2*phase)+.67*Math.sin(3*phase)+.25*Math.sin(5*phase)
      return arch**1.59*(throat+range(-.26,.26))*(1+.34*Math.sin(206*t))
    })
  })
  begin('thrush',1.27,.082,({layer})=>{
    for(const [a,d,lo,hi] of [[0,.28,1770,2880],[.34,.11,2980,2510],[.52,.16,2040,2410],[.74,.27,2280,1980]]){
      let phase=0
      layer(a,d,1,.02,(t,u)=>{
        phase+=tau/SR*(lo+(hi-lo)*Math.sin(u*1.72)+67*Math.sin(132*t))
        return (Math.sin(phase)+.085*Math.sin(phase*2))*Math.sin(Math.PI*u)**1.3
      })
    }
  })
  begin('branch',1.49,.11,({rasp,mode})=>{
    rasp(0,1950,1.35,.24,.57,.096)
    for(let i=0;i<48;i++){
      const at=rnd()**1.5*.94
      rasp(at,range(1270,6200),range(.055,.23),range(.054,.17),1.32)
      mode(at,range(860,1630),.042,.034)
    }
    rasp(.297,910,.12,.35);mode(.298,313,.153,.09)
  })
  begin('cricket',.95,.047,({layer})=>{
    for(let i=0;i<9;i++){
      const a=(i%3)*.043+Math.floor(i/3)*.29
      layer(a,.031,1,.009,(t,u)=>Math.sin(tau*t*(4050+170*u))*Math.sin(u*Math.PI)**2)
    }
  })
  begin('drip',.32,.092,({mode,rasp})=>{
    rasp(0,3220,.063,.44)
    mode(.003,1430,.092,.57,.004,-.4)
    mode(.019,2640,.087,.28,.005,-.45)
  })
  // Broadband initial crack gives way to several low frequency fronts
  // reflected off the hills. Separate tails overlap and pan in playback.
  begin('thunder',4.45,.57,({rasp,mode})=>{
    rasp(0,2100,.23,.24,.82,.002)
    rasp(.005,380,.59,.69,.62,.008)
    rasp(.022,103,.97,.85,.72,.026)
    mode(.019,62,1.22,.18,.016,.92)
    for(const [at,level] of [[.14,.81],[.35,.53],[.63,.42],[1.12,.51],[1.92,.28],[2.28,.19]]){
      rasp(at,range(48,83),2.16,level,.91,.116)
      rasp(at+.027,range(92,170),1.96,.57*level,.6,.075)
      rasp(at+.06,range(218,426),1.62,.23*level,.55,.19)
    }
  })
  return clips
}
