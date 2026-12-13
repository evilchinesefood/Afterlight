// Greyhaven soundscape. Original procedural stereo beds, wildlife and debris.
// Synthesize the short-lived modes once, then play the buffers with independently
// chosen pitch, arrival time and stereo position for every material event.
const SR = 32000
const limit = x => Math.min(1, Math.max(0,x))

export function makeAmbience(ac,bus,echoInput,clips,seed) {
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const range=(a,b)=>a+rnd()*(b-a)
  const gain=(v,out)=>{
    const g=ac.createGain()
    g.gain.value=v
    g.connect(out)
    return g
  }
  const beds=gain(1,bus),city=gain(1,beds),forest=gain(0,beds),rain=gain(0,beds),scenery=gain(1,bus)
  const reflections=gain(.52,echoInput||bus)
  const seconds=6.41
  const buf=ac.createBuffer(1,Math.ceil(SR*seconds),SR)
  const channel=buf.getChannelData(0)
  for(let i=0;i<channel.length;i++)channel[i]=2*rnd()-1
  function osc(freq,amp,to){
    const o=ac.createOscillator()
    o.frequency.value=freq
    o.connect(gain(amp,to))
    o.start()
  }
  function air(destination,hz,q,vol,pan,speed){
    const b=ac.createBufferSource(), f=ac.createBiquadFilter(), p=ac.createStereoPanner()
    b.buffer=buf;b.playbackRate.value=range(.82,1.2);b.loop=true
    f.type='bandpass';f.Q.value=q;f.frequency.value=hz
    p.pan.value=pan
    const level=gain(vol,destination)
    b.connect(f).connect(p).connect(level)
    osc(speed,vol*.34,level.gain)
    osc(speed*2.017,vol*.16,level.gain)
    osc(speed*.73,hz*.24,f.frequency)
    b.start(0,rnd()*seconds)
  }
  // Constant-power pans keep enough separation for the listener to place
  // distant one-shots in the quiet space between bands.
  air(city,111,.76,.19,-.58,.086)
  air(city,280,.71,.13,.58,.132)
  air(city,838,4.7,.012,-.38,.073)
  air(city,1330,1.4,.024,.67,.294)
  air(forest,225,.76,.152,.49,.13)
  air(forest,610,.88,.065,-.62,.21)
  air(forest,1850,.72,.049,.88,.187)
  air(forest,4440,.82,.027,-.84,.26)
  air(rain,3580,.53,.047,-.75,.17)
  air(rain,5800,.47,.041,.75,.123)
  air(rain,721,.63,.051,-.08,.084)
  const still=gain(.008,beds)
  osc(.051,.0025,still.gain)
  for(const freq of [49,73.42,98.16,98.45,146.83])osc(freq,49/freq,still)
  function clip(name,amp,pan,pitch,delay=0,ambient=false){
    const source=ac.createBufferSource()
    source.buffer=clips.get(name)
    source.playbackRate.value=pitch
    const p=ac.createStereoPanner()
    p.pan.value=Math.max(-1,Math.min(1,pan))
    source.connect(gain(amp,p))
    p.connect(ambient?scenery:bus);p.connect(reflections)
    source.start(ac.currentTime+delay)
  }
  const last={thunder:-10}
  function play(name,param=0,pan=0){
    if(name==='thunder'){
      // Multiple pulses can share a single audible thunderclap.
      if(ac.currentTime-last.thunder>3.75){
        last.thunder=ac.currentTime
        const pitch=range(.78,1.09),delay=range(.28,1.14)
        clip('thunder',.92,pan,pitch,delay,true)
        clip('thunder',.36,-pan,pitch*.74,delay+.29,true)
      }
      return true
    }
    if(!['glass','wood','stone','metal'].includes(name))return false
    const big=param>0
    const clock=name+Number(big)
    // A later pellet may finish a damaged wall within the same shot.
    if(ac.currentTime-(last[clock]??-1)<(big?.035:.027))return true
    last[clock]=ac.currentTime
    const key=name+Number(big)+'-'+(rnd()<.5?0:1)
    clip(key,big&&name==='glass'?1.17:.98,pan,range(.87,1.16))
    if(big&&name==='glass'){
      clip('glass0-1',.51,pan+.46,1.18,.31)
      clip('glass0-0',.32,pan-.5,1.33,.46)
    }
    if(big)clip(name+'0-'+(rnd()<.5?0:1),.34,pan+range(-.4,.4),range(.62,.8),range(.12,.23))
    return true
  }
  const due={rook:1.4,siren:4.35,rattle:1.2,thrush:.12,branch:.52,cricket:.44,drip:.16}
  let woods=false
  function update(danger=0,wild=0,health=1,indoors=false,wet=0){
    const now=ac.currentTime
    const w=limit(wild),r=limit(wet)
    if(woods!==(w>.53)){
      woods=!woods
      if(woods){due.thrush=now+.28;due.cricket=now+.83;due.branch=now+.56}
      else {due.siren=now+2.23;due.rattle=now+.56}
    }
    const ease=(node,v,t)=>node.gain.setTargetAtTime(v,now,t)
    ease(city,Math.sqrt(1-w),.57);ease(forest,Math.sqrt(w),.57);ease(rain,r,.86)
    ease(beds,(indoors?.53:1)*(1-limit(danger)*.21),.31)
    ease(scenery,indoors?.57:1,.3)
    function event(name,low,high,amp,count=1,space=.49){
      if(now<due[name]||amp<.035)return
      const pan=range(-.9,.9),pitch=range(.76,1.05)
      for(let j=0;j<count;j++){
        clip(name,amp*range(.77,1),pan,pitch*range(.93,1.04),space*j,true)
      }
      due[name]=now+range(low,high)
    }
    event('siren',24,49,.61*(1-w))
    event('rattle',5.1,11.2,.77*(1-w))
    event('rook',10,26,.5-.21*w,2,.6)
    event('thrush',5.5,13,w*.56*(1-r))
    event('cricket',2.4,5.1,w*.63,2,.9)
    event('branch',2.1,6.5,w*.71)
    event('drip',.19,1.18,r*(indoors?.52:.82))
  }
  return {update,play}
}
