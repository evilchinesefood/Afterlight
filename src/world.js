import {makeOcclusion} from './occlusion'
import {visibleFaces} from './visibility'
import {camps} from "./camps"
import {east} from './east'
import {furnishEast} from './rooms'
import {highway} from './highway'
import * as T from 'three'
import {building} from './buildings'
import {forest} from './forest'
import {havens} from './havens'
import {wetRoad} from './wet'
import {street} from './street'
const V=T.Vector3, PI=Math.PI
export function texture(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d',{willReadFrequently:true}),size)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
// Bake static surfaces in spatial batches. Each breakable owns ranges of indices
// within the batch, so taking it out doesn't need new meshes or draw calls.
function batcher(scene){
 let forestView
 const parts=new Map(),batches=[]
 // Bound long, flat batches with boxes. Their enclosing spheres reach well
 // beyond the building, submitting entire rooms that are out of view.
 const frustum=new T.Frustum(),clip=new T.Matrix4()
 scene.onBeforeRender=(renderer,scene,camera)=>{
   const shadow=renderer.shadowMap.needsUpdate&&scene.userData.sunRefresh!==false
   clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   frustum.setFromProjectionMatrix(clip)
   if(camera.layers.isEnabled(1))forestView(camera,frustum,shadow)
   const threshold=renderer.domElement.height*camera.projectionMatrix.elements[5]*.028
   for(const batch of batches){
     const {mesh,box,detail}=batch
     if(!mesh.layers.test(camera.layers))continue
     const inView=frustum.intersectsBox(box)
     mesh.visible=shadow||inView
     if(batch.filter){
       if(shadow||inView)batch.filter(camera,renderer.domElement.height,scene.userData.fast,inView,scene.userData.occlusion)
       if(!shadow&&!mesh.geometry.drawRange.count)mesh.visible=false
     }else if(detail&&mesh.visible){
       const geo=mesh.geometry
       geo.drawRange.count=geo.index.count-(!shadow&&box.distanceToPoint(camera.position)>threshold?detail:0)
     }
   }
 }
 function add(object,box){
   object.updateMatrixWorld(true)
   object.traverse(o=>{
     if(!o.isMesh)return
     const p=new V().setFromMatrixPosition(o.matrixWorld)
     // Keep pane trim out of the architecture batch. It must disappear the
     // instant a window breaks, without redrawing the entire building.
     // The face filter below still culls individual surfaces. Coalesce
     // nearby blocks to avoid a material switch per storefront and street prop.
     const size=o.material.userData.cellSize?72:144
     const k=[o.material.id,box?.kind==='glass',Math.floor(p.x/size+.5),Math.floor(p.z/size+.5)].join()
     if(!parts.has(k))parts.set(k,[])
     parts.get(k).push({o,box})
   })
 }
 function bake(foliage){
  forestView=foliage
  for(const partsHere of parts.values()){
    const mat=partsHere[0].o.material
    let nv=0,ni=0
    for(let {o} of partsHere){let g=o.geometry;nv+=g.attributes.position.count;ni+=g.index?.count||g.attributes.position.count}
    const geo=new T.BufferGeometry(),idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni)
    const ib=new T.BufferAttribute(idx,1);geo.setIndex(ib)
    let attrs={position:3}
    if(!mat.isMeshBasicMaterial)attrs.normal=3
    if(mat.map)attrs.uv=2
    if(mat.vertexColors)attrs.color=3
    for(const [name,n] of Object.entries(attrs))geo.setAttribute(name,new T.BufferAttribute(new Float32Array(nv*n),n))
    // Keep small fixed details at the end of each index buffer. Breakable
    // mesh ranges always stay contiguous and render at either distance.
    let end=ni
    nv=ni=0
    for(let {o,box} of partsHere){
      const g=o.geometry,n=g.attributes.position.count,l=g.index?.count||n
      for(const key in attrs){
        const a=geo.attributes[key],b=g.attributes[key],start=nv*attrs[key]
        if(b)a.array.set(b.array,start)
        else a.array.fill(1,start,start+n*attrs[key])
        if(key==='position'||key==='normal'){
          const sub=new T.BufferAttribute(a.array.subarray(start,start+3*n),3)
          if(key==='position')sub.applyMatrix4(o.matrixWorld)
          else sub.applyNormalMatrix(new T.Matrix3().getNormalMatrix(o.matrixWorld))
        }
      }
      const detail=box?0:g.userData.detail||0
      end-=detail
      for(let j=0;j<l-detail;j++)idx[ni+j]=nv+(g.index?g.index.array[j]:j)
      for(let j=0;j<detail;j++)idx[end+j]=nv+g.index.array[l-detail+j]
      if(box)box.ranges.push({ib,start:ni,original:idx.slice(ni,ni+l)})
      ni+=l-detail;nv+=n
    }
    const mesh=new T.Mesh(geo,mat)
    mesh.castShadow=mesh.receiveShadow=!mat.transparent&&!mat.isMeshBasicMaterial
    // Draw the uppermost road first. Skip shading the forest and pavement
    // beneath it using the GPU's early depth test.
    if(mat.userData.ground){
      mesh.renderOrder=mat.userData.ground
      mesh.castShadow=false
    }
    // The performance path caches opaque scenery and ground decals separately.
    // Keep glazing live to composite correctly over moving actors inside.
    if(!partsHere.some(({box})=>box?.kind==='glass'))mesh.layers.set(1)
    geo.computeBoundingBox()
    const detail=idx.length-end
    if(!end)mesh.castShadow=false
    const filter=idx.length>=72&&mat.side!==T.BackSide?visibleFaces(mesh,detail):null
    batches.push({mesh,box:geo.boundingBox,detail,filter})
    mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;scene.add(mesh)
  }
  parts.clear()
 }
 return {add,bake}
}
function collision(add,scene){
 const cells=new Map(),boxes=[],ray=new T.Ray(),hit=new V()
 const key=(x,z)=>Math.floor(x/6)+1000*Math.floor(z/6)
 function solid(x,z,w,d,h,kind,hp=0,bottom=0,object){
  const b=new T.Box3(new V(x-w/2,bottom,z-d/2),new V(x+w/2,bottom+h,z+d/2))
  Object.assign(b,{kind,hp,initial:hp,ranges:[],gone:false})
  boxes.push(b)
  if(object)add(object,b)
  for(let i=Math.floor((x-w/2-1)/6);i<=Math.floor((x+w/2+1)/6);i++)
  for(let j=Math.floor((z-d/2-1)/6);j<=Math.floor((z+d/2+1)/6);j++){
    const k=i+1000*j
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(b)
  }
  return b
 }
 const empty=[]
 let dynamicBlocks
 function clear(x,z,r,lift=0){
   if(dynamicBlocks?.(x,z,r))return false
   for(let b of cells.get(key(x,z))||empty)if(!b.gone&&b.max.y>lift&&b.min.y<1.7+lift&&x+r>b.min.x&&x-r<b.max.x&&z+r>b.min.z&&z-r<b.max.z)return false
   return true
 }
 function move(p,dx,dz,r,lift=0){
  let x=T.MathUtils.clamp(p.x+dx,-174,174),z=T.MathUtils.clamp(p.z+dz,-174,174)
  if(clear(x,p.z,r,lift))p.x=x
  if(clear(p.x,z,r,lift))p.z=z
 }
 // Traverse the same six-metre cells used for walking, stopping at the
 // nearest surface. This keeps a doorway check local even as the city grows.
 let serial=0
 function cast(o,v,limit){
  ray.set(o,v)
  const id=++serial,sx=Math.sign(v.x),sz=Math.sign(v.z)
  let x=Math.floor(o.x/6),z=Math.floor(o.z/6),box=null,dist=limit
  const tx=sx?6/Math.abs(v.x):Infinity,tz=sz?6/Math.abs(v.z):Infinity
  let ax=sx?(6*(x+(sx>0))-o.x)/v.x:Infinity
  let az=sz?(6*(z+(sz>0))-o.z)/v.z:Infinity
  for(;;){
    for(const b of cells.get(x+1000*z)||empty){
     if(b.gone||b.visit===id)continue
     b.visit=id
     if(ray.intersectBox(b,hit)){
       const d=hit.distanceTo(o)
       if(d<dist){dist=d;box=b}
     }
    }
    if(Math.min(ax,az)>=dist)break
    if(ax<az){ax+=tx;x+=sx}
    else{az+=tz;z+=sz}
  }
  return box?{box,dist}:null
 }
 function hide(b,gone=true){
  if(b.shutter&&b.gone!==gone)scene.userData.occlusion?.invalidate()
  b.gone=gone
  for(let {ib,start,original} of b.ranges){
    if(gone)ib.array.fill(0,start,start+original.length)
    else ib.array.set(original,start)
    ib.addUpdateRange(start,original.length);ib.needsUpdate=true
  }
 }
 function resetWorld(){for(let b of boxes){b.hp=b.initial;if(b.gone)hide(b,false)}}
 return {setDynamicBlocks(fn){dynamicBlocks=fn},solid,clear,move,ray:cast,boxes,hide,resetWorld}
}
// In the fast presets all three ground planes are flat. Use the sky light's
// up vector as their view-space normal. Keep the diffuse texture, directional
// shadow, roughness, grazing highlights and local beam. No material derivatives
// or generic metallic/indirect light evaluation are needed here.
const groundLighting=`
  vec3 N=hemisphereLights[0].direction;
  vec3 L=directionalLights[0].direction;
  float nl=max(0.,dot(N,L));
  vec3 sunlight=directionalLights[0].color*nl;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow s=directionalLightShadows[0];
    sunlight*=getShadow(directionalShadowMap[0],s.shadowMapSize,s.shadowIntensity,
                         s.shadowBias,s.shadowRadius,vDirectionalShadowCoord[0]);
  #endif
  vec3 ambient=hemisphereLights[0].skyColor;
  if(spotLights[0].color.r>0.){
    IncidentLight beam;
    getSpotLightInfo(spotLights[0],-vViewPosition,beam);
    beam.color*=1./(1.+.124*max(0.,beam.color.r-4.));
    #if defined(USE_SHADOWMAP) && NUM_SPOT_LIGHT_SHADOWS > 0
      SpotLightShadow torch=spotLightShadows[0];
      if(beam.visible && torch.shadowIntensity>0.)
        beam.color*=getShadow(spotShadowMap[0],torch.shadowMapSize,torch.shadowIntensity,
                              torch.shadowBias,torch.shadowRadius,vSpotLightCoord[0]);
    #endif
    ambient+=beam.color*max(0.,dot(N,beam.direction));
  }
  vec3 V=normalize(vViewPosition);
  vec3 H=normalize(L+V);
  float nv=max(.001,dot(N,V)),nh=max(0.,dot(N,H));
  float a=max(.01,roughnessFactor*roughnessFactor);
  float b=nh*nh*(a*a-1.)+1.;
  float spec=a*a/(b*b);
  // Correlated Smith visibility and Schlick Fresnel for a dielectric.
  float vis=.5/max(.001,mix(2.*nl*nv,nl+nv,a));
  float f=1.-max(0.,dot(V,H)),f2=f*f;
  float fresnel=.04+.96*f2*f2*f;
  vec3 outgoingLight=RECIPROCAL_PI*((ambient+sunlight)*diffuseColor.rgb+
                          sunlight*(spec*vis*fresnel));
`
function ground(ctx){
 const load=new T.TextureLoader()
 function surface(name,scale,tint,roughness){
  function map(s,ready){
   let t=load.load('world/'+name+'_'+s+(s==='diff'?'.webp':'.jpg'),ready)
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/scale,1/scale)
   t.anisotropy=4;if(s==='diff')t.colorSpace=T.SRGBColorSpace
   return t
  }
  const material=new T.MeshStandardMaterial({map:map('diff'),roughnessMap:map('rough'),color:tint,roughness})
  material.userData.loadNormal=done=>map('nor_gl',done)
  // The ground fills the lower half of the screen. Interpolate four depth
  // comparisons here to keep long tree and car shadows soft in Basic mode.
  material.onBeforeCompile=shader=>{
   if(material.userData.fast){
     const fs=shader.fragmentShader
     shader.fragmentShader=fs.slice(0,fs.indexOf('#include <metalnessmap_fragment>'))+
       groundLighting+fs.slice(fs.indexOf('#include <opaque_fragment>'))
   }
   const source=T.ShaderChunk.shadowmap_pars_fragment.replace(
     'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );',`
       vec2 q=shadowCoord.xy*shadowMapSize-.5;
       vec2 f=fract(q),du=1./shadowMapSize;
       vec2 p=(floor(q)+.5)*du;
       shadow=mix(
         mix(texture2DCompare(shadowMap,p,shadowCoord.z),
             texture2DCompare(shadowMap,p+vec2(du.x,0.),shadowCoord.z),f.x),
         mix(texture2DCompare(shadowMap,p+vec2(0.,du.y),shadowCoord.z),
             texture2DCompare(shadowMap,p+du,shadowCoord.z),f.x),f.y);
     `)
   shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',source)
  }
  return material
 }
 const asphalt=surface('asphalt_02',6,0xbcc2c7,.65),woodland=surface('forest_ground_04',5,0xb9aa94,.99),pavement=surface('concrete_pavement_02',3.6,0xd2d4d3,.88)
 wetRoad(ctx,asphalt,pavement)
 asphalt.userData.ground=1;pavement.userData.ground=2;woodland.userData.ground=3
 const paint=texture(512,(g,s)=>{
   g.fillStyle='#fff';g.fillRect(0,0,s,s)
   g.globalCompositeOperation='destination-out'
   for(let i=0;i<30000;i++){g.globalAlpha=Math.random();g.fillRect(Math.random()*s,Math.random()*s,Math.random()*7,Math.random()*6)}
 })
 paint.wrapS=paint.wrapT=T.RepeatWrapping;paint.anisotropy=4
 const stripe=color=>new T.MeshLambertMaterial({map:paint,transparent:true,color,opacity:.77,depthWrite:false})
 const yellow=stripe(0xe7a639),white=stripe(0xdbd8c1)
 function plane(x,z,w,d,y,mat){
  let g=new T.PlaneGeometry(w,d),uv=g.attributes.uv
  for(let j=0;j<4;j++)uv.setXY(j,x+(uv.getX(j)-.5)*w,-z+(uv.getY(j)-.5)*d)
  const o=new T.Mesh(g,mat);o.rotation.x=-PI/2;o.position.set(x,y,z);ctx.add(o)
 }
 plane(0,0,480,480,-.043,woodland)
 plane(0,0,144,144,-.02,pavement)
 plane(0,88,440,18,-.008,asphalt)
 plane(109,0,74,77,-.02,pavement)
 plane(108,0,72,11,-.005,asphalt)
 for(const x of [72,108,144]){
  plane(x,0,10,74,-.011,asphalt)
  for(const side of [-1,1]){
   for(let i=0;i<7;i++)plane(x+.12*side,(8+4*i)*side,.10,3.65,.001,yellow)
   for(let i=-4;i<=4;i++)plane(x+i,6.5*side,.48,1.6,.002,white)
  }
 }
 for(let x=80;x<144;x+=4){
   if(Math.abs(x-108)<7||x>138)continue
   for(const sign of [-1,1]){
    plane(x,.12*sign,3.95,.10,.003,yellow)
    plane(x,5*sign,3.91,.105,.002,white)
   }
 }
 for(let i of [-36,0,36])for(let axis of [0,1]){
   function road(a,b,w,d,y,m){if(axis)plane(b,i+a,d,w,y,m);else plane(i+a,b,w,d,y,m)}
   let length=(!axis&&i===0)?424:144
   road(0,0,11,length,-.011+axis*.006,asphalt)
   for(let j=-length/2+2;j<length/2;j+=4){
     if(!axis&&!i&&Math.abs(j-88)<11)continue
     if(Math.abs(j)<45&&Math.abs(j-Math.round(j/36)*36)<8)continue
     for(let s of [-1,1]){
       road(.12*s,j,.096,3.96,.002,yellow)
       road(4.98*s,j,.105,3.96,.002,white)
     }
   }
   for(let q of [-36,0,36])for(let s of [-1,1]){
    road(2.55*s,q+s*8.2,4.8,.25,.002,white)
    for(let k=-5;k<=5;k++)road(k*.88,q+s*6.65,.46,1.98,.002,white)
   }
 }
 // Curb stones and small chips along the pavement edges
 const curb=new T.MeshLambertMaterial({color:0x867e72})
 for(const x of [-54,-18,18,54])for(const z of [-54,-18,18,54]){
   for(const s of [-1,1])for(let i=-5;i<=5;i++)for(let a=0;a<2;a++){
    const o=new T.Mesh(new T.BoxGeometry(a?.225:2.245,.12,a?2.245:.225),curb)
    o.position.set(x+(a?12.37*s:2.264*i),-.028,z+(a?2.264*i:12.37*s));ctx.add(o)
   }
 }
}
function relay(ctx){
 const mat=new T.MeshLambertMaterial({vertexColors:true}),glow=new T.MeshBasicMaterial({color:new T.Color(5,.16,.01)})
 function bar(x,y,z,w,h,d,c,a=0,m=mat){
   let g=new T.BoxGeometry(w,h,d),colors=[]
   const color=new T.Color(c)
   for(let i=0;i<24;i++)colors.push(...color)
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   let o=new T.Mesh(g,m);o.position.set(x+14,y,z-106);o.rotation.z=a;ctx.add(o)
 }
 for(let i=0;i<8;i++){
  const color=i%2?0xb44527:0xefdfcf,h=1.25+i*2.5
  for(let s of [-1,1]){
   bar(s*1.17,h,0,.19,2.5,.22,color)
   bar(0,h,.01,.091,3.4,.12,color,s*.75)
  }
  bar(0,h+1.2,0,2.45,.11,.2,color)
 }
 bar(0,20,0,3.6,.3,2,0x362a21);bar(0,21.4,0,.1,3.5,.1,0x362a21)
 bar(0,23.2,0,.38,.4,.38,0xffffff,0,glow)
 for(let s of [-1,1])ctx.solid(14+s*1.17,-106,.25,.25,20,'prop')
 bar(0,.76,1,1.65,1.52,.72,0x42484a);bar(0,1.24,1.4,1.48,.4,.1,0x151d1b)
 for(let i=0;i<6;i++)bar(.12*i-.53,1.24,1.465,.06,.08,.03,0xffffff,0,glow)
 ctx.solid(14,-105,1.65,.72,1.52,'relay');ctx.shadow(14,-105,3,2)
}
export function createWorld(scene){
 const {add,bake}=batcher(scene)
 const shade=new T.MeshBasicMaterial({map:texture(96,(g,n)=>{
  const r=g.createRadialGradient(48,48,0,48,48,48)
  r.addColorStop(0,'#0a0806');r.addColorStop(.45,'#0a080699');r.addColorStop(1,'#0a080600');g.fillStyle=r;g.fillRect(0,0,n,n)
 }),transparent:true,opacity:.8,depthWrite:false})
 function shadow(x,z,w,d,opacity=.7){
  const o=new T.Mesh(new T.PlaneGeometry(w,d),shade);o.rotation.x=-PI/2;o.position.set(x,.035,z);add(o)
 }
 const ctx={scene,add,shadow,shade,...collision(add,scene),sites:[]}
 ground(ctx)
 const names=['WESTERN ARMS','PHARMACY','ORBIT DINER','NORTH BANK','MARKET','AUTO PARTS','STAR HOTEL','BLUE BIRD','HARDWARE','MEDICAL','METRO','HAVEN','QUICK STOP','GOLDEN GATE','DEPOT','VIDEOTAPE']
 let i=0
 for(let a of [18,54])for(let z of [18,-18,-54,54])for(let x of [-a,a]){
   const floors=[5,4,3,7,5,3,9,6,6,8,4,6,4,7,3,4][i]
   building(ctx,x,z,-Math.sign(x)*PI/2,20,19,floors,names[i],i+1)
   ctx.sites.push({x,z,name:names[i],type:[1,'med','supply','fuse','fuse',2,2,'supply',1,'med','fuse',2,'med','supply','fuse',1][i]})
   shadow(x,z,34,35);i++
 }
 street(ctx);relay(ctx);ctx.havens=havens(ctx)
 for(const [x,z,name,type] of [[90,-18,'HOSPITAL','med'],[126,-18,'POLICE STATION',2],[90,18,'APARTMENTS','supply'],[126,18,'SUPERMARKET','supply']]){
   ctx.sites.push({x,z,name,type});shadow(x,z,34,35)
 }
 east(ctx);furnishEast(ctx);highway(ctx)
 ctx.camps=camps(ctx)
 scene.userData.occlusion=makeOcclusion(ctx.boxes)
 bake(forest(ctx))
 return ctx
}
