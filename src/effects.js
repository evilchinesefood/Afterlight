import * as T from 'three'
import {texture} from './world'
const V=T.Vector3,r=Math.random
const colors={
 metal:[0x49515b,0x929ba7,0xb8ae9d],stone:[0x9a938a,0x746b62,0xc3b8a9],
 dirt:[0x57422a,0x796549,0x4e3925],wood:[0x724627,0x96663d,0xcc9667],
 wall:[0x983f22,0x8a4f3d,0xc38560,0xab9984],blood:[0x810b03,0x9b0a04,0x400306]
}

// Four procedural masks shared by atmospheric particles and persistent marks.
// Bleed is kept away from the borders so the masks filter cleanly in motion.
function impactAtlas(){
 return texture(512,g=>{
  g.fillStyle='white'
  const image=g.createImageData(256,256)
  const noise=Array.from({length:5},(_,j)=>{
   const n=5<<j
   const data=Float32Array.from({length:(n+1)**2},r)
   return (x,y)=>{
    x*=n;y*=n
    const u=x|0,v=y|0,i=u+v*(n+1),a=x-u,b=y-v
    return (1-b)*(data[i]*(1-a)+data[i+1]*a)+b*(data[i+n+1]*(1-a)+data[i+n+2]*a)
   }
  })
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   let f=0
   for(let j=0;j<5;j++)f+=noise[j](x/256,y/256)*.45*.61**j
   const a=Math.max(0,1-Math.hypot(x-128,y-128)/121)
   const i=(x+y*256)*4
   image.data[i]=image.data[i+1]=image.data[i+2]=255
   image.data[i+3]=255*Math.min(1,a**1.52*(.32+f*f*6))
  }
  g.putImageData(image,0,0)
  function splatter(x,y,n){
   for(let i=0;i<n;i++){
    const angle=r()*6.283,d=r()**1.4*106,sz=.64+r()**3*(12-d*.088)
    g.globalAlpha=.5+.5*r()
    g.beginPath()
    g.ellipse(x+Math.cos(angle)*d,y+Math.sin(angle)*d,sz*1.4,sz,angle,0,6.29)
    g.fill()
   }
   g.globalAlpha=1
  }
  // Blood spatter
  splatter(384,128,295)
  // Point of impact
  const shine=g.createRadialGradient(128,384,0,128,384,121)
  for(const [s,a] of [[0,1],[.09,.97],[.24,.42],[.6,.087],[1,0]])shine.addColorStop(s,'rgba(255,255,255,'+a+')')
  g.fillStyle=shine;g.fillRect(0,256,256,256)
  // Chipped, scorched rim with a dark central divot
  g.fillStyle='#918578';splatter(384,384,180)
  for(const [size,col] of [[57,'#c1b49f'],[47,'#3c3530'],[38,'#110d09']]){
   g.fillStyle=col;g.beginPath()
   for(let i=0;i<44;i++){
    const a=i*.1428,s=size*(r()*.34+.8)
    g.lineTo(384+s*Math.cos(a),384+s*Math.sin(a))
   }
   g.fill()
  }
 })
}

// A bounded, packed live range. Reuse entries and GPU buffers on every burst.
function pool(max){
 const entries=Array.from({length:max},()=>({
  p:new V(),v:new V(),size:new V(),tint:new T.Color(),q:new T.Quaternion()
 }))
 let count=0,next=0
 return {
  spawn(origin,life){
   const d=entries[count<max?count++:next++%max]
   d.p.copy(origin);d.v.set(0,0,0);d.life=d.t=life
   return d
  },
  advance(dt,fn){
   let i=0
   while(i<count){
    const d=entries[i]
    d.t-=dt
    if(d.t<=0||fn(d,i,dt)===false){
     entries[i]=entries[--count];entries[count]=d
    }else i++
   }
   return count
  },
  clear(){count=next=0}
 }
}

