import {motor,trade} from './street-tiles'
import {shapes} from './prop-shapes'

const {PI,sin,cos}=Math
const paint=[0xeee8d7,'paint',.123],white=[0xeceae1,'white',.165],glass=[0xcbd6d8,'side',.52]
const steel=[0xbfc5c2,'chrome',.34],iron=[0x858984,'alloy',.128],rubber=[0x20262b,'white',.021]
const black=[0x111516,'white'],up=[0,1,0],face=[0,0,1],back=[0,0,-1]
const lamp=[0xf35e1f,'rack',.29],red=[0xda2216,'tail',.24,.09],beam=[0xcdd6d1,'beam',.31]
const decal=name=>[0xffffff,name]

// A common short wheelbase van platform. The rescue body has a raised cap,
// medical bays, split rear doors and a bank of emergency lights. The utility
// body carries a roof ladder, ladder stops, hazard beacons and tool locker.
export function van(service,lod,wheel){
 const b=shapes(motor,{metal:true,shade:(x,y,z,n)=>(.61+.45*Math.min(1,y*1.32))*(1+Math.min(0,n.y)*.39)})
 const {patch,quad,box,rod}=b,near=lod===2,detail=lod>0
 const band=service?[0xe6a126,'white',.13]:[0xc13925,'white',.131]
 const rear=-2.273,split=.371,nose=2.273
 const roof=service?2.166:2.445
 const flasher=service?[0xffa93c,'rack',.16,.51]:[0xff2520,'rack',.22,-1]
 const blue=service?flasher:[0x384aff,'rack',.22,-2]
 const head=(x,y,z,w,h,d,k=1,m=decal('plate'))=>{
   const a=x-w/2,c=x+w/2,h0=y-h/2,h1=y+h/2
   quad([a,h0,z+d*k],[c,h0,z+d*k],[c,h1,z+d*k],[a,h1,z+d*k],m,k>0?face:back,k<0)
 }
 box(0,.389,-.056,1.499,.266,4.289,black)
 box(0,1.004,-.732,1.841,.643,2.989,[0x6a675c,'white'])
 for(const s of [-1,1]){
   const normal=[s,0,0]
   const side=(a,h,d,H,m,x=.961)=>quad([x*s,h,a],[x*s,h,d],[x*s,H,d],[x*s,H,a],m,normal,s>0)
   const strip=(x,y,z0,z1,w,h,m)=>box(x*s,y,(z0+z1)/2,w,h,z1-z0,m)
   if(detail){
     for(const q of [-1,1]){
       const a=q*1.436
       const steps=near?14:7
       const arc=Array.from({length:steps+1},(_,i)=>[a-.418*cos(i*PI/steps),.367+.418*sin(i*PI/steps)])
       patch([0,1].map(top=>arc.map(([z,y])=>[s*.957,top?1.041:y,z])),paint,normal)
       const ends=[[a-.418,.238],...arc,[a+.418,.238]]
       patch([.748,.96].map(x=>ends.map(([z,y])=>[x*s,y,z])),black,[0,0,1])
       if(near){
         patch([0,1].map(f=>ends.map(([z,y])=>[s*(f?.967:.975),y+Math.max(0,y-.367)*.065*f,z+(z-a)*.065*f])),rubber,normal)
       }
     }
     for(const [a,c] of [[rear,-1.854],[-1.018,1.018],[1.854,nose]]){
       side(a,.238,c,1.041,paint,.957)
       side(a,.255,c,.389,rubber)
     }
   }else side(rear,.238,nose,1.041,paint,.934)
   wheel(b,s,-1.436,lod,true,true,false);wheel(b,s,1.436,lod,true,true,false)
   // The cab tapers to the hood independently of the high rear box.
   side(rear,1.009,split,roof-.09,white)
   side(rear,.832,nose,1.017,band,.966)
   side(split,1.016,1.672,1.194,white,.954)
   side(1.651,1.01,nose,1.119,paint,.954)
   const p=(x,y,z)=>[x*s,y,z]
   quad(p(.954,1.191,split),p(.954,1.191,1.695),p(.832,1.959,1.165),p(.832,1.959,split),glass,normal,s>0)
   quad(p(.969,1.182,split),p(.969,1.182,.491),p(.853,1.961,.504),p(.853,1.961,split),white,normal)
   quad(p(.963,1.18,1.583),p(.963,1.18,1.713),p(.847,1.956,1.174),p(.837,1.956,1.086),white,normal)
   quad(p(.961,roof-.09,rear),p(.961,roof-.09,split),p(.863,roof,split),p(.863,roof,rear),white,normal)
   quad(p(.961,roof-.09,split),p(.838,1.958,1.163),p(.836,2.036,1.158),p(.863,roof,split),white,normal)
   quad(p(.961,1.953,split),p(.838,1.958,1.163),p(.961,roof-.09,split),p(.961,roof-.091,split-.018),white,normal)
   if(!detail)continue
   strip(.962,1.168,split,1.679,.038,.024,rubber)
   strip(.979,roof-.107,rear,split,.037,.047,steel)
   strip(.963,.276,-.949,.969,.087,.065,rubber)
   for(const z of [-2.189,.242,.386,1.606]){
     const inside=z>.411
     side(z,inside?.755:.33,z+.014,inside?1.15:z<-1?roof-.131:1.194,rubber,.972)
   }
   for(const z of [.598,-.827,-1.739])strip(.982,z>0?1.078:.729,z-.077,z+.071,.055,.043,rubber)
   // Marker lights and a broad, angular mirror.
   for(const z of [-2.073,.146]){
     const c=service?flasher:z>0?blue:flasher
     strip(.983,roof-.221,z-.121,z+.122,.046,.104,rubber)
     strip(1.012,roof-.221,z-.104,z+.104,.02,.087,c)
   }
   rod(p(.927,1.294,1.338),p(1.156,1.294,1.32),.024,iron,5)
   box(s*1.114,1.448,1.313,.19,.292,.098,rubber,0,s*.194)
   if(!near)continue
   box(s*1.11,1.449,1.262,.155,.254,.013,[0xa3b7bd,'side',.74],0,s*.194)
   rod(p(.93,1.175,1.443),p(1.127,1.311,1.365),.016,steel)
   rod(p(.95,1.209,1.565),p(.841,1.955,1.082),.014,rubber)
   rod(p(.936,1.192,1.26),p(.828,1.958,.987),.015,black)
   for(const z of [-.592,.246]){
     side(z,.33,z+.014,.829,rubber,.969)
   }
   for(const z of [-.491,-.346])strip(.985,.593,z-.06,z+.062,.035,.061,steel)
   for(let j=0;j<6;j++)strip(.977,.403+.04*j,-.858,-.669,.015,.017,rubber)
   for(const z of [-2.151,-1.845,-1.273,-.734,-.148,.203])box(.979*s,1.094,z,.012,.024,.024,iron)
   for(const z of [-2.103,1.984]){
     strip(.967,.44,z-.064,z+.065,.033,.068,z<0?red:lamp)
   }
   box(s*.898,1.941,.777,.075,.046,.827,white)
   rod(p(.577,1.24,1.698),p(.372,1.286,1.65),.012,rubber)
   rod(p(.157,1.306,1.636),p(.801,1.261,1.685),.014,black)
 }
 quad([-.874,1.103,1.723],[.874,1.103,1.723],[.874,1.226,1.683],[-.874,1.226,1.683],rubber,face)
 const windshield=near?[0,.38,.79,1]:[0,1]
 patch(windshield.map(t=>[-1,-.55,0,.55,1].map(x=>[x*(.961-.121*t),1.147+.811*t,1.713-.544*t+.033*(1-x*x)])),[0xc3cfcf,service?'wind':'cracked',.52],face)
 quad([-.95,1.118,nose],[.95,1.118,nose],[.95,1.172,1.677],[-.95,1.172,1.677],paint,up)
 quad([-.961,1.936,1.178],[.961,1.936,1.178],[.862,2.036,1.175],[-.862,2.036,1.175],paint,face)
 quad([-.862,2.036,1.175],[.862,2.036,1.175],[.867,roof,split],[-.867,roof,split],white,up)
 quad([-.865,roof,split],[.865,roof,split],[.865,roof,rear],[-.865,roof,rear],paint,up)
 box(0,.684,2.203,1.914,.862,.163,white)
 box(0,.389,2.294,1.988,.199,.173,steel)
 head(0,.941,2.286,1.868,.164,0,1,band)
 head(0,.783,2.292,1.022,.461,0,1,steel)
 head(0,.783,2.298,.952,.406,0,1,[0xbbbbb3,'grille',.04])
 for(const s of [-1,1]){
   head(s*.713,.769,2.301,.409,.428,0,1,rubber)
   head(s*.719,.814,2.304,.345,.223,0,1,beam)
   head(s*.719,.619,2.304,.345,.088,0,1,lamp)
 }
 // Split rear doors, step, reverse lamps and chevrons.
 box(0,1.289,-2.246,1.919,roof-.236,.124,white)
 box(0,.335,-2.283,1.974,.166,.217,rubber)
 head(0,.923,-2.311,1.912,.186,0,-1,band)
 for(const s of [-1,1]){
   head(s*.389,1.503,rear,.657,.626,.044,-1,black)
   head(s*.389,1.503,rear,.596,.564,.051,-1,glass)
   head(s*.849,.84,rear,.116,.392,.046,-1,red)
 }
 if(detail){
   for(let i=-2;i<=2;i++)box(0,.777+.074*i,2.313,.971,.021,.033,steel)
   box(0,.751,2.331,.161,.133,.031,band)
   box(0,.751,2.358,.095,.035,.032,metallic)
   for(const s of [-1,1]){
     box(s*.716,.765,2.306,.012,.403,.024,iron)
     box(s*.805,.373,2.368,.205,.214,.12,rubber)
     box(s*.829,.841,-2.313,.142,.441,.041,rubber)
     for(let j=0;j<3;j++)box(s*.831,.713+.136*j,-2.345,.11,.118,.023,[red,beam,lamp][j])
     box(s*.749,1.181,-2.314,.021,1.541,.018,black)
     box(.106*s,1.121,-2.352,.134,.029,.074,iron)
     for(const h of [.657,1.789])box(s*.756,h,-2.349,.103,.044,.081,metallic)
   }
   box(0,1.199,-2.32,.019,1.58,.022,rubber)
   box(0,1.982,-2.315,1.509,.023,.026,iron)
   box(0,.419,-2.396,1.161,.073,.096,iron)
   for(const s of [1,-1])head(0,.39,2.395*s,.362,.173,.001,s,[0xe1d4b8,service?'works':'rescue'])
   if(near){
     for(const s of [-1,1]){
       const x=.691*s
       box(x,1.118,1.957,.015,.014,.56,iron,-.097)
       for(let j=0;j<6;j++)box(.684*s,.286+j*.013,2.289,.205,.009,.068,rubber)
     }
     rod([.716,2.037,.67],[.722,2.673,.41],.009,black)
   }
 }
 if(service){
   for(const s of [-1,1])box(s*.299,2.329,-.47,.057,.092,3.385,band)
   for(const z of [.248,-1.807]){
     box(0,2.238,z,1.658,.094,.076,steel)
     for(const s of [-1,1])box(s*.676,2.18,z,.135,.057,.197,rubber)
   }
   if(detail)for(let i=0;i<11;i++)box(0,2.331,1.059-i*.295,.601,.039,.051,metallic)
   box(-.532,2.261,-.751,.376,.21,2.136,iron)
   if(detail){
     box(-.534,2.368,-.761,.391,.046,2.158,rubber)
     for(const a of [-1.4,.104])box(-.532,2.28,a,.41,.24,.078,black)
   }
   rod([.596,2.176,.244],[.596,2.389,.244],.092,flasher,10)
 }else{
   box(0,2.119,.811,1.686,.17,.256,rubber)
   for(const s of [-1,1]){
     box(.416*s,2.156,.925,.789,.137,.132,s>0?flasher:blue)
     box(.715*s,roof-.318,-2.324,.295,.13,.043,s>0?blue:flasher)
     if(near){
       for(let i=0;i<4;i++)box(s*(.119+.196*i),2.156,1.001,.161,.109,.026,s>0?flasher:blue)
       box(.433*s,roof+.047,-.594,.276,.104,.82,white)
       box(.433*s,roof+.109,-.594,.279,.024,.842,[0xaeaaa3,'grille'])
     }
   }
 }
 return b.build()
}

