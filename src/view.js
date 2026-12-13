// Afterlight • first-person props. Local art units are scaled together at the camera.
import * as T from 'three'
import {readout,panel,prism} from './readout.js'
import {kite,kitePose} from './kite-model.js'
import {atlas,atlasPose} from './atlas-model.js'
import {lumen,lumenPose} from './lumen-model.js'
import {weapons} from './arsenal.js'
import {markPaint,paintRange,dresser} from './coatings.js'
import {pairTimes,rookDuration,cancelTime,inspectTime} from './timing.js'
import {sew,shell,finger,reachPalm,curlDigits,gauge,watchFace} from './glove-gear.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const PI = Math.PI, vec = (...a)=>new T.Vector3(...a)
const clamp = x=>Math.min(1, Math.max(0,x))
let seed = 501
const rnd=()=> (seed=Math.imul(1664525,seed)+1013904223 >>> 0)/4294967296

function paint(w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  draw(canvas.getContext('2d',{willReadFrequently:true}),w,h)
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  return map
}

// A tiled finish with pitting, buffing marks and paint chips. The cloth uses
// an independent diagonal twill pattern. Both are generated once at startup.
function finish(cloth) {
  return paint(1024,1024,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h)
    const wave=Float64Array.from({length:w+h},(_,i)=>cloth?25*Math.sin(i*1.57):8*Math.sin(i*7))
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4) {
      // Raised warp threads alternate in pairs. The larger repeat survives
      // the first two mip levels and breaks up flat highlights on the gloves.
      const rib=cloth?((x+y*2)&15):0
      let v=cloth?177+(rib<5?25:rib>12?-26:6)+wave[x+y]+61*rnd():174+57*rnd()+wave[y]
      im.data[i]=im.data[i+1]=im.data[i+2]=v
      im.data[i+3]=255
    }
    ctx.putImageData(im,0,0)
    // Broad stains, oxide islands and uneven sheen break up the metal at
    // every resolution. The same low frequencies become dirt on the gloves.
    for(let i=0;i<930;i++) {
      let x=w*rnd(),y=h*rnd(),r=4+rnd()**3*123
      let haze=ctx.createRadialGradient(x,y,0,x,y,r)
      let col=rnd()<.18?'#f9e6c7':'#321f13'
      haze.addColorStop(0,col);haze.addColorStop(1,col+'00')
      ctx.fillStyle=haze;ctx.globalAlpha=rnd()*(cloth?.21:.19)
      ctx.fillRect(x-r,y-r,2*r,2*r)
    }
    if(!cloth) for(let i=0;i<90;i++){
      let x=w*rnd(),y=h*rnd()
      ctx.lineWidth=.4+rnd()*1.5;ctx.globalAlpha=.72
      for(let j=0;j<43;j++){
        x+=rnd()*6-3;y+=rnd()*4-2
        ctx.fillStyle=j<6?'#573223':'#fff7ec'
        ctx.fillRect(x,y,rnd()*5,rnd()*3)
      }
    }
    for(let i=0;i<6800;i++) {
      const x=w*rnd(),y=h*rnd(),l=cloth?2:2+Math.pow(rnd(),6)*128
      ctx.strokeStyle=rnd()<.7?'#ffffff':'#28251a'
      ctx.globalAlpha=rnd()*(cloth?.24:.72)
      ctx.lineWidth=rnd()*1.8
      ctx.beginPath();ctx.moveTo(x,y)
      ctx.lineTo(x+l*(rnd()-.43),y+l*(rnd()-.5))
      ctx.stroke()
    }
    if(!cloth)for(let i=0;i<340;i++){
      let x=w*rnd(),y=h*rnd()
      ctx.beginPath();ctx.moveTo(x,y)
      ctx.strokeStyle='#fff'
      ctx.globalAlpha=.83
      ctx.lineWidth=.7+rnd()*1.27
      let dx=rnd()*4-2,dy=rnd()*3-1.5
      for(let j=0;j<8+rnd()*20;j++){
        x+=dx+rnd()-.5;y+=dy+rnd()-.5
        if(rnd()>.12)ctx.lineTo(x,y);else ctx.moveTo(x,y)
      }
      ctx.stroke()
    }
    for(let i=0;i<380;i++){
      let x=w*rnd(),y=h*rnd()
      ctx.fillStyle=rnd()>.3?'#fff':'#443924'
      for(let j=0;j<14;j++){
        x+=rnd()*4-2;y+=rnd()*4-2
        ctx.globalAlpha=rnd()*(cloth?.14:.64)
        ctx.fillRect(x,y,rnd()*3,rnd()*4)
      }
    }
    if(cloth)sew(ctx)
  })
}
function woodGrain(){
  return paint(768,768,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h)
    for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j+=4){
      const u=2*PI*x/w,v=2*PI*y/h
      const a=Math.sin(u*2+v*3)*.04+Math.cos(u*3-v)*.035+Math.sin(u+2*v)*.11+Math.sin(3*u+7*v)*.008
      const f=v+a+Math.sin(39*v+3*u)*.004
      const rings=(1+Math.cos(f*26))*.5
      const streaks=Math.sin(76*f+Math.cos(14*f))*11+Math.cos(145*f+Math.sin(19*f))*12
      const n=205+streaks-rings**6*66+Math.sin(4*f)*13+28*rnd()
      im.data[j]=n;im.data[j+1]=n*.88;im.data[j+2]=n*.78;im.data[j+3]=255
    }
    ctx.putImageData(im,0,0)
    for(let i=0;i<9300;i++) {
      ctx.fillStyle=rnd()>.5?'#3b160d':'#ffdec3'
      ctx.globalAlpha=.1+rnd()*.22
      ctx.fillRect(w*rnd(),h*rnd(),rnd()*17,rnd()*1.5)
    }
  })
}