// Streaks and puddle rings sample the same repeating rainfall field on
// the GPU. Wrap positions in world space so sprinting never drags the rain.
function makeSquall(ctx){
 const {scene}=ctx
 const roofs=texture(512,(g,s)=>{
   // Cover the full East district. Both outer columns stay dry in the
   // mask, so sampling its clamped edge never shelters open countryside.
   g.translate(-64,0)
   g.fillStyle='#fff'
   for(const {x,z} of ctx.sites)g.fillRect(s/2+Math.round(2*x)-19,s/2+Math.round(2*z)-20,38,40)
   for(const a of ctx.havens||[])g.fillRect(s/2+2*(a.cx-a.hw),s/2+2*(a.cz-a.hd),4*a.hw,4*a.hd)
 })
 roofs.flipY=false;roofs.minFilter=roofs.magFilter=T.NearestFilter;roofs.generateMipmaps=false
 const common={roof:{value:roofs},t:{value:0},wet:{value:0},glow:{value:1},
   gust:{value:new T.Vector2()},tint:{value:new T.Vector3()},detailed:{value:0}}
 const field=`
  uniform sampler2D roof;
  uniform float t,wet,glow,detailed;
  uniform vec2 gust;
  varying float alpha;
  vec3 drop(vec3 seed,float span,out float cycle){
    float progress=t*(.98+.54*seed.x)+seed.y;
    cycle=fract(progress);
    vec2 p=seed.xz*span+floor(progress)*vec2(3.165,7.841);
    vec2 at=cameraPosition.xz;
    vec2 hit=mod(p-at+span*.5,span)+at-span*.5;
    float h=max(0.,.73-cycle);
    vec2 xz=hit-h*gust;
    float inside=texture2D(roof,xz/256.+vec2(.375,.5)).r;
    alpha=wet*glow*(1.-inside)*(1.-smoothstep(span*.34,span*.50,distance(at,hit)));
    return vec3(xz.x,h*12.,xz.y);
  }`
 const n=1680
 const seeds=Float32Array.from({length:n*3},r)
 const lines=new T.BufferGeometry(),vertices=new Float32Array(n*6)
 for(let i=0;i<n;i++){
   const s=seeds.subarray(i*3,i*3+3)
   vertices.set(s,i*6);vertices.set(s,i*6+3)
 }
 lines.setAttribute('position',new T.BufferAttribute(vertices,3))
 const streaks=new T.LineSegments(lines,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:common,
   vertexShader:field+`
    void main(){
     float cycle;
     vec3 p=drop(position,24.,cycle);
     float tail=mod(float(gl_VertexID),2.);
     if(alpha<.002||(cycle>=.73&&detailed<.5)){
       gl_Position=vec4(3.,3.,3.,1.);
       return;
     }
     if(cycle<.73){
       // Suppress the huge streak a drop would leave across the near plane.
       alpha*=smoothstep(.22,.91,distance(cameraPosition,p));
       float dt=tail*.024*(.6+.82*position.z);
       p+=dt*vec3(-gust.x,12.,-gust.y);
       alpha*=(.14+.16*position.x)*(1.-.84*tail);
     }else{
       // Reuse the same line for a droplet kicked up from the ring.
       // Its two endpoints follow consecutive positions on the same arc.
       float age=clamp((cycle-.73)/.27-tail*.093,0.,1.);
       p.xz+=age*vec2(.04+.13*(position.z-.5),.19*(position.x-.5));
       p.y+=.016+age*(1.-age)*(.14+.26*position.y);
       alpha*=(1.-age)*(.52-.38*tail);
     }
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:'varying float alpha;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,alpha);}'
 }))
 // Tiny expanding rings and contact glints per impact.
 const quads=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
 quads.setAttribute('seed',new T.InstancedBufferAttribute(seeds,3))
 const splash=new T.Mesh(quads,new T.ShaderMaterial({
   uniforms:common,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:field+`
    attribute vec3 seed;
    varying vec2 offset;
    varying float age;
    void main(){
     float cycle;
     vec3 p=drop(seed,24.,cycle);
     if(cycle<.73||alpha<.002){
       gl_Position=vec4(3.,3.,3.,1.);
       return;
     }
     age=(cycle-.73)/.27;
     offset=position.xy*2.;
     float radius=(.041+.162*age)*(.79+.36*seed.z);
     p.xz+=offset*vec2(1.,-1.)*radius;
     p.y+=.018;
     alpha*=(1.-age)*.43;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    varying vec2 offset;
    varying float alpha,age;
    uniform float detailed;
    uniform vec3 tint;
    void main(){
      float d=length(offset);
      float ring=1.-smoothstep(.04,.21,abs(d-.77));
      if(detailed>.5){
        // The leading wave leaves a thinner rebound. A pixel footprint
        // avoids flicker on grazing rings near the far edge of the field.
        float width=clamp(fwidth(d)*.56,.075,.23);
        float lead=1.-smoothstep(.025,width+.042,abs(d-.78));
        float echo=1.-smoothstep(.015,width+.03,abs(d-.38-age*.11));
        ring=(lead+.43*echo)*(.86+.36*offset.y);
      }
      float crown=max(0.,1.-d*3.1)*max(0.,1.-age*2.9);
      gl_FragColor=vec4(tint,alpha*(ring+1.24*crown));
    }`
 }))
 for(const o of [streaks,splash]){
   o.visible=false;o.frustumCulled=false;scene.add(o)
 }
 let flash=false
 return (t,c)=>{
   const wet=c?.rain??0,f=c?.lightning??0
   if(f>.2&&!flash)ctx.audio?.play('thunder',1,r()*1.4-.7)
   flash=f>.05
   streaks.visible=splash.visible=wet>.015
   if(!streaks.visible)return
   const fast=scene.userData.fast,level=Math.sqrt(wet)
   const count=Math.round((fast?760:n)*(.42+.58*level))
   lines.setDrawRange(0,count*2)
   quads.instanceCount=count
   common.t.value=t;common.wet.value=level
   common.detailed.value=fast?0:1
   common.gust.value.set(2.32+.64*Math.sin(t*1.12),.34+.19*Math.sin(t*.84))
   const warm=(c?.dusk??0)*(1-(c?.night??0))
   common.tint.value.set(.69+.32*warm,.84-.06*warm,.99-.34*warm)
   common.glow.value=(1-.435*(c?.night??0)+1.36*f)*(fast?.8:1)
 }
}

// A short-lived stress pattern marks the advancing fracture front before
// the tumbling chips take over. All spokes end inside the original frame.
function makeFracture(scene){
 const geo=new T.BufferGeometry()
 const line=new T.LineSegments(geo,new T.LineBasicMaterial({
   color:0xcffaff,transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }))
 const buf=new T.BufferAttribute(new Float32Array(16*7*2*6),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',buf)
 scene.add(line);line.frustumCulled=false;line.visible=false
 let life=0
 function start(o,b){
   const axis=b.max.x-b.min.x>b.max.z-b.min.z?'x':'z'
   const p=o.clone(),q=o.clone(),start=o.clone()
   let i=0
   function point(v){buf.setXYZ(i++,v.x,v.y,v.z)}
   for(let j=0;j<16;j++){
     const angle=(j+r()*.46)*Math.PI/8,dx=Math.cos(angle),dy=Math.sin(angle)
     const width=Math.min(((dx>0?b.max:b.min)[axis]-o[axis])/dx,
       ((dy>0?b.max:b.min).y-o.y)/dy)
     p.copy(o)
     for(let k=0;k<7;k++){
       const u=(k+.5+.5*r())/7
       const w=width*u*u
       const jitter=(r()-.5)*w*.19
       q[axis]=T.MathUtils.clamp(o[axis]+dx*w+dy*jitter,b.min[axis],b.max[axis])
       q.y=T.MathUtils.clamp(o.y+dy*w-dx*jitter,b.min.y,b.max.y)
       point(p);point(q)
       if(k<5&&r()<.42){
         start.copy(q)
         start[axis]=T.MathUtils.clamp(q[axis]+dy*w*.3,b.min[axis],b.max[axis])
         start.y=T.MathUtils.clamp(q.y-dx*w*.3,b.min.y,b.max.y)
         point(q);point(start)
       }
       p.copy(q)
     }
   }
   geo.setDrawRange(0,i);buf.needsUpdate=true;life=.185;line.visible=true
 }
 return {start,advance(dt){life-=dt;line.visible=life>0;line.material.opacity=Math.max(0,life/.185)**2*.86}}
}

function impactEffects(scene){
 const fracture=makeFracture(scene)
 const atlas=impactAtlas()
 const helper=new T.Object3D(),axisZ=new V(0,0,1),axisY=new V(0,1,0)
 const normal=new V(),temp=new V(),vel=new V(),rot=new T.Quaternion(),hot=new T.Color(8,2.26,.17)
 const range=(a,b)=>a+r()*(b-a)
 const batches=[]
 function instanced(name,geo,mat,max,colored=true){
  const o=new T.InstancedMesh(geo,mat,max)
  o.name=name;o.frustumCulled=false;o.count=0;o.visible=false
  // These effects normally receive their first color on impact. Allocate
  // it up front so the program linked while loading matches the live draw.
  if(colored)o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
  o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(o);batches.push(o)
  return o
 }
 function submit(o,n){
  o.count=n;o.visible=n>0
  if(!n)return
  for(const attr of [o.instanceMatrix,o.instanceColor,o.geometry.attributes.info]){
   if(!attr)continue
   attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true
  }
 }
 const fragments=pool(440),streaks=pool(112),motes=pool(145),decals=pool(110)
 const geo=new T.BoxGeometry()
 // Fractured silhouettes. Keep each repeated corner aligned across faces.
 const pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  pos.setXYZ(i,x+.44*y*z,y+.29*x*z,z-.35*x*y)
 }
 geo.computeVertexNormals()
 const solid=instanced('Chips and splinters',geo,new T.MeshLambertMaterial({flatShading:true}),440)
 const glass=instanced('Window shards',new T.TetrahedronGeometry(1),
   new T.MeshPhongMaterial({color:0xc0dde6,emissive:0x325162,transparent:true,opacity:.63,
    depthWrite:false,specular:0xffffff,shininess:15,flatShading:true}),440,false)
 // Camera-facing, tapered streaks. The incandescent core contracts as it cools.
 const spark=instanced('Hot fragments',new T.PlaneGeometry(),new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   varying vec2 local;
   varying vec3 heat;
   void main(){
    vec4 p=modelViewMatrix*instanceMatrix[3];
    vec3 trail=mat3(modelViewMatrix)*instanceMatrix[2].xyz;
    vec2 sideways=normalize(vec2(-trail.y,trail.x)+.000001);
    float width=length(instanceMatrix[0].xyz);
    p.xyz+=trail*(position.y-.25);
    p.xy+=sideways*(position.x*width*7.);
    gl_Position=projectionMatrix*p;
    local=uv;
    heat=instanceColor;
   }`,
  fragmentShader:`
   varying vec2 local;
   varying vec3 heat;
   void main(){
    float line=abs(local.x*2.-1.);
    float head=smoothstep(0.,.84,local.y)*(1.-smoothstep(.81,1.,local.y));
    float streak=exp(-line*line*77.)*head;
    float aura=pow(1.-line,2.)*head*.21;
    vec3 tint=mix(heat*vec3(1.,.32,.05),heat,head);
    gl_FragColor=vec4(tint,streak+aura);
   }`
 }),112)
 spark.renderOrder=5
 function cards(billboard,max){
  const plane=new T.PlaneGeometry()
  plane.setAttribute('info',new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage))
  const mat=new T.ShaderMaterial({
    uniforms:{tex:{value:atlas}},transparent:true,depthWrite:false,
    polygonOffset:!billboard,polygonOffsetFactor:-2,polygonOffsetUnits:-1,
    vertexShader:`
     attribute vec4 info;
     varying vec2 tile;
     varying vec4 tint;
     void main(){
      vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      ${billboard?'c.xy+=mat2(instanceMatrix)*position.xy;':'c=modelViewMatrix*instanceMatrix*vec4(position,1.);'}
      gl_Position=projectionMatrix*c;
      tile=.5*(uv+info.xy);
      tint=vec4(instanceColor,info.z*(1.-smoothstep(32.,68.,-c.z)));
     }`,
    fragmentShader:`
     uniform sampler2D tex;
     varying vec2 tile;
     varying vec4 tint;
     void main(){gl_FragColor=texture2D(tex,tile)*tint;}`
  })
  const o=instanced(billboard?'Impact plumes':'Surface marks',plane,mat,max)
  o.renderOrder=billboard?4:1
  return o
 }
 const plume=cards(true,145),mark=cards(false,110)
 function sprite(o,i,d,alpha){
  helper.position.copy(d.p);helper.updateMatrix()
  o.setMatrixAt(i,helper.matrix);o.setColorAt(i,d.tint)
  o.geometry.attributes.info.setXYZW(i,d.tile&1,d.tile>>1,alpha,0)
 }
 function puff(p,tile,col,size,life,opacity){
  const d=motes.spawn(p,life)
  d.tile=tile;d.tint.set(col);d.diameter=size;d.angle=r()*6.28;d.opacity=opacity
  d.spin=range(-1,1);d.v.set(range(-.3,.3),range(.4,1),range(-.3,.3))
  return d
 }
 function stain(p,axis,diameter,isBlood,surface=null){
  const d=decals.spawn(p,range(15,24))
  d.tile=isBlood?3:1;d.surface=surface;d.tint.set(isBlood?0x590401:0xffffff)
  d.size.set(diameter,diameter*range(.73,1),1)
  d.q.setFromUnitVectors(axisZ,axis).multiply(rot.setFromAxisAngle(axisZ,r()*6.28))
  d.p.addScaledVector(axis,.009)
 }
 function face(o,dir,b){
  normal.copy(dir).negate()
  if(!b){
    if(o.y<.09&&dir.y<0)normal.copy(axisY)
    return
  }
  let shortest=Infinity
  for(const a of ['x','y','z'])for(const s of [-1,1]){
   const distance=Math.abs(o[a]-(s<0?b.min:b.max)[a])
   if(distance<shortest){
    shortest=distance;normal.set(0,0,0);normal[a]=s
   }
  }
 }
 function burst(origin,dir,kind,b=null,n=8,collider=b){
  if(kind==='door')kind='wood'
  if(kind==='prop')kind='metal'
  const blood=kind==='blood',pane=kind==='glass',metal=kind==='metal',wood=kind==='wood'
  const palette=colors[kind]||colors.stone
  face(origin,dir,collider)
  if(blood){
   for(let i=0;i<3;i++){
    const d=puff(origin,i===2?2:3,i?0x9f0702:0x4a0302,range(.51,.99),range(.18,.33),.94)
    d.v.addScaledVector(dir,i===0?-1.4:.8);d.v.x+=range(-.94,.94)
   }
  }else{
   if(!b&&!pane&&(collider||origin.y<.09))stain(origin,normal,wood?.15:.115,false,collider)
   temp.copy(origin).addScaledVector(normal,.05)
   const glow=puff(temp,0,metal?0xffc960:0xffc27b,metal?.94:.41,.107,.94)
   glow.tint.multiplyScalar(metal?6:2.7);glow.v.set(0,0,0)
   const tint=wood?0xab8d67:kind==='dirt'?0x927452:kind==='wall'?0xbe8a67:pane?0xbecdd3:0xbbb8af
   for(let i=0;i<(b?13:metal||pane?1:3);i++){
    if(b)temp.set(range(b.min.x,b.max.x),range(b.min.y,b.max.y),range(b.min.z,b.max.z))
    const d=puff(temp,2,tint,b?range(.85,1.9):range(.38,.84),b?range(.7,1.78):range(.28,.68),pane?.23:.52)
    d.v.addScaledVector(normal,b?range(-1.1,1.1):range(.19,1.14))
   }
   if(metal||pane||kind==='stone'||kind==='wall'){
    const k=metal?(b?42:19):pane?8:4
    for(let i=0;i<k;i++){
     const d=streaks.spawn(origin,range(.085,metal?.37:.21))
     d.v.set(range(-1,1),range(-.63,1),range(-1,1)).addScaledVector(normal,.54)
     d.v.normalize().multiplyScalar(range(3,metal?13:7))
     d.tint.copy(hot)
     if(pane)d.tint.setRGB(1.6,2.6,3.7)
     d.radius=range(.009,.026)
    }
   }
  }
  if(pane&&b)fracture.start(origin,b)
  const amount=b?Math.ceil(n*(pane?2.46:1.55)):blood?n*2:n
  for(let i=0;i<amount;i++){
   const d=fragments.spawn(origin,b?range(2.2,5.4):blood?range(.24,.81):range(.55,1.32))
   if(b)d.p.set(range(b.min.x,b.max.x),range(b.min.y,b.max.y),range(b.min.z,b.max.z))
   d.v.set(range(-1,1),range(-.54,1.48),range(-1,1))
   d.v.multiplyScalar(blood?2.38:pane?1.65:b?3.19:2.15)
   if(b&&pane){
     temp.copy(d.p).sub(origin)
     d.v.addScaledVector(temp,2.6/(1+temp.lengthSq()))
     d.v.y+=.62
   }
   d.v.addScaledVector(dir,blood?range(-2.1,3.6):b?range(.6,3.5):0)
   if(!b&&!blood)d.v.addScaledVector(normal,range(.85,3))
   if(d.p.y<.1)d.v.y=Math.abs(d.v.y)
   const s=(.28+.76*r()**2)*(b?pane?.21:.19:blood?.032:.043)
   if(wood)d.size.set(.52*s,.28*s,s*range(2.2,4.1))
   else if(pane)d.size.set(.56*s,.054*s,s*range(.7,1.45))
   else if(blood)d.size.set(.75*s,.69*s,s*range(1.1,2.8))
   else d.size.set(1.21*s,.64*s,s*range(.8,1.7))
   d.pane=pane;d.blood=blood;d.splat=blood&&i%4===0
   d.spin=range(-14,14);d.phase=r()*6.28
   d.tint.set(palette[(r()*palette.length)|0]);d.rest=false
  }
 }
 function chunk(d,i,dt){
  if(!d.rest){
   d.v.y-=12.3*dt
   d.p.addScaledVector(d.v,dt)
   const floor=.034+d.size.y*.49
   if(d.p.y<floor){
    d.p.y=floor
    if(d.blood){
     if(d.splat){
      d.p.y=.049
      stain(d.p,axisY,range(.2,.54),true)
     }
     return false
    }
    d.v.y*=-.28;d.v.x*=.65;d.v.z*=.65;d.spin*=.49
    if(d.pane&&d.v.y>1.15&&r()<.39){
      const flash=puff(d.p,0,0xcae9ff,.165,.115,.98)
      flash.tint.multiplyScalar(5)
    }
    d.rest=d.v.y<.69
   }
   if(d.blood)d.q.setFromUnitVectors(axisZ,vel.copy(d.v).normalize())
   else helper.rotation.set(d.rest?0:d.spin*d.t,d.phase+d.spin*d.t*.5,d.rest?0:d.spin*d.t*.86)
   if(!d.blood)d.q.copy(helper.quaternion)
  }
  helper.position.copy(d.p);helper.quaternion.copy(d.q)
  helper.scale.copy(d.size).multiplyScalar(Math.min(1,d.t*5))
  helper.updateMatrix()
  if(d.pane)glass.setMatrixAt(glass.count++,helper.matrix)
  else{solid.setMatrixAt(solid.count,helper.matrix);solid.setColorAt(solid.count++,d.tint)}
 }
 const sparkColor=new T.Color()
 function ember(d,i,dt){
  d.v.y-=12*dt;d.p.addScaledVector(d.v,dt)
  if(d.p.y<.042){d.p.y=.043;d.v.y*=-.39;d.v.multiplyScalar(.68)}
  const brightness=Math.min(1,1.6*d.t/d.life),w=d.radius*brightness
  helper.quaternion.setFromUnitVectors(axisZ,vel.copy(d.v).normalize())
  helper.position.copy(d.p);helper.scale.set(w,w,.021*d.v.length()*brightness+.024)
  helper.updateMatrix();spark.setMatrixAt(i,helper.matrix)
  spark.setColorAt(i,sparkColor.copy(d.tint).multiplyScalar(brightness))
 }
 function smoke(d,i,dt){
  const f=d.t/d.life
  d.p.addScaledVector(d.v,dt)
  d.v.multiplyScalar(1-.84*dt)
  if(d.tile===3)d.v.y-=6*dt
  helper.rotation.set(0,0,d.angle+d.t*d.spin)
  helper.scale.setScalar(d.diameter*(1.22-.92*f*f))
  sprite(plume,i,d,d.opacity*f)
 }
 function decal(d,i){
  if(d.surface?.gone)return false
  helper.quaternion.copy(d.q);helper.scale.copy(d.size)
  sprite(mark,i,d,Math.min(.96,d.t))
 }
 function tick(dt){
  fracture.advance(dt)
  solid.count=glass.count=0
  fragments.advance(dt,chunk)
  submit(solid,solid.count);submit(glass,glass.count)
  submit(spark,streaks.advance(dt,ember))
  submit(plume,motes.advance(dt,smoke))
  submit(mark,decals.advance(dt,decal))
 }
 function reset(){
  fracture.advance(1)
  for(let p of [fragments,streaks,motes,decals])p.clear()
  for(let b of batches)submit(b,0)
 }
 return {tick,burst,reset}
}

