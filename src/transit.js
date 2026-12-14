import * as T from 'three'
import {surfaceMap} from './prop-shapes.js'
import {cells, N} from './transit-layout.js'
const {PI,cos,sin,max,min,abs}=Math
const pad=5, TAU=PI*2

// The local forward direction is +X. Side views use distance along X and
// elevation; end views use -Z and elevation, so the type reads from either lane.
const white=0xffffff,steel=0xa9aca5,dark=0x282b2d,black=0x161719
const busColor=0xe1dec9,sea=0x196967,orange=0xd96624
const unit=[[0,0],[1,0],[1,1],[0,1]]
function vehicle(bus,tier){
  const near=tier===0,far=tier===2
  const pos=[],norm=[],uv=[],rgb=[],idx=[],dyes=[]
  const cache=new Map(),a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3()
  function point(P,tile,u,v,tint,light,dye){
    const [x,y,w,h]=tile
    const k=pos.length/3
    pos.push(...P);norm.push(n.x,n.y,n.z)
    uv.push((x+pad+u*(w-2*pad))/N,1-(y+h-pad-v*(h-2*pad))/N)
    const ao=(.39+.61*min(1,max(0,P[1])*1.14))*(n.y<-.55?.7:1)*light
    rgb.push(tint.r*ao,tint.g*ao,tint.b*ao)
    dyes.push(dye)
    return k
  }
  function face(pts,color=white,name='paint',tex=unit,light=1,dye=0){
    const start=pos.length/3
    let tint=cache.get(color)
    if(!tint){tint=new T.Color(color);cache.set(color,tint)}
    const tile=cells[name]
    a.fromArray(pts[0])
    n.crossVectors(b.fromArray(pts[1]).sub(a),n.fromArray(pts.at(-1)).sub(a)).normalize()
    for(let i=0;i<pts.length;i++)point(pts[i],tile,tex[i][0],tex[i][1],tint,light,dye)
    idx.push(start,start+1,start+2)
    if(pts.length===4)idx.push(start,start+2,start+3)
  }
  // Project a local panel onto a side or end.
  const plane=(s,end=false)=>end?((x,y,z)=>[s*z,y,-s*x]):((x,y,z)=>[s*x,y,s*z])
  function stamp(p,x,y,z,w,h,tile,col=white,light=1){
    face([p(x-w/2,y-h/2,z),p(x+w/2,y-h/2,z),p(x+w/2,y+h/2,z),p(x-w/2,y+h/2,z)],col,tile,unit,light)
  }
  // Rounded, rolled trim and recessed lamp beds. All dimensions are local to
  // the chosen face. The cap has a separate UV projection from the folded rim.
  function pod(p,x,y,z,w,h,d,r,edge,tile='paint',col=edge,light=1){
    const count=12,lip=min(r*.57,d*.42)
    const ring=(i,inset,depth)=>{
      const corner=Math.floor(i/3),angle=corner*PI/2+(i%3)*PI/4
      const u=(corner===1||corner===2?-1:1)*(w/2-r)+(r-inset)*cos(angle)
      const v=(corner>=2?-1:1)*(h/2-r)+(r-inset)*sin(angle)
      return [p(x+u,y+v,z+depth),[.5+u/w,.5+v/h]]
    }
    const center=p(x,y,z+d)
    for(let j=0;j<count;j++){
      const k=(j+1)%count
      const a=ring(j,0,d-lip)[0],b=ring(k,0,d-lip)[0],u=ring(j,lip,d),v=ring(k,lip,d)
      face([ring(j,0,0)[0],ring(k,0,0)[0],b,a],edge,'paint',unit,.69)
      face([a,b,v[0],u[0]],edge,'metal',unit,1.32)
      face([u[0],v[0],center],col,tile,[u[1],v[1],[.5,.5]],light)
    }
  }
  function box(x,y,z,w,h,d,c=dark,tile='paint',dye=0){
    const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2
    const p=[x0,y0,z0],q=[x1,y0,z0],r=[x1,y0,z1],s=[x0,y0,z1]
    const u=[x0,y1,z0],v=[x1,y1,z0],m=[x1,y1,z1],o=[x0,y1,z1]
    face([s,r,m,o],c,tile,unit,1,dye);face([q,p,u,v],c,tile,unit,1,dye)
    face([p,s,o,u],c,tile,unit,.89,dye);face([r,q,v,m],c,tile,unit,.89,dye)
    face([u,o,m,v],c,tile,unit,1,dye);face([s,p,q,r],c,tile,unit,.72,dye)
  }
  function rod(from,to,r,c=dark,segs=5,tile='metal'){
    const axis=new T.Vector3().fromArray(to).sub(new T.Vector3().fromArray(from)).normalize()
    const u=new T.Vector3(abs(axis.y)>.94?1:0,abs(axis.y)>.94?0:1,0).cross(axis).normalize()
    const v=axis.clone().cross(u)
    const p=(a,t)=>a.map((q,i)=>q+r*(cos(t)*u.getComponent(i)+sin(t)*v.getComponent(i)))
    for(let j=0;j<segs;j++){
      const t=TAU*j/segs,k=TAU*(j+1)/segs
      face([p(from,t),p(from,k),p(to,k),p(to,t)],c,tile)
    }
  }
  function wheel(x,s,w,rear){
    const p=plane(s),m=far?8:near?20:12,R=.472
    // Shorten the tyre at the road and dish the hub inwards on the rear axle.
    const rim=(angle,r,d)=>p(s*x+cos(angle)*r,max(.001,R-.009+sin(angle)*r),w+d)
    const coord=(angle,r)=>[.5+.497*cos(angle)*r/R,.5+.497*sin(angle)*r/R]
    const k=rear?-.063:.012
    const profile=far?[[R,-.305],[R,-.02]]:
      !near?[[R,-.318],[R,-.073],[.417,-.019],[.259,-.008],[.218,k]]:
      [[.443,-.329],[R,-.287],[R,-.103],[.46,-.064],[.406,-.029],
       [.33,-.012],[.292,-.023],[.279,.001],[.263,.006],[.237,k-.036],
       [.173,k-.042],[.137,k-.026],[.121,k+.012],[.097,k+.026],[.084,k+.047]]
    for(let j=0;j<m;j++){
      const u=j*TAU/m,v=(j+1)*TAU/m
      for(let i=1;i<profile.length;i++){
        const [q,d]=profile[i-1],[t,f]=profile[i]
        const tread=near?i<=3:i===1
        const coords=tread?[[0,(j%5)/5],[0,(j%5+1)/5],[1,(j%5+1)/5],[1,(j%5)/5]]:
          [coord(u,q),coord(v,q),coord(v,t),coord(u,t)]
        face([rim(u,q,d),rim(v,q,d),rim(v,t,f),rim(u,t,f)],white,tread?'tread':'rim',coords,
          tread?.86:i===8?1.42:i===9?.78:1.07)
      }
      const [q,d]=profile.at(-1)
      face([rim(u,q,d),rim(v,q,d),rim(0,0,d)],white,'rim',[coord(u,q),coord(v,q),[.5,.5]],1.13)
    }
    if(near)for(let i=0;i<10;i++){
      const U=i*TAU/10+PI/2
      const a=rim(U,.132,k-.011),b=rim(U,.132,k+.029)
      rod(a,b,.018,0xa79e86,5)
      face(Array.from({length:4},(_,j)=>{
        const t=PI/4+j*PI/2;return [b[0]+s*cos(t)*.019,b[1]+sin(t)*.019,b[2]]
      }),steel,'metal')
    }
  }
  // Cut each wheel arch out of the side. The folded return, visible rubber
  // sleeve and dark cavity sit behind its rolled metal lip.
  function skirt(p,skin,left,right,base,arches,w){
    const roof=1.074
    const R=.56,m=far?4:near?14:8
    let start=left
    for(const cx of arches){
      skin([[start,base],[cx-R,base],[cx-R,roof],[start,roof]])
      const arc=(i,r)=>[cx-r*cos(PI*i/m),.462+r*sin(PI*i/m)]
      const hollow=(point,d)=>p(point[0],point[1],d)
      for(let j=0;j<m;j++){
        const a=arc(j,R),b=arc(j+1,R)
        skin([a,b,[b[0],roof],[a[0],roof]])
      }
      if(!far){
        const from=[cx-R,base],to=[cx+R,base]
        const controls=Array.from({length:m+1},(_,j)=>arc(j,R))
        const lip=Array.from({length:m+1},(_,j)=>arc(j,R-.039))
        controls.unshift(from);controls.push(to)
        lip.unshift([cx-R+.039,base]);lip.push([cx+R-.039,base])
        for(let i=1;i<controls.length;i++){
          const u=controls[i-1],v=controls[i],a=lip[i-1],b=lip[i]
          face([hollow(a,w+.026),hollow(b,w+.026),hollow(v,w),hollow(u,w)],bus?0x35423f:0x444747,'metal')
          if(near)face([hollow(a,w-.4),hollow(b,w-.4),hollow(b,w+.026),hollow(a,w+.026)],black)
        }
        if(near)stamp(p,cx,(roof+base)*.5,w-.41,R*2,roof-base,'paint',black)
      }
      start=cx+R
    }
    skin([[start,base],[right,base],[right,roof],[start,roof]])
  }
  // Split chamfered corners into recessed glazing, a shoulder and roof rails.
  function shell(l,r,w,base,roof,arches,names){
    const rad=bus?.145:.139
    const stretch=y=>bus?max(0,y-1.4)*.08:max(0,y-1.6)*.14
    const edge=y=>w-max(0,y-(bus?2.29:1.62))*(bus?.044:.104)
    const layers=bus?[1.074,1.517,2.817,roof]:[1.074,1.542,2.600,roof]
    const colored=y=>!bus&&(y<1.542||y>=2.600)
    const rounds=near?4:1
    for(const s of [1,-1]){
      const p=plane(s),front=plane(s,true)
      const x0=s===1?l:-r,x1=s===1?r:-l
      const map=(x,y)=>[(x-x0)/(x1-x0),(y-base)/(roof-base)]
      const position=(x,y)=>p(x-stretch(y)*(s===1?(x-x0)/(x1-x0):(x1-x)/(x1-x0)) *s,y,edge(y))
      const skin=pts=>{
        const dye=colored(pts[0][1])
        face(pts.map(q=>position(...q)),dye?orange:white,names[s===1?0:1],pts.map(q=>map(...q)),1,+dye)
      }
      skirt(p,skin,x0,x1,base,arches.map(x=>x*s).sort((a,b)=>a-b),w)
      for(let i=1;i<layers.length;i++){
        const b=layers[i-1],t=layers[i]
        skin([[x0,b],[x1,b],[x1,t],[x0,t]])
      }
      const endX=y=>(s===1?r-stretch(y):-l)+rad
      const across=(u,y)=>front(u*(edge(y)-rad),y,endX(y)+(far?0:.029*(1-abs(u))*min(1,(roof-y)*8)))
      const ys=far?[base,...layers]:[base,.554,...layers]
      const slices=far?1:near?6:2
      for(let i=1;i<ys.length;i++){
        const b=ys[i-1],t=ys[i],vb=(b-base)/(roof-base),vt=(t-base)/(roof-base),dye=colored(b)||!bus&&s<0
        for(let j=0;j<slices;j++){
          const a=j/slices,c=(j+1)/slices,u=a*2-1,v=c*2-1
          face([across(u,b),across(v,b),across(v,t),across(u,t)],dye?orange:white,names[s===1?2:3],
            [[a,vb],[c,vb],[c,vt],[a,vt]],s<0&&!bus?.54:1,+dye)
        }
        for(const side of [-1,1]){
          const n=rounds
          const corner=(y,a)=>front(side*(edge(y)-rad+rad*sin(a)),y,endX(y)+rad*(cos(a)-1))
          const c=bus?b<.554?dark:b<1.074?sea:b<1.517?busColor:b<2.817?dark:busColor:
            b<.554?dark:orange
          for(let j=0;j<n;j++){
            const u=PI*.5*(side>0?j/n:1-j/n),v=u+side*PI*.5/n
            face([corner(b,u),corner(b,v),corner(t,v),corner(t,u)],c,'paint',unit,b<1.074?.86:1,+(!bus&&c===orange))
          }
        }
      }
    }
    const x0=l-rad,x1=r+rad-stretch(roof),W=edge(roof)
    const ring=(y,d)=>{
      const pts=[]
      for(let j=0;j<4;j++)for(let k=0;k<=rounds;k++){
        const angle=PI-(j+k/rounds)*PI*.5
        pts.push([(j===1||j===2?x1-rad:x0+rad)+(rad-d)*cos(angle),y,
          (j<2?1:-1)*(W-rad)+(rad-d)*sin(angle)])
      }
      return pts
    }
    const up=far?0:bus?.054:.078,lower=ring(roof,0),upper=ring(roof+up,far?0:.068)
    const shoulder=near?ring(roof+up*.64,.018):lower,c=bus?busColor:orange
    const center=[(x0+x1)/2,roof+up,0]
    const roofUV=q=>[(q[0]-x0)/(x1-x0),.5-.5*q[2]/W]
    for(let i=0;i<lower.length;i++){
      const j=(i+1)%lower.length
      if(near)face([lower[i],lower[j],shoulder[j],shoulder[i]],c,'paint',unit,.98,+!bus)
      if(!far)face([shoulder[i],shoulder[j],upper[j],upper[i]],c,'paint',unit,1.04,+!bus)
      const cap=[upper[i],upper[j],center]
      face(cap,c,'paint',cap.map(roofUV),1,+!bus)
    }
  }

  function mirrors(x,w,y){
    for(const s of [-1,1]){
      const p=plane(s),m=plane(-1,true)
      const end=p(s*(x+.029),y+.183,w+.124)
      rod(p(s*(x-.23),y+.48,w-.073),end,.022,dark)
      rod(p(s*(x-.22),y-.22,w-.024),p(s*(x-.028),y-.108,w+.128),.019,steel)
      box(x,y+.038,s*(w+.118),.114,.362,.2,dark)
      stamp(m,s*(w+.118),y+.038,-x+.061,.164,.312,'mirror')
      if(near){
        box(x,y+.21,s*(w+.118),.121,.032,.218,steel,'metal')
        box(x,y-.068,s*(w+.118),.127,.024,.214,black)
        box(x+.061,y+.088,s*(w+.118),.01,.087,.116,0xf49524,'lens')
      }
    }
  }
  function wipers(x,y){
    // Arms follow the rake and shallow crown of the screen. One is stranded
    // mid-sweep, the other has dropped against the rubber gasket.
    const glass=(Y,z)=>[x+.038+.025*(1-abs(z))-Y*(bus?.08:.14),y+Y,z]
    for(const s of [-1,1]){
      const z=s*.555
      const pivot=glass(0,z),joint=glass(s>0?.103:.393,z-.125)
      rod([pivot[0]-.082,pivot[1],z],pivot,.039,0x474c4b,8)
      rod(pivot,joint,.017,0x222525,5)
      const lo=s>0?glass(.046,.82):glass(.059,-.522)
      const hi=s>0?glass(.162,.047):glass(.735,-.836)
      rod(lo,hi,.022,black,5)
      rod([lo[0]+.006,lo[1]+.016,lo[2]],[hi[0]+.006,hi[1]+.016,hi[2]],.008,0x777972,3)
    }
  }
  function busBody(){
    const w=1.245
    shell(-4.93,4.93,w,.258,3.049,[-3.017,3.023],['right','left','nose','tail'])
    box(0,.435,0,9.69,.441,1.73,black)
    for(const s of [-1,1]){
      for(const x of [-3.017,3.023])wheel(x,s,w-.025,x<0)
    }
    if(far)return
    const front=plane(1,true),back=plane(-1,true)
    // Cast bumpers with wraparound end caps and fluted grilles.
    for(const s of [-1,1]){
      if(near)pod(plane(s,true),0,.377,5.013,2.281,.222,.141,.065,0x3f4747)
      else box(s*5.056,.381,0,.192,.213,2.253,0x333a3a)
      box(s*5.091,.473,0,.146,.035,2.264,0x77756c,'metal')
      for(const t of [-1,1])box(4.961*s,.365,t*1.113,.238,.198,.192,dark)
    }
    stamp(front,0,.62,5.106,.97,.211,'vent')
    stamp(back,0,1.081,5.106,1.39,.584,'grill')
    for(const s of [-1,1]){
      const p=plane(s)
      const x=s===1?[-4.91,-1.95,-.74,3.53]:[-4.91,4.91]
      for(let j=0;j<x.length;j+=2){
        const a=x[j],b=x[j+1]
        box(s*(a+b)*.5,1.51,1.242*s,b-a,.047,.057,0x343f3e,'metal')
      }
      box(-.064,2.875,1.227*s,9.741,.048,.058,0x777467,'metal')
      if(s>0)for(const c of [559,1425]){
        const u=(c/1536-.5)*9.86,len=c===559?1.201:1.306
        box(u,.287,1.243,len,.086,.119,0x272c2e)
        for(const d of [-.5,0,.5]){
          const a=u+d*len
          if(near){
            box(a,.874,1.247,.044,1.171,.039,black)
            rod([a,1.451,1.249],[a-.109*(.5+a/9.86),2.801,1.228],.024,black,5)
          }else box(a,1.551,1.247,.044,2.482,.039,black)
        }
        if(near){
          stamp(p,u,.332,1.298,len-.055,.035,'paint',0xe5ac31)
          box(u,1.431,1.265,len,.039,.031,steel,'metal')
        }
      }
      if(!near)continue
      for(const x of [-2.936,2.989])box(x-.572,.277,1.058*s,.052,.353,.341,black)
      const pillars=s>0?[155,310,661,823,986,1148]:[181,354,528,702,876,1050,1224,1397]
      for(const x of pillars){
        const u=(x/1536-.5)*9.86
        rod(p(u,1.526,1.248),p(u-.114*s*(.5+s*u/9.86),2.829,1.224),.025,black,5)
      }
      for(const x of [-4.79,-2.264,2.322,4.64]){
        stamp(p,x*s,.489,1.253,.122,.055,'lens',x<0?0xe43a21:0xff9622,1.3)
        stamp(p,x*s,2.982,1.224,.143,.043,'lens',x<0?0xff2711:0xf6a322,1.3)
      }
      const backX=-4.332*s
      stamp(p,backX,.947,1.252,1.002,.465,'vent')
      box(backX*s,1.195,s*1.251,1.027,.035,.077,steel,'metal')
      for(let j=0;j<6;j++)box(backX*s,.746+.079*j,s*1.26,1,.014,.018,0x66675f,'metal')
      for(const x of [-2.408,-2.124,1.667,2.186]){
        box(x,.543,1.253*s,.037,.157,.016,0x716753,'metal')
        box(x,.532,1.264*s,.032,.087,.027,0x383a36)
      }
      const sill=s>0?[-.705,2.409]:[-2.409,2.409]
      box((sill[0]+sill[1])*.5,.299,1.246*s,sill[1]-sill[0],.037,.035,0x706959,'metal')
    }
    box(-1.18,3.085,0,2.334,.125,1.538,0x989789,'metal')
    face([[-2.28,3.149,.726],[ -.08,3.149,.726],[-.08,3.149,-.726],[-2.28,3.149,-.726]],white,'fan')
    mirrors(4.801,1.228,1.936)
    if(!near)return
    for(const s of [-1,1]){
      box(4.998,2.61,s*.553,.073,.019,.999,0x4c514f)
      // Recessed light pockets with amber side lenses and inset steel trim.
      const c=s*.789
      pod(front,-c,.858,5.064,.614,.355,.068,.049,0x2d3330,'paint',0x131515)
      for(const d of [-1,1]){
        pod(front,-c+d*.119+s*.038,.865,5.133,.226,.241,.027,.034,0x70746e,'lens',d===-1&&s>0?0x65604f:0xfef1c9,1.1)
      }
      stamp(front,-c-s*.241,.866,5.135,.063,.229,'lens',0xff8b11)
      pod(back,s*.931,.985,5.061,.319,.844,.064,.048,0x312f2e,'paint',0x141717)
      for(let j=0;j<3;j++)pod(back,s*.931,.725+j*.261,5.125,.266,.243,.031,.039,
        j===2?0xa26423:0x83261a,j===2?'lens':'rear',j===2?0xff8e32:white,1.21)
      for(const t of [-1,1])box(t*5.165,.354,s*.711,.042,.134,.244,0x1d1e1f)
      for(let j=0;j<4;j++)box(-5.119,.87+.118*j,s*.326,.041,.017,.712,steel,'metal')
      stamp(front,s*.962,2.992,4.971,.122,.055,'lens',0xfc901c,1.77)
      stamp(back,s*.947,2.978,5.091,.121,.058,'rear',white,1.29)
      box(-5.105,1.724,s*.849,.045,.048,.133,0x888579,'metal')
    }
    stamp(front,0,.373,5.165,.374,.153,'plate')
    stamp(back,0,.381,5.165,.374,.153,'plate')
    rod([5.118,1.448,0],[5.035,2.634,0],.033,dark,6)
    box(4.999,2.638,0,.125,.049,2.153,dark)
    box(5.095,1.427,0,.061,.042,2.184,dark)
    box(5.119,.693,0,.037,.033,1.08,steel,'metal')
    wipers(5.074,1.47)
    for(const x of [-3.727,1.859,3.469]){
      box(x,3.108,0,.839,.038,.831,dark)
      box(x,3.112,0,.79,.081,.791,0xbdbcb5,'metal')
      for(const s of [-1,1])box(x,3.15,.317*s,.672,.016,.055,0x83827a,'metal')
    }
  }
  // Exposed split rear arches on the refrigerated body. The upper return
  // disappears behind the rub rail. A hanging flap sits aft of the tyre.
  function mudguard(p,s){
    const count=near?14:6,cx=-2.458*s
    const arc=(i,r,z)=>{
      const a=(i/count-.5)*PI
      return p(cx+sin(a)*r,.462+cos(a)*r,z)
    }
    for(let i=0;i<count;i++){
      const a=arc(i,.503,1.207),b=arc(i+1,.503,1.207),c=arc(i+1,.548,1.207),d=arc(i,.548,1.207)
      face([a,b,c,d],0x494948,'metal')
      face([d,c,arc(i+1,.548,.943),arc(i,.548,.943)],0x393b39,'paint')
      if(near)face([arc(i,.503,.923),arc(i+1,.503,.923),b,a],0x252727)
    }
  }
  function truckBody(){
    const w=1.142,x=2.941
    shell(1.791,3.918,w,.294,2.829,[x],['door','door','cab','paint'])
    box(0,.497,0,7.89,.402,1.646,0x202425)
    // Rounded caps on a corrugated freight body; livery is continuous across
    // the raised and recessed parts of the sheet.
    const left=-3.972,right=1.574,z=1.203,low=.952,high=3.078
    const rear=plane(-1,true),front=plane(1,true),len=right-left,mid=(left+right)/2
    for(const s of [-1,1]){
      const p=plane(s),l=s*mid-len/2
      const panel=(a,b,start,end,light)=>face([
        p(l+a*len,low,start),p(l+b*len,low,end),p(l+b*len,high,end),p(l+a*len,high,start)
      ],white,'cargo',[[a,0],[b,0],[b,1],[a,1]],light)
      if(!near)panel(0,1,z,z,1)
      else for(let j=0;j<57;j++){
        const a=j/57,b=(j+.21)/57,c=(j+.41)/57,d=(j+1)/57
        panel(a,b,z-.008,z+.001,.83);panel(b,c,z+.001,z-.008,1.033);panel(c,d,z-.008,z-.008,1)
      }
      wheel(x,s,w-.014,false);wheel(-2.458,s,1.17,true)
      stamp(p,s*2.852,1.312,1.147,2.089,.11,'paint',0xf4ebd4)
      stamp(p,s*2.852,1.312,1.155,.827,.431,'logo')
      if(far)continue
      stamp(p,s*2.852,1.222,1.146,2.089,.026,'paint',0xf9a337)
      stamp(p,s*3.711,.818,1.151,.323,.2,'vent')
      for(const y of [low,high])box(mid,y,s*1.209,len+.056,.094,.068,0xc9c4b6,'metal')
      for(const x of [left,right])box(x,(low+high)/2,s*1.202,.087,high-low,.084,0xb6b5b1,'metal')
      box(mid,.873,s*1.08,len,.117,.165,dark)
      mudguard(p,s)
      box(-2.994,.46,s*.981,.037,.707,.416,black)
      box(x-.601,.376,s*.97,.048,.49,.322,dark)
      box(.67,.583,.998*s,1.213,.491,.271,0x78736c,'metal')
      box(-1.05,.546,.95*s,1.395,.427,.391,0x383835)
      if(near){
        for(const t of [-1,1]){
          box(.67+t*.394,.577,1.012*s,.068,.532,.299,0x565348,'metal')
          box(-1.05+t*.521,.561,1.151*s,.094,.37,.061,0x817c6d,'metal')
        }
        for(let y=0;y<2;y++)box(3.715,y*.183+.368,s*1.122,.527,.063,.219,0x858277,'metal')
        pod(p,s*2.094,1.459,1.141,.312,.114,.042,.033,0x313333)
        box(2.092,1.481,s*1.192,.237,.031,.031,steel,'metal')
        for(const y of [1.011,1.461]){
          box(3.836,y,s*1.147,.07,.108,.04,0x88867a,'metal')
          rod([3.845,y-.064,s*1.167],[3.845,y+.064,s*1.167],.017,dark,6)
        }
        rod([3.752,1.585,s*1.149],[3.629,2.563,s*1.051],.026,black,5)
        box(2.829,1.547,s*1.146,2.017,.043,.041,0x403d39,'metal')
        for(const y of [.366,.553])for(let i=0;i<4;i++)
          box(3.701+i*.049-.077,y+.039,s*1.181,.027,.018,.098,0x58554e,'metal')
        for(let j=0;j<6;j++)stamp(p,l+.151+j*1.032,1.017,z+.041,.217,.057,'lens',0xf7991d,1.16)
        for(const q of [left+.04,right-.04])box(q,2.034,s*1.241,.039,1.971,.019,0xbeb7aa,'metal')
        box(-1.03,.304,s*1.15,1.652,.077,.092,steel,'metal')
        box(-1.03,.523,s*1.166,1.652,.053,.092,steel,'metal')
        for(const t of [-1,1])box(-1.03+t*.68,.446,1.13*s,.08,.439,.077,0x635143)
      }
    }
    stamp(rear,0,(high+low)/2,-left,z*2,high-low,'roll')
    stamp(front,0,(high+low)/2,right,z*2,high-low,'roof',0xbfb8aa)
    face([[left,high,z],[right,high,z],[right,high,-z],[left,high,-z]],white,'roof')
    face([[left,low,-z],[right,low,-z],[right,low,z],[left,low,z]],dark,'paint')
    if(far)box(-.117,.642,0,3.187,.425,2.13,0x535450)
    stamp(front,0,.991,4.094,1.241,.678,'grill')
    if(!near)for(const s of [-1,1]){
      stamp(front,s*.823,.917,4.078,.315,.408,'lens')
      stamp(front,s*.823,1.197,4.078,.314,.119,'lens',0xff8327)
    }
    if(far)return
    box(-3.97,.838,0,.106,.201,2.451,dark)
    box(-3.967,.342,0,.103,.157,2.212,0xb9b6aa,'metal')
    stamp(rear,0,.345,4.024,2.198,.109,'tape')
    if(near)pod(front,0,.433,3.921,2.246,.261,.192,.064,0x626463,'metal')
    else box(3.991,.413,0,.244,.242,2.24,0x545453,'metal')
    for(const s of [-1,1]){
      box(-3.922,.605,s*.695,.104,.574,.119,dark)
      stamp(rear,s*.911,.836,4.032,.521,.162,'rear')
      box(-3.99,2.015,s*1.126,.069,2.191,.133,steel,'metal')
    }
    mirrors(3.734,1.094,1.974)
    if(!near)return
    box(-4.01,3.088,0,.08,.091,2.467,steel,'metal')
    box(4.076,.985,0,.033,.723,1.289,black)
    box(3.948,2.635,0,.218,.043,2.032,0x333331)
    box(4.057,2.642,0,.044,.049,2.044,0x6f716e,'metal')
    for(let j=-2;j<=2;j++){
      const u=.348*j
      pod(front,u,2.756,3.873,.158,.062,.082,.024,0x353132,'lens',0xffa324,1.5)
    }
    for(const s of [-1,1]){
      stamp(rear,s*.626,3.077,4.053,.295,.067,'rear',white,1.17)
      box(-4.022,1.862,s*.812,.048,1.772,.062,0x8e8c82,'metal')
      for(const y of [1.042,1.707,2.471,2.792]){
        box(-4.035,y,s*.812,.068,.086,.105,0x594c42)
        box(-4.033,y,s*1.056,.036,.065,.232,0xa59f90,'metal')
      }
      box(-4.069,1.523,s*.669,.055,.063,.364,0x776857,'metal')
      pod(front,s*.821,.972,3.997,.367,.679,.082,.052,0x373936,'paint',0x1c1d1e)
      for(let j=0;j<2;j++)pod(front,s*.821,.786+j*.225,4.08,.318,.211,.026,.03,0x817b70,'lens',0xf7eedb)
      pod(front,s*.821,1.213,4.082,.317,.145,.031,.026,0x995118,'lens',0xff9728,1.3)
      pod(front,s*.817,1.384,4.049,.333,.079,.035,.021,0x4e5051,'metal')
      for(const y of [.677,1.312])box(4.099,y,s*.311,.022,.026,.622,0xb4b29e,'metal')
      for(const x of [1.81,2.133])box(x,.382,s*.989,.04,.31,.259,0x3a3734)
      for(const x of [-3.963,1.567])rod([x,.99,s*1.201],[x,3.116,s*1.201],.056,0xbbbaa8,8)
      box(4.114,.412,s*.751,.055,.171,.359,0x333633)
      box(3.702,2.869,s*.682,.221,.068,.113,0xe38322,'lens')
      box(-.07,.347,s*.701,.092,.203,.037,dark)
    }
    for(let j=0;j<6;j++)box(4.099,.742+j*.097,0,.022,.02,1.224,0x929078,'metal')
    for(const s of [-1,1])box(4.099,.989,s*.619,.036,.656,.03,0x979381,'metal')
    box(4.033,1.586,0,.154,.046,1.961,0x333839)
    wipers(4.057,1.611)
    stamp(front,0,.441,4.121,.396,.162,'truckTag')
    stamp(rear,0,.864,4.039,.383,.158,'truckTag')
    box(3.02,2.947,0,.978,.19,1.331,0xb2aa95,'metal')
    stamp(front,0,2.949,3.512,1.239,.125,'vent')
  }
  if(bus)busBody()
  else truckBody()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(idx)
  if(!bus)geo.userData.dye=new Float32Array(dyes)
  geo.computeBoundingBox();geo.computeBoundingSphere()
  return geo
}

export function transitFleet(){
  const material=new T.MeshLambertMaterial({map:surfaceMap('transit'),vertexColors:true})
  material.name='Greyhaven • transit fleet'
  const models=bus=>({geo:vehicle(bus,0),mid:vehicle(bus,1),far:vehicle(bus,2)})
  return {material,bus:models(true),truck:models(false)}
}
