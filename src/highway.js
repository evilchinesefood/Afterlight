import * as T from 'three'
import {scenery} from './scenery'
import {shapes} from './prop-shapes'
import {transitFleet} from './transit'

// Route 8 runs across the south of Greyhaven. Stamped panels, paint,
// metal and glazing use a weathered sheet, with separate vehicle models.
function roadSheet(r){
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=1024
  const g=canvas.getContext('2d',{willReadFrequently:true})
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const text=(s,x,y,n,c='#f9f6d9',w=472)=>{
    g.fillStyle=c;g.font='bold '+n+'px Arial, sans-serif'
    g.textAlign='center';g.fillText(s,x,y,w)
  }
  const line=(pts,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath()
    for(const [x,y] of pts)g.lineTo(x,y)
    g.stroke()
  }
  for(let i=0;i<16;i++){
    g.save();g.translate(i%4*512,Math.floor(i/4)*256)
    g.beginPath();g.rect(0,0,512,256);g.clip()
    const cream='#f6f1ce'
    rect(0,0,512,256,'#ebebdf')
    if(i<4){
      rect(0,0,512,256,i===3?'#792519':'#075440')
      g.lineWidth=6;g.strokeStyle=cream;g.beginPath();g.roundRect(13,13,486,230,14);g.stroke()
      if(i===3){
        text('NO ENTRY',256,113,79)
        text('BRIDGE CLOSED',256,200,57)
      }else{
        rect(37,32,101,63,'#182f52');rect(37,32,101,10,'#b23727')
        text('8',88,88,51)
        text(i===2?'EXIT  14':i===0?'EAST':'WEST',256,82,45)
        text(['East Ridge','Cedar Falls','Greyhaven'][i],256,161,79,cream,432)
        line([[256,229],[256,179]],9,cream)
        line([[232,204],[256,179],[280,204]],8,cream)
      }
      for(let x of [26,486])for(let y of [30,224])rect(x,y,6,6,'#9d9682')
    }
    if(i===4){
      rect(0,0,512,256,'#cca337')
      for(let x=-160;x<512;x+=113)line([[x,-18],[x+130,274]],55,'#242a28')
    }
    if(i===5){
      rect(0,0,512,256,'#efcb77')
      text('EVACUATION',256,102,86,'#2b1f15')
      text('ROUTE   /   08',256,211,89,'#2b1f15')
    }
    // The retired vehicle panels now hold cast concrete, W-beam
    // guardrail, reflector and fluted hazard lenses.
    if(i===6){
      const tone=g.createLinearGradient(0,0,0,256)
      for(const [k,col] of [[0,'#d7cab3'],[.39,'#a89a8a'],[.76,'#978f84'],[1,'#655e55']])tone.addColorStop(k,col)
      rect(0,0,512,256,tone)
      for(let j=0;j<13166;j++){
        const x=r()*512,y=r()*256,a=r()
        rect(x,y,.76+a**4*7,.53+r()*3,a>.579?'#3e38314d':'#ffefd842')
      }
      for(let j=0;j<16;j++){
        let x=r()*512,y=r()*217
        for(let k=0;k<6;k++){
          const a=x+r()*27-14,b=y+r()*9
          line([[x,y],[a,b]],.56+r(), '#29251d74')
          x=a;y=b
        }
      }
      for(let x of [76,431])for(let y of [66,184]){
        g.beginPath();g.arc(x,y,8,0,Math.PI*2);g.fillStyle='#e2d6c4';g.fill()
        g.beginPath();g.arc(x,y-2,7,0,Math.PI*2);g.fillStyle='#3a3935';g.fill()
      }
    }else if(i===7){
      const corrugated=g.createLinearGradient(0,0,0,256)
      for(const [k,col] of [[0,'#4f5150'],[.13,'#b3b09a'],[.19,'#f0ead9'],[.26,'#676d69'],
        [.46,'#3b403e'],[.56,'#7d7971'],[.764,'#c7c4b9'],[.812,'#dddacf'],[.91,'#7d7169'],[1,'#3e3d3e']])corrugated.addColorStop(k,col)
      rect(0,0,512,256,corrugated)
      for(let j=22;j<510;j+=64){
        rect(j,117,4,18,'#31312e')
        rect(j+1,117,2,9,'#c6c4b8')
      }
    }else if(i===8){
      const lens=g.createRadialGradient(228,103,4,256,128,146)
      for(const [k,col] of [[0,'#fff9bc'],[.34,'#ffcb2f'],[.82,'#d55809'],[1,'#803005']])lens.addColorStop(k,col)
      rect(0,0,512,256,lens)
      for(let j=0;j<512;j+=11){
        rect(j,0,4,256,'#fffec67e');rect(j+6,0,2,256,'#711c137e')
      }
    }else if(i===9){
      rect(0,0,512,256,'#efe1ad')
      rect(4,77,504,102,'#ce651f')
      for(let j=0;j<512;j+=14){
        line([[j,0],[j+74,256]],3,'#fff4dc5e')
        line([[j,256],[j+74,0]],3,'#793e1f44')
      }
    }else if(i===10){
      rect(0,0,512,256,'#1e333f')
      for(let j=7;j<512;j+=47)rect(j,0,4,256,'#92abaa')
      for(let j=9;j<256;j+=21)rect(0,j,512,2,'#6684a7')
    }
    if(i===11){
      rect(0,0,512,256,'#f1c445')
      text('QUARANTINE',256,115,79,'#1d211f')
      text('MILE   14',256,211,71,'#1d211f')
    }
    // Scrapes, pitting, seams and runoff around the panel edges.
    for(let j=0;j<(i===12?5000:2300);j++){
      const x=r()*512,y=r()*256
      rect(x,y,1+r()**5*13,1+r()*4,r()<.6?'#100b0873':'#ffd9b742')
    }
    for(let j=0;j<55;j++){
      const x=r()*512
      rect(x,0,1+r()**2*18,27+r()**3*220,'#44271029')
      rect(x,253-r()*28,2+r()*22,31,'#59331b4a')
    }
    g.restore()
  }
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2
  return t
}
const sheet={width:2048,height:1024}
for(let i=0;i<16;i++)sheet[i]=[512*(i%4)+6,(i>>2)*256+7,500,242]
const finish=(id,tint=0xffffff)=>[tint,String(id)]
function roadBarrier(near){
  const beam=finish(6),black=finish(12,0x282a26),amber=finish(8,0xffda6e),steel=finish(12,0xc3c3bc)
  const b=shapes(sheet,{shade:(x,y,z,n)=>.62+.38*Math.min(1,y*2.9)+n.y*.112})
  const {box,rod,quad,patch,fan}=b
  // Tapered crash barriers are one cast profile, including a chamfered
  // toe and exposed lifting recesses at each end.
  const edge=[ [.391,.002],[.392,.148],[.218,.382],[.15,.781],[.128,.83] ]
  for(const s of [-1,1]){
    for(let i=0;i<edge.length-1;i++){
      const row=([x,y])=>[-1,1].map(q=>[s*x,y,q*.638,q*.5+.5,y/.83])
      patch([row(edge[i]),row(edge[i+1])],beam,[s,0,0],s>0)
    }
    const end=[...edge,...edge.map(([x,y])=>[-x,y]).reverse()]
    fan([0,.363,s*.638],end.map(([x,y])=>[x,y,s*.638,x+.5,y/.83]),beam,[0,0,s])
    const x=h=>s*(.223-.17*(h-.382))
    quad([x(.398),.398,-.587],[x(.398),.398,.587],[x(.754),.754,.587],[x(.754),.754,-.587],finish(4),[s,0,0],s>0)
    if(near){
      box(s*.393,.079,0,.009,.051,1.128,finish(9))
      box(0,.614,s*.64,.194,.117,.009,black)
      box(0,.611,s*.649,.169,.072,.007,finish(9))
      for(const q of [-1,1]){
        box(s*.392,.051,q*.353,.015,.091,.166,black)
        for(const h of [.428,.706])rod([x(h)-s*.006,h,q*.539],[x(h)+s*.011,h,q*.539],.014,steel,7)
      }
    }
  }
  box(0,.815,0,.257,.032,1.269,beam)
  // Self-contained amber blinker and solar charging panel.
  box(0,.875,0,.184,.093,.241,black)
  rod([-.054,.992,0],[.054,.992,0],.119,black,12)
  for(const s of [-1,1])rod([s*.05,.992,0],[s*.069,.992,0],.096,amber,near?16:8)
  if(near){
    box(0,1.11,0,.187,.031,.228,steel,0,0,-.065)
    box(0,1.13,0,.17,.017,.211,finish(10),0,0,-.065)
    for(const s of [-1,1])rod([0,.798,.284*s],[0,.859,.284*s],.034,steel,8)
  }
  return b.build()
}
function guardBeam(){
  const b=shapes(sheet)
  const profile=[[.54,0],[.589,.055],[.625,.055],[.69,.012],[.731,.012],[.802,.055],[.826,.055],[.88,0]]
  for(const s of [-1,1]){
    const row=profile.map(([h,d])=>[-1,1].map(q=>[q*5.988,h,s*(d+.078),q*.5+.5,(h-.54)/.34]))
    b.patch(row,finish(7),[0,0,s])
  }
  b.box(0,.868,0,11.964,.024,.181,finish(12,0x929590))
  return b.build()
}
export function highway(ctx){
  let seed=9288291
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const mat=new T.MeshLambertMaterial({map:roadSheet(r),vertexColors:true})
  mat.userData.cellSize=28
  const iron=0x5b5852, steel=0x9b9d98, ink=0x21232a, chalk=0xe7dbbe, amber=0xeab539
  const pi=Math.PI,half=pi*.5
  let group
  function start(x,z,a=0){
    group=new T.Group();group.position.set(x,0,z+88);group.rotation.y=a
  }
  function finish(){ctx.add(group)}
  function add(geo,x,y,z,tint,tile=12){
    const {uv,position}=geo.attributes,col=new T.Color(tint)
    const colors=new Float32Array(3*uv.count)
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(tile%4+.013+.974*uv.getX(i))*.25,1-(Math.floor(tile/4)+.028+.944*(1-uv.getY(i)))*.25)
      const gain=position.getY(i)<0?.85:1.05
      colors[i*3]=col.r*gain;colors[i*3+1]=col.g*gain;colors[i*3+2]=col.b*gain
    }
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);group.add(m)
    return m
  }
  const box=(x,y,z,w,h,d,col,tile)=>add(new T.BoxGeometry(w,h,d),x,y,z,col,tile)
  const panel=(x,y,z,w,h,a,tile,col=0xffffff)=>{
    const o=add(new T.PlaneGeometry(w,h),x,y,z,col,tile)
    o.rotation.y=a
    return o
  }
  function solid(x,z,w,d,h){
    ctx.solid(x,z+88,w,d,h,'prop').surface='metal'
  }
  const rail=guardBeam()
  // Clear central lane and intersection. Gaps in the shoulder rails let
  // players step off the route towards the woods.
  for(let x=-204;x<=204;x+=12){
    if(Math.abs(x)<=6)continue
    start(x,0)
    for(const s of [-1,1]){
      const paint=(z,w,d,c)=>{panel(0,.005,z,w,d,0,12,c).rotation.x=-half}
      paint(s*.147,11.97,.12,amber);paint(s*8.32,11.92,.153,chalk)
      for(const u of [-3,3])panel(u,.005,s*4.18,2.66,.14,0,12,chalk).rotation.x=-half
      if(Math.abs(x)>=24 && x%48!==0){
        const z=s*9.1
        const side=new T.Mesh(rail,mat)
        side.position.set(0,0,z)
        group.add(side)
        for(const u of [-5,-1,3]){
          box(u,.465,z,.137,.93,.153,iron)
          box(u,.954,z,.149,.137,.162,amber,9)
        }
        solid(x,z,11.88,.19,.83)
      }
    }
    finish()
  }
  function gantry(x,id){
    start(x,0)
    for(const s of [-1,1]){
      const z=s*8.41
      box(0,.45,z,1.48,.9,.96,0xffffff,6)
      box(0,.91,z,1.36,.082,.912,iron)
      for(const q of [-1,1]){
        panel(.746*q,.575,z,.833,.427,q*half,4)
        box(.393*q,1.026,z,.33,.148,.489,steel)
      }
      for(const q of [-1,1]){
        box(q*.39,3.47,z,.164,5.38,.16,iron)
        for(const h of [5.56,6.54])box(q*.39,h,0,.126,.129,17.3,steel)
      }
      for(let j=0;j<6;j++){
        box(0,1.32+.76*j,z,.091,1.12,.112,iron).rotation.z=j%2?.79:-.79
      }
      for(const q of [-1,1]){
        const a=half*q,b=s*3.69
        const n=s===q?2:q<0?0:1
        box(q*.536,6.21,b,.118,2.64,6.63,iron)
        const slant=id===1&&s===-1?.073:0
        panel(q*.608,6.21,b,6.54,2.59,a,id===2&&s===1?3:n).rotation.z=slant
        box(q*.867,4.995,b,.64,.09,.075,iron)
        box(q*1.124,5.075,b,.13,.112,1.49,chalk)
      }
      solid(x,z,1.3,.9,6.18)
    }
    for(let i=-8;i<=8;i++){
      box(0,6.05,i,.098,1.4,.089,iron).rotation.x=i%2?.8:-.8
    }
    finish()
  }
  ;[-154,-57,24,110,186].forEach(gantry)
  const fleet=transitFleet()
  const heavy=scenery(ctx,'Route 8 · transit and freight',fleet.material)
  const cab=new T.Color(0xd96624)
  function vehicle(x,z,type,yaw,col){
    const len=type===1?10.15:type===2?8.04:4.46,w=type?2.49:1.84,roof=type?3.14:1.48
    if(type){
      const tint=type===2?new T.Color(col).multiply(new T.Color(1/cab.r,1/cab.g,1/cab.b)):null
      heavy.place(type===1?fleet.bus:fleet.truck,x,0,z+88,yaw,{near:19,mid:45,range:156,tint})
      ctx.shadow(x,z+88,len*1.27,w*1.69,.9)
    }else ctx.motor.put(x,z+88,yaw+half,col,x===56.2||x===122||x===-105.3?'fastback':'sedan')
    const a=Math.abs(Math.cos(yaw)),b=Math.abs(Math.sin(yaw))
    for(let j=0;j<(type?4:2);j++){
      const n=type?4:2,u=len*((j+.5)/n-.5)
      solid(x+u*Math.cos(yaw),z-u*Math.sin(yaw),a*len/n+b*w,b*len/n+a*w,roof)
    }
  }
  for(const v of [
    [17.6,-5.55,1,pi+.134,0xc0af80],[15.1,5.78,0,-.33,0x6f8687],
    [45,5.96,2,.17,0xa95936],[56.2,5.43,0,-.14,0xb7955f],
    [62.9,-5.18,0,pi+.27,0x898579],[87,-5.6,1,pi-.14,0xac8551],
    [122,6.2,0,.52,0x413a39],[141,-5.38,2,pi-.17,0x386269],
    [-15,5.5,0,-.31,0xccb875],[-25.4,5.86,0,.26,0x754535],
    [-30,-5.43,2,pi+.13,0x799ca1],[-47.2,5.34,0,pi-.42,0x638898],
    [-80.5,-5.39,1,.162,0xc9af72],[-105.3,4.95,0,-.12,0x97352d],
    [-131,-5.52,0,pi+.26,0x70888c],[-150,5.94,2,.18,0x923e23]
  ])vehicle(...v)
  heavy.bake()
  const barriers=scenery(ctx,'Jersey barriers',mat)
  const block={geo:roadBarrier(true),far:roadBarrier(false)}
  for(const [x,z] of [[12,-3.67],[14,-3.81],[24,4.52],[40,4.31],[42,3.74],[-13,-3.8],[-19,4.32],[-39,-4.18],[88,3.96],[131,4.07],[-125,3.9]]){
    const owner=ctx.solid(x,z+88,.74,1.29,.831,'prop',74)
    owner.surface='stone'
    barriers.place(block,x,0,z+88,0,{owner,near:9,range:105})
  }
  barriers.bake()
  for(const [x,z] of [[9.2,7.6],[-9.2,-7.6],[74,7.66],[-84,7.96]]){
    start(x,z)
    box(0,1.27,0,.103,2.52,.106,iron)
    box(0,2.45,0,.106,1.165,2.16,iron)
    panel(-.06,2.45,0,2.12,1.137,-half,11);panel(.06,2.45,0,2.12,1.137,half,11)
    solid(x,z,.145,.175,2.86)
    finish()
  }
}
