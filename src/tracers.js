import * as T from 'three'

// Ribbons on the world pass, anchored to the actual viewmodel and collision
// positions. Use constant pixel width so far trails remain legible.
export function makeTracers(scene,camera){
 const slots=Array.from({length:20},()=>({end:new T.Vector3(),start:new T.Vector3(),age:1}))
 const geo=new T.BufferGeometry(),indices=[]
 const positions=new T.BufferAttribute(new Float32Array(slots.length*12),3)
 const uv=new T.BufferAttribute(new Float32Array(slots.length*8),2)
 for(let i=0;i<slots.length;i++){
   const j=i*4
   indices.push(j,j+1,j+2,j+2,j+1,j+3)
 }
 geo.setIndex(indices)
 geo.setAttribute('position',positions.setUsage(T.DynamicDrawUsage))
 geo.setAttribute('uv',uv.setUsage(T.DynamicDrawUsage))
 const ribbons=new T.Mesh(geo,new T.ShaderMaterial({
   vertexShader:`varying vec2 mark; varying float gain;
    void main(){mark=uv;gain=position.z;gl_Position=vec4(position.xy,-1.,1.);}`,
   fragmentShader:`varying vec2 mark; varying float gain;
    void main(){
     float d=abs(mark.x);
     float intensity=(.26*exp(-4.*d*d)+1.8*exp(-88.*d*d))*smoothstep(0.,.8,mark.y);
     gl_FragColor=vec4(vec3(2.9,1.33,.39)*intensity*gain,1.);
    }`,
   // The near plane sits in front of the world but behind the hands.
   depthWrite:false,depthTest:true,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending
 }))
 ribbons.material.forceSinglePass=true;ribbons.frustumCulled=false;ribbons.renderOrder=80;ribbons.visible=false
 scene.add(ribbons)
 let slot=0
 const a=new T.Vector3(),b=new T.Vector3()
 function spawn(end,index){
   const s=slots[slot++%slots.length]
   s.end.copy(end);s.age=0;s.index=index
 }
 function advance(dt,muzzle,w,h){
   let n=0
   for(const s of slots){
    if(s.age>=.105)continue
    if(!s.age)s.start.set(muzzle?.x??.16,muzzle?.y??-.17,.84).unproject(camera)
    a.copy(s.start).project(camera);b.copy(s.end).project(camera)
    const t=s.age/.105
    s.age+=dt
    if(b.z>1||a.z>1)continue
    const x=(b.x-a.x)*w,y=(b.y-a.y)*h,l=Math.hypot(x,y)
    if(l<1)continue
    const width=(s.index===1?8:11)*Math.max(1,h/820)
    const dx=width*y/(l*w),dy=-width*x/(l*h)
    const gain=(1-t)*(s.index===1?.57:1.2)
    const u=.055+.945*(1-(1-t)**1.65)
    a.lerp(b,u)
    for(let j=0;j<4;j++){
      const p=j<2?a:b,d=j%2?1:-1
      positions.setXYZ(n,p.x+dx*d,p.y+dy*d,gain)
      uv.setXY(n++,d,+(j>=2))
    }
   }
   ribbons.visible=!!n
   if(n){geo.setDrawRange(0,n*1.5);positions.needsUpdate=uv.needsUpdate=true}
 }
 return {spawn,advance,reset(){for(const s of slots)s.age=1;ribbons.visible=false}}
}
