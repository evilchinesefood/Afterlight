import * as T from 'three'
import {ammoScale,weapons} from './arsenal.js'

// Four vertices per inlay in both versions of a prop. A changed count
// recolors the existing mesh without redrawing a canvas or adding a pass.
const glyphs=[63,6,91,79,102,109,125,7,127,111]
const ink=new T.Color(0x293433),off=new T.Color(0x42251f)
const teal=new T.Color(0x71ffdc).multiplyScalar(1.45)
const honey=new T.Color(0xffaf47).multiplyScalar(1.42)
const alert=new T.Color(0xff4527).multiplyScalar(1.95)
const ember=new T.Color(0xbd2515)
const limit=[3,2,6,5,2,1].map(n=>n*ammoScale)
const segments=[12,6,0,7,8,6]
const partial=new T.Color()
const cyan=new T.Color(0x54eaff).multiplyScalar(1.48)
export function readout(geometry){
  const lights=geometry.userData.lights
  if(!lights?.length)return
  const color=geometry.attributes.color
  const first=lights[0][0],end=lights.at(-1)[0]+4
  color.setUsage(T.DynamicDrawUsage)
  return (index,count,capacity=weapons[index].mag)=>{
    const fill=segments[index]*count/capacity
    const low=count<=limit[index]
    const on=low?alert:index===5?cyan:index===4||index===1?honey:teal
    for(const [start,id] of lights){
      const digit=id<7?Math.floor(count/10):count%10
      const lit=index===2?glyphs[digit]&(1<<(id%7)):id<fill
      const dim=!count?ember:index===1?off:ink
      // A segment can represent multiple counts. Dim the fractional one
      // so the display still responds immediately after a full pickup.
      const c=!lit?dim:index!==2&&fill<id+1?partial.copy(dim).lerp(on,fill-id):on
      for(let i=start;i<start+4;i++)color.setXYZ(i,c.r,c.g,c.b)
    }
    color.clearUpdateRanges()
    color.addUpdateRange(first*3,(end-first)*3)
    color.needsUpdate=true
  }
}

// Slim seven-segment numerals fitted to the rear ceramic housing.
export function panel(b){
  const strokes=[[0,.64,.57,.15],[.32,.32,.14,.54],[.32,-.32,.14,.54],
    [0,-.64,.57,.15],[-.32,-.32,.14,.54],[-.32,.32,.14,.54],[0,0,.57,.14]]
  for(let i=0;i<14;i++){
    const [x,y,w,h]=strokes[i%7]
    b.lamp(i,1.76+x+(i<7?-.51:.51),10.64+y,-1.66,w,h)
  }
}

// The aiming mark is a function of the view ray through the glass. Its
// center doesn't skate with the housing, and the frame clips it naturally.
export function prism(map){
  return new T.ShaderMaterial({
    uniforms:{lens:{value:map}},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 vUv;
      varying vec3 eye;
      void main(){
        vUv=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 vUv;
      varying vec3 eye;
      uniform sampler2D lens;
      void main(){
        vec2 ray=eye.xy/max(.001,-eye.z);
        float d=length(ray);
        float aa=max(.0007,.65*fwidth(d));
        float dotMask=1.-smoothstep(.0042-aa,.0042+aa,d);
        float arc=(1.-smoothstep(.0011,.0011+aa,abs(d-.024)))
                 *smoothstep(.005,.007,min(abs(ray.x),abs(ray.y)));
        float halo=.19/(1.+dot(ray,ray)*35000.);
        vec4 g=texture2D(lens,vUv);
        float band=abs(vUv.y-.54*vUv.x-.38+ray.x*.94);
        g.rgb+=vec3(.09,.19,.22)*(1.-smoothstep(0.,.15,band));
        vec3 reflection=g.rgb*g.a*.65;
        // Compose the two luminous marks over the tinted lens in linear light.
        vec3 light=vec3(.34,.88,.81)*arc*.7+vec3(1.,.013,.006)*(dotMask*2.1+halo);
        float alpha=max(g.a*.65,max(dotMask,arc*.63));
        gl_FragColor=vec4((reflection+light)/max(.01,alpha),alpha);
      }`
  })
}
