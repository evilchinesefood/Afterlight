import {makeTracers} from './tracers'
import * as T from 'three'
import {makeView} from './view'
import {texture} from './world'
const vec=(...a)=>new T.Vector3(...a)
// Cool haze looking away from the light, amber scattering on the sunward horizon.
function sky(scene){
 const noise=texture(512,(g,n)=>{
   const pixels=g.createImageData(n,n)
   for(let i=0;i<n*n;i++){
    const x=Math.random()*255
    pixels.data.set([x,x,x,255],4*i)
   }
   g.putImageData(pixels,0,0)
 })
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.colorSpace=T.NoColorSpace
 const dome=new T.Mesh(new T.SphereGeometry(201,32,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{noiseMap:{value:noise}},
  vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;
  uniform sampler2D noiseMap;
  float noise(vec2 p){
   vec2 d=fract(p);p=floor(p)+d*d*(3.-2.*d);
   return texture2D(noiseMap,(p+.5)/512.).r;
  }
  void main(){
    vec3 v=normalize(dir);
    float h=max(v.y,0.);
    float s=distance(v,normalize(vec3(-.127,.25,-1.)));
    vec2 p=v.xz/(h+.08)*1.55;
    float n=0.,a=.51;
    for(int i=0;i<6;i++){n+=noise(p)*a;p=p*2.16+vec2(34.,76.);a*=.51;}
    vec3 c=mix(vec3(1.12,.46,.18),vec3(.071,.17,.26),smoothstep(.03,.68,h));
    c=mix(c,vec3(.13,.119,.105),smoothstep(.42,.76,n)*smoothstep(0.,.28,h));
    c+=vec3(1.,.48,.135)*(.25/(s+.063)+11.*(1.-smoothstep(.044,.047,s)))*(1.3-n);
    gl_FragColor=vec4(mix(vec3(.62,.37,.2),c,smoothstep(-.03,.14,h)),1.);
  }`
 }))
 dome.layers.set(1);dome.frustumCulled=false;dome.renderOrder=1000;scene.add(dome)
 return dome
}
function post(renderer){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const target=(depthBuffer=false)=>new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer})
 const frame=target(true),bloom=target(),blur=target()
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),cam=new T.Camera()
 quad.frustumCulled=false
 const effect=(uniforms,frag)=>new T.ShaderMaterial({
   uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,value])=>[k,{value}])),
   depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 v;uniform sampler2D src;'+frag
 })
 const glow=effect({src:frame.texture,axis:new T.Vector2(),first:1},`
  uniform vec2 axis; uniform float first;
  void main(){
   vec3 c=vec3(0.);
   for(int i=-5;i<=5;i++){
    vec3 a=texture2D(src,v+axis*float(i)).rgb;
    if(first>.5)a=max(a-.65,vec3(0.));
    c+=a*(6.-abs(float(i)))/36.;
   }
   gl_FragColor=vec4(c,1.);
  }`)
 const grade=effect({src:frame.texture,light:bloom.texture,t:0,damage:0,strength:0,px:new T.Vector2()},`
 uniform sampler2D light;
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
  if(edge<.024)return m;
  vec2 dir=vec2(-grad.y,grad.x)/edge;
  vec3 avg=.5*(texture2D(src,v+dir*px*.69).rgb+texture2D(src,v-dir*px*.69).rgb);
  return .41*m+.39*avg+.05*(a+b+c+d);
 }
 void main(){
   vec3 c=texture2D(src,v).rgb;
   if(strength>.0)c=antialias(c)+texture2D(light,v).rgb*strength;
   vec2 uv=v-.5;
   float r=dot(uv,uv);
   c*=1.01-1.03*r;
   c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
   c=pow(c,vec3(.47));
   c=mix(vec3(lum(c)),c,1.12);
   c+=vec3(-.022,.017,.026)*(1.-c);
   c=1.04*c-.018;
   c=mix(c,vec3(.78,.025,.01),min(.85,damage*(r*2.8+.04)));
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy+mod(t,120.),vec2(.06711056,.00583715))));
   gl_FragColor=vec4(c+(grain-.5)*.027,1.);
 }`)
 // Reuse static color and depth when the player holds a view. This pass still
 // renders live enemies, every impact and every first-person pose at frame rate.
 const still=target(true)
 still.depthTexture=new T.DepthTexture(1,1)
 const restore=effect({src:still.texture,z:still.depthTexture},`
    uniform sampler2D z;
    void main(){
      gl_FragColor=texture2D(src,v);
      gl_FragDepth=texture2D(z,v).x;
    }
 `)
 restore.depthTest=restore.depthWrite=true;restore.depthFunc=T.AlwaysDepth
 const pass=(mat,out)=>{quad.material=mat;renderer.setRenderTarget(out);renderer.render(quad,cam)}
 return {
  resize(w,h){frame.setSize(w,h);for(let r of [blur,bloom])r.setSize(Math.ceil(w/4),Math.ceil(h/4))},
  begin(){renderer.setRenderTarget(frame);renderer.clear()},
  bake(scene,camera){
    still.setSize(frame.width,frame.height)
    camera.layers.set(1)
    renderer.setRenderTarget(still);renderer.clear()
    renderer.render(scene,camera)
  },
  restore(){pass(restore,frame)},
  end(t,damage,low){
    let u=glow.uniforms
    if(!low){
     u.src.value=frame.texture;u.axis.value.set(1/blur.width,0);u.first.value=1;pass(glow,blur)
     u.src.value=blur.texture;u.axis.value.set(0,1/blur.height);u.first.value=0;pass(glow,bloom)
    }
    u=grade.uniforms;u.px.value.set(1/frame.width,1/frame.height);u.t.value=t*12;u.damage.value=damage;u.strength.value=low?0:.29;pass(grade,null)
  }
 }
}
export function display(canvas,opts){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=opts.quality==='low'?T.BasicShadowMap:T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.autoClear=false;renderer.info.autoReset=false
 const scene=new T.Scene(),hands=new T.Scene(),camera=new T.PerspectiveCamera(72,1,.046,230),fp=new T.PerspectiveCamera(64,1,.01,5)
 scene.fog=new T.FogExp2(0xe1ab7f,.0188)
 const sun=new T.DirectionalLight(0xffb66c,3.38)
 scene.add(sun,sun.target,new T.HemisphereLight(0xcedeef,0x9c9079,1.54))
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{near:.5,far:145,left:-37,right:37,top:37,bottom:-37})
 sun.shadow.mapSize.setScalar(opts.quality==='low'?1024:2048);sun.shadow.bias=-.00032;sun.shadow.normalBias=.035
 const dome=sky(scene)
 const haze=new T.Color(0x91acb5),gold=new T.Color(0xe5aa72),fwd=vec()
 const lamp=new T.SpotLight(0xfff1d7,0,32,.48,.72,1.3)
 scene.add(lamp,lamp.target)
 for(const o of scene.children)if(o.isLight)o.layers.enable(1)
 camera.layers.enable(1)
 const key=new T.DirectionalLight(0xffdebb,2.4),fill=new T.DirectionalLight(0xc4d5e4,.85)
 key.position.set(-.8,.7,-.4);fill.position.set(.7,.6,1)
 hands.add(fp,key,fill,new T.HemisphereLight(0xdeedff,0x806456,1.7))
 const view=makeView(fp),fx=post(renderer),tracers=makeTracers(scene,camera)
 let scale=1,low=false,avg=0,count=0,lastX=1e3,lastZ=1e3
 let cached=false,steady=0,previousW=0,previousH=0
 const origin=vec(),rotation=new T.Quaternion()
 let fov=0,lastTorch
 function render(state){
   const {dt,time,damage,flash,aim,torch}=state
   if(opts.quality==='auto'&&dt>0){
    avg+=dt;count++
    if(count>36||count>5&&count/avg<24){
     if(count/avg<54)scale=Math.max(.53,scale-(count/avg<24?.28:.1))
     if(count/avg>59.8)scale=Math.min(1,scale+.03)
     count=avg=0
    }
   }
   low=opts.quality==='low'||(opts.quality==='auto'&&scale<.64)
   if(low!==scene.userData.fast){
     scene.userData.fast=low
     scene.traverse(obj=>{
       const mat=obj.material
       if(!mat||mat.userData.fast===low)return
       mat.userData.fast=low
       if(mat.normalMap||mat.userData.normal){
         mat.userData.normal ||= mat.normalMap
         mat.normalMap=low?null:mat.userData.normal
         mat.needsUpdate=true
       }
       for(const tex of [mat.map,mat.roughnessMap]){
         if(!tex||tex.anisotropy<=1&&!tex.userData.aniso)continue
         tex.userData.aniso ||= tex.anisotropy
         tex.anisotropy=low?1:tex.userData.aniso
         if(tex.image)tex.needsUpdate=true
       }
     })
     scene.fog.density=low?.036:.0188
     camera.far=low?52:230
     dome.scale.setScalar(low?.23:1)
   }
   let ratio=opts.quality==='high'?Math.min(1.5,devicePixelRatio):opts.quality==='low'?Math.min(.55,900/innerWidth):Math.min(scale,1680/innerWidth)
   const w=Math.max(1,Math.round(innerWidth*ratio)),h=Math.max(1,Math.round(innerHeight*ratio))
   if(w!==canvas.width||h!==canvas.height){renderer.setSize(w,h,false);fx.resize(w,h)}
   renderer.info.reset()
   camera.aspect=fp.aspect=innerWidth/innerHeight
   camera.fov=72-17*aim;camera.updateProjectionMatrix();fp.updateProjectionMatrix()
   const p=camera.position
   if(Math.hypot(p.x-lastX,p.z-lastZ)>10||renderer.shadowMap.needsUpdate){
    lastX=p.x;lastZ=p.z
    sun.target.position.set(p.x,0,p.z);sun.position.copy(sun.target.position).add(vec(-20,32,-58))
    renderer.shadowMap.needsUpdate=true
   }
   lamp.position.copy(p);lamp.intensity=flash*52+(torch?39:0)
   lamp.target.position.copy(p).add(camera.getWorldDirection(vec()))
   camera.getWorldDirection(fwd)
   scene.fog.color.copy(haze).lerp(gold,Math.pow(Math.max(0,-.13*fwd.x-.98*fwd.z),2))
   dome.position.copy(p)
   const muzzle=view.update(state)
   tracers.advance(dt,muzzle,w,h)
   const unchanged=low&&!renderer.shadowMap.needsUpdate&&flash===0&&lastTorch===torch&&
     p.distanceToSquared(origin)<1e-7&&Math.abs(rotation.dot(camera.quaternion))>.999999985&&
     Math.abs(camera.fov-fov)<.005&&previousW===w&&previousH===h
   steady=unchanged?steady+1:0
   if(!unchanged)cached=false
   if(!cached){
     origin.copy(p);rotation.copy(camera.quaternion)
     fov=camera.fov;lastTorch=torch;previousW=w;previousH=h
   }
   if(steady>=2){
     if(!cached){fx.bake(scene,camera);cached=true}
     fx.restore();camera.layers.set(0)
   }else{
     fx.begin();camera.layers.enable(1)
   }
   renderer.render(scene,camera)
   camera.layers.enable(1)
   renderer.clearDepth();renderer.render(hands,fp)
   fx.end(time,damage,low)
 }
 return {renderer,camera,scene,render,tracers}
}
