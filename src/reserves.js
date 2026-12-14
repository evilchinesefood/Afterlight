import {shapes} from './prop-shapes'

// The emergency reserve and fuel share the municipal equipment sheet with
// the substations. Cell 14 is driven by the existing power indicator.
const sheet={width:1024,height:1024}
for(let i=0;i<16;i++)sheet['p'+i]=[(i%4)*256+5,(i>>2)*256+5,246,246]
const paint=(id,tint=0xffffff)=>[tint,'p'+id]
const steel=paint(3),iron=paint(1),black=paint(0),rail=paint(1,0x908885)
const label=paint(11),amber=paint(2),gold=paint(3,0xffbc53),lit=paint(14)
const up=[0,1,0]
function kit(){
 const b=shapes(sheet,{shade:(x,y,z,n)=>.593+.436*Math.min(1,y*4)+n.y*.143})
 function sign(x,y,z,w,h,tile,s=1){
   const a=x-w/2,c=x+w/2,p=y-h/2,q=y+h/2
   b.quad([a,p,z],[c,p,z],[c,q,z],[a,q,z],tile,[0,0,s],s<0)
 }
 function pan(w,d,y,H,r,m,open=false){
   const rib=(x,k,a)=>[
     [-x+r,a,k],[x-r,a,k],[x,a,k-r],[x,a,-k+r],[x-r,a,-k],[-x+r,a,-k],[-x,a,-k+r],[-x,a,k-r]
   ]
   const h=Math.min(r*.521,H*.3)
   const rows=[rib(w*.5-h,d*.5-h,y),rib(w*.5,d*.5,y+h),rib(w*.5,d*.5,y+H-h),rib(w*.5-h,d*.5-h,y+H)]
   for(let i=0;i<8;i++){
     const j=(i+1)%8
     const ext=rows[1]
     const normal=[ext[i][0]+ext[j][0],0,ext[i][2]+ext[j][2]]
     b.patch(rows.map((row,n)=>[i,j].map((i,u)=>[...row[i],u,[0,.07,.92,1][n]])),m,normal)
   }
   if(!open)b.fan([0,y+H,0],rows[3].map(p=>[...p,.5+p[0]/w,.5-p[2]/d]),m,up)
 }
 return {...b,sign,pan}
}
export function reserve(near,opened){
 const b=kit(),{pan,box,at,rod,sign,quad}=b
 const navy=paint(1,0x80acc9)
 if(near){
   pan(1.143,.728,.031,.512,.053,navy,true)
   pan(1.165,.748,.024,.082,.035,black)
 }else if(!opened)box(0,.27,0,1.134,.542,.697,navy)
 if(opened){
   // A lined, hollow tray remains in the world. The lock, handle and
   // warning light move out of the way with the lid.
   box(0,.117,0,1.112,.091,.682,black)
   for(const s of [-1,1]){
     box(0,.322,.333*s,1.08,.448,.056,rail)
     box(.544*s,.322,0,.056,.448,.638,rail)
   }
   if(near){
     for(let i=-3;i<=3;i++)box(i*.144,.174,0,.094,.021,.559,rail)
     box(-.188,.297,0,.045,.269,.599,black)
     box(.398,.297,0,.045,.269,.599,black)
   }
 }
 for(const s of [-1,1]){
   box(.385*s,.281,0,.072,.508,.768,amber)
   box(.546*s,.536,0,.087,.075,.711,iron)
   box(0,.537,.347*s,1.12,.063,.066,black)
   sign(0,.305,.37*s,.374,.338,label,s)
   if(near){
     for(const v of [-1,1]){
       const x=s*.511,z=v*.332
       box(x,.085,z,.128,.155,.107,iron)
       box(.383*s,.126,.39*v,.101,.093,.019,steel)
       box(.552*s,.323,.301*v,.044,.477,.065,black)
       sign(s*.221,.178,.37*v,.073,.079,paint(13),v)
       for(const h of [.14,.446])rod([x,h,z],[x,h,.376*v],.016,steel,7)
     }
     at(.572*s,.317,0,Math.PI/2*s,()=>{
       box(0,0,0,.284,.163,.024,black)
       for(const u of [-1,1])box(.12*u,-.021,.041,.025,.116,.07,steel)
       rod([-.112,-.074,.074],[.117,-.074,.074],.023,iron,8)
     })
   }
 }
 at(0,.565,-.374,0,()=>{
   at(0,0,.374,0,()=>{
     if(near)pan(1.194,.765,0,.137,.043,navy)
     else box(0,.064,0,1.181,.127,.755,navy)
     box(0,.019,0,1.171,.033,.74,rail)
     for(const s of [-1,1]){
       box(.385*s,.084,0,.08,.165,.784,amber)
       box(.385*s,.034,.408,.12,.131,.049,steel)
       box(.385*s,.031,.441,.077,.077,.032,black)
       if(near){
         box(.385*s,.013,.46,.039,.079,.014,gold)
         for(const u of [-1,1]){
           box(.543*s,.112,.302*u,.108,.087,.137,iron)
           box(.543*s,.175,.302*u,.071,.019,.067,rail)
         }
         for(const v of [-.262,-.18,.18,.262])box(0,.142,v,.631,.038,.029,iron)
       }
       sign(0,.088,.385*s,.684,.068,paint(9),s)
       if(!opened)box(0,.159,.295*s,.296,.03,.029,lit)
     }
     quad([-.253,.142,.134],[.253,.142,.134],[.253,.142,-.134],[-.253,.142,-.134],paint(13),up)
     if(opened){
       box(0,-.018,0,1.08,.088,.659,black)
       for(let i=-2;i<=2;i++)box(i*.18,-.059,0,.116,.034,.499,rail)
     }else{
       for(const s of [-1,1])box(s*.097,-.011,.4,.033,.073,.063,iron)
       box(0,-.041,.428,.221,.034,.027,black)
     }
   })
 },opened?-1.826:0)
 return b.build()
}

export function fuelCan(near){
 const b=kit(),{pan,box,at,sign,rod}=b
 if(near){
   pan(.439,.251,.029,.501,.042,amber)
   pan(.449,.26,.003,.049,.021,black)
   pan(.445,.259,.491,.055,.023,amber)
 }else box(0,.264,0,.431,.523,.237,amber)
 for(const s of [-1,1]){
   box(.119*s,.577,0,.056,.123,.116,amber,s*.03,0,.512*s)
   rod([-.113,.623,s*.039],[.154,.623,s*.039],.024,amber,7)
   sign(0,.273,.146*s,.211,.283,paint(10),s)
   box(0,.463,s*.132,.142,.018,.018,lit)
   if(near){
     for(const t of [-1,1])rod([t*.171,.089,.121*s],[-.16*t,.469,.121*s],.013,paint(2,0xdeccaa),6,true)
     box(0,.269,.135*s,.231,.303,.016,black)
     box(.213*s,.273,0,.022,.41,.027,amber)
     rod([s*.041,.541,.046],[s*.133,.606,.043],.016,amber)
   }
 }
 at(-.184,.533,0,0,()=>{
   rod([0,-.017,0],[0,.064,0],.046,black,9)
   rod([0,.042,0],[0,.086,0],.057,rail,9)
   if(near){
     for(let i=0;i<12;i++){
       const a=i*Math.PI/6
       box(.056*Math.cos(a),.066,.056*Math.sin(a),.013,.035,.013,iron)
     }
     box(.046,.091,0,.119,.014,.025,steel)
     rod([.096,.087,0],[.109,.026,0],.009,steel)
   }
 },0,.713)
 return b.build()
}
