import * as T from 'three'
import {streetLights} from './wet'

// One packed sheet for all weathered metal, glazing, paper, traffic signs and livery.
function streetAtlas(random) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const g = canvas.getContext('2d',{willReadFrequently:true})
  const rect = (x,y,w,h,c) => { g.fillStyle=c; g.fillRect(x,y,w,h) }
  const label = (text,y,size,c='#faf8de',width=478) => {
    g.font='900 '+size+'px Arial,sans-serif'
    g.textAlign='center'
    g.fillStyle=c
    g.fillText(text,256,y,width)
  }
  function tile(i,color) {
    g.restore()
    g.save()
    g.translate((i%4)*512, Math.floor(i/4)*256)
    g.beginPath();g.rect(0,0,512,256);g.clip()
    rect(0,0,512,256,color)
  }
  function border(color,w=7,d=14) {
    g.strokeStyle=color
    g.lineWidth=w
    g.strokeRect(d,d,512-2*d,256-2*d)
  }
  function weather(n,c,r=1) {
    g.fillStyle=c
    for(let i=0;i<n;i++){
      const x=random()*512,y=random()*256,s=1+random()*r
      for(let j=0;j<12;j++)
        g.fillRect(x+(random()-.5)*s,y+(random()-.5)*s,random()*s*.35,random()*s*.6)
    }
  }
  function drip(n,c) {
    for(let i=0;i<n;i++) rect(random()*512,random()*256,random()*2,random()**5*100,c)
  }
  function circle(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()
  }
  function polygon(col,pts){
    g.beginPath()
    for(const [x,y] of pts)g.lineTo(x,y)
    g.closePath();g.fillStyle=col;g.fill()
  }
  function bolt(x,y,r){
    circle(x+1,y+2,r+1,'#130c08aa')
    circle(x,y,r,'#817974')
    circle(x-1,y-1,r*.59,'#ddd9c4')
    rect(x-r*.48,y,r,.84,'#4e4539')
  }
  g.save()
  tile(0,'#fcfcfc')
  drip(420,'#13090015')
  weather(600,'#20140c24',3)
  weather(75,'#623e2b4a',12)
  for(let i=0;i<65;i++)rect(random()*512,random()*256,random()*80,1,'#3d353539')
  tile(1,'#33434d')
  const glass=g.createLinearGradient(0,0,30,256)
  ;['#17202a','#779197','#374c50','#121f28','#121b21'].forEach((c,i)=>glass.addColorStop([0,.07,.36,.8,1][i],c))
  rect(0,0,512,256,glass)
  for(let i=0;i<32;i++) rect(random()*512,-8,random()*70,random()*90,'#100c0b26')
  // Interrupted skyline reflections, pale sky and ghosted seat silhouettes.
  polygon('#121b2399',[[0,10],[78,10],[78,67],[114,67],[114,32],[165,32],[165,89],[232,89],[232,112],[0,134]])
  polygon('#13192394',[[322,117],[322,37],[378,37],[378,82],[470,82],[470,46],[512,46],[512,146]])
  for(let u=22;u<78;u+=14)for(let y=38;y<84;y+=15)
    rect(u,y,6,9,'#d1ab7b46')
  for(const u of [64,324]){
    rect(u,128,82,74,'#0b10196b')
    rect(u-32,198,144,62,'#0d131d99')
  }
  for(const u of [102,192,368]){
    polygon('#b8e7ef1e',[[u,12],[u+76,12],[u-23,244],[u-122,244]])
    polygon('#d4e7f431',[[u+82,12],[u+87,12],[u-9,244],[u-15,244]])
  }
  drip(260,'#a6bcbd24')
  weather(1200,'#a8a69130',3)
  border('#0d1619',9,4)
  tile(2,'#2c302f')
  for(let i=-2;i<6;i++){
    g.beginPath()
    g.moveTo(120*i,0);g.lineTo(120*i+62,0);g.lineTo(120*i+182,256);g.lineTo(120*i+120,256)
    g.fillStyle='#fbc869'
    g.fill()
  }
  rect(0,0,512,11,'#413a2b')
  rect(0,244,512,12,'#413a2b')
  tile(3,'#e7e0bf')
  border('#252f2d')
  rect(22,23,468,78,'#9e301d')
  label('D A N G E R',86,76)
  for(const x of [32,474])for(const y of [35,217])bolt(x,y,7)
  label('QUARANTINE',172,76,'#262826',433)
  label('RESTRICTED  AREA',220,40,'#262826')
  tile(4,'#215950')
  border('#dcdcba')
  label('↑  NORTH',96,85)
  label('FOREST RD',210,118)
  tile(5,'#f8ecc9')
  border('#47473d')
  label('R I D G E   C O U N T Y',68,40,'#a14025')
  label('8C4–927',199,140,'#2f3a3c')
  tile(6,'#eee9d5')
  for(const y of [6,213]){
    rect(0,y,512,34,'#202f42')
    rect(0,y+16,512,10,'#bd8f42')
  }
  label('POLICE',161,148,'#142338',364)
  label('G R E Y H A V E N',201,35,'#805321',295)
  for(const x of [42,470]){
    polygon('#243345',[[x-29,71],[x+29,71],[x+28,146],[x,183],[x-28,146]])
    polygon('#c28d35',[[x-21,80],[x+21,80],[x+20,143],[x,168],[x-20,143]])
    circle(x,115,13,'#39464b')
  }
  tile(7,'#ebe7d3')
  border('#292d2b')
  label('ROAD',112,98,'#252626')
  label('CLOSED',211,102,'#252626')
  tile(8,'#e2d8be')
  label('The Daily Press',52,54,'#393733')
  rect(11,58,490,4,'#252526')
  label('EVACUATE NOW',134,72,'#272421')
  for(let j=0;j<4;j++)for(let k=0;k<17;k++)rect(j*125+14,148+6*k,random()*50+56,3,'#4d443d')
  tile(9,'#174b43')
  border('#e7e6d1',9,10)
  label('M A I N    S T',183,148,undefined,421)
  for(const x of [27,485])for(const y of [36,220])bolt(x,y,8)
  tile(10,'#d7af58')
  label('TAXI',205,202,'#1a1b17')
  tile(11,'#b6b5a4')
  // The same tile packs a stamped alloy wheel, fluted lamp and bonnet.
  const alloy=g.createLinearGradient(9,12,173,238)
  ;['#666761','#eee8d6','#645f59','#adaba4','#46423a'].forEach((c,i)=>alloy.addColorStop(i*.25,c))
  for(const [r,c] of [[127,'#25211e'],[119,alloy],[111,'#696a65'],[106,'#22252b'],[86,'#10141b']])circle(128,128,r,c)
  g.save();g.translate(128,128)
  for(let i=0;i<10;i++){
    polygon(i%2?'#908976':'#b6b4a9',[[-14,27],[15,26],[19,103],[-2,108]])
    polygon('#eee6cc',[[-14,36],[-11,36],[2,108],[-2,108]])
    polygon('#423c37',[[14,36],[20,38],[23,104],[18,103]])
    g.rotate(Math.PI/5)
  }
  g.restore()
  circle(128,128,42,'#3c3d39');circle(128,128,37,alloy)
  for(let i=0;i<5;i++)bolt(128+27*Math.cos(i*1.257),128+27*Math.sin(i*1.257),5)
  circle(128,128,16,'#222a2d');circle(128,128,13,'#77746e')
  rect(256,0,256,128,'#bebbb0')
  for(let i=0;i<42;i++)rect(256+i*6,5,3,116,'#ffffff75')
  for(let i=0;i<9;i++)rect(260,5+i*14,243,4,'#ffffff77')
  rect(256,128,256,128,'#293b4f')
  for(const x of [268,493])rect(x,128,5,128,'#aa853e')
  g.fillStyle='#d2c9ae';g.font='900 89px Arial'
  g.fillText('034',384,225,164)
  tile(12,'#1b2224')
  for(let i=0;i<8;i++){
    rect(0,i*32,512,8,'#757675')
    rect(0,i*32+8,512,10,'#080a0b')
  }
  tile(13,'#28313b')
  const steel=g.createLinearGradient(0,0,12,256)
  ;['#d3d5ce','#8b9091','#4f555a','#444a50','#22262d'].forEach((c,i)=>steel.addColorStop([0,.056,.17,.6,1][i],c))
  rect(0,0,512,256,steel)
  drip(314,'#5b392345')
  weather(512,'#754e3048',13)
  weather(50,'#bca98627',19)
  for(let i=0;i<16;i++){
    const x=random()*512, y=random()*256
    rect(x,y,random()*92,1.5,'#ac937e75')
    rect(x,y+2,random()*92,1,'#120c08b2')
  }
  tile(14,'#22272e')
  g.drawImage(canvas,512,0,512,256,0,0,512,256)
  function fracture(x,y,r){
    const outer=new Array(17).fill(0).map((_,n)=>{
      const a=n*Math.PI*2/17,dist=r*(.23+random()*.88)
      const dx=Math.cos(a),dy=Math.sin(a)
      let xx=0,yy=0
      g.strokeStyle='#c9d6c8a9'
      g.lineWidth=.84
      g.beginPath();g.moveTo(x,y)
      for(let i=0;i<8;i++){
        xx=x+dist*(i+1)*dx/8+random()*5
        yy=y+dist*(i+1)*dy/8+random()*5
        g.lineTo(xx,yy)
      }
      g.stroke()
      return [xx,yy]
    })
    for(let i=0;i<6;i++){
      const f=i*.119+.052
      g.beginPath()
      for(let n=0;n<outer.length;n++){
        const [a,b]=outer[n]
        const d=f+random()*.17
        g.lineTo(x+(a-x)*d,y+(b-y)*d)
      }
      g.closePath()
      if(!i){g.fillStyle='#080807';g.fill()}
      g.strokeStyle='#c6d8db82'
      g.stroke()
    }
  }
  fracture(319,118,194)
  fracture(188,84,97)
  fracture(351,135,64)
  fracture(102,187,109)
  tile(15,'#f7f1da')
  border('#141b1e')
  label('SPEED LIMIT',85,65,'#141b1e')
  label('35',218,138,'#141b1e')
  g.restore()
  for(let i=2;i<16;i++){
    if(i===13) continue
    g.save()
    g.translate((i%4)*512, Math.floor(i/4)*256)
    g.beginPath();g.rect(0,0,512,256);g.clip()
    weather(320,'#473c2b2a',6)
    weather(70,'#6351474d',11)
    drip(300,'#30261820')
    g.restore()
  }
  // A repeated grain field avoids generating two million random values.
  const grain=new Int8Array(65536)
  for(let i=0;i<grain.length;i++)grain[i]=Math.round((random()-.53)*39)
  const pixels=g.getImageData(0,0,2048,1024)
  const p=pixels.data
  for(let i=0;i<p.length;i+=4){
    const noise=grain[(i>>>2)&65535]
    p[i]+=noise;p[i+1]+=noise;p[i+2]+=noise
  }
  g.putImageData(pixels,0,0)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

