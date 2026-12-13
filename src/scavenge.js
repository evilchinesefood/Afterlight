import * as T from 'three'

// One shared program, one indexed mesh per pickup (including the marker).
// The top row carries canvas wear. Labels are part of the same atlas.
const names={food:'Field ration',battery:'Battery',scrap:'Scrap metal',cloth:'Cloth',medicine:'Medical supplies',pack:'Backpack'}
const labels=['RATIONS','POWER','SALVAGE','LINEN','MEDICAL','TRAIL 48']
const accents=[0xf7b83c,0x61deff,0xe98043,0xb0debc,0xff6460,0xa9f668]
function atlas(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const g=canvas.getContext('2d',{willReadFrequently:true})
  g.fillStyle='#fff';g.fillRect(0,0,512,512)
  let seed=6821
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<6;i++){
    const x=(i%2)*256,y=128+Math.floor(i/2)*128
    g.fillStyle='#161f22';g.fillRect(x+3,y+3,250,122)
    g.fillStyle='#f2e5c6';g.fillRect(x+16,y+19,224,3)
    g.textAlign='center';g.font='bold 43px sans-serif'
    g.fillText(labels[i],x+128,y+77,222)
    g.font='bold 14px monospace';g.fillText('GH   /   0'+(i+1)+'    ■■■■',x+128,y+104)
  }
  for(let i=0;i<8200;i++){
    g.fillStyle=i%2?'#12171e':'#976b44'
    g.globalAlpha=rand()*.39
    g.fillRect(rand()*512,rand()*512,rand()*5,rand()*4)
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  return tex
}
function prototype(type) {
  const id=Object.keys(names).indexOf(type),accent=accents[id]
  const pos=[],nor=[],col=[],uv=[],index=[]
  const metal=0x9b9a89,black=0x262822,cream=0xf0dcc1
  function add(g,x,y,z,color,rx=0,ry=0,rz=0,label=false,glow=false){
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
    const first=pos.length/3
    const c=new T.Color(color).multiplyScalar(glow?4:1)
    const {position:p,normal:n,uv:t}=g.attributes
    for(let i=0;i<p.count;i++){
      pos.push(p.getX(i),p.getY(i),p.getZ(i))
      nor.push(n.getX(i),n.getY(i),n.getZ(i))
      const shade=glow?1:Math.min(1,.72+1.36*p.getY(i))
      col.push(c.r*shade,c.g*shade,c.b*shade)
      if(label)uv.push((id%2+t.getX(i))*.5,1-(2+Math.floor(id/2)-t.getY(i))*.25)
      else uv.push(.04+.29*t.getX(i),.76+.23*t.getY(i))
    }
    if(g.index)for(const n of g.index.array)index.push(first+n)
    else for(let i=0;i<p.count;i++)index.push(first+i)
    g.dispose()
  }
  const box=(x,y,z,w,h,d,c,r=0)=>add(new T.BoxGeometry(w,h,d),x,y,z,c,0,0,r)
  const round=(x,y,z,r,h,c)=>add(new T.CylinderGeometry(r,r,h,12),x,y,z,c)
  function tag(x,y,z,w,h){
    add(new T.PlaneGeometry(w,h),x,y,z,0xffffff,0,0,0,true)
  }
  let height=.35
  if(type==='food'||type==='battery'){
    const food=type==='food'
    for(let i=0;i<2;i++){
      const r=food?.108:.081,x=(i-.5)*2.2*r,z=i?.035:-.026,h=food?(i?.22:.27):.305
      round(x,h*.5,z,r,h,food?(i?0x4d7550:0xbe4828):black)
      for(const y of [.015,h-.014])round(x,y,z,r*1.04,.022,metal)
      round(x,h-.058,z,r*1.01,.06,accent)
      if(food)round(x,h+.003,z,.031,.009,black)
      else round(x,h+.009,z,.036,.022,cream)
      tag(x,h*.43,z+r+.002,r*1.69,r*.9)
    }
  }else if(type==='pack'){
    const bag=0x556346,trim=0x2e392c
    box(0,.29,0,.43,.56,.27,bag)
    box(0,.55,0,.36,.085,.244,bag)
    box(0,.42,.144,.436,.19,.072,trim)
    box(0,.173,.172,.355,.207,.116,bag)
    box(0,.224,.232,.356,.016,.014,black)
    for(const s of [-1,1]){
      box(.238*s,.183,0,.073,.27,.198,trim)
      box(.126*s,.401,.186,.044,.19,.025,black)
      box(.126*s,.387,.203,.063,.053,.018,metal)
      box(.136*s,.246,-.148,.051,.448,.04,black)
      box(.056*s,.607,0,.025,.064,.032,trim)
    }
    box(0,.636,0,.13,.023,.032,trim)
    tag(0,.444,.182,.161,.083)
    height=.67
  }else if(type==='medicine'){
    box(0,.162,0,.435,.316,.189,0xb03829)
    box(0,.28,0,.438,.016,.204,black)
    for(const s of [-1,1]){
      box(.175*s,.16,0,.044,.325,.21,black)
      box(.07*s,.334,0,.025,.074,.022,metal)
      box(0,.173,.099*s,.18,.053,.013,cream)
      box(0,.173,.099*s,.053,.18,.015,cream)
    }
    box(0,.36,0,.16,.029,.031,black)
    height=.39
  }else if(type==='cloth'){
    for(let i=0;i<5;i++)box(.008*(i%2),.034+i*.055,0,.48-i*.02,.052,.274,[cream,0xafb6a1,0x7f8c88][i%3])
    for(const s of [-1,1])box(s*.14,.142,0,.028,.284,.29,0x9e633a)
    tag(0,.168,.14,.189,.098)
  }else{
    box(0,.097,0,.493,.185,.304,0x544a38)
    for(const s of [-1,1])box(.235*s,.12,0,.041,.219,.316,accent)
    tag(0,.105,.156,.231,.115)
    for(let i=0;i<4;i++){
      add(new T.CylinderGeometry(.036,.036,.411,8),.02*i-.047,.226,i*.069-.11,i%2?0xb15b36:metal,0,0,1.52)
    }
    add(new T.TorusGeometry(.094,.017,4,12),.092,.277,.018,metal,1.71)
  }
  add(new T.OctahedronGeometry(.066),0,height+.172,0,accent,0,0,0,false,true)
  const geo=new T.BufferGeometry()
  for(const [key,data,stride] of [['position',pos,3],['normal',nor,3],['color',col,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,stride))
  geo.setIndex(index)
  return geo
}

export function fieldSupplies(ctx){
  const mat=new T.MeshLambertMaterial({map:atlas(),vertexColors:true})
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float beacon=step(1.2,max(max(vColor.r,vColor.g),vColor.b));
      totalEmissiveRadiance+=diffuseColor.rgb*(.065+.77*beacon);
    `)
  }
  const templates={},items=[]
  const avoid=[[-24.4,-22.35],[60.4,-13.65],[-16,-90],[-6.42,13],[6.6,-25],[-6.3,-43],[6.4,-57],[-3,-82],[11,-101],[17,-108],[14,-105],...ctx.sites.map(s=>[s.x,s.z])]
  function put(type,x,z,heading=0,indoor=false){
    for(const [dx,dz] of [[0,0],[.86,.47],[-.83,-.6],[-.55,1.18],[.69,-1.43],[1.7,.21],[-1.55,.31],[0,1.85]]){
      const X=x+dx,Z=z+dz
      if(!ctx.clear(X,Z,.52)||avoid.some(([a,b])=>(X-a)**2+(Z-b)**2<7.84))continue
      templates[type]??=prototype(type)
      const o=new T.Mesh(templates[type],mat)
      const verge=Math.max(Math.abs(X),Math.abs(Z))>72&&Math.abs(X)>5.45
      o.position.set(X,indoor?.057:verge?-.038:0,Z);o.rotation.y=heading
      o.visible=false
      ctx.scene.add(o)
      avoid.push([X,Z])
      items.push({x:X,z:Z,o,type,title:names[type],taken:false,d:Infinity})
      return
    }
  }
  put('pack',1.78,11.16,-.54)
  put('food',-1.74,11.12,.53)
  put('cloth',-5,17.34,1.14)
  put('battery',4.82,15.61,-1.83)
  put('scrap',-4.56,3.79,.74)
  put('medicine',4.47,-7.73,-.35)
  const stock=[
    ['scrap','cloth'],['medicine','battery'],['food','food'],['pack','scrap'],
    ['food','cloth'],['scrap','battery'],['pack','cloth'],['food','battery'],
    ['scrap','pack'],['medicine','cloth'],['battery','scrap'],['cloth','medicine'],
    ['food','battery'],['food','medicine'],['pack','scrap'],['battery','cloth']
  ]
  ctx.sites.forEach(({x,z},i)=>{
    const s=Math.sign(x),pair=stock[i%stock.length]
    put(pair[0],x-5.87*s,z-4.01*s,s*.4,true)
    put(pair[1],x+5.48*s,z+([2,11].includes(i)?-4.25:4.18)*s,Math.PI-s*.5,true)
  })
  for(const [type,x,z] of [
    ['scrap',-3.7,-21],['food',3.79,-30],['cloth',-3.73,-40],
    ['battery',3.35,-51],['medicine',-3.13,-66],['food',-3.9,-75],
    ['cloth',7.7,-81],['scrap',-8,-90],['battery',4,-95],
    ['pack',18.8,-102],['medicine',9,-111],['food',-2.52,-115],
    ['food',-5,81],['cloth',4,95],['battery',-4,110]
  ])put(type,x,z,x>0?-.49:.47)
  return items
}
