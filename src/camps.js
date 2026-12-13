import * as T from 'three'

// Both camps face the centre of Main. Local +z is the mouth of the tent.
export function camps(ctx){
 const pi=Math.PI, V=T.Vector3
 const canvas=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const glow=new T.MeshBasicMaterial({vertexColors:true})
 let seed=1234
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function painted(w,h,draw){
   const c=document.createElement('canvas')
   c.width=w;c.height=h;draw(c.getContext('2d',{willReadFrequently:true}))
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
   return t
 }
 const paper=painted(512,1280,g=>{
   for(let i=0;i<2;i++){
     g.save();g.translate(0,i*640)
     g.fillStyle='#dcc9a1';g.fillRect(0,0,512,640)
     for(let j=0;j<4000;j++){
       g.fillStyle=rand()>.5?'#78503326':'#fff2d63a'
       g.fillRect(rand()*511,rand()*639,rand()*6,rand()*3)
     }
     g.fillStyle='#a451364f';g.fillRect(61,0,3,640)
     g.fillStyle='#3a58774a'
     for(let y=108;y<632;y+=47)g.fillRect(0,y,512,2)
     const text=i?['North Camp','We heard them','on the radio.','','They kept calling','the same names.','','I had to turn','it off.']:['South Camp','Three more left','at first light.','','Keep the fire','burning.','','They know to','look for smoke.']
     text.forEach((line,j)=>{
       g.save();g.translate(74+rand()*14,104+j*47);g.rotate(-.055*rand())
       g.font=j?'italic 42px serif':'bold italic 63px serif'
       g.fillStyle=j?'#242831':'#8c3023'
       for(const ch of line){
         g.fillText(ch,0,rand()*4);g.translate(g.measureText(ch).width-1,0)
       }
       g.restore()
     })
     g.strokeStyle='#862d21';g.lineWidth=6;g.beginPath()
     g.moveTo(70,120);g.lineTo(415,104);g.lineTo(320,115);g.stroke()
     g.strokeStyle='#894d2a44';g.lineWidth=9;g.beginPath();g.arc(465,582,102,0,pi*2);g.stroke()
     g.restore()
   }
 })
 const pages=new T.MeshBasicMaterial({map:paper})
 const halo=new T.MeshBasicMaterial({map:painted(128,128,g=>{
   const a=g.createRadialGradient(64,64,0,64,64,64)
   a.addColorStop(0,'#ff962eaa');a.addColorStop(.3,'#ff6b1055');a.addColorStop(1,'#f4520000')
   g.fillStyle=a;g.fillRect(0,0,128,128)
 }),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 return [1,-1].map(s=>{
   const x=-s*4.14,z=s===1?47:-72
   const group=new T.Group()
   group.position.set(x,0,z);group.rotation.y=s*pi/2
   const fabric=s===1?0x57736a:0xaf6037,trim=s===1?0x97a99a:0xd19e69
   const iron=0x363737, rope=0xbaa078, ember=new T.Color(5,1.15,.1)
   function place(geo,u,h,v,c,mat=canvas){
     if(mat.vertexColors){
       const a=geo.attributes.position,colors=[]
       const b=new T.Color(c)
       for(let i=0;i<a.count;i++){
         const shade=.9+.1*rand()+Math.max(-.4,Math.min(.1,a.getY(i)*.3))
         colors.push(b.r*shade,b.g*shade,b.b*shade)
       }
       geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
     }
     const mesh=new T.Mesh(geo,mat)
     mesh.position.set(u,h,v);group.add(mesh)
     return mesh
   }
   function box(u,h,v,w,b,d,c,mat){
     return place(new T.BoxGeometry(w,b,d),u,h,v,c,mat)
   }
   function rod(a,b,r,c){
     const p=new V(...a),q=new V(...b),m=p.clone().lerp(q,.5)
     const mesh=place(new T.CylinderGeometry(r,r,p.distanceTo(q),7),m.x,m.y,m.z,c)
     mesh.quaternion.setFromUnitVectors(new V(0,1,0),q.sub(p).normalize())
     return mesh
   }
   function panel(points,c){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
     g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals()
     place(g,0,0,0,c)
   }
   function block(u,v,w,d,h,surface){
     const X=x+s*v,Z=z-s*u
     ctx.solid(X,Z,d,w,h,'prop').surface=surface
     ctx.shadow(X,Z,d*1.65,w*1.65)
   }

   // Sagged rain fly, inner liner, tied-back entrance, ridge poles and guys.
   block(0,0,3.22,2.06,2,'wood')
   box(0,.057,0,3.25,.07,2.16,0x383631)
   box(0,.112,0,1.44,.074,1.96,0x574c37)
   for(const k of [-1,1]){
     const edge=k*1.64
     for(const v of [-1.12,0]){
       const h=v===0?2.02:2.16,b=v===0?2.16:2.02
       const fold=[[0,h,v],[.91*k,1.44,v],[edge,.86,v],[edge,.08,v]]
       const far=[[0,b,v+1.12],[.91*k,1.44,v+1.12],[edge,.86,v+1.12],[edge,.08,v+1.12]]
       for(let i=0;i<3;i++)panel([fold[i],far[i],far[i+1],fold[i+1]],i===2?0x444a3d:fabric)
       rod([edge,.86,v],[edge,.86,v+1.12],.024,trim)
     }
     panel([[0,2.11,-1.08],[edge,.84,-1.08],[edge,.085,-1.08],[0,.085,-1.08]],0x202621)
     panel([[0,2.15,1.12],[edge,.86,1.12],[edge,.07,1.12],[.72*k,.07,1.12]],fabric)
     panel([[0,2.15,1.135],[.88*k,.81,1.135],[.72*k,.07,1.135],[.56*k,.07,1.135]],trim)
     rod([0,2.17,1.12],[edge,.87,1.12],.035,trim)
     for(const v of [-1.1,1.1]){
       rod([edge,.06,v],[edge,.91,v],.027,iron)
       rod([edge,.87,v],[2.08*k,.08,v],.008,rope)
       rod([2.08*k,0,v],[2.08*k,.19,v],.025,iron)
     }
   }
   rod([0,2.18,-1.16],[0,2.18,1.26],.043,iron)
   rod([-.42,.29,.43],[.42,.29,.43],.15,0x5f674c)
   for(const k of [-1,1])rod([k*.27-.035,.29,.43],[k*.27+.035,.29,.43],.156,0x383531)
   rod([0,2.18,1.21],[0,1.78,1.21],.009,iron)
   box(0,1.68,1.21,.117,.17,.117,ember,glow)
   for(const h of [1.58,1.79])box(0,h,1.21,.17,.05,.17,iron)
   place(new T.PlaneGeometry(1.08,1.08),0,1.68,1.265,null,halo)

   // A stained sheet taped to salvaged boards.
   block(-.88,1.397,.16,.16,1.75,'wood')
   box(-.88,.92,1.397,.115,1.84,.117,0x755138)
   for(let j=0;j<4;j++)box(-.88,1.03+j*.201,1.48,.713+rand()*.04,.197,.087,j%2?0x68462d:0x906341)
   const sheet=new T.PlaneGeometry(.52,.65),uv=sheet.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setY(i,(uv.getY(i)+(s===1?1:0))*.5)
   place(sheet,-.88,1.33,1.54,null,pages).rotation.z=.05
   for(const k of [-1,1])box(-.88+k*.21,1.644+k*.01,1.549,.15,.048,.006,0xc9ad7c).rotation.z=-k*.47

   // Strapped field case, medical satchel and scattered tins.
   block(2.36,.5,1.05,.71,.56,'metal')
   box(2.36,.265,.5,1.05,.48,.7,0x535940)
   box(2.36,.525,.5,1.079,.109,.72,0x6f7356)
   for(const k of [-1,1]){
     box(2.36+k*.33,.31,.5,.075,.558,.74,0x383933)
     box(2.36+k*.33,.46,.879,.11,.12,.03,0xb4a075)
   }
   box(2.47,.754,.56,.52,.338,.36,0x963b31)
   for(const k of [-1,1])box(2.47,.75,.745,k===1?.196:.067,k===1?.067:.196,.018,0xddd8b8)
   for(let j=0;j<6;j++){
     const a=1.88+rand(),b=1.05+rand()*.37
     rod([a,.02,b],[a,.175,b],.059,j%2?0x823928:0xa6a189)
     rod([a,.172,b],[a,.184,b],.06,iron)
   }

   // Apple-red coals, low firelight on the pavement and rising sparks.
   const u=-2.36,v=1.42
   block(u,v,.636,.636,.87,'metal')
   rod([u,.02,v],[u,.84,v],.31,0x773b29)
   for(const h of [.08,.31,.57,.84])rod([u,h-.023,v],[u,h+.024,v],.33,iron)
   place(new T.CylinderGeometry(.292,.292,.023,16),u,.865,v,ember,glow)
   for(let j=0;j<15;j++)box(u+(rand()-.5)*.35,.894,v+(rand()-.5)*.35,.16,.056,.071,j%2?0x3e291a:0xa84119).rotation.set(rand()-.5,rand()*pi,rand()-.5)
   place(new T.PlaneGeometry(3,3),u,.016,v,null,halo).rotation.x=-pi/2
   place(new T.PlaneGeometry(1.68,1.68),u,.95,v+.19,null,halo)
   ctx.add(group)

   const sparks=new T.BufferGeometry(),positions=[]
   for(let i=0;i<25;i++)positions.push((rand()-.5)*.41,rand(),(rand()-.5)*.41)
   sparks.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   sparks.boundingSphere=new T.Sphere(new V(0,.63,0),1.1)
   const time={value:0}
   const motes=new T.Points(sparks,new T.ShaderMaterial({
     uniforms:{time},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
     vertexShader:`uniform float time; varying float fade;
       void main(){
         float t=fract(position.y+time*(.39+position.z));fade=1.-t;
         vec3 p=vec3(position.x+sin(time*2.+position.y*44.)*t*.3,1.34*t,position.z);
         vec4 mv=modelViewMatrix*vec4(p,1.);
         gl_Position=projectionMatrix*mv;gl_PointSize=clamp(18.*fade/max(1.,-mv.z),1.,7.);
         fade*=smoothstep(0.,1.,1.+mv.z/34.);
       }`,
     fragmentShader:`varying float fade;void main(){gl_FragColor=vec4(1.,.56,.13,fade);}`
   }))
   motes.position.set(x+s*v,.9,z-s*u)
   motes.onBeforeRender=()=>{time.value=performance.now()*.001}
   ctx.scene.add(motes)
   return {x:-s*2.6,z:z+s*.88,name:s===1?'South Camp':'North Camp'}
 })
}
