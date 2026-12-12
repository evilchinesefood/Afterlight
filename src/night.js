import * as T from 'three'
const {smoothstep,clamp}=T.MathUtils
export const DAY=480
export function climateAt(time,c={}){
 const elapsed=15.5+time*24/DAY,h=(elapsed%24+24)%24,d=Math.floor(elapsed/24)
 const sun=Math.max(0,Math.cos((h-12)*Math.PI/13.4))
 const night=1-smoothstep(h,4.75,7)+smoothstep(h,17.5,20)
 const dusk=smoothstep(h,16,18.5)*(1-smoothstep(h,18.55,20.4))
 const storm=smoothstep(h,16.8,18.9)*(1-smoothstep(h,20.5,23.96))
 const shower=smoothstep(h,1,3)*(1-smoothstep(h,4,6.6))
 const rain=clamp(storm*(d===0?1:.67+.32*Math.cos(d*2.1))+shower*(.42+.28*Math.sin(d*2))+.18*Math.sin(time*.073)*storm,0,1)
 const fog=clamp(.15+.38*night+.32*rain+.12*dusk+.06*Math.cos(time*.034),0,1)
 const strike=(time+9.1)%19.7
 const lightning=rain>.52?Math.max(0,1-strike*10,1-Math.abs(strike-.22)*7):0
 const outage=clamp(smoothstep(h,17.6,20.5)+1-smoothstep(h,4,6.15),0,1)
 const pad=n=>String(Math.floor(n)).padStart(2,'0')
 return Object.assign(c,{night,dusk,sun,rain,fog,lightning,outage,phase:h/24,day:1+d,hour:h,
  clock:pad(h)+':'+pad(h*60%60),weather:rain>.65?'Storm':rain>.18?'Rain':night>.65?'Night':dusk>.25?'Dusk':h<7?'Dawn':'Daylight'})
}
// Anchors share the collision grid with the original doors. Rebuilding a
// breached doorway never allocates another collider or copies scene geometry.
export function thresholds(ctx){
 const anchors=[],active=ctx.barricades=[]
 const geo=new T.BoxGeometry(1.93,.24,.097)
 const board=new T.MeshLambertMaterial({color:0x9c754f})
 const bolt=new T.MeshLambertMaterial({color:0x423933})
 const nail=new T.BoxGeometry(.047,.047,.13)
 for(const door of ctx.boxes.filter(b=>b.kind==='door')){
  const pos=door.getCenter(new T.Vector3()),axis=door.max.x-door.min.x<1
  const b=ctx.solid(pos.x,pos.z,axis?.31:1.66,axis?1.66:.31,2.21,'barricade',140)
  b.surface='wood';b.gone=true
  const group=new T.Group()
  group.rotation.y=axis?Math.PI/2:0;group.position.set(pos.x,0,pos.z)
  for(let i=0;i<6;i++){
   const slat=new T.Mesh(geo,board)
   slat.position.set(0,.32+.34*i,.028*(i%2));slat.rotation.z=Math.sin(i*3.8+.4)*.087
   for(const s of [-1,1]){
    const n=new T.Mesh(nail,bolt);n.position.x=s*.77;slat.add(n)
   }
   group.add(slat)
  }
  group.visible=false;ctx.scene.add(group)
  anchors.push({door,b,group,pos})
 }
 function sync(){
  active.length=0
  for(const a of anchors){
   a.group.visible=!a.b.gone
   if(a.group.visible)active.push(a.b)
  }
 }
 function nearby(p,dir){
   for(const a of anchors){
    const dx=a.pos.x-p.x,dz=a.pos.z-p.z,d=Math.hypot(dx,dz)
    if(d<2.55&&dx*dir.x+dz*dir.z>Math.max(.05,d*.48))return a
   }
 }
 function change(a,on){
  if(on){ctx.hide(a.door);a.b.hp=a.b.initial}
  a.b.gone=!on;sync()
  ctx.audio.play('wood',+on)
 }
 return {anchors,change,nearby,sync,reset(){for(const a of anchors)a.b.gone=true;sync()}}
}
