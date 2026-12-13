import * as T from 'three'
import {reclaim} from './reclaim'

// The atlas holds two hand-grown branch cutouts, two tufts and a distant fir.
// Each branch is a pair of crossed cards extending along its actual growth axis.
const tau = Math.PI * 2
const {cos, sin} = Math
const v = (x,y,z) => new T.Vector3(x,y,z)
const axis = (a,up=0) => v(cos(a),up,sin(a)).normalize()
const white = new T.Color(0xffffff)
// Atlas rectangle, then the occupied span at the root and tip, and height.
// Crop only transparent margins, including a gutter for mip filtering.
// A tapered quad skips up to a third of the alpha tests in dense crowns.
const sprites = {
  oak:  [.5,.5,1,1,     0,.77,.04,.64,.96],
  fir:  [0,.5,.5,1,     0,1,.26,.77,1],
  pine: [.5,0,1,.5,     .03,1,.34,.75,1],
  weed: [0,.25,.5,.5,   0,1,0,1,.92],
  seed: [0,0,.5,.25,    0,1,0,1,.95]
}

function builder() {
  const pos=[], normals=[], colors=[], uv=[], indices=[]
  function vert(p,n,u,t,shade,color=white) {
    pos.push(p.x,p.y,p.z)
    normals.push(n.x,n.y,n.z)
    colors.push(color.r*shade,color.g*shade,color.b*shade)
    uv.push(u,t)
  }
  function card(type,base,tip,side,shade,normal,rootTint=.4,tipColor=white) {
    const [x0,y0,x1,y1,left,right,topLeft,topRight,h] = sprites[type]
    const a=x0+.004,b=y0+.004,c=x1-.004,d=y1-.004
    const i = pos.length/3
    function corner(x,y){
      const p=base.clone().lerp(tip,y).addScaledVector(side,2*x-1)
      vert(p,normal,a+x*(c-a),b+y*(d-b),shade*(rootTint+y*(1-rootTint)),y?tipColor:white)
    }
    corner(left,0);corner(right,0)
    corner(topRight,h);corner(topLeft,h)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  // Rings of tapered bark wrap over each bend. Darken around roots.
  // Damp moss around the root flare and a sun-bleached trunk higher up.
  const moss=new T.Color(.42,.58,.27),larch=new T.Color(1.09,.95,.84)
  function limb(path,radii,sides) {
    let t=0
    for(let j=0;j<path.length;j++){
      const p=path[j],i=pos.length/3
      if(j) t+=p.distanceTo(path[j-1])*.61
      const up=path[Math.min(j+1,path.length-1)].clone().sub(path[Math.max(0,j-1)]).normalize()
      const tang=v(1,0,0).cross(up).normalize(), bit=up.clone().cross(tang)
      for(let k=0;k<=sides;k++){
        const a=tau*k/sides,normal=tang.clone().multiplyScalar(cos(a)).addScaledVector(bit,sin(a))
        vert(p.clone().addScaledVector(normal,radii[j]),normal,k/sides,t,p.y<.2?.38:p.y<.7?.64:1,p.y<.56?moss:larch)
        if(j && k<sides) {
          const h=i+k,g=h-sides-1
          indices.push(g,g+1,h+1,g,h+1,h)
        }
      }
    }
  }
  function finish(){
    const geo=new T.BufferGeometry()
    for(const [name,data,size] of [['position',pos,3],['normal',normals,3],['color',colors,3],['uv',uv,2]])
      geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
    geo.setIndex(indices)
    return geo
  }
  return {card,limb,finish}
}

function treeMesh(r,fir) {
  const wood=builder(),crown=builder()
  const h=fir?14:8, drift=axis(r(0,tau)).multiplyScalar(fir?.26:.73)
  const center=q=>v(0,q*h,0).addScaledVector(drift,q*q)
  const path=[-.02,.023,.16,.31,.47,.71,1].map(center)
  wood.limb(path,[.44,.238,.199,.164,.124,.083,.017],8)
  for(let i=0;i<4;i++){
    const p=axis(i*tau/4)
    wood.limb([p.clone().multiplyScalar(.13).setY(.31),p.multiplyScalar(r(.43,.76)).setY(-.1)],[.12,.062],3)
  }
  if(fir) {
    // The tight vertical shoots around the trunk are a darker mass.
    // Keep this core aligned across every LOD, including its shadows.
    for(const a of [0,tau/4]){
      crown.card('pine',center(-.01),center(.99),axis(a).multiplyScalar(1.86),
                 .82,v(0,1,0),.26)
    }
    const frost=new T.Color(1.45,1.32,.83),rust=new T.Color(2.64,1.12,.38)
    for(let i=0;i<56;i++){
      // Whorls droop below the crown, then curl upward toward the leader.
      const a=i*2.4, f=i/56, q=.225+.72*f+r(-.023,.023)+.014*cos(i*1.28)
      const base=center(q),dir=axis(a,r(-.56,-.05)+Math.pow(f,2)*1.21)
      const length=r(2.5,4.29)*(1-f*.76)
      const tip=base.clone().addScaledVector(dir,length)
      const normal=axis(a,1.18)
      const side=axis(a+tau/4,.42*sin(i*5.3)).multiplyScalar(.41*length)
      const shade=r(.76,1.42)*(.91+.91*f)
      const needles=i<12 && i%3===0?rust:frost
      crown.card('fir',base,tip,side,shade,normal,.3,needles)
      crown.card('fir',base,tip,dir.clone().cross(side).multiplyScalar(.6),shade,normal,.27,needles)
    }
    for(let i=0;i<7;i++){
      const a=i*2.4, p=center(.080+i*.018)
      wood.limb([p,p.clone().addScaledVector(axis(a,r(-.49,.25)),r(.18,.53))],[.036,.007],3)
    }
  }else{
    for(let i=0;i<12;i++){
      const a=i*2.4,q=.235+i*.051
      const base=center(q), length=r(2.3,3.4)*(1-.46*q)
      const mid=base.clone().addScaledVector(axis(a,r(.77,1.8)),length*.53)
      const end=mid.clone().addScaledVector(axis(a+r(-.28,.28),r(.19,.76)),length*.47)
      wood.limb([base,mid,end],[.103-q*.07,.062-q*.03,.018],3)
      for(let j=-1;j<=1;j++){
        const b=a+j*.9+r(-.16,.16)
        const p=j?mid:end
        const dir=axis(b,r(.05,1.41)+q*.43)
        const size=r(2,3.59)*(1-.26*q)
        const tip=p.clone().addScaledVector(dir,size)
        const side=axis(b+tau/4).multiplyScalar(size*.51)
        const normal=axis(b,r(.71,1.54))
        const shade=r(.72,1.31)*(.64+q*.68)
        crown.card('oak',p,tip,side,shade,normal,.36)
        crown.card('oak',p,tip,dir.clone().cross(side),shade,normal,.31)
      }
    }
  }
  return [wood.finish(),crown.finish()]
}

function plantMesh(r,bush) {
  const grass=builder()
  // Fern fronds grow out of the same crown as the broad leaves. Blonde
  // seed heads catch the light over the darker base of each grass clump.
  const straw=new T.Color(1.94,1.41,.65),fern=new T.Color(1.74,1.6,1.28)
  for(let i=0;i<(bush?8:3);i++){
    const a=i*2.4
    const dir=axis(a,bush?r(.53,2.61):r(2.5,7.1)).multiplyScalar(r(.62,1.27))
    const base=axis(a).multiplyScalar(bush?.06:.18).setY(-.05)
    const frond=bush && i%3===1,ear=!bush && i===0
    if(frond)dir.y*=.58
    if(ear)dir.y*=1.46
    grass.card(bush?(frond?'fir':'oak'):ear?'seed':'weed',base,base.clone().add(dir),
      axis(a+tau/4).multiplyScalar(bush?.51:.97),r(1,1.83),axis(a,2.2),.21,ear?straw:frond?fern:white)
  }
  return grass.finish()
}
function distantMesh(){
  const tree=builder()
  for(const a of [0,tau/4])
    tree.card('pine',v(0,-.15,0),v(0,14.5,0),axis(a).multiplyScalar(3.28),1,v(0,1,0),.38)
  return tree.finish()
}

// Keep a local list for each stand. When the view changes, narrow only this
// small list to the view frustum. Keep offscreen casters for shadow updates.
function batch(scene,geometry,material,entries,radius,shadow,
    {minRadius=0,fastRadius=radius*.64,fastMin=0,minSize=0}={}) {
  geometry.computeBoundingSphere()
  // The city and forest share thousands of tufts. Query only occupied
  // local cells for dense layers and store the culling spheres once.
  const nearby=[],sphere=new T.Sphere(),cells=entries.length>400?new Map():null
  // Spheres around tall, thin trees extend well beyond the trunk. Test
  // their transformed boxes as well, keeping a shared bound across LODs.
  const tall=geometry.boundingSphere.radius>3.5,box=new T.Box3()
  if(tall)geometry.computeBoundingBox()
  // Keep compact placement parameters until an instance enters the draw
  // list. A matrix and a Sphere per tuft otherwise stay live for the
  // entire map, including all the plants outside the loaded cells.
  const matrix=new T.Matrix4()
  function placement(e){
    const {x,y,z,w,h,d,c,s}=e
    return matrix.set(c*w,0,s*d,x, 0,h,0,y, -s*w,0,c*d,z, 0,0,0,1)
  }
  const cellKey=(x,z)=>x+z*2048
  for(const entry of entries){
    if(!entry.radius||tall){
      sphere.copy(geometry.boundingSphere).applyMatrix4(placement(entry))
      if(entry.radius){
        // Different LODs share the same culling data.
        const dx=sphere.center.x-entry.bx,dy=sphere.center.y-entry.by,dz=sphere.center.z-entry.bz
        entry.radius=Math.max(entry.radius,sphere.radius+Math.hypot(dx,dy,dz))
      }else{
        entry.bx=sphere.center.x;entry.by=sphere.center.y;entry.bz=sphere.center.z
        entry.radius=sphere.radius
      }
    }
    if(tall){
      box.copy(geometry.boundingBox).applyMatrix4(placement(entry))
      if(entry.box)entry.box.union(box)
      else entry.box=box.clone()
    }
    if(!cells)continue
    const key=cellKey(Math.floor(entry.x/16),Math.floor(entry.z/16))
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push(entry)
  }
  // Allocate only enough instance slots for a local neighborhood. Even at
  // cell boundaries the interval spans at most ceil(diameter / 16) + 1 cells.
  let capacity=entries.length
  if(cells){
    const n=Math.ceil(radius*2/16)+1
    const counts=Array.from(cells.values(),list=>list.length).sort((a,b)=>b-a)
    capacity=counts.slice(0,n*n).reduce((sum,next)=>sum+next,0)
  }
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.layers.set(1)
  mesh.castShadow=shadow
  mesh.receiveShadow=shadow
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  function gather(x,z) {
    nearby.length=0
    const fast=scene.userData.fast,reach=fast?fastRadius:radius
    const r2=reach*reach,min2=(fast?fastMin:minRadius)**2
    const downtown=Math.abs(x)<48 && Math.abs(z)<48 && radius>60
    function pick(list){
      for(const entry of list){
        const dx=entry.x-x,dz=entry.z-z,dd=dx*dx+dz*dz
        if(dd>r2||min2>0&&dd<=min2)continue
        if(fast&&minSize&&dd>100&&entry.radius**2<dd*minSize**2)continue
        if(downtown){
          if(Math.abs(entry.x)>72 && Math.abs(dz)>17)continue
          if(Math.abs(entry.z)>72 && Math.abs(dx)>17)continue
        }
        entry.distance=dd
        nearby.push(entry)
      }
    }
    if(!cells)pick(entries)
    else for(let i=Math.floor((x-reach)/16);i<=Math.floor((x+reach)/16);i++)
      for(let j=Math.floor((z-reach)/16);j<=Math.floor((z+reach)/16);j++){
        const list=cells.get(cellKey(i,j))
        if(list)pick(list)
      }
    // Let opaque leaves and bark reject the fragments behind them.
    if(!material.transparent)nearby.sort((a,b)=>a.distance-b.distance)
  }
  const uploaded=[],offscreen=[]
  let inView=0
  // On a shadow refresh, upload one list. Camera-visible instances form
  // its prefix. Keep offscreen casters for the light only, so a refresh
  // does not submit the rest of the forest to the camera as well.
  if(shadow)mesh.onAfterShadow=()=>{mesh.count=inView}
  function show(frustum,eye,light,hidden) {
    let count=0,first=capacity,last=-1
    function write(entry){
      if(uploaded[count]!==entry){
        first=Math.min(first,count);last=count
        uploaded[count]=entry
        mesh.setMatrixAt(count,placement(entry))
        mesh.setColorAt(count,entry.color)
      }
      count++
    }
    offscreen.length=0
    for(const entry of nearby){
      sphere.center.set(entry.bx,entry.by,entry.bz)
      // Include camera translation, rotation and the wind displacement.
      const pad=.7+.05*eye.distanceTo(sphere.center)
      sphere.radius=entry.radius+pad
      if(frustum.intersectsSphere(sphere)&&
          (!hidden||!hidden(entry.bx-eye.x,entry.by-eye.y,entry.bz-eye.z,entry.radius+.18))&&
          (!tall||frustum.intersectsBox(box.copy(entry.box).expandByScalar(pad+.05*entry.radius)))){
        write(entry)
      }else if(light&&shadow&&light.intersectsSphere(sphere))offscreen.push(entry)
    }
    inView=count
    for(const entry of offscreen)write(entry)
    mesh.count=count
    mesh.visible=count!==0
    if(last<first)return
    for(const a of [mesh.instanceMatrix,mesh.instanceColor]) {
      a.clearUpdateRanges()
      a.addUpdateRange(first*a.itemSize,(last-first+1)*a.itemSize)
      a.needsUpdate=true
    }
  }
  return {gather,show}
}

export function forest(ctx) {
  let seed=5475
  const r=(a=0,b=1)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
  const choice=list=>list[Math.floor(r(0,list.length))]
  const loader=new T.TextureLoader()
  function map(file){
    const tex=loader.load('forest/'+file)
    tex.colorSpace=T.SRGBColorSpace
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=2
    return tex
  }
  const leafMat=new T.MeshLambertMaterial({map:map('litter.webp'),alphaTest:.06,transparent:true,depthWrite:false,opacity:.58})
  const bark=new T.MeshLambertMaterial({map:map('pine_bark.jpg'), vertexColors:true})
  const stone=new T.MeshLambertMaterial({map:map('mossy_rock.jpg')})
  const foliage=new T.MeshLambertMaterial({map:map('foliage.webp'),side:T.DoubleSide,alphaTest:.32,vertexColors:true})
  // Foliage uses an outward canopy normal, shared by both sides of each twig.
  const wind={value:0}
  foliage.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec4 placed=instanceMatrix*vec4(position,1.);
      float wave=sin(dot(placed.xz,vec2(.64,.53))+wind*2.);
      float strength=uv.y>.5 ? (uv.y-.5)*.108 : (uv.x>.5 ? 0. : mod(uv.y,.25)*.47);
      placed.xz+=(instanceMatrix[0].xz*.96+instanceMatrix[2].xz*.35)*wave*strength;
    `).replace('#include <project_vertex>', `
      vec4 mvPosition=viewMatrix*placed;
      gl_Position=projectionMatrix*mvPosition;
    `).replace('#include <worldpos_vertex>', 'vec4 worldPosition=placed;')
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
  }
  const sets=[], litter=[], oak=[],fir=[], oakWood=[],firWood=[],tufts=[],shrubs=[],boulders=[],distant=[]
  function put(list,x,z,size,height,color,angle=r(0,tau),depth=size,y=0) {
    list.push({x,y,z,w:size,h:height,d:depth,s:sin(angle),c:cos(angle),color,
      bx:x,by:y,bz:z,radius:0,distance:0})
  }
  // Reserve the eastern district, both road corridors and the Pine Watch
  // clearing. Keep the original random stream so old routes stay familiar.
  const edge=174
  function available(x,z,pad=0){
    return Math.abs(z-88)>11+pad &&
      (x<72-pad || x>147+pad || Math.abs(z)>39+pad) &&
      (Math.abs(x+16)>7+pad || Math.abs(z+90)>6+pad) &&
      (Math.abs(z)<72 || Math.abs(x)>5.6+pad)
  }
  const gold=[0xffb23d,0xb56728,0xff7d2d,0xebce58,0xb75123,0xc9c044,0xe5a42d]
  const green=[0x9baf63,0x78955f,0x92a54a,0x7c7b39,0xaca349]
  function tree(x,z,conifer,city=false) {
    const angle=r(0,tau)
    const s=city?r(.62,.87):conifer?r(.65,1.38):r(.67,1.13)
    const height=s*r(.87,1.24)
    const tint=conifer?new T.Color(choice([0xaecfbb,0xb4c9bf,0xccd99b,0x9eb489])).multiplyScalar(r(.84,1.38)):
      new T.Color(choice(gold)).multiplyScalar(r(1.1,1.86))
    // Sunlit verge trees open wider and show more of the irregular skirt.
    const spread=conifer?s*(1.07+.18*sin(x*.81+z*.18)):s
    put(conifer?fir:oak,x,z,spread,height,tint,angle,s)
    put(conifer?firWood:oakWood,x,z,s,height,new T.Color(0xcecbc7).multiplyScalar(r(.73,1.39)),angle)
    if(available(x,z,.55)){
      ctx.shadow(x,z,3.86*s,3.86*s,.81)
      ctx.solid(x,z,.48*s,.48*s,5*height,'prop').surface='wood'
    }
    for(let i=0;i<6;i++){
      const a=i*2.4, d=r(.27,city?.83:1.3)
      grass(x+cos(a)*d,z+sin(a)*d,r(.22,.58))
    }
    if(!city && r()<.47) bush(x+r(-.9,.9),z+r(-.9,.9))
  }
  function grass(x,z,s){
    const c=new T.Color(choice([0x93a250,0xb9b475,0xc5a362,0x84945b,0xe7ce86])).multiplyScalar(r(.83,1.36))
    const verge=Math.abs(x)<10&&Math.abs(z)>72
    put(tufts,x,z,s*r(.91,1.6),verge?s*1.38:s,c)
  }
  function bush(x,z){
    const s=r(.52,1.64)
    const verge=Math.abs(x)<22&&Math.abs(z)>72
    put(shrubs,x,z,s*r(.87,1.54),verge?s*1.58:s,new T.Color(choice(r()<.23?gold:green)).multiplyScalar(r(.68,1.16)))
  }
  function rocks(x,z) {
    const s=r(.38,1.11)
    for(let i=0;i<6;i++) {
      const a=r(0,tau),d=i?r(.52,1.44)*s:0,size=i?r(.09,.4)*s:s
      put(boulders,x+cos(a)*d,z+sin(a)*d,size,size*r(.51,.98),new T.Color(0xbebcb8).multiplyScalar(r(.4,1.16)),a,size*r(.6,1.4),-size*.22)
    }
    if(!available(x,z,1.2))return
    if(s>.76) ctx.solid(x,z,s*1.18,s*1.23,s*.62,'prop').surface='stone'
    ctx.shadow(x,z,3.3*s,3.1*s,.71)
  }

  // Trees along street verges, with smaller clumps pushing through the curb.
  for(const road of [-36,0,36]) for(const side of [-1,1]) for(const block of [-54,-18,18,54]) {
    for(const axisX of [true,false]) {
      const n=road+6.12*side, m=block+choice([-1,1])*r(3.57,4.86)
      if(r()<.72)tree(axisX?n:m,axisX?m:n,false,true)
      for(let i=0;i<13;i++) {
        const a=road+side*r(5.27,5.64), b=block+r(-9.4,9.4)
        grass(axisX?a:b,axisX?b:a,r(.19,.48))
      }
    }
  }
  const wild=(x,z)=>(Math.abs(x+16)>7||Math.abs(z+90)>6)&&Math.max(Math.abs(x),Math.abs(z))>72 && Math.abs(x)>5.6 && (x-14)**2+(z+105)**2>90
  for(let x=-153;x<=153;x+=9) for(let z=-153;z<=153;z+=9){
    const a=x+r(-3.57,3.57),b=z+r(-3.57,3.57)
    if(!wild(a,b)) continue
    const extent=Math.max(Math.abs(a),Math.abs(b))
    if(extent<131) {
      if(r()<.88) tree(a,b,r()<.74)
      else rocks(a,b)
    }else{
      for(let i=0;i<4;i++) {
        const s=r(.57,1.5)
        const px=(a+r(-4,4))*1.42,pz=(b+r(-4,4))*1.42
        put(distant,px,pz,s*r(1,1.54),s*r(.81,1.15),new T.Color(0x9bbda8).multiplyScalar(r(.55,.93)),r(0,tau),s*r(1,1.44),hill(px,pz)-.42)
      }
    }
  }
  // Rolling treeline beyond the playable forest. Use the same heights for
  // roots and the terrain ring, with a shallow cut through it along the road.
  function hill(x,z){
    const distance=Math.max(Math.abs(x),Math.abs(z))-edge
    const density=.31+.09*sin(x*.19+z*.11)+.09*cos(x*.13-z*.15)+.06*sin(x*.39-z*.34)
    const main=T.MathUtils.smoothstep(Math.abs(x),10,25)
    const highway=T.MathUtils.smoothstep(Math.abs(z-88),16,32)
    return Math.max(0,distance)*density*main*highway
  }
  const ground=new T.BufferGeometry()
  const positions=[],uv=[],faces=[],patches=[]
  const point=v(0,0,0)
  for(let edge=0;edge<4;edge++){
    for(let i=0;i<=88;i++){
      const span=(i/88-.5)*2
      if(i%11===0&&i<88)patches.push(new T.Box3())
      for(let j=0;j<=9;j++){
        const radius=174+j*6
        const x=radius*(edge<2?span:edge===2?1:-1),z=radius*(edge>1?span:edge===0?1:-1)
        const k=positions.length/3
        point.set(x,hill(x,z)-.09,z)
        positions.push(point.x,point.y,point.z)
        patches[patches.length-1].expandByPoint(point)
        if(i>0&&i<88&&i%11===0)patches[patches.length-2].expandByPoint(point)
        uv.push(x*.13,z*.13)
        if(i && j)faces.push(k-11,k-10,k,k-11,k,k-1)
      }
    }
  }
  ground.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  ground.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  ground.setIndex(faces)
  ground.computeVertexNormals()
  // Keep the terrain ring in one draw, packing only visible arcs into it.
  // Each of the four edges has eight patches of 11 × 9 quads.
  const original=ground.index.array.slice(),stride=11*9*6
  ground.index.setUsage(T.DynamicDrawUsage)
  const hills=new T.Mesh(ground,new T.MeshLambertMaterial({map:stone.map,color:0x72735e,side:T.DoubleSide}))
  hills.layers.set(1)
  hills.receiveShadow=true
  ctx.scene.add(hills)
  let previousMask
  function terrain(frustum){
    let mask=0
    for(let i=0;i<patches.length;i++)if(frustum.intersectsBox(patches[i]))mask|=1<<i
    if(mask===previousMask)return
    previousMask=mask
    hills.visible=!!mask
    if(!mask)return
    let length=0
    for(let i=0;i<patches.length;i++)if(mask&(1<<i)){
      ground.index.array.set(original.subarray(i*stride,(i+1)*stride),length)
      length+=stride
    }
    ground.setDrawRange(0,length)
    ground.index.clearUpdateRanges()
    ground.index.addUpdateRange(0,length)
    ground.index.needsUpdate=true
  }
  // Seed vegetation in patches, leaving open lanes through the undergrowth.
  for(let i=0;i<3530;i++) {
    const x=r(-132,132),z=r(-132,132)
    if(!wild(x,z))continue
    if(r()<.44)bush(x,z)
    const size=r(.22,.85)
    for(let j=0;j<9;j++) {
      const a=x+r(-2.12,2.12),b=z+r(-2.12,2.12)
      if(wild(a,b))grass(a,b,size*r(.54,1.26))
    }
  }
  for(let i=0;i<840;i++){
    const x=choice([-1,1])*r(5.24,7.85), z=choice([-1,1])*r(70,135)
    grass(x,z,r(.14,.61))
  }
  for(let i=0;i<230;i++) {
    const x=choice([-1,1])*r(6.8,18.9), z=choice([-1,1])*r(73,132)
    if(wild(x,z)){
      if(r()<.49) bush(x,z)
      for(let j=0;j<8;j++)grass(x+r(-.95,.95),z+r(-1.75,1.75),r(.23,.74))
    }
  }
  for(const entry of [...oak,...fir]){
    const {x,z}=entry
    const urban=Math.max(Math.abs(x),Math.abs(z))<72
    for(let j=0;j<(urban?6:2);j++){
      const s=r(2.14,3.96)
      put(litter,x+r(-1.84,1.84),z+r(-1.84,1.84),s,1,new T.Color(0xffecd2).multiplyScalar(r(.66,1.34)),r(0,tau),s*r(.45,1.1),urban?.004:-.031)
    }
  }
  for(let i=0;i<84;i++){
    const s=r(1.82,3.19),z=choice([-1,1])*r(68,127)
    put(litter,choice([-1,1])*r(2.14,5.65),z,s,1,new T.Color(0xc7bdb5),r(0,tau),s*r(.63,1.23),.003)
  }
  // A second seeded belt fills the expanded map. The sparse skyline trees
  // stay beyond the playable boundary, rising with the new terrain ring.
  const saved=seed
  seed=543121
  for(let x=-180;x<=180;x+=9)for(let z=-180;z<=180;z+=9){
    const a=x+r(-3.57,3.57),b=z+r(-3.57,3.57)
    const size=Math.max(Math.abs(a),Math.abs(b))
    if(size<131 || size>edge+4 || !available(a,b,1.2))continue
    if(r()<.86)tree(a,b,r()<.78)
    else rocks(a,b)
    for(let i=0;i<2;i++){
      const s=r(1.98,3.42)
      put(litter,a+r(-1.5,1.5),b+r(-1.5,1.5),s,1,new T.Color(0xefd4ab),r(0,tau),s*r(.42,1.1),-.031)
    }
  }
  // Clusters alternate with gaps, so the player can still read distant
  // silhouettes. Seed extra grasses at the boundary of the highway shoulder.
  for(let i=0;i<5480;i++){
    const x=r(-178,178),z=r(-178,178)
    if(Math.max(Math.abs(x),Math.abs(z))<=131 || !available(x,z,1))continue
    if(r()<.42)bush(x,z)
    const size=r(.2,.83)
    for(let j=0;j<7;j++)grass(x+r(-2,2),z+r(-2,2),size*r(.61,1.18))
  }
  for(let sign of [-1,1])for(let i=0;i<138;i++){
    const x=r(-177,177),z=88+sign*r(11.8,14.82)
    if(!available(x,z,.5))continue
    if(r()<.28)bush(x,z)
    for(let j=0;j<7;j++)grass(x+r(-1.64,1.64),z+r(-.92,.92),r(.25,.77))
  }
  seed=saved
  // Filter after placement, before spatial partitioning. The same pad on
  // trunks and crowns prevents orphan canopies on the new highway.
  for(const [list,pad] of [[oak,.55],[fir,.55],[oakWood,.55],[firWood,.55],[boulders,1.2],[tufts,.12],[shrubs,.68],[distant,1.4],[litter,0]]){
    let n=0
    for(const entry of list)if(available(entry.x,entry.z,pad))list[n++]=entry
    list.length=n
  }
  sets.push(...reclaim(ctx,batch,put,tufts,shrubs))
  sets.push(batch(ctx.scene,new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),leafMat,litter,23,false))
  for(const [needles,trunks,crowns] of [[false,oakWood,oak],[true,firWood,fir]]) {
    const [trunk,leaves]=treeMesh(r,needles)
    // The second tier retains the canopy silhouette and original UVs but
    // drops the roots, small branches and one of each pair of crossed cards.
    const stem=builder()
    const points=[],trunkPos=trunk.attributes.position
    for(const i of [0,2,6]){
      points.push(v(0,0,0).fromBufferAttribute(trunkPos,i*9).lerp(v(0,0,0).fromBufferAttribute(trunkPos,i*9+4),.5))
    }
    stem.limb(points,[.32,.205,.024],4)
    const canopy=new T.BufferGeometry(),tri=[]
    canopy.attributes={...leaves.attributes}
    if(needles)tri.push(...leaves.index.array.subarray(0,12))
    for(let i=needles?12:0;i<leaves.index.count;i+=12){
      // The fir core stays intact while the inner sprays thin out.
      if(needles&&i%24===0)continue
      const upright=needles?i%48===12:i%36===0
      const start=i+(upright?6:0)
      for(let j=start;j<start+6;j++)tri.push(leaves.index.getX(j))
    }
    canopy.setIndex(tri)
    // Beyond 36 m (62 m on High), switch to a sparse
    // outline. Cast shadows using the same silhouette as the color pass.
    const near={fastRadius:18},middle=needles?62:90
    const far={minRadius:46,fastMin:near.fastRadius,fastRadius:needles?36:57.6}
    sets.push(batch(ctx.scene,trunk,bark,trunks,46,true,near),batch(ctx.scene,leaves,foliage,crowns,46,true,near))
    sets.push(batch(ctx.scene,stem.finish(),bark,trunks,middle,true,far),batch(ctx.scene,canopy,foliage,crowns,middle,true,far))
    if(needles){
      // The outer ring shares the middle tier's vertex data and keeps
      // both crossed core cards plus a bough from each quarter of the tree.
      const card=6,core=2*card,outline=new T.BufferGeometry(),tips=tri.slice(0,core)
      outline.attributes={...canopy.attributes}
      for(let j=core;j<tri.length;j+=7*card)tips.push(...tri.slice(j,j+card))
      outline.setIndex(tips)
      sets.push(batch(ctx.scene,outline,foliage,crowns,90,true,{minRadius:middle,fastMin:far.fastRadius}))
    }
  }
  sets.push(batch(ctx.scene,distantMesh(),foliage,distant,100,false))
  sets.push(batch(ctx.scene,plantMesh(r,false),foliage,tufts,30,true,{minSize:.024}))
  sets.push(batch(ctx.scene,plantMesh(r,true),foliage,shrubs,54,true))
  const rock=new T.IcosahedronGeometry(1,1)
  sets.push(batch(ctx.scene,rock,stone,boulders,54,true,{minSize:.012}))
  const sun=ctx.scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
  let px=1e4,pz=1e4,fast,wide=0,tall=0,occlusion,revision
  const eye=v(0,0,0),facing=new T.Quaternion()
  return function refresh(camera,frustum,shadow) {
    const {x,z}=camera.position,proj=camera.projectionMatrix.elements
    wind.value=performance.now()*.001
    terrain(frustum)
    if((px-x)**2+(pz-z)**2>=8||fast!==ctx.scene.userData.fast){
      fast=ctx.scene.userData.fast
      px=x;pz=z
      for(const set of sets)set.gather(x,z)
    }else if(!shadow&&occlusion===ctx.scene.userData.occlusion&&revision===occlusion?.revision&&eye.distanceToSquared(camera.position)<.16&&
      Math.abs(facing.dot(camera.quaternion))>.9997&&proj[0]>=wide&&proj[5]>=tall)return
    eye.copy(camera.position);facing.copy(camera.quaternion)
    wide=proj[0];tall=proj[5]
    // Three updates this same orthographic frustum just before drawing
    // the shadow atlas. Prepare it now to skip distant offscreen casters.
    if(shadow)sun.shadow.updateMatrices(sun)
    const light=shadow&&sun.shadow.getFrustum()
    occlusion=ctx.scene.userData.occlusion
    revision=occlusion?.revision
    occlusion?.prepare(eye,camera.far)
    for(const set of sets)set.show(frustum,eye,light,occlusion?.hidden)
  }
}
