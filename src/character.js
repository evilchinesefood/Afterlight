import {distant} from './distant.js'
import {outfitter} from './outfitter.js'
import * as T from 'three'
import {library,actorMaterial} from './character-library.js'

const sides=[-1,1]
const clamp=x=>Math.min(1,Math.max(0,x))
function colour(n,light=1){return new T.Color(n).multiplyScalar(light)}
const white=colour(0xffffff)

// Named anchors, in metres. Keep the order in sync with the asset baker.
function biped(width){
  const bones=[],legs=[],arms=[]
  function joint(parent,name,x,y,z){
    const b=new T.Bone()
    b.name=name
    b.position.set(x,y,z)
    if(parent)parent.add(b)
    b.userData.joint=bones.length
    bones.push(b)
    return b
  }
  const hips=joint(null,'pelvis',0,.947,0),spine=joint(hips,'spine',0,.047,0)
  const head=joint(spine,'head',0,.513,.024)
  for(const s of sides){
    const id=s>0?'.L':'.R'
    const thigh=joint(hips,'thigh'+id,.099*s*width,-.01,0)
    const shin=joint(thigh,'knee'+id,0,-.435,0),foot=joint(shin,'ankle'+id,0,-.407,0)
    legs.push({s,thigh,shin,foot})
  }
  for(const s of sides){
    const id=s>0?'.L':'.R'
    const upper=joint(spine,'shoulder'+id,.18*s*width,.413,0)
    const lower=joint(upper,'elbow'+id,0,-.3,0),hand=joint(lower,'wrist'+id,0,-.25,0)
    arms.push({s,upper,lower,hand})
  }
  const jaw=joint(head,'mandible',0,.093,.033)
  for(const arm of arms)arm.grip=joint(arm.hand,arm.s>0?'fingers.L':'fingers.R',0,-.091,0)
  hips.updateMatrixWorld(true)
  return {hips,spine,head,arms,legs,jaw,bones}
}

function layers(c){
  const {parts,tex}=library()
  const list=[]
  function layer(name,tile,dye,rough,kind){
    if(!parts[name]&&name.endsWith('-legs'))return
    list.push({a:parts[name],bounds:tex[tile||name],dye,rough,kind})
  }
  const base=colour(c.npc?0xffffff:c.pallor,c.complexion)
  const tint=base.clone().multiply(new T.Color().fromArray(tex.skinTint[c.face]))
  if(c.profile===1)tint.multiply(new T.Color(.9,1.17,1.27))
  if(!c.npc)tint.multiplyScalar(.78)
  const hair=colour(c.hairColor,1.35)
  const upper=colour(c.top,1.22),lower=colour(c.pants,1.21)
  const bib=c.outfit==='overalls'
  layer('head',c.face,base,.29,'head')
  layer('mouth','blank',colour(0x210e10),.38,'mouth')
  layer('hands','body',tint,.23,'hands')
  layer(c.cloth+'-skin','body',tint,.22,'skin')
  layer(c.bottom+'-legs','body',tint,.22,'skin')
  layer(c.cloth,null,bib?lower:upper,.055,'cloth')
  layer(c.bottom+'-bottom',c.bottom,bib?upper:lower,.071,'cloth')
  layer(c.boots,null,white,.21,'shoes')
  layer('low-poly',c.eye,white,.67,'eyes')
  layer('teeth_base',null,colour(c.npc?0xfff6df:0xdeba90),.34,'teeth')
  layer(c.brow,null,hair.clone().multiplyScalar(c.npc?1.03:.49),.05,'brow')
  if(c.hair!=='bald')layer(c.hair,null,hair,.16,'hair')
  if(c.hat==='fedora')layer('fedora01',null,white,.09,'hat')
  return list
}

