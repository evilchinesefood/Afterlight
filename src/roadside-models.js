import * as T from 'three'
import {shapes} from './prop-shapes'
import {litter} from './street-tiles'

const {sin,cos,min,max,PI}=Math,tau=PI*2
const up=[0,1,0],face=[0,0,1]
const bright=0xffffff,iron=[0xb8ad99,'alloy'],trim=[0x50443a,'strip'],black=[0x1b1916,'white']
const metal=[0xe5e2da,'alloy'],rubber=[0xe3e1d3,'rubber']
const fibre=[0xeee3cc,'corrugated'],dark=[0x4e3621,'corrugated']
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/n,i))

// Models are built in metres with a single shared draw for distant
// pieces. A second model is needed only for the folded refuse and stories.
export function roadsideModels(){
 const cache=new Map()
 function make(type,hi,seed){
   let state=93749577+seed*13743
   const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
   const r=(a,b)=>a+(b-a)*random(),pick=a=>a[Math.floor(random()*a.length)]
   const b=shapes(litter,{shade:(x,y,z,n)=>max(.6,1+n.y*.064+min(0,n.y)*.27-min(.36,.64*max(0,1-y*10)))})
   const {box,rod,at,patch,quad,fan}=b
   const top=(x,y,z,w,d,s)=>quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],s,up)
   const label=(x,y,z,w,h,s,k=1)=>quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],s,[0,0,k],k<0)
   const circle=(y,rad,n,style,sign=1)=>fan([0,y,0],list(n,t=>[cos(t*tau)*rad,y,-sin(t*tau)*rad]),style,[0,sign,0])
   function cylinder(profile,material,n){
     patch(profile.map(([y,R,v,shade=1])=>list(n+1,(_,i)=>{
       const a=i/n*tau
       return [cos(a)*R,y,sin(a)*R,i/n,v,shade]
     })),material,[1,0,0],true)
   }
   function ironworks(){
     const n=hi?28:12
     if(type==='sewer'){
       const R=.405
       circle(.012,R,n,[bright,'sewer'])
       if(!hi)return
       cylinder([[0,R+.016,0],[.009,R+.009,.24],[.013,R-.003,.61],[.017,R-.018,1]],[0x777068,'alloy'],n)
       patch([R-.017,R-.026].map(k=>list(n+1,(_,i)=>[k*cos(i/n*tau),.018,k*sin(i/n*tau)])),trim,up)
       // Raised inner lip, with gaps around the lifting holes.
       for(let i=0;i<12;i++)at(0,0,0,i*PI/6,()=>box(0,.014,.306,.096,.006,.006,trim))
     }else{
       top(0,.014,0,.856,.51,[bright,'drain'])
       if(!hi)return
       for(const s of [-1,1]){
         box(s*.424,.009,0,.017,.017,.553,trim)
         box(0,.009,s*.26,.872,.017,.024,trim)
       }
       for(let i=-6;i<=6;i++)box(i*.058-.025,.014,0,.013,.007,.441,[0x676253,'alloy'])
       box(0,.017,0,.781,.009,.034,trim)
     }
   }
   function paper(name,w,d,crease,aged=0xe4dfce){
     const m=[aged,name]
     if(!hi&&crease<.015){top(0,.005,0,w,d,m);return}
     const folds=hi?[0,.068,.47,.51,.86,1]:[0,.54,1]
     const curve=hi?[0,.29,.75,1]:[0,1]
     const phase=r(0,6.28)
     const warped=curve.map(v=>folds.map(u=>{
       const turn=(u>.9?.7:u<.11?.421:.08)*(.1+.9*v)+.29*Math.abs(sin(5*u+phase+v*3))
       const y=.003+crease*(turn+(u===.47?.195:0))
       return [w*((u-.5)*(.94+.06*sin(phase+v))+.011*sin(v*tau)),y,d*(.5-v+.047*cos(phase+u*3)),u,v,1.41]
     }))
     patch(warped,m,up)
     if(hi&&name==='paper'){
       // Layers curling away from the folded spine.
       for(let i=0;i<2;i++)patch(warped.map(row=>row.slice(-3).map(([x,y,z,u,v])=>[x+(i+1)*.009,max(.004,y*.64-i*.005),z-(i+1)*.01,u,v,1.26])),m,up)
     }
   }
   function drink(name){
     const glass=name==='bottle',cup=name==='cup'
     const d=glass?.036:cup?.049:.037
     const n=hi?10:6,h=glass?.223:cup?.119:.126
     const tint=glass?0xc1a167:bright
     const lid=glass?[0x535139,'white']:cup?[0xe4d8c1,'white']:metal
     const body=[tint,name]
     cylinder([[.005,cup?d*.69:d,.015,.85],[h,d,1,1.24]],body,n)
     if(glass){
       cylinder([[.002,d*.84,0],[.015,d+.001,.31],[.031,d+.001,1]],lid,n)
       cylinder([[.15,d+.001,0],[.178,d+.001,.36],[.204,.018,.6],[.272,.015,.88],[.282,.02,1]],lid,n)
       circle(.284,.018,n,black)
       if(hi)cylinder([[.271,.018,0],[.282,.019,1]],metal,n)
     }else{
       cylinder([[h-.003,d+.001,0],[h+.004,d+.003,.75],[h+.009,d,.99]],lid,n)
       circle(h+.009,d,n,cup?lid:[bright,'tin'])
       if(hi&&cup){
         cylinder([[h+.009,d*.91,.03],[h+.018,d*.74,.997]],lid,n)
         circle(h+.018,d*.741,n,lid)
         box(0,h+.019,.022,.021,.002,.009,black)
       }
     }
     circle(.005,cup?d*.69:d,n,lid,-1)
   }
   function spill(){
     // A tipped drink, flattened packet and ticket by a curb or bench.
     const name=pick(['cola','soda','cup','bottle','cola'])
     at(.016,name==='cup'?.047:.037,-.114,r(-2,1),()=>drink(name),0,-1.569)
     at(-.178,0,.083,r(-1,1),()=>paper(seed%3?'wrapper':'pass',.182,.089,.029))
     if(hi){
       at(.13,0,.034,r(-.82,1.78),()=>paper('receipt',.083,.171,.022))
       at(-.223,0,-.057,.766,()=>{
         const q=[0xdda857,'white']
         rod([-.03,.007,0],[.03,.007,0],.006,[0xe1d4b7,'white'],5)
         rod([-.029,.007,0],[-.008,.007,0],.0064,q,5)
         rod([.027,.007,0],[.032,.007,0],.0064,black,5)
       })
     }
   }
   function carton(x,y,z,yaw,w,h,d,open){
     at(x,y,z,yaw,()=>{
       const color=[pick([0xe0d3b4,0xc8b198,0xf4d4ae,0xf1e2c7]),'parcel']
       if(!open||!hi){
         box(0,h/2,0,w,h,d,fibre)
         label(0,h*.5,d*.5+.002,w,h,color)
         if(hi){
           label(0,h*.5,-d*.5-.002,w,h,color,-1)
           top(0,h+.004,0,w*.186,d,[bright,'tape'])
           top(-w*.248,h+.003,.021,w*.37,d*.45,[bright,'pass'])
           for(const s of [-1,1])box(w*.501*s,h*.49,d*.017,.007,h*.989,.066,[bright,'tape'])
         }
         return
       }
       box(0,.024,0,w,.044,d,dark)
       for(const s of [-1,1]){
         box(s*(w-.018)*.5,h*.5,0,.021,h,d,fibre)
         box(0,h*.5,d*.5*s,w,h,.021,fibre)
         label(0,h*.5,(d*.5+.012)*s,w*.963,h*.98,color,s)
         const f=s===-1?.85:1.233
         box(s*(w*.5+.066*sin(f)),h+.066*cos(f),0,.017,.139,d*.997,fibre,0,0,-s*f)
         const k=s===1?2.263:.439
         box(0,h+.083*cos(k),s*(d/2+.083*sin(k)),w*.966,.168,.013,fibre,s*k)
       }
       for(let i=0;i<3;i++)at(w*(i-1)*.226,h-.13,r(-.064,.067),r(-2,2),()=>drink(i===1?'soda':'bottle'),r(-.5,.5),r(-.33,.33))
     })
   }
   function bag(x,z,size,phase,dye){
     at(x,0,z,phase,()=>{
       // Irregular horizontal sections pinch into pleats at the neck.
       const rings=hi?[[0,.117,.36],[.034,.227,.62],[.154,.264,.95],[.267,.252,1.1],[.391,.164,1.12],[.482,.051,.8],[.519,.026,.51],[.567,.081,1.12]]:[[0,.148,.46],[.077,.249,.82],[.277,.241,1],[.49,.033,.8],[.556,.068,1.08]]
       const sides=hi?19:7
       const rows=rings.map(([height,rad,ao],j)=>list(sides+1,(_,i)=>{
         const u=i/sides,a=tau*u
         const ridge=cos(7*a+phase+j*.249)
         const fold=sin(a*3+phase-j*.578)+.6*sin(a*4+phase*.3)
         const R=rad*(1+.056*fold+.027*ridge)+(height>.38?.011*ridge:0)
         const y=height+min(.012,height*.12)*(fold+.33*ridge)
         return [cos(a)*R-.086*height,y,.885*sin(a)*R+.09*height,u,height/.57,ao*(1+.195*ridge)]
       }))
       const surface=[dye,'sack',.08]
       patch(rows,surface,[1,0,0])
       fan([-.044,.523,.051],rows.at(-1).slice(0,-1),[0x494948,'sack'],up)
       if(hi){
         rod([-.044,.495,.046],[-.044,.51,.046],.041,[0xb99972,'denim'],7)
         rod([-.058,.503,.045],[-.117,.475,.028],.006,[0x9b7661,'white'],4)
       }
     },0,0,size)
   }
   function refuse(){
     const tint=pick([0xb6bec0,0xc8c9cc,0x9ab1a7,0xd2cbc1])
     bag(-.258,.059,1.06,.612,tint)
     bag(.166,-.116,1.173,-.271,0xc6cbd0)
     if(seed%2){
       bag(.446,.126,.789,.813,0xa7aab3)
       if(hi)at(.246,.01,.267,-.481,()=>paper('flyer',.131,.18,.027),0,.09)
     }else carton(.314,.01,.169,.175,.374,.258,.31,false)
     if(hi){
       at(-.361,.033,.343,1.338,()=>drink('soda'),0,PI/2)
       at(.072,.006,.427,.23,()=>paper('wrapper',.171,.117,.051))
     }
   }

   function cycle(){
     // A steel city frame, locked front fork turned slightly on impact.
     // The low pedal, grip and two tires support it on the asphalt.
     const frame=[0x397b79,'white'],leather=[0x6b3f24,'white']
     const tube=(a,d,w=.019,m=frame)=>rod(a,d,w,m,hi?6:4,true)
     at(0,.032,0,0,()=>{
       const seat=[-.203,.779,0],crown=[.333,.787,0],head=[.383,.626,0]
       const rear=[-.536,.327,0],front=[.536,.327,0],pedal=[-.061,.276,0]
       const tire=new T.TorusGeometry(.306,.022,hi?6:3,hi?25:14)
       const rim=hi?new T.TorusGeometry(.282,.009,4,24):null
       for(const a of [rear,front]){
         b.mesh(tire,[0x202122,'white'],...a,1,1,1)
         if(!hi)continue
         b.mesh(rim,iron,...a,1,1,1)
         for(let i=0;i<14;i++){
           const k=i*tau/14
           tube([a[0],a[1],(i%2?1:-1)*.016],[a[0]+.283*cos(k),a[1]+.283*sin(k),0],.0025,iron)
         }
         rod([a[0],a[1],-.039],[a[0],a[1],.045],.031,metal,7)
         box(a[0],a[1]+.217,0,.028,.099,.016,[0xfaae43,'white'])
       }
       rim?.dispose();tire.dispose()
       tube(rear,pedal)
       tube(rear,seat,.015)
       tube(seat,pedal,.026)
       tube(seat,crown,.024)
       tube(pedal,head,.031)
       tube(head,crown,.033)
       tube(crown,[.303,.913,0],.018,iron)
       tube([-.244,.925,0],seat,.017,metal)
       for(const s of [-1,1]){
         tube([.536,.327,s*.032],head,.015)
         tube([.303,.913,0],[.278,.945,s*.132],.014,metal)
         tube([.278,.947,s*.132],[.168,.939,s*.142],.024,rubber)
       }
       box(-.249,.939,0,.194,.051,.122,leather,0,0,.087)
       box(-.174,.931,0,.161,.04,.061,leather)
       if(hi){
         rod([-.061,.276,.014],[-.061,.276,.062],.103,iron,14)
         rod([-.061,.276,.061],[-.061,.276,.066],.084,[0x474643,'strip'],14)
         for(const d of [-1,1]){
           tube([-.061,.276,d*.061],[-.061+d*.107,.276+.096*d,d>0?.062:-.035],.017,metal)
           box(-.061+d*.107,.276+.091*d,d>0?.08:-.036,.095,.024,d>0?.087:.039,black,0,.062,d*.323)
           tube([-.536,.326+.04*d,.033],[-.061,.276+.097*d,.051],.006,black)
           tube([-.528,.33,d*.03],[-.646,.707,d*.048],.009,iron)
           tube([-.762,.706,d*.05],[-.205,.712,d*.05],.01,iron)
           tube([-.336,.71,d*.05],[-.54,.33,d*.031],.008,iron)
         }
         for(let i=0;i<4;i++)tube([-.367-i*.11,.717,-.053],[-.367-i*.11,.717,.053],.009,metal)
         box(-.74,.685,0,.034,.059,.104,[0xd1321c,'white'])
         box(.388,.81,.011,.083,.09,.083,dark)
         box(.431,.81,.011,.014,.075,.081,[0xf5d9ac,'white'])
         tube([.38,.803,.048],[.509,.62,.038],.005,black)
         tube([.509,.62,.038],[.422,.568,.013],.005,black)
       }
     },-1.425)
   }
   function luggage(){
     const c=pick([0x81332c,0x315c68,0x6b3b23,0xa57237]),cloth=[c,'denim']
     const w=.356,d=.237
     box(0,.132,0,w*2,.24,d*2,cloth)
     box(0,.166,0,w*2+.009,.024,d*2+.01,dark)
     for(const s of [-1,1]){
       box(s*.247,.134,0,.041,.255,.487,[0x744b2a,'denim'])
       box(s*.247,.213,d+.024,.068,.073,.021,iron)
       if(!hi)continue
       for(const k of [-1,1])box(s*.332,.22,k*.224,.061,.066,.044,leatherMetal)
       rod([.322,.131,s*.073],[.63,.131,s*.073],.014,metal)
       rod([-.353,.058,s*.171],[-.353,.058,s*.224],.045,black)
     }
     if(hi){
       box(.621,.131,0,.041,.041,.188,black)
       box(0,.14,.267,.179,.031,.034,black)
       for(const s of [-1,1])box(.08*s,.14,.248,.02,.043,.051,metal)
       at(.043,.254,-.037,.322,()=>top(0,.001,0,.222,.081,[0xe4e1cd,'pass']))
       at(-.076,.257,.132,-.065,()=>top(0,.003,0,.128,.117,[0xe4e1ce,'flyer']))
       at(-.181,0,.455,-.16,()=>paper('map',.223,.293,.018))
       at(.111,0,.427,.293,()=>paper('receipt',.091,.163,.008))
     }
   }
   function trolley(){
     const pipe=(a,b,m=iron,r=.014)=>rod(a,b,r,m,hi?5:3,true)
     for(const s of [-1,1]){
       const x=.244*s
       for(const z of [-.34,.336]){
         rod([x-.023,.066,z],[x+.023,.066,z],.061,rubber,hi?10:5)
         box(x,.14,z,.038,.091,.066,trim)
       }
       pipe([x,.16,-.481],[x,.16,.405],iron,.024)
       pipe([x,.161,-.381],[x,1.034,-.572],metal,.021)
       pipe([x,.169,.211],[x,.54,-.199],iron,.021)
       pipe([x,.529,-.419],[x,.523,.407],metal,.017)
       pipe([x,.523,.407],[x,.891,.53])
       pipe([x,.892,.536],[x,.965,-.478],metal,.021)
       if(hi){
         for(let i=1;i<=13;i++){
           const f=i/14
           pipe([x,.525,-.419+.826*f],[x,.965-f*.076,-.478+f*1.01],iron,.006)
         }
         for(let i=1;i<3;i++)pipe([x,.522+.145*i,-.45],[x,.523+.122*i,.41+.041*i],metal,.008)
         pipe([x,.525,-.414],[x,.962,-.48])
         box(x,.71,.166,.019,.138,.367,[0xb74422,'white'])
       }
     }
     for(const [y,z] of [[.164,.397],[.525,-.422],[.528,.403],[.887,.53],[.962,-.474]])pipe([-.25,y,z],[.25,y,z])
     if(hi)for(let i=-4;i<=4;i++){
       const x=i*.051
       pipe([x,.53,.408],[x,.891,.531],metal,.006)
       pipe([x,.53,-.41],[x,.96,-.47],metal,.006)
       pipe([x,.524,-.411],[x,.526,.413],metal,.006)
     }
     pipe([-.269,1.039,-.567],[.269,1.039,-.57],[0xcc4921,'white'],.032)
     box(0,.659,-.316,.456,.262,.127,[0xbc4b2d,'white'],.11)
     carton(0,.531,.011,.07,.389,.207,.299,false)
     if(hi)at(-.044,.743,.117,-.026,()=>paper('paper',.376,.448,.069),.086)
   }
   const leatherMetal=[0xb79d67,'alloy']
   const cinders=[0xb7a98d,0x494441,0x706357,0xbba785,0x7d7772]
   const foliage=[0xc47e27,0xb57a28,0xa6652b,0x74492d,0xb89239,0x957336,0xb9793e,0xd48c42]
   function flakes(kind){
     const glass=kind==='glass',leaves=kind==='leaves'
     const n=leaves?23:glass?14:13
     for(let j=0;j<n;j++){
       const a=r(0,tau),R=r(.1,.81),x=cos(a)*R,z=sin(a)*R*.48
       const d=glass?r(.017,.081):leaves?r(.026,.074):r(.014,.06),h=d*r(.21,.68)
       const color=pick(glass?[0x89a8a5,0xa5c9d1,0x88a795,0xc0d4cf]:leaves?foliage:cinders)
       const m=[color,glass?'alloy':'white']
       at(x,.006,z,a+.351,()=>{
         if(leaves){
           // Dry leaves curl up along the midrib, with a different
           // silhouette and broken edge to each side of the fold.
           const e=d*(.461+.09*(j%3)),y=h*.412
           const p=(x,u,z,gain=1)=>[x*d,u*y,z*e,.5,.5,gain]
           const tip=p(1,.817,0,1.47),heel=p(-.781,.069,.071,.73)
           const rim=hi?[
             tip,p(.369,.316,-.556),p(.394,.462,-1.032,1.38),p(-.084,.161,-.691),
             p(-.348,.786,-.983,1.23),p(-.587,.156,-.446,.713),heel,p(-.682,.342,.532),
             p(-.512,.219,1.041,.792),p(-.191,.069,.708,.694),p(.253,1.338,1.141,1.41),p(.281,.618,.482)
           ]:[tip,p(-.131,.114,-.925),heel,p(.013,.241,.841,1.16)]
           fan(p(0,1,0,1.2),rim,m,up)
           if(hi)quad(p(-1.17,.133,.127),p(-.124,1.029,.049),p(-.124,1.03,-.02),p(-1.17,.143,.042),[0x97542d,'white'],up)
         }else if(glass){
           quad([-d,0,d*.128],[d*.38,.001,d*.615],[d,h,-d*.251],[-d*.291,.003,-d*.331],m,up)
           quad([d*.38,0,d*.615],[d,.001,-d*.25],[d,h,-d*.251],[d*.38,.003,d*.615],[0xdff7ff,'white'],[1,0,0])
         }else{
           const A=[-d,.001,d*.5],B=[d*.716,0,d*.684],C=[d*.981,.004,-d*.362],D=[-.611*d,0,-d*.553],P=[.237*d,h,0]
           // Irregular brick chips, crushed ballast and flecks of render.
           fan(P,[A,B,C,D],m,up)
         }
       })
     }
   }
   switch(type){
     case 'trolley':trolley();break
     case 'bike':cycle();break
     case 'parcel':
       carton(-.117,.003,-.028,.063,.51,.321,.422,true)
       carton(.318,.008,.074,-.272,.294,.173,.273,false)
       if(hi)at(.193,0,.426,.12,()=>paper('receipt',.121,.172,.008))
       break
     case 'luggage':luggage();break
     case 'refuse':refuse();break
     case 'drain':case 'sewer':ironworks();break
     case 'meal':
       box(0,.036,0,.392,.059,.369,fibre)
       box(0,.051,0,.4,.036,.375,[0xbba38b,'white'])
       top(0,.071,0,.394,.374,[bright,'pizza'])
       if(hi)at(.267,.047,.004,.627,()=>drink('cup'),0,PI/2)
       break
     case 'snack':spill();break
     case 'glass':case 'leaves':case 'rubble':flakes(type);break
     default:{
       const w={paper:.415,flyer:.236,map:.238,receipt:.118,pass:.152,wrapper:.182}[type]
       const d=type==='pass'?w*.48:type==='wrapper'?w*.684:w*1.32
       paper(type,w,d,hi?r(.011,.033):.007)
     }
   }
   return b.build()
 }
 return (type,seed=0)=>{
   const key=type+seed
   if(cache.has(key))return cache.get(key)
   const detail=['bike','refuse','trolley','parcel','luggage','snack','drain','sewer','meal','leaves'].includes(type)
   const model={geo:make(type,true,seed)}
   if(detail)model.far=make(type,false,seed)
   else if(['paper','flyer','map','wrapper','receipt','pass'].includes(type)){
     model.mid=model.geo;model.far=make(type,false,seed)
   }
   cache.set(key,model)
   return model
 }
}
