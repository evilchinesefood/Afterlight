// Original synth patches for Afterlight. Bake once into short mono clips.
// The local noise stream keeps the worker and offline builds in sync.
export function bakeArmory(save,sound,rate) {
  let seed=0x817502
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1
  const clip=seconds=>sound(seconds,noise)
  const step=2*Math.PI/rate

  // An inharmonic edge decays into the pure tone of each power source.
  function sweep(s,at,duration,level,from,to,edge=.6) {
    let phase=0
    s.mix(at,duration,(t,u)=>{
      const tail=1-u
      phase+=step*(to+(from-to)*tail*tail)
      const wave=Math.sin(phase+edge*tail*tail*Math.sin(phase*2.41))
      return wave*level*tail*tail*Math.min(1,t*590)
    })
  }
  function arc(s,at,level,p) {
    s.burst(at,.014,level*2.1,6450*p,1.06,.00009)
    s.burst(at+.002,.065,level*1.24,2380*p,1.87,.0003)
    sweep(s,at,.049,level*.37,1040*p,196*p,2.47)
    for(let j=0;j<8;j++) {
      const t=at+.009+j*.005+noise()*.003
      s.burst(t,.009,level*(.82-.083*j),4270+noise()*2190,2,.00016)
    }
  }
  for(let take=0;take<3;take++) {
    const p=1+.051*noise()
    // Kite. Leave space for the next note of a triplet at 83 ms.
    const k=clip(.435)
    k.burst(0,.017,3.4,6180*p,.67,.00006)
    k.burst(.001,.042,2.36,2720*p,1.07,.00017)
    k.burst(.002,.091,1.76,970*p,1.29)
    k.tone(.001,.044,.86,1370*p,506*p,.0002)
    k.tone(.003,.163,1.03,294*p,91)
    k.burst(.006,.14,1.87,339*p,1.15)
    k.burst(.027,.053,.79,1740,2.1)
    k.burst(.04,.356,.48,462,.86,.016)
    k.burst(.092,.31,.32,221,.89,.02)
    save('shot3'+take,k,.791,1.36)

    // Atlas. A deep pressure wave trails a gliding, metallic overtone.
    const a=clip(1.03)
    a.burst(0,.022,3.38,6730,.82,.00009)
    a.burst(.001,.104,2.64,1830*p,.89,.00019)
    sweep(a,.001,.132,.61,1130*p,114,1.43)
    a.burst(.004,.245,1.88,531*p,.97)
    a.tone(.004,.657,1.01,216*p,50)
    a.tone(.012,.33,.62,366*p,103)
    a.burst(.018,.62,1.87,137*p,1.09)
    a.burst(.047,.419,.77,764,.91,.017)
    a.burst(.094,.916,.81,231,1.31,.029)
    a.burst(.163,.7,.61,96,1.1,.058)
    sweep(a,.14,.43,.106,648*p,271,.72)
    save('shot4'+take,a,.928,1.31)

    // Lumen. Offset the branches so arcs scatter over the low electric hum.
    const l=clip(.755)
    arc(l,0,1.44,p)
    l.tone(.001,.29,.75,634*p,116,.0002)
    l.burst(.002,.194,1.56,788*p,.93)
    l.burst(.009,.394,1.38,251*p,1.33)
    l.tone(.014,.453,.63,186*p,62)
    for(const [at,v] of [[.043,.81],[.102,.61],[.185,.39],[.266,.17]]) {
      arc(l,at+noise()*.009,v,1+.164*noise())
    }
    l.burst(.091,.586,.55,534,.94,.029)
    l.burst(.141,.591,.38,137,1.84,.047)
    save('shot5'+take,l,.87,1.28)
  }

  for(const [i,p,duration] of [[3,1.26,1.65],[4,.72,2.15],[5,1.04,2.05]]) {
    const cycle=clip(i===3?.12:.466)
    if(i===5) {
      sweep(cycle,.053,.272,.69,94,411,1.46)
      cycle.brush(.086,.372,.25,4700,1.71)
      cycle.tone(.148,.31,.34,1320,873)
    } else {
      const at=i===3?.016:.131
      cycle.latch(at,.87,p)
      cycle.ring(at,.22,p)
      if(i===4) {
        cycle.brush(.084,.208,.51,1320)
        cycle.latch(.292,.79,.85,1.36)
        cycle.tone(.297,.162,.48,564,208)
      }
      const c=clip(.518)
      for(const [t,v] of [[0,1],[.134,.58],[.22,.36],[.266,.21]]) {
        c.burst(t,.019,v*1.25,3710*p,1.23,.0002)
        c.ring(t,.52*v,p*(1+.012*noise()))
        c.tone(t,.071,.33*v,1570*p,1250*p)
      }
      save('case'+i,c,i===3?.137:.182)
    }
    save('cycle'+i,cycle,i===3?.17:i===4?.31:.145)

    const empty=clip(.233)
    empty.latch(0,.87,p,.68)
    if(i===3) empty.latch(.041,.48,1.39,.57)
    if(i===4) sweep(empty,.032,.167,.248,278,99,1.36)
    if(i===5) {
      arc(empty,.034,.241,1)
      sweep(empty,.071,.151,.204,712,125)
    }
    save('empty'+i,empty,.257)

    const stow=clip(.268)
    stow.cloth(0,.169,.71)
    stow.brush(.012,.114,.39,1140*p)
    stow.latch(.126,.69,p*.84,1.34)
    if(i!==3) sweep(stow,.009,.173,.18,628*p,85)
    save('switch'+i,stow,.219)

    const draw=clip(.438)
    draw.cloth(0,.213,.71)
    draw.brush(.047,.133,.49,2310*p)
    draw.latch(.087,.47,p)
    draw.latch(.206,.92,p*.91,1.41)
    draw.burst(.209,.147,.69,315*p)
    if(i===3) draw.latch(.166,.54,p*1.09)
    if(i===4) sweep(draw,.062,.33,.21,106,466,1.18)
    if(i===5) {
      sweep(draw,.037,.27,.26,354,932)
      arc(draw,.207,.371,p)
    }
    save('draw'+i,draw,.27)

    // Beat positions use fractions of the view animation. A single track
    // allows an interrupted reload to fade all its remaining events at once.
    const r=clip(duration)
    const release=.19*duration, seat=.56*duration, lock=.76*duration, end=.84*duration
    r.cloth(0,release,.38)
    r.latch(.098,.31,p)
    r.latch(release,.81,p)
    r.brush(release+.008,.17,.51,1280*p)
    r.cloth(release+.12,seat-release-.16,.37)
    r.brush(seat-.177,.19,.58,1850*p,1.37,.82)
    r.latch(seat,.96,p*.91,1.44)
    r.tone(seat+.009,.214,.43,328*p,152*p)
    r.burst(seat+.004,.127,.84,394*p)
    if(i===3) {
      r.latch(release+.081,.51,p*.91)
      r.latch(seat+.039,.39,p)
      r.brush(lock-.12,.127,.52,2430)
      r.latch(lock,.79,1.03)
      r.brush(lock+.017,end-lock,.47,1690)
    } else if(i===4) {
      sweep(r,release+.023,.317,.15,391,73,1.42)
      r.ring(seat+.007,.21,p)
      r.brush(seat+.108,lock-seat,.44,815,1.73,.89)
      r.latch(lock,.99,p,1.21)
      sweep(r,lock-.053,.34,.26,148,371,1.39)
    } else {
      arc(r,release+.05,.38,p)
      sweep(r,release+.058,.28,.17,1160,273)
      sweep(r,seat+.028,end-seat,.18,126,1244,.93)
      for(let j=0;j<6;j++) arc(r,seat+.095+.071*j,.095+.032*j,.73+.08*j)
      r.tone(lock,.279,.151,932)
    }
    r.latch(end,1.02,p,1.27)
    r.ring(end+.003,.098,p)
    r.cloth(end+.021,duration-end-.021,.33)
    save('reload'+i,r,.418)
  }

  const tune=clip(.39)
  tune.latch(0,.39,1.25,.62)
  for(const [j,hz] of [466.16,622.25,932.33].entries()) {
    tune.tone(j*.061,.252,.44,hz,hz,.004)
    tune.tone(j*.061,.132,.107,hz*2.01)
  }
  save('tune',tune,.184)
}
