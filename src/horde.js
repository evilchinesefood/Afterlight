import {Vector3, InstancedMesh, PlaneGeometry, Matrix4, DynamicDrawUsage, CanvasTexture, MeshBasicMaterial} from 'three'
import {createInfected} from './infected.js'
import {capacity,reserveSeed} from './casting.js'
import {batchCrowd} from './crowd.js'

const TAU=Math.PI*2
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const random=(a,b)=>a+(b-a)*Math.random()
const bodyRadius=.3, limit=174
// The ordinary walkers remain the majority even on later nights.
const cast=['walker','stalker','walker','siren','walker','brute','walker','walker','stalker','walker','walker','siren']

const makeActor=(seed,variant)=>Object.assign(createInfected(seed,variant),{seed})
const exclusion=.73
function nearPerson(ctx,x,z,r=exclusion){
  if(ctx.people)for(const p of ctx.people)if((x-p.x)**2+(z-p.z)**2<r*r)return true
  return false
}

export function makeHorde(ctx) {
  const list=[], spares=[]
  batchCrowd(ctx.scene,list)
  // Reserve a distinct silhouette and face within the whole resident cast,
  // even for two members of the same profession. Save the chosen seed.
  function newcomer(seed,type='walker'){
    const resident=[...list,...spares].map(a=>a.root.userData.appearance)
    return makeActor(reserveSeed(seed,type,resident),type)
  }
  const shadow=new InstancedMesh(new PlaneGeometry(1,1).rotateX(-Math.PI/2),ctx.shade,capacity)
  shadow.instanceMatrix.setUsage(DynamicDrawUsage)
  shadow.frustumCulled=false
  shadow.count=0
  ctx.scene.add(shadow)
  // The city shadow map is cached. Project soft moving silhouettes separately.
  const canvas=document.createElement('canvas')
  canvas.width=128;canvas.height=256
  const pen=canvas.getContext('2d',{willReadFrequently:true})
  pen.filter='blur(4px)';pen.lineCap='round'
  pen.lineWidth=17
  for(const side of [-1,1]){
    pen.beginPath()
    pen.moveTo(64+side*14,6);pen.lineTo(64+side*11,58);pen.lineTo(64+side*8,116)
    pen.moveTo(64+side*21,184);pen.lineTo(64+side*34,165);pen.lineTo(64+side*44,132)
    pen.stroke()
  }
  pen.beginPath();pen.moveTo(64,112);pen.lineTo(64,180);pen.lineWidth=45;pen.stroke()
  pen.beginPath();pen.arc(63,218,17,0,TAU);pen.fill()
  const casts=new InstancedMesh(new PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0,.5),
    new MeshBasicMaterial({map:new CanvasTexture(canvas),transparent:true,opacity:.56,depthWrite:false}),capacity)
  casts.frustumCulled=false;casts.count=0;ctx.scene.add(casts)
  const matrix=new Matrix4(),scale=new Vector3()
  function groundShadows(){
    casts.material.opacity=.56-.46*(ctx.climate?.night||0)
    shadow.count=casts.count=list.length
    for(let i=0;i<list.length;i++){
      const {root,corpse}=list[i],p=root.position
      const laid=clamp(corpse*1.5,0,1)
      const fade=Math.min(1,Math.max(0,5.8-corpse))
      scale.set(1.42*fade,1,(1.12+1.43*laid)*fade)
      matrix.makeRotationY(root.rotation.y).scale(scale)
      matrix.setPosition(p.x,.047,p.z)
      shadow.setMatrixAt(i,matrix)
      scale.set(1.3*fade,1,list[i].height*2.02*(1-laid))
      matrix.makeRotationY(.332+.017*Math.sin(list[i].age*6)).scale(scale)
      matrix.setPosition(p.x,.019,p.z)
      casts.setMatrixAt(i,matrix)
    }
    casts.instanceMatrix.needsUpdate=shadow.instanceMatrix.needsUpdate=true
  }
  const paths=makePaths(ctx)
  let spawnTime=0, spawnIndex=0, wasSiege=false
  let nextCall=0,replyTime=0,fromSide=1
  // A scream is answered across the district before a new group arrives.
  function distantVoices(dt,pressure) {
    if(pressure<.17){nextCall=replyTime=0;return}
    const muffled=ctx.sheltered?.52:1
    nextCall-=dt
    if(nextCall<=0){
      fromSide=random(.48,.86)*(fromSide>0?-1:1)
      ctx.audio.play('attack',muffled*(.21+.19*pressure),fromSide)
      replyTime=random(1.05,1.75)
      nextCall=random(13,21)-5*pressure
      if(!ctx.sheltered)spawnTime=Math.min(spawnTime,1.8)
    }else if(replyTime>0&&(replyTime-=dt)<=0){
      ctx.audio.play('growl',muffled*.24,-fromSide)
      ctx.audio.play('groan',muffled*.29,-.38*fromSide)
    }
  }
  const origin=new Vector3(), direction=new Vector3()
  const dispose=actor=>{
    ctx.scene.remove(actor.root)
    actor.root.geometry.dispose()
    actor.root.skeleton.dispose()
  }
  // Separation also applies to knockback and a survivor who has just
  // joined the party. Only infected move, never the NPC's interaction point.
  function separate(p){
    if(!ctx.people)return
    for(const person of ctx.people){
      const x=p.x-person.x,z=p.z-person.z,r2=x*x+z*z
      if(r2>=exclusion*exclusion)continue
      const d=Math.sqrt(r2),gap=exclusion+.003-d
      ctx.move(p,d?gap*x/d:gap,d?gap*z/d:0,bodyRadius)
      if(nearPerson(ctx,p.x,p.z,exclusion-.01)){
        for(let i=0;i<8;i++){
          const x=person.x+.76*Math.cos(i*TAU/8),z=person.z+.76*Math.sin(i*TAU/8)
          if(!nearPerson(ctx,x,z)&&ctx.clear(x,z,bodyRadius)&&Math.abs(x)<=limit&&Math.abs(z)<=limit){
            p.x=x;p.z=z;break
          }
        }
      }
    }
  }
  function spawn(x,z,seed,speed,yaw,alert,type,saved) {
    const index=type?spares.findIndex(z=>z.variant===type):0
    if(!saved&&index<0&&spares.length&&spares.length+list.length>=capacity)dispose(spares.pop())
    const actor=saved || (index<0?null:spares.splice(index,1)[0]) || newcomer(seed,type)
    const {root,height,variant}=actor
    const brute=variant==='brute',siren=variant==='siren',stalker=variant==='stalker'
    if(brute)speed=.98
    if(siren)speed=1.28
    if(stalker)speed=1.69
    root.visible=true
    root.position.set(x,0,z)
    separate(root.position)
    root.rotation.y=yaw
    ctx.scene.add(root)
    const zed={
      root,height,speed,variant,seed:actor.seed,contact:actor.contact,
      ability:0,rest:0,group:-1,nextPose:0,offscreen:false,
      hp:Math.round((brute?154:siren?66:stalker?60:81)+52*(height-1.7)+random(-9,11)),
      alert, attack:0, cooldown:0, age:0, corpse:0, pain:0, stagger:0,
      growl:random(.75,3.3), wander:random(0,TAU),
      pushX:0, pushZ:0, animate:actor.animate, nextCheck:0,
      damage(amount,dir,point) {
        if (zed.hp<=0) return
        const side=point?(point.x-root.position.x)*Math.cos(root.rotation.y)-(point.z-root.position.z)*Math.sin(root.rotation.y):0
        root.userData.impact=clamp(side*4,-1,1)
        zed.hp-=amount
        zed.alert=12
        zed.pain=.27
        zed.stagger=amount>22?.225:.09
        zed.attack=zed.ability=0
        zed.rest=Math.max(zed.rest,1.9)
        zed.cooldown=Math.max(zed.cooldown,.45)
        const kick=clamp(amount*.068,1.4,5.5)*(brute?.38:1)
        zed.pushX=dir.x*kick
        zed.pushZ=dir.z*kick
      }
    }
    actor.animate(0)
    list.push(zed)
    return zed
  }
  function spawnVariant(type,x,z,yaw=0,alert=0) {
    if(!cast.includes(type)||list.length>=capacity)return null
    const zed=spawn(x,z,45000+spawnIndex++,1.21,yaw,alert,type)
    groundShadows()
    return zed
  }
  // A migrating pack borrows from the resident cast just like a normal
  // arrival. Do not build meshes or allocate another palette in combat.
  function join(x,z,yaw,group=-1,angry=false){
    if(list.length>=capacity||!spares.length||!ctx.clear(x,z,.42)||nearPerson(ctx,x,z,1.5))return
    for(const a of list)if((a.root.position.x-x)**2+(a.root.position.z-z)**2<1.3)return
    const zed=spawn(x,z,50000+spawnIndex++,1.16+(spawnIndex%5)*.134,yaw,angry?10:0)
    zed.group=group
    zed.nextCheck=0
    return zed
  }
  function reset() {
    // A restart can reuse the entire resident cast. Reapply the opening
    // seeds first, then fill each reserve slot with a matching variant.
    // If a restored game has different models, retire only its leftovers.
    const pool=[...list,...spares]
    for(const z of list)ctx.scene.remove(z.root)
    function reuse(type,seed){
      const i=pool.findIndex(o=>o.variant===type&&(seed===undefined||o.seed===seed))
      return i<0?null:pool.splice(i,1)[0]
    }
    list.length=spares.length=0
    wasSiege=false
    nextCall=replyTime=0
    spawnTime=4
    spawnIndex=0
    paths.reset()
    // First avenue. Keep the near lane open for a clear initial read.
    for (const [x,z,seed,v,yaw,alert,type] of [
      [-.92,6.2,10,.78,.24,9],
      [1.79,4.6,30,.96,-.19,6],
      [-.66,.1,3,1.26,.22,0],
      [2.56,-4.5,9,1.12,-.09,0,'stalker'],
      [-8,21,7,1.03,2.1,0,'siren'],
      [9,-4,15,1.37,-1.3,0,'brute'],
    ]) {
      if(ctx.clear(x,z,.34)&&!nearPerson(ctx,x,z))
        spawn(x,z,seed,v,yaw,alert,type,reuse(type||'walker',seed)||makeActor(seed,type))
    }
    // Prebuild the remaining cast at load time. A FIFO rotation keeps each
    // visible actor unique without generating mesh data during combat.
    const base=Math.floor(Math.random()*0xffff)+200
    while(spares.length+list.length<capacity){
      const type=cast[spares.length%cast.length]
      spares.push(reuse(type)||newcomer(base+spares.length,type))
    }
    for(const z of pool)dispose(z)
    groundShadows()
  }
  function replenish(player,difficulty,siege,pressure) {
    // Replace far stragglers beyond the active district. Bias arrivals
    // toward the road to the north, then surround the forest beacon.
    const d=siege?random(14,21):random(22,32)-pressure*3
    const hidden=ctx.sheltered&&!siege
    for(let i=0;i<16;i++) {
      const a=i>6||spawnIndex%3===1||siege||ctx.driving?random(0,TAU):random(-1.4,1.4)
      const x=player.x+Math.sin(a)*d,z=player.z-Math.cos(a)*d
      if(Math.abs(x)>limit-.6||Math.abs(z)>limit-.6||!ctx.clear(x,z,.45)||nearPerson(ctx,x,z,1.5)) continue
      if(hidden&&ctx.sites.some(site=>Math.abs(x-site.x)<10&&Math.abs(z-site.z)<10))continue
      if(list.some(o=>(o.root.position.x-x)**2+(o.root.position.z-z)**2<4)) continue
      const runner=Math.random()<(siege?.48:.1+difficulty*.29+pressure*.135)
      const v=runner?random(2.28,2.9):random(.99,1.61)
      // Shift encounters in the eastern medical district and at the highway
      // without allocating extra characters or pinning spawns to a room.
      const local=Math.abs(player.z-88)<14?'brute':player.x>72&&Math.abs(player.z)<38?(player.x<108?'siren':'stalker'):null
      const preferred=local&&spawnIndex%3===0&&spares.some(z=>z.variant===local)?local:undefined
      spawn(x,z,100+spawnIndex++,v,Math.atan2(player.x-x,player.z-z),siege?120:hidden?0:10+pressure*7,preferred)
      return true
    }
    return false
  }
  function probe(p,x,z,max) {
    origin.set(p.x,.96,p.z)
    direction.set(x,0,z)
    return ctx.ray(origin,direction,max)
  }
  function update(dt,time,player,siege,noise) {
    const late=ctx.mode==='endless'?Math.min(1,((ctx.climate?.day||1)-1)/6):0
    const difficulty=clamp(time/215,0,1)+late*.42
    const {night=0,dusk=0}=ctx.climate||{}
    const pressure=Math.max(.68*dusk,night)
    const senses=ctx.senses
    const hiding=senses?.sneak>.62&&!senses.lit&&noise>3.5
    const quiet=(ctx.sheltered||hiding)&&!siege&&!ctx.driving&&noise>3.5
    const diversion=!siege&&senses?.lure?.until>time&&time>=senses.lure.land?senses.lure:null
    distantVoices(dt,pressure)
    // Later endless nights can fill the larger pool. Keep day one and the
    // timed evacuation encounter at their original difficulty.
    const cap=siege?12:Math.min(capacity,Math.min(14,6+Math.floor(difficulty*5+pressure*4)+(ctx.driving?3:0))+Math.floor(late*night*10))
    if(siege&&!wasSiege) spawnTime=0
    wasSiege=siege
    const hearing=senses?.hush?12:39,hear=ctx.driving||noise<2.6
    paths.refresh(time,player)
    let active=0
    for(let i=list.length-1;i>=0;i--) {
      const z=list[i],p=z.root.position
      const delX=player.x-p.x,delZ=player.z-p.z
      const dist=Math.sqrt(delX*delX+delZ*delZ)||.001
      z.age+=dt
      if(dist>48||z.corpse>5.8||(list.length>14&&z.corpse>1.5)) {
        list.splice(i,1)
        ctx.scene.remove(z.root)
        spares.push(z)
        continue
      }
      if(Math.abs(z.pushX)+Math.abs(z.pushZ)>.014) {
        ctx.move(p,z.pushX*dt,z.pushZ*dt,bodyRadius)
        const drag=Math.exp(-9*dt)
        z.pushX*=drag;z.pushZ*=drag
      }
      if(z.hp<=0) {
        z.corpse+=dt
        if(z.corpse<=1)z.animate(time,0,0,0,Math.min(1,z.corpse/.89))
        if(z.corpse>4.8)p.y=-(z.corpse-4.8)*.63
        continue
      }
      active++
      const brute=z.variant==='brute',siren=z.variant==='siren',stalker=z.variant==='stalker'
      const clearance=stalker?1.079:brute?1:.93
      z.rest-=dt
      z.cooldown-=dt
      z.pain=Math.max(0,z.pain-dt)
      z.stagger=Math.max(0,z.stagger-dt)
      z.alert=Math.max(0,z.alert-dt*(quiet?(hiding?3.8:2.4):1))
      z.growl-=dt
      const sighted=senses?.lit&&-(delX*senses.dx+delZ*senses.dz)>dist*.86
      const sound=quiet?1.64:Math.max(2.46,senses?.radius??7.6)
      if(siege||ctx.driving||hear&&dist<hearing||dist<sound+(quiet?0:night*3.5))z.alert=15
      let moveX=delX/dist,moveZ=delZ/dist
      const check=time>=z.nextCheck
      if(check) {
        z.nextCheck=time+random(.13,.23)
        // Sight and movement share the same local obstacle test.
        const open=paths.direct(p,moveX,moveZ,dist)
        const sees=quiet?(hiding?3.5:6):sighted?32:18+difficulty*5+night*7
        if(open&&dist<sees)z.alert=11
        z.goal=open||z.alert<=0?null:paths.next(p,player)
      }
      // A loud decoy attracts the nearest walkers until another shot
      // rings out. The target is a location, never an invisible player.
      const lure=diversion&&!hear&&dist>3&&!z.attack&&!z.ability&&
        (p.x-diversion.x)**2+(p.z-diversion.z)**2<21*21
      const hunting=z.alert>0&&!lure
      if(z.growl<=0&&dist<24) {
        const voice=hunting&&(dist<5||Math.random()<.44)?'growl':'groan'
        ctx.audio.play(voice,clamp(1.15-dist*.045,.14,1)*(z.goal?.62:1),ctx.pan(p))
        z.growl=random(3.4,8.3)-night*.85
      }
      let speed=0,special=0
      if(hunting) {
        if(z.goal&&dist>1.12) {
          const ex=z.goal.x-p.x,ez=z.goal.z-p.z
          const norm=Math.hypot(ex,ez)
          if(norm>.09) {
            moveX=ex/norm
            moveZ=ez/norm
          } else z.nextCheck=0
        }
        speed=z.speed*(1+difficulty*.41+(siege?.34:0)+night*(siege?.115:.28))
        speed*=1+Math.sin(z.age*4+z.wander)*.095
        // A siren plants its feet and raises both arms. A stagger can
        // interrupt the call before it rouses a second pack.
        if(siren){
          if(!z.ability&&z.rest<=0&&dist>3&&dist<15&&!z.attack&&!z.goal&&!z.stagger)z.ability=.001
          if(z.ability>0){
            const before=z.ability
            z.ability+=dt
            speed=0
            special=Math.sin(Math.min(1,z.ability/1.78)*Math.PI)
            if(before<.72&&z.ability>=.72){
              ctx.audio.play('attack',1,ctx.pan(p))
              ctx.audio.play('groan',.86,ctx.pan(p))
              for(const ally of list)if(ally.hp>0&&ally.root.position.distanceToSquared(p)<32*32)ally.alert=15
              spawnTime=0
            }
            if(z.ability>=1.78){z.ability=0;z.rest=14}
          }
        }else if(stalker){
          // Feint across the street, then charge briefly in a fixed lane.
          if(!z.ability&&z.rest<=0&&!z.goal&&!z.stagger&&!z.attack&&dist>3&&dist<11){
            z.ability=.001;z.dashX=moveX;z.dashZ=moveZ
            ctx.audio.play('growl',.78,ctx.pan(p))
          }
          if(z.ability>0){
            z.ability+=dt
            special=clamp(z.ability*3,0,1)*clamp((1.52-z.ability)*3,0,1)
            if(z.ability<.42)speed=.2
            else if(z.ability<1.24&&dist>1.4&&!z.goal){
              moveX=z.dashX;moveZ=z.dashZ;speed=siege?3.85:4.82
            }else speed*=.52
            if(z.ability>1.52||dist<1.38){z.ability=0;z.rest=3.84}
          }else if(z.rest>1.3&&dist>2.7&&!z.goal){
            const angle=.63*Math.sin(z.wander+z.age*1.8)
            const x=moveX*Math.cos(angle)+moveZ*Math.sin(angle)
            moveZ=moveZ*Math.cos(angle)-moveX*Math.sin(angle);moveX=x
          }
        }
        if(z.attack===0&&(!siren||!z.ability)&&z.cooldown<=0&&!z.stagger&&(dist<1.32||check&&z.goal)) {
          const wall=probe(p,moveX,moveZ,Math.min(1.04,dist))
          if(wall?.box.hp>0||!wall&&dist<1.32) {
            z.attack=.001
            if(dist<9)ctx.audio.play('attack',wall?.45:.89,ctx.pan(p))
            z.wall=wall?.box
            z.swingX=moveX; z.swingZ=moveZ
          }
        }
        if(z.attack>0) {
          const before=z.attack
          z.attack+=dt*(1+night*.13)/(brute?1.21:stalker?.69:z.speed>2?.76:.89)
          if(z.attack>=.47&&before<.47) {
            // Recheck at contact so a dodge or a closing obstacle can save the player.
            if(z.wall) {
              const target=probe(p,z.swingX,z.swingZ,1.2)
              if(target&&target.box===z.wall) {
                const braced=z.wall.kind==='barricade'
                const damage=brute?(braced?37:68):braced?(z.speed>2?16:12):(z.speed>2?33:25)
                ctx.break(z.wall,damage,origin.clone().addScaledVector(direction,target.dist),direction)
                if(z.wall.gone)paths.reset()
              }
            } else if(dist<1.54&&!probe(p,delX/dist,delZ/dist,dist)) {
              ctx.hurt(Math.round((brute?25:stalker?11:14)+difficulty*5+(siege?2:0)))
            }
          }
          if(z.attack>=1) {
            z.attack=0
            z.cooldown=random(.48,.84)-night*.16
          }
        }
        if(z.attack||dist<clearance+.05||z.stagger)speed=0
      } else if(lure||z.group>=0&&senses?.packs[z.group]){
        const pack=lure?diversion:senses.packs[z.group]
        const x=pack.x-p.x,depth=pack.z-p.z,n=Math.hypot(x,depth)||.001
        moveX=x/n;moveZ=depth/n
        speed=z.stagger?0:Math.min(z.speed*(lure?1.28:1.06),Math.max(0,n-.36))
      } else {
        const yaw=z.wander+Math.sin(time*.34+z.wander)*.71
        moveX=Math.sin(yaw);moveZ=Math.cos(yaw)
        speed=Math.max(0,.21*Math.sin(z.age*.45+z.wander))
      }
      const heading=Math.atan2(moveX,moveZ)
      const angle=heading-z.root.rotation.y
      const turn=Math.atan2(Math.sin(angle),Math.cos(angle))
      z.root.rotation.y+=turn*(1-Math.exp(-dt*(hunting?10:2)))
      let vx=moveX*speed,vz=moveZ*speed
      for(const other of list) {
        if(other===z||other.hp<=0)continue
        const x=p.x-other.root.position.x,z0=p.z-other.root.position.z
        const r2=x*x+z0*z0
        if(r2>.81||r2<.000001)continue
        const f=3.96/Math.sqrt(r2)-4.4
        vx+=x*f
        vz+=z0*f
      }
      // Leave breathing room at the camera even if a crowd presses forward.
      if(ctx.driving&&dist<1.67){
        // Keep actors outside the vehicle's cabin without moving the camera.
        const force=(1.67-dist)*22
        vx-=delX*force/dist
        vz-=delZ*force/dist
      }else if(dist<clearance) {
        const force=(clearance-dist)*17
        vx-=delX*force/dist
        vz-=delZ*force/dist
      }
      const wasX=p.x,wasZ=p.z
      ctx.move(p,vx*dt,vz*dt,bodyRadius)
      separate(p)
      const actual=Math.sqrt((p.x-wasX)**2+(p.z-wasZ)**2)/(dt||1)
      if(speed>0&&actual<.12)z.nextCheck=Math.min(z.nextCheck,time+.076)
      // Coalesce intermediate simulation steps. Close encounters, attacks,
      // visible hit reactions and their contact volumes still update in full.
      if(!ctx.intermediate||dist<4||z.attack||z.pain){
        if(time>=z.nextPose||dist<12||!z.offscreen&&z.nextPose-time>.073||z.attack||z.pain||special){
          z.animate(time,Math.min(actual,4.85),z.attack,z.pain/.27,0,special)
          z.nextPose=z.offscreen&&dist>15?time+.12:dist>24?time+.073:dist>15?time+.038:time
        }
      }
    }
    spawnTime-=dt
    if(active<cap&&spawnTime<=0&&list.length<capacity){
      if(replenish(player,difficulty,siege,pressure))
        spawnTime=ctx.driving?.71:siege?(active<7?.47:1.41):active<3?.81:(random(2.64,4.21)-1.04*difficulty)*(1-.38*pressure)
      else spawnTime=.4
    }
    if(!ctx.intermediate)groundShadows()
  }
  // Snapshots intentionally contain only game data. Preserve the seed of
  // the actual pooled model, rather than the seed of the latest spawn event.
  const fields=['hp','speed','alert','attack','cooldown','age','corpse','pain',
    'group','stagger','growl','wander','pushX','pushZ','ability','rest','dashX',
    'dashZ','swingX','swingZ']
  function snapshot(){
    return {
      version:1,spawnTime,spawnIndex,wasSiege,nextCall,replyTime,fromSide,
      list:list.map(z=>{
        const {x,y,z:depth}=z.root.position
        const out={seed:z.seed,variant:z.variant,x,y,z:depth,yaw:z.root.rotation.y}
        for(const key of fields)if(Number.isFinite(z[key]))out[key]=z[key]
        if(z.wall&&z.attack)out.wall=ctx.boxes.indexOf(z.wall)
        return out
      }),
      reserve:spares.map(({seed,variant})=>({seed,variant}))
    }
  }
  function restore(data){
    const valid=o=>o&&cast.includes(o.variant)&&Number.isSafeInteger(o.seed)
    if(data?.version!==1||!Array.isArray(data.list)||data.list.length>capacity||
       !Array.isArray(data.reserve)||data.reserve.length>capacity||!data.reserve.every(valid)||
       ![data.spawnTime,data.spawnIndex,data.nextCall,data.replyTime,data.fromSide].every(Number.isFinite))return false
    for(const z of data.list){
      if(!valid(z)||![z.x,z.y,z.z,z.yaw,z.hp,z.speed,z.alert].every(Number.isFinite)||
         Math.abs(z.x)>limit||Math.abs(z.z)>limit)return false
      if(z.variant==='stalker'&&z.ability>0&&![z.dashX,z.dashZ].every(Number.isFinite))return false
    }
    // Consume each live or spare mesh at most once, and keep the same list
    // reference for collision checks and other observers across a load.
    const pool=[...list,...spares]
    for(const z of list)ctx.scene.remove(z.root)
    list.length=spares.length=0
    function take(o){
      const index=pool.findIndex(a=>a.seed===o.seed&&a.variant===o.variant)
      return index<0?makeActor(o.seed,o.variant):pool.splice(index,1)[0]
    }
    for(const o of data.list){
      const z=spawn(o.x,o.z,o.seed,o.speed,o.yaw,o.alert,o.variant,take(o))
      z.root.position.y=o.y
      for(const key of fields)if(Number.isFinite(o[key]))z[key]=o[key]
      if(o.wall!=null){
        z.wall=ctx.boxes[o.wall]
        if(!z.wall||z.wall.gone||!Number.isFinite(z.swingX)||!Number.isFinite(z.swingZ))z.attack=0
      }
      z.animate(z.age,0,z.attack,z.pain/.27,Math.min(1,z.corpse/.89))
    }
    for(const o of data.reserve)if(spares.length+list.length<capacity)spares.push(take(o))
    // Load pre-expansion saves without changing the on-screen cast.
    while(list.length+spares.length<capacity)
      spares.push(newcomer(68000+spares.length,cast[spares.length%cast.length]))
    for(const actor of pool)dispose(actor)
    spawnTime=data.spawnTime;spawnIndex=data.spawnIndex;wasSiege=!!data.wasSiege
    nextCall=data.nextCall;replyTime=data.replyTime;fromSide=data.fromSide
    paths.reset();groundShadows()
    return true
  }
  return {list,reset,update,spawnVariant,snapshot,restore,join,groundShadows}
}

