// The living. Shared cloth grain, per-vertex dyes, one batch per moving part.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sin,cos}=Math
let fabric
function material(){
 if(fabric)return fabric
 const n=256,data=new Uint8Array(n*n*4)
 let seed=18764
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<n*n;i++){
  const x=i%n,y=i>>8
  const weave=(((x+y)%6)<2?11:-4)+3*sin(x*PI*.5)
  const stain=Math.max(0,.34*sin(.061*y-.023*x)+.29*cos(.21*x+.041*y)+.4*sin(.065*x+.052*y))
  const c=Math.max(0,Math.min(255,216+40*random()+weave-54*stain*stain-9*((x+y)&1)))
  data.set([c,c,c,255],4*i)
 }
 const map=new T.DataTexture(data,n,n)
 map.generateMipmaps=true;map.needsUpdate=true
 map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter
 map.wrapS=map.wrapT=T.RepeatWrapping
 fabric=new T.MeshLambertMaterial({map,vertexColors:true})
 // A soft key and a cool rim keep the face readable against backlit fog.
 // All character panels share this material, including the fingertips.
 fabric.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=1.-max(0.,dot(normal,geometryViewDir));
    float facingKey=max(0.,dot(normal,vec3(.38,.4,.832)));
    outgoingLight+=diffuseColor.rgb*vec3(.39,.36,.31)*facingKey;
    outgoingLight+=vec3(.036,.108,.139)*rim*rim;
    #include <opaque_fragment>
  `)
 }
 return fabric
}

export function survivor(ctx,id,x,z){
 const medic=id==='mara'||id==='hiker',rescued=id==='hiker',bandit=id==='raider'
 const root=new T.Group()
 root.name=rescued?'June':bandit?'Toll keeper':medic?'Mara':'Cal'
 root.position.set(x,0,z)
 root.scale.setScalar(medic?.966:1.046)
 ctx.scene.add(root)
 if(ctx.shade){
   const contact=new T.Mesh(new T.PlaneGeometry(1.12,.83),ctx.shade)
   contact.position.set(0,.058,.018)
   contact.rotation.x=-PI/2
   root.add(contact)
 }
 const ink=0x191a1c,cloth=rescued?0x416f7d:bandit?0x933428:medic?0x476761:0xd39730,trim=rescued?0xedbd54:bandit?0x3a2725:medic?0x88a097:0xf7c24c
 const sleeve=rescued?0x577987:bandit?0x292d32:medic?0x405e5a:0x324550,boot=0x382f28,pants=medic?0x3d4c54:0x535347
 const skin=rescued?0xb47758:bandit?0xd49b7c:medic?0xe2a081:0xa1654c,blush=rescued?0x773c32:bandit?0xa36051:medic?0xbb7258:0x814431
 const hair=rescued?0x211b1f:bandit?0x705e52:medic?0x534740:0x241c1b,white=0xfff1da,red=0xc5382c,brass=0xc4975f
 let parts=[],pivot=new T.Vector3()
 function start(x=0,y=0,z=0){pivot.set(x,y,z)}
 function finish(parent){
  const mesh=new T.Mesh(mergeGeometries(parts),material())
  for(const g of parts)g.dispose()
  mesh.position.copy(pivot).sub(parent.userData.origin||new T.Vector3())
  mesh.userData.origin=pivot.clone()
  parent.add(mesh);mesh.receiveShadow=true
  parts=[]
  return mesh
 }
 function shape(g,c,x,y,z,rx=0,ry=0,rz=0){
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x-pivot.x,y-pivot.y,z-pivot.z)
  const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
  const color=new T.Color(c),tints=[]
  for(let j=0;j<p.count;j++){
   const k=.88+.15*n.getY(j)+.04*n.getZ(j)+.025*cos(p.getY(j)*287)
   tints.push(color.r*k,color.g*k,color.b*k)
   uv.setXY(j,(p.getX(j)+p.getZ(j)*.83)*1.85,(p.getY(j)+p.getZ(j)*.42)*1.85)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  parts.push(g)
 }
 function box(c,x,y,z,w,h,d,rz=0,ry=0,rx=0){shape(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)}
 function oval(c,x,y,z,a,b,d,rz=0,rx=0,n=9){
  shape(new T.SphereGeometry(1,n,6).scale(a,b,d),c,x,y,z,rx,0,rz)
 }
 // A closed loft. Each row contains height, half-width, half-depth, Z and X offset.
 function loft(c,x,rows,n=12){
  const g=new T.BufferGeometry(),pos=[],ind=[]
  rows.forEach(([y,w,d,z=0,b=0],j)=>{
   for(let i=0;i<n;i++){
    const a=i*PI*2/n,k=n*j+i,l=n*j+(i+1)%n
    pos.push(w*sin(a)+b,y,d*cos(a)+z)
    if(j)ind.push(k-n,l-n,k,k,l-n,l)
   }
  })
  const top=n*(rows.length-1)
  for(let i=1;i<n-1;i++)ind.push(0,i+1,i,top,top+i,top+i+1)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  g.setIndex(ind);g.computeVertexNormals()
  shape(g,c,x,0,0)
 }
 function seam(c,from,to,w){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),dir=b.clone().sub(a)
  const g=new T.CylinderGeometry(w,w,dir.length(),5,1,true)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
  a.lerp(b,.5);shape(g,c,a.x,a.y,a.z)
 }
 function cross(x,y,z,size){
  box(white,x,y,z,size,size*.32,.006)
  box(white,x,y,z+.001,size*.32,size,.006)
 }
 // Asymmetric weight-bearing pose. Stitched work boots and cargo pockets.
 for(const s of [-1,1]){
  const a=s*.153,b=s*.071
  box(ink,a,.038,b+.048,.126,.047,.248,0,s*.09)
  oval(boot,a,.089,b+.069,.07,.06,.134)
  oval(boot,a,.139,b-.007,.071,.116,.08)
  for(let i=0;i<4;i++)box(0x917655,a,.12+i*.018,b+.08-i*.003,.079,.009,.011,s*.09)
  loft(pants,0,[[.166,.073,.069,b,a],[.21,.089,.081,b,a],[.246,.073,.069,b,a],
   [.389,.08,.075,b-.014,s*.135],[.487,.075,.093,b+.021,s*.124],[.51,.089,.094,b+.023,s*.122],
   [.54,.079,.087,b+.012,s*.119],[.743,.103,.116,b*.38,s*.10],[.912,.102,.107,0,s*.083]])
  box(0x333b3b,s*.18,.681,b*.36,.055,.142,.127,s*.1)
  box(pants,s*.187,.729,b*.36,.054,.06,.14,s*.1)
  box(0x373c40,s*.124,.49,b+.11,.099,.119,.025)
  box(0x686958,s*.124,.49,b+.125,.068,.094,.01)
 }
 oval(pants,0,.88,0,.191,.121,.126)
 const legs=finish(root)
 start(0,.9,0)
 loft(cloth,0,[[.86,.186,.133],[.907,.208,.136],[.99,.181,.121],[1.015,.196,.136],[1.046,.178,.125],[1.17,.185,.143],
  [1.268,.221,.144,.013],[1.35,.232,.134],[1.4,.209,.105],[1.44,.092,.075]],16)
 loft(skin,0,[[1.36,.079,.069],[1.49,.054,.054,.012],[1.57,.067,.065,.011]])
 loft(sleeve,0,[[1.33,.128,.114],[1.42,.124,.107],[1.46,.092,.091]])
 box(ink,0,1.167,.147,.025,.394,.016)
 box(brass,.003,1.167,.156,.006,.393,.005)
 loft(0x36302a,0,[[.91,.212,.142],[.972,.199,.139]],16)
 box(brass,0,.939,.142,.087,.058,.015)
 box(ink,0,.938,.154,.052,.031,.013)
 for(const s of [-1,1]){
  box(trim,.061*s,1.37,.127,.055,.15,.026,-s*.57)
  box(ink,s*.139,1.234,.108,.041,.36,.043,s*.095)
  box(0x807666,s*.14,1.294,.132,.047,.052,.012)
  box(ink,s*.14,1.294,.141,.027,.032,.009)
  box(sleeve,s*.108,1.072,.135,.131,.115,.045,-s*.07)
  box(cloth,s*.108,1.104,.16,.137,.055,.019,-s*.07)
  box(brass,s*.11,1.099,.172,.017,.014,.006)
  box(boot,s*.165,.939,.095,.079,.087,.075)
  if(!medic)for(const y of [1.168,1.199])box(0xdcd6a9,s*.098,y,.143,.163,.022,.023)
 }
 if(medic){
  // Three-quarter sling carries the red canvas aid bag at the left hip.
  box(0x382f2d,.024,1.213,.172,.049,.531,.019,-.59)
  box(0x7d6751,.026,1.213,.184,.03,.532,.008,-.59)
  box(red,-.107,1.001,.184,.245,.154,.101,-.1)
  box(0x922225,-.106,.999,.236,.216,.123,.017,-.1)
  box(red,-.11,1.033,.25,.226,.059,.013,-.1)
  cross(-.106,.998,.26,.093)
  box(red,.087,1.288,.147,.078,.079,.024)
  cross(.087,1.288,.161,.058)
  box(red,0,1.192,-.182,.352,.389,.154)
  cross(0,1.194,-.262,.159)
 }else{
  box(ink,-.091,1.266,.163,.091,.121,.037)
  for(let i=0;i<5;i++)box(0x807a6c,-.09,1.235+.011*i,.185,.071,.004,.004)
  box(0x658779,-.091,1.305,.185,.067,.024,.007)
  box(ink,-.127,1.375,.151,.009,.149,.009)
  box(white,.076,1.286,.155,.078,.037,.011)
  for(let i=0;i<3;i++)box(0x3f5774,.06+i*.013,1.286,.164,.008,.029,.006,-.36)
  box(boot,.149,.848,.108,.098,.146,.055)
  box(brass,.15,.915,.142,.082,.02,.005)
 }
 if(rescued){
   // Rolled hood, storm flap, reflective yoke, piping and radio clip.
   oval(0x243d46,0,1.392,-.06,.218,.112,.128)
   loft(0x31525a,0,[[1.37,.175,.123],[1.429,.153,.128],[1.47,.153,.115]])
   loft(0x57858a,0,[[1.444,.153,.129],[1.471,.157,.123]])
   for(const s of [-1,1]){
     seam(0xc4cdba,[.053*s,1.219,.15],[.141*s,1.239,.133],.007)
     seam(0x2e434d,[.155*s,1.095,.11],[.194*s,1.285,.096],.008)
     for(let i=0;i<5;i++)box(0xb6abb2,.127*s,1.105+i*.018,.129,.006,.008,.005)
     box(0x162625,.148*s,1.311,.13,.054,.047,.036)
     box(0x9a835f,.148*s,1.324,.153,.05,.012,.017)
   }
   box(0x312d2a,-.1,1.272,.151,.063,.107,.032)
   box(0xaed49c,-.1,1.302,.172,.048,.019,.004)
   box(ink,-.122,1.377,.155,.009,.121,.009)
   for(let j=0;j<6;j++)box(0x808785,-.099,1.232+.009*j,.171,.043,.003,.003)
   for(const s of [-1,1])box(0x322922,-.11+s*.089,1.026,.26,.017,.089,.015,-.11)
   for(let i=0;i<6;i++)box(0xd6b482,.028,1.16-.025*i,.157,.006,.014,.006)
 }
 if(bandit){
   loft(0x412623,0,[[1.388,.153,.113,0],[1.456,.131,.114,.004],[1.506,.126,.108,.014]])
   for(let i=0;i<5;i++)box(0xae6241,.081-.025*i,1.428+.006*i,.105,.034,.009,.005,-.39)
   for(let s of [-1,1])seam(ink,[s*.182,1.299,.095],[s*.143,1.005,.11],.014)
 }
 const body=finish(root),arms=[]
 for(const s of [-1,1]){
  start(s*.207,1.34,0)
  loft(sleeve,0,[[.855,.049,.048,.151,s*.25],[.899,.062,.055,.139,s*.258],[1.05,.066,.077,.031,s*.27],
   [1.085,.08,.079,.003,s*.273],[1.134,.064,.067,-.006,s*.267],[1.307,.081,.086,0,s*.238],
   [1.364,.085,.086,0,s*.214],[1.409,.055,.048,0,s*.195]])
  box(trim,s*.253,1.23,.004,.134,.034,.153,s*.155)
  if(rescued||bandit){
    loft(sleeve,0,[[.873,.059,.064,.151,s*.253],[.914,.074,.067,.135,s*.258],
      [.936,.067,.063,.121,s*.259],[.972,.074,.067,.101,s*.263],[1.026,.067,.076,.054,s*.267]])
    for(let j=0;j<2;j++)box(rescued?0xc8c8af:0x474b49,s*.258,1.17+.025*j,0,.157,.009,.169,s*.155)
    seam(0x343635,[s*.314,.936,.099],[s*.339,1.085,.037],.005)
  }
  box(ink,s*.252,.875,.144,.112,.047,.095,s*.153)
  if(s===-1)box(brass,s*.259,.883,.195,.057,.043,.018)
  const glove=medic?0x394643:0x503f2e
  oval(glove,s*.248,.805,.17,.049,.081,.05,s*.12,.08)
  for(let i=0;i<4;i++)oval(glove,s*.239,.762,.146+.019*i,.027,.048,.013,0,-.18,6)
  oval(glove,s*.223,.814,.208,.025,.039,.022,0,-.62,7)
  arms.push(finish(body))
 }
 start(0,1.493,.015)
 const H=1.52
 loft(skin,0,[[H,.033,.039,.051],[H+.017,.056,.061,.035],[H+.047,medic?.068:.079,.08,.023],
  [H+.086,.084,.095,.011],[H+.121,.085,.092,.011],[H+.148,.088,.098,.007],
  [H+.193,.085,.101,0],[H+.224,.057,.066],[H+.24,.012,.029]],20)
 // Bridge, cartilage, eyelids and a two-tone mouth.
 loft(skin,0,[[H+.061,.009,.011,.099],[H+.074,.016,.021,.113],[H+.083,.014,.02,.113],
  [H+.132,.009,.012,.097]],9)
 for(const s of [-1,1]){
  oval(skin,s*.014,H+.072,.114,.01,.01,.011)
  oval(blush,s*.012,H+.068,.12,.005,.002,.004)
  oval(skin,s*.085,H+.097,.008,.018,.033,.022)
  oval(blush,s*.097,H+.098,.018,.007,.018,.015)
  seam(hair,[s*.015,H+.139,.106],[s*.043,H+.146,.097],.005)
  seam(hair,[s*.043,H+.146,.097],[s*.062,H+.135,.083],.004)
  seam(blush,[s*.022,H+.101,.104],[s*.052,H+.103,.088],.0021)
  if(medic){
   oval(brass,s*.093,H+.066,.022,.007,.01,.006)
   seam(blush,[s*.02,H+.065,.104],[s*.035,H+.039,.092],.0016)
  }else oval(hair,s*.055,H+.041,.061,.022,.042,.025,-s*.43)
 }
 oval(blush,0,H+.043,.101,.031,.009,.007)
 oval(0x582e29,0,H+.045,.106,.03,.002,.005)
 if(!medic){
  oval(hair,0,H+.015,.072,.049,.027,.023)
  for(const s of [-1,1])oval(hair,s*.016,H+.057,.103,.02,.007,.007,-s*.2)
 }
 oval(hair,0,H+.143,-.031,.095,.123,.106,0,0,14)
 if(rescued){
  // A wet wool cap with a ribbed fold and rolled knot of hair behind it.
  oval(hair,-.034,H+.108,-.128,.068,.086,.071)
  const wool=0x9f4b2c
  loft(wool,0,[[H+.159,.097,.116,-.008],[H+.21,.103,.116,-.013],
   [H+.263,.087,.091,-.03],[H+.293,.039,.041,-.042],[H+.294,.005,.006,-.049]],21)
  loft(0xbc6038,0,[[H+.151,.105,.125,-.009],[H+.206,.108,.126,-.012]],24)
  for(let i=0;i<37;i++){
    const a=i*2*PI/37,u=.107*sin(a),v=.125*cos(a)
    seam(i%3?wool:0xdd7541,[u,H+.154,v-.009],[u*1.013,H+.202,v-.01],.0021)
  }
  for(const s of [-1,1])for(let i=0;i<4;i++){
    const w=i*.009
    seam(hair,[s*(.068+w*.4),H+.169,.075-w],[s*(.081+w*.28),H+.082-i*.009,.042-w],.0038)
  }
  box(0xe1cc94,-.021,H+.183,.117,.047,.039,.006,0,-.17)
  box(0x55271c,-.021,H+.183,.122,.031,.012,.004,0,-.17)
 }else if(medic){
  oval(hair,-.018,H+.158,-.121,.072,.071,.063)
  for(let i=0;i<14;i++){
   const a=i*.33-2.1
   oval(i%4===0?0xb3aea5:i%3===0?0x7f7166:hair,.082*sin(a),H+.198-.052*Math.abs(sin(a)),.085*cos(a),
    .017,.078,.036,-.47*cos(a),.27)
  }
  for(let i=-1;i<=1;i++)seam(0xb4aca4,[-.023+i*.01,H+.223,.104],[-.064+i*.01,H+.174,.091],.0024)
 }else{
  for(let i=0;i<23;i++){
   const a=i*2.4
   oval(i%3?hair:0x362923,.072*sin(a),H+.21+.017*cos(i*1.44),.081*cos(a),.031,.038,.032,.31*sin(i))
  }
  oval(hair,0,H+.24,0,.082,.043,.094)
 }
 if(bandit){
   oval(0x75281a,0,H+.068,.056,.112,.066,.078)
   box(0xb34f2c,0,H+.065,.134,.082,.012,.008)
 }
 const head=finish(body)
 start(0,H+.119,.101)
 for(const s of [-1,1]){
  oval(hair,s*.035,H+.12,.095,.023,.011,.008,-s*.04)
  oval(0xe1ccbd,s*.035,H+.118,.097,.022,.009,.008,-s*.04)
  oval(medic?0x4b6b61:0x603623,s*.033,H+.119,.105,.008,.008,.003)
  oval(0x201a18,s*.033,H+.119,.108,.004,.005,.002)
  oval(white,s*.031,H+.122,.11,.002,.002,.001)
 }
 const eyes=finish(head)
 const phase=medic?0:2.4
 let last=0
 function update(t,player,settled=false){
  if(!root.visible)return
  const dx=player.x-root.position.x,dz=player.z-root.position.z,d=Math.hypot(dx,dz)
  const dt=t-last;last=t
  if(d>30)return
  const a= Math.atan2(dx,dz)-root.rotation.y
  const delta=Math.atan2(sin(a),cos(a))
  if(d<14)root.rotation.y+=delta*(dt<=0||dt>.35?1:1-Math.exp(-dt*6))
  const breath=sin(t*2.4+phase),close=1-T.MathUtils.smoothstep(d,2,8)
  legs.rotation.z=.004*sin(t+phase)
  body.rotation.set(.023+.012*breath,.046*sin(t*1.07+phase),.022*sin(t*.92+phase))
  body.position.y=.9+.004*breath
  head.rotation.y=close*T.MathUtils.clamp(delta,-.25,.25)+(1-close)*.37*sin(t*.85+phase)-body.rotation.y
  head.rotation.x=.03+.04*sin(t*3.1+phase)-close*Math.atan2(player.y-1.639*root.scale.y,Math.max(d,.5))
  head.rotation.z=.048*sin(t+phase)
  for(let i=0;i<2;i++)arms[i].rotation.x=.032*sin(t*1.9+i*PI+phase)-close*(i?.16:.046)
  if(rescued&&!settled){arms[1].rotation.x=-.4-1.81*(1-close);arms[1].rotation.z=sin(t*5)*.21}
  if(bandit&&!settled){arms[0].rotation.x=-1.18*close;body.rotation.x+=.18*close}
  if(settled){
    arms[1].rotation.z=.02*sin(t+phase)
    if(rescued){arms[1].rotation.x=-.65*close;head.rotation.x+=.092*sin(t*3)}
    if(bandit){body.rotation.x+=.16;head.rotation.x+=.227}
  }
  eyes.scale.y=.02+.98*Math.min(1,Math.abs((t+phase)%3.82-1.8)*16)
 }
 return {root,update}
}
