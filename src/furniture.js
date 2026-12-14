import * as T from 'three'

// The same sheet serves every distance, including printed text and baked
// recesses. Coordinates are in canvas pixels, with Y down in the atlas.
const tiles={
  front:[0,0,1024,512], side:[1024,0,512,512], lid:[1536,0,512,512],
  warning:[0,512,1024,128], warning2:[0,640,1024,128], wood:[0,768,1024,256],
  cone:[1024,512,512,512], red:[1536,512,512,512],
  back:[0,1024,768,384], iron:[0,1408,768,128],
  cap:[768,1024,256,256], coin:[768,1280,128,256], tag:[896,1280,128,256],
  press:[1024,1024,512,512], flyers:[1536,1024,512,512],
  post:[0,1536,512,512], hours:[512,1536,256,256], time:[768,1536,256,256],
  banner:[512,1792,512,128], code:[512,1920,128,128], nut:[640,1920,128,128],
  tape:[768,1920,256,128], steel:[1024,1536,512,256],
  rubber:[1024,1792,256,256], copy:[1280,1792,256,256], wear:[1536,1536,512,512]
}
for(let j=0;j<4;j++)tiles['slat'+j]=[0,768+64*j,1024,64]
const {sin,cos,PI}=Math
const white=0xffffff

// Indexed triangles, packed for a single opaque Lambert draw. Box faces
// are named in local space. A texture name uses the art as painted, a
// number tints worn metal, and [tile, tint, gain] also controls local AO.
function builder(near){
  const position=[],normal=[],color=[],uv=[],indices=[]
  const B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3(),P=new T.Vector3()
  const tint=new T.Color()
  const up=new T.Vector3(0,1,0)
  let matrix=new T.Matrix4()
  function withMatrix(m,f){
    const prev=matrix
    matrix=m.premultiply(prev)
    f()
    matrix=prev
  }
  function at(x,y,z,ax,ay,az,f){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(ax,ay,az,'YXZ'))
    withMatrix(m.setPosition(x,y,z),f)
  }
  function vertex(a,n,u,v,m){
    const key=typeof m==='number'?'wear':typeof m==='string'?m:m[0]
    const [x,y,w,h]=tiles[key]
    const pad=Math.min(5.5,Math.min(w,h)*.055)
    P.fromArray(a).applyMatrix4(matrix)
    position.push(P.x,P.y,P.z)
    N.fromArray(n).transformDirection(matrix)
    normal.push(N.x,N.y,N.z)
    uv.push((x+pad+(w-2*pad)*u)/2048,1-(y+h-pad-(h-2*pad)*v)/2048)
    const shade=Math.min(1,.48+P.y*1.98)*(N.y<0?1+.27*N.y:1)
    tint.set(typeof m==='number'?m:typeof m==='string'?white:m[1])
    tint.multiplyScalar(shade*(Array.isArray(m)?m[2]??1:1))
    color.push(tint.r,tint.g,tint.b)
  }
  function face(points,m,coords){
    if(!m)return
    const id=position.length/3
    const a=P.fromArray(points[0])
    B.fromArray(points[1]).sub(a)
    C.fromArray(points[2]).sub(a)
    const n=B.cross(C).normalize().toArray()
    for(let i=0;i<points.length;i++){
      vertex(points[i],n,coords[i][0],coords[i][1],m)
      if(i>=2)indices.push(id,id+i-1,id+i)
    }
  }
  const square=[[0,0],[1,0],[1,1],[0,1]]
  const quad=(a,b,c,d,m)=>face([a,b,c,d],m,square)
  function panel(x,y,z,w,h,m){
    quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],m)
  }
  // Clockwise rectangular cross sections include optional clipped corners.
  function form(x,z,rows,m,base=null,top=null){
    const clipped=!!rows[0][3]
    const points=rows.map(([y,width,depth,edge,faces,offset=0])=>{
      const w=width/2,d=depth/2,b=edge
      const corners=clipped?[[-w+b,d],[w-b,d],[w,d-b],[w,b-d],[w-b,-d],[b-w,-d],[-w,b-d],[-w,d-b]]:
        [[-w,d],[w,d],[w,-d],[-w,-d]]
      return corners.map(([u,v])=>[x+u,y,z+v+offset])
    })
    for(let i=1;i<rows.length;i++){
      const p=points[i-1],q=points[i]
      const style=rows[i-1][4]||{}
      for(let j=0;j<p.length;j++){
        const key=clipped&&j%2?'edge':['front','right','back','left'][clipped?j/2:j]
        const k=(j+1)%p.length
        quad(p[j],p[k],q[k],q[j],style[key]??style.all??m)
      }
    }
    function cap(i,c,f){
      const p=points[i].slice(),[,w,d,,,off=0]=rows[i]
      if(f<0)p.reverse()
      face(p,c,p.map(([u,,v])=>[.5+(u-x)/w,.5-f*(v-z-off)/d]))
    }
    if(top)cap(rows.length-1,top,1)
    if(base)cap(0,base,-1)
  }
  function box(x,y,z,w,h,d,m,override={},b=0){
    form(x,z,[[y-h/2,w,d,b,override],[y+h/2,w,d,b]],m,override.bottom??m,override.top??m)
  }
  // Extrude an outlined casting. Trace from bottom front, up the front,
  // over the top and back down. The final edge closes the underside.
  function casting(x,width,profile,m,sides=m){
    const lo=x-width/2,hi=x+width/2
    const ring=x=>profile.map(([y,z])=>[x,y,z])
    const a=ring(lo),b=ring(hi)
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length
      quad(a[j],b[j],b[k],a[k],profile[j][2]??m)
    }
    if(!sides)return
    const coords=(p,s)=>{
      const v=profile.map(q=>q[0]),u=profile.map(q=>q[1])
      const left=Math.min(...u),bottom=Math.min(...v)
      const dx=Math.max(...u)-left,dy=Math.max(...v)-bottom
      return p.map(([,y,z])=>[s<0?1-(z-left)/dx:(z-left)/dx,(y-bottom)/dy])
    }
    face(a,sides,coords(a,1));b.reverse();face(b,sides,coords(b,-1))
  }
  // Turn metal, molded rubber or painted plastic about Y. The style
  // in a row runs to the next row. Optional V follows the full length.
  function turn(x,z,sections,count,m,top=null,base=null,flat=false){
    const p=(r,y,a)=>[x+r*sin(a),y,z+r*cos(a)]
    const da=2*PI/count
    for(let j=1;j<sections.length;j++){
      const [y,r,coat,v0=0]=sections[j-1],[h,b,,v1=1]=sections[j]
      const slope=Math.hypot(h-y,r-b),k=(h-y)/slope
      const first=position.length/3
      for(let i=0;i<=count;i++){
        const a=i*da
        if(flat){
          if(i<count)quad(p(r,y,a),p(r,y,a+da),p(b,h,a+da),p(b,h,a),coat??m)
        }else{
          const n=[k*sin(a),(r-b)/slope,k*cos(a)]
          vertex(p(r,y,a),n,i/count,v0,coat??m)
          vertex(p(b,h,a),n,i/count,v1,coat??m)
          if(i){
            const t=first+2*i
            indices.push(t-2,t,t+1,t-2,t+1,t-1)
          }
        }
      }
    }
    function cap(j,c,sign){
      const [y,r]=sections[j],pts=[],coords=[]
      for(let i=0;i<count;i++){
        const a=sign*da*i
        pts.push(p(r,y,a))
        coords.push([.5+.5*sin(a),.5-sign*.5*cos(a)])
      }
      face(pts,c,coords)
    }
    if(top)cap(sections.length-1,top,1)
    if(base)cap(0,base,-1)
  }
  function pole(a,b,r,m,n=6,caps=false){
    const start=new T.Vector3(...a),axis=new T.Vector3(...b).sub(start)
    const length=axis.length()
    const rot=new T.Quaternion().setFromUnitVectors(up,axis.normalize())
    withMatrix(new T.Matrix4().makeRotationFromQuaternion(rot).setPosition(start),()=>{
      turn(0,0,[[0,r],[length,r]],n,m,caps?m:null,caps?m:null)
    })
  }
  function bake(){
    const geo=new T.BufferGeometry().setIndex(indices)
    for(const [k,a] of Object.entries({position,normal,color,uv})){
      geo.setAttribute(k,new T.Float32BufferAttribute(a,k==='uv'?2:3))
    }
    return geo
  }
  return {near,at,quad,face,panel,box,form,casting,turn,pole,bake}
}