// Finite differences in texture space give normal maps a consistent relief
// scale across both the large castings and their engraved trim.
function relief(map,gain) {
  const {width:w,height:h}=map.image
  const a=map.image.getContext('2d').getImageData(0,0,w,h).data
  const bytes=new Uint8Array(a.length)
  for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i+=4){
    let dx=(a[i+(x===0?w-1:-1)*4]-a[i+(x===w-1?1-w:1)*4])*gain
    let dy=(a[i+(y===h-1?1-h:1)*w*4]-a[i+(y===0?h-1:-1)*w*4])*gain
    const k=127/Math.sqrt(1+dx*dx+dy*dy)
    bytes[i]=128+dx*k;bytes[i+1]=128+dy*k;bytes[i+2]=128+k;bytes[i+3]=255
  }
  const n=new T.DataTexture(bytes,w,h)
  n.wrapS=n.wrapT=T.RepeatWrapping;n.flipY=true;n.generateMipmaps=true
  n.minFilter=T.LinearMipmapLinearFilter;n.magFilter=T.LinearFilter
  n.needsUpdate=true;return n
}
// In Performance mode one shared program handles all four finishes. The
// directional key, fill, rim and impulse are interpolated across each face.
// Keep the original color maps and scuffing, skipping the normal-map pass.
function fastFinish(brushed,twill,wood,flash,ambient){
  // Sample one repeating, mipmapped layer in WebGL 2. The projected props
  // don't need three separate anisotropic texture lookups at this scale.
  const size=512, data=new Uint8Array(3*size*size*4)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  for(const [i,map] of [brushed,twill,wood].entries()){
    ctx.drawImage(map.image,0,0,size,size)
    data.set(ctx.getImageData(0,0,size,size).data,i*size*size*4)
  }
  const layers=new T.DataArrayTexture(data,size,size,3)
  layers.wrapS=layers.wrapT=T.RepeatWrapping
  layers.magFilter=T.LinearFilter
  layers.minFilter=T.LinearMipmapLinearFilter
  // Store the linear data once. The shader reads the same values as a
  // filtered sRGB lookup, without decoding each tap on low-power devices.
  const linear=Uint8Array.from({length:256},(_,v)=>Math.round(255*new T.Color().setRGB(v/255,0,0,T.SRGBColorSpace).r))
  for(let i=0;i<data.length;i+=4){
    data[i]=linear[data[i]]
    data[i+1]=linear[data[i+1]]
    data[i+2]=linear[data[i+2]]
  }
  layers.generateMipmaps=layers.needsUpdate=true
  return new T.ShaderMaterial({
    uniforms:{layers:{value:layers},pulse:flash,ambientTint:ambient},
    vertexColors:true,
    vertexShader:`
    uniform float pulse;
    uniform vec3 ambientTint;
    attribute vec3 finishData;
    flat varying float finishID;
    varying vec2 atlas;
    varying vec3 base, glint;
    void main() {
      vec4 p=modelViewMatrix*vec4(position,1.);
      float patina=finishData.x, rim=finishData.y;
      finishID=finishData.z;
      vec3 n=normalize(normalMatrix*normal);
      float key=max(0.,dot(n,vec3(-.705,.617,-.353)));
      float fill=max(0.,dot(n,vec3(.515,.441,.735)));
      vec3 light=vec3(.55,.49,.43)+vec3(.065,.16,.27)*n.y
        +vec3(.76,.56,.40)*key+vec3(.16,.19,.25)*fill;
      float edge=1.-max(0., dot(n,normalize(-p.xyz)));
      float shine=max(0.,dot(n,vec3(-.633,.583,.509)));
      shine*=shine; shine*=shine; shine*=shine;
      float warm=pulse*(.15+max(0.,-n.z));
      base=finishID<0.?color*(1.+pulse*.72):color*(light*ambientTint+vec3(1.,.41,.06)*warm*1.8);
      // Two-tone environment reflection integrated into the existing
      // vertex lighting. Large facets also show the sky on roll.
      float horizon=clamp(.45+n.y*1.2,0.,1.);
      vec3 env=mix(vec3(.066,.037,.019),vec3(.20,.31,.39),horizon);
      glint=rim*((env+vec3(.61,.75,1.)*(edge*edge*edge+.18*patina))*ambientTint
        +vec3(.94,.68,.43)*(shine*shine+warm));
      // Raw array layers have their first row at the bottom in WebGL.
      atlas=vec2(uv.x,-uv.y);
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`
    uniform highp sampler2DArray layers;
    flat varying float finishID;
    varying vec2 atlas;
    varying vec3 base, glint;
    void main(){
      vec3 grain=texture(layers,vec3(atlas,max(finishID,0.))).rgb;
      gl_FragColor=vec4(finishID<0.?base:base*grain+glint*(.25+.95*grain.r)+.003,1.);
    }`
  })
}
function surfaces() {
  const smallBatches=new WeakMap(), pulse={value:0}
  const ambient={value:vec(1,1,1)}
  const brushed=finish(false), twill=finish(true), wood=woodGrain()
  // Keep 10 MiB of tangent-space maps out of memory until High is used.
  const normals=new Map()
  function prepareHigh(material){
    const map=material.map
    if(!map||material.normalMap)return
    if(!normals.has(map))normals.set(map,relief(map,map===brushed?.0016:map===wood?.0022:.006))
    material.normalMap=normals.get(map)
  }
  function mat(map,shine,gloss,rim) {
    const m = new T.MeshPhongMaterial({map,vertexColors:true,shininess:gloss,specular:shine})
    // Cool reflected sky line along the bevels, independent of world lights.
    m.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float patina; varying float wear;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wear=patina;')
      shader.uniforms.ambientTint=ambient
      shader.fragmentShader='uniform vec3 ambientTint; varying float wear;\n'+shader.fragmentShader.replace('#include <lights_phong_fragment>',`
        #include <lights_phong_fragment>
        float grain = sampledDiffuseColor.r;
        material.specularShininess *= .46 + grain * 1.48;
        material.specularStrength *= .19 + grain * 1.1;
      `).replace('#include <opaque_fragment>',`
        float edgeLight = pow(1.0-max(0.,dot(normal,normalize(vViewPosition))), 3.0);
        outgoingLight += vec3(0.64,0.77,1.)*edgeLight*${rim}*(0.62+0.38*normal.y);
        vec3 reflected = reflect(-normalize(vViewPosition),normal);
        vec3 skyTint = mix(vec3(.084,.055,.035),vec3(.29,.46,.59),smoothstep(-.12,.42, reflected.y));
        float glint = pow(max(0.,dot(reflected,normalize(vec3(-1.,.40,-.19)))),9.);
        float chip = smoothstep(.64,.96,grain+wear*.39);
        outgoingLight += ${rim}*(.31+.78*edgeLight)*skyTint*(grain+.14);
        outgoingLight += ${rim}*glint*vec3(.94,.69,.41)*(.22+.79*grain);
        outgoingLight += ${rim}*chip*vec3(.87,.81,.73);
        outgoingLight *= ambientTint;
        outgoingLight += vec3(.003,.003,.004)*max(0., 1.+normal.y);
        #include <opaque_fragment>
      `)
    }
    m.customProgramCacheKey=()=>''+rim
    m.userData.rim=rim
    m.userData.finishID=map===brushed?0:map===twill?1:2
    return m
  }
  return {
    fast:fastFinish(brushed,twill,wood,pulse,ambient),smallBatches,prepareHigh,pulse,ambient,
    steel:mat(brushed,0x9cabb3,64,.205),
    polymer:mat(brushed,0x535259,24,.047),
    wood:mat(wood,0x847063,30,.09),
    fabric:mat(twill,0x42403b,16,.039),
    glow:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  }
}

function group(parent){
  const g=new T.Group()
  parent.add(g);return g
}
// RoundedBoxGeometry expands its face grid. Reuse the matching grid indices so
// adjacent triangles share shading and only transform each vertex once.
const grid = new T.BoxGeometry(1,1,1,3,3,3).index
function compact(geo) {
  if (geo.index) return
  if (geo.type !== 'RoundedBoxGeometry') {geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));return}
  geo.setIndex(grid)
  for(const [name,a] of Object.entries(geo.attributes)) {
    const b=new T.BufferAttribute(new Float32Array(96*a.itemSize),a.itemSize)
    for(let i=0;i<grid.count;i++) b.copyAt(grid.getX(i),a,i)
    geo.setAttribute(name,b)
  }
}
// At reduced resolution join the 24 innermost grid vertices of a rounded
// box with 12 bevels and 8 corners,
// and skip every second ring sample on tubes and the knuckles.
const bevel=[
  37,86,21,57,25,90,58,89,10,73,26,53,41,22,69,38,6,85,54,9,74,42,70,5,
  86,25,21,25,86,90,57,89,58,89,57,90,86,89,90,89,86,85,6,89,85,89,6,10,
  73,74,69,74,70,69,57,26,25,26,57,53,25,26,21,26,22,21,26,73,69,22,26,69,
  22,41,21,41,37,21,6,9,10,9,6,5,74,9,70,70,9,5,86,38,85,37,38,86,
  54,57,58,57,54,53,54,74,73,54,73,53,9,54,10,54,58,10,70,42,69,42,41,69,
  41,42,37,42,38,37,6,42,5,38,42,6
]
function simpleIndices(geometry) {
  if(geometry.userData.stitches)return geometry.userData.stitches
  if(geometry.type==='RoundedBoxGeometry')return bevel
  const out=[]
  if(geometry.type==='SphereGeometry'){
    const {widthSegments:w,heightSegments:h}=geometry.parameters
    for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
      const a=y*(w+1)+x,b=a+Math.min(w-x,2),c=a+2*(w+1),d=b+2*(w+1)
      if(y)out.push(b,a,d)
      if(y+2<h)out.push(a,c,d)
    }
    return out
  }
  if(geometry.type==='CylinderGeometry'){
    const n=geometry.parameters.radialSegments,s=n+1
    const top=2*s+n,bottom=top+2*n+1
    const stride=n>=10?2:1
    for(let i=0;i<n;i+=stride){
      const j=Math.min(i+stride,n)
      out.push(i,i+s,j,i+s,j+s,j)
      // Shared fan around the first rim vertex, omitting degenerate ends.
      if(i&&j<n&&!geometry.parameters.openEnded)out.push(top+i,top+j,top,bottom+j,bottom+i,bottom)
    }
    return out
  }
  return geometry.index.array
}
// One draw per moving part in Performance. Keep only referenced vertices of
// the simplified geometry, with finish and rim encoded per vertex. The full
// meshes are still available for a quality switch without rebuilding.
function lightweight(sets,mats){
  const paint={}
  const indices=[],lights=[],attributes={position:[],normal:[],uv:[],color:[]},finish=[]
  let meter,joints
  for(const [name,parts] of Object.entries(sets)){
    const {rim=0,finishID=-1}=mats[name].userData
    for(const full of parts){
      const part=full.userData.coarse??full
      if(part.userData.microThread)continue
      const start=finish.length/3
      if(part.userData.lamp!=null)lights.push([start,part.userData.lamp])
      if(part.userData.meter)meter=start
      const remap=new Int32Array(part.attributes.position.count).fill(-1)
      for(const i of simpleIndices(part)){
        if(remap[i]===-1){
          remap[i]=finish.length/3
          for(const key in attributes){
            const a=part.attributes[key],out=attributes[key]
            out.push(a.getX(i),a.getY(i))
            if(a.itemSize===3)out.push(a.getZ(i))
          }
          finish.push(part.attributes.patina.getX(i),rim,finishID)
        }
        indices.push(remap[i])
      }
      paintRange(paint,full,start,finish.length/3)
      if(part.userData.joint!=null)(joints??=[]).push([part.userData.joint,start,finish.length/3])
    }
  }
  const small=new T.BufferGeometry()
  for(const key in attributes)small.setAttribute(key,new T.Float32BufferAttribute(attributes[key],key==='uv'?2:3))
  small.setAttribute('finishData',new T.Float32BufferAttribute(finish,3))
  Object.assign(small.userData,paint)
  if(lights.length)small.userData.lights=lights
  if(meter!=null)small.userData.meter=meter
  if(joints)small.userData.joints=joints
  return small.setIndex(indices)
}
function batch(parent,mats) {
  const sets={}
  function piece(geo,type,c,x,y,z,rx=0,ry=0,rz=0,scaleU=1,scaleV=1) {
    compact(geo)
    if(type!==glow)markPaint(geo,mats.weapon,c)
    const color=new T.Color(c), {position,normal,uv}=geo.attributes
    const rgb=new Float32Array(position.count*3)
    const wear=new Float32Array(position.count)
    const offset=rnd(),woven=type===fabric
    if(woven)scaleV=Math.min(.46,scaleV)
    const originV=woven?.012+(.46-scaleV)*offset:offset
    for(let i=0;i<position.count;i++) {
      const max=Math.max(Math.abs(normal.getX(i)),Math.abs(normal.getY(i)),Math.abs(normal.getZ(i)))
      const cast=geo.type==='RoundedBoxGeometry'||geo.type==='ExtrudeGeometry'
      const bright=type==='steel'&&cast?Math.max(0,1-max)*(.015+.062*rnd()):0
      wear[i]=cast?Math.min(1,(1-max)*2.4):0
      const tint=type==='glow'?1:1-.12*rnd()
      rgb[3*i]=color.r*tint+bright
      rgb[3*i+1]=color.g*tint+bright
      rgb[3*i+2]=color.b*tint+bright
      if(!geo.userData.pattern)uv.setXY(i,offset+uv.getX(i)*scaleU,originV+uv.getY(i)*scaleV)
    }
    geo.setAttribute('color',new T.BufferAttribute(rgb,3))
    geo.setAttribute('patina',new T.BufferAttribute(wear,1))
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)))
    geo.translate(x,y,z)
    // Subpixel edge rounds on narrow trim resolve to the same silhouette
    // as a hard edge, and need only twelve triangles in the fast mesh.
    if(geo.userData.hardEdge){
      const {width,height,depth}=geo.parameters
      const simple=new T.BoxGeometry(width,height,depth)
      simple.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)))
      simple.translate(x,y,z)
      const coords=simple.attributes.uv
      const shade=new Float32Array(24*3)
      for(let k=0;k<24;k++){
        const id=Math.floor(k/4)*16+5
        coords.setXY(k,offset+coords.getX(k)*scaleU,originV+coords.getY(k)*scaleV)
        shade.set(rgb.subarray(id*3,id*3+3),k*3)
      }
      simple.setAttribute('color',new T.BufferAttribute(shade,3))
      simple.setAttribute('patina',new T.BufferAttribute(new Float32Array(24),1))
      geo.userData.coarse=simple
    }
    ;(sets[type]??=[]).push(geo)
  }
  const box=(type,c,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>{
    const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
    if(r&&g.parameters.radius<=.16)g.userData.hardEdge=true
    if(type===wood){
      const {normal:n,position:p,uv}=g.attributes
      for(let i=0;i<p.count;i++)uv.setXY(i,p.getZ(i)/32,(Math.abs(n.getX(i))>.64?p.getY(i):p.getX(i))/20)
      piece(g,type,c,x,y,z,rx,ry,rz)
    } else piece(g,type,c,x,y,z,rx,ry,rz,Math.max(d,w)/20,Math.max(h,w)/20)
  }
  const drum=(type,c,x,y,z,r,d,axis='z',n=20,r2=r,open=false)=>{
    piece(new T.CylinderGeometry(r,r2,d,n,1,open),type,c,x,y,z,axis==='z'?PI/2:0,0,axis==='x'?PI/2:0,PI*2*r/24,d/24)
  }
  // Inlaid details have a visible face only. Give them a material, grain
  // and lighting like the parent plate, without hidden backs and side walls.
  function disc(type,c,x,y,z,r,n,axis='z'){
    piece(new T.CircleGeometry(r,n),type,c,x,y,z,axis==='y'?-PI/2:0,axis==='x'?-PI/2:0,0,r/10,r/10)
  }
  function foil(type,c,x,y,z,w,h,angle=0){
    piece(new T.PlaneGeometry(w,h),type,c,x,y,z,0,0,angle,w/20,h/20)
  }
  const pad=(type,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
    piece(new T.SphereGeometry(1,11,8).scale(w,h,d),type,c,x,y,z,rx,ry,rz,(w+d)/10,h/10)
  }
  function plate(type,c,path,x,y,z,d,r=.07,angle=0) {
    const shape=new T.Shape(path.map(([u,v])=>new T.Vector2(u,v)))
    const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelThickness:r,bevelSize:r,bevelSegments:1,curveSegments:3}).translate(0,0,-d/2)
    piece(geo,type,c,x,y,z,0,angle,0,.06,.06)
  }
  // Thin enamel and stitch strips share the side's existing material.
  function inlay(type,c,x,y,z,w,h,angle=0){
    const p=new T.PlaneGeometry(w,h).rotateZ(angle)
    piece(p,type,c,x,y,z,0,-PI/2,0,w/20,h/20)
  }
  function lamp(id,x,y,z,w,h,angle=0){
    const g=new T.PlaneGeometry(w,h)
    g.userData.lamp=id
    piece(g,glow,mint,x,y,z,0,0,angle)
  }
  function bake(){
    let small=lightweight(sets,mats)
    for(const [name,parts] of Object.entries(sets)) {
      const mesh=new T.Mesh(mergeGeometries(parts),mats[name])
      {
        const lights=[]
        let offset=0
        for(const part of parts){
          if(part.userData.lamp!=null)lights.push([offset,part.userData.lamp])
          if(part.userData.meter)mesh.geometry.userData.meter=offset
          const end=offset+part.attributes.position.count
          paintRange(mesh.geometry.userData,part,offset,end)
          if(part.userData.joint!=null)(mesh.geometry.userData.joints??=[]).push([part.userData.joint,offset,end])
          offset=end
        }
        if(lights.length)mesh.geometry.userData.lights=lights
      }
      mats.smallBatches.set(mesh.geometry,small)
      small=null // The first mesh draws all finishes on this transform.
      mesh.matrixAutoUpdate=false
      mesh.frustumCulled=false
      parent.add(mesh)
    }
  }
  return {piece,box,drum,disc,foil,pad,plate,inlay,lamp,bake}
}

const steel='steel', polymer='polymer', fabric='fabric', wood='wood', glow='glow'
const ink=0x151819, black=0x242930, blue=0x404c56, ash=0x626b70, edge=0x929da0,
      brass=0xd29755, orange=0xff741d, white=0xede5cf, mint=0x88ffdc, sage=0x6d755f

// A small pad-printed logo with broken paint, unique to each fictional prop.
function decal(parent,text,sub,w,h,x,y,z,angle=-PI/2,color='#f9e9c9') {
  const map=paint(512,128,(ctx,W,H)=>{
    ctx.fillStyle=color
    ctx.textAlign='center'
    ctx.font='bold 74px monospace'
    ctx.fillText(text,255,78,490)
    ctx.font='bold 32px monospace'
    ctx.fillText(sub,255,113,490)
    for(let i=0;i<3000;i++) ctx.clearRect(rnd()*W,rnd()*H,rnd()*4,rnd()*4)
  })
  const tag=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,opacity:.82,depthWrite:false}))
  tag.position.set(x,y,z);tag.rotation.y=angle;parent.add(tag)
}

function screw(b,x,y,z,axis='x',size=.39) {
  b.drum(steel,ink,x,y,z,size,.13,axis,14)
  const dx=axis==='x'?-.09:0,dy=axis==='y'?.09:0,dz=axis==='z'?.09:0
  b.disc(steel,ash,x+dx,y+dy,z+dz,size*.78,12,axis)
  b.disc(polymer,ink,x+1.1*dx,y+1.1*dy,z+1.1*dz,size*.41,6,axis)
}
function posts(b,front,rear,y,wide) {
  b.box(steel,black,0,y-.86,rear,wide*2+1.7,.68,2.2,.15)
  for(let s of [-1,1]){
    b.box(steel,black,s*wide,y-.37,rear,1.23,1.58,1.92,.19,0,0,-s*.10)
    b.drum(steel,ash,s*wide,y-.08,rear+1,.43,.11)
    b.disc(polymer,ink,s*wide,y-.08,rear+1.09,.35,16)
    b.disc(glow,mint,s*wide,y-.08,rear+1.12,.22,16)
    b.box(steel,blue,s*wide,y+.43,rear,1.05,.07,1.42)
    for(let j=0;j<4;j++) b.box(steel,0x89979a,s*wide,y+.47,rear-.51+.3*j,.79,.07,.14)
  }
  b.box(steel,ink,0,y-.64,front,1,1.86,1.44,.15)
  b.disc(glow,0xfaffb7,0,y,front+.78,.29,16)
}
function pistol(body,anim,mats){
  const b=batch(body,mats),s=batch(anim,mats)
  b.box(polymer,black,0,-6,1.2,5.35,14.4,7.6,.87,-.22)
  b.box(polymer,ink,0,-12.7,2.75,5.8,2.1,8.2,.48,-.1)
  b.box(polymer,blue,0,-1.13,-6.85,5.8,3.1,26,.61)
  b.box(steel,ink,0,.18,-8.3,5.95,.83,29,.16)
  b.box(steel,ash,0,-.59,4.2,5.64,1.33,4,.39,.21)
  b.box(polymer,ink,0,-3.4,-14,5,2.4,10.4,.3)
  for(let i=0;i<6;i++) b.box(steel,blue,0,-2.94,-18+i*1.4,5.5,.79,.68)
  b.box(steel,black,-3,-.93,-2.3,1,1.27,5.6,.33)
  b.box(polymer,orange,-3.55,-.87,-1.21,.13,.52,1.93)
  screw(b,-3,-1.14,-6.7)
  b.drum(steel,ash,0,2.45,-19,1.69,9.5)
  // A compact navy enamel casting with weathered nickel crown and
  // diagonal copper inlays. The profile steps down toward the front.
  const base=[[-2.52,.47],[2.52,.47],[3.07,.95],[3.07,3.93],[2.22,5.19],[1.46,5.51],[-1.46,5.51],[-2.22,5.19],[-3.07,3.93],[-3.07,.95]]
  s.plate(steel,0x24353b,base,0,0,-8.47,30.09,.15)
  s.plate(steel,0x577176,[[-2.66,4.72],[-1.93,5.51],[-1.28,5.65],[1.28,5.65],[1.93,5.51],[2.66,4.72],[2.54,4.3],[-2.54,4.3]],0,0,-8.01,26.96,.12)
  s.box(steel,ink,0,5.74,-7.71,2.79,.15,25.34)
  for(let j=0;j<5;j++) s.box(steel,ash,0,5.76,-18.21+j*1.68,2.94,.21,.68,.08)
  s.box(steel,ink,-.56,5.69,-5.4,3.72,.32,8.14,.15)
  s.box(steel,0xad8958,-.62,5.72,-5.36,3.24,.32,7.75,.12)
  for(let j=0;j<3;j++) s.box(polymer,ink,0,5.91,-7.3+j*.77,1.42,.06,.26)
  s.plate(steel,0x1c5a64,[[-23.65,1.13],[-23.65,3.21],[-21.49,4.64],[-15.6,4.64],[-14.9,4.13],[-4.14,4.13],[-2.87,3.81],[-2.03,.93],[-6.14,.93],[-7.15,1.31]],-3.13,0,0,.29,.09,-PI/2)
  // Recessed vitreous enamel with a brass hairline and split stripes.
  s.box(steel,brass,-3.35,1.42,-14.91,.14,.138,15.53)
  s.box(steel,0xb8814e,-3.36,4.04,-9.68,.13,.112,10.58)
  s.box(polymer,0xe6d6ab,-3.53,2.87,-19.67,.13,2.86,.28,0,-.32)
  s.box(steel,0x342c21,-2.06,5.38,-8.07,.34,.16,23.22,0,0,0,.65)
  s.box(steel,0xd8944d,-2.10,5.48,-8.07,.16,.07,22.96,0,0,0,.65)
  s.plate(steel,0x27464e,[[-1.56,.81],[-.27,4.49],[5.16,4.49],[6.35,3.72],[6.35,1.28],[5.28,.81]],-3.19,0,0,.38,.12,-PI/2)
  for(let i=0;i<7;i++) {
    const z=4.66-i*.91
    s.box(polymer,ink,-3.51,2.72,z,.16,3.16,.56,.06,-.33)
    s.box(steel,i%3===0?0xffc376:edge,-3.59,2.72,z-.24,.19,3.12,.16,0,-.33)
  }
  for(let i=0;i<3;i++) {
    s.box(polymer,ink,-3.41,2.86,-22.64+i*1.12,.22,2.33,.79,.1,-.23)
    s.box(steel,brass,-3.53,2.78,-22.64+i*1.12,.12,1.87,.35,.04,-.23)
  }
  const cap=[[-2.34,1.06],[-2.34,3.53],[-1.34,4.84],[1.34,4.84],[2.34,3.53],[2.34,1.06],[1.74,.77],[-1.74,.77]]
  s.plate(steel,0x815939,cap,0,0,6.79,.39,.13)
  s.plate(steel,0x214650,[[-1.89,1.48],[-1.89,3.45],[-1.29,4.41],[1.29,4.41],[1.89,3.45],[1.89,1.48]],0,0,7.03,.21,.12)
  s.drum(steel,ink,0,2.96,7.2,1.45,.42)
  s.disc(steel,0xf5b865,0,2.96,7.45,1.27,24)
  s.drum(steel,black,0,2.96,7.58,.91,.28)
  // The Vale compass rose is part of the moving mesh. Its copper
  // ticks and enameled emblem share the existing batches.
  s.disc(steel,0x2da698,0,2.96,7.77,.81,20)
  s.disc(polymer,ink,0,2.96,7.81,.66,20)
  s.foil(glow,0xb6fff4,0,3.24,7.85,.21,.21,PI/4)
  s.disc(polymer,0x122727,0,2.96,7.51,1.21,24)
  for(let k=0;k<12;k++){
    const a=k*PI/6
    s.lamp(k,1.055*Math.sin(a),2.96+1.055*Math.cos(a),7.57,.235,k%3?.303:.38,-a)
  }
  for(let side of [-1,1]){
    s.foil(glow,0x7ad6bf,.235*side,2.93,7.86,.154,.87,-.55*side)
    s.box(steel,brass,side*2.23,2.34,7.14,.12,1.94,.129)
  }
  for(let side of [-1,1]){
    // Swept gold wings extend the compass over the shoulders.
    for(let i=0;i<4;i++)s.foil(steel,i===3?white:0xffbb64,side*1.79,2.28+i*.41,7.41,.77,.19,side*.32)
    s.foil(steel,brass,side*1.79,4.2,7.19,1.55,.26,-side*.91)
    s.foil(glow,0x74efd1,side*2.62,2.96,6.89,.12,1.29)
    s.box(steel,0xf0ac65,side*2.69,4.47,3.021,.33,.28,6.51,0,0,0,-side*.91)
    s.box(steel,0xf7d098,side*1.96,5.52,2.96,.6,.19,6.64,0,0,0,-side*.41)
    s.box(steel,black,side*2.62,2.4,6.73,.32,2.58,.26,.08)
    screw(s,side*1.64,1.63,7.31,'z',.22)
    b.box(steel,black,side*2.48,-.49,5.44,.87,.99,2.64,.15,.21)
  }
  b.box(polymer,ink,0,-.64,5.85,5.22,1.71,2.31,.48,.17)
  for(let k=0;k<5;k++)b.box(steel,blue,-1.47+k*.72,-.66,7.04,.48,.86,.21,.07,.17)
  s.box(polymer,ink,0,1.17,7.16,1.97,.47,.53,.15)
  for(let j=-1;j<=1;j++)s.foil(glow,0xec944d,j*.54,1.17,7.47,.41,.26)
  s.box(steel,edge,0,.73,6.81,4.36,.13,.23)
  s.box(polymer,orange,-3.49,2.9,-17.46,.18,3.06,.35,0,-.32)
  s.box(polymer,orange,-3.49,2.9,-18.56,.18,3.06,.85,0,-.32)
  screw(s,-3.5,2.8,-4.52,'x',.67)
  screw(s,-3.52,2.61,5.95,'x',.36)
  b.plate(polymer,0x37404b,[[-17.98,-2.96],[-15.28,-1.92],[-6.53,-1.92],[-6.98,-3.12],[-11.31,-4.39],[-16.24,-4.39]],-2.55,0,0,.81,.19,-PI/2)
  b.box(polymer,ink,-3.06,-3.12,-14.21,.25,1.26,5.11,.22)
  for(let j=0;j<4;j++)b.box(steel,ash,-3.28,-3.09,-16.16+j*1.22,.15,1.16,.34)
  b.box(steel,black,-3.09,-.91,-2.71,.99,1.05,6.27,.23)
  for(let j=0;j<5;j++)b.box(steel,ash,-3.64,-1.01,-3.46-j*.41,.16,.83,.14,0,.23)
  posts(s,-21.65,5.37,6.68,1.63)
  decal(anim,'VALE  /  09','▲   GREYHAVEN   –  3309',10.37,2.07,-3.39,2.82,-11.47,-PI/2,'#fff3c7')
  s.bake();return b
}

function shotgun(body,pump,mats) {
  const b=batch(body,mats),p=batch(pump,mats)
  // Cherry veneer, scalloped cast shroud and sewn leather carrier.
  b.plate(steel,0x494847,[[-3.66,-2.11],[-3.66,2.27],[-2.26,4.56],[2.26,4.56],[3.66,2.27],[3.66,-2.11],[2.64,-3.26],[-2.64,-3.26]],0,1,-5.05,23.27,.26)
  b.box(wood,0x7e4326,0,-4.68,8.45,7.42,9.53,26,1.98,.28)
  b.box(fabric,0x352e27,0,-6.19,14.46,7.81,10.02,4.91,1.47,.28)
  for(let i=0;i<2;i++) b.box(fabric,0x836e4b,0,-5.79-i*.62,12.96+i*2.31,7.95,10.18,.85,.41,.28)
  // Brass feather marquetry cut across the walnut grain, with dark
  // backing and a garnet diamond matching the other side of the crest.
  b.inlay(polymer,0x351c18,-3.737,-4.63,8.31,4.64,3.97,-.28)
  for(let side of [-1,1]){
    for(let i=0;i<3;i++){
      const dx=side*(.91-.112*i),dy=.91-i*.47
      b.inlay(steel,i===1?0xf5cf91:brass,-3.76,-4.63+dy*.961-dx*.276,8.31+dx*.961+dy*.276,1.45-.22*i,.213,side*.56-.28)
    }
    b.inlay(steel,brass,-3.76,-4.63+side*1.73,8.31+side*.51,4.04,.09,-.28)
  }
  b.inlay(steel,brass,-3.79,-5.24,8.14,.94,.94,PI/4-.28)
  b.inlay(polymer,0xca4531,-3.82,-5.24,8.14,.63,.63,PI/4-.28)
  b.box(steel,0x394144,0,.9,-6,8.4,9.65,25.25,1.46)
  // A lacquer border, small fretwork lozenges and worn brass at the crest.
  for(const side of [-1,1]){
    b.box(steel,brass,side*2.63,5.79,-6.6,.23,.14,21.4)
    b.box(wood,0xc36731,side*4.18,2.49,-6.6,.22,1.94,21.4)
    // A pair of lacquered walnut cheeks with a fitted brass border.
    b.box(wood,0xe07c3b,side*2.67,2.33,7.05,1.34,4.24,.49,.23)
    b.foil(steel,0xe7ab64,side*2.19,2.29,7.34,.11,3.62)
    b.foil(steel,0xe7ab64,side*3.14,2.29,7.34,.11,3.62)
    for(let i=0;i<5;i++)b.foil(steel,i===2?white:brass,side*2.68,3.69-i*.69,7.36,.39,.39,PI/4)
  }
  b.plate(steel,0x464746,[[-2.66,-1.86],[-3.86,-.64],[-3.86,2.47],[-2.65,4.52],[-1.63,4.92],[1.63,4.92],[2.65,4.52],[3.86,2.47],[3.86,-.64],[2.66,-1.86]],0,.98,6.34,1.22,.21)
  b.box(steel,ink,0,5.27,4.16,5.18,1.74,5.01,.56)
  b.box(steel,0x70604e,0,5.49,4.75,4.88,1.61,3.47,.49)
  b.box(steel,black,0,5.67,4.75,3.77,1.37,2.97,.34)
  for(let j=0;j<6;j++) b.box(steel,ash,0,6.43,3.61+j*.44,3.72,.14,.21)
  b.box(steel,0x4c4542,0,-.55,8.31,2.71,1.67,4.67,.43,.28)
  screw(b,0,.1,9.44,'y',.64)
  for(let side of [-1,1]){
    b.box(steel,brass,side*3.41,2.1,7.17,.22,3.38,.25,.06)
    screw(b,side*3.41,3.25,7.31,'z',.31)
  }
  b.box(steel,black,0,1.3,-6,7.41,9.88,25.5,1.8)
  b.drum(steel,black,0,3.74,-43.36,2.66,51.5)
  b.drum(steel,ash,0,3.77,-18.82,2.86,1.6)
  b.drum(steel,0x394554,0,-1.13,-38.67,2.01,41)
  b.box(steel,ink,0,5.83,-42.67,1.74,1.89,49,.25)
  for(let i=0;i<10;i++) b.box(steel,ash,0,6.83,-21.6-i*4.57,1.82,.3,2.76,.1)
  for(let z of [-54,-51,-48]) b.drum(polymer,0xed9928,0,3.76,z,2.77,1.27)
  b.box(steel,blue,0,1.25,-57,5.94,10.31,2.35,.8)
  screw(b,-3,1.23,-57)
  b.box(steel,black,0,6.21,-8,5.39,1.53,20,.55)
  for(let i=0;i<12;i++) b.box(steel,ash,0,6.95,-16.42+i*1.42,4.99,.39,.77,.08)
  b.box(polymer,ink,0,2,6.48,4.07,5.47,1.47,.5)
  b.box(steel,black,0,1.9,6.37,6.02,4.75,1.18,.36)
  b.box(steel,0x48515b,0,2.31,7.09,3.74,2.17,.33,.13)
  screw(b,-2.55,2.63,7,'z',.35)
  screw(b,2.55,2.63,7,'z',.35)
  // Shield, pinstripes and garnet motif on the Rook's back face.
  b.plate(steel,0xd69852,[[-1.87,3.74],[1.87,3.74],[1.87,1.56],[0,.47],[-1.87,1.56]],0,0,7.25,.23,.1)
  b.plate(polymer,0x802c20,[[-1.7,3.63],[1.7,3.63],[1.7,1.67],[0,.69],[-1.7,1.67]],0,0,7.4,.09,.04)
  b.foil(steel,brass,0,1.32,7.51,.59,.59,PI/4)
  b.foil(glow,0xee6936,0,1.32,7.52,.32,.32,PI/4)
  b.box(steel,brass,0,2.62,7.32,3.38,1.76,.46,.21)
  b.box(polymer,ink,0,2.62,7.55,3.09,1.47,.25,.15)
  decal(body,'ROOK 12','  ───   ✦   ───',2.89,1.22,0,2.56,7.69,0,'#ffcb72')
  b.plate(steel,black,[[-7.62,-1.74],[-8.46,-.79],[-8.46,1.27],[-7.26,1.72],[-4.23,1.72],[-4.23,-1.74]],0,0,-4.9,19.62,.08)
  b.box(steel,black,-4.13,.8,-5,1.69,6.79,20,.74)
  for(let i=0;i<5;i++) {
    const z=3-i*3.89
    b.drum(polymer,[0xb52e22,0xc1492a,0xa6261c,0x9e3222,0xb62c25][i],-5.83,.93,z,1.73,9.57,'y')
    for(let k=0;k<3;k++)b.drum(polymer,0x721411,-5.83,-2.88+k*.34,z,1.74,.13,'y',20,1.74,true)
    for(let k=0;k<2;k++)b.drum(steel,0x8c5726,-5.83,4.5+k*1.42,z,1.77,.13,'y',20,1.77,true)
    for(let k=0;k<7;k++){
      const t=k*PI*2/7
      b.box(polymer,0x996b34,-5.83+1.61*Math.cos(t),6.56,z+1.61*Math.sin(t),.32,.066,.127,0,-t)
    }
    b.drum(steel,brass,-5.83,5.29,z,1.75,2.04,'y')
    b.drum(steel,0xf7cb80,-5.83,6.38,z,1.91,.3,'y')
    b.disc(steel,0x593018,-5.83,6.68,z,.89,20,'y')
    b.disc(steel,edge,-5.83,6.705,z,.72,20,'y')
    b.box(polymer,ink,-6,.35,z,3.89,3.71,3.91,.31)
    b.box(fabric,0x77472c,-6.36,.35,z,4.54,3.81,3.64,.41)
    for(let k=0;k<2;k++)for(let j=0;j<5;j++) b.box(fabric,0xb39164,-8.67,-1.05+k*2.79,z-1.31+j*.66,.14,.16,.47)
    b.drum(steel,brass,-8.68,.36,z,.49,.26,'x',14)
    b.drum(steel,0x663916,-8.82,.36,z,.29,.12,'x',12)
    b.box(polymer,ink,-6.19,.21,z+1.82,4.07,4.18,.19,.06)
    for(let side of [-1,1])b.box(fabric,0xb59969,-8.02,.35+side*1.09,z,.14,.11,3.36)
    b.drum(polymer,0xefe0ba,-5.83,3.45,z,1.75,.25,'y',20,1.75,true)
    b.disc(steel,black,-5.83,6.59,z,1.26,20,'y')
    b.disc(steel,brass,-5.83,6.63,z,1.05,20,'y')
    b.box(polymer,0xf6d59d,-7.55,2.84,z,.16,.35,.46)
  }
  b.box(fabric,ink,0,-5.24,11.15,7.86,9.85,1.86,.93,.27)
  b.box(fabric,0x7e5831,0,-5.23,11.06,7.94,9.96,1.18,.53,.27)
  b.box(steel,0x483524,-6.29,.22,5.11,3.81,3.41,.41,.31)
  screw(b,-6.29,.25,5.42,'z',.72)
  for(let side of [-1,1])b.box(steel,brass,-6.29+1.21*side,.25,5.34,.27,2.16,.19,.08)
  b.box(wood,0xd37734,0,4.86,7.23,4.31,1.94,.41,.18)
  for(let side of [-1,1]){
    for(let j=0;j<3;j++)b.foil(steel,0xffcb78,side*1.07,4.52+j*.33,7.49,1.47,.119,side*.23)
    b.foil(steel,brass,side*.25,4.82,7.51,.14,.89,-side*.61)
  }
  b.foil(steel,white,0,5.18,7.53,.35,.35,PI/4)
  // Six recessed lanterns in two brass-framed banks.
  for(const side of [-1,1]){
    b.box(steel,0x985731,side*2.53,2.64,7.21,.97,2.72,.4,.16)
    b.foil(polymer,ink,side*2.53,2.64,7.44,.74,2.46)
    for(let i=0;i<3;i++)b.lamp(2*i+(side>0?1:0),side*2.53,1.92+i*.72,7.46,.49,.41,side*.18)
    screw(b,side*2.54,1.04,7.11,'z',.24)
  }
  for(let j=0;j<3;j++) b.drum(steel,j===1?brass:blue,0,3.72,-65.76+j*1.51,2.91,1.18)
  p.box(wood,0xb1693a,0,-.93,-32,8,9.33,22,1.64)
  for(let i=0;i<12;i++)p.box(wood,0x894420,0,-1.19,-23.31-i*1.6,8.62,9.25,.96,.44)
  p.box(steel,black,0,-.87,-42.82,8.47,9.67,1.03,.45)
  posts(b,-65.12,1.15,8.05,1.74)
  p.bake();return b
}
function carbine(body,mag,mats) {
  const b=batch(body,mats),m=batch(mag,mats)
  b.box(polymer,ink,0,-6.32,.81,5,12.6,6.7,1,-.2)
  b.box(polymer,black,0,-.35,15.54,7.89,10.52,24,1.4)
  // Stepped ceramic guard and a faded hazard stripe across the binding.
  // The marks remain legible when the player rolls the model into light.
  b.plate(polymer,0x324039,[[8.32,2.96],[10.34,4.45],[23.36,4.45],[25.76,1.19],[25.76,-3.72],[14.74,-3.72],[9.21,-1.26]],-4.01,0,0,.28,.1,-PI/2)
  b.inlay(steel,0x8a946f,-4.27,2.92,16.75,13.38,.26)
  b.inlay(polymer,0x151b1b,-4.27,.63,16.67,11.95,3.94)
  for(let k=0;k<7;k++){
    b.inlay(steel,0x627068,-4.31,.63,11.93+1.56*k,.94,3.19,-.27)
    b.inlay(steel,0xaab29a,-4.34,1.63,12.17+1.56*k,.75,.16,-.27)
  }
  b.box(fabric,0x946131,0,-.12,19.91,8.72,11.36,3.12,.44,-.16)
  b.inlay(fabric,0x262823,-4.395,.32,19.99,2.48,8.77,-.16)
  for(let i=0;i<4;i++)b.inlay(polymer,i===3?white:orange,-4.43,.49+i*.84,20.01+i*.14,1.6,.37,.12)
  b.inlay(steel,brass,-4.43,-2.27,19.58,1.47,.21,-.16)
  b.drum(steel,ash,0,2.34,12,3.8,22)
  for(let i=0;i<4;i++) b.drum(polymer,ink,0,2.34,11+i*2.86,3.97,1)
  b.box(steel,0x5a6459,0,.34,-5.88,8.69,11.66,28.32,1.07)
  b.box(polymer,ink,0,3.29,-6,9.07,6.65,29,.89)
  b.box(steel,sage,0,3.85,-6,9.18,5.65,28.37,.94)
  b.box(steel,black,0,4.36,-6,7.54,6.49,29.21,.78)
  b.box(steel,ash,0,4.43,8.74,12,1.89,2.57,.5)
  b.box(polymer,black,0,4.47,9.49,10.46,1.69,2.74,.27)
  b.box(steel,ink,-4.55,3.36,-9.6,.26,2.91,16.46,.09)
  b.box(steel,edge,-4.74,3.44,-7.36,.27,2.24,11.52,.12)
  for(let i=0;i<8;i++) b.box(polymer,ink,-4.9,3.44,-5.46-i*.95,.17,2.11,.47,0,.3)
  screw(b,-4.56,3.48,4)
  screw(b,-4.41,-2.35,-5)
  b.drum(steel,ink,-4.44,-1,1.42,1.56,.76,'x')
  b.box(steel,ash,-5.17,-.73,.21,1.24,1,4.31,.42,.31)
  b.drum(glow,orange,-5.86,-.45,-.91,.32,.18,'x')
  b.box(steel,black,0,-4.81,-14.16,8.97,4.44,12.64,.51,-.08)
  m.box(polymer,blue,0,-12.11,-15.25,7.07,18.76,11.36,.85,.15)
  for(let i=0;i<4;i++)m.box(polymer,ink,-3.51,-12.19,-11.39-2.36*i,.64,16,1.15,.2,.15)
  m.box(fabric,orange,0,-14.23,-15.59,7.84,2.39,12,.27,.15)
  b.drum(steel,black,0,2.41,-39,2.46,41)
  b.box(steel,0x5e695f,0,2.24,-33.37,8.27,9.22,26.23,1.46)
  b.box(steel,black,0,6.74,-19.1,5.22,1.72,55,.42)
  b.box(steel,ink,-4.07,1.86,-34.27,.43,3.74,21.38,.14)
  for(let i=0;i<8;i++){
    let z=-24.5-2.73*i
    b.box(steel,ash,-4.36,1.86,z,.72,4.45,1.13,.16)
    b.box(polymer,ink,-3.04,6.07,z,1.39,.12,1.65,0,0,0,.79)
  }
  for(let i=0;i<30;i++) b.box(steel,0x515961,0,7.68,7.1-i*1.8,5.73,1,1.03,.19)
  b.drum(steel,ash,0,2.41,-55.4,2.94,8.53)
  for(let i=0;i<5;i++) b.drum(steel,ink,0,2.41,-52.56-i*1.41,3.09,.91)
  b.box(fabric,0xf29531,0,2.24,-23.77,9.29,9.64,3.15,.54,-.05)
  b.box(fabric,ink,0,2.24,-24.14,9.39,9.77,.75,.45,-.05)
  b.box(steel,black,0,5.19,-46.56,6.54,8.24,2.42,.63)
  b.box(steel,ash,0,9.12,-46.56,1.22,3.8,1.66,.22)
  b.box(polymer,black,0,8.84,-8.47,9.17,2.97,11.59,.45)
  b.box(steel,blue,0,10.27,-8.47,10.33,1.03,10.73,.36)
  for(let side of [-1,1]){
    b.box(steel,blue,side*4.52,14.03,-8.9,1.15,8.5,6.95,.45)
    b.box(polymer,ink,side*4.52,14.03,-8.9,1.37,7.62,5.97,.45)
    b.box(steel,black,side*3.73,17.91,-8.9,1.19,3.22,6.95,.34,0,0,side*.78)
    b.box(steel,ash,side*4.52,13.64,-5.33,1.17,6.69,.53,.21)
  }
  b.box(steel,blue,0,18.67,-8.9,6.89,1.32,6.95,.42)
  b.box(steel,ink,0,10.62,-4.11,7.34,2.58,4.39,.47)
  b.drum(steel,black,-5.68,12.74,-9.38,2.23,2.87,'x')
  b.drum(steel,ash,-7.13,12.74,-9.38,1.93,.47,'x')
  screw(b,-4.67,8.96,-5.66,'x',.83)
  for(let side of [-1,1]){
    b.box(polymer,black,side*4.49,4.45,10.14,2.59,1.79,1.98,.21)
    for(let j=0;j<5;j++)b.box(steel,blue,side*(3.51+j*.5),4.43,11.14,.22,1.42,.24,.06)
    screw(b,side*2.54,4.54,11.01,'z',.51)
  }
  // Field-repaired ceramic green body, matte prism hood and numbered mount.
  b.plate(steel,0x333d38,[[-3.02,.51],[-4.11,1.61],[-4.11,4.65],[-2.33,6.97],[2.33,6.97],[4.11,4.65],[4.11,1.61],[3.02,.51]],0,.51,6.41,4.37,.27)
  b.plate(steel,0x515945,[[-18.12,-1.04],[-18.12,1.67],[-14.07,2.21],[-7.68,2.21],[-5,1.33],[-1.72,1.33],[1.11,-1.48],[.72,-3.07],[-15.83,-3.07]],-4.25,-.24,0,.51,.14,-PI/2)
  b.plate(steel,0x616b57,[[-19.68,5.31],[-18.66,6.62],[3.3,6.62],[5.14,5.75],[6.76,5.75],[8.53,4.79],[7.56,3.79],[4.4,3.79],[2.86,4.98],[-14,4.98]],-4.49,.11,0,.46,.11,-PI/2)
  b.box(steel,ink,-4.86,5.79,-7.14,.24,.73,15.22,.11)
  b.box(steel,0x797c68,-5.04,5.81,-7.18,.14,.42,14.81,.04)
  for(let i=0;i<3;i++)b.box(steel,black,-5.16,5.81,-14.31+i*.63,.12,.41,.24,0,.27)
  b.box(polymer,black,-4.99,3.44,-8.41,.24,2.13,9.44,.26)
  for(let i=0;i<9;i++) b.box(steel,blue,-5.19,3.42,-5.02-i*.89,.27,1.71,.49,.13,0,0,0)
  for(let k=0;k<5;k++) b.box(polymer,ink,-4.67,-1.07,-8.87+k*.77,.36,1.43,.34,.09,.31)
  b.box(steel,0x4c5242,-4.61,-2.51,-.31,.69,.78,5.92,.24)
  screw(b,-4.96,-2.39,-2.19,'x',.44)
  screw(b,-4.74,-1.53,-11.01,'x',.47)
  b.drum(steel,ink,-4.87,4.76,4.45,.88,.33,'x',18)
  screw(b,-5.12,4.76,4.45,'x',.66)
  b.box(polymer,orange,-4.96,3.39,1.56,.22,3.86,1.19,.07,.22)
  b.box(polymer,orange,-4.96,3.39,.54,.22,3.86,.34,.04,.22)
  for(let i=0;i<5;i++)b.box(steel,black,0,8.17,7.12-i*1.81,1.87,.072,.91)
  for(let side of [-1,1]){
    b.box(steel,black,side*4.63,14.41,-9.05,1.31,7.59,8.12,.32)
    b.box(steel,0x566052,side*4.63,14.41,-9.05,1.52,7.22,7.26,.27)
    b.box(steel,ink,side*4.57,13.73,-4.76,1.42,6.39,.51,.23)
    b.box(steel,0x7d887c,side*4.57,13.94,-4.48,.89,3.95,.28,.14)
    for(let i=0;i<4;i++)b.box(steel,black,side*4.57,12.92+i*.61,-4.31,.76,.31,.14,.057)
    b.box(steel,ink,side*4.15,17.95,-8.92,1.17,3.42,8.28,.35,0,0,side*.79)
    for(let j=0;j<2;j++)screw(b,side*4.57,11.41+j*5.16,-4.39,'z',.49)
    b.box(steel,ash,side*3.43,18.08,-4.95,.46,2.31,.51,.13,0,0,side*.78)
    b.box(steel,black,side*4.05,10.36,-4.37,1.58,2.87,4.51,.33)
    screw(b,side*4.05,10.41,-2.06,'z',.58)
  }
  b.box(steel,0x505c49,0,19.13,-8.94,6.67,1.61,8.19,.44)
  // Framed ceramic inset, warm indexing marks and matte fabric binding.
  for(const side of [-1,1]){
    // Milk-glass shoulders, black gasket and ember status strips.
    b.box(polymer,0xe8d4a1,side*3.87,18.12,-7.89,.81,2.88,6.77,.17,0,0,side*.78)
    b.foil(steel,ink,side*3.87,18.12,-4.44,.43,2.16,side*.78)
    b.foil(glow,0xff9633,side*3.87,18.12,-4.41,.19,1.71,side*.78)
    b.foil(steel,0xd1ae69,side*5.04,14,-4.41,.12,3.18)
    b.foil(glow,0x76c6ab,side*4.05,11.36,-2.03,.69,.15)
    b.box(fabric,0x966342,side*4.73,1.48,-11.26,.24,1.63,11.87)
    for(let i=0;i<3;i++)b.box(polymer,0xe2b86a,side*4.62,15.09-i*.47,-4.2,.51,.18,.12)
  }
  b.box(steel,ink,0,19.21,-4.79,4.11,.71,.36,.15)
  for(let j=-2;j<=2;j++)b.foil(j===0?glow:steel,j===0?0xff8a2d:white,j*.63,19.22,-4.56,.39,.27,-.31)
  b.box(steel,0x9b4a21,0,19.15,-5.81,6.63,1.66,.52,.14)
  b.foil(steel,brass,0,18.68,-4.73,4.97,.13)
  b.box(polymer,0xdac89e,-5.43,12.38,-8.78,.21,4.07,6.93,.08)
  b.box(steel,orange,-5.44,15.27,-9.17,.21,.49,6.23)
  b.drum(steel,ink,-7.04,12.74,-9.38,2.67,.43,'x',24)
  b.drum(steel,0x5a6659,-7.38,12.74,-9.38,2.16,.54,'x',24)
  b.drum(steel,black,-7.74,12.74,-9.38,1.78,.31,'x',20)
  b.drum(steel,ash,-7.96,12.74,-9.38,1.4,.15,'x',16)
  b.box(steel,ink,-8.08,12.74,-9.38,.19,.47,2.15,.09,-.65)
  for(let j=0;j<22;j++){
    const a=PI*j/11
    b.box(steel,0x6a7369,-6.11,12.74+2.34*Math.cos(a),-9.38+2.34*Math.sin(a),1.61,.48,.37,0,a)
  }
  b.box(steel,0x313c42,0,6.44,9.06,4.61,1.81,1.84,.51)
  for(let i=0;i<3;i++)b.box(steel,0x697074,-1.21+1.21*i,6.44,10.02,.74,.82,.26,.09)
  b.box(steel,black,0,4.64,10.27,4.06,2.47,1.84,.32)
  b.box(polymer,orange,0,4.89,11.2,1.89,.38,.19)
  // A ceramic bezel and a smoked window just under the lens.
  b.box(steel,0x997044,1.76,10.64,-1.88,2.61,2.05,.16,.08)
  b.foil(polymer,0x0a1a18,1.76,10.64,-1.74,2.38,1.87)
  panel(b)
  b.drum(steel,black,-4.52,-2.36,-17.84,.83,.5,'x')

  const glassMap=paint(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w*.51,h)
    for(const [t,col] of [[0,'#93e5f6cb'],[.26,'#4284a886'],[.35,'#9ae4f36b'],[.37,'#4d98a458'],[.55,'#174a4e39'],[1,'#9977456b']])g.addColorStop(t,col)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    const sheen=c.createRadialGradient(128,128,42,128,128,162)
    sheen.addColorStop(0,'#33778a00')
    sheen.addColorStop(.75,'#62cfdf22')
    sheen.addColorStop(.93,'#71ddf4a0')
    sheen.addColorStop(1,'#ffb968dd')
    c.fillStyle=sheen;c.fillRect(0,0,w,h)
    for(let j=0;j<313;j++){
      c.fillStyle='#d5edff59';c.fillRect(w*rnd(),h*rnd(),rnd()*3,rnd()*1.44)
    }
  })
  const glass=new T.Mesh(new T.PlaneGeometry(8.13,6.81),
    prism(glassMap))
  body.add(glass);glass.position.set(0,14.48,-9.2)
  decal(body,'NYX  //  4','  01442B  +  0630',6.58,2.47,-4.74,-1.44,-14.82)
  decal(body,'NYX 4','─   PRISM   ─',2.22,1.33,-.84,10.71,-1.8,0)
  b.box(steel,ink,-5.44,16.63,-9.31,.19,1.69,5.41,.1)
  decal(body,'P 14','| ||| | ||',4.06,1.49,-5.74,16.69,-9.31)
  for(let i=0;i<2;i++)b.box(polymer,orange,-2.92+i*.4,10.61,-1.87,.23,1.03,.13,0,0,0,-.29)
  m.bake();return b
}

// Continuous sleeve profile along the wrist-to-elbow axis. Each ring has
// independent slant so the wrinkles gather asymmetrically at the cuff.
function sleeve(b,from,to,left){
  const dir=to.clone().sub(from), len=dir.length()
  const q=new T.Quaternion().setFromUnitVectors(vec(0,0,1),dir.normalize())
  const rot=new T.Euler().setFromQuaternion(q)
  const place=(geo,c,type=fabric)=>{
    b.piece(geo,type,c,from.x,from.y,from.z,rot.x,rot.y,rot.z,1.53,len/28)
  }
  shell(place,len,left)
  function band(z,r,d,c,t=polymer){
    const band=new T.CylinderGeometry(r,r,d,28,1,d<.5).rotateX(PI/2).translate(0,0,z)
    place(band,c,t)
  }
  band(3.64,5.57,3.7,ink)
  band(3.64,5.68,2.98,0x494639,fabric)
  for(let z of [2.47,4.84])band(z,5.76,.15,0xb69366,fabric)
  band(7.38,6.73,1.1,0x302f29,fabric)
  // Flat embroidery follows the webbing and disappears at lower resolution.
  const staples=[]
  for(let i=0;i<17;i++){
    const a=.3+i*.16
    for(const z of [2.83,4.52]){
      staples.push(new T.PlaneGeometry(.54,.19).rotateX(PI*.5)
        .rotateZ(a+PI*.5).translate(5.732*Math.cos(a),5.732*Math.sin(a),z))
    }
  }
  const thread=mergeGeometries(staples)
  thread.userData.microThread=true
  place(thread,0xd2ac72)
  place(new RoundedBoxGeometry(4.73,1.41,3.62,1,.41).translate(0,5.57,3.61),0x252626,polymer)
  for(let i=0;i<5;i++)place(new T.BoxGeometry(.43,.28,2.41).translate(-1.45+i*.77,6.29,3.61),i===0?0xdd7b28:0x555146,polymer)
  if(left) {
    band(11.8,7.07,4.16,ink,fabric)
    for(const z of [9.85,13.64])band(z,7.24,.19,ink,fabric)
    place(new RoundedBoxGeometry(5.8,2.3,5.6,1,.81).translate(0,6.93,11.9),black)
    place(new RoundedBoxGeometry(4.26,.5,3.58,1,.33).translate(0,8.01,11.9),ink,steel)
    for(let side of [-1,1]){
      place(new RoundedBoxGeometry(.71,1.49,4.31,1,.18).translate(side*2.92,7.13,11.92),blue,steel)
      for(let i=0;i<3;i++)place(new T.BoxGeometry(.58,.16,.59).translate(side*2.94,7.83,10.68+i*1.22),0x9a9685,steel)
      for(let z of [9.75,14.08])place(new T.CylinderGeometry(.24,.24,.26,8).translate(side*2.27,8.07,z),ash,steel)
    }
    place(new T.BoxGeometry(3.77,.21,.28).translate(0,8.26,13.39),0x77736b,steel)
    watchFace(place)
  }
}

function hand(parent,mats,left,index,b=batch(parent,mats)) {
  const tight=index===0
  const tan=0xa7895b, dark=0x383632, suede=0x876447
  const digit=(points,r,back)=>finger(b,points,r,back||(!left?[1,0,0]:tight?[-1,0,0]:[0,-1,0]))
  if(!left) {
    sleeve(b,vec(4,-8.6,7.94),vec(29,-22,61),false)
    b.pad(fabric,suede,3.46,-7.71,3.16,3.64,5.63,7.1,.05,-.13,-.21)
    b.pad(fabric,tan,1.87,-6.64,6.1,3.99,3.82,2.95,-.15,.16)
    b.pad(fabric,dark,.45,-6,4,4.68,4.61,3.58,-.15,.16)
    for(let i=0;i<3;i++)digit([[4,-5.88-2.24*i,-1+i*.47],[3,-6.21-2.24*i,-4+i*.58],[.24,-6.21-2.24*i,-4.55+i*.59],[-2,-6.21-2.24*i,-2.6+i*.7]],1.18)
    digit([[4.22,-4.15,-1],[4.44,-3.87,-4.64],[2.42,-4.12,-6.04],[.63,-4.12,-6.86]],1.19)
    digit([[.47,-4.42,5.66],[-2.63,-4.67,4.49],[-3.84,-4.29,1.47],[-3.67,-4.16,-1.63]],1.59,[0,1,0])
    b.box(polymer,dark,1.62,-6.64,8.31,6.7,4.23,1.66,.71,.18,-.23,-.34)
    for(let j=0;j<3;j++)b.box(polymer,j===0?0x9b6a3d:0x5b4b38,1.89,-5.51-j*1.12,9.32,4.26,.71,.71,.31,.13,-.24,-.34)
    b.box(polymer,dark,5.54,-7.74,2.25,2.97,8.56,7,.99,-.19,-.26,-.21)
  } else if(tight) {
    sleeve(b,vec(-5.13,-11.18,4.32),vec(-37,-26,51),true)
    b.pad(fabric,suede,-4.76,-8.38,-.51,3.76,5.48,7,-.4,-.12,.41)
    b.pad(fabric,dark,-4.79,-8.38,2.21,3.53,4.79,4.9,-.7,.43,.38)
    for(let i=0;i<4;i++) {
      let y=-5.74-i*2.03,z=-5.76+i*.58
      digit([[-5.51,y,z+4],[-4.87,y,z],[-1.25,y,z-1.15],[1.84,y,z-.71]],1.19)
      b.pad(polymer,dark,-7.12,y+.19,z+1.21,1.31,1.16,2.31,.02,.21)
    }
    digit([[-5.63,-6.74,.35],[-5.89,-4.55,-2.74],[-5.36,-3.58,-5.6],[-4.34,-3.58,-8.04]],1.47,[-.5,1,0])
    b.pad(fabric,0x544537,-6.44,-4.42,-3.26,1.27,1.13,2.04,.28,.15)
    b.pad(fabric,dark,-5.93,-5.91,1.16,2.61,2.48,3.91,.65,-.16,.38)
    b.pad(fabric,dark,-6.73,-5.92,1.28,2.42,2.41,3.37,.55,-.15,.38)
    b.box(polymer,0x2c302e,-6.64,-4.71,3.21,3.62,1.48,3.57,.55,.69,-.11,.38)
    // Ridged leather knuckle panel and a narrow reflective border.
    for(let side of [-1,1]){
      b.box(fabric,0xceb074,-6.96+side*1.47,-4.04+.42*side,3.71,.132,.29,2.91,0,.69,-.11,.38)
      b.box(fabric,0xab7249,-7.77+.31*side,-6.29,5.43,.173,.35,1.89,0,.9,.11,.35)
    }
    for(let i=0;i<4;i++)b.box(polymer,i===0?0xc48b50:0x74644c,-6.89-i*.05,-3.37-i*.49,2.74+i*.61,2.62,.26,.38,.11,.69,-.11,.38)
    b.box(polymer,orange,-7.06,-5.61,5.42,1.53,.26,.37,.08,.69,-.11,.38)
    b.box(polymer,dark,-7.82,-8.35,.1,1.21,6.9,5.73,.63,-.23,-.23,.38)
    for(let j=0;j<4;j++){
      b.box(polymer,dark,-6.71-j*.46,-7.34-j*.77,4.36,5.23,.68,1.16,.31,.02,-.13,-.59)
      b.box(fabric,tan,-6.71-j*.46,-7.34-j*.77,4.89,3.15,.29,.46,.09,.02,-.13,-.59)
    }
  } else {
    const z=index===1?-33:-36.5
    const y=index===1?-1.63:1.21
    sleeve(b,vec(-5.86,y-8.09,z+6.24),vec(-35,-29,z+69),true)
    b.pad(fabric,suede,-3.55,y-5.21,z+1.6,4.86,3.67,7.55,.32,-.11,.71)
    b.pad(fabric,dark,-5.39,y-3.94,z+1.87,2.81,4.67,6.5,.41,-.18,.28)
    for(let i=0;i<4;i++){
      const dz=z-4.37+i*2.41
      digit([[-4.04,y-5.7,dz],[.6,y-6.25,dz],[4.86,y-4.53,dz],[5.19,y-1.27,dz]],1.38)
      b.pad(polymer,dark,-7.53,y-4.3,dz+.44,1.54,2.79,1.4,.18,.14,.48)
    }
    digit([[-6.45,y-4.58,z+4],[-6.66,y-.7,z+.4],[-5.7,y+1.31,z-3.83],[-4.99,y+2.06,z-6.61]],1.76,[-.6,1,0])
    b.pad(fabric,tan,-7.37,y+.15,z-.88,1.4,1.64,3.45,.42,-.09)
    b.pad(polymer,dark,-6.05,y+1.95,z-4.64,1.54,1.56,2.85,.37,-.14)
    b.box(polymer,0x3d3b32,-7.83,y-3.77,z+3.81,2.41,4.86,6.41,.93,.28,-.14,.51)
    for(let i=0;i<4;i++)b.box(polymer,i===0?0xd39a57:0x8c7454,-8.87,y-2.07-i*.64,z+2.23+i*1.17,1.26,.57,.84,.19,.27,-.13,.51)
    b.box(polymer,dark,-7.64,y-5.62,z+4.15,2,5.26,6.14,.96,.52,-.08,.61)
  }
  b.bake()
}

function fireball(root) {
  // Two additive layers, an irregular core and thin hot streaks. Draw once
  // to local textures and rotate them independently on each pulse.
  const map=paint(256,256,(g,w)=>{
    g.translate(128,128)
    function glow(x,y,r,color){
      const p=g.createRadialGradient(x,y,0,x,y,r)
      p.addColorStop(0,color);p.addColorStop(1,'#ff811000')
      g.fillStyle=p;g.fillRect(x-r,y-r,2*r,2*r)
    }
    glow(0,0,128,'#ff751346')
    g.globalCompositeOperation='lighter'
    for(let i=0;i<13;i++){
      g.rotate(2*PI/13+.21*rnd())
      const length=32+80*rnd(),wide=7+12*rnd()
      for(let j=0;j<16;j++){
        const f=rnd()
        glow((rnd()-.5)*wide,f*length,(1-f)*wide+3,'#ff921b5e')
      }
    }
    glow(0,0,64,'#ffd267')
    glow(0,0,45,'#fff')
  })
  const sparks=paint(256,256,g=>{
    g.translate(128,128)
    for(let i=0;i<56;i++){
      g.rotate(PI*(.31+rnd()))
      const y=28+rnd()*88
      g.beginPath();g.moveTo(-.45,y);g.lineTo(0,y-(2+18*rnd()));g.lineTo(1,y)
      g.fillStyle=rnd()<.5?'#ffd779':'#ff830e'
      g.fill()
    }
  })
  const ion=paint(256,256,c=>{
    c.translate(128,128)
    const corona=c.createRadialGradient(0,0,0,0,0,116)
    for(const [t,col] of [[0,'#fff'],[.16,'#efffff'],[.24,'#adf4ffcd'],[.36,'#469bff44'],[.47,'#479afa24'],[.49,'#72d3ff88'],[.51,'#5285ff22'],[1,'#3e91fd00']])corona.addColorStop(t,col)
    c.fillStyle=corona;c.fillRect(-128,-128,256,256)
    c.globalCompositeOperation='lighter'
    for(let n=0;n<17;n++){
      c.rotate(.29+rnd()*.18);c.beginPath();c.moveTo(3,0)
      const length=43+74*rnd()
      for(let j=1;j<9;j++)c.lineTo(length*j/8,(rnd()-.5)*23)
      c.strokeStyle='#459cff80';c.lineWidth=4;c.stroke()
      c.strokeStyle='#d4ffff';c.lineWidth=1.3;c.stroke()
    }
  })
  const layers=[map,sparks].map(map=>{
    const material=new T.SpriteMaterial({map,depthWrite:false,blending:T.AdditiveBlending,transparent:true,toneMapped:false})
    const sprite=new T.Sprite(material);root.add(sprite)
    return sprite
  })
  let radius=0,rotation=0
  return (event,age,index,y,z,aim,energy)=>{
    if(event){
      radius=(.89+.29*rnd())*[26,50,34,29,51,42][index]*(1-aim*.36)*energy
      rotation=rnd()*PI*2
      layers[0].material.map=index===5?ion:map
    }
    for(let i=0;i<2;i++){
      const f=layers[i], progress=age/(i?.105:motion[index].flash)
      f.visible=progress<1
      if(!f.visible)continue
      f.position.set(0,y,z-(i?3:1))
      f.material.rotation=rotation+(i?1.12+progress*.18:-progress*.27)
      f.material.opacity=clamp((1-progress)*1.51)*(1-aim*.19)
      if(index===5)f.material.color.setRGB(.82,1.64,3.5)
      else if(index===3)f.material.color.setRGB(.72,3.53,4.43)
      else f.material.color.setScalar(i?2.65:3.25)
      f.scale.setScalar(radius*(i?1.41+progress*1.31:1.04-progress*progress*.67))
    }
  }
}

function casing(parent,mats,index){
  const g=group(parent),b=batch(g,mats)
  const r=[.67,1.36,.64,.8,.94][index],d=[2.45,6.51,4.48,2.6,5.5][index]
  b.drum(index===1?polymer:steel,[0xf5b850,0xb52b20,0xf5b850,0x60dabd,0xcc794d][index],0,0,0,r,d,'z',16)
  b.drum(steel,0xffc770,0,0,d*.42,r*1.04,.16*d,'z',16)
  b.drum(steel,0x835532,0,0,d*.5,r*.94,.16,'z',16)
  b.drum(steel,0xffd380,0,0,d*.5+.09,r*1.11,.15,'z',16)
  b.drum(steel,0xc59055,0,0,d*.5+.2,r*.57,.10,'z',12)
  b.drum(steel,ink,0,0,-d*.5,r*.87,.04,'z',12)
  if(index===1)b.drum(polymer,0xffca72,0,0,-1.97,r+.01,.27)
  b.bake()
  return g
}

function effects(camera,mats){
  const vapor=paint(256,256,(c,w,h)=>{
    for(let i=0;i<120;i++){
      const a=rnd()*PI*2,r=rnd()*74
      const x=128+Math.cos(a)*r,y=128+Math.sin(a)*r
      const p=c.createRadialGradient(x,y,0,x,y,6+rnd()*46)
      p.addColorStop(0,'#dce2ed4e');p.addColorStop(.64,'#a7bcce10');p.addColorStop(1,'#aabacb00')
      c.fillStyle=p;c.fillRect(x-52,y-52,104,104)
    }
  })
  const templates=group(camera)
  templates.visible=false
  const types=[0,1,2,3,4].map(index=>casing(templates,mats,index))
  const pool=Array.from({length:8},()=>{
    const shell=group(camera)
    for(const type of types)shell.add(type.clone())
    const smoke=[0,1].map(()=>{
      const cloud=new T.Sprite(new T.SpriteMaterial({map:vapor,depthWrite:false,transparent:true}))
      camera.add(cloud)
      cloud.visible=false
      return cloud
    })
    shell.visible=false
    return {shell,smoke,t:2,ejected:false,origin:vec(),start:vec(),offset:vec()}
  })
  let next=0
  function emit(muzzle,i){
    const f=pool[next++%pool.length]
    f.t=0; f.i=i; f.ejected=false
    f.start.copy(muzzle)
    f.offset.set(0,0,0)
    f.shell.children.forEach((item,id)=>item.visible=i===id)
    f.shell.scale.setScalar([.0118,.011,.0115,.0116,.012,.01][i])
    f.sideSpeed=1.01+.47*rnd()
    f.lift=1.33+.42*rnd()
    f.turn=27+rnd()*17
    f.angle=rnd()*6.28
  }
  function tick(dt,root,index,dx,dy){
    for(const f of pool){
      if(f.t>=.88)continue
      f.t+=dt
      const t=f.t, a=t-(f.i===1?.32:0)
      f.offset.x-=dx*.00126
      f.offset.y+=dy*.00126
      for(let n=0;n<2;n++){
        const cloud=f.smoke[n]
        const u=(t-n*.054)/(n?.71:.45)
        cloud.visible=u>=0&&u<1
        if(!cloud.visible)continue
        cloud.material.rotation=f.angle+u*(n?1.42:-1.06)
        cloud.material.opacity=(1-u)**1.53*(n?.28:.42)*[.86,1.48,.7,.51,1.18,.55][f.i]
        cloud.material.color.set(f.i===5?0x4fe6ff:f.i===3?0xaeffe5:0xffffff).multiplyScalar(u<.18?1+2.5*(1-u/.18):1)
        cloud.scale.setScalar((.07+.41*Math.sqrt(u))*[.79,1.21,.84,.75,1.14,.87][f.i])
        cloud.position.copy(f.start).add(f.offset)
        cloud.position.x+=u*(Math.sin(f.angle+3*u)*.05-.095)
        cloud.position.y+=u*(n?.39:.23)
        cloud.position.z-=Math.sqrt(u)*(n?.065:.33)
      }
      f.shell.visible=f.i!==5&&a>=0&&a<.41
      if(!f.shell.visible)continue
      if(!f.ejected){
        if(index!==f.i){f.shell.visible=false;continue}
        f.ejected=true
        f.origin.set(f.i===0?3:4.6,4,f.i===0?-5:-9).applyMatrix4(root.matrix).sub(f.offset)
      }
      f.shell.position.copy(f.origin).add(f.offset)
      f.shell.position.x+=a*f.sideSpeed
      f.shell.position.z+=a*.22
      f.shell.position.y+=a*(f.lift-a*5.28)
      f.shell.rotation.set(a*f.turn,.4+a*18,a*23+f.angle)
    }
  }
  function clear(){
    for(const f of pool){
      f.t=2;f.shell.visible=false
      f.smoke.forEach(s=>s.visible=false)
    }
  }
  return {emit,tick,clear}
}

const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const beat=(t,a,b,c,d=b)=>ease(t,a,b)*(1-ease(t,d,c))
const pose=[
  [13.5,-11.5,-39,.132,.016,6.68,2.45,-24.63],
  [17.2,-14.15,-34.4,.136,.009,8.05,3.74,-69.8],
  [18.3,-18.14,-34.31,.149,.028,14.63,2.41,-60.4],
  kitePose,atlasPose,lumenPose
]

// Coverage changes during draws, reloads and other large motions. Build a
// reusable index stream for the actual eye and clip planes in object space.
// This also handles the other hand moving independently of the rigid prop.
function viewRanges(g){
  const positions=g.attributes.position
  const index=g.index,source=index.array.slice()
  // Draw the ends closest to the camera first, so early depth rejection
  // skips texture lookups on the trim hidden behind them. Keep neighbors
  // together in coarse slices to retain vertex reuse during motion.
  const depth=new Int16Array(source.length/3)
  for(let j=0,i=0;j<depth.length;j++,i+=3){
    depth[j]=Math.floor((positions.getZ(source[i])+positions.getZ(source[i+1])+positions.getZ(source[i+2]))*.66)
  }
  const order=Array.from(depth.keys()).sort((i,j)=>depth[j]-depth[i])
  let dst=0
  for(const t of order){
    for(let j=0;j<3;j++)source[dst++]=index.array[3*t+j]
  }
  index.setUsage(T.DynamicDrawUsage)
  const a=vec(),b=vec(),c=vec(),n=vec(),center=vec()
  // Store a bounding sphere and a face plane per triangle.
  const faces=new Float32Array(source.length/3*8)
  for(let i=0,k=0;i<source.length;i+=3,k+=8){
    a.fromBufferAttribute(positions,source[i])
    b.fromBufferAttribute(positions,source[i+1])
    c.fromBufferAttribute(positions,source[i+2])
    center.copy(a).add(b).add(c).multiplyScalar(1/3)
    center.toArray(faces,k)
    faces[k+3]=Math.sqrt(Math.max(center.distanceToSquared(a),center.distanceToSquared(b),center.distanceToSquared(c)))
    n.crossVectors(b.sub(a),c.sub(a)).normalize()
    n.toArray(faces,k+4)
    faces[k+7]=n.dot(a)
  }

  const local=new T.Matrix4(),eye=vec(),origin=vec(Infinity,0,0)
  const bottom=vec(),left=vec(),right=vec()
  const margin=.82,turn=.016
  return function(renderer,scene,camera,geometry){
    if(geometry!==g)return
    local.copy(this.matrixWorld).invert().multiply(camera.matrixWorld)
    eye.setFromMatrixPosition(local)
    const m=camera.projectionMatrix.elements
    a.set(0,m[5],-1).transformDirection(local)
    b.set(m[0],0,-1).transformDirection(local)
    c.set(-m[0],0,-1).transformDirection(local)
    if(eye.distanceToSquared(origin)<margin*margin && a.distanceToSquared(bottom)<turn*turn &&
       b.distanceToSquared(left)<turn*turn && c.distanceToSquared(right)<turn*turn)return
    origin.copy(eye);bottom.copy(a);left.copy(b);right.copy(c)
    const dest=index.array
    let count=0
    for(let i=0,k=0;i<source.length;i+=3,k+=8){
      if(faces[k+4]*eye.x+faces[k+5]*eye.y+faces[k+6]*eye.z<faces[k+7]-margin-.0001)continue
      const x=faces[k]-eye.x,y=faces[k+1]-eye.y,z=faces[k+2]-eye.z
      // Include all subsequent eye/plane changes allowed during reuse.
      const edge=-faces[k+3]-margin-turn*Math.sqrt(x*x+y*y+z*z)
      if(x*bottom.x+y*bottom.y+z*bottom.z<edge ||
         x*left.x+y*left.y+z*left.z<edge ||
         x*right.x+y*right.y+z*right.z<edge)continue
      dest[count++]=source[i];dest[count++]=source[i+1];dest[count++]=source[i+2]
    }
    g.setDrawRange(0,count)
    if(count){
      index.clearUpdateRanges()
      index.addUpdateRange(0,count)
      index.needsUpdate=true
    }
  }
}
// The helper hand is modeled in its rest pose. Move it around the grip
// rather than rotating the entire sleeve around the origin of the prop.
const handPin=vec(),arc=new T.Quaternion(),rel=new T.Quaternion(),axis=vec(),start=vec(),target=vec()

const elbow=[vec(-37,-26,51),vec(-35,-29,36),vec(-35,-29,32.5)]
function grasp(node,pivot,x,y,z,tilt=0,yaw=0,roll=0){
  const root=node.parent.parent
  const i=grip.indexOf(pivot)
  handPin.copy(root.position).multiplyScalar(-100)
  target.set(-27,-39,7).add(handPin).applyQuaternion(rel.copy(root.quaternion).invert())
  handPin.set(x,y,z).add(pivot)
  const blend=Math.max(ease(Math.hypot(x,y,z),0,5),ease(Math.abs(root.rotation.z),.11,.46))
  node.rotation.set(tilt,yaw,roll,'YXZ')
  axis.copy(elbow[i]).sub(pivot).normalize().applyQuaternion(node.quaternion)
  start.copy(target).sub(handPin).normalize()
  arc.setFromUnitVectors(axis,start)
  rel.identity().slerp(arc,blend)
  node.quaternion.premultiply(rel)

  node.position.copy(pivot).applyQuaternion(node.quaternion).negate()
  node.position.x+=pivot.x+x;node.position.y+=pivot.y+y;node.position.z+=pivot.z+z
}
function reloadProps(body,mats,index){
  if(index>=2)return null
  if(index===1){
    const piece=casing(body,mats,1)
    // The second pickup moves with the first and disappears for odd counts.
    const third=casing(piece,mats,1)
    third.position.set(2.86,-.61,.94)
    third.rotation.set(.08,-.05,.14)
    piece.userData.third=third
    const second=casing(piece,mats,1)
    second.position.set(-2.86,-.61,.94)
    second.rotation.set(.08,.05,-.14)
    piece.userData.second=second
    return piece
  }
  const magazine=group(body), b=batch(magazine,mats)
  b.box(steel,blue,0,-8.8,1.6,4.47,11.2,5.24,.38,-.22)
  b.box(polymer,ink,0,-13.89,2.75,5.81,.92,8.3,.32,-.1)
  b.box(polymer,orange,-2.96,-13.89,2.75,.1,.29,3.64,.03,-.1)
  b.drum(steel,brass,0,-3,.43,1.36,4.51)
  for(let i=0;i<5;i++)b.drum(polymer,ink,-2.23,-5-i*1.3,1.67+i*.25,.41,.15,'x',10)
  b.bake()
  return magazine
}
const grip=[vec(-4,-8,0),vec(-3,-5,-33),vec(-3,-4,-36)]
function fingers(model,i,load,age,recoil,lag,ammo,reserve,loadStart,blend,capacity){
  const {anim,support,prop}=model
  const pivot=grip[Math.min(i,2)]
  if(i===0){
    const t=load*1.5
    const catchMag=beat(t,.01,.23,1,.8), drop=beat(t,.25,.55,.79,.57)
    const strike=beat(t,.88,1.045,1.4,1.17), snap=beat(t,1.045,1.122,1.207)
    const stop=ammo===0?ease(age,0,.026)*(1-ease(t,1.11,1.204)):0
    anim.position.z=Math.max(4.34*recoil,3.81*stop,4.96*snap)
    prop.visible=catchMag>0
    prop.position.set(-3.41*drop,-20.8*drop,3.4*drop)
    grasp(support,pivot,2.5*catchMag-3.41*drop-.9*strike,
      -6.16*catchMag-20.8*drop+7*strike,
      1.8*catchMag+3.4*drop-2.11*strike+4.96*snap,
      -.19*catchMag-.061*lag,-.16*strike,-.29*catchMag-.31*strike-.052*lag)
  }else if(i===1){
    const t=load*rookDuration
    const fore=beat(age,.19,.35,.52,.39)+beat(t,1.67,1.91,2.12,1.96)*blend
    const reach=beat(t,loadStart+.01,loadStart+.28,1.72,1.48)*blend
    let feed=0,carrying=false
    for(const at of pairTimes){
      if(at<loadStart)continue
      const u=t-at
      feed+=beat(u,-.22,0,.16,.02)*blend
      if(u>-.22&&u<0)carrying=true
    }
    anim.position.z=fore*8.72
    prop.visible=carrying&&feed>.01&&feed<.98
    prop.userData.second.visible=ammo<capacity-1&&reserve>1
    prop.userData.third.visible=capacity>6&&ammo<capacity-2&&reserve>2
    prop.position.set(-1.8+1.8*feed,-22+18*feed,2-6*feed)
    prop.scale.setScalar(ease(feed,.01,.14)*(1-ease(feed,.87,.98)))
    prop.rotation.set(.2-.2*feed,.17-.17*feed,.04)
    grasp(support,pivot,-2.21*reach+2*feed,-19*reach+15.55*feed,34.24*reach-6*feed+fore*8.72,.28*reach-.091*lag,-.24*reach,-.29*reach-.041*lag)
  }else if(i===5){
    // The Lumen's dial counts the pulses. Each charge sweeps a full
    // turn as the left hand winds the moving hub and clicks it back in.
    const pull=beat(load,.025,.19,.89,.76),wind=ease(load,.19,.76)
    const latch=beat(load,.74,.84,.94)
    anim.position.z=1.82*pull-.52*latch+.46*recoil
    const spent=capacity-ammo,after=spent-Math.min(spent,reserve)
    // Land on the exact next detent even for a partial or Reserve refill.
    const end=after+6*Math.ceil((spent-after+2)/6)
    anim.rotation.z=T.MathUtils.lerp(spent+ease(age,0,.14)-1,end,wind)*PI/3+2*PI*wind
    grasp(support,pivot,-4.16*pull,6*pull+2.75*latch,28*pull-3*latch,
      -.38*pull-.044*lag,-.38*pull,(-.82+1.42*wind)*pull)
  }else if(i>=3){
    const heavy=i===4
    const reach=beat(load,.012,.18,.89,.57)
    const drop=beat(load,.19,heavy?.36:.32,.56,.403)
    const tuck=beat(load,.548,.59,.66)
    const arc=beat(load,.57,.74,.975,.845)
    const snap=beat(load,.75,.824,.895)
    const side=heavy?-6.72:-3.31,fall=heavy?-30:-25
    anim.position.set(side*drop,fall*drop+1.25*tuck,-4.6*drop)
    anim.rotation.set(-.23*drop,.1*drop,(heavy?-.26:.18)*drop)
    grasp(support,pivot,reach+side*drop-3*arc,-11.35*reach+fall*drop+1.25*tuck+6.81*arc,
      20.5*reach-4.6*drop+17*arc+6*snap,-.19*reach-.38*arc-.05*lag,
      -.19*reach-.12*arc,.15*reach-.47*arc-.03*lag)
  }else{
    const t=load*1.85
    const reach=beat(t,.025,.323,1.69,1.07)
    const drop=beat(t,.36,.714,1.032,.795)
    const tug=beat(t,1.081,1.265,1.68,1.434)
    const lever=beat(t,1.28,1.416,1.51,1.431)
    anim.position.set(-3*drop,-26*drop,-5.7*drop)
    grasp(support,pivot,reach-3.6*tug-3*drop,-11.52*reach-26*drop+8.1*tug,
      20.3*reach-5.7*drop+9.77*tug+lever*5.23,
      -.09*reach-.36*tug-.038*lag,-.17*reach,.18*reach-.48*tug-.025*lag)
  }
}

// Animation only. Translation leads the wrist, and the elbow follows it.
// Curves are sampled in elapsed seconds, including the previous shot's
// recovery during a burst. No per-frame integration or camera rotation.
const motion=[
  {duration:.278, travel:3.06, pitch:.174, roll:.062, flash:.062},
  {duration:.404, travel:4.68, pitch:.142, roll:.081, flash:.083},
  {duration:.151, travel:1.74, pitch:.066, roll:.027, flash:.049},
  {duration:.139, travel:1.49, pitch:.043, roll:.021, flash:.045},
  {duration:.428, travel:4.2, pitch:.12, roll:.057, flash:.078},
  {duration:.345, travel:2.8, pitch:.08, roll:.101, flash:.102}
]
const push=t=>(.46+.54*ease(t,0,.073))*(1-ease(t,.082,.61))-.111*beat(t,.46,.68,.96)
const lift=t=>(.13+.87*ease(t,0,.134))*(1-ease(t,.14,.72))-.105*beat(t,.51,.738,1)
const twist=t=>beat(t,0,.206,.8)-.17*beat(t,.56,.81,1.08)

// Let go below the frame, then bring the open palm up from the player's
// left. This avoids stretching the shoulder across the middle of the view.
function reachGesture(camera,mats,meters){
  const wrist=group(camera),b=batch(wrist,mats),digits=[[],[]]
  wrist.scale.setScalar(.01);wrist.visible=false
  sleeve(b,vec(),vec(-5,-13,58),true)
  reachPalm(b)
  b.bake()
  for(const child of wrist.children){
    for(const [i,g] of [child.geometry,mats.smallBatches.get(child.geometry)].entries()){
      if(!g)continue
      if(g.userData.meter!=null)meters.push(gauge(g))
      const bend=curlDigits(g)
      if(bend)digits[i].push(bend)
    }
  }
  return (t,low,model,index,root,spread)=>{
    const slide=beat(t,0,.18,1,.84)
    model.support.visible=slide<1
    if(slide>0&&slide<1)grasp(model.support,grip[Math.min(index,2)],-9*slide,-51*slide,6*slide,.14*slide)
    const lower=beat(t,0,.31,1,.64)
    root.position.x+=.089*lower*spread
    root.position.y-=.134*lower
    root.rotation.x-=.23*lower
    root.rotation.z-=.151*lower
    const extension=beat(t,.11,.481,.926,.565)
    // At the hand camera's fixed vertical FOV even the fingertips stay
    // below the frame for the first 30%. Skip those draws and pose uploads.
    wrist.visible=extension>.3
    if(!wrist.visible)return
    const close=beat(t,.46,.653,.95,.78)
    wrist.position.set((-.165+.069*extension-.032*close)*spread,-.423+.311*extension-.02*close,-.27-.143*extension)
    wrist.rotation.set(.075+.25*extension-.056*close,-.306-.19*extension+.041*close,.14-.78*extension+.30*close,'YXZ')
    for(const bend of digits[+low])bend(.2*(1-extension)*(1-close)+close)
  }
}

const props=[pistol,shotgun,carbine,kite,atlas,lumen]
const tools={batch,group,decal,screw,paint,prism}

function buildProp(i,body,anim,mats){
  const saved=seed
  seed=501+i*6819
  mats.weapon=i
  const fixed=props[i](body,anim,mats,tools)
  mats.weapon=undefined;seed=saved
  return fixed
}

// Assemble just the selected prop, without the player hands, on first use.
// Keep the showroom separate from the per-frame animation and culling lists.
function presentation(i,mats){
  const body=new T.Group(),anim=group(body)
  buildProp(i,body,anim,mats).bake()
  const lamps=[]
  body.traverse(o=>{
    if(o.geometry?.userData.lights)lamps.push(readout(o.geometry))
    if(o.material?.userData.rim!=null)mats.prepareHigh(o.material)
  })
  const coat=dresser(i,body,mats)
  return {body,show(kit){
    for(const f of lamps)f(i,weapons[i].mag,weapons[i].mag)
    coat(kit)
    mats.ambient.value.set(1,1,1);mats.glow.color.setScalar(1)
  }}
}
export function makeView(camera) {
  const mats=surfaces()
  const root=group(camera)
  root.scale.setScalar(.01)
  const meters=[],models=[],batches=[]
  function collect(node){
    node.traverse(o=>{
      if(o.material?.transparent)o.layers.set(2)
      const small=mats.smallBatches.get(o.geometry)
      if(small!==undefined)batches.push({obj:o,detail:o.geometry,small,finish:o.material})
    })
  }
  function loadModel(i){
    const body=group(root),anim=group(body),support=group(body)
    const fixed=buildProp(i,body,anim,mats)
    hand(body,mats,false,Math.min(i,2),fixed)
    hand(support,mats,true,Math.min(i,2))
    const prop=reloadProps(body,mats,i),indicators=[]
    body.traverse(o=>{
      const small=mats.smallBatches.get(o.geometry)
      if(small)o.onBeforeRender=viewRanges(small)
      for(const g of [o.geometry,small]){
        if(g?.userData.lights)indicators.push(readout(g))
        if(g?.userData.meter!=null)meters.push(gauge(g))
      }
    })
    body.visible=false
    models[i]={body,anim,support,prop,indicators,lastCount:-1,dress:dresser(i,body,mats)}
  }
  for(let i=0;i<3;i++)loadModel(i)
  const reach=reachGesture(camera,mats,meters)
  const fx=effects(camera,mats), flare=fireball(root)
  const light=new T.PointLight(0xffab4d,0,1.28,1.8)
  root.add(light)
  collect(camera)
  let fast
  let mx=0,my=0,phase=0,prevKick=0,prevId,age=2,previous=-1,lastTime=-1,side=0
  let tailAge=2,tailSide=0,study=0,studyTurn=0
  let lateral=0,forward=0,followX=0,followZ=0,air=0,breath=0,exertion=0,sprint=0
  let crouch=0,shoulder=0,using=false,lastUse=0,lastBattery=-1
  const damp=T.MathUtils.damp
  const muzzle=vec(),ndc=vec()
  function update({low=false,index=0,time=0,dt=.016,move=0,run=0,aim=0,kick=0,reload=0,swap=0,holster=0,flash=0,fireId,lookX=0,lookY=0,shove=0,heal=0,
    ammo,reserve=0,inspect=0,loadStart=0,returning=0,dry=0,airborne=false,landing=0,stamina=100,stride,strafe=0,advancing=0,climate,torch=false,
    sneak=0,interact=0,battery=100,kit,capacity=weapons[index].mag}) {
    if(!models[index]){
      loadModel(index);collect(models[index].body);fast=undefined;lastBattery=-1
    }
    if(fast!==low){
      fast=low
      for(const b of batches){
        if(!fast)mats.prepareHigh(b.finish)
        b.obj.visible=!fast||!!b.small
        b.obj.geometry=fast&&b.small?b.small:b.detail
        b.obj.material=fast&&b.small?mats.fast:b.finish
      }
    }
    const [x,y,z,yaw,pitch,sight,barrelY,barrelZ]=pose[index]
    const model=models[index]
    const wasUsing=using
    ammo??=capacity
    if(model.lastCount!==ammo||model.capacity!==capacity){
      for(const update of model.indicators)update(index,ammo,capacity)
      model.lastCount=ammo;model.capacity=capacity
    }
    model.dress(kit)
    const charge=Math.ceil(battery/25)
    if(lastBattery!==charge){
      for(const meter of meters)meter(battery)
      lastBattery=charge
    }
    if(time<lastTime){
      fx.clear();study=studyTurn=0;prevId=undefined;age=tailAge=2;mx=my=phase=0
      lateral=forward=followX=followZ=air=breath=exertion=sprint=0
      crouch=shoulder=lastUse=0;using=false
    }
    if(index!==previous){
      if(previous>=0)models[previous].body.visible=false
      models[index].body.visible=true
      model.support.visible=true
      age=tailAge=2;study=studyTurn=0;using=false
    }
    const event=fireId==null?kick>prevKick&&kick>.1:fireId!==prevId&&(prevId!=null||flash>0)
    age+=dt;tailAge+=dt
    if(event){
      tailAge=age;tailSide=side
      age=0;side=rnd()-.48
    }
    lastTime=time;previous=index;prevId=fireId;prevKick=kick
    // Mouse deltas accumulate per frame, so filter angular speed instead.
    // Two response times let the hands trail and recover on a direction
    // change without adding any delay to the camera or movement controls.
    const rate=1/(60*Math.max(.003,dt))
    mx=damp(mx,T.MathUtils.clamp(lookX*rate,-42,42),19,dt)
    my=damp(my,T.MathUtils.clamp(lookY*rate,-42,42),19,dt)
    lateral=damp(lateral,strafe*move,17,dt)
    forward=damp(forward,advancing*move,17,dt)
    followX=damp(followX,lateral,7,dt)
    followZ=damp(followZ,forward,7,dt)
    air=damp(air,+airborne,airborne?9:19,dt)
    exertion=damp(exertion,Math.max(run,clamp((67-stamina)/67)),run?2.1:.67,dt)
    breath+=dt*(1.48+exertion*1.94)
    // Tuck in on a quiet step. The collar follows the wrist with a short
    // delay, so standing back up releases the weight before the next step.
    crouch=damp(crouch,clamp(sneak),18,dt)
    shoulder=damp(shoulder,crouch,9,dt)
    const sink=crouch-shoulder,gait=move*(1-.61*crouch)
    phase=stride??phase+dt*(8.49+run*4.1)*move*(1-.23*crouch)
    const free=1-aim
    const breathe=(Math.sin(breath)-.13*Math.sin(2*breath))*(.21+.24*exertion)*(1-.46*move)
    const plant=Math.cos(2*phase-.68)
    const stepY=gait*(.036-plant*.38-.17*Math.max(plant,0)**3)*(1+run*.61)
    const stepX=Math.sin(phase-.45)*gait*(.63+.39*run)
    const lagX=lateral-followX,lagZ=forward-followZ
    const land=clamp(landing)
    const dip=(land*land-.34*land)*1.42
    const sprintTarget=run*move*ease(age,.09,.31)
    sprint=damp(sprint,sprintTarget,sprintTarget>sprint?16:26,dt)
    run=sprint*free*free
    const stow=ease(holster,0,1), draw=ease(swap,.16,1)
    const drawSettle=beat(1-swap,.43,.78,1)
    const lower=stow+draw
    const impact=Math.sin(PI*clamp((1-shove)*1.3))
    const recover=Math.sin(PI*shove),aid=Math.sin(PI*heal)
    const blend=returning?ease(returning,0,cancelTime):1
    const begin=loadStart/rookDuration
    const load=beat(reload,begin,begin+(index===1?.145:.235),1,.773)*blend
    const reloadRock=Math.sin(PI*reload*2)*load
    let cycle=index===0?beat(reload,.37,.54,.63)+beat(reload,.68,.78,.87):
      index>=2?beat(reload,.46,.56,.66)+beat(reload,.67,.76,.85):0
    if(index===1&&reload)for(const at of pairTimes){
      if(at>loadStart)cycle+=beat(reload*rookDuration-at,-.21,0,.19)*blend
    }
    const anim=motion[index],t=age/anim.duration,u=tailAge/anim.duration
    const weight=(1-load)*(1-.43*aim)*(kit?.control===1?.7:1)
    const travel=(push(t)+push(u))*weight
    const pitchUp=(lift(t)+lift(u))*weight
    const turn=twist(t),tail=twist(u)
    const offAxis=(side*turn+tailSide*tail)*weight
    const roll=(turn+tail)*weight
    const brace=travel-roll*.78
    const slide=beat(t+.031,0,.087,.41)
    const sway=(Math.sin(breath-.84)*.18+Math.sin(time*.64)*.11)*free
    const pump=index===1?beat(age,.216,.34,.57):0
    const spread=Math.min(1,.97*camera.aspect)
    root.position.set(
      (-8*impact+6*aid+free*((x+sway+stepX+mx*.026-.37*lateral-1.19*lagX)*spread-2.71*run)
        +[-5.22,-5.3,-7.8,-6.82,-7.17,-5.3][index]*load+reloadRock*1.44+offAxis*.95-7.7*draw+stow*7)*.01,
      (5*impact-16*aid+free*(y+breathe+stepY-my*.025+.57*air-dip-.47*lagZ)-aim*sight
        +pitchUp*.43+brace*.27-33*lower+[8.5,7.52,7.3,7.4,7.2,4.3][index]*load+cycle*1.5-run*4.77-1.35*pump+1.32*drawSettle)*.01,
      (z+free*(1.27*lagZ+.28*dip+.51*stepY)-22*impact+travel*anim.travel-aim*2.4-run*1.5-load*[4.3,8,10,8,11,7][index]+lower*2+3*pump)*.01
    )
    root.rotation.set(
      -.1*recover-.32*aid+pitch*free+pitchUp*anim.pitch+[.202,.11,.15,.18,.15,.06][index]*load
        +.058*reloadRock-.032*cycle-.49*lower+.034*drawSettle-.21*run+free*(my*.00036+.007*breathe+.009*stepY-.024*dip+.029*air)-.035*pump,
      yaw*free*spread+[.42,.256,.29,.33,.21,.16][index]*load+impact*.54+.35*run+free*(mx*.00032+.018*lagX-.005*stepX)
        +.108*draw-.15*stow+offAxis*.053+reloadRock*.043,
      -.043*free+(roll+offAxis*1.58)*anim.roll-[.85,1.12,.74,.82,.71,.42][index]*load+.62*recover-.045*cycle
        -.655*draw+.46*stow+.064*drawSettle+.22*run+free*(stepX*.025-.025*lateral-.034*lagX+.017*air)-.041*pump+.009*sway,
      'YXZ'
    )
    if(shoulder>.001||crouch>.001){
      const easeIn=free*(1-load)*(1-lower)
      root.position.x-=easeIn*shoulder*.018*spread
      root.position.y+=easeIn*(shoulder*.005+.029*sink)
      root.position.z+=easeIn*shoulder*.013
      root.rotation.z+=easeIn*(.077*shoulder+.104*sink)
      root.rotation.x-=easeIn*(.025*crouch-.051*sink)
    }
    // Inspection is a presentation gesture, never an input lock. Rotate
    // around the held model, then catch the light on the return stroke.
    if(inspect>0){
      const phase=inspectTime-inspect
      study=beat(phase,0,.49,inspectTime,inspectTime-.48)
      studyTurn=beat(phase,.53,1.32,2.37,1.66)
    }else study=event?0:Math.max(0,study-dt*9)
    if(study){
      const turn=studyTurn
      root.position.x+=study*([-1.3,2.8,1.3,1.3,1.7,1.6][index]-turn*2.93)*.01*spread
      root.position.y+=study*([7.3,8.1,7.33,6.8,7.8,7.4][index]+turn*1.06)*.01
      root.position.z-=study*([-.7,17,19,15.8,20.4,18.5][index]+turn*1.7)*.01
      root.rotation.x+=study*(-.03+.089*turn)
      root.rotation.y+=study*([.91,.735,.79,.85,.72,.78][index]-.25*turn)
      root.rotation.z+=study*(-.37+.58*turn)
    }
    if(dry){
      const snap=beat(1-dry,0,.21,1)
      root.rotation.x+=snap*.013;root.position.z+=snap*.0026
    }
    fingers(model,index,reload,age,slide,brace,ammo,reserve,loadStart,blend,capacity)
    // A new interaction starts once. Interrupts yield immediately to play
    // and never replay the end of a pickup after a switch or action.
    if(interact>lastUse)using=true
    if(!interact||event||aim>.05||inspect||reload||holster||swap||shove||heal||dry)using=false
    lastUse=interact
    if(using||wasUsing)reach(using?1-clamp(interact):1,low,model,index,root,spread)
    root.updateMatrix()
    muzzle.set(0,barrelY,barrelZ).applyMatrix4(root.matrix)
    if(event)fx.emit(muzzle,index)
    fx.tick(dt,root,index,lookX,lookY)
    const energy=(kit?.control===2?.6:1)*(kit?.core===1?1.21:1)
    flare(event,age,index,barrelY,barrelZ,aim,energy)
    light.color.setHex(index===5?0x51cdff:index===3?0x86ffcd:0xffab4d)
    light.position.set(-5,barrelY+3,barrelZ*.79)
    light.intensity=2.08*(1-ease(age,.018,anim.flash+.029))*energy
    mats.pulse.value=light.intensity*.48
    mats.glow.color.setScalar(1+.72*mats.pulse.value)
    // Match the world exposure in both render paths. Keep the rim readable
    // under moonlight and let nearby light impulses restore its warmer tint.
    const night=(climate?.night||0)*(torch?.83:1)
    const rain=climate?.rain||0
    const sky=(climate?.lightning||0)*.84
    const shade=1-mats.pulse.value
    mats.ambient.value.set(
      1-(night*.80+rain*.094)*shade+sky,
      1-(night*.70+rain*.063)*shade+sky,
      1-(night*.51+rain*.022)*shade+sky*1.12
    )
    return ndc.copy(muzzle).applyMatrix4(camera.projectionMatrix)
  }
  return {update,presentation:i=>presentation(i,mats)}
}
