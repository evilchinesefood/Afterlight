import * as T from 'three'

// Ribbons on the world pass, anchored to the actual viewmodel and collision
// positions. Use constant pixel width so far trails remain legible.
export function makeTracers(scene,camera){
 const slots=Array.from({length:20},()=>({end:new T.Vector3(),start:new T.Vector3(),age:1}))
 // Each electric link can use at most two 12-section filaments. Ordinary
 // trails still submit one quad, and all trails share the same draw.
 const geo=new T.BufferGeometry(),indices=[],maxSections=slots.length*24
 const positions=new T.BufferAttribute(new Float32Array(maxSections*12),3)
 const uv=new T.BufferAttribute(new Float32Array(maxSections*12),3)
 for(let i=0;i<maxSections;i++){
   const j=i*4
   indices.push(j,j+1,j+2,j+2,j+1,j+3)
 }
 geo.setIndex(indices)
 geo.setAttribute('position',positions.setUsage(T.DynamicDrawUsage))
 geo.setAttribute('tint',uv.setUsage(T.DynamicDrawUsage))
 const ribbons=new T.Mesh(geo,new T.ShaderMaterial({
   vertexShader:`attribute vec3 tint; varying vec3 mark; varying float gain;
    void main(){mark=tint;gain=position.z;gl_Position=vec4(position.xy,-1.,1.);}`,
   fragmentShader:`varying vec3 mark; varying float gain;
    void main(){
     float d=abs(mark.x);
     float intensity=(.26*exp(-4.*d*d)+1.8*exp(-88.*d*d))*smoothstep(0.,.8,mark.y);
     vec3 light=mark.z>4.5?vec3(.32,2.21,4.86):mark.z>3.5?vec3(3.4,1.92,.55):
        mark.z>2.5?vec3(.42,2.44,1.76):vec3(2.9,1.33,.39);
     gl_FragColor=vec4(light*intensity*gain,1.);
    }`,
   // The near plane sits in front of the world but behind the hands.
   depthWrite:false,depthTest:true,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending
 }))
 ribbons.material.forceSinglePass=true;ribbons.frustumCulled=false;ribbons.renderOrder=80;ribbons.visible=false
 scene.add(ribbons)
 let slot=0
 const a=new T.Vector3(),b=new T.Vector3()
 function spawn(end,index,origin){
   const s=slots[slot++%slots.length]
   s.end.copy(end);s.age=0;s.index=index;s.fixed=!!origin;s.seed=slot*7.45
   if(origin)s.start.copy(origin)
 }
 function advance(dt,muzzle,w,h){
   let n=0
   for(const s of slots){
    const electric=s.index===5,duration=electric?.21:.105
    if(s.age>=duration)continue
    if(!s.age&&!s.fixed)s.start.set(muzzle?.x??.16,muzzle?.y??-.17,.84).unproject(camera)
    a.copy(s.start).project(camera);b.copy(s.end).project(camera)
    const t=s.age/duration
    s.age+=dt
    if(b.z>1||a.z>1)continue
    const x=(b.x-a.x)*w,y=(b.y-a.y)*h,l=Math.hypot(x,y)
    if(l<1)continue
    if(electric){
      // Keep the endpoints locked to the hit positions. Change only the
      // intermediate bends on each short pulse, even at high refresh rates.
      const sections=Math.min(12,Math.max(4,Math.ceil(l/34)))
      const bend=Math.min(l*.08,h*.035)
      for(let layer=0;layer<2;layer++){
        const width=(layer?9:22)*Math.max(1,h/820)
        const seed=s.seed+layer*43+Math.floor(t*6)*17
        const strength=(layer?.67:1.56)*(1-t)*(.91+.16*Math.cos(seed))
        let sx=a.x,sy=a.y
        for(let j=1;j<=sections;j++){
          const u=j/sections
          const k=j===sections?0:Math.sin(j*8.1+seed)*Math.cos(seed*.61+j*1.81)*bend/l
          const ex=a.x+(x*u+y*k)/w,ey=a.y+(y*u-x*k)/h
          const dx=width*y/(l*w),dy=-width*x/(l*h)
          for(let v=0;v<4;v++){
            const sign=v%2?1:-1
            positions.setXYZ(n,(v<2?sx:ex)+dx*sign,(v<2?sy:ey)+dy*sign,strength)
            uv.setXYZ(n++,sign,1,5)
          }
          sx=ex;sy=ey
        }
      }
      continue
    }
    const width=(s.index===1?8:11)*Math.max(1,h/820)
    const dx=width*y/(l*w),dy=-width*x/(l*h)
    const gain=(1-t)*(s.index===1?.57:1.2)
    const u=.055+.945*(1-(1-t)**1.65)
    a.lerp(b,u)
    for(let j=0;j<4;j++){
      const p=j<2?a:b,d=j%2?1:-1
      positions.setXYZ(n,p.x+dx*d,p.y+dy*d,gain)
      uv.setXYZ(n++,d,+(j>=2),s.index)
    }
   }
   ribbons.visible=!!n
   if(n){
     geo.setDrawRange(0,n*1.5)
     for(const a of [positions,uv]){
       a.clearUpdateRanges();a.addUpdateRange(0,n*3);a.needsUpdate=true
     }
   }
 }
 return {spawn,advance,reset(){for(const s of slots)s.age=1;ribbons.visible=false}}
}