const dark=0x303335,coal=0x171a19,green=0x447969
function dumpster({near,at,box,form,turn,pole}){
  const n=near?.068:0
  const trim=0x416960,shadow=0x192927,rim=0x698674
  form(0,0,[
    [.145,1.74,.934,n,{front:'front',back:'back',left:'side',right:'side',edge:trim}],
    [1.161,1.91,1.103,n]
  ],green,near?dark:null,coal)
  box(0,1.162,0,2.043,.088,1.185,trim,{top:near?rim:coal},n)
  if(near){
    box(0,.174,0,1.78,.064,1.006,trim,{top:rim},n)
    box(0,1.21,0,1.88,.019,1.072,coal)
    pole([-1,1.236,-.577],[1,1.236,-.577],.025,'iron',8,true)
  }
  for(const s of [-1,1]){
    const lift=s>0?.055:0
    at(.503*s,1.204,-.574,-lift,0,0,()=>{
      box(0,.034,.574,.99,.068,1.145,dark,{top:'lid'},near?.041:0)
      if(near){
        for(let i=-2;i<3;i++){
          form(.183*i+.007,.57,[
            [.067,.079,1.014,.022],
            [.104,.051,.945,.014]
          ],0x3e4241,null,0x474a46)
        }
        // A lip below the rolled edge casts a thin dark line.
        box(0,.012,1.147,.966,.018,.025,coal)
        box(0,.044,1.162,.237,.037,.05,0x41413b)
        for(const x of [-.31,.31]){
          pole([x-.078,.031,-.002],[x+.078,.031,-.002],.039,dark,8,true)
        }
      }
    })
    // Empty side sleeves and welded retaining strips.
    if(near){
      const x=s*.976
      for(const y of [.586,.718])box(x,y,0,.146,.026,1.134,trim,{top:rim})
      box(s*1.037,.652,0,.022,.112,1.134,green)
      box(s*.965,.652,.482,.119,.111,.016,coal)
      box(s*.965,.652,-.482,.119,.111,.016,coal)
      for(const end of [-1,1]){
        at(.815*s,.65,.505*end,-end*.083,0,-s*.084,()=>{
          box(0,0,0,.062,.94,.069,trim,{[end===1?'front':'back']:green})
        })
        const z=.378*end,x=s*.762
        box(x,.134,z,.127,.03,.149,0x433d34)
        turn(x,z,[[.089,.049],[.129,.049]],6,'steel')
        at(x,.076,z,0,0,-PI/2,()=>{
          turn(0,0,[[-.043,.059],[-.031,.075],[.031,.075],[.043,.059]],10,'rubber','nut','nut')
        })
      }
    }else{
      box(s*.984,.645,0,.132,.156,1.135,trim,{front:coal,back:coal})
      for(const z of [-.372,.372])box(s*.776,.073,z,.09,.146,.15,dark)
    }
  }
}

