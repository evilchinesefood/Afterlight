import {Quaternion,Vector3} from 'three'

// Pose an existing detached eighteen-joint skeleton. All distances are in
// bind-space metres. Positive Z faces the player when an actor is pursuing.
const {sin,cos,abs,min,max,acos,atan2,PI}=Math
const TAU=2*PI
const clamp=x=>max(0,min(1,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}

// The walkers use a common boot last. A toe, heel and both sides of the
// sole suffice to support a tilted foot without scanning mesh vertices.
function sole(foot){
  const m=foot.matrixWorld.elements
  return m[13]-.095*m[5]+.061*m[9]-.151*abs(m[9])-.042*abs(m[1])
}
function support(b,y,z,r){
  const m=b.matrixWorld.elements
  return m[13]+y*m[5]+z*m[9]-r
}

// Settle a dangling arm toward the floor in its own coordinate frame.
// Rotating about the shoulder/elbow keeps both segments at full length
// even on a tilted torso. Only falling actors need this correction.
const down=new Vector3(0,-1,0),target=new Vector3(),turn=new Quaternion()
function settleArm(joint,length,height,weight){
  const m=joint.matrixWorld.elements
  const vertical=-m[5],horizontal=Math.sqrt(max(0,1-vertical*vertical))
  if(horizontal<.0001)return
  const aim=max(-.982,min(.982,(height-m[13])/length))
  const floor=min(.982,(.061-m[13])/length)
  const y=max(floor,vertical+weight*(aim-vertical))
  const scale=Math.sqrt(max(0,1-y*y))/horizontal
  target.set(m[1],m[5],m[9]).multiplyScalar(y-vertical*scale)
  target.y-=scale
  joint.quaternion.multiply(turn.setFromUnitVectors(down,target))
  joint.updateMatrixWorld(true)
}

export function infectedMotion(rig,resetLOD){
  const {root,hips,spine,head,jaw,arms,legs,emote,injured,gait,lurch,tilt,hanging,
    siren,stalker,brute,build,style}=rig
  const scale=1/root.scale.y, pace=(brute?.89:stalker?1.14:1)*(.91+.18*style())
  const limpDepth=.54+.79*style(), reachBias=style()*.19
  const carriage=style(), stiffness=style(),hang=style()* .045
  const sweeping=!brute&&!stalker&&style()<.53
  const twist=sweeping?.57:.34
  root.userData.appearance.stride=carriage<.33?'drag':carriage<.67?'stumble':'sway'
  root.userData.appearance.strike=brute?'slam':stalker?'pounce':sweeping?'rake':'grab'
  const leadSide=style()<.33?-injured:injured
  const slump=style(), halfTurn=style()*.32+.33, side=style()<.5?1:-1
  // A forearm can catch the chest, slide out, or curl inward. Seed the
  // final pose so a save restored after the collapse stays motionless.
  const onSide=slump<.32, faceDown=!onSide&&(stalker||slump<.62)
  const folded=style()>.45, sprawl=.37+style()*.69
  const guarding=(!brute&&!siren&&style()<.22)||root.userData.appearance.bandage>0
  const clutchSide=root.userData.appearance.bandage||injured
  const swayRate=1.38+style()*.9
  const hipDepth=.139*build, shoulderDepth=.137*build**1.26
  root.userData.appearance.collapse=onSide?'side':faceDown?'forward':'back'
  let last=0,cycle=gait,velocity=0,pending=false
  let attack=0,flinch=0,death=0,ability=0

  function animate(time,speed=0,hit=0,stagger=0,fall=0,special=0){
    if(time===0){
      last=velocity=0
      cycle=gait
      resetLOD()
      root.userData.impact=0
    }
    const dt=min(.12,max(0,time-last))
    last=time
    speed=min(speed,5)*scale
    velocity+=(speed-velocity)*(1-Math.exp(-20*dt))
    // Use travelled distance for the foot cycle, not frame count. Keep
    // advancing this clock even if the skeleton is outside the frustum.
    if(speed>0){
      const rate=pace*(3.1+speed*2.42)*clamp(speed*1.72)
      cycle=(cycle+dt*rate*(1-.083*injured*cos(cycle)*limpDepth))%TAU
    }
    attack=hit;flinch=stagger;death=fall;ability=special
    pending=true
  }
  const upload=root.skeleton.update.bind(root.skeleton)
  root.skeleton.update=()=>{
    if(!pending)return
    const flight=pose()
    hips.updateMatrixWorld(true)
    let low=min(sole(legs[0].foot),sole(legs[1].foot))
    if(death>0){
      // Let the knees buckle first, then support the torso and limbs as
      // their weight transfers. Evaluate only while the actor is falling.
      low=min(low,support(hips,0,0,hipDepth),support(spine,.343,.001,shoulderDepth),
        support(head,.122,.016,brute?.136:.104),support(jaw,-.044,.079,.045))
      for(const {upper} of arms)low=min(low,support(upper,0,0,brute?.11:.07))
      if(stalker)low=min(low,support(spine,.521,-.34,.025))
      for(const {shin} of legs)low=min(low,support(shin,0,0,.078))
    }
    // Hips are the only root of the detached palette. Reuse all the
    // computed rotations and shift their shared origin in one pass.
    const rise=.0015+flight-low
    hips.position.y+=rise
    const bones=root.skeleton.bones
    for(let i=0;i<bones.length;i++)bones[i].matrixWorld.elements[13]+=rise
    if(death>.34){
      const weight=ease((death-.34)/.46)
      for(const {upper,lower,hand,grip,s} of arms){
        const across=folded&&s===side&&!faceDown
        const elbowHeight=onSide&&s===side?.31:across?.16:.077
        const wristHeight=onSide&&s===side?.16:across?.29:.063
        settleArm(upper,.3,elbowHeight,weight)
        settleArm(lower,.25,wristHeight,weight)
        settleArm(hand,.151,wristHeight+(faceDown?.03:.005),weight)
      }
    }
    upload()
    pending=false
  }

  function pose(){
    const time=last,speed=velocity
    const walk=clamp(speed*1.65),run=clamp((speed-1.26)*.57)
    const wave=sin(cycle),plant=cos(cycle)
    const breath=sin(time*3+gait),shake=sin(time*14+gait)
    const limp=clamp(plant*injured)*walk*limpDepth
    const twitch=clamp((sin(time*1.77+gait)-.89)*10)*sin(18*time+gait)
    const scanning=(1-walk)*(1-attack)*sin(time*.91+gait)*sin(time*.57+gait)
    // Contact remains on the 47% beat used by the simulation. Shoulders
    // move before the reaching hand and recover before the wrist.
    const brace=sin(PI*clamp(attack/.32))
    const strike=ease((attack-.19)/.28)*ease((1-attack)/.53)
    const reach=ease((attack-.20)/.27)*ease((1-attack)/.34)
    const recoil=flinch*.69,impact=recoil*root.userData.impact
    const buckle=death>0?sin(PI*ease(death/.8)):0
    const fall=ease((death-.05)/.76),live=1-fall
    const settle=death>.72?sin(PI*clamp((death-.72)/.28)):0
    const toss=death>0?sin(PI*clamp(death/.41)):0
    const fallX=onSide?0:faceDown?1.555:-1.566
    const lean=sin(cycle+.32)*walk
    const advance=strike*(stalker?.183:.129)-brace*.046
    // Coil before the pounce, then straighten the knees as the hands
    // come forward. Diving downward on contact hid the face below the eye.
    const crouch=stalker?.07+.047*ability+.066*brace-.061*strike:.049*strike
    const sink=crouch+.022*limp+.044*walk*wave*wave+.027*run
    hips.position.y=(.925-sink+.005*breath)*live+.127*fall
    hips.position.z=live*advance+(faceDown?.17:onSide?-.03:-.17)*fall
    hips.position.x=(plant*.031*walk+.011*breath*(1-walk))*live+(onSide?.2:.022)*side*fall
    hips.rotation.set(fall*fallX-.13*toss+settle*.035,
      -.124*lean*live+(onSide?.027:halfTurn*.16)*fall*side,
      (.038*plant*walk+.027*scanning)*live+(onSide?1.57:.034)*side*fall)
    spine.rotation.set(
      (lurch+.075*run+.027*breath+.05*walk*cos(2*cycle)+strike*(stalker?.132:.39)-brace*.17-recoil*.67)*live+
        (onSide?.44:faceDown?-.105:-.101)*fall+(faceDown?.53:.29)*buckle-.5*toss,
      (.27*lean+leadSide*(brace*.34-strike*twist)+injured*recoil*.42+.11*scanning)*live+
        side*(onSide?.05:.095)*fall+side*buckle*.39,
      (tilt*.34-.057*plant*walk-.066*limp*injured+recoil*.17+impact*.22)*live+
        (onSide?-.037:.085)*side*fall+side*buckle*.19)
    head.rotation.set(
      (-.78*lurch-.031-.065*run-.045*limp+sin(time*2+gait)*.048+shake*.006-strike*.14-recoil*.42)*live+
        ((onSide?.067:faceDown?.011:-.56)+settle*.13)*fall-.49*toss+.24*buckle,
      (-wave*.18*walk+.081*breath+.13*twitch+.32*strike*leadSide+recoil*.35+.45*scanning)*live+
        side*(faceDown?1.01:onSide?-.37:.95)*fall,
      (tilt+sin(time*3.8+gait)*.066+shake*.008+recoil*.29*injured+impact*.31)*live+
        (onSide?.73:.23)*side*fall)
    jaw.rotation.x=.086+hanging+(.037*sin(time*4.1+gait)+.041*twitch+.156*strike+.025*run)*live+.15*toss
    // Tighten the eyelids on a flinch, bare the teeth in anticipation
    // and let the face go slack on collapse. The jaw follows a later beat.
    emote(clamp(.068+.053*breath+.35*recoil+.13*brace+.4*fall),
      live*(.084*breath+.133*twitch+.27*brace+.21*strike+.16*ability)-fall*.42)
    jaw.rotation.z=.029*injured+.012*breath*live+.016*buckle
    if(siren&&ability>0){
      head.rotation.x-=.64*ability;spine.rotation.x-=.12*ability
      jaw.rotation.x+=.16*ability
    }
    if(stalker){
      spine.rotation.x+=.14*live
      head.rotation.x-=.1*live
    }

    // Retain a flat foot through stance. During swing the heel rises
    // before the toe, then the heel leads the landing. Solve the ankle
    // target with the thigh and shin lengths of the shared rig.
    const duty=.57-.21*run
    const step=min(.735,speed*TAU*duty/(pace*(3.1+speed*2.42)))
    const hip=.915-sink
    let flight=1
    for(const {thigh,shin,foot,s} of legs){
      const phase=(cycle/TAU+(s<0?.5:0)+duty*.5)%1
      const air=clamp((phase-duty)/(1-duty))
      const arc=sin(PI*air)
      const strength=s===injured?.68:1
      const lift=(.095+.145*run)*walk*arc*arc*strength
      flight=min(flight,lift)
      const ankleZ=(.5-(air>0?1-ease(air):phase/duty))*step-advance+s*.05*(1-walk)
      const pitch=walk*(air>0?(.21+.39*run)*sin(TAU*air):0)
      const drop=hip-.095*cos(pitch)-max(.201*sin(pitch),-.073*sin(pitch))-lift
      const knee=acos(max(-.85,min(.996,(drop*drop+ankleZ*ankleZ-.435**2-.407**2)/(2*.435*.407))))
      const swing=-atan2(ankleZ,drop)-(.484-.003*knee*knee)*knee
      const bend=onSide?(s===side?1.49:.88):faceDown?(s===side?.22:.17):(s===side?1.15:.22)
      const foldedLeg=onSide?-bend*.78:faceDown?-.032:-bend*.48
      thigh.rotation.set(swing*live+foldedLeg*fall-.68*buckle,.116*s*live+side*fall*(onSide?.003:.085),
        .069*s*live+(onSide?.077:.208)*s*fall)
      shin.rotation.x=knee*live+bend*fall+1.29*buckle
      foot.rotation.set((pitch-swing-knee)*live+(faceDown?.79:.26)*fall-.45*buckle,0,s*.09*fall)
    }
    for(const {upper,lower,hand,grip,s} of arms){
      grip.rotation.z=-s*(.092+.082*breath+.07*twitch+.136*brace-.372*reach+.23*fall)
      const lead=s===leadSide
      const weak=s===injured
      const guard=guarding&&s===clutchSide?(1-.83*run)*(1-ease(attack/.21)*ease((1-attack)/.23))*live*live:0
      const limpArm=weak&&carriage<.48
      const drag=limpArm?.44:1
      const swing=-s*sin(cycle-.29-(weak?.27:0))*(.265+.163*carriage+run*.27)*walk*drag*(1-guard)+
        .045*sin(time*swayRate+s+gait)*(1-walk)
      const trailing=sin(cycle-.65)*s*walk
      const pull=clamp(sin(cycle-.45)*s)*walk
      // At rest the humerus points toward the floor even on a pitched
      // chest. Delay the forearm and wrist as the weight passes the foot.
      const sag=.102+hang+.044*breath-.036*trailing+(weak?-.079:0)
      const curl=limpArm?.164:.218+reachBias+.085*breath+.226*pull+.49*run+(weak?.217*stiffness:0)
      const sweep=sweeping&&lead?sin(PI*clamp((attack-.1)/.46))*reach:0
      const draw=brace*(lead?.43:.17)
      const shoot=reach*(stalker?(lead?2.025:1.76):lead||brute?1.92:.94)
      const spreadLive=.117+.035*stiffness+.032*breath+.019*walk+.032*build+(.03*run+.18*sweep)
      const reachX=draw-shoot
      const forward=reach*(lead?-.14:.05)
      const across=folded&&s===side&&!faceDown
      const roll=onSide?(s===side?-.19:-1.04):faceDown?.216:-.022
      const spread=onSide?(s===side?.096:-.24):across?.18:sprawl+(s===side?.46:0)
      upper.rotation.set(
        (-lurch+sag+swing*(1-reach)+reachX+recoil*.22-(stalker?.16:0))*live+
          (across?-.072:roll)*fall-(faceDown?1.64:.38)*buckle,
        (s*(.028+forward+.34*sweep)+strike*leadSide*.17)*live+(onSide?.12:across?-.77:0)*s*fall,
        s*(spreadLive*live+spread*fall+buckle*.4))
      lower.rotation.set(
        (-curl*(1-reach)-.42*brace-.18*reach-.04*trailing)*live-(across?1.41:onSide?.35:faceDown?.38:.088)*fall,
        s*(.05+strike*.12),-s*((.167+.06*reach)*live+(across?.69:.05)*fall))
      if(guard>0){
        lower.rotation.x+=(-1.21-lower.rotation.x)*guard
        lower.rotation.z-=s*1.031*guard
        upper.rotation.z+=s*.076*guard
        upper.rotation.x-=.135*guard
      }
      if(siren)upper.rotation.z+=s*.89*ability
      if(brute){
        // A raised, bent elbow leads a two-handed hammer blow. Let the
        // wrists continue through the arc as the trunk starts to recover.
        const windup=ease(attack/.24)*ease((.47-attack)/.22)*live
        const through=sin(PI*clamp((attack-.47)/.53))*live
        upper.rotation.x+=.54*through-1.58*windup
        lower.rotation.x-=.72*windup
        upper.rotation.z+=s*.18*windup
      }
      if(stalker){
        // Bring the lead hand through first and scoop with the other.
        // Keep a bend in the elbows even at full reach.
        const fold=(lead?.28:.67)*reach*live
        upper.rotation.x+=fold*.5
        upper.rotation.z+=s*(.073+.23*ability-.051*reach)*live
        lower.rotation.x-=fold
        lower.rotation.z-=s*reach*(lead?.068:.26)*live
      }
      hand.rotation.set(.153+(.083*sin(time*3.5+s)-reach*.24+.17*twitch+.11*trailing)*live,
        s*(.06+.24*strike),s*(.026+.047*breath-.22*strike))
    }
    return flight*.83*run*live
  }
  return animate
}
