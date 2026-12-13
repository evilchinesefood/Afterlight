import { makeVoices } from './voices.js'
import { makeAmbience } from './ambience.js'

const clamp = v => Math.max(0, Math.min(1, v))
const random = (a,b) => a+Math.random()*(b-a)
const noise = () => Math.random()*2-1
const choose = n => Math.floor(Math.random()*n)

// Generate the original mono samples alongside the district. Offline builds
// and browsers that disallow workers can run the same synthesis locally.
async function audioBank(ac,local) {
  let bank
  if(!local&&typeof Worker!=='undefined'){
    let worker
    try{
      worker=new Worker(new URL('./sound-worker.js',import.meta.url),{type:'module'})
      bank=await new Promise((resolve,reject)=>{
        worker.onmessage=e=>resolve(e.data)
        worker.onerror=e=>{e.preventDefault();reject(e)}
        worker.onmessageerror=reject
      })
    }catch{
      // A restrictive worker policy should never prevent a game starting.
    }finally{worker?.terminate()}
  }
  if(!bank)bank=(await import('./synthesis.js')).synthesize()
  const {clips,environment,rate}=bank
  function upload(data){
    const buffer=ac.createBuffer(1,data.length,rate)
    buffer.copyToChannel(data,0)
    return buffer
  }
  for(const key in clips)clips[key]=upload(clips[key])
  for(const [name,data] of environment)environment.set(name,upload(data))
  return bank
}

function makeMixer(ac,volume) {
  function gain(value,out) {
    const g=ac.createGain()
    g.gain.value=value
    g.connect(out)
    return g
  }
  const master=gain(volume,ac.destination)
  // Soft-limiting curve above -3 dB keeps stacked impacts away from hard clipping.
  const ceiling=ac.createWaveShaper()
  ceiling.curve=Float32Array.from({length:2049},(_,i)=>{
    const x=(i-1024)/1024, a=Math.abs(x)
    return a<.706?x:Math.sign(x)*(.706+.27*Math.tanh((a-.706)/.27))
  })
  ceiling.connect(master)
  const bus=ac.createDynamicsCompressor()
  bus.threshold.value=-8
  bus.knee.value=6
  bus.ratio.value=5.5
  bus.attack.value=.002
  bus.release.value=.16
  bus.connect(ceiling)

  // Two spatial scales. Fast stereo reflections for enclosed rooms, longer and
  // less correlated returns on the street. One shared tail for all emitters.
  const tail=gain(.34,bus), room=gain(0,bus)
  const echo=ac.createGain()
  const convolver=ac.createConvolver()
  const ir=ac.createBuffer(2,Math.round(ac.sampleRate*1.44),ac.sampleRate)
  for(let ch=0;ch<2;ch++) {
    const data=ir.getChannelData(ch)
    let low=0, level=1
    const decay=Math.exp(-4.94/ac.sampleRate)
    for(let n=0;n<data.length;n++) {
      low=low*.69+noise()*.31
      if(n>.036*ac.sampleRate) data[n]=low*(level*=decay)
    }
    for (const time of [.049,.083,.144,.204,.291]) {
      data[Math.round((time+random(-.007,.007))*ac.sampleRate)]+=5*Math.exp(-time*5)
    }
  }
  convolver.buffer=ir
  echo.connect(convolver).connect(tail)
  // One shared, darker return for Hush. Preserve the short reflections that
  // locate the player indoors while keeping the ringing street tail low.
  const hush=ac.createBiquadFilter()
  hush.type='highshelf'
  hush.frequency.value=918
  hush.gain.value=-12
  hush.connect(bus)
  hush.connect(gain(.26,echo))
  for(const [pan,delay] of [[-.87,.013],[.84,.021]]) {
    const tap=ac.createDelay(.1), p=ac.createStereoPanner()
    p.pan.value=pan
    tap.delayTime.value=delay
    echo.connect(tap).connect(p).connect(room)
  }
  const environment=gain(1,bus)
  function duck(damp) {
    const now=ac.currentTime
    const g=environment.gain
    g.cancelScheduledValues(now)
    g.setTargetAtTime(.69+.19*damp,now,.014)
    g.setTargetAtTime(1,now+.071,.16)
  }
  function update(forest,inside) {
    const now=ac.currentTime
    tail.gain.setTargetAtTime(inside?.45:.36-.217*forest,now,.27)
    room.gain.setTargetAtTime(inside?.235:0,now,.159)
  }
  return {master,bus,echo,hush,environment,update,duck}
}