function trafficCone({near,at,form,turn},fallen){
  // Rest on the base edge and the lip, with the spout facing the street.
  const angle=fallen?PI/2+Math.atan((.205-.039)/(.684-.043)):0
  const lift=fallen?.205*sin(angle)-.043*cos(angle):0
  at(0,lift,0,angle,0,0,()=>{
    const stud=0x30302b
    form(0,0,near?[[0,.41,.41,.037],[.043,.41,.41,.037],[.066,.369,.369,.023]]:
      [[0,.41,.41,.043],[.066,.389,.389,.037]],stud,fallen?coal:null,0x403d36)
    // A real recessed mouth is visible when the cone tips over.
    const rows=near?[
      [.065,.176,0xe16525],[.085,.174,0xff8839],[.098,.158,'cone'],
      [.664,.04,0xea6a22],[.684,.039,0xff9956],[.684,.026,0x702911],[.615,.026]
    ]:[[.065,.174,'cone'],[.684,.039,0xff9856],[.684,.029]]
    turn(0,0,rows,near?10:8,'cone',0x3c2116)
  })
}

function hydrant({near,at,turn,quad,box}){
  const iron=0x4a4237,ox=0x8f281c,red=0xd73c24,gasket=0x3f261f,cap=0xdf502a
  const dome=0xeeaf46
  if(!near){
    turn(0,0,[[0,.178],[.128,.178],[.155,.133],[.696,.133],[.704,.179,dome],[.778,.179,dome],[.93,.052]],6,red,iron)
    for(const s of [-1,1])at(0,.48,0,0,0,-s*PI/2,()=>turn(0,0,[[.078,.095],[.267,.099]],6,red,ox))
    at(0,.48,0,PI/2,0,0,()=>turn(0,0,[[.06,.133],[.263,.134]],8,red,'cap'))
    return
  }
  turn(0,0,[
    [0,.195,iron],[.053,.187,ox],[.078,.145,red],[.14,.143,red],
    [.146,.176,ox],[.18,.176,cap],[.187,.137,'red'],[.674,.137,red],
    [.69,.185,ox],[.721,.185,gasket],[.751,.181,dome],
    [.761,.157,dome],[.801,.146,dome],[.845,.113,dome],[.865,.062]
  ],12,red,dome)
  turn(0,0,[[.853,.061],[.891,.06],[.902,.048]],8,ox,'steel')
  turn(0,0,[[.891,.039],[.945,.033]],5,'iron','steel',null,true)
  for(let i=0;i<8;i++){
    const a=PI*(i+.5)/4
    turn(.162*sin(a),.162*cos(a),[[.75,.014],[.777,.014]],6,iron,'steel',null,true)
  }
  for(const s of [-1,0,1]){
    const fat=s===0
    at(0,.482,0,fat?PI/2:0,0,-s*PI/2,()=>{
      const r=fat?.133:.097
      turn(0,0,[
        [.042,r*1.08,red],[.193,r,gasket],
        [.204,r,cap],[.211,r*1.05,red],[.245,r*1.04,ox],[.255,r*.95]
      ],fat?12:9,red,'cap')
      turn(0,0,[[.253,r*.37],[.297,r*.36]],5,iron,'iron',null,true)
    })
  }
  // Cast loops draped along two catenary arcs. The face of each second
  // link is turned toward the adjacent fitting.
  for(const side of [-1,1]){
    const point=u=>new T.Vector3(side*(.075+.157*u),.4-.166*(1-(2*u-1)**2),.23-.149*u)
    box(.076*side,.4,.226,.034,.035,.044,iron)
    box(.232*side,.403,.083,.039,.034,.034,iron)
    const N=8
    for(let k=0;k<N;k++){
      const a=point(k/N),b=point((k+1)/N)
      const fwd=b.clone().sub(a),length=fwd.length()
      fwd.normalize()
      const off=new T.Vector3(.69*side,.08,.71).cross(fwd).normalize()
      off.applyAxisAngle(fwd,k%2?.42:-.42)
      const c=a.lerp(b,.5)
      const pt=(u,v)=>c.clone().addScaledVector(fwd,(.5*length+.007)*u).addScaledVector(off,.014*v).toArray()
      const outside=[pt(-1,0),pt(0,1.12),pt(1,0),pt(0,-1.12)]
      const inside=[pt(-.54,0),pt(0,.5),pt(.54,0),pt(0,-.5)]
      for(let j=0;j<4;j++){
        const i=(j+1)%4
        quad(outside[i],outside[j],inside[j],inside[i],'steel')
        quad(outside[j],outside[i],inside[i],inside[j],'steel')
      }
    }
  }
}

