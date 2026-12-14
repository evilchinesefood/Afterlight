// Canvas fly, plank noticeboard, field trunk, camp gear and a burn drum.
// Local +Z points towards the street. Both sites keep the old footprints.
import {shapes} from './prop-shapes'
import {shelter} from './street-tiles'

const {PI,sin,cos,pow,abs,max,min}=Math,tau=2*PI
const up=[0,1,0],front=[0,0,1],directions=[-1,1]
const row=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const bolt=[0xd2c9b2,'bolt'],strap=[0x4a4839,'strap'],timber=[0xbb956e,'timber']
const iron=[0x605a51,'metal'],steel=[0xd5d2ca,'metal'],rim=[0xdbcfbf,'polish']
const black=[0x292724,'metal'],gold=[0xe4ac4c,'polish']

function lathe(b,shape,surface,n=20,start=-PI,length=tau){
 const ring=([r,y,v,gain])=>row(n,u=>[r*sin(start+length*u),y,r*cos(start+length*u),u,v,gain])
 const first=start+length*.18/n
 b.patch(shape.map(ring),surface,[sin(first),0,cos(first)])
}
function placard(b,x,y,z,w,h,m){
 const l=x-w/2,r=x+w/2
 b.quad([l,y-h/2,z],[r,y-h/2,z],[r,y+h/2,z],[l,y+h/2,z],m,front)
}

function canvas(b,north,level){
 const near=level===2,mid=level>=1
 const {patch,rod,box,quad}=b
 const awning=[north?0xe97f40:0x72a395,'canvas']
 const entry=[north?0xee8650:0x81ac9c,'flap']
 const band=[north?0xe9ad75:0xbdcbad,'strap']
 const shade=[0x4e5345,'canvas'],inner=[0x3b3d36,'weave']
 const cx=near?12:mid?4:2,cz=near?12:mid?4:2
 const roof=(s,u,v)=>{
   const sag=sin(v*PI)
   const wave=.031*sin(u*5.8*PI)*sag+.032*sin(12.04*v+.4)*sin(u*PI)
   return [s*u*1.683,2.176-1.28*u-sag*.119-.111*sin(u*PI)+wave,-1.133+v*2.266,u,v]
 }
 box(0,.054,0,3.26,.083,2.168,black)
 for(const s of directions){
   const wall=[s,0,0],x=s*1.627
   const top=row(cz,v=>row(cx,u=>roof(s,u,v)))
   patch(top,awning,[s,.8,0])
   if(mid)patch(top,inner,[-s,-.8,0])
   const panel=row(near?5:1,f=>row(cz,v=>{
     const wave=Math.sin(41*v+f*1.4)*.014*sin(f*PI)
     return [s*(1.622+wave-.041*sin(v*PI)),.079+f*.788,-1.106+v*2.212,v,f,.54+.42*f]
   }))
   patch(panel,shade,wall)
   if(mid)patch(panel,inner,[-s,0,0])
   // A split door pinned open at the eaves. The folds converge at the ties.
   const cloth=(u,t,extra=0)=>{
     const edge=.56+.28*pow(1-t,2)+.23*sin(PI*t)
     const height=2.12-(u*1.626)*.766
     const fold=sin(22*u-.7*t)*.027+sin(10*u+2*t)*.018
     const y=.076+t*(height-.076)
     const innerX=edge*(1-t)+.084*t
     const x=innerX+u*(1.626-innerX)
     return [x*s,y,1.116+fold+.053*(1-u)*sin(PI*t)+extra,u,t,.64+.36*t]
   }
   const drape=row(near?11:mid?4:1,v=>row(near?14:mid?5:1,u=>cloth(u,v)))
   patch(drape,entry,front,s<0)
   if(mid)patch(row(near?10:3,v=>[cloth(0,v,.01),cloth(.075,v,.01)]),band,front)
   quad([0,.078,-1.089],[x,.083,-1.089],[x,.841,-1.089],[0,2.103,-1.089],shade,[0,0,-1])
   quad([0,.078,-1.083],[x,.083,-1.083],[x,.841,-1.083],[0,2.103,-1.083],inner,front)
   if(!mid)continue
   rod([x,.09,-1.113],[x,.09,1.133],.046,strap,6)
   for(const z of [-1.122,1.124]){
     rod([x,.06,z],[x,.919,z],.024,iron,7)
     rod([x,.864,z],[s*2.082,.06,z],.008,band,5,true)
     rod([s*2.082,0,z],[s*2.06,.188,z],.018,steel,5,true)
   }
   const sew=(a,c,r=.024,m=band)=>rod(a.slice(0,3),c.slice(0,3),r,m,near?7:5,true)
   for(let j=1;j<=cx;j++)sew(top[cz][j-1],top[cz][j])
   for(let j=1;j<=cz;j++)sew(top[j-1][cx],top[j][cx],.019,strap)
   for(const z of [-1.11,1.11])rod([x,.901,z],[x,.782,z],.045,steel,7)
   if(near){
     for(let j=1;j<=cx;j++){
       sew(top[0][j-1],top[0][j],.017,band)
       sew(top[cz/2][j-1],top[cz/2][j],.01,strap)
     }
     // Reflector rectangles and brass eyelets along both sides.
     for(const z of [-.79,0,.82]){
       box(x,.33,z,.072,.426,.071,strap)
       box(x,.458,z,.076,.069,.075,band)
       rod([x,.106,z],[x+.045*s,.106,z],.029,gold,9)
     }
     for(const t of [.18,.5,.77]){
       const [x,y,z]=cloth(.03,t)
       rod([x,y,z],[x,y,z+.018],.017,iron,9)
       rod([x,y,z+.018],[x,y,z+.023],.009,steel,8)
     }
     for(const z of [-.84,.85]){
       rod([x,.862,z],[x+s*.22,.037,z-.159],.009,band,5,true)
       rod([x+s*.22,.011,z-.163],[x+s*.21,.117,z-.149],.017,steel,6)
     }
   }
 }
 if(!mid)return
 for(let i=1;i<=cz;i++){
   const a=roof(1,0,(i-1)/cz),c=roof(1,0,i/cz)
   rod(a.slice(0,3),c.slice(0,3),.029,band,7,true)
 }
 rod([0,2.156,.982],[0,2.156,1.34],.036,iron,10)
 // A blanket roll, pillow and worn bedroll inside the opening.
 box(0,.128,0,1.18,.085,1.96,[0x997942,'canvas'])
 rod([-.442,.32,.48],[.442,.32,.48],.154,[0x92945b,'weave'],near?20:9)
 for(const s of directions){
   rod([.31*s,.32,.48],[.251*s,.32,.48],.161,strap,10)
   box(.286*s,.328,.64,.056,.045,.022,steel)
 }
 if(near){
   box(-.02,.226,-.65,.8,.184,.469,[0xd4c9a7,'stitched'],0,.14)
   for(let i=0;i<=4;i++)box(0,.173,-.79+.364*i,1.197,.021,.039,strap)
 }
 // Lantern cage. Hot glass is drawn separately with the coals.
 rod([0,2.173,1.243],[0,1.791,1.243],.008,iron,5)
 for(const y of [1.554,1.752]){
   rod([0,y,1.243],[0,y+.033,1.243],.109,iron,near?19:10)
   rod([0,y+.021,1.243],[0,y+.048,1.243],.086,gold,near?17:9)
 }
 if(near){
   for(let i=0;i<6;i++){
     const x=.09*sin(i*PI/3),z=1.243+.09*cos(i*PI/3)
     rod([x,1.578,z],[x,1.774,z],.005,black,5,true)
   }
   rod([0,1.801,1.243],[0,1.867,1.243],.033,iron,12)
 }
}