// Providing an OfflineAudioContext leaves the rendering clock to the caller.
// Start once and await .ready before scheduling events for an offline capture.
export function makeAudio(context) {
  let ac, clips, mixer, ambience, voices, live=false, volumeLevel=.82
  let ready=Promise.resolve()
  let reloadTrack, lastStep=-2, lastLanding=-2, lastUpdate=-1, lastBurst=-1
  let motor
  let rain=0, forest=0, inside=false, surface=0, foot=1, exertion=0
  let nextPulse=0, nextBreath=0
  const previous={}
  function variant(prefix,count=3) {
    let i=choose(count)
    if(i===previous[prefix]) i=(i+1+choose(count-1))%count
    previous[prefix]=i
    return prefix+i
  }
  function init() {
    if(!context&&!window.AudioContext) return
    ac=context||new AudioContext({latencyHint:'interactive'})
    mixer=makeMixer(ac,volumeLevel)
    voices=makeVoices(ac,mixer.bus,mixer.echo)
    const bank=audioBank(ac,context||window.packedTextures).then(data=>{
      clips=data.clips
      ambience=makeAmbience(ac,mixer.environment,mixer.echo,data.environment,data.seed)
    })
    ready=Promise.all([voices.ready,bank])
  }
  function emit(key,vol=1,pan=0,rate=1,delay=0,wet=true,offset=0,out=mixer.bus) {
    if(!clips[key]) return
    const source=ac.createBufferSource(), p=ac.createStereoPanner()
    const gain=ac.createGain()
    source.buffer=clips[key]
    source.playbackRate.value=rate
    p.pan.value=Math.max(-1,Math.min(1,pan))
    gain.gain.value=vol
    source.connect(gain).connect(p)
    p.connect(out)
    if(wet) p.connect(mixer.echo)
    source.start(ac.currentTime+delay,offset)
    return {source,gain,p}
  }
  // One audible station at a time. Distance rolls off the upper bands and
  // the environment bus ducks under impacts. Release the loop out of range.
  function generator(strength=0,pan=0) {
    if(!clips)return
    const level=clamp(strength),side=Math.max(-1,Math.min(1,pan))
    if(!level){
      if(!motor)return
      const now=ac.currentTime
      motor.gain.gain.setTargetAtTime(0,now,.023)
      motor.source.stop(now+.14)
      motor=null
      return
    }
    if(!live)return
    const now=ac.currentTime
    if(!motor){
      const source=ac.createBufferSource(),filter=ac.createBiquadFilter()
      const gain=ac.createGain(),p=ac.createStereoPanner()
      source.buffer=clips.generator
      source.loop=true
      filter.type='lowpass'
      filter.Q.value=-4
      gain.gain.value=0
      p.pan.value=side
      source.connect(filter).connect(gain).connect(p).connect(mixer.environment)
      source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();p.disconnect()}
      source.start(now)
      motor={source,filter,gain,p,level:-1,side}
    }
    if(Math.abs(level-motor.level)>.002){
      motor.gain.gain.setTargetAtTime(level,now,.072)
      motor.filter.frequency.setTargetAtTime(203+level*2510,now,.102)
      motor.level=level
    }
    if(Math.abs(side-motor.side)>.003){
      motor.p.pan.setTargetAtTime(side,now,.048)
      motor.side=side
    }
  }
  function interruptReload() {
    if(!reloadTrack) return
    const now=ac.currentTime
    reloadTrack.gain.gain.setTargetAtTime(0,now,.005)
    reloadTrack.source.stop(now+.031)
    reloadTrack=null
  }
  function fire(i,damp) {
    const now=ac.currentTime, isBurst=now-lastBurst<.18
    lastBurst=now
    const level=1-.35*damp, eject=i===1?.32:0
    mixer.duck(damp)
    emit(variant('shot'+i),level*(isBurst?.89:1),random(.015,.069),random(.962,1.033),
      0,!damp,0,damp?mixer.hush:mixer.bus)
    emit('cycle'+i,level,.196,random(.965,1.033),eject,!damp)
    if(i===5) return // Lumen's charge dissipates entirely in the arc.
    const soft=!inside&&(surface===1||surface===3||(lastStep<0&&forest>.56))
    const casingDelay=eject+random(.41,.555)
    const casingPan=random(.36,.88)
    emit('case'+i,level*(soft?.34:1),casingPan,random(.87,1.127),casingDelay)
    if(soft) emit(variant('step1',4),level*.23,casingPan,1.35,casingDelay)
  }
  function move(name,i,pan) {
    const now=ac.currentTime
    surface=i
    const stepKey=()=>variant('step'+surface,4)
    if(name==='step') {
      if(now-lastLanding<.15||now-lastStep<.134) return
      const run=now-lastStep<.32
      lastStep=now
      if(run) exertion=clamp(exertion+.085)
      foot*=-1
      const rate=random(.90,1.10)*(run?1.08:1)
      emit(stepKey(),run?1.19:1,pan||foot*.132,rate)
      emit(variant('gear'),run?1.16:.79,-foot*.175,random(.91,1.12),.018,false)
      if(rain>.1&&!inside) emit(variant('water'),rain,.125*foot,rate,.009)
    } else if(name==='jump') {
      emit(stepKey(),.81,.13,1.14)
      emit('jump',1,0,random(.914,1.089))
      emit(variant('grunt'),.57,0,1.13,.057,false)
      exertion=clamp(exertion+.144)
    } else {
      lastLanding=now
      emit('land',1,0,random(.934,1.073))
      emit(stepKey(),1.15,-.174,.864)
      emit(stepKey(),1,.158,.96,.066)
      if(rain>.1&&!inside) emit(variant('water'),rain*1.25,0,.92)
    }
  }
  // The fourth argument is the source offset in seconds for partial reloads
  // or the Hush setting (0 = normal, 1 = damped) for shots.
  function play(name,param,pan=0,value=0) {
    if(!live||!clips) return
    const i=Number(param)||0
    if(['draw','switch','shot','shove','reload','win','lose'].includes(name)) interruptReload()
    switch(name) {
      case 'shot': fire(i,clamp(value)); break
      case 'reload':
        reloadTrack=emit('reload'+i,1,.078,1,0,true,value)
        break
      case 'draw': case 'switch':
        emit(name+i,1,.109,random(.966,1.05))
        emit(variant('gear'),.72,-.22,.971,0,false)
        break
      case 'inspect':
        emit(variant('gear'),.63,-.18,.94)
        break
      case 'empty':
        emit('empty'+i,1,.09,random(.954,1.054))
        break
      case 'step': case 'jump': case 'land':
        move(name,i,pan)
        break
      case 'dirt':
        emit(variant('step1',4),.53,pan,random(1.18,1.44))
        emit(variant('gear'),.32,pan,.81,.018,false)
        break
      case 'thunder': case 'glass': case 'wood': case 'stone': case 'metal':
        ambience.play(name,i,pan)
        break
      case 'hit': case 'kill':
        emit(variant('hit'),1,pan*.72,random(.86,1.16),.032)
        if(name==='kill') emit('kill',1,pan*.55,random(.961,1.119),.047)
        voices.play(name,param,pan)
        break
      case 'groan': case 'growl': case 'attack':
        voices.play(name,param,pan)
        break
      case 'radio':
        emit('radio'+i,1,-.13,1,0,false)
        if(i===2){
          const side=pan>0?.82:-.82
          const pass=emit('convoy',inside?.49:.91,side,1,.14)
          const when=ac.currentTime+.14
          pass.p.pan.setValueAtTime(side,when+.26)
          pass.p.pan.linearRampToValueAtTime(-side,when+1.81)
        }
        break
      case 'grid':
        emit(i?'grid1':'grid0',1,pan)
        break
      case 'repair': case 'restore': case 'upgrade': case 'cache': case 'failure':
        emit(name==='repair'?'restore':name,1,pan,random(.97,1.03))
        break
      case 'rank': case 'tune':
        emit(name,1,0,1,0,false)
        break
      case 'shove': case 'hurt':
        emit(name,1,pan,random(.937,1.061))
        emit(variant('grunt'),name==='hurt'?1.23:.91,0,random(.9,1.09),.034,false)
        break
      case 'win': case 'lose':
        generator(0)
        exertion=0
        emit(name)
        break
      default:
        emit(name,1,pan,random(.97,1.03))
    }
  }
  function update(danger=0,woods=0,health=1,indoors=false,rainfall=0) {
    if(!live||!clips) return
    const now=ac.currentTime
    const dt=now-lastUpdate
    if(dt<.055) return
    lastUpdate=now
    danger=clamp(danger)
    forest=clamp(woods)
    rain=clamp(rainfall)
    inside=!!indoors
    mixer.update(forest,inside)
    ambience.update(danger,forest,health,inside,rain)
    exertion=Math.max(0,exertion-dt*.147)
    const injury=clamp(1-health/.59)
    const stress=Math.max(injury,danger*.82,exertion*.73)
    if(stress>.34&&now>=nextPulse) {
      emit('pulse',stress*.94,0,.96+stress*.18,0,false)
      nextPulse=now+1.05-stress*.588
    }
    if(stress>.38&&now>=nextBreath) {
      emit(variant('breath'),stress*.99,0,random(.81,.94)+stress*.18,0,false)
      nextBreath=now+random(2.27,2.75)-stress*.94
    }
  }
  return {
    get engineBus(){return mixer?.environment},
    get ready() { return ready },
    start() {
      if(!ac) init()
      if(!ac) return
      live=true
      if(!context&&ac.state!=='running') ac.resume().catch(()=>{})
    },
    pause() {
      live=false
      if(ac&&!context) ac.suspend().catch(()=>{})
    },
    volume(value) {
      volumeLevel=clamp(value)
      if(mixer) mixer.master.gain.setTargetAtTime(volumeLevel,ac.currentTime,.023)
    },
    play,update,generator,cancelReload:interruptReload
  }
}