function barrier({near,at,box,pole,turn,casting}){
  const brace=0x979584,shoe=0x2d302c,ochre=0xc48a43
  for(const [y,m] of [[.47,'warning2'],[.939,'warning']]){
    if(near){
      casting(0,2.653,[
        [y-.162,.078],[y-.15,.087,m],[y+.148,.087],
        [y+.162,.076,'slat3'],[y+.162,.012],[y+.15,.002,m],
        [y-.151,.002],[y-.162,.011,'slat0']
      ],ochre,0x9b7148)
    }else box(0,y,.044,2.653,.323,.084,ochre,{front:m,back:m})
  }
  for(const s of [-1,1]){
    const x=.958*s
    box(x,.556,-.046,.092,1.092,.092,'iron')
    box(x,.053,0,.212,.105,.732,shoe,{},near?.032:0)
    for(const end of [-1,1]){
      const a=[x,.087,.301*end],b=[x,.516,-.046]
      pole(a,b,.027,'iron',near?7:3)
      if(!near)continue
      box(x,.065,.331*end,.217,.118,.094,0x343634,{},.013)
      box(x,.139,.288*end,.113,.074,.102,brace)
      box(x,.475,.109*end,.122,.032,.046,0x47463a)
      for(const y of [.373,.571,.844,1.039])at(x,y,end===1?.084:-.089,end*PI/2,0,0,()=>{
        turn(0,0,[[0,.025],[.009,.024]],6,0x4f4c42,'iron',null,true)
      })
    }
    if(!near)continue
    box(x,.18,-.046,.131,.119,.123,0x747668,{front:'iron'},.009)
    box(x,1.098,-.046,.117,.044,.117,shoe)
    box(x,.68,-.046,.101,.058,.106,0xc68728)
    // A heavy flange below the lower board ties into the shoes.
    for(const t of [-1,1])at(x+t*.193,.217,-.043,0,0,t*.382,()=>{
      box(0,0,0,.329,.039,.068,'iron')
    })
  }
}

