import * as T from 'three'
import {stations} from './grid.js'

// The red channel describes shallow depressions, green is the rough broken
// pavement and blue holds droplets. Noise wraps exactly across tile edges.
function roadNoise(){
  const s=256, pixels=new Uint8Array(s*s*4)
  let seed=43
  const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
  const grids=[5,12,25,54].map(n=>{
    const field=Float32Array.from({length:n*n},r)
    function get(x,y){return field[(y%n)*n+x%n]}
    return (x,y)=>{
      const i=x*n/s,j=y*n/s,a=i|0,b=j|0
      return mix(mix(get(a,b),get(a+1,b),i-a),mix(get(a,b+1),get(a+1,b+1),i-a),j-b)
    }
  })
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){
    const k=(x+y*s)*4
    const b=grids[2](x,y),d=grids[3](x,y)
    pixels[k]=255*(.54*grids[0](x,y)+.25*grids[1](x,y)+.14*b+.07*d)
    pixels[k+1]=255*(.25*r()+.75*d)
    pixels[k+2]=255*r()
    pixels[k+3]=255
  }
  const tex=new T.DataTexture(pixels,s,s)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  return tex
}

function shared(ctx){
  return ctx.streetUniforms||= {
    streetTime:{value:0},moisture:{value:0},darkness:{value:0},
    circuits:{value:0},duskLight:{value:0},showers:{value:0},ruts:{value:roadNoise()},
    facadePower:{value:new T.Vector3()},stormFlash:{value:0},
    mirrorBeam:{value:ctx.scene.userData.lightAxis||new T.Vector3(0,.25,-1)},
    stormDir:{value:ctx.scene.userData.strike||new T.Vector4(0,-1,2,1.75)}
  }
}

