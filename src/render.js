import {shadowBudget} from './shadow-budget'
import {resolution} from './quality'
import {makeTracers} from './tracers'
import * as T from 'three'
import {makeView} from './view'
import {sky} from './sky'
import {createAssist} from './cpu-assist'
const vec=(...a)=>new T.Vector3(...a)
// Only a single spotlight is present in the world. Avoid normalizing a ray,
// evaluating falloff and doing specular work for it when the light is off.
// The branch is uniform across the draw, so turns and brief flashes don't
// create a new shader or change the set of lights.
const lighting=T.ShaderChunk.lights_fragment_begin.replace(
 'spotLight = spotLights[ i ];',
 'spotLight = spotLights[ i ]; if (spotLight.color.r > 0.0) {'
).replace('getSpotLightInfo( spotLight, geometryPosition, directLight );',`
   getSpotLightInfo( spotLight, geometryPosition, directLight );
   // Roll off near-field glare on faces and labels without losing reach.
   directLight.color*=1./(1.+.124*max(0.,directLight.color.r-4.));
 `).replace(/(getSpotLightInfo[\s\S]*?RE_Direct\(.*?;)/,'$1\n }')
function optimizeLighting(mat){
 const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey.bind(mat)
 const autoKey=mat.customProgramCacheKey===T.Material.prototype.customProgramCacheKey
 mat.customProgramCacheKey=()=>autoKey?compile.toString():key()
 mat.onBeforeCompile=function(shader,renderer){
   compile.call(this,shader,renderer)
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',lighting)
 }
}
// Several facades are first visible only after a turn, and impact cards
// are normally uploaded on the first hit. Initialize each resident map
// once while loading. Render targets and unselected High finishes stay lazy.
function prepareTextures(renderer,scene,hands,low){
 const maps=new Set(),materials=new Set()
 function prepare({material:m,visible}){
   if(!m||materials.has(m)||low&&!visible&&m.isMeshPhongMaterial)return
   materials.add(m)
   if(m.map)maps.add(m.map)
   if(m.emissiveMap)maps.add(m.emissiveMap)
   if(m.uniforms)for(const u of Object.values(m.uniforms))if(u.value?.isTexture)maps.add(u.value)
 }
 scene.traverse(prepare)
 hands.traverse(prepare)
 for(const t of maps)if(t.image&&!t.isRenderTargetTexture)renderer.initTexture(t)
}
function post(renderer){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const target=(depthBuffer=false)=>new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer})
 const frame=target(true),bloom=target(),blur=target()
 const haze=target()
 frame.depthTexture=new T.DepthTexture(1,1)
 // One triangle spans the screen, with no overdraw along a diagonal.
 const triangle=new T.BufferGeometry()
 triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 triangle.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2))
 const quad=new T.Mesh(triangle),cam=new T.Camera()
 quad.frustumCulled=false
 const effect=(uniforms,frag)=>new T.ShaderMaterial({
   uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,value])=>[k,{value}])),
   depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 v;uniform sampler2D src;'+frag
 })
 // Use paired filter taps at quarter resolution. Pass two also gathers
 // bright sky through gaps between roofs and branches along the sun ray.
 const lightAxis=vec()
 // Single scattering at quarter resolution. Stop each ray at the actual
 // visible surface and compare samples against the cached sunlight depth.
 const mist=effect({src:frame.depthTexture,solarDepth:null,shadowView:new T.Matrix4(),
    cameraWorld:new T.Matrix4(),clipToEye:new T.Matrix4(),source:vec(),density:0,cloud:0,
    tint:new T.Color(),clock:0,torch:0},`
    #include <packing>
    uniform sampler2D solarDepth;
    uniform mat4 shadowView,cameraWorld,clipToEye;
    uniform vec3 source,tint;
    uniform float density,clock,cloud,torch;
    void main(){
      float depth=texture2D(src,v).x;
      vec4 view=clipToEye*vec4(v*2.-1.,depth*2.-1.,1.);
      vec3 travel=mat3(cameraWorld)*(view.xyz/view.w);
      float span=min(length(travel),37.);
      vec3 dir=normalize(travel);
      vec3 from=cameraWorld[3].xyz;
      vec3 stepRay=dir*(span/7.);
      float start=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec3 samplePos=from+stepRay*start;
      // The solar projection is affine. Reuse its ray step across all
      // seven samples, including under rotated cameras.
      vec3 q=(shadowView*vec4(samplePos,1.)).xyz;
      vec3 dq=mat3(shadowView)*stepRay;
      float light=0.,haze=0.;
      for(int i=0;i<7;i++){
        float vis=step(q.z,unpackRGBAToDepth(texture2D(solarDepth,q.xy)));
        float band=sin(.38*samplePos.x+.19*samplePos.z+clock*.26);
        float ground=1.-smoothstep(.1,5.1,samplePos.y+.6*band);
        float scatter=(.16+ground*(.4+cloud*.48))*(.92+.08*band);
        light+=scatter*vis;
        haze+=scatter;
        samplePos+=stepRay;
        q+=dq;
      }
      float forward=max(dot(dir,source),0.);
      float f2=forward*forward,f4=f2*f2;
      vec3 shafts=tint*(.15+1.08*f4*f4*forward)*light;
      float beam=1.-smoothstep(.01,.20,length((v-vec2(.5))*vec2(1.6,1.)));
      vec3 fill=vec3(.16,.22,.27)*haze;
      gl_FragColor=vec4((shafts+fill)*density*span*.143+
        vec3(.016,.021,.024)*beam*torch*min(span*.14,1.),1.);
    }
 `)
 const glow=effect({src:frame.texture,axis:new T.Vector2(),first:1,sunUV:lightAxis},`
  uniform vec2 axis; uniform float first;
  uniform vec3 sunUV;
  vec3 tap(float i){
    vec3 a=texture2D(src,v+axis*i).rgb;
    return first>.5?max(a-.68,vec3(0.)):a;
  }
  void main(){
    vec3 c=(6.*tap(0.)+9.*(tap(1.4444)+tap(-1.4444))+
       5.*(tap(3.4)+tap(-3.4))+tap(5.)+tap(-5.))/36.;
    if(first<.5&&sunUV.z>0.){
      vec2 delta=sunUV.xy-v;
      float dist=length(delta*vec2(1.5,1.));
      if(dist<.72){
        float scattered=0.;
        for(int i=0;i<7;i++){
          float t=(float(i)+.5)*.125;
          vec3 s=texture2D(src,v+delta*t).rgb;
          scattered+=min(1.6,s.r)*(.25+.75*t);
        }
        c+=vec3(1.,.6,.26)*scattered*.045*sunUV.z*(1.-smoothstep(.05,.72,dist));
      }
    }
    gl_FragColor=vec4(c,1.);
  }`)
 const grade=effect({src:frame.texture,air:haze.texture,weaponZ:frame.depthTexture,light:bloom.texture,t:0,damage:0,strength:0,px:new T.Vector2()},`
 uniform sampler2D light,air,weaponZ;
 uniform float t,damage,strength;
 uniform vec2 px;
 float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
 // Resolve subpixel contrast along edges before applying the film curve.
 vec3 antialias(vec3 m){
  vec3 a=texture2D(src,v+px*vec2(-.55,-.55)).rgb;
  vec3 b=texture2D(src,v+px*vec2(.55,-.55)).rgb;
  vec3 c=texture2D(src,v+px*vec2(-.55,.55)).rgb;
  vec3 d=texture2D(src,v+px*vec2(.55,.55)).rgb;
  vec2 grad=vec2(lum(b+d-a-c),lum(c+d-a-b));
  float edge=length(grad);
  // Recover low-contrast texture detail from the same taps used
   // for edge detection. Clamp the result before the film curve.
   if(edge<.09)return max(vec3(0.),m*1.17-.0425*(a+b+c+d));
  vec2 dir=vec2(-grad.y,grad.x)/edge;
  vec3 avg=.5*(texture2D(src,v+dir*px*.69).rgb+texture2D(src,v-dir*px*.69).rgb);
  return .41*m+.39*avg+.05*(a+b+c+d);
 }
 void main(){
   // Same-sized targets. Fetch the pixel without filtering or gradients.
   vec3 c=texelFetch(src,ivec2(gl_FragCoord.xy),0).rgb;
   #ifdef CINEMA
     c=antialias(c)+texture2D(light,v).rgb*strength;
     if(texture2D(weaponZ,v).x>.99995)c+=texture2D(air,v).rgb;
   #endif
   vec2 uv=v-.5;
   float r=dot(uv,uv);
   c*=1.075-.83*r;
   // Rational fit to the film curve and display transfer over [.001,7].
   // This combines highlight roll-off and gamma without three powers.
   c=min(vec3(1.),(c*(11.6854*c+5.2107)+.0205)/(c*(11.5534*c+6.1742)+1.));
   c=mix(vec3(lum(c)),c,1.045);
   c+=vec3(-.017,.014,.027)*(1.-c);
   c=1.038*c-.021;
   c=mix(c,vec3(.78,.025,.01),min(.85,damage*(r*2.8+.04)));
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy+mod(t,120.),vec2(.06711056,.00583715))));
   // Fold the original HUD edge shading into the final pass. This avoids
   // compositing another translucent layer at full desktop resolution.
   float shade=1.-.4*max(0.,(v.y-.83)/.17)-.466667*max(0.,1.-v.y/.23);
   gl_FragColor=vec4(clamp(c+(grain-.5)*.009,0.,1.)*shade,1.);
 }`)
 // The low pass never reads bloom, atmosphere, or depth. Compile those
 // samples out instead of binding four inputs and branching per pixel.
 const cinematic=new T.ShaderMaterial({
   uniforms:grade.uniforms,defines:{CINEMA:1},depthTest:false,depthWrite:false,
   vertexShader:grade.vertexShader,fragmentShader:grade.fragmentShader
 })
 // A slightly wider stationary view covers small head turns, aim and recoil.
 // Project each new ray into the saved image. Correct its depth for the new
 // camera's forward axis before drawing actors, debris and transparent panes.
 const still=target(true)
 still.depthTexture=new T.DepthTexture(1,1)
 const warp=new T.Matrix3(),basis=new T.Matrix3(),rot=new T.Matrix4()
 const border=1.15
 const restore=effect({src:still.texture,z:still.depthTexture,warp,flash:0,zfar:0},`
    uniform sampler2D z;
    uniform float flash,zfar;
    varying vec3 ray;
    void main(){
      vec2 p=ray.xy/ray.z*.5+.5;
      vec3 color=texture2D(src,p).rgb;
      float depth=texture2D(z,p).x;
      float d=zfar+(depth-zfar)*ray.z;
      if(flash>0.){
        vec2 center=v-vec2(.56,.38);
        float cone=max(0.,1.-dot(center,center)*3.);
        float nearLight=smoothstep(.002,.019,zfar-d);
        color+=vec3(.59,.25,.075)*(nearLight*cone*flash);
      }
      gl_FragColor=vec4(color,1.);
      gl_FragDepth=clamp(d,0.,1.);
    }
 `)
 restore.vertexShader=`
    uniform mat3 warp;
    varying vec3 ray;
    varying vec2 v;
    void main(){
      v=uv;
      ray=warp*vec3(position.xy,1.);
      gl_Position=vec4(position.xy,0.,1.);
    }`
 restore.depthTest=restore.depthWrite=true;restore.depthFunc=T.AlwaysDepth
 const corner=vec()
 function fits(camera){
   // All four corners must be within the source rectangle. Projective maps
   // preserve lines and here the whole view is in front of the saved camera.
   const proj=camera.projectionMatrix.elements
   warp.setFromMatrix4(rot.makeRotationFromQuaternion(camera.quaternion))
   const m=warp.elements
   for(let i=0;i<3;i++){m[i]/=proj[0];m[i+3]/=proj[5];m[i+6]*=-1}
   warp.premultiply(basis)
   for(let i=0;i<4;i++){
     corner.set(i&1?1:-1,i&2?1:-1,1).applyMatrix3(warp)
     if(Math.max(Math.abs(corner.x),Math.abs(corner.y))>corner.z*.995)return false
   }
   return true
 }
 const pass=(mat,out)=>{quad.material=mat;renderer.setRenderTarget(out);renderer.render(quad,cam)}
 return {
  resize(w,h){frame.setSize(w,h);for(let r of [blur,bloom,haze])r.setSize(Math.ceil(w/4),Math.ceil(h/4))},
  begin(){renderer.setRenderTarget(frame);renderer.clear()},
  warm(){quad.material=restore;renderer.compile(quad,cam)},
  bake(scene,camera){
    // Even guard bands put the unrotated samples on exact pixel centers.
    const w=frame.width,h=frame.height
    still.setSize(w+2*Math.ceil((border-1)*w/2),h+2*Math.ceil((border-1)*h/2))
    camera.layers.set(1)
    const proj=camera.projectionMatrix.elements
    proj[0]*=w/still.width;proj[5]*=h/still.height
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    basis.set(proj[0],0,0,0,proj[5],0,0,0,-1)
    basis.multiply(warp.setFromMatrix4(rot.makeRotationFromQuaternion(camera.quaternion)).transpose())
    restore.uniforms.zfar.value=camera.far/(camera.far-camera.near)
    renderer.setRenderTarget(still);renderer.clear()
    renderer.render(scene,camera)
    camera.updateProjectionMatrix()
    fits(camera)
  },
  fits,
  restore(flash,aligned){
    // A stationary view samples the exact pixel centers of the wider image.
    // Transfer both buffers in one operation. Keep depth reprojection for
    // recoil, turns and zoom, and as fallback if the GL handles aren't exposed.
    if(aligned&&!flash){
      renderer.setRenderTarget(frame)
      const src=renderer.properties.get(still).__webglFramebuffer
      const dst=renderer.properties.get(frame).__webglFramebuffer
      if(src&&dst){
        const gl=renderer.getContext(),w=frame.width,h=frame.height
        const x=(still.width-w)/2,y=(still.height-h)/2
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,src)
        gl.blitFramebuffer(x,y,x+w,y+h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,dst)
        return
      }
    }
    restore.uniforms.flash.value=flash;pass(restore,frame)
  },
  atmosphere(camera,sun,axis,climate,time,torch){
    if(!sun.shadow.map)return
    const u=mist.uniforms
    u.solarDepth.value=sun.shadow.map.texture
    u.shadowView.value.copy(sun.shadow.matrix)
    u.cameraWorld.value.copy(camera.matrixWorld)
    u.clipToEye.value.copy(camera.projectionMatrixInverse)
    u.source.value.copy(axis)
    u.density.value=.0036+climate.fog*.003
    u.tint.value.copy(sun.color).multiplyScalar(sun.intensity*.24)
    u.clock.value=time;u.torch.value=+torch;u.cloud.value=climate.fog
    pass(mist,haze)
    renderer.setRenderTarget(frame)
  },
  end(t,damage,low,camera,sunPos,climate){
    let u=glow.uniforms
    if(!low){
     lightAxis.copy(sunPos).transformDirection(camera.matrixWorldInverse)
     const e=camera.projectionMatrix.elements,depth=-lightAxis.z
     if(depth>.22){
       const u=.5+.5*lightAxis.x*e[0]/depth,v=.5+.5*lightAxis.y*e[5]/depth
       lightAxis.set(u,v,1-T.MathUtils.smoothstep(Math.max(Math.abs(u-.5),Math.abs(v-.5)),.42,.55))
     }else lightAxis.z=0
     lightAxis.z*=1-climate.night*.96
     u.src.value=frame.texture;u.axis.value.set(1/blur.width,0);u.first.value=1;pass(glow,blur)
     u.src.value=blur.texture;u.axis.value.set(0,1/blur.height);u.first.value=0;pass(glow,bloom)
    }
    u=grade.uniforms;u.px.value.set(1/frame.width,1/frame.height);u.t.value=t*12;u.damage.value=damage;u.strength.value=low?0:.235;pass(low?grade:cinematic,null)
  }
 }
}
// A fresh Adaptive/Performance session need not download or decode the
// six High-only normal maps. One request per shared material, including
// when the player switches quality while a request is in flight.
export function loadNormals(scene){
 scene.traverse(({material:m})=>{
   const load=m?.userData.loadNormal
   if(!load)return
   delete m.userData.loadNormal
   load(tex=>{
     m.userData.normal=tex
     if(!m.userData.fast){m.normalMap=tex;m.needsUpdate=true}
   })
 })
}
export function display(canvas,opts){
 // Only the HDR scene targets need depth. The window receives one opaque
 // fullscreen triangle and has no depth or stencil dependencies.
 const renderer=new T.WebGLRenderer({canvas,depth:false,powerPreference:'high-performance',antialias:false})
 // Avoid an expensive full-resolution first scene on CPU-based WebGL.
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 const software=!!info&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 const startFast=opts.quality!=='high',sample=resolution(software),budget=shadowBudget(software)
 const initial=sample(opts.quality,innerWidth,innerHeight,devicePixelRatio,0,false)
 renderer.setSize(Math.max(1,Math.round(innerWidth*initial)),Math.max(1,Math.round(innerHeight*initial)),false)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=startFast?T.BasicShadowMap:T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.autoClear=false;renderer.info.autoReset=false
 const scene=new T.Scene(),hands=new T.Scene(),camera=new T.PerspectiveCamera(72,1,.046,230),fp=new T.PerspectiveCamera(64,1,.01,5)
 scene.userData.software=software
 canvas.classList.toggle('software',software)
 scene.fog=new T.FogExp2(0xe1ab7f,.0188)
 const sun=new T.DirectionalLight(0xffb66c,3.38)
 const skyLight=new T.HemisphereLight(0xcedeef,0x9c9079,1.54)
 scene.add(sun,sun.target,skyLight)
 sun.castShadow=true;sun.shadow.autoUpdate=false
 Object.assign(sun.shadow.camera,{near:.5,far:145,left:-37,right:37,top:37,bottom:-37})
 sun.shadow.mapSize.setScalar(startFast?1024:2048);sun.shadow.bias=-.00032;sun.shadow.normalBias=.035
 const dome=sky(scene,sun,skyLight),fwd=vec()
 const arcLight=new T.Color(0x67dfff),pulseLight=new T.Color(0x86ffce)
 const lamp=new T.SpotLight(0xfff1d7,0,35,.5,.76,1.36)
 lamp.castShadow=true
 lamp.shadow.autoUpdate=false
 lamp.shadow.camera.near=.18
 lamp.shadow.focus=1.08
 lamp.shadow.bias=-.00024;lamp.shadow.normalBias=.021
 const lampOffset=vec(),beamEye=vec(),beamDir=vec()
 let sampledAt=-1
 // A fresh atlas is allocated only when the budget actually changes.
 function resizeAtlas(light,size){
   const s=light.shadow
   if(s.mapSize.x===size)return
   s.map?.dispose();s.map=null;s.mapSize.setScalar(size)
   renderer.shadowMap.needsUpdate=true
 }
 scene.add(lamp,lamp.target)
 for(const o of scene.children)if(o.isLight)o.layers.enable(1)
 camera.layers.enable(1)
 const key=new T.DirectionalLight(0xffdebb,2.4),fill=new T.DirectionalLight(0xc4d5e4,.85)
 key.position.set(-.8,.7,-.4);fill.position.set(.7,.6,1)
 hands.add(fp,key,fill,new T.HemisphereLight(0xdeedff,0x806456,1.7))
 const view=makeView(fp),fx=post(renderer),tracers=makeTracers(scene,camera)
 fx.resize(canvas.width,canvas.height)
 // Keep additive sparks and glass in the last pass.
 hands.traverse(o=>{
   if(o.material?.transparent)o.layers.set(2)
   if(o.isLight)o.layers.enable(2)
 })
 let lastX=1e3,lastZ=1e3
 let cached=false,steady=0,previousW=0,previousH=0
 let assist,preparing
 function prepareAssist(){
   if(opts.quality!=='cpu')return
   return preparing??=createAssist(renderer,scene,camera,sun,skyLight,lamp)
     .then(draw=>{assist=draw})
     .catch(error=>{
       console.warn('CPU assist unavailable, using WebGL',error)
       if(opts.quality==='cpu')opts.quality='low'
       canvas.dispatchEvent(new Event('assist-unavailable'))
     })
 }
 const cpuReady=prepareAssist()
 const origin=vec(),rotation=new T.Quaternion()
 let lastTorch,lastGrid=-1,cachedFov,bakedAt=-10,bakedWeather=-1
 function render(state){
   const {dt,rawDt=dt,time,damage,flash,aim,torch}=state
   const ratio=sample(opts.quality,innerWidth,innerHeight,devicePixelRatio,rawDt,cached)
   const w=Math.max(1,Math.round(innerWidth*ratio)),h=Math.max(1,Math.round(innerHeight*ratio))
   // Adaptive uses one material set throughout. Changing resolution never
   // recompiles the city shaders or reuploads the world's texture maps.
   const low=opts.quality!=='high'
   if(opts.quality==='cpu'&&!preparing)prepareAssist()
   const cpu=opts.quality==='cpu'&&!!assist
   scene.userData.assist=cpu
   const balanced=opts.quality==='auto'&&!software
   const postFX=!low||balanced&&w*h>=960*540
   scene.userData.portraits=balanced&&postFX
   state.low=low
   const warm=low!==scene.userData.fast
   if(warm){
     if(!low)loadNormals(scene)
     scene.userData.fast=low
     cached=false;steady=0
     renderer.shadowMap.needsUpdate=true
     renderer.shadowMap.type=low?T.BasicShadowMap:T.PCFSoftShadowMap
     scene.traverse(obj=>{
       const mat=obj.material
       if(!mat||mat.userData.fast===low)return
       mat.userData.fast=low
       if(mat.isMeshLambertMaterial||mat.isMeshStandardMaterial||mat.isMeshPhongMaterial){
         if(!mat.userData.lighting){optimizeLighting(mat);mat.userData.lighting=true}
         if(mat.normalMap||mat.userData.normal){mat.userData.normal ||= mat.normalMap;mat.normalMap=low?null:mat.userData.normal}
         mat.needsUpdate=true
       }
       for(const tex of [mat.map,mat.roughnessMap]){
         if(!tex||tex.anisotropy<=1&&!tex.userData.aniso)continue
         tex.userData.aniso ||= tex.anisotropy
         tex.anisotropy=low?1:tex.userData.aniso
         if(tex.image)tex.needsUpdate=true
       }
     })
   }
   const plan=budget(opts.quality,rawDt,cached)
   resizeAtlas(sun,plan.solar);resizeAtlas(lamp,plan.spot)
   const far=balanced?88:low?56:230
   if(camera.far!==far){camera.far=far;cached=false;steady=0}
   if(w!==canvas.width||h!==canvas.height){renderer.setSize(w,h,false);fx.resize(w,h)}
   renderer.info.reset()
   camera.aspect=fp.aspect=innerWidth/innerHeight
   camera.fov=state.fov??(72-17*aim);camera.updateProjectionMatrix();fp.updateProjectionMatrix()
   const p=camera.position
   camera.getWorldDirection(fwd)
   state.loot?.present(camera,time)
   state.loot?.showSigns?.(camera,time)
   const shifted=dome.update(state,camera,fwd,low,balanced)
   const climate=scene.userData.climate
   const refreshSun=shifted||Math.hypot(p.x-lastX,p.z-lastZ)>10||renderer.shadowMap.needsUpdate
   scene.userData.sunRefresh=sun.shadow.needsUpdate=refreshSun
   if(refreshSun){
    lastX=p.x;lastZ=p.z
    sun.target.position.set(p.x,0,p.z);sun.position.copy(sun.target.position).addScaledVector(dome.axis,68)
    renderer.shadowMap.needsUpdate=true
   }
   if(lastGrid!==state.gridStamp){cached=false;steady=0;lastGrid=state.gridStamp}
   const beam=torch?(40+climate.night*29)*(state.lampStrength||1):0
   // Offset the beam from the eye so door frames, trunks and moving
   // silhouettes cast visible shadows. Converge at nine metres.
   lampOffset.set(.29,-.21,-.06).applyQuaternion(camera.quaternion)
   lamp.color.setHex(0xfff1d7)
   if(flash&&(state.index===3||state.index===5))lamp.color.lerp(state.index===5?arcLight:pulseLight,flash*52/(flash*52+beam))
   lamp.position.copy(p).add(lampOffset);lamp.intensity=flash*52+beam
   lamp.target.position.copy(p).addScaledVector(fwd,9)
   lamp.shadow.intensity=torch?.9:0
   const turnBeam=fwd.dot(beamDir)
   const moved=beamEye.distanceToSquared(p)
   const refreshSpot=!lamp.shadow.map||torch&&(
     !lastTorch||refreshSun||sampledAt>time||turnBeam<.994||moved>.19||
     time-sampledAt>=plan.period-.0001&&(!low||turnBeam<.99995||moved>.0009))
   lamp.shadow.needsUpdate=refreshSpot
   scene.userData.castActors=refreshSpot&&torch&&!low
   if(refreshSpot){
     renderer.shadowMap.needsUpdate=true
     beamEye.copy(p);beamDir.copy(fwd);sampledAt=time
   }
   const weather=climate.night*1.3+climate.dusk*.3+climate.outage*.3+climate.fog*.45+climate.rain*.75+(climate.lightning||0)*2
   if(cached&&(Math.abs(time-bakedAt)>1.15||Math.abs(bakedWeather-weather)>.075))cached=false
   const muzzle=view.update(state)
   tracers.advance(dt,muzzle,w,h)
   const stationary=low&&!cpu&&!renderer.shadowMap.needsUpdate&&lastTorch===torch&&
     previousW===w&&previousH===h&&p.distanceToSquared(origin)<1e-6
   // A flashlight follows the camera, so invalidate it on any visible turn.
   const turn=Math.abs(rotation.dot(camera.quaternion))
   if(!stationary||(torch&&turn<.999999985)){
     cached=false;steady=0
   }else if(cached&&aim>.96&&camera.fov<cachedFov-5){
     // Once the zoom settles, sample details at the new pixel density.
     cached=false;steady=2
   }else if(cached&&!fx.fits(camera)){
     cached=false;steady=0
   }else if(!cached)steady=turn>.99985?steady+1:0
   if(!cached){
     origin.copy(p);rotation.copy(camera.quaternion)
     lastTorch=torch;previousW=w;previousH=h
     if(steady>=2){
       lamp.intensity=beam
       const flashColor=lamp.color.getHex()
       lamp.color.setHex(0xfff1d7)
       fx.bake(scene,camera)
       lamp.color.setHex(flashColor)
       lamp.intensity=flash*52+beam
       bakedAt=time;bakedWeather=weather
       cached=true;cachedFov=camera.fov
     }
   }
   if(cached){
     fx.restore(flash,turn>1-1e-10&&Math.abs(camera.fov-cachedFov)<.001);camera.layers.set(0)
   }else{
     fx.begin();camera.layers.enable(1)
   }
   if(warm){
     // The first shot must not synchronously link the shaders for impact
     // decals, ejecta, distant crowds, smoke or a newly selected model.
     if(low)fx.warm()
     renderer.compile(scene,camera)
     renderer.compile(hands,fp)
     prepareTextures(renderer,scene,hands,low)
     for(const program of renderer.info.programs)program.getUniforms()
   }
   // Reserve the first 1/16 of depth for opaque hands. Early depth tests
   // can now skip street and enemy shading behind them. Keep the original
   // order for shadow refreshes, depth reprojection and atmospheric passes,
   // which all depend on full-range world depth. Glass and smoke go last.
   const front=!postFX&&!cached&&!state.driving&&!renderer.shadowMap.needsUpdate
   if(front){
     gl.depthRange(0,.0625)
     renderer.render(hands,fp)
     gl.depthRange(.0625,1)
   }
   if(cpu)assist()
   else renderer.render(scene,camera)
   camera.layers.enable(1)
   if(postFX)fx.atmosphere(camera,sun,dome.axis,climate,time,torch)
   if(front){
     gl.depthRange(0,.0625)
     fp.layers.set(2)
     renderer.render(hands,fp)
     fp.layers.set(0)
     gl.depthRange(0,1)
   }else if(!state.driving){
     fp.layers.enable(2)
     renderer.clearDepth()
     renderer.render(hands,fp)
     fp.layers.set(0)
   }
   fx.end(time,damage,!postFX,camera,dome.axis,climate)
 }
 return {renderer,camera,scene,render,tracers,cpuReady,presentation:view.presentation}
}
