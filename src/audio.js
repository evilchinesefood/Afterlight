// All sounds are synthesized here. One-shots are baked once, keeping combat cheap.
const SR = 32000, tau = 2 * Math.PI
const clamp = v => Math.max(0, Math.min(1, v))
const random = (a,b) => a + Math.random() * (b-a)
const noise = () => Math.random() * 2 - 1

// Constant-peak resonator with approximate RMS compensation for narrow bands.
function formant(hz, q) {
  const w = tau * hz / SR, a = Math.sin(w) / (2*q)
  const b = a / (1+a), c = 2 * Math.cos(w)/(1+a), d = 2*b-1
  const scale = .45 * Math.sqrt(b)
  let x1=0, x2=0, y1=0, y2=0
  return x => {
    const y = scale*(x-x2) + c*y1 + d*y2
    x2=x1; x1=x; y2=y1; y1=y
    return y
  }
}

function sound(length) {
  const data = new Float32Array(Math.ceil(SR * length))
  function mix(at, dur, fn) {
    const start = Math.floor(SR*at), n = Math.min(data.length-start, Math.ceil(SR*dur))
    for (let i=0;i<n;i++) {
      const t = i/SR
      data[start+i] += fn(t,i/n)*Math.min(1, (n-i)/80)
    }
  }
  // Sharp transient with exponential tail. All decays are in seconds to -60 dB.
  function rush(at, dur, gain, hz, q=.65, attack=.001) {
    const filter = formant(hz,q)
    mix(at, dur, (t,u) => filter(noise())*gain*Math.exp(-6.9*u)*Math.min(t/attack,1))
  }
  function tone(at, dur, gain, start, end=start, attack=.001) {
    let phase=0
    mix(at, dur, (t,u) => {
      phase += tau/SR*(end+(start-end)*Math.exp(-16*u))
      return Math.sin(phase)*gain*Math.exp(-6.9*u)*Math.min(t/attack,1)
    })
  }
  function click(at, gain, pitch=1) {
    rush(at,.038,1.2*gain,3900*pitch,1.4)
    tone(at,.038,.44*gain,2320*pitch,1920*pitch)
    rush(at+.007,.068,1.5*gain,830*pitch)
    tone(at+.008,.066,.37*gain,382*pitch,310*pitch)
    tone(at+.002,.12,.08*gain,4800*pitch)
  }
  return {data, mix, rush, tone, click}
}