// Coin-operated newspaper box. The cover glass, trim and coin return
// stand forward of the sealed cast body.
function newspaper({near,at,box,form,turn,panel,pole}){
  const saffron=0xe3a239,edge=0xffc554,under=0xae6923,navy=0x1e3c47
  const shell={left:'flyers',right:'flyers'}
  const glass='press'
  box(0,.043,-.014,.452,.086,.392,navy,{bottom:false},near?.031:0)
  form(0,-.014,[
    [.082,.333,.302,near?.031:0],
    [.537,.299,.278,near?.023:0]
  ],saffron)
  form(0,-.014,[
    [.492,.512,.394,near?.024:0,{all:under}],
    [.513,.555,.418,near?.031:0,shell],
    [1.202,.555,.418,near?.031:0],
    [1.222,.519,.384,near?.018:0]
  ],saffron,near?under:null,saffron)
  panel(-.031,.791,.205,.404,.444,glass)
  panel(0,1.148,.2,.461,.104,'banner')
  if(!near){
    box(.204,.985,.209,.078,.159,.038,navy,{front:'coin'})
    panel(0,.246,.143,.122,.211,'tag')
    return
  }
  box(0,.097,-.014,.411,.057,.355,under,{top:edge},.015)
  box(0,.466,-.014,.377,.067,.335,under,{},.029)
  at(0,.268,.141,-.026,0,.06,()=>panel(0,0,0,.119,.214,'tag'))
  for(const s of [-1,1]){
    box(s*.112,.278,.137,.021,.291,.019,0xc48831)
    box(s*.112,.278,-.165,.021,.291,.019,0xc48831)
    for(const z of [-.143,.115])turn(.175*s,z,[[.125,.013],[.14,.012]],6,dark,'steel',null,true)
  }
  // Rain visor and rolled back seam.
  box(0,1.214,-.003,.563,.041,.459,saffron,{top:edge},.023)
  box(0,1.192,-.22,.483,.04,.031,under)
  box(0,.54,.199,.486,.027,.021,under)
  box(-.031,.791,.199,.431,.461,.009,coal)
  for(const y of [.564,1.018]){
    box(-.031,y,.219,.435,.031,.031,navy)
    box(-.031,y+.013,.232,.416,.005,.008,'steel')
  }
  for(const s of [-1,1])box(-.031+.206*s,.791,.218,.022,.434,.036,navy)
  for(const y of [.645,.911]){
    turn(-.247,.221,[[y-.039,.014],[y+.039,.014]],8,'steel',dark,dark)
    box(.181,y,.242,.047,.023,.042,'steel')
  }
  pole([.196,.639,.263],[.196,.922,.263],.014,'steel',8,true)
  pole([.196,.682,.263],[.196,.901,.263],.018,'rubber',8,true)
  box(.209,1.018,.214,.081,.155,.049,0x564a34,{front:'coin'},.004)
  at(.209,.98,.238,PI/2,0,0,()=>{
    turn(0,0,[[0,.011],[.009,.01]],8,'steel',0xc8b591)
  })
  // The cavity along the bottom edge of the door.
  box(-.028,1.056,.205,.285,.026,.021,0x755023,{front:coal})
  box(-.028,1.069,.215,.297,.008,.018,edge)
  box(0,.848,-.221,.442,.566,.017,under,{back:0xc98a2c},.006)
  at(-.074,.852,-.232,0,PI,-.085,()=>panel(0,0,0,.173,.306,'tag'))
  for(const s of [-1,1]){
    for(const y of [.607,1.089])at(.179*s,y,-.229,-PI/2,0,0,()=>{
      turn(0,0,[[0,.012],[.007,.01]],6,'iron','steel',null,true)
    })
    at(.218*s,1.149,.2,PI/2,0,0,()=>{
      turn(0,0,[[0,.009],[.004,.009]],6,navy,'steel')
    })
  }
}