export function street(ctx) {
  let state=108344
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const {PI}=Math
  const white=0xffffff
  const lamps=[]
  function source(x,y,z,hue,id){
    const p=new T.Vector3(x,y,z).applyQuaternion(group.quaternion).add(group.position)
    lamps.push([p.x,p.y,p.z,hue,id])
  }
  const paint=new T.MeshLambertMaterial({map:streetAtlas(rand),vertexColors:true})
  // Keep the heavier street fittings in their own spatial batch.
  paint.userData.cellSize=12
  state=4772236
  const lit=new T.MeshBasicMaterial({color:new T.Color(3,3,3),vertexColors:true})
  lit.onBeforeCompile=shader=>{
    shader.uniforms.circuits=ctx.streetUniforms.circuits
    shader.vertexShader='uniform float circuits;\n'+shader.vertexShader.replace('#include <color_vertex>',`
       #include <color_vertex>
       if(position.y>4.5)vColor.rgb*=1.-.992*smoothstep(.56,.69,circuits);
    `)
  }
  const boxG=new T.BoxGeometry()
  const luminousG=new T.PlaneGeometry()
  const rods=new Map()
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3(), normal=new T.Vector3()
  const yAxis=new T.Vector3(0,1,0), rot=new T.Quaternion(), axis=new T.Vector3()
  const mat=new T.Matrix4(), color=new T.Color(), point=new T.Vector3()
  const buffers=()=>({position:[],normal:[],color:[],uv:[],index:[],detail:[]})
  let data, lights, group
  function begin(x,z,angle=0){
    group=new T.Group()
    group.position.set(x,0,z)
    group.rotation.y=angle
    data=buffers()
    lights=buffers()
  }
  function finish(){
    for(const ds of [data,lights]){
      if(!ds.position.length)continue
      const geo=new T.BufferGeometry()
      geo.setIndex(ds.index.concat(ds.detail))
      geo.userData.detail=ds.detail.length
      for(const key of ['position','normal','color','uv']) geo.setAttribute(key,new T.Float32BufferAttribute(ds[key],key==='uv'?2:3))
      const mesh=new T.Mesh(geo,ds===data?paint:lit)
      mesh.castShadow=mesh.receiveShadow=ds===data
      group.add(mesh)
    }
    return group
  }
  function add(){ctx.add(finish())}
  function vertex(ds,x,y,z,u,v,t){
    ds.position.push(x,y,z)
    ds.normal.push(normal.x,normal.y,normal.z)
    // Fade into contact shadow near the road on rubber, paint and litter.
    const shade=y<.44?.43+.57*Math.max(0,y)/.44:1
    ds.color.push(color.r*shade,color.g*shade,color.b*shade)
    if(t===16||t===17||t===11){
      u=(t===16?0:.5)+.5*u
      if(t!==16)v=(t===11?.5:0)+.5*v
      t=11
    }
    ds.uv.push(((t%4)+.016+.968*u)*.25,1-(Math.floor(t/4)+.984-.968*v)*.25)
  }
  function quad(p,q,r,s,col,t=0,face=0){
    if(face<0)return quad(q,p,s,r,col,t,1)
    const ds=t<0?lights:data
    color.set(col)
    a.fromArray(p); b.fromArray(q); c.fromArray(r)
    normal.subVectors(b,a).cross(c.sub(a)).normalize()
    const k=ds.position.length/3
    ds.index.push(k,k+1,k+2,k,k+2,k+3)
    vertex(ds,...p,0,0,t);vertex(ds,...q,1,0,t)
    vertex(ds,...r,1,1,t);vertex(ds,...s,0,1,t)
    // Only the open sheets require a reverse face. Let WebGL cull the
    // hidden sides of solid bodies, wheels, poles and street furniture.
    if(ds===data&&!face){
      normal.negate()
      ds.index.push(k+4,k+6,k+5,k+4,k+7,k+6)
      vertex(ds,...p,0,0,t);vertex(ds,...q,1,0,t)
      vertex(ds,...r,1,1,t);vertex(ds,...s,0,1,t)
    }
  }
  function geom(geo,col,t,detail,count=geo.index.count){
    const ds=t<0?lights:data
    color.set(col)
    const {position,normal:n,uv}=geo.attributes
    const k=ds.position.length/3
    const out=detail&&ds===data?ds.detail:ds.index
    for(let i=0;i<count;i++)out.push(k+geo.index.getX(i))
    for(let j=0;j<position.count;j++){
      point.fromBufferAttribute(position,j).applyMatrix4(mat)
      normal.fromBufferAttribute(n,j).transformDirection(mat)
      vertex(ds,point.x,point.y,point.z,uv.getX(j),uv.getY(j),t)
    }
  }
  function box(x,y,z,w,h,d,col,t=0,rz=0,ry=0,rx=0){
    rot.setFromEuler(new T.Euler(rx,ry,rz))
    mat.compose(a.set(x,y,z),rot,b.set(w,h,d))
    geom(boxG,col,t,Math.max(w,h,d)<.31||w*h+h*d+d*w<.089)
  }
  function illuminatedFace(x,y,z,w,h,col){
    // The housing behind each lens is already sealed.
    mat.makeScale(w,h,1).setPosition(x,y,z)
    geom(luminousG,col,-1)
  }
  function rod(p,q,r,col,n=7,t=0,cap=true){
    // Nested cylinders and inlaid wheel rims only need the outward cap.
    let k=n+(cap?100:0)
    if(!rods.has(k))rods.set(k,new T.CylinderGeometry(1,1,1,n,1,!cap))
    a.fromArray(p); b.fromArray(q); axis.subVectors(b,a)
    const len=axis.length()
    rot.setFromUnitVectors(yAxis,axis.normalize())
    mat.compose(a.add(b).multiplyScalar(.5),rot,b.set(r,len,r))
    const geo=rods.get(k)
    geom(geo,col,t,len<.31&&r<.245||r<.044&&len<1.68,cap===1?n*9:geo.index.count)
  }
  function board(x,y,z,w,h,d,t){
    box(x,y,z,w,h,d,0x777772)
    quad([x-w/2,y-h/2,z+d*.5+.004],[x+w/2,y-h/2,z+d*.5+.004],[x+w/2,y+h/2,z+d*.5+.004],[x-w/2,y+h/2,z+d*.5+.004],white,t,1)
  }
  const dark=0x1a1c1b, iron=0x49504f, steel=0x979991, chrome=0xc4c5c0
  const hubFace=new T.CircleGeometry(.221,12)
  function car(x,z,yaw,col,style='sedan'){
    begin(x,z,yaw)
    const wreck=style==='wreck', suv=style==='wagon'||wreck, police=style==='police', taxi=style==='taxi'
    const roof=suv?1.76:1.43, belt=suv?1.08:.92
    const end=suv?-1.96:-1.51
    const top=suv?-1.8:-.91
    const g=police?0x314559:col
    const glass=police||rand()>.22?white:0x817971
    box(0,.43,0,1.45,.31,4.23,dark)
    // Car body cross sections run from the back of the trunk to the nose.
    const sections=[
      [-2.27,.845,belt-.085],[-1.96,.926,belt-.03],[-.85,.956,belt],
      [.84,.964,belt],[1.78,.935,belt-.065],[2.24,.843,belt-.16]
    ]
    const rings=sections.map(([z,w,h])=>[
      [-w+.045,.335,z],[-w,.525,z],[-w,h-.069,z],[-w+.084,h,z],
      [w-.084,h,z],[w,h-.069,z],[w,.525,z],[w-.045,.335,z]
    ])
    // Pressed hood with two swept ridges and a central unit-number panel.
    const bonnet=[[.84,.88,belt],[1.78,.851,belt-.065],[2.24,.759,belt-.16]].map(([z,w,h])=>[
      [-w,h,z],[-.558,h+.035,z],[-.481,h+.019,z],[.481,h+.019,z],[.558,h+.035,z],[w,h,z]
    ])
    for(let i=1;i<rings.length;i++){
      const p=rings[i-1],q=rings[i]
      for(let j=0;j<7;j++){
        if(wreck&&i>=4&&j===3) {
          quad(p[j],q[j],q[j+1],p[j+1],dark,13,1)
        }else if(i>=4&&j===3){
          const a=bonnet[i-4],b=bonnet[i-3]
          for(let k=0;k<5;k++){
            if(k===2&&police&&i===4)quad(b[k],b[k+1],a[k+1],a[k],white,17,1)
            else quad(a[k],b[k],b[k+1],a[k+1],g,0,1)
          }
        }else if(police&&(j===1||j===5||j===6||j===0)){
          quad(p[j],q[j],q[j+1],p[j+1],white,13,1)
        } else quad(p[j],q[j],q[j+1],p[j+1],(j===0||j===6)?iron:g,0,1)
      }
    }
    if(!wreck){
      const b=bonnet[2]
      quad(b[0],b[5],b[4],b[1],g,0,1)
    }
    for(const [i,j] of [[0,0],[5,1]]){
      const p=rings[i]
      quad(p[0],p[7],p[5],p[2],g,0,j?1:-1)
      quad(p[2],p[5],p[4],p[3],g,0,j?1:-1)
      box(0,.407,p[0][2],1.793,.171,.16,iron)
      box(0,.49,p[0][2],1.786,.032,.185,steel)
      if(police||taxi)box(0,.4,p[0][2],.49,.153,.185,white,5)
      else box(0,.4,p[0][2],.49,.153,.185,iron,13)
      for(const s of [-1,1]){
        box(.635*s,j?.637:belt-.25,p[0][2],.419,.142,.046,j?0xd6c4a2:0xa42512,11)
        box(.808*s,j?.63:belt-.25,p[0][2],.065,.136,.055,0xec8031,11)
      }
    }
    box(0,.609,2.244,.789,.185,.028,white,12)
    box(0,belt-.275,-2.278,.164,.047,.042,chrome)
    box(0,.602,2.259,.087,.054,.031,chrome)
    quad([-.832,belt,1.03],[.832,belt,1.03],[.72,roof,.326],[-.72,roof,.326],glass,police||suv?14:1,1)
    quad([.824,belt-.026,end],[-.824,belt-.026,end],[-.72,roof,top],[.72,roof,top],glass,1,1)
    box(0,roof,(top+.311)*.5,1.48,.064,.365-top,g)
    for(const s of [-1,1]){
      quad([s*.83,belt-.01,end],[s*.834,belt,1.03],[s*.72,roof,.326],[s*.72,roof,top],glass,1,-s)
      rod([s*.828,belt,1.03],[s*.72,roof,.32],.046,g,6,0,false)
      rod([s*.826,belt-.02,end],[s*.723,roof,top],.074,g,6,0,false)
      rod([s*.832,belt,-.26],[s*.723,roof,-.275],.052,dark,6,0,false)
      rod([s*.837,belt-.017,end],[s*.84,belt,1.03],.027,steel,5,0,false)
      box(s*.958,.542,.02,.021,.043,2.11,dark)
      box(s*.874,belt+.096,.687,.3,.119,.171,g)
      box(s*.91,belt+.097,.594,.197,.087,.01,glass,1)
      box(s*.954,belt-.153,-.19,.045,.04,.194,chrome)
      box(s*.946,belt-.153,-.863,.045,.04,.194,chrome)
      box(s*.96,(belt+.36)*.5,-.29,.016,belt-.456,.02,dark)
      if(suv)box(s*.616,roof+.076,-.72,.049,.07,1.85,iron)
      if(police) box(.967*s,.704,.032,.025,.341,1.92,white,6)
      for(const zz of [-1.46,1.45]){
        rod([s*.809,.371,zz],[s*.967,.371,zz],.413,0x1a1b1b,10)
        rod([s*.757,.347,zz],[s*.998,.347,zz],.349,0x2e2b27,10,0,1)
        // Keep the steel rim and tire volumes. A single front disc
        // replaces the five overlapping spokes and recessed hub cylinders.
        rod([s*.99,.347,zz],[s*1.016,.347,zz],.229,steel,12,0,false)
        mat.makeRotationY(s*PI/2).setPosition(s*1.016,.347,zz)
        geom(hubFace,white,16)
        // A raised metal lip catches sunlight along the fender silhouette.
        // Concentrate the bevel detail on the stranded patrol car at spawn.
        if(police){
          const edge=(i,w,r)=>[s*w,.35+r*Math.sin(i*PI/7),zz+r*Math.cos(i*PI/7)]
          for(let i=0;i<7;i++)
            quad(edge(i,.992,.392),edge(i+1,.992,.392),edge(i+1,.939,.45),edge(i,.939,.45),steel,13,s)
        }
      }
    }
    if(wreck){
      quad([-.67,1.062,1.012],[.63,1.062,1.012],[.45,1.272,1.421],[-.612,1.175,1.368],0x47211d,13)
      quad([-.612,1.175,1.368],[.45,1.272,1.421],[.48,1.342,1.566],[-.574,1.384,1.612],0x774541,13)
      box(.08,1.042,1.814,1.25,.089,.323,dark)
      for(let i=0;i<9;i++)box(-.492+i*.118,1.09,1.802,.062,.112,.371,0x44291e,13,.111)
      box(-.239,.67,2.278,.96,.142,.059,dark,12,-.16)
    }
    if(police){
      box(0,roof+.096,-.179,1.326,.101,.241,iron)
      // Damaged light bar, wipers, push bumper, two radio antennae.
      for(const s of [-1,1]){
        source(.36*s,roof+.185,-.04,s>0?0xff201a:0x326bff,-2)
        box(.36*s,roof+.185,-.179,.584,.126,.256,s>0?0xee2522:0x395ddc,11)
        box(.36*s,roof+.248,-.179,.61,.022,.266,dark)
        box(.36*s,roof+.132,-.179,.61,.021,.269,dark)
        for(let k=-2;k<=2;k++)illuminatedFace(.36*s+k*.115,roof+.185,-.046,.092,.076,s>0?0xff4731:0x295abc)
        box(.358*s,1.01,.932,.635,.025,.024,dark,0,.055)
        rod([s*.521,.93,1.012],[s*.377,1.015,.935],.014,iron,5)
        rod([s*.609,.871,1.733],[s*.642,.928,1.027],.012,steel,4)
        rod([s*.609,.871,1.733],[s*.526,.775,2.176],.012,iron,4)
        box(s*.388,.584,2.365,.063,.513,.144,dark,0,0,0,-.165)
        box(s*.393,.695,2.369,.066,.083,.157,steel,0,0,0,-.165)
        const ax=s*.512
        rod([ax,.842,-1.872],[ax,1.008,-1.871],.033,iron,6)
        rod([ax,1.008,-1.871],[ax,1.972,-1.912],.008,dark,4)
      }
      rod([-.851,.594,2.378],[.851,.594,2.378],.026,dark,8)
      rod([-.396,.791,2.348],[.396,.791,2.348],.031,dark,8)
      illuminatedFace(.592,.653,2.274,.316,.092,0xf6ba6f)
      box(-.596,.637,2.268,.313,.138,.009,white,14)
      box(.96,belt+.331,.598,.15,.027,.021,iron)
      rod([.922,belt+.098,.688],[.922,belt+.331,.598],.019,iron,6)
      rod([.922,belt+.331,.525],[.922,belt+.331,.645],.099,dark,8)
      rod([.922,belt+.331,.63],[.922,belt+.331,.652],.079,steel,8,11)
    }
    if(taxi)box(0,roof+.14,-.17,.65,.235,.18,white,10)
    const w=Math.abs(Math.cos(yaw)),d=Math.abs(Math.sin(yaw))
    ctx.shadow(x,z,2.9*w+4.9*d,5.5*w+2.75*d,.89)
    ctx.solid(x,z,1.9*w+3.27*d,4.32*w+1.67*d,roof,'prop',0)
    add()
  }

  function barricade(x,z,angle,sign=0){
    begin(x,z,angle)
    for(const s of [-1,1]){
      box(s*.958,.551,0,.094,1.1,.09,iron)
      box(s*.958,.063,0,.202,.126,.75,0x282d2a)
      rod([s*.958,.133,.342],[s*.958,.583,0],.035,steel,5)
    }
    for(const h of [.47,.939]){
      box(0,h,.044,2.653,.323,.084,white,2)
      for(const s of [-1,1]) rod([s*.958,h,.07],[s*.958,h,.096],.029,steel,5,0,1)
    }
    if(sign){
      for(const s of [-1,1])box(s*.385,1.279,0,.065,.68,.067,steel)
      board(0,1.537,.042,1.565,.833,.058,sign)
      box(-.96,1.173,0,.221,.169,.197,dark)
      rod([-.96,1.227,0],[-.96,1.4,0],.107,0xff8125,9,-1)
    }
    const a=Math.abs(Math.cos(angle)),b=Math.abs(Math.sin(angle))
    ctx.solid(x,z,2.621*a+.24*b,2.621*b+.24*a,sign?1.941:1.1,'prop',32,0,finish()).surface='wood'
    ctx.shadow(x,z,3.11*a+b,3.11*b+a,.62)
  }
  const coneG=new T.CylinderGeometry(.039,.168,.626,10)
  const stripeG=new T.CylinderGeometry(.068,.099,.135,10,1,true)
  function cone(x,z,down=false){
    begin(x,z,rand()*6)
    const orange=0xf4692a
    box(0,down?.21:.037,0,.408,.074,.408,0x312e2a,0,0,0,down?1.36:0)
    rot.setFromEuler(new T.Euler(down?1.86:0,0,0))
    mat.makeRotationFromQuaternion(rot).setPosition(0,down?.144:.385,down?.337:0)
    geom(coneG,orange,0)
    mat.setPosition(0,down?.112:.49,down?.445:0)
    geom(stripeG,0xece6db,0)
    add()
    ctx.shadow(x,z,.59,.59,.69)
  }
  // Traffic lamps sit flush against the metal backing. Draw the front
  // glass as a disc rather than two overlapping capped cylinders.
  const lens=new T.CircleGeometry(.16,10)
  function signal(x,z,angle){
    begin(x,z,angle)
    rod([0,0,0],[0,5.869,0],.119,iron,9)
    rod([0,0,0],[0,.888,0],.213,iron,8,0,1)
    rod([0,.887,0],[0,1.96,0],.14,iron,8,0,1)
    box(0,.11,0,.48,.221,.48,steel)
    rod([0,5.691,0],[10.85,5.691,0],.085,iron,8)
    rod([0,4.41,0],[1.44,5.691,0],.069,iron,6)
    rod([0,5.69,0],[10.753,5.312,0],.038,iron,5)
    for(let i=0;i<3;i++){
      const u=[2.94,6.04,9.321][i]
      const tilt=i===0&&z<8?.232:0
      box(u,4.846,0,.572,1.422,.263,0x191e1d,0,tilt)
      box(u,4.846,.12,.523,1.384,.06,0xc4873d,0,tilt)
      box(u,4.846,.154,.479,1.341,.025,0x1a1c1b,0,tilt)
      rod([u-.17,5.678,0],[u-.17,5.347,0],.049,dark)
      for(let l=0;l<3;l++){
        const h=4.846+(1-l)*.429, v=u+(l-1)*tilt*.429
        mat.makeTranslation(v,h,.208)
        const active=l===0&&!tilt
        if(active)source(v,h,.248,0xff3221,-1)
        geom(lens,active?0xff4123:[0x451915,0x534428,0x1a3530][l],active?-1:0)
        box(v,h+.167,.28,.334,.032,.254,dark,0,tilt)
      }
    }
    board(1.05,3.547,0,2.179,.568,.085,9)
    box(0,2.251,.11,.39,.52,.22,0xa77841)
    box(0,2.251,.242,.33,.45,.045,dark)
    rod([0,2.251,.26],[0,2.251,.279],.117,0x742a1c,8)
    add()
    ctx.solid(x,z,.32,.32,5.83,'prop')
  }
  function lamp(x,z,angle,deferred=false){
    begin(x,z,angle)
    rod([0,0,0],[0,5.744,0],.071,iron,8,0,1)
    rod([0,0,0],[0,.726,0],.153,iron,8,0,1)
    rod([0,.702,0],[0,.866,0],.128,steel,8)
    rod([0,5.673,0],[.383,6.243,0],.07,iron,6)
    rod([.366,6.224,0],[.968,6.444,0],.061,iron,6)
    rod([.946,6.435,0],[1.911,6.44,0],.058,iron,6)
    box(1.981,6.43,0,.784,.175,.38,iron)
    box(2.04,6.324,0,.581,.078,.286,0x949289)
    source(2.04,6.266,0,lamps.length%4===3?0xadcfff:0xffbc69,lamps.length)
    add()
    if(deferred)(ctx.pineLights??=[]).push([x,z])
    else ctx.solid(x,z,.216,.216,6.12,'prop')
  }
  function wire(p,q,sag){
    let prev=p
    for(let i=1;i<=5;i++){
      const f=i/5
      const next=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f-4*f*(1-f)*sag,p[2]+(q[2]-p[2])*f]
      rod(prev,next,.021,dark,3,0,false)
      prev=next
    }
  }
  function utility(x,z,length,angle,transformer){
    begin(x,z,angle)
    rod([0,0,0],[0,8.468,0],.125,0x60463a,8,0,1)
    box(0,7.886,0,2.847,.147,.155,0x6a5740)
    box(0,6.475,0,1.73,.113,.123,0x5d4936)
    for(const s of [-1,1]){
      rod([0,7.027,.068],[s*1.083,7.887,.068],.029,iron,5)
      if(transformer && s===1){
        rod([.422,5.383,0],[.422,6.233,0],.285,steel,9)
        rod([.422,6.121,0],[.422,6.173,0],.315,iron,9)
        box(.227,5.581,0,.44,.094,.203,iron)
      }
    }
    for(const [u,v] of [[-1.263,7.88],[0,8.42],[1.263,7.88],[-.686,6.48],[.686,6.48]]){
      rod([u,v,0],[u,v+.283,0],.056,iron,6,0,1)
      rod([u,v+.169,0],[u,v+.237,0],.073,steel,6,0,false)
      if(length)wire([u,v+.253,0],[u,v+.253,length],v<7?1.003:1.688)
    }
    add()
    ctx.solid(x,z,.262,.262,8.49,'prop')
  }
  function hydrant(x,z){
    begin(x,z)
    const col=0xa52f18
    rod([0,.051,0],[0,.781,0],.159,col,9)
    rod([0,.76,0],[0,.871,0],.122,col,9)
    for(const h of [.11,.222,.687])rod([0,h,0],[0,h+.051,0],.192,col,9)
    rod([-.271,.49,0],[.271,.49,0],.111,0x882710,8)
    rod([0,.484,0],[0,.484,.232],.14,iron,8)
    rod([0,.748,0],[0,.933,0],.056,iron,5)
    add()
    ctx.shadow(x,z,.774,.64,.8)
    ctx.solid(x,z,.437,.437,.92,'prop')
  }
  function bin(x,z,angle){
    begin(x,z,angle)
    const col=0x425954
    box(0,.669,0,2.05,1.122,1.123,col)
    box(0,1.219,0,2.11,.108,1.179,iron)
    for(const s of [-1,1]){
      box(s*.877,.721,0,.077,1.11,1.233,col)
      box(s*.491,1.32,0,.952,.109,1.159,dark)
      for(const t of [-1,1]) box(s*.853,.114,t*.46,.121,.226,.123,iron)
    }
    for(let i=-4;i<=4;i++){
      box(i*.217,1.377,0,.067,.048,1.025,dark)
      box(i*.217,.648,.552,.058,.913,.063,col)
    }
    board(.427,.723,.59,.269,.192,.023,3)
    ctx.solid(x,z,angle?1.22:2.07,angle?2.07:1.22,1.381,'prop',66,0,finish())
    ctx.shadow(x,z,angle?1.84:2.53,angle?2.53:1.84,.77)
  }
  function litter(x,z){
    begin(x,z)
    for(let i=0;i<17;i++){
      const dx=(rand()-.5)*7,dz=(rand()-.5)*6
      const side=rand()*.153+.098, r=rand()*PI
      const sx=Math.cos(r)*side,sy=Math.sin(r)*side,y=.014+rand()*.012
      const col=[0xc5c1ad,0xb1aa91,0xe2dbbc,0x928371][i%4]
      quad([dx-sx-sy,y,dz-sy+sx],[dx+sx-sy,y,dz+sy+sx],[dx+sx+sy,y+.009,dz+sy-sx],[dx-sx+sy,y+.023,dz-sy-sx],col,i%3?8:0,1)
    }
    for(let i=0;i<17;i++){
      const s=.04+rand()*.12
      box((rand()-.5)*4,s*.109,(rand()-.5)*3,s,s*.448,s*.728,[0x65594f,0x57483b,0xa2957e][i%3],0,.33*rand(),PI*rand(),rand()*.283)
    }
    add()
  }

  car(-3.48,7.84,-.153,0x32373a,'police')
  car(3.92,1.19,PI-.15,0xbf7431,'taxi')
  car(-4.06,-12.32,-.108,0x64241b,'wreck')
  const fire=smolder(ctx.scene,-4.25,1.045,-10.61)
  lamps.push([-4.25,1.42,-10.61,0xff5f14,-3])
  car(3.82,-18.52,-.61,0x92a3a4)
  car(-2.24,-25.57,1.954,0xd7d2bc)
  car(4.08,-41.32,PI,0x3b504a,'wagon')
  car(3.63,22.76,PI+.242,0x9a442a)
  barricade(3.34,7.973,-.18,3)
  cone(1.84,8.78)
  cone(4.63,9.26,true)
  cone(-2.08,5.72,true)
  cone(-1.49,4.09)
  barricade(-3.71,2.424,.161)
  barricade(-3.41,20.68,PI-.235,7)
  barricade(3.32,-33.39,.134,7)
  barricade(-3.21,-33,.084)
  signal(6.103,-5.832,-PI*.5)
  signal(-6.103,5.832,0)
  signal(-6.103,-41.832,0)
  signal(6.103,41.832,PI)
  begin(-6.07,-38.461)
  rod([.03,0,0],[.03,6.36,0],.111,steel)
  rod([.03,5.96,0],[6.183,5.96,0],.098,steel)
  rod([.03,4.211,0],[2.04,5.965,0],.077,steel)
  board(4.168,5.949,.071,4.263,2.051,.081,4)
  add()
  for(const s of [-1,1]){
    for(const z of [-36,0,36]){
      signal(36*s-5.808*s,z+6.085*s,PI*.5*s)
      const palette=[0x893526,0xadc0b8,0x37454c,0xc2b994]
      car(18*s+rand()*4,z-3.912,.5*PI+rand()*.49-.245,palette[Math.floor(rand()*4)],z===36?'wagon':'sedan')
      if(z!==0)car(51*s,z+3.8,-.5*PI+rand()*.27,0xa58658,'taxi')
      if(z!==36)barricade(11*s,z+3.441,-PI*s*.5,7)
      bin(27.31*s,z-6.35,0)
      hydrant(10.72*s,z+6.121)
      litter(16*s,z-1.23)
    }
    for(const z of [-54,-18,18,54]){
      car(36*s-3.739,z+rand()*4,rand()>.5?.36:PI-.285,rand()>.5?0xc5bfa5:0x613531,z>0?'wagon':'sedan')
      lamp(6.17*s,z+6.287*s,s>0?PI:0)
      lamp(36*s+6.184,z+6.287,PI)
      hydrant(36*s-6.106,z+4.382)
      if(s===1)bin(6.256*s,z+1.16,PI*.5)
    }
    barricade(36*s-3.076,26.673,PI-.034,3)
    barricade(36*s+3.247,27.388,PI-.162)
  }
  for(let i=-3;i<=3;i++){
    utility(-6.34,18*i+1,i<3?18:0,0,i%2===0)
    utility(i*18-4.5,-6.32,i<3?18:0,PI*.5,i%2!==0)
  }
  for(const z of [-52,-29,-15,-4.1,1.34,6.46,10.45,23.7,43.2,57.32])litter(rand()*6-3,z)
  bin(-6.342,13.52,PI*.5)
  hydrant(6.038,10.218)
  hydrant(-6.143,-14.492)
  for(const z of [-58,58]){
    begin(4.936,z,z>0?PI:0)
    rod([0,0,0],[0,2.557,0],.059,iron)
    board(0,2.004,0,.827,1.071,.035,15)
    add()
  }
  for(const x of [79,99,117,137]){
    for(const side of [-1,1])lamp(x,side*6.25,-side*PI/2)
    litter(x,.53)
  }
  car(84,-3.8,PI*.42,0xc5c4ac,'wagon')
  car(121,3.52,-PI*.39,0xb85832,'sedan')
  // Append collider IDs after legacy doors so 1.6 snapshots stay valid.
  lamp(-5.21,-91,0,true)
  lamp(5.25,-103,PI,true)
  const updateLights=streetLights(ctx,lamps)
  ctx.updateStreet=(time,climate,eye)=>{
    updateLights(time,climate,eye)
    fire.clock.value=time
    fire.rainfall.value=climate.rain
    fire.dusk.value=climate.night
  }
}

