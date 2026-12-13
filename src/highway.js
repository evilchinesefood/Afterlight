import * as T from 'three'

// Route 8 runs across the south of Greyhaven. Stamped panels, paint,
// metal, glazing and the bus fleet share one original weathered sheet.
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
    if(i===6){
      const grad=g.createLinearGradient(0,0,31,270)
      grad.addColorStop(0,'#758e90');grad.addColorStop(.61,'#38454b');grad.addColorStop(1,'#0e1419')
      g.fillStyle=grad;g.fillRect(0,0,512,256)
      for(let j=0;j<9;j++){
        const x=512*r()
        line([[x,-40],[x+21,138],[x+74,152],[x+106,304]],2,'#97978a85')
      }
      for(let j=0;j<6;j++)rect(j*99-16+r()*32,142+r()*38,66,119,'#080d1090')
    }
    if(i===7){
      rect(0,0,512,256,'#272c2a')
      for(let j=0;j<12;j++)rect(0,j*22,512,6,'#93938b')
    }
    if(i===8){
      rect(0,0,512,256,'#eddbbf')
      text('GREYHAVEN',256,111,80,'#253f43')
      text('COUNTY TRANSIT',256,210,55,'#205554')
    }
    if(i===9){
      rect(0,0,512,256,'#f3ecdb')
      rect(0,150,512,97,'#407477')
      text('NORTHLINE',256,125,81,'#334846')
      text('FREIGHT  •  037',256,216,53)
    }
    if(i===10){
      rect(0,0,512,256,'#c7b7a3')
      for(let j=0;j<16;j++){rect(j*32,0,6,256,'#7f7465');rect(j*32+6,0,4,256,'#e8d9bc')}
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
        box(0,.697,z,11.88,.29,.093,steel)
        box(0,.69,z,11.88,.076,.152,iron)
        for(let u of [-5,-1,3]){
          box(u,.448,z,.145,.898,.158,iron)
          box(u,.827,z,.167,.116,.18,amber)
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
      box(0,.45,z,1.48,.9,.96,steel)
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
  function vehicle(x,z,type,yaw,col){
    const bus=type===1,truck=type===2
    const len=bus?10.15:truck?8.04:4.46,w=type?2.49:1.84
    const halfL=len*.5,belt=type?1.381:.91,roof=type?3.14:1.48
    start(x,z,yaw)
    box(0,.53,0,len-.12,.48,w-.14,ink)
    box(0,belt*.5+.203,0,len,belt-.35,w,col)
    for(const s of [-1,1]){
      const side=s*w*.5
      box(0,.464,side,len-.05,.113,.088,iron)
      box(halfL+.031,belt-.24,s*w*.316,.087,.162,.346,0xffdc8d)
      box(-halfL-.015,belt-.22,s*w*.373,.09,.173,.248,0xb73525)
      for(const ax of [-1,1]){
        const u=(halfL-(type?1.82:.88))*ax,R=type?.488:.35
        for(const sub of [false,true]){
          const q=sub?R*.55:R
          add(new T.CylinderGeometry(q,q,sub?.063:.274,10),u,R-.011,side*(sub?1.072:.957),sub?steel:ink).rotation.x=half
        }
      }
      if(bus){
        box(0,1.145,side,10.13,.132,.035,0x337072)
        for(let j=-4;j<=4;j++)panel(1.085*j,2.23,side,1.032,1.29,s>0?0:pi,6)
        panel(0,.89,side*1.01,2.95,.578,s>0?0:pi,8)
      }
      if(truck){
        panel(-1.015,2.16,side,5.87,2.33,s>0?0:pi,10)
        panel(-1.015,2.32,side*1.01,3.94,1.6,s>0?0:pi,9)
        panel(2.986,1.91,side*.97,1.68,.934,s>0?0:pi,6)
      }
    }
    box(0,.442,0,len+.19,.151,w-.05,iron)
    if(type){
      if(bus){
        box(0,2.18,0,len-.03,1.68,w-.066,col)
        box(0,3.06,0,len,.146,w,steel)
        for(let q of [-1,1]){
          panel(q*halfL,2.07,0,2.32,1.2,half*q,6)
          panel(q*halfL,2.855,0,1.85,.344,half*q,5)
        }
      }else{
        box(-1.02,2.13,0,5.96,2.49,w-.08,steel)
        box(2.94,1.95,0,2.053,1.34,w-.126,col)
        panel(halfL,1.922,0,2.115,.831,half,6)
      }
      panel(halfL+.015,.921,0,1.104,.633,half,7)
    }else{
      box(-.18,1.101,0,2.64,.483,w-.18,0x858687,6)
      box(-.211,1.38,0,2.51,.127,w-.208,col)
      for(const q of [-1,1]){
        box(-.114,1.128,q*.838,.092,.474,.037,ink)
        box(-.9,.751,q*.935,.194,.055,.021,steel)
      }
      panel(halfL+.019,.653,0,.667,.29,half,7)
    }
    finish()
    const a=Math.abs(Math.cos(yaw)),b=Math.abs(Math.sin(yaw))
    for(let j=0;j<(type?4:2);j++){
      const n=type?4:2,u=len*((j+.5)/n-.5)
      solid(x+u*Math.cos(yaw),z-u*Math.sin(yaw),a*len/n+b*w,b*len/n+a*w,roof)
    }
    ctx.shadow(x,z,len*1.27,w*1.69,.9)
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
  for(const [x,z] of [[12,-3.67],[14,-3.81],[24,4.52],[40,4.31],[42,3.74],[-13,-3.8],[-19,4.32],[-39,-4.18],[88,3.96],[131,4.07],[-125,3.9]]){
    start(x,z)
    box(0,.102,0,.893,.208,1.296,steel)
    box(0,.491,0,.51,.67,1.266,steel)
    panel(.26,.5,0,1.213,.402,half,4)
    panel(-.26,.5,0,1.213,.402,-half,4)
    box(0,.93,0,.129,.197,.129,amber)
    ctx.solid(x,z+88,.74,1.29,.831,'prop',74,0,group).surface='stone'
  }
  for(const [x,z] of [[9.2,7.6],[-9.2,-7.6],[74,7.66],[-84,7.96]]){
    start(x,z)
    box(0,1.27,0,.103,2.52,.106,iron)
    box(0,2.45,0,.106,1.165,2.16,iron)
    panel(-.06,2.45,0,2.12,1.137,-half,11);panel(.06,2.45,0,2.12,1.137,half,11)
    solid(x,z,.145,.175,2.86)
    finish()
  }
}
