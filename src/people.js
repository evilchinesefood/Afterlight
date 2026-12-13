import * as T from 'three'
import {casting} from './casting.js'
import {character} from './character.js'

const {sin,cos,atan2}=Math
const identifiers={cal:3013,mara:5571,hiker:2718,raider:1225}

export function survivor(ctx,id,x,z){
  const c=casting(identifiers[id],id)
  const {root,hips,spine,head,arms,legs,jaw,emote}=character(c)
  const rescued=id==='hiker',bandit=id==='raider'
  root.position.set(x,0,z)
  ctx.scene.add(root)
  if(ctx.shade){
    const contact=new T.Mesh(new T.PlaneGeometry(1.12,.83),ctx.shade)
    contact.position.set(0,.058,.018)
    contact.rotation.x=-Math.PI/2
    root.add(contact)
  }
  const phase=c.seed*.17
  let last=0
  function update(t,player,settled=false){
    if(!root.visible)return
    const dx=player.x-root.position.x,dz=player.z-root.position.z,d=Math.hypot(dx,dz)
    const dt=t-last;last=t
    if(d>30)return
    const a=atan2(dx,dz)-root.rotation.y
    const delta=atan2(sin(a),cos(a))
    const turn=d<14?delta*(dt<=0||dt>.35?1:1-Math.exp(-dt*6)):0
    root.rotation.y+=turn
    const breath=sin(t*2.4+phase),close=1-T.MathUtils.smoothstep(d,2,8)
    const shift=sin(t*.68+phase),nod=sin(t*3.2+phase)
    hips.position.set(.009*shift,.948,0)
    hips.rotation.y=.043*shift
    spine.rotation.set(.017+.012*breath,.045*sin(t*1.07+phase),.021*sin(t*.92+phase))
    head.rotation.y=close*T.MathUtils.clamp(delta-turn,-.25,.25)+(1-close)*.37*sin(t*.85+phase)-spine.rotation.y
    head.rotation.x=.013+.03*nod-close*atan2(player.y-1.637*root.scale.y,Math.max(d,.5))
    head.rotation.z=.038*sin(t+phase)
    jaw.rotation.x=-.016+.009*(1+breath)+.037*close*Math.max(0,sin(7*t+phase))
    for(const {s,thigh,shin,foot} of legs){
      thigh.rotation.set(-.118-.051*s,.11*s,s*.064-.011*shift)
      shin.rotation.x=.207
      foot.rotation.x=-thigh.rotation.x-shin.rotation.x
    }
    for(const {s,upper,lower,hand,grip} of arms){
      upper.rotation.set(.084+.039*s*breath,-s*.018,s*(.149+.022*breath))
      lower.rotation.set(-.292-.092*close+.023*shift,s*.05,-s*.128)
      hand.rotation.set(.119+.05*nod,0,0)
      grip.rotation.z=-s*(.189+.05*shift)
    }
    if(rescued&&!settled){
      arms[1].upper.rotation.x=-.34-1.49*(1-close)
      arms[1].upper.rotation.z+=.28+.14*sin(t*5)
      arms[1].lower.rotation.x-=.54*(1-close)
      arms[1].hand.rotation.z+=.39*sin(t*5)
    }
    if(bandit&&!settled){
      arms[0].upper.rotation.x-=1.03*close
      arms[0].lower.rotation.x-=.37*close
      spine.rotation.x+=.138*close
    }
    if(settled){
      if(rescued){arms[1].lower.rotation.x-=.46*close;head.rotation.x+=.087*nod}
      if(bandit){spine.rotation.x+=.16;head.rotation.x+=.227}
    }
    const lid=Math.max(0,1-Math.abs((t+phase)%3.82-1.8)*11)
    emote(.168+.832*lid,bandit&&!settled?.19+.046*nod:.029*nod)
    hips.updateMatrixWorld(true)
  }
  return {root,update}
}