function bake(send) {
  function save(name,data,level) {
    let peak=.0001
    for (let j=0;j<data.length;j++) {
      data[j]=Math.tanh(data[j]*1.55)
      peak=Math.max(peak,Math.abs(data[j]))
    }
    for(let j=0;j<data.length;j++) data[j]*=level/peak
    send(name,data)
  }

  // Different transient, weight and tail for each fictional weapon.
  for (let i=0; i<3; i++) {
    const {data,tone,rush,click} = sound(1.45)
    const low = [68,46,81][i], sustain = [.39,.65,.24][i]
    rush(0,.058,2.9,5100,.6,.00015)
    rush(.002,sustain*.55,2.1,[1100,560,1650][i],1)
    rush(.008,sustain,1.35,[290,185,340][i],1)
    tone(.001,sustain,.98,285,low,.0006)
    tone(.014,sustain,.45,low*2.5,low*1.27)
    if (i===1) {
      rush(.018,.24,1.9,2100)
      rush(.039,.38,1.2,500)
      tone(.04,.47,.53,98,55)
      rush(.41,.25,.68,1400,1,.044)
      click(.46,.74,.69)
      click(.66,.82,.95)
    } else {
      click(.031,.5,1.14)
      for (let j=0;j<3;j++) {
        const at = .31+.2*j-.024*j*j, vol=.036/(1+j)
        tone(at,.18,vol,3261)
        tone(at,.24,vol*.65,5703)
        rush(at,.036,vol*1.6,4500)
      }
    }
    rush(.085,sustain*1.8,.52,340,.8,.025)
    rush(.136,sustain*1.6,.21,1230,.8,.025)
    save('shot'+i,data,[.81,.93,.72][i])
    const r = sound(1.65), p=[1.13,.78,.92][i]
    r.rush(0,.42,.53,725,.6,.06)
    r.click(.1,.85,p)
    r.click(.19,.46,p*.8)
    r.rush(.27,.27,.62,1700,1,.045)
    r.rush(.55,.38,.66,340,.8,.08)
    r.click(.65,1,p*.82)
    r.click(.7,.54,p)
    r.rush(.87,.21,.55,2600,1,.04)
    r.click(.96,.93,p*1.1)
    if (i!==0) r.click(1.19,.9,p*.85)
    save('reload'+i,r.data,.36)
    const s = sound(.43)
    s.rush(0,.37,1,420,.6,.042)
    s.rush(.05,.26,.51,3000,.5,.056)
    s.click(.16,.67,p)
    save('switch'+i,s.data,.225)
  }

  for (let i=0;i<2;i++) {
    const {data,rush,tone} = sound(.47)
    tone(0,.17,.46,115,73,.007)
    rush(.004,.16,.86,173,1.6)
    rush(.054,.26,.94,300,.65,.008)
    rush(.047,.23,.58,i?2800:1200,.7,.019)
    // Crackling leaves and grit
    for (let j=0;j<(i?48:14);j++) {
      const at=random(.008,.24)
      rush(at,.034,random(.1,.56)*(1-at*3),random(1250,6510),2.5)
    }
    if (i) rush(.095,.36,.85,4900,.68,.031)
    save('step'+i,data,.155)
  }
  for (const kind of ['stone','wood','glass','hit','kill','hurt','empty']) {
    const {data,rush,tone,click} = sound(1.32)
    if (kind==='glass') {
      rush(0,.135,1.45,3300)
      rush(.014,.46,.83,6700)
      for (let i=0; i<80; i++) {
        const at = Math.random()**2 * .85, p = random(1500,7100), a = random(.042,.165)*(1-at)
        tone(at,random(.15,.47),a,p)
        tone(at+.011,.26,a*.45,p*1.47)
        rush(at,.043,a*1.42,5100,2)
      }
    } else if (kind==='stone'||kind==='wood') {
      const wood=kind==='wood'
      tone(0,.24,.58,wood?280:146,wood?149:61)
      rush(.002,.27,1.45,wood?1320:520,.6)
      rush(.022,.53,.78,wood?480:224,2)
      for(let i=0;i<36;i++) {
        const at=Math.random()**2*.65
        rush(at,random(.048,.16),random(.19,.88)*(1-at),random(657,4100),2.2)
        tone(at,.09,.12*(1-at),random(320,810),random(240,450))
      }
    } else if (kind==='empty') {
      click(0,.62)
      click(.076,.31,1.3)
    } else {
      tone(0,.21,.67,210,67,.001)
      rush(.002,.16,1.8,466)
      rush(.011,.15,1.25,1730)
      for(let j=0;j<22;j++) {
        tone(random(.023,.16),.037,.112,random(1200,2400),random(400,970))
      }
      if (kind==='kill') {
        rush(.04,.49,1.23,225)
        tone(.03,.38,.56,480,51)
        tone(.06,.18,.32,1950,1150)
      }
      if (kind==='hurt') {
        tone(.003,.68,1.17,146,43)
        rush(.03,.9,1.12,250,.65,.05)
        tone(.038,1.28,.059,2330,2130,.048)
      }
    }
    save(kind,data,{glass:.39,wood:.42,stone:.37,hit:.44,kill:.56,hurt:.64,empty:.19}[kind])
  }
  // Noisy, irregular glottal pulses through resonances that shift with the vowel.
  for (let i=0;i<4;i++) {
    const crow=i===3, len=[1.41,1.2,1.65,.54][i]
    const {data,mix} = sound(len)
    const a=formant(crow?1090:420,5), b=formant(crow?2010:830,7)
    const c=formant(crow?3180:1400,8), d=formant(2670,6)
    let phase=0, air=0
    mix(0,len,(t,u)=>{
      const pulse=Math.sin(Math.PI*u), vowel=clamp(2.1*pulse-.8+.22*Math.sin(18*t))
      const f=[52,78,46,365][i]*(.74+.46*pulse+.18*Math.sin(t*(8+i))+.035*Math.sin(t*161))
      air=.925*air+.075*noise()
      phase+=tau*f/SR*(1+air*.78)
      const drive=(Math.sin(phase*0.5)>.22?.57:1)*(Math.max(0, Math.sin(phase))**5) + noise()*(crow?.135:.061)
      const tract=(1.32-vowel)*a(drive)+(.36+vowel)*b(drive)+.53*c(drive)+.27*d(drive)
      return tract * Math.min(1,t*16) * pulse**.67 * (1+.42*Math.sin(26*t)*Math.cos(9*t))
    })
    save(crow?'crow':'growl'+i,data,crow?.19:.40)
  }

  for (const key of ['pickup','heal','beacon','win','lose','pulse']) {
    const {data,rush,tone,click} = sound(key==='pulse'?.55:3.9)
    if (key==='pickup'||key==='heal') {
      rush(0,.33,.69,1290,.75,.01)
      click(.035,.52)
      tone(.02,.28,.28,622)
      tone(.115,.38,.25,key==='heal'?1244:932)
      if (key==='heal') rush(.07,.89,.64,2900,.7,.15)
    } else if (key==='pulse') {
      tone(.003,.21,.88,83,47,.023)
      tone(.162,.25,.59,102,56,.014)
      rush(0,.36,.68,106,1.2,.04)
    } else if (key==='beacon') {
      for (let i=0;i<3;i++) {
        rush(.18*i,.23,.52,2400,1,.028)
        tone(.18*i,.44,.43,1244,1244,.016)
      }
    } else {
      const notes=key==='win'?[77.78,233.08,311.13,466.16,622.25]:[73.42,146.83,138.59,69.3,36.71]
      notes.forEach((f,i)=>{
        tone(i*.23,2.88,.55,f*1.01,f,.073)
        tone(i*.23,2.3,.18,f*2.01,f*2.01,.046)
      })
      rush(0,2.34,1.39,128,.5,.065)
    }
    save(key,data,{pickup:.22,heal:.26,beacon:.23,win:.37,lose:.38,pulse:.22}[key])
  }
}