const metallic=[0xb4b7b6,'alloy',.17]

export function vanGraphics(service){
 const b=shapes(trade)
 for(const s of [-1,1]){
   const panel=(x,h,z,w,H,key)=>{
     const a=z-w*.5,c=z+w*.5,y=h+H*.5,q=h-H*.5
     b.quad([x*s,q,a],[x*s,q,c],[x*s,y,c],[x*s,y,a],decal(key),[s,0,0],s===1)
   }
   panel(.971,1.265,-.972,2.489,.959,service?'service':'ambulance')
   panel(.977,.794,.733,.561,.711,service?'electric':'aid')
 }
 function plate(z,y,w,h,cell){
   const X=w/2,q=y-h*.5,k=y+h*.5
   b.quad([-X,q,z],[X,q,z],[X,k,z],[-X,k,z],decal(cell),z<0?back:face,z<0)
 }
 plate(-2.355,service?1.935:2.123,1.04,.19,service?'county':'medic')
 plate(-2.356,.615,1.363,.181,'brake')
 if(!service){
   b.quad([-.602,1.131,2.181],[.602,1.131,2.181],[.602,1.169,1.792],[-.602,1.169,1.792],decal('medic'),up)
   plate(-2.359,1.501,.375,.381,'plus')
 }
 return b.build()
}