function board(b,north,level){
 const {box,rod}=b
 box(-.88,.915,1.401,.114,1.847,.124,timber)
 const head=[north?0xffffff:0xf8ddb0,'timber']
 if(!level){
   box(-.88,1.327,1.469,.743,.845,.093,head)
   return
 }
 for(let j=0;j<4;j++){
   const y=1.024+j*.202
   box(-.88,y,1.481,.74+.017*sin(j*14),.199,.081,head,0,0,.007*sin(j*5))
   if(level===2)for(const s of directions)placard(b,-.88+s*.333,y,1.526,.033,.033,bolt)
 }
 for(const s of directions){
   box(-.88+s*.221,1.636+s*.012,1.568,.157,.046,.002,[0xe8dec8,'noteTape'],0,0,-s*.51)
   if(level===2)rod([-.88+.189*s,1.629,1.57],[-.88+.189*s,1.584,1.583],.004,iron,5)
 }
 box(-.88,.27,1.398,.147,.457,.154,iron)
}
function trunk(b,north,level){
 const {box,rod,at}=b
 const side=[north?0x7c826a:0x7c8160,'metal']
 const top=[north?0x839585:0x9c9d85,'metal']
 const z=.512,x=2.369
 box(x,.246,z,1.052,.454,.69,side)
 box(x,.467,z,1.082,.04,.709,black)
 box(x,.522,z,1.092,.085,.724,top)
 if(level){
   placard(b,x,.261,.864,.502,.184,[0xffffff,'relief'])
   for(const s of directions){
     const u=x+s*.373
     box(u,.29,z,.071,.572,.731,strap)
     box(u,.439,.894,.093,.167,.019,steel)
     box(u,.442,.91,.049,.077,.007,iron)
     box(u,.473,.917,.085,.033,.008,rim)
     box(x+s*.497,.071,z,.09,.082,.715,black)
     if(level===2){
       for(const q of directions){
         box(x+s*.514,.26,z+q*.337,.046,.34,.04,iron)
         for(const y of [.133,.39])placard(b,x+s*.509,y,.879,.025,.025,bolt)
         box(u,.526,z+q*.277,.126,.102,.102,iron)
         box(x+s*.537,.296,z+q*.123,.023,.092,.062,steel)
       }
       rod([x+s*.548,.257,z-.143],[x+s*.548,.257,z+.143],.018,black,8)
       for(let i=0;i<4;i++)box(x+s*.24,.291,z-.35,.07,.224,.041,side)
     }
   }
 }
 if(north){
   // The transmitter and its wire echo the note on the north tent.
   at(x+.124,.574,z+.018,-.236,()=>{
     box(0,.136,0,.564,.271,.204,black)
     placard(b,0,.154,.104,.512,.175,[0xffffff,'transceiver'])
     if(level){
       rod([-.217,.276,-.016],[-.489,.898,-.043],.009,steel,6)
       for(const s of directions){
         box(.216*s,.312,0,.029,.152,.049,iron)
         rod([.189*s,.271,0],[.189*s,.294,0],.036,iron,9)
       }
       box(0,.381,0,.446,.034,.059,iron)
     }
   })
 }else{
   // Unfastened, rounded canvas medical bag with side pockets.
   at(x+.111,.574,z+.025,.21,()=>{
     const red=[0xc23723,'weave'],dark=[0x88241d,'weave']
     const xs=[-.262,-.227,.213,.249],widths=[.72,1,1,.69]
     const rings=[[.003,.131],[.036,.161],[.262,.162],[.31,.128],[.327,.052]]
     for(const s of directions){
       b.patch(rings.map(([h,d],i)=>xs.map((u,j)=>[u,h*(.877+widths[j]*.11),d*s*widths[j],j/3,i/4])),red,[0,0,s])
       box(.236*s,.117,.02,.114,.22,.243,dark)
       if(level){
         box(s*.201,.156,0,.03,.311,.332,strap)
         box(s*.201,.123,.17,.041,.076,.017,steel)
         rod([s*.117,.278,.02],[s*.092,.391,.02],.018,strap,7)
       }
     }
     box(0,.156,0,.435,.313,.301,dark)
     box(0,.32,0,.431,.023,.098,[0x927964,'zip'])
     placard(b,0,.16,.168,.258,.155,[0xfcf6e1,'kit'])
     if(level){
       rod([-.083,.391,.02],[.083,.391,.02],.021,strap,8)
       for(const s of directions)box(.259*s,.221,.007,.091,.019,.227,red)
       box(-.173,.335,0,.017,.015,.043,steel)
     }
   })
 }
 if(!level)return
 // Open tins with a rolled rim. Lay two on their sides, away from the guy wire.
 for(const [x,z,a,down] of [[2.328,1.248,-.271],[2.563,1.119,.58],[2.391,1.079,.286],[2.791,1.39,-.76,1],[2.31,1.511,.42,1]]){
   at(x,down?.069:.003,z,a,()=>{
     lathe(b,[[.066,0,.02,.71],[.066,.172,.98,1]],[0xfff8ed,'tin'],level===2?14:8)
     rod([0,.144,0],[0,.159,0],.065,black,8)
     if(level===2){
       for(const h of [.003,.165])rod([0,h,0],[0,h+.008,0],.069,steel,13,true)
       rod([0,.001,0],[0,.007,0],.067,steel,10)
     }
   },0,down?1.571:0)
 }
}
function drum(b,level){
 const {at,rod,box,fan}=b
 const n=level===2?28:level?16:9
 at(-2.36,0,1.42,-.01,()=>{
   const ribs=[.033,.285,.585,.854]
   lathe(b,[[.304,.012,0,.65],[.31,.866,1,1.32]],[0xfadac0,'barrel'],n)
   if(!level)return
   for(const h of ribs){
     lathe(b,[[.305,h-.027,0],[.329,h-.012,.27],[.331,h+.009,.55],[.308,h+.022,1]],iron,n)
   }
   const rim=row(n-1,(_,i)=>[.298*sin(tau*i/n),.824,.298*cos(tau*i/n)])
   fan([0,.851,0],rim,[0xe99466,'crackle'],up)
   for(let i=0;i<13;i++){
     const a=6.28*i/13,r=.158+.049*cos(i*5)
     box(sin(a)*r,.856+.03*cos(i*12.47),r*cos(a),.16,.062,.077,[i%3===0?0xffb175:0x954430,'crackle'],a,12*a,.141)
   }
   if(level===2){
     for(let i=0;i<13;i++){
       const a=6.28*i/13
       rod([.295*sin(a),.127,.295*cos(a)],[.313*sin(a),.127,.313*cos(a)],.014,black,8)
     }
   }
 })
}
export function campModel(north,level){
 const b=shapes(shelter,{shade(x,y,z,n){
   const ambient=.59+.45*min(1,max(0,y*3.59))+.089*n.y
   return ambient*(abs(x)<1.625&&z<1.04&&y<.92?.62:1)
 }})
 canvas(b,north,level);board(b,north,level);trunk(b,north,level);drum(b,level)
 return b.build()
}