function shape(c,{a,kind}){
  const positions=new Float32Array(a.p.length)
  const body=kind==='cloth'||kind==='skin'||kind==='hands'||kind==='shoes'
  for(let i=0;i<a.p.length;i++)positions[i]=a.p[i]/16384
  for(const key in a.morphs){
    const amount=c.blend[key]
    if(!amount)continue
    const [delta,step]=a.morphs[key],q=step*amount
    for(let i=0;i<delta.length;i++)positions[i]+=q*delta[i]
  }
  for(let i=0;i<a.n;i++){
    const j=i*3
    let x=positions[j],y=positions[j+1],z=positions[j+2]
    const width=c.build
    const jaw=clamp((1.603-y)*18)*clamp((z-.033)*12)
    const skull=body?clamp((y-1.454)*15):1
    if(skull>0){
      x*=1+(c.scaleX-1+jaw*c.jowl*14)*skull
      y+=(c.scaleY-1)*(y-1.507)*skull
      z+=jaw*c.jowl*skull
    }
    if(skull<1){
      const k0=1-skull
      const arm=clamp((Math.abs(x)-.094)/.099)
      y-=.014*arm*clamp((y-1.22)*6)
      x*=1+k0*(width-1)
      z*=1+k0*(width-1)*.72
    }
    if(kind==='shoes'&&c.lower!=='shorts'&&c.lower!=='dress'){
      // Tuck the sock and boot cuff under the fitted trouser leg.
      const wrap=clamp((y-.121)*31)*.32
      x+=(Math.sign(x)*.099*width-x)*wrap
      z+=(.008-z)*wrap
    }
    if(kind==='hair'&&c.hat&&y>1.646){
      y=1.646+(y-1.646)*.63
      x*=.907
      z=.04+(z-.04)*.861
    }
    positions[j]=x;positions[j+1]=y;positions[j+2]=z
  }
  return positions
}

// Use the head chart to locate cheeks and chin. The bristles share the
// exact mandible weights, so the mouth can open without stretching a card.
function facialHair(c,{a,coords},atlas){
  const ids=new Map(),p=[],norm=[],skin=[],uv=[],ao=[],index=[],sizes=[]
  const mask=new Float32Array(a.n)
  const full=c.age>0||c.brute
  for(let i=0;i<a.n;i++){
    const u=.635+.365*a.uv[i*2]/65535,x=Math.abs(.145+.68*a.uv[i*2+1]/65535-.4832)
    const sideburn=clamp((u-.907+.61*x)*60)*clamp((.11-x)*72)
    const moustache=clamp((u-.876-.11*x)*197)*clamp((.904+.17*x-u)*204)*clamp((.044-x)*138)
    mask[i]=Math.max(sideburn,moustache*.52)
  }
  const push=i=>{
    if(ids.has(i))return ids.get(i)
    const id=ids.size
    ids.set(i,id)
    const m=mask[i],n=i*3
    const d=m*(full?.006:.0023)+.00026
    p.push(coords[n]+a.norm[n]*d/127,coords[n+1]+(a.norm[n+1]/127-.44*m)*d,coords[n+2]+a.norm[n+2]*d/127)
    ao.push(a.ao[i])
    norm.push(a.norm[n],a.norm[n+1],a.norm[n+2])
    skin.push(a.skin[n],a.skin[n+1],a.skin[n+2])
    const u=.635+.365*a.uv[i*2]/65535,v=.145+.68*a.uv[i*2+1]/65535
    uv.push(65535*clamp(.5+(v-.4832)/.228),65535*clamp((1-u)/.207))
    return id
  }
  let k=0
  for(let level=0;level<5;level++){
    const start=index.length
    for(const end=k+a.sizes[level];k<end;k+=3){
      if(level>=3)continue
      const i=a.index[k],j=a.index[k+1],l=a.index[k+2]
      if(mask[i]+mask[j]+mask[l]>.02)index.push(push(i),push(j),push(l))
    }
    sizes.push(index.length-start)
  }
  return {a:{n:ids.size,index,sizes,norm,skin,uv,ao},coords:p,kind:'beard',bounds:atlas.bristles,
    dye:colour(c.hairColor,full?2.39:1.83),rough:.096}
}

function joinSeams(stack){
  // A head, wrists and exposed arms are packed with independent quantization
  // steps. Share the final morphed positions down to the last bit.
  const joints=new Map()
  for(const {a,coords,kind} of stack){
    const body=kind==='skin'
    if(!body&&kind!=='head'&&kind!=='hands')continue
    for(let i=0;i<a.p.length;i+=3){
      const y=a.p[i+1]
      if(y>25760||y<13896||y>14140&&y<25020)continue
      const key=a.p[i]*4294967296+y*65536+a.p[i+2]
      if(!body)joints.set(key,{coords,i})
      else{
        const at=joints.get(key)
        if(at)for(let j=0;j<3;j++)coords[i+j]=at.coords[at.i+j]
      }
    }
  }
}