// Analytic reflections. Intersect reflected eye rays against the four
// facades bordering the current intersection. This avoids a second scene
// traversal and works for buildings outside the player's field of view.
export function wetRoad(ctx,asphalt,pavement){
  const sharedUniforms=shared(ctx)
  for(const material of [asphalt,pavement]){
    const prior=material.onBeforeCompile
    material.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer)
      Object.assign(shader.uniforms,sharedUniforms)
      shader.uniforms.runoff={value:material===asphalt?1:.48}
      const high=!material.userData.fast
      shader.vertexShader='varying vec3 roadPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        roadPos = (modelMatrix * vec4(transformed,1.)).xyz;
      `)
      shader.fragmentShader=`
        varying vec3 roadPos;
        uniform sampler2D ruts;
        uniform float moisture,darkness,duskLight,showers,streetTime,runoff,circuits;
        uniform vec3 mirrorBeam,facadePower;
        uniform vec4 stormDir;
        uniform float stormFlash;
      `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float depth=moisture*runoff;
        vec3 roadNoise=depth>0.?texture2D(ruts,roadPos.xz*.088).rgb:vec3(0.);
        float puddle=smoothstep(.58-depth*.25,.74-depth*.25,roadNoise.r)*depth;
        diffuseColor.rgb*=1.-depth*.3-puddle*.13;
        roughnessFactor=mix(roughnessFactor,.155,puddle*.75);
      `).replace('#include <opaque_fragment>',`
        if(depth>.02){
          vec3 eye=normalize(roadPos-cameraPosition);
          vec3 sampleNoise=texture2D(ruts,roadPos.xz*vec2(.36,.48)+vec2(.0,streetTime*.08)).rgb;
          vec2 ray=normalize(eye.xz+vec2(.0001));
          vec2 toward=sign(ray+vec2(.00001));
          vec2 nextEdge=mod(vec2(8.5)-toward*roadPos.xz,36.) / max(abs(ray),vec2(.001));
          vec2 steps=vec2(nextEdge.x,nextEdge.y);
          // Skip a wall wherever the cross street continues through the grid.
          vec2 other=abs(mod(roadPos.zx+ray.yx*steps+18.,36.)-18.);
          steps+=step(other,vec2(8.1))*100.;
          float dist=min(steps.x,steps.y);
          vec2 hit=roadPos.xz+ray*dist;
          float height=dist*(-eye.y)/max(.04,length(eye.xz));
          vec2 coords=vec2(steps.x<steps.y?hit.y:hit.x,height);
          coords+=vec2(roadNoise.g-.5,sampleNoise.g-.5)*(.57+.65*showers);
          float roof=14.+8.*fract(floor(coords.x/18.)*.471);
          float city=max(abs(hit.x),abs(hit.y));
          float east=max(abs(hit.x-108.),abs(hit.y))+36.;
          float facade=(1.-smoothstep(roof-1.,roof+1.,coords.y))*
                       (1.-smoothstep(27.,48.,dist))*
                       (1.-smoothstep(63.,65.,min(city,east)));
          // Warm lit rooms interrupt the cold reflected skyline. Keep
          // divisions stable in facade coordinates as the eye moves.
          vec2 cell=coords*vec2(.335,.31);
          vec2 windowUv=abs(fract(cell)-.5);
          float windowPane=1.-smoothstep(.21,.36,max(windowUv.x,windowUv.y));
          vec3 skyWet=mix(mix(vec3(.42,.57,.68),vec3(1.2,.57,.28),duskLight),vec3(.016,.045,.095),darkness);
          vec3 returned=mix(skyWet,skyWet*(.065+windowPane*.31),facade);
          float windowLight=step(.82,fract(dot(floor(cell),vec2(.743,.219))));
          // Use the reflected block's circuit. Crossing a road boundary
          // must not switch every window in the viewer's field at once.
          float feed=hit.x< -36.?facadePower.x:hit.x>=36.?facadePower.z:facadePower.y;
          returned+=vec3(.71,.32,.10)*windowPane*windowLight*facade*(darkness+.48*duskLight)*max(feed,1.-circuits);
          ${high?`
          // A long broken path of reflected sky across the open road.
          // Keep the glints pinned to the surface as the viewer turns.
          vec2 transverse=vec2(-ray.y,ray.x);
          float chop=(sampleNoise.g-.5)*.15+(roadNoise.g-.5)*.114;
          float dx=abs(dot(transverse,mirrorBeam.xz)+chop);
          float path=(1.-facade)*smoothstep(.68,.96,dot(ray,mirrorBeam.xz))*
                     (1.-smoothstep(.01,.177,dx))*(.28+.72*sampleNoise.b);
          returned+=mix(vec3(.89,.33,.085),vec3(.20,.32,.51),darkness)*
                    path*(.36+.64*showers);
          if(stormFlash>0.){
            float flash=abs(dot(transverse,stormDir.xy)+chop*.73);
            float strike=smoothstep(.84,.98,dot(ray,stormDir.xy))*(1.-smoothstep(.0,.127,flash));
            returned+=stormFlash*vec3(.36,.58,.96)*(.14+1.4*strike)*(1.-.86*facade);
          }
          `:''}
          float grazing=max(0.,1.+eye.y);
          float fresnel=grazing*grazing*grazing;
          float frac=clamp((.12*depth+puddle)*(.15+.65*fresnel),0.,.82);
          outgoingLight+=returned*frac*(.78+.54*roadNoise.g);
          outgoingLight+=skyWet*showers*puddle*.25*smoothstep(.9,1.,sampleNoise.b);
        }
        #include <opaque_fragment>
      `)
    }
  }
}

