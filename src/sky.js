import * as T from 'three'

// The spare alpha channel stores a forked lightning channel. Subdivide
// long leaps first, then add smaller deviations to the descending branches.
function lightningMap(pixels,size,random){
 function fork(x,y,u,v,spread,level,energy){
   if(level){
     const a=(x+u)*.5+(random()-.5)*spread,b=(y+v)*.5
     fork(x,y,a,b,spread*.58,level-1,energy)
     fork(a,b,u,v,spread*.58,level-1,energy)
     if(energy>.9&&level===4&&random()>.19){
       const shift=(.07+.235*random())*size*(Math.floor(b*8/size)%2?1:-1)
       fork(a,b,a+shift,b-size*(.076+.21*random()),size*.102,5,.37+.37*random())
     }
     return
   }
   const steps=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))))
   for(let i=0;i<=steps;i++){
     const sx=x+(u-x)*i/steps,sy=y+(v-y)*i/steps
     const cx=Math.round(sx),cy=Math.round(sy)
     if(cx<3||cy<3||cx>=size-3||cy>=size-3)continue
     for(let j=cy-2;j<=cy+2;j++)for(let k=cx-2;k<=cx+2;k++){
       const index=4*(j*size+k)+3,d=(k-sx)**2+(j-sy)**2
       pixels[index]=Math.max(pixels[index],255*energy/(1+d*2.4))
     }
   }
 }
 fork(size*.57,size-5,size*.46,3,size*.27,7,1)
}

// Tileable cloud density and stars. Build once with continuous derivatives
// at the texture seams. The cloud field moves independently of the bolts.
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
       }
     }
   }
 }
 lightningMap(rgba,size,random)
 const tex=new T.DataTexture(rgba,size,size)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.needsUpdate=true
 return tex
}

const skyFragment=`
 varying vec3 dir;
 uniform sampler2D field;
 uniform float clock,night,dusk,rain,bolt,detailed;
 uniform vec3 horizon,zenith,axis,skyglow;
 uniform vec4 strike;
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
      sky+=vec3(.6,.8,1.)*sampleGB.x*sampleGB.y*smoothstep(.03,.45,h)*night*(1.-.84*rain);
      moon*=.76+.55*texture2D(field,ray.xy*2.6).r;
   }
   vec3 scatter=mix(sun,moon,night);
   scatter*=1.-.69*veil;
   vec3 c=mix(sky,deck,veil)+scatter*smoothstep(-.04,.18,h);
   // A lower bank of moving cloud hides a portion of the sky during
   // showers. Sunlit edges retain a copper tint through the blue hour.
   if(detailed>.5&&rain>.01){
     vec2 scud=uv*vec2(.59,1.04)+wind*2.3+vec2(.28,.15);
     float body=texture2D(field,scud).r;
     float edge=texture2D(field,scud+axis.xz*.016).r;
     float mass=.74*body+.26*cloud;
     float thickness=smoothstep(.32,.71,mass+.105*rain);
     float coverage=rain*smoothstep(.018,.28,h)*thickness;
     float forward=max(dot(axis,ray),0.);
     float rim=max(0.,body-edge)*(.33+forward*forward);
     vec3 lining=mix(vec3(.41,.58,.77),vec3(1.6,.51,.12),dusk);
     lining=mix(lining,vec3(.21,.36,.54),night);
     vec3 base=mix(vec3(.093,.132,.2),vec3(.009,.016,.029),night);
     vec3 under=base*(1.32-.69*thickness)+lining*(.4*rim+.063*(1.-thickness));
     c=mix(c,under,.83*coverage);
     c+=lining*rim*coverage*.54;
   }
   // Low cloud catches a little spill from restored districts at night.
   float spill=skyglow.z+max(0.,dot(skyglow.xy,ray.xz));
   c+=vec3(1.,.395,.115)*spill*(1.-smoothstep(.01,.34,h))*(.44+.56*veil);
   if(bolt>0.){
     float toward=max(0.,dot(ray.xz,strike.xy));
     float lobe=toward*toward;
     lobe*=lobe;
     vec3 light=vec3(.43,.61,.98)*bolt;
     c+=light*(.22+veil)*(.32+.49*lobe);
     if(toward>.7){
       vec2 coord=vec2(dot(ray.xz,vec2(-strike.y,strike.x))*strike.z+.5,h*strike.w);
       float arc=texture2D(field,coord).a;
       float bounds=(1.-smoothstep(.36,.49,abs(coord.x-.5)))*
                    (1.-smoothstep(.62,.98,coord.y))*smoothstep(.0,.048,h);
       c+=light*arc*bounds*12.;
     }
   }
   gl_FragColor=vec4(c,1.);
 }
`

const fallback={sun:.74,dusk:0,night:0,rain:0,fog:.18,outage:0,phase:15.5/24}
const {sin,cos,PI}=Math
export function sky(scene,sun,skyLight){
 const axis=new T.Vector3(),previous=new T.Vector3()
 scene.userData.lightAxis=axis
 const horizon=scene.fog.color,zenith=new T.Color()
 const strike=scene.userData.strike=new T.Vector4(0,-1,2,1.65)
 const skyglow=scene.userData.skyglow=new T.Vector3()
 const uniforms={field:{value:weatherMap()},horizon:{value:horizon},zenith:{value:zenith},axis:{value:axis},
   strike:{value:strike},skyglow:{value:skyglow},detailed:{value:0},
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
   uniforms.detailed.value=low?0:1
   if(lightning>0){
     // Both return strokes share the same path, even across save/load.
     const event=Math.floor((state.time+9.1)/19.7),angle=(event-4)*2.58+.063
     strike.set(sin(angle),-cos(angle),event%2?-2.54:2.1,1.75+.31*sin(event))
   }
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
