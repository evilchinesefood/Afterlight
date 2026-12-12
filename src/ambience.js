// Greyhaven soundscape. Original procedural stereo beds, wildlife and debris.
// Synthesize the short-lived modes once, then play the buffers with independently
// chosen pitch, arrival time and stereo position for every material event.
const SR = 32000, TAU = 2*Math.PI
const limit = x => Math.min(1, Math.max(0,x))

function palette(ac, rnd) {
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
      const step=TAU*freq/SR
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
      const w=TAU*freq/SR, alpha=Math.sin(w)/(2*q)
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
    const buffer=ac.createBuffer(1,data.length,SR)
    buffer.copyToChannel(data,0)
    clips.set(name,buffer)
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
      const rise=.5-.5*Math.cos(TAU*u*2.42)
      phase+=TAU/SR*(334+rise**.82*301)*(.996+.012*Math.sin(t))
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
      phase+=TAU*(343+149*arch+5*Math.sin(123*t)+range(-68,68))/SR
      const throat=Math.sin(2*phase)+.67*Math.sin(3*phase)+.25*Math.sin(5*phase)
      return arch**1.59*(throat+range(-.26,.26))*(1+.34*Math.sin(206*t))
    })
  })
  begin('thrush',1.27,.082,({layer})=>{
    for(const [a,d,lo,hi] of [[0,.28,1770,2880],[.34,.11,2980,2510],[.52,.16,2040,2410],[.74,.27,2280,1980]]){
      let phase=0
      layer(a,d,1,.02,(t,u)=>{
        phase+=TAU/SR*(lo+(hi-lo)*Math.sin(u*1.72)+67*Math.sin(132*t))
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
      layer(a,.031,1,.009,(t,u)=>Math.sin(TAU*t*(4050+170*u))*Math.sin(u*Math.PI)**2)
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

export function makeAmbience(ac,bus,echoInput) {
  let seed=0x7b6d29
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const range=(a,b)=>a+rnd()*(b-a)
  const clips=palette(ac,rnd)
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