// One transparent draw contains all bulbs, reflected streaks, pools and mist.
// The reflection point lies where a ray to the mirrored light crosses y=0.
export function streetLights(ctx,lamps){
  const coords=[],uvs=[],types=[],colors=[],indices=[],sources=[]
  for(const [x,y,z,hue,id] of lamps){
    const start=types.length/2
    for(const mode of [0,1,2,3]){
      if(mode===3&&id<0)continue
      if(mode===1&&id<0&&id!==-3)continue
      const offset=types.length/2,c=new T.Color(hue)
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        coords.push(x,y,z);uvs.push(a,b)
        types.push(mode,id);colors.push(c.r,c.g,c.b)
      }
      indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
    }
    if(id>=-1)sources.push({x,z,start,end:types.length/2})
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.index.setUsage(T.DynamicDrawUsage)
  const feeds=new T.BufferAttribute(new Uint8Array(types.length/2),1)
  geometry.setAttribute('restored',feeds)
  for(const [key,data,size] of [['position',coords,3],['uv',uvs,2],['emitter',types,2],['hue',colors,3]]){
    geometry.setAttribute(key,new T.Float32BufferAttribute(data,size))
  }
  const uniforms=shared(ctx)
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float darkness,duskLight,moisture,circuits,streetTime,showers;
      attribute vec3 hue;
      attribute vec2 emitter;
      attribute float restored;
      varying vec3 radiance;
      varying vec2 st,ground;
      varying float kind;
      void main(){
        kind=emitter.x;
        float id=emitter.y;
        float t=streetTime;
        float distanceToLight=length(cameraPosition.xz-position.xz);
        float level=smoothstep(.02,.54,darkness+.72*duskLight);
        float intensity=1.;
        if(id>=0.&&restored>.5){
          intensity=.24+level*1.08;
        }else if(id>=0.){
          float threshold=.14+.84*fract(id*.417+.77);
          float outage=1.-smoothstep(threshold-.08,threshold,circuits);
          float flicker=fract(sin(floor(t*13.)+id*23.)*482.12);
          float faults=.16*duskLight+.68*(1.-smoothstep(.0,.16,abs(circuits-threshold)));
          intensity=level*outage*(.97+.03*sin(t*21.+id))*mix(1.,.075,step(flicker,faults));
        }else if(id==-1.)intensity=mix(.37,1.,level)*max(restored,1.-smoothstep(.56,.69,circuits));
        else if(id==-2.)intensity=.45+.5*level+.27*sin(t*6.28+hue.b*3.14);
        else intensity=.63+.26*sin(t*12.)+.13*cos(t*25.);
        float fade=1.-smoothstep(27.,52.,distanceToLight);
        if(kind>2.5){
          intensity*=level*(.24+showers)*smoothstep(1.,3.7,distanceToLight)*
                     (1.-smoothstep(14.,28.,distanceToLight));
        }else if(kind>1.5){
          intensity*=moisture*fade;
          if(distanceToLight<1.5)intensity=0.;
        }
        radiance=hue*intensity*fade;
        if(restored>.5&&id>=0.)radiance*=vec3(1.18,1.11,1.);
        st=uv;
        ground=vec2(0.);
        if(intensity*fade<.002){
          gl_Position=vec4(3.,3.,3.,1.);
          return;
        }
        vec3 world=position;
        if(kind<.5){
          vec4 mv=viewMatrix*vec4(world,1.);
          float size=id>=0.?1.35:(id==-3.?2.5:.75);
          mv.xy+=uv*size;
          gl_Position=projectionMatrix*mv;
        }else if(kind>2.5){
          vec2 axis=normalize(position.xz-cameraPosition.xz+vec2(.0001));
          world.xz+=vec2(-axis.y,axis.x)*uv.x*3.;
          world.y*=.5+.5*uv.y;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }else{
          if(kind<1.5)world.xz+=uv*(id==-3.?3.9:5.2+.65*restored);
          else{
            vec2 along=(position.xz-cameraPosition.xz)/max(distanceToLight,.01);
            vec2 left=vec2(along.y,-along.x);
            float k=cameraPosition.y/(cameraPosition.y+position.y);
            float len=clamp(distanceToLight*.27,.4,4.2);
            world.xz=cameraPosition.xz+along*(distanceToLight*k+uv.y*len)
                  +left*uv.x*(.31+.018*distanceToLight);
          }
          ground=world.xz;
          world.y=.021;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }
      }`,
    fragmentShader:`
      uniform sampler2D ruts;
      uniform float streetTime,showers;
      varying vec3 radiance;
      varying vec2 st,ground;
      varying float kind;
      void main(){
        float r2=dot(st,st);
        float d=max(0.,1.-r2);
        float power;
        if(kind<.5){
          power=d*d*(.095+.014/(r2+.0025)+2.*max(0.,1.-118.*r2));
        }else if(kind<1.5){
          power=.21*d*d*(.38+texture2D(ruts,ground*.22).g);
        }else if(kind>2.5){
          float up=st.y*.5+.5;
          float edge=abs(st.x)/(.08+.92*(1.-up));
          power=.024*(1.-smoothstep(.0,1.,edge))*(.42+.58*up);
          power*=smoothstep(.0,.12,up)*(1.-smoothstep(.94,1.,up));
        }else{
          vec3 noise=texture2D(ruts,ground*vec2(.27,.63)+vec2(.0,streetTime*.03*showers)).rgb;
          float x=abs(st.x+(noise.g-.5)*.55);
          float bands=smoothstep(.21,.85,noise.b*.5+noise.r*.5);
          float core=max(0.,1.-3.*x);
          power=2.3*d*d*bands*(.11+.89*core);
          power+=showers*d*d*core*core*(.21+.33*noise.b);
        }
        gl_FragColor=vec4(radiance,power);
      }`
  })
  material.forceSinglePass=true
  const bulbs=new T.Mesh(geometry,material)
  bulbs.frustumCulled=false;bulbs.renderOrder=1
  ctx.scene.add(bulbs)
  // The vertex shader fades to zero at 52 m. Only rebuild the compact
  // index list when the player walks two metres or the circuit state
  // changes. Keep nearby lights behind the eye for reflected streaks.
  // A single probe per district detects a restored/broken feed. Classification
  // of individual emitters always comes from the same grid as the player.
  let lastX=1e4,lastZ=1e4,lastWeather,lastMask=0
  return (time,c,eye)=>{
    const lampsOn=c.night+.72*c.dusk>.02
    const wet=c.rain+c.dusk+c.night>0
    const blackout=c.outage>=.986
    const mist=lampsOn&&!ctx.scene.userData.fast
    const skyglow=ctx.scene.userData.skyglow
    let mask=0
    if(skyglow)skyglow.set(0,0,0)
    if(ctx.gridAt)for(let k=0;k<stations.length;k++){
      const {x,z}=stations[k]
      if(!ctx.gridAt(x,z))continue
      mask|=1<<k
      if(mist&&eye&&skyglow){
        const dx=x-eye.x,dz=z-eye.z,d2=dx*dx+dz*dz
        const lift=.068*(.38+c.rain*.62)*(c.night+.28*c.dusk)/(1+.00031*d2)
        const gain=lift/(12+Math.sqrt(d2))
        skyglow.x+=dx*gain;skyglow.y+=dz*gain;skyglow.z+=lift*.32
      }
    }
    if(lastMask!==mask){
      lastMask=mask
      for(const {x,z,start,end} of sources)feeds.array.fill(ctx.gridAt?.(x,z)?1:0,start,end)
      feeds.needsUpdate=true
      uniforms.facadePower.value.set((mask>>1)&1,mask&1,(mask>>2)&1)
    }
    const weather=mask*16+Number(blackout)*8+Number(mist)*4+Number(lampsOn)*2+Number(wet)
    if(eye&&(weather!==lastWeather||(eye.x-lastX)**2+(eye.z-lastZ)**2>4)){
      lastX=eye.x;lastZ=eye.z;lastWeather=weather
      let n=0
      for(let j=0;j<indices.length;j+=6){
        const i=indices[j]
        const mode=types[2*i],id=types[2*i+1]
        if(!feeds.array[i]&&((!lampsOn&&id>=0)||(blackout&&id>=-1)))continue
        if((!wet&&mode===2)||(!mist&&mode===3))continue
        if((coords[3*i]-lastX)**2+(coords[3*i+2]-lastZ)**2>(mode===3?30*30:54*54))continue
        for(let k=0;k<6;k++)geometry.index.array[n++]=indices[j+k]
      }
      bulbs.visible=n>0
      geometry.setDrawRange(0,n)
      if(n){
        geometry.index.clearUpdateRanges()
        geometry.index.addUpdateRange(0,n)
        geometry.index.needsUpdate=true
      }
    }
    uniforms.streetTime.value=time
    uniforms.darkness.value=c.night
    uniforms.duskLight.value=c.dusk
    uniforms.circuits.value=c.outage
    uniforms.stormFlash.value=c.lightning||0
    uniforms.showers.value=c.rain
    uniforms.moisture.value=Math.min(1,c.rain*.87+c.dusk*.16+c.night*.27)
  }
}
