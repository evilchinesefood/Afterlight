import * as T from 'three'

// A salvaged field-station kit. The painted signs and local lamp glows
// remain legible during a power cut without additional shadow-casting lights.
export function havens(ctx){
 const {PI,sin,cos}=Math
 let seed=781
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function canvas(w,h,paint){
   const c=document.createElement('canvas')
   c.width=w;c.height=h;paint(c.getContext('2d',{willReadFrequently:true}))
   const t=new T.CanvasTexture(c)
   t.colorSpace=T.SRGBColorSpace
   return t
 }
 const atlas=canvas(1024,1024,g=>{
   for(let i=0;i<4;i++){
     g.save();g.translate(0,i*256)
     g.fillStyle=i===3?'#261e15':'#063633';g.fillRect(0,0,1024,256)
     const tint=i===3?'#f3ab48':'#92ffcf'
     g.strokeStyle=tint;g.lineWidth=7;g.strokeRect(15,15,994,226)
     g.lineWidth=16;g.beginPath()
     g.moveTo(44,135);g.lineTo(149,45);g.lineTo(254,135)
     g.moveTo(74,128);g.lineTo(74,201);g.lineTo(224,201);g.lineTo(224,128)
     g.moveTo(149,107);g.lineTo(149,178);g.moveTo(113,143);g.lineTo(185,143);g.stroke()
     g.fillStyle=tint
     g.font='bold 106px sans-serif'
     g.fillText(['ORBIT DINER','HAVEN','PINE WATCH','REST AREA'][i],287,137,670)
     g.font='bold 41px monospace'
     g.fillText(i===3?'KEEP THE DOORS SECURE':'SAFEHOUSE    /    SECTOR 0'+(i+1),294,204)
     for(let j=0;j<3400;j++){
       g.fillStyle=random()>.73?'#ffead82c':'#06090247'
       g.fillRect(random()*1024,random()*256,random()*11,random()*3)
     }
     g.restore()
   }
 })
 const grain=canvas(512,256,g=>{
   g.fillStyle='#e1d7ca';g.fillRect(0,0,512,256)
   for(let j=0;j<7000;j++){
     g.fillStyle=random()<.4?'#fff5':'#45251813'
     g.fillRect(random()*512,random()*256,random()*72,random()*2)
   }
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 const solid=new T.MeshLambertMaterial({vertexColors:true,map:grain})
 const plaques=new T.MeshBasicMaterial({map:atlas,color:new T.Color(1.3,1.35,1.32)})
 const glow=new T.MeshBasicMaterial({vertexColors:true})
 const halo=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   map:canvas(128,128,g=>{
     const r=g.createRadialGradient(64,64,0,64,64,64)
     r.addColorStop(0,'#ff9c3da9');r.addColorStop(.31,'#ef842932');r.addColorStop(1,'#eb480000')
     g.fillStyle=r;g.fillRect(0,0,128,128)
   })
 })
 const iron=0x333b39,cream=0xefe5cd,wood=0xab7651,pine=0x3a7165
 const warm=new T.Color(4.2,1.88,.38),mint=new T.Color(.36,2.63,1.38)
 const zones=[],circuits=ctx.bunkLights=[]
 for(const [id,name] of ['ORBIT DINER','HAVEN','PINE WATCH'].entries()){
   const cabin=id===2
   const site=cabin?{x:-16,z:-90}:ctx.sites.find(s=>s.name===name)
   if(!site)continue
   const {x:cx,z:cz}=site
   const s=-Math.sign(cx),a=cabin?0:4.35,b=cabin?0:-6.4
   const x=cx+b*s,z=cz-a*s
   zones.push({name,x,z,cx,cz,w:cabin?3.83:2.46,d:cabin?3.83:2.46,r:cabin?3:2.8,hw:cabin?3.87:9.28,hd:cabin?3.87:9.68})
   // The emergency lantern and mint refuge signs run without grid power.
   // The festoon above the bunks belongs to this shelter's charger circuit.
   const bulbs=glow.clone(),bloom=halo.clone()
   bulbs.color.setScalar(.026);bloom.opacity=0
   circuits.push({bulbs,bloom})
   const group=new T.Group()
   group.position.set(x,0,z);group.rotation.y=s*PI/2
   function mesh(geo,mat,u,y,v,c,parent=group){
     if(mat.vertexColors){
       const colors=[],shade=new T.Color(c),p=geo.attributes.position
       const lum=(mat===glow||mat===bulbs)?1:1+Math.max(0,1-Math.hypot(u-1.4,v+1.63)*.36)*.46
       for(let i=0;i<p.count;i++){
         const k=(mat===glow||mat===bulbs||p.getY(i)>0?1:.79)
         colors.push(shade.r*k*lum,shade.g*k,shade.b*k*(1.1-.1*lum))
       }
       geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
     }
     const node=new T.Mesh(geo,mat)
     node.position.set(u,y,v);parent.add(node);return node
   }
   function box(u,y,v,w,h,d,c,mat=solid,parent){
     return mesh(new T.BoxGeometry(w,h,d),mat,u,y,v,c,parent)
   }
   const drum=(u,y,v,r,h,c,m=solid)=>mesh(new T.CylinderGeometry(r,r,h,12),m,u,y,v,c)
   function block(u,v,w,d,h){
     const wall=ctx.solid(x+s*v,z-s*u,d,w,h,'wall')
     wall.surface='wood'
   }
   function sign(u,y,v,width,t,theta=0){
     const geo=new T.PlaneGeometry(width,width/4)
     const uv=geo.attributes.uv
     for(let i=0;i<4;i++)uv.setY(i,1-(t+.006+(1-uv.getY(i))*.988)/4)
     mesh(geo,plaques,u,y,v).rotation.y=theta
     box(u,y,v-.042*Math.cos(theta),width+.05,width/4+.05,.066,iron)
   }
   function light(u,y,v,width,floor=false){
     const o=mesh(new T.PlaneGeometry(width,width),halo,u,y,v)
     if(floor)o.rotation.x=-PI/2
   }
   function lantern(u,y,v){
     drum(u,y+.045,v,.131,.085,iron)
     drum(u,y+.211,v,.101,.267,warm,glow)
     drum(u,y+.363,v,.138,.057,iron)
     drum(u,y+.426,v,.073,.073,wood)
     for(const side of [-1,1])box(u+.112*side,y+.24,v,.012,.38,.021,iron)
     light(u,y+.22,v+.14,1.51)
     light(u,.095,v+.54,4.12,true)
   }
   function trunk(u,y,v){
     box(u,y+.263,v,1.04,.526,.62,0x536552)
     box(u,y+.5,v,1.072,.12,.664,0x8e9173)
     for(const side of [-1,1]){
       box(u+side*.399,y+.278,v,.055,.575,.68,iron)
       box(u+side*.306,y+.416,v+.338,.075,.146,.032,cream)
     }
     box(u,y+.26,v+.316,.326,.092,.043,iron)
     box(u,y+.26,v+.343,.218,.04,.024,0xa6a68e)
   }
   // The timber refuge uses the same opening width as every shop.
   if(cabin){
     box(0,.017,0,8,.1,8,wood)
     for(let i=-8;i<=8;i++)box(0,.069,i*.45,7.8,.004,.012,iron)
     for(const side of [-1,1]){
       box(side*3.9,1.68,0,.2,3.36,8,wood)
       block(side*3.9,0,.2,8,3.36)
       box(side*2.405,1.68,3.9,3.19,3.36,.2,pine)
       block(side*2.405,3.9,3.19,.2,3.36)
       for(let i=1;i<=21;i++){
         box(side*2.405,i*.15,4.01,3.19,.021,.023,0x365850)
         box(side*4.01,i*.15,0,.025,.018,7.9,0x775037)
       }
       box(side*3.94,1.65,4.037,.20,3.34,.17,cream)
       box(side*.875,1.32,4.01,.133,2.64,.162,cream)
       // Bedded window frames with golden privacy glass.
       box(side*2.39,1.78,4.055,1.86,1.38,.08,iron)
       box(side*2.39,1.78,4.1,1.67,1.18,.02,new T.Color(.59,.29,.089),glow)
       for(const i of [-1,1])box(side*2.39+i*.286,1.78,4.124,.048,1.24,.048,iron)
       box(side*2.39,1.78,4.124,1.72,.058,.052,iron)
       box(side*2.39,1.076,4.13,2.02,.093,.29,wood)
       box(side*2.21,3.81,0,4.65,.185,9.44,iron).rotation.z=-side*.231
       for(let i=-4;i<=4;i++)box(side*2.21,3.91,i*1.1,4.65,.046,.055,0x545d5b).rotation.z=-side*.231
       box(side*2.21,3.83,4.71,4.65,.15,.075,cream).rotation.z=-side*.231
       box(side*1.42,3.313,4.2,.085,.115,.56,iron)
       box(side*1.42,3.233,4.44,.14,.075,.135,mint,glow)
     }
     for(const side of [-1,1])for(let j=0;j<7;j++)box(0,3.35+j*.139,side*3.93,8-j*1.23,.14,.14,pine)
     box(0,1.68,-3.9,8,3.36,.2,wood);block(0,-3.9,8,.2,3.36)
     box(0,2.98,3.9,1.62,.76,.21,pine)
     const door=new T.Group()
     door.position.set(cx+s*3.9,0,cz);door.rotation.y=s*PI/2
     box(0,1.30,0,1.61,2.6,.16,wood,solid,door)
     for(const dir of [-1,1]){
       for(let i=-3;i<=3;i++)box(i*.217,1.3,dir*.089,.013,2.58,.015,0x553b27,solid,door)
       box(.628,1.077,dir*.121,.167,.079,.084,iron,solid,door)
       box(0,1.83,dir*.103,.48,.102,.039,mint,glow,door)
       box(0,1.83,dir*.103,.104,.48,.04,mint,glow,door)
     }
     ctx.solid(cx+s*3.9,cz,.18,1.61,2.60,'door',30,0,door)
     sign(0,2.931,4.135,2.46,id)
     ctx.shadow(cx,cz,14,14)
     box(2.7,4.26,-2.79,.64,2.8,.67,0x746052)
     box(2.7,5.69,-2.79,.79,.17,.83,iron)
   }else{
     // Keep the high store marquee unobstructed; the sign sits below it.
     sign(-a,2.69,9.78-b,2.0,id)
     for(const side of [-1,1]){
       box(-a+side*.96,1.28,9.57-b,.044,2.3,.045,mint,glow)
       box(-a+side*.96,1.28,-9.55-b,.044,2.3,.045,mint,glow)
     }
     sign(-a,2.79,-9.61-b,2.06,id,PI)
   }
   // A pair of cots face a woven floor mat and first-aid chest.
   box(0,.076,0,2.34,.014,2.96,0x884b37)
   for(const side of [-1,1]){
     box(side*1.04,.086,0,.065,.005,2.94,0xe4b375)
     for(let i=0;i<3;i++)box(0,.086,side*(1.36-i*.067),2.31,.005,.024,cream)
     const u=side*1.71
     block(u,0,.88,2.22,.56)
     box(u,.387,0,.91,.096,2.18,iron)
     for(const du of [-.371,.371])for(const dz of [-.937,.937])box(u+du,.23,dz,.06,.365,.065,iron)
     box(u,.483,0,.89,.108,2.16,0xdaaa78)
     box(u,.571,.306,.92,.132,1.53,id===1?0x8d6151:0x417c70)
     for(let i=0;i<9;i++)box(u,.64,-.326+i*.16,.91,.014,.016,0x31564c)
     box(u,.637,-.417,.94,.071,.16,0x95b399)
     box(u,.622,-.812,.735,.174,.419,cream).rotation.y=.091*side
     ctx.shadow(x,z-u*s,3.1,1.45)
   }
   const back=cabin?-3.65:-2.58
   sign(0,1.78,back+.062,2.32,3)
   for(const side of [-1,1]){
     box(side*.94,.89,back,.078,1.78,.082,wood)
     trunk(side*1.39,.075,back+.68)
     block(side*1.39,back+.68,1.06,.65,.64)
   }
   lantern(1.39,.634,back+.68)
   drum(-1.56,.81,back+.68,.109,.339,0xb26b42)
   drum(-1.28,.743,back+.67,.094,.22,cream)
   for(let i=-5;i<=5;i++){
     const u=i*.418,y=2.4+.34*(u/2.08)**2
     box(u,y,back+.392,.429,.019,.019,iron).rotation.z=.151*u
     box(u,y-.074,back+.392,.033,.15,.033,iron)
     drum(u,y-.167,back+.392,.064,.09,warm,bulbs)
     mesh(new T.PlaneGeometry(.524,.524),bloom,u,y-.176,back+.475)
     if(Math.abs(i)===5)box(u,y+.052,back+.186,.055,.29,.476,iron)
   }
   ctx.add(group)
 }
 return zones
}