export function effects(ctx){
 const {scene}=ctx
 const impacts=impactEffects(scene)
 // Windborne ash and occasional leaves
 const dust=new T.BufferGeometry(),puffs=new Float32Array(3*640)
 for(let i=0;i<puffs.length;i++)puffs[i]=r()*30-15
 dust.setAttribute('position',new T.BufferAttribute(puffs,3))
 const dustMap=texture(64,(g,n)=>{
   const shade=g.createRadialGradient(32,32,0,32,32,31)
   shade.addColorStop(0,'white');shade.addColorStop(1,'#ffffff00')
   g.fillStyle=shade;g.fillRect(0,0,n,n)
 })
 const points=new T.Points(dust,new T.PointsMaterial({map:dustMap,size:.045,color:0xffd591,transparent:true,opacity:.68,depthWrite:false,blending:T.AdditiveBlending}))
 points.frustumCulled=false;scene.add(points)
 const squall=makeSquall(ctx)
 function tick(dt,p,time){
  squall(time,ctx.climate)
  points.material.opacity=.68*(1-.8*(ctx.climate?.rain??0))*(1-.84*(ctx.climate?.night??0))
  points.visible=points.material.opacity>.035
  impacts.tick(dt)
  for(let i=0;i<puffs.length;i+=3){
   puffs[i]+=dt*(i%5*.17+.37);puffs[i+1]-=dt*(.33+i%7*.12)
   if(puffs[i]<p.x-15)puffs[i]+=30;if(puffs[i]>p.x+15)puffs[i]-=30
   if(puffs[i+1]<0||puffs[i+1]>12)puffs[i+1]=r()*5+7
   if(puffs[i+2]<p.z-15)puffs[i+2]+=30;if(puffs[i+2]>p.z+15)puffs[i+2]-=30
  }
  dust.attributes.position.needsUpdate=true
 }
 return {tick,burst:impacts.burst,reset:impacts.reset}
}
export function caches(ctx){
 const {scene}=ctx
 const items=[]
 const options={1:['Rook 12','#ed9632'],2:['NYX 4','#ed9632'],fuse:['Radio fuse','#ffb315'],supply:['Supplies','#ebd2a5'],med:['Medkit','#dd4233'],relay:['Activate relay','#ffb315']}
 const mats={}
 function draw(type){
   const [title,color]=options[type]
   const tex=texture(256,(g,s)=>{
    g.fillStyle='#252721';g.fillRect(0,0,s,s);g.fillStyle='#494b39';g.fillRect(11,12,234,232)
    g.fillStyle='#171811'
    for(const x of [26,204])g.fillRect(x,0,25,256)
    g.fillStyle=color;g.fillRect(0,98,256,60)
    g.fillStyle='#090a07';g.textAlign='center';g.font='bold 34px sans-serif'
    g.fillText(title.toUpperCase(),128,140,220)
    for(let j=0;j<10000;j++){g.globalAlpha=Math.random()*.38;g.fillRect(Math.random()*s,Math.random()*s,2,2)}
   })
   return new T.MeshLambertMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.28})
 }
 function add({x,z,type}){
   const [title,color]=options[type]
   const o=new T.Group();o.position.set(x,.055,z);scene.add(o)
   if(type!=='relay'){
    mats[type]??=draw(type)
    const chest=new T.Mesh(new T.BoxGeometry(1.18,.65,.78),mats[type])
    chest.position.y=.33;chest.rotation.y=x>0?-1.57:1.57
    o.add(chest)
    const g=new T.Mesh(new T.PlaneGeometry(2,2),ctx.shade)
    g.position.y=.011;g.rotation.x=-Math.PI/2;o.add(g)
   }
   let mark=new T.Mesh(new T.OctahedronGeometry(.098),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(2.6)}));o.add(mark)
   items.push({x,z,o,mark,title,type,taken:false,d:0})
 }
 for(let site of ctx.sites)add(site)
 for(const [x,z,type] of [[-6.42,13,'supply'],[6.6,-25,'supply'],[-6.3,-43,'med'],[6.4,-57,'supply'],[-3,-82,'supply'],[11,-101,'med'],[17,-108,'supply'],[14,-105,'relay']])add({x,z,type})
 function update(t,p){
   for(let a of items){
     a.d=Math.hypot(a.x-p.x,a.z-p.z)
     a.o.visible=!a.taken&&a.d<29
     if(a.o.visible){
       a.mark.rotation.y=t*1.6
       a.mark.position.y=(a.type==='relay'?1.86:1.02)+Math.sin(t*3.5)*.067
     }
   }
 }
 return {items,update,reset(){for(const a of items)a.taken=false}}
}