export function makeAudio() {
  let ac, master, bus, echo, wind, tension, woodlands
  let nextCrow=3, nextAlarm=8, nextPulse=0, lastUpdate=-1
  let volumeLevel=.82, live=false, lastGrowl=-1
  const clips={}
  function save(name,data) {
    const buffer=new AudioBuffer({numberOfChannels:1,length:data.length,sampleRate:SR})
    buffer.copyToChannel(data,0)
    clips[name]=buffer
  }
  if (window.AudioContext) bake(save)

  function init() {
    if (!window.AudioContext) return
    ac=new AudioContext({latencyHint:'interactive'})
    const gain=(value,out)=>{
      const g=ac.createGain()
      g.gain.value=value
      g.connect(out)
      return g
    }
    master=gain(volumeLevel,ac.destination)
    bus=ac.createDynamicsCompressor()
    bus.threshold.value=-10
    bus.knee.value=10
    bus.ratio.value=6
    bus.attack.value=.003
    bus.release.value=.19
    bus.connect(master)

    // Shared stereo reflections, with a longer diffuse tail in town.
    const convolver=ac.createConvolver()
    const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*1.42),ac.sampleRate)
    for(let i=0;i<2;i++) {
      const channel=ir.getChannelData(i)
      let low=0
      for(let n=0;n<channel.length;n++) {
        const t=n/ac.sampleRate
        low=low*.67+noise()*.33
        if(t>.025) channel[n]=low*Math.exp(-t*4.8)
      }
      for (const time of [.041,.086,.171,.28]) channel[Math.floor((time+.003*i)*ac.sampleRate)]+=5*Math.exp(-time*6)
    }
    convolver.buffer=ir
    echo=gain(.39,bus)
    convolver.connect(echo)
    echo.input=convolver
    // Stereo air and rustling canopy. Slow automation runs entirely in Web Audio.
    const airBuffer=ac.createBuffer(1,SR*5,SR)
    const airData=airBuffer.getChannelData(0)
    for(let n=0;n<airData.length;n++) airData[n]=noise()
    const osc=(hz,level,out,type='sine')=>{
      const o=ac.createOscillator()
      o.frequency.value=hz
      o.type=type
      o.connect(gain(level,out))
      o.start()
    }
    function layer(freq,level,pan,rate,out) {
      const n=ac.createBufferSource()
      const filter=ac.createBiquadFilter()
      const panner=ac.createStereoPanner()
      panner.pan.value=pan
      filter.type='bandpass'
      filter.frequency.value=freq
      filter.Q.value=1.45
      n.buffer=airBuffer
      n.loop=true
      n.playbackRate.value=rate
      n.connect(filter).connect(panner)
      const g=gain(level,out)
      panner.connect(g)
      osc(.065*rate,level*.52,g.gain)
      osc(.123*rate,freq*.33,filter.frequency)
      n.start(0,random(0,4.8))
    }
    const ambience=gain(.57,bus)
    wind=gain(1,ambience)
    woodlands=gain(.08,ambience)
    tension=gain(0,ambience)
    layer(142,.38,-.51,.73,wind)
    layer(272,.23,.65,.94,wind)
    layer(670,.067,-.32,.82,wind)
    layer(3200,.054,.47,1.21,woodlands)
    layer(1380,.094,-.5,.89,woodlands)
    const drone=gain(.037,ambience)
    osc(.061,.014,drone.gain)
    for(const hz of [38.89,58.27,77.78,78.05,116.54,155.56]) {
      osc(hz,Math.min(.63,43/hz),drone)
    }
    for(const hz of [73.42,74.1,110,146.83,219.6,220.3,233.08]) {
      osc(hz,.015,tension,'triangle')
    }
  }

  function emit(key,vol,pan,rate,at=0) {
    if (!clips[key]) return
    const source=ac.createBufferSource()
    source.buffer=clips[key]
    source.playbackRate.value=rate
    const p=ac.createStereoPanner()
    p.pan.value=Math.min(1,Math.max(-1,pan))
    const g=ac.createGain()
    g.gain.value=vol
    source.connect(g).connect(p)
    p.connect(bus)
    p.connect(echo.input)
    source.start(ac.currentTime+at)
  }
  function play(name,param=0,pan=0) {
    if (!live) return
    let level=1, rate=random(.96,1.04)
    if (name==='growl') {
      if (ac.currentTime-lastGrowl<.33) return
      lastGrowl=ac.currentTime
      level=clamp(param)
      name+=Math.floor(random(0,3))
      rate=random(.82,1.21)
    } else if (['shot','reload','switch','step'].includes(name)) {
      if (name==='step') rate=random(.86,1.16)
      name+=Number(param)
    } else if (name==='win'||name==='lose') rate=1
    emit(name,level,pan,rate)
  }
  function alarm(now) {
    const o=ac.createOscillator(), g=ac.createGain(), p=ac.createStereoPanner()
    o.type='triangle'
    o.frequency.setValueAtTime(311,now)
    for (let i=0;i<3;i++) {
      o.frequency.exponentialRampToValueAtTime(489,now+1.12+i*2.7)
      o.frequency.exponentialRampToValueAtTime(311,now+2.7+i*2.7)
    }
    g.gain.setValueAtTime(0,now)
    g.gain.linearRampToValueAtTime(.012,now+2.8)
    g.gain.linearRampToValueAtTime(0,now+8.1)
    p.pan.value=random(-.8,.8)
    o.connect(g).connect(p)
    p.connect(bus)
    p.connect(echo.input)
    o.start(now)
    o.stop(now+8.1)
  }
  function update(danger=0,forest=0) {
    if (!live) return
    const now=ac.currentTime
    if (now-lastUpdate<.066) return
    lastUpdate=now
    danger=clamp(danger)
    forest=clamp(forest)
    tension.gain.setTargetAtTime(danger,now,.6)
    wind.gain.setTargetAtTime(1-.24*danger,now,.6)
    woodlands.gain.setTargetAtTime(.08+forest,now,.85)
    echo.gain.setTargetAtTime(.39-.25*forest,now,.75)
    if (now>nextCrow) {
      const pan=random(-.9,.9), rate=random(.79,1.08)
      for(let j=0;j<3;j++) emit('crow',.35+forest*.28,pan,rate+random(-.06,.06),.67*j)
      nextCrow=now+random(14,32)
    }
    if (now>nextAlarm) {
      if (forest<.45) alarm(now)
      nextAlarm=now+random(30,62)
    }
    if (danger>.37 && now>nextPulse) {
      emit('pulse',danger,0,.96+danger*.18)
      nextPulse=now+1.07-danger*.57
    }
  }
  return {
    start() {
      if (!ac) init()
      if (!ac) return
      live=true
      if (ac.state!=='running') ac.resume().catch(()=>{})
    },
    pause() {
      live=false
      if (ac) ac.suspend().catch(()=>{})
    },
    volume(value) {
      volumeLevel=clamp(value)
      if (master) master.gain.setTargetAtTime(volumeLevel,ac.currentTime,.023)
    },
    play, update,
  }
}