// A single breadth-first field shared by the entire horde. Solids are
// inflated by the body radius. Breakable cells are legal paths because
// an infected will stop to force a way through at arm's length.
function makePaths(ctx) {
  const cell=.625, width=161, pad=(width-1)/2
  const size=width*width
  const cost=new Int16Array(size), queue=new Int32Array(size)
  const dirs=[1,-1,width,-width,1+width,1-width,width-1,-width-1]
  let baseX=0,baseZ=0,expires=-1,dirty=true,front=0,end=0
  function reset(){expires=-1}
  function refresh(time,p) {
    // A sliding field covers only the simulated neighborhood, even at
    // the highway's outer edge. Recenter early after driving or teleporting.
    if(expires>time&&Math.abs(p.x/cell-baseX-pad)<7&&Math.abs(p.z/cell-baseZ-pad)<7)return
    const x=Math.round(p.x/cell)-pad,z=Math.round(p.z/cell)-pad
    // Only permanent obstacles and stationary survivors block this grid.
    // Reuse the field when the player stays in a cell. A reset always
    // invalidates it, even when loading into the same position.
    if(expires<0||baseX!==x||baseZ!==z)dirty=true
    expires=time+.46
    baseX=x;baseZ=z
  }
  function begin(){
    dirty=false
    cost.fill(-1)
    const rad=bodyRadius+.006
    for(const b of ctx.boxes) {
      if(b.gone||b.min.y>=1.7||b.hp>0)continue
      const l=Math.max(0,Math.ceil((b.min.x-rad)/cell)-baseX)
      const r=Math.min(width-1,Math.floor((b.max.x+rad)/cell)-baseX)
      if(l>r) continue
      const n=Math.max(0,Math.ceil((b.min.z-rad)/cell)-baseZ)
      const s=Math.min(width-1,Math.floor((b.max.z+rad)/cell)-baseZ)
      for(let j=n;j<=s;j++)cost.fill(-2,j*width+l,j*width+r+1)
    }
    // Include survivors in the same local route field as fixed obstacles.
    if(ctx.people)for(const friend of ctx.people){
      const x=friend.x/cell-baseX,z=friend.z/cell-baseZ
      for(let j=Math.max(0,Math.floor(z)-1);j<=Math.min(width-1,Math.ceil(z)+1);j++)
      for(let i=Math.max(0,Math.floor(x)-1);i<=Math.min(width-1,Math.ceil(x)+1);i++)
        if((i-x)**2+(j-z)**2<(exclusion/cell)**2)cost[j*width+i]=-2
    }
    const cells=Math.floor(limit/cell)
    for(let j=0;j<width;j++){
      if(Math.abs(baseZ+j)>cells)cost.fill(-2,j*width,(j+1)*width)
      else {
        if(baseX< -cells)cost.fill(-2,j*width,j*width-cells-baseX)
        if(baseX+width>cells+1)cost.fill(-2,j*width+cells-baseX+1,(j+1)*width)
      }
    }
    // Give the outer ring a sentinel value for branch-free neighbor reads.
    cost.fill(-2,0,width)
    cost.fill(-2,size-width)
    for(let j=width;j<size;j+=width)cost[j]=cost[j-1]=-2
    const start=pad+pad*width
    cost[start]=0
    queue[0]=start
    front=0;end=1
  }
  // Open paths never need the field. For an obstructed path, expand
  // through the requested layer so every adjacent cell can be scored.
  // The queue remains live for any further actors querying this field.
  function expand(target){
    if(dirty)begin()
    while(front<end){
      const here=queue[front]
      if(cost[target]>=0 && cost[here]>cost[target])break
      front++
      const v=cost[here]+1
      for(let k=0;k<8;k++) {
        const n=here+dirs[k]
        if(cost[n]!==-1)continue
        if(k>=4&&(cost[here+(k<6?1:-1)]===-2||cost[here+(k%2?-width:width)]===-2))continue
        cost[n]=v
        queue[end++]=n
      }
    }
  }
  function next(p,player) {
    const px=Math.round(p.x/cell)-baseX,pz=Math.round(p.z/cell)-baseZ
    if(px<1||px>=width-1||pz<1||pz>=width-1)return null
    const i=pz*width+px
    expand(i)
    let best=null,score=Infinity
    for(let k=0;k<8;k++) {
      const n=i+dirs[k]
      if(cost[n]<0) continue
      if(k>=4&&(cost[i+(k<6?1:-1)]===-2||cost[i+(k%2?-width:width)]===-2))continue
      const x=(n%width+baseX)*cell,z=(Math.floor(n/width)+baseZ)*cell
      const d=cost[n]+Math.hypot(x-player.x,z-player.z)*.45
      if(d<score){score=d;best={x,z}}
    }
    return best
  }
  function direct(p,x,z,length) {
    for(let i=.33;i<length;i+=.46)
      if(!ctx.clear(p.x+i*x,p.z+i*z,bodyRadius)||nearPerson(ctx,p.x+i*x,p.z+i*z))return false
    return true
  }
  return {reset,refresh,next,direct}
}