// A single draw for smoke, flames and drifting cinders. The turbulence texture
// is sampled on slowly rotating billboards, each with its own age and speed.
function smolder(scene,x,y,z){
  let seed=7412
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const octaves=[5,10,23,51,112].map(n=>Array.from({length:n},()=>Array.from({length:n},random)))
  const lerp=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
  function density(grid,u,v){
    const n=grid.length,s=u*(n-1),t=v*(n-1),i=Math.floor(s),j=Math.floor(t)
    return lerp(lerp(grid[i][j],grid[i+1][j],s-i),lerp(grid[i][j+1],grid[i+1][j+1],s-i),t-j)
  }
  const pixels=new Uint8Array(128*128)
  for(let i=0;i<128;i++)for(let j=0;j<128;j++){
    const u=i/128,v=j/128
    const f=octaves.reduce((sum,grid,k)=>sum+density(grid,u,v)*(.48*.58**k),0)
    const a=Math.max(0,1-.018*(Math.hypot(i-64,j-64)))
    pixels[j*128+i]=Math.min(255,365*Math.max(0,f-.22)*Math.sqrt(a))
  }
  const fleck=new T.DataTexture(pixels,128,128,T.RedFormat)
  fleck.magFilter=T.LinearFilter
  fleck.minFilter=T.LinearMipmapLinearFilter
  fleck.generateMipmaps=true
  fleck.needsUpdate=true
  const geometry=new T.BufferGeometry(), positions=[],seeds=[],indices=[]
  for(let i=0;i<87;i++){
    const offset=positions.length/3
    const p=[random(),random(),random(),i===0?4:i===1?3:i<18?0:i<49?1:2]
    positions.push(-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0)
    seeds.push(...p,...p,...p,...p)
    indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('seeds',new T.Float32BufferAttribute(seeds,4))
  geometry.boundingSphere=new T.Sphere(new T.Vector3(1,3,0),5.8)
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0},cloud:{value:fleck},rainfall:{value:0},dusk:{value:0}},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,rainfall,dusk;
      attribute vec4 seeds;
      varying vec2 vUv;
      varying vec4 tint;
      varying float kind;
      void main(){
        kind=seeds.w;
        float speed=kind<.5?.21:kind<1.5?1.78:.63;
        float age=fract(seeds.z+clock*speed*(.7+.47*seeds.y));
        float rad=seeds.x*11.+age*(seeds.y-.5)*7.;
        vec3 center=vec3((seeds.x-.5)*1.58,0.,(seeds.y-.5)*.76);
        vec2 width;
        if(kind>3.5){
          center=vec3(.16,-1.007,.77);
          width=vec2(6.5);
          tint=vec4(1.31,.223,.025,.34+.05*sin(clock*19.)+.03*cos(clock*7.));
        }else if(kind>2.5){
          center=vec3(.0,.42,0.);
          width=vec2(3.99);
          tint=vec4(1.57,.235,.021,.36+.08*sin(clock*16.11));
        }else if(kind<.5){
          center.y=age*7.+.48;
          center.x+=age*age*4.+.3*sin(age*7.+seeds.z*6.);
          center.z+=sin(age*5.+seeds.x*6.)*age;
          width=vec2(1.25+age*4.3);
          tint=vec4(mix(vec3(.022,.017,.012),vec3(.12,.12,.115),age),.92*(1.-age)*smoothstep(.0,.11,age));
        }else if(kind<1.5){
          center.y=age*(.44+.83*seeds.y);
          center.x+=age*.24+.08*sin(age*4.+seeds.z*7.);
          width=vec2(.48,.66+age*.64)*(1.-age*.52);
          tint=vec4(mix(vec3(5.7,1.35,.113),vec3(2.8,.114,.015),age),.93*(1.-age));
        }else{
          center.y+=age*(2.+2.8*seeds.y);
          center.x+=age*age*1.64+.245*sin(age*5.+seeds.z*6.);
          width=vec2(.014,.049);
          tint=vec4(4.,1.21,.089,1.-age);
        }
        // Gusts shear the plume downwind. The cinders and tongues of fire
        // respond faster than the heavy, colder smoke drifting above them.
        float gust=.24*sin(clock*.74)+.14*sin(clock*1.17)+.56*rainfall;
        if(kind<.5){
          center.x+=gust*age*3.8;
          center.z+=age*age*sin(clock*.67+age*3.);
          tint.rgb=mix(tint.rgb,vec3(.004,.008,.015),dusk*.85);
          tint.rgb+=vec3(.28,.042,.013)*max(0.,1.-age*4.);
          tint.a*=1.-rainfall*.24;
        }else if(kind<2.5){
          center.x+=age*gust*.52;
          center.y*=1.-rainfall*.24;
          tint.a*=1.-rainfall*(kind>1.5?.72:.16);
        }
        vec4 mv=modelViewMatrix*vec4(center,1.);
        float angle=kind<.5?rad:sin(rad)*.37;
        if(kind>3.5)mv=modelViewMatrix*vec4(center+vec3(position.x,0.,-position.y)*width.x,1.);
        else mv.xy+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(position.xy*width);
        tint.a*=1.-smoothstep(26.,57.,-mv.z);
        vUv=position.xy+.5;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D cloud;
      varying vec2 vUv;
      varying vec4 tint;
      varying float kind;
      void main(){
        float a=texture2D(cloud,vUv).r;
        float d=length(vUv-.5);
        if(kind>2.5) a=pow(max(0.,1.-2.*d),2.);
        else if(kind>.5) a=kind>1.5?1.-smoothstep(.23,.5,d):smoothstep(.075,.46,a);
        else a*=1.-smoothstep(.24,.45,d);
        gl_FragColor=vec4(tint.rgb,tint.a*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const wreck=new T.Mesh(geometry,mat)
  wreck.position.set(x,y,z)
  scene.add(wreck)
  return mat.uniforms
}