// Sweep a strip of cast iron across a centreline in the YZ plane. The
// tangent at each bend keeps the bevel continuous around the armrest.
function rail(quad,x,width,path,m,highlight){
  const edge=(j,side)=>{
    const [y,z,r]=path[j]
    const a=path[Math.max(j-1,0)],b=path[Math.min(j+1,path.length-1)]
    const dy=b[0]-a[0],dz=b[1]-a[1]
    const k=side*r/Math.hypot(dy,dz)
    return [x,y+dz*k,z-dy*k]
  }
  function cross(j){
    const a=edge(j,-1),b=edge(j,1),t=width/2
    return [[x-t,a[1],a[2]],[x+t,a[1],a[2]],[x+t,b[1],b[2]],[x-t,b[1],b[2]]]
  }
  let p=cross(0)
  quad(...p.slice().reverse(),m)
  for(let j=1;j<path.length;j++){
    const q=cross(j)
    for(let i=0;i<4;i++){
      const k=(i+1)%4
      quad(p[i],p[k],q[k],q[i],i===0?highlight:m)
    }
    p=q
  }
  quad(...p,m)
}

function bench({near,at,box,quad,turn,casting,pole}){
  const iron=0x34403e,lip=0x52625c
  const spar=0x8c6a46
  const slat=(y,z,pitch,w,k)=>{
    const grain='slat'+(k%4),edge=0xbe9669
    at(0,y,z,pitch,0,0,()=>{
      if(!near){
        box(0,0,0,1.84,w,.044,spar,{front:grain,back:grain})
        return
      }
      const s=w/2
      casting(0,1.84,[
        [-s,.015,edge],[-s+.008,.024,grain],[s-.008,.024,edge],
        [s,.015,spar],[s,-.015,spar],[s-.007,-.022,grain],
        [.006-s,-.022,spar],[-s,-.016]
      ],spar,0xaa7e4f)
    })
  }
  for(let i=0;i<4;i++)slat(.412-.004*i,.247-i*.121,-PI/2-.033,.106,i)
  for(let i=0;i<3;i++)slat(.522+i*.145,-.189-i*.03,-.205,.127,i+2)
  for(const s of [-1,1]){
    const x=s*.745
    if(!near){
      const open={bottom:false,top:false}
      box(x,.306,.221,.055,.612,.048,iron,open)
      at(x,.436,-.231,-.133,0,0,()=>box(0,0,0,.053,.87,.052,iron,open))
      box(x,.61,.01,.059,.043,.482,iron,{left:false,right:false})
      box(x,.359,.032,.065,.062,.476,iron,{top:false,bottom:false})
      continue
    }
    const cast=(points,w=.056)=>rail(quad,x,w,points,iron,lip)
    cast([[.029,.238,.032],[.138,.209,.027],[.263,.17,.031],[.322,.109,.045],[.354,.037,.038]])
    cast([[.029,-.24,.031],[.194,-.198,.025],[.324,-.195,.034],[.422,-.212,.032],
      [.604,-.242,.022],[.752,-.273,.024],[.86,-.301,.017]])
    cast([[.345,-.227,.029],[.348,-.06,.033],[.36,.25,.029],[.385,.289,.014]],.071)
    // The front return is continuous with a swept arm and upright.
    cast([[.333,.179,.03],[.39,.237,.031],[.441,.258,.024],[.55,.258,.021],
      [.593,.237,.021],[.62,.18,.019],[.626,.107,.02],[.606,-.096,.017],
      [.62,-.148,.017],[.667,-.215,.018]],.047)
    cast([[.184,-.196,.017],[.295,-.109,.016],[.339,-.041,.023]],.044)
    for(const z of [-.237,.237]){
      box(x,.022,z,.124,.044,.123,iron,{bottom:false,top:lip},.018)
      for(const side of [-1,1])turn(x+side*.043,z,[[.043,.011],[.055,.01]],6,dark,'steel',null,true)
    }
    for(const [y,z] of [[.191,-.199],[.356,.178],[.359,-.187],[.649,-.207]]){
      at(x,y,z,0,0,-s*PI/2,()=>turn(0,0,[[.027,.018],[.04,.013]],6,lip,'steel',null,true))
    }
  }
  if(!near)return
  pole([-.772,.221,-.172],[.772,.221,-.172],.024,iron,8,true)
  // A folded morning edition on the seat.
  at(-.358,.433,.033,-PI/2-.033,-.159,0,()=>{
    box(0,0,0,.317,.312,.014,0xb4ab94,{front:'copy'})
    box(.008,.003,-.003,.322,.319,.013,0x9d9078)
    box(-.146,.007,.007,.018,.313,.011,0xc6b89f)
  })
}