// Only the small area of the face touched by a morph is dynamic. Animate
// this layer at conversation distance. Crowds keep the baked expression,
// their jaw is part of the regular skinning palette at all distances.
function expressionLayer(a,start,p){
  const [lid,closure]=a.morphs.blink,[curl,snarl]=a.morphs.snarl
  let rest,first=lid.length,last=-1,previousLid=0,previousCurl=0
  for(let i=0;i<lid.length;i++){
    if(!lid[i]&&!curl[i])continue
    first=Math.min(first,i);last=i
  }
  return (attr,squint,tension)=>{
    if(squint===previousLid&&tension===previousCurl)return
    rest??=p.slice(start+first,start+last+1)
    previousLid=squint
    previousCurl=tension
    const a=squint*closure,b=tension*snarl
    for(let i=first;i<=last;i++)p[start+i]=rest[i-first]+a*lid[i]+b*curl[i]
    attr.clearUpdateRanges()
    attr.addUpdateRange(start+first,rest.length)
    attr.needsUpdate=true
  }
}

function assemble(c){
  const stack=layers(c)
  for(const layer of stack)layer.coords=shape(c,layer)
  joinSeams(stack)
  if(c.beard)stack.push(facialHair(c,stack[0],library().tex))
  const tex=library().tex
  const gear=outfitter(c,stack,tex),silhouette=distant(c,stack,tex)
  stack.push(gear,silhouette)
  const count=stack.reduce((n,l)=>n+l.a.n,0)
  const sizes=Array.from({length:5},(_,i)=>stack.reduce((n,l)=>n+l.a.sizes[i],0))
  const starts=sizes.map((_,i)=>sizes.slice(0,i).reduce((a,b)=>a+b,0))
  const positions=new Float32Array(count*3),normal=new Float32Array(count*3),color=new Float32Array(count*3)
  const joints=new Uint8Array(count*4),weights=new Uint8Array(count*4),uv=new Float32Array(count*2)
  const wear=new Float32Array(count*4),indices=new Uint16Array(starts[4]+sizes[4])
  const cursors=starts.slice()
  const neck=stack[0].dye.clone().multiply(new T.Color().fromArray(tex.neckTint[c.face]))
  const injured=colour(0x481b18)
  let offset=0,expression
  for(const layer of stack){
    const {a,bounds,dye,rough,kind,coords}=layer
    const [u0,v0,du,dv]=bounds||[]
    const head=kind==='head',body=kind==='cloth'||kind==='skin'||kind==='hands'||kind==='shoes'
    const cloth=kind==='cloth',eyes=kind==='eyes'
    const [wx,wy]=[(c.wounds%4)*512,Math.floor(c.wounds/4)*512]
    positions.set(coords,offset*3)
    if(kind==='trim'){
      color.set(layer.colors,offset*3)
      wear.set(layer.wear,offset*4)
      normal.set(a.norm,offset*3)
      uv.set(a.uv,offset*2)
    }
    for(let i=0;i<a.n;i++){
      const n=i+offset,j=3*n,k=4*n,src=3*i
      const w=a.skin[src+2]
      joints[k]=a.skin[src];joints[k+1]=a.skin[src+1]
      weights[k]=255-w;weights[k+1]=w
      if(kind==='trim')continue
      if(kind==='hands'&&positions[j+1]<.779){
        const side=positions[j]>0
        const bend=clamp((.779-positions[j+1])*29)*clamp((.061-positions[j+2])*42)
        joints[k]=side?14:11;joints[k+1]=side?17:16
        weights[k+1]=Math.round(255*bend);weights[k]=255-weights[k+1]
      }
      const x=positions[j],y=positions[j+1]
      const u=a.uv[i*2]/65535,v=a.uv[i*2+1]/65535
      normal[j]=a.norm[src]/127;normal[j+1]=a.norm[src+1]/127;normal[j+2]=a.norm[src+2]/127
      uv[n*2]=(u0+u*du)/4096;uv[n*2+1]=(v0+v*dv)/4096
      let rgb=dye
      if(!c.npc){
        if(head){
          const tx=clamp((v*.68+.145-.3432)/.28)
          const ty=clamp((u*.365+.635-.718)/.28)
          wear[k]=(wx+3+506*(c.mirror?1-tx:tx))/2048
          wear[k+1]=1-(wy+3+506*ty)/2048
          wear[k+2]=c.bruise*clamp((y-1.514)*40)
        }else if(body){
          const tx=clamp(.5+(c.mirror?-x:x)*1.23)
          wear[k]=(512*c.tear+4+504*tx)/2048
          wear[k+1]=.002+.496*clamp(y/1.60)
          wear[k+2]=c.soil*(cloth?.925:kind==='skin'?.82*clamp((1.55-y)*23):kind==='hands'?.99:.65)
        }else if(eyes){
          if(c.eyeInjury===Math.sign(x))rgb=injured
          else wear[k+2]=-(.109+.043*(c.eye==='ice_eye'))
        }
      }
      wear[k+3]=rough
      const ao=a.ao[i]/255
      // The two charts use different wound coordinates. Fade them at
      // their shared edge and carry each complexion through the collar.
      if(a.collar)wear[k+2]*=a.collar[i]/255
      const mix=kind==='skin'?clamp((a.p[src+1]/16384-1.466)*18):0
      color[j]=(rgb.r+mix*(neck.r-rgb.r))*ao
      color[j+1]=(rgb.g+mix*(neck.g-rgb.g))*ao
      color[j+2]=(rgb.b+mix*(neck.b-rgb.b))*ao
    }
    if(head)expression=expressionLayer(a,offset*3,positions)
    let p=0
    for(let lod=0;lod<5;lod++){
      for(const end=p+a.sizes[lod];p<end;p++)indices[cursors[lod]++]=offset+a.index[p]
    }
    offset+=a.n
  }
  const geom=new T.BufferGeometry()
  geom.setIndex(new T.BufferAttribute(indices,1))
  geom.setAttribute('position',new T.BufferAttribute(positions,3))
  geom.setAttribute('normal',new T.BufferAttribute(normal,3))
  geom.setAttribute('color',new T.BufferAttribute(color,3))
  geom.setAttribute('uv',new T.BufferAttribute(uv,2))
  geom.setAttribute('wear',new T.BufferAttribute(wear,4))
  geom.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
  geom.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true))
  geom.setDrawRange(0,sizes[0])
  geom.userData.crowdIndices=indices.subarray(starts[1])
  return {geom,sizes,starts,expression}
}

