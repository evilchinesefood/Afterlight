import * as T from 'three'

// Tileable cloud density and stars. Build both once, with continuous
// derivatives at the texture seams, rather than running six octaves per pixel.
function weatherMap(){
 const size=512,src=new Float32Array(size*size),rgba=new Uint8Array(src.length*4)
 let state=769
 function random(){state=state*16807%2147483647;return state/2147483647}
 for(let i=0;i<src.length;i++)src[i]=random()
 for(let scale=32;scale>=1;scale>>=1){
   const span=size/scale,mask=span-1,weight=.5*Math.pow(scale/32,.82)
   for(let y=0;y<size;y++){
     const row=Math.floor(y/scale),a=row*span,b=((row+1)&mask)*span
     let v=y/scale-row;v=v*v*(3-2*v)
     for(let x=0;x<size;x++){
       const col=Math.floor(x/scale),c=(col+1)&mask
       let u=x/scale-col;u=u*u*(3-2*u)
       const h=(1-v)*((1-u)*src[a+col]+u*src[a+c])+v*((1-u)*src[b+col]+u*src[b+c])
       const i=4*(y*size+x)
       rgba[i]=Math.min(255,rgba[i]+Math.round(h*weight*229))
       if(scale===1){
         rgba[i+1]=src[i>>2]>.9965?255:0
         rgba[i+2]=random()*255
         rgba[i+3]=255
       }
     }
   }
 }
 const tex=new T.DataTexture(rgba,size,size)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.needsUpdate=true
 return tex
}

const skyFragment=`
 varying vec3 dir;
 uniform sampler2D field;
 uniform float clock,night,dusk,rain,bolt;
 uniform vec3 horizon,zenith,axis;
 void main(){
   vec3 ray=normalize(dir);
   float h=max(0.,ray.y);
   float d=distance(ray,axis);
   vec2 uv=ray.xz/(h+.135)*.105;
   vec2 wind=vec2(.0014,.00038)*clock;
   float cloud=texture2D(field,uv+wind).r*.8+texture2D(field,uv*2.7+wind*1.5).r*.2;
   float veil=smoothstep(.404,.72,cloud+.19*rain)*smoothstep(.02,.24,h);
   vec3 sky=mix(horizon,zenith,smoothstep(.01,.76,h));
   vec3 deck=mix(vec3(.47,.49,.55),vec3(.27,.103,.121),dusk);
   deck=mix(deck,vec3(.105,.136,.184),rain);
   deck=mix(deck,vec3(.017,.028,.055),night*.98);
   deck*=max(.19,1.-1.4*(cloud-.4));
   float disk=1.-smoothstep(.037,.041,d);
   vec3 sun=vec3(1.,.52,.22)*(.21/(d+.075)+9.6*disk)*(1.-.84*rain);
   vec3 moon=vec3(.58,.79,1.)*(.018/(d+.054)+1.4*disk);
   if(night>.01){
      vec2 stars=ray.xz/(1.+h)*.83;
      vec2 sampleGB=texture2D(field,stars).gb;
      sky+=vec3(.6,.8,1.)*sampleGB.x*sampleGB.y*smoothstep(.03,.45,h)*night;
      moon*=.76+.55*texture2D(field,ray.xy*2.6).r;
   }
   vec3 scatter=mix(sun,moon,night);
   scatter*=1.-.69*veil;
   vec3 c=mix(sky,deck,veil)+scatter*smoothstep(-.04,.18,h);
   c+=bolt*vec3(.43,.61,.98)*(.22+veil);
   gl_FragColor=vec4(c,1.);
 }
`

const fallback={sun:.74,dusk:0,night:0,rain:0,fog:.18,outage:0,phase:15.5/24}
const {sin,cos,PI}=Math
export function sky(scene,sun,skyLight){
 const axis=new T.Vector3(),previous=new T.Vector3()
 scene.userData.lightAxis=axis
 const horizon=scene.fog.color,zenith=new T.Color()
 const uniforms={field:{value:weatherMap()},horizon:{value:horizon},zenith:{value:zenith},axis:{value:axis},
   clock:{value:0},night:{value:0},dusk:{value:0},rain:{value:0},bolt:{value:0}}
 // Interpolate the ray itself across the viewport. The camera rotation
 // applies equally to the live view and the wider cached field of view.
 const triangle=new T.BufferGeometry()
 triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const dome=new T.Mesh(triangle,new T.ShaderMaterial({
   uniforms,depthWrite:false,
   vertexShader:`
     varying vec3 dir;
     void main(){
       vec2 slope=position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
       dir=vec3(slope,-1.)*mat3(viewMatrix);
       gl_Position=vec4(position.xy,1.,1.);
     }`,
   fragmentShader:skyFragment
 }))
 dome.layers.set(1);dome.frustumCulled=false;dome.renderOrder=1000;scene.add(dome)
 const colors={}
 for(const [k,n] of Object.entries({
   haze:0x8faaba,warm:0xffb87d,rose:0xff8255,storm:0x7494aa,blue:0x314d67,
   high:0x4c7fab,late:0x35345d,midnight:0x0b162b,cloud:0x4d5a6d,
   noon:0xffeacd,gold:0xffbe82,copper:0xff7840,silver:0xa4cfff,
   upper:0xbddaff,lower:0xaf937b,earth:0x465574,moon:0x83a9df,flare:0x98bfff
 }))colors[k]=new T.Color(n)
 const C=colors,stormFlash=new T.Color()
 function update(state,camera,forward,low,balanced){
   const climate=state.climate||fallback
   scene.userData.climate=climate
   const {night,dusk,rain,fog,sun:day,phase,lightning=0}=climate
   const a=2*PI*phase
   // Northwest sunset and a rising blue moon on the same skyline.
   const x=(.73*cos(a)+.29)*(1-night)+(.074-.62*sin(a))*night
   axis.set(x,.067+.45*day*day+night*(.18+.104*cos(a)), -1).normalize()
   const facing=Math.max(0,forward.dot(axis))
   const toward=facing*facing
   const clear=1-rain*.7
   const evening=Math.min(1,(1-day)*3.3)
   horizon.copy(C.haze).lerp(C.warm,toward*.83*evening).lerp(C.rose,dusk*(.3+.42*toward))
     .lerp(C.storm,rain*.62).lerp(C.blue,night).add(stormFlash.copy(C.flare).multiplyScalar(lightning*.38))
   zenith.copy(C.high).lerp(C.late,dusk).lerp(C.cloud,rain).lerp(C.midnight,night)
   scene.fog.density=(balanced?.019:low?.025:.0147)+fog*.014+rain*.004+night*.002
   uniforms.clock.value=state.time;uniforms.dusk.value=dusk;uniforms.night.value=night
   uniforms.rain.value=rain;uniforms.bolt.value=lightning
   sun.color.copy(C.noon).lerp(C.gold,evening).lerp(C.copper,dusk).lerp(C.silver,night)
   sun.intensity=(1-night)*(2.3+day*1.67)*clear+night*(.86-rain*.22)+lightning*3.1
   sun.shadow.intensity=.95-.17*rain-.12*night
   skyLight.color.copy(C.upper).lerp(C.moon,night)
   skyLight.groundColor.copy(C.lower).lerp(C.earth,night)
   skyLight.intensity=1.55-.16*dusk-.12*rain-.82*night+1.5*lightning
   const shifted=axis.dot(previous)<(low?.994:.9992)
   if(shifted)previous.copy(axis)
   return shifted
 }
 return {update,axis}
}