function parking({near,at,box,form,turn,panel}){
  const grey=0x939e94,smoke=0x555d59,rim=0xadb3a8
  const part=(y,z,fn)=>at(0,y,z,PI/2,0,0,fn)
  if(!near){
    turn(0,0,[[0,.074],[.092,.053],[.113,.029],[.946,.029]],6,smoke)
    form(0,0,[[.928,.089,.102],[1.06,.129,.115],[1.238,.182,.12]],grey,smoke)
    part(1.27,0,()=>turn(0,0,[[-.068,.105],[.068,.105]],12,grey,'time',smoke))
    panel(0,1.07,.062,.095,.102,'code')
    box(0,1.158,.065,.078,.023,.036,dark)
    return
  }
  turn(0,0,[[0,.077],[.026,.077],[.041,.057],[.094,.049],[.119,.042]],10,smoke,grey)
  turn(0,0,[[.108,.03],[.922,.03]],10,grey)
  for(const y of [.12,.871])turn(0,0,[[y-.008,.035],[y+.01,.035]],8,'steel',smoke)
  form(0,0,[
    [.881,.079,.074,.018,{all:smoke}],[.936,.09,.093,.017],
    [.981,.126,.113,.025],[1.11,.132,.116,.023],
    [1.174,.183,.124,.034],[1.272,.193,.123,.028]
  ],grey,smoke)
  turn(0,0,[[.756,.031],[.806,.031]],10,0xdea345)
  // Rounded rain hood, brushed metal rim and glazed dial.
  part(1.272,0,()=>{
    turn(0,0,[
      [-.073,.077,smoke],[-.056,.103],[.051,.108,rim],
      [.071,.102,smoke],[.071,.088,coal],[.063,.078]
    ],18,grey,'time',smoke)
    turn(0,0,[[-.081,.055],[-.07,.062]],8,smoke,null,'nut')
  })
  box(0,1.043,.057,.091,.099,.011,smoke,{front:'code'})
  box(0,1.043,-.056,.089,.099,.016,smoke,{back:'code'})
  // Quarter slot and rotating lever under the visor.
  box(0,1.111,.066,.076,.018,.018,dark)
  panel(0,1.111,.076,.047,.006,0x13110f)
  part(1.151,.059,()=>{
    turn(0,0,[[0,.031],[.014,.029],[.018,.024]],10,smoke,'steel')
  })
  at(0,1.151,.083,0,0,.244,()=>box(0,0,0,.094,.014,.02,0xc0c0ad,{},.004))
  part(.961,.052,()=>turn(0,0,[[0,.019],[.012,.016]],8,smoke,'nut'))
  for(const s of [-1,1]){
    at(.063*s,1.017,0,0,0,-PI/2*s,()=>turn(0,0,[[0,.023],[.009,.019]],8,smoke,'nut'))
    at(.107*s,1.273,.021,0,0,-PI/2*s,()=>turn(0,0,[[-.004,.012],[.008,.011]],6,smoke,'steel',null,true))
  }
}