export function character(c){
  const rig=biped(c.build)
  const {geom,sizes,starts,expression}=assemble(c)
  const root=new T.SkinnedMesh(geom,actorMaterial())
  root.name=c.name
  root.bindMode=T.DetachedBindMode
  root.bind(new T.Skeleton(rig.bones),new T.Matrix4())
  root.scale.setScalar(c.height/1.737)
  root.receiveShadow=true
  root.boundingSphere=new T.Sphere(new T.Vector3(0,.84,0),1.48)
  root.userData.appearance=c
  let level=0,squint=0,tension=0
  const emote=(lid,curl=0)=>{squint=lid;tension=curl}
  root.onBeforeRender=(renderer,scene,camera)=>{
    const eye=camera.position,p=root.position
    const d=Math.sqrt((p.x-eye.x)**2+(p.y+.55*c.height-eye.y)**2+(p.z-eye.z)**2)
    const pixels=renderer.domElement.height*camera.projectionMatrix.elements[5]*c.height/(2*d)
    const fast=scene.userData.fast&&!root.userData.portrait
    const sz=fast?pixels*(scene.userData.software?.54:.83):pixels
    const lod=!fast&&sz>(level===0?292:331)?0:
      sz>(level<=1?146:166)?1:sz>(level<=2?72:82)?2:sz>(level<=3?35:40)?3:4
    const close=lod<=1&&(c.npc||!fast)
    expression(geom.attributes.position,close?squint:0,close?tension:0)
    level=lod
    geom.setDrawRange(starts[lod],sizes[lod])
  }
  root.onBeforeShadow=(_renderer,_object,_camera,light)=>{
    geom.setDrawRange(starts[2],light.isPerspectiveCamera?sizes[2]:0)
  }
  return {...rig,root,emote,resetLOD:()=>{level=0}}
}