function mail({near,at,box,turn,casting,pole,quad,panel}){
  const navy=0x234564,rim=0x355877,lip=0x416484,deep=0x182b40
  const body=[
    [.235,.231],[.949,.231],[1.056,.21],[1.145,.15],
    [1.211,.062],[1.233,-.04],[1.211,-.144],[1.145,-.237],
    [1.056,-.298],[.943,-.32],[.235,-.32,deep]
  ]
  at(0,.566,-.322,0,PI,0,()=>panel(0,0,0,.553,.565,'post'))
  if(!near){
    casting(0,.631,body,navy,'post')
    for(const s of [-1,1]){
      for(const t of [-1,1])box(.266*s,.126,.226*t-.038,.058,.252,.068,navy,{bottom:false,top:false})
    }
    box(0,.957,.274,.527,.169,.098,deep,{top:rim})
    box(0,.628,.239,.489,.412,.026,navy,{front:'hours'})
    return
  }
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const x=.265*s,z=.214*t-.04
      at(x,.142,z,-t*.068,0,s*.077,()=>{
        box(0,0,0,.068,.261,.079,navy,{front:rim},.011)
      })
      box(x+.01*s,.016,z+.012*t,.103,.032,.112,deep,{top:navy,bottom:false},.014)
    }
    box(.265*s,.192,-.04,.03,.066,.421,deep)
  }
  casting(0,.624,body,navy,'post')
  box(0,.844,-.32,.622,.028,.028,rim)
  box(0,.283,-.32,.623,.023,.022,deep)
  for(const s of [-1,1])box(.28*s,.562,-.318,.021,.569,.019,rim)
  box(0,.251,-.045,.64,.052,.566,deep,{top:rim},.017)
  // Rolled seams shape the cowl and protect the enamel panels.
  for(const s of [-1,1]){
    const x=.306*s
    const cowl=body.slice(1,-1).map(([y,z])=>[y,z,.011])
    cowl[0][0]=.904
    cowl[cowl.length-1][0]=.904
    rail(quad,x,.036,cowl,rim,lip)
    box(x,.563,-.279,.036,.628,.039,rim)
    box(x,.563,.191,.036,.628,.039,rim)
    box(x,.865,-.043,.036,.037,.505,rim)
  }
  // Angled hood over the recessed slot and sprung flap.
  box(0,.954,.232,.526,.207,.019,deep)
  for(const s of [-1,1])casting(.25*s,.03,[
    [.861,.306],[1.046,.323],[1.088,.215],[.86,.216]
  ],rim)
  at(0,1.079,.262,.356,0,0,()=>box(0,0,0,.54,.03,.131,rim,{top:lip}))
  box(0,.853,.274,.517,.027,.095,deep,{top:rim})
  at(0,.917,.27,.328,0,0,()=>box(0,0,0,.475,.119,.029,rim))
  pole([-.262,.857,.304],[.262,.857,.304],.014,'steel',8,true)
  box(0,1.012,.24,.47,.074,.02,coal)
  for(const x of [-.113,.113])box(x,.965,.308,.017,.024,.041,'steel')
  pole([-.124,.966,.322],[.124,.966,.322],.012,'steel',8,true)
  // Collection door, latch, hinges and the suspended-service card.
  box(0,.553,.233,.536,.517,.018,deep)
  box(0,.553,.244,.515,.493,.019,navy)
  box(-.026,.624,.257,.263,.261,.009,deep,{front:'hours'})
  box(-.026,.407,.257,.384,.032,.009,deep,{front:'tape'})
  at(.175,.544,.255,PI/2,0,0,()=>turn(0,0,[[0,.044],[.018,.033]],10,deep,'nut'))
  for(const y of [.368,.743])turn(-.252,.261,[[y-.039,.013],[y+.039,.013]],8,'steel',deep,deep)
}

// Pass in the shared, preloaded furniture.webp texture. No canvas work or
// network requests take place while building the two sets of geometry.
export function furniture(map){
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const material=new T.MeshLambertMaterial({map,vertexColors:true})
  material.name='Greyhaven street furniture'
  function pair(make){
    const a=builder(true),b=builder(false)
    make(a);make(b)
    return {geo:a.bake(),far:b.bake()}
  }
  return {material,models:{
    bin:pair(dumpster),hydrant:pair(hydrant),
    cone:pair(g=>trafficCone(g,false)),fallenCone:pair(g=>trafficCone(g,true)),
    barrier:pair(barrier),newspaper:pair(newspaper),
    bench:pair(bench),parking:pair(parking),mail:pair(mail)
  }}
}
