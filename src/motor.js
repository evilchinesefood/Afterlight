import * as T from 'three'
import {scenery} from './scenery'
import {shopSurface} from './shops'
import {van,vanGraphics} from './vans'
import {motor} from './street-tiles'
import {shapes,surfaceMap} from './prop-shapes'

const {PI,cos,sin,abs,min,max}=Math
const mix=(a,b,t)=>a+(b-a)*t
const steps=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const white=0xffffff,black=[0x161b1f,'white',.015],recess=[0x08090a,'white']
const resin=[0x302e29,'trim',.06],metal=[0xc7c3b7,'chrome',.42]
const rubber=[0x212327,'white',.03],satin=[0x888986,'alloy',.14]
const up=[0,1,0],front=[0,0,1],back=[0,0,-1]

// The reflection strip is painted into the unused foot of the car atlas.
// A view-dependent sky and one clipped sun reflection bring out the panel
// curvature. No environment capture, scene traversal or extra sampler.
function coachwork(ctx){
 const material=new T.MeshLambertMaterial({map:surfaceMap('motor'),vertexColors:true})
 material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,ctx.streetUniforms)
   const header='varying vec2 coating; varying vec3 surfacePos;\n'
   shader.vertexShader='attribute vec2 finish;\n'+header+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     coating=finish;
     surfacePos=(modelMatrix*vec4(transformed,1.)).xyz;
   `)
   shader.fragmentShader=header+`
    uniform float streetTime,moisture,duskLight,darkness,stormFlash;
    uniform vec3 mirrorBeam;
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(coating.x>.0){
       vec3 incident=normalize(surfacePos-cameraPosition);
       vec3 N=inverseTransformDirection(normal,viewMatrix);
       vec3 R=reflect(incident,N);
       float grazing=1.-clamp(-dot(incident,N),0.,1.);
       float strength=coating.x*(.46+grazing*grazing*.82+moisture*.32);
       // Transmitted light, dust and old film mute the reflections on
       // the windows. Keep the headrests and impact cracks readable.
       strength*=1.-.62*smoothstep(.42,.52,coating.x);
       float x=atan(R.z,R.x+1.e-6)*.159155+.5;
       float h=clamp(.18+R.y*.97,.0,1.);
       vec3 panes=textureLod(map,vec2(.006+x*.988,.006+h*.113),clamp(2.7-coating.x*4.,.55,2.5)).rgb;
       vec3 daylight=mix(vec3(1.03,1.10,1.18),vec3(1.95,1.17,.74),duskLight);
       vec3 sky=mix(vec3(.27,.48,.69),vec3(.34,.29,.31),duskLight);
       vec3 environment=mix(panes*daylight,sky,smoothstep(.58,.97,h));
       environment*=smoothstep(-.24,.07,R.y)*(.95-.90*darkness+stormFlash*.6);
       float highlight=max(.0,dot(R,mirrorBeam));
       vec3 sun=vec3(1.,.76,.52)*pow(highlight,140.)*1.9*(1.-darkness);
       outgoingLight+=(environment+sun)*strength;
     }
     if(coating.y!=0.){
       float light=coating.y;
       if(light<0.)light=.48+2.85*smoothstep(-.05,.68,sin(streetTime*6.28+step(1.5,-light)*3.14));
       outgoingLight+=diffuseColor.rgb*light;
     }
     #include <opaque_fragment>
   `)
 }
 return material
}

// Concentric, dished wheel sections around the local X axle. The same
// tire and hub art make the flat distance wheels read like the raised lips,
// tire shoulders, deep barrel and individual lugs on the close wheels.
function wheel(b,s,z,lod,patrol,utility,burnt){
 const {patch,fan,rod}=b
 const near=lod===2,detail=lod>0
 const n=near?28:detail?12:8,r=utility?.364:.34,y=r-.003
 const normal=[s,0,0],axis=.958
 function point(a,radius,depth,u,v){
   return [s*(axis+depth),y+sin(a)*radius,z+cos(a)*radius,u,v]
 }
 const sideWall=[burnt?0x62534e:0xe4e5ea,'tire',.026]
 const disc=(depth,radius,mat)=>fan([s*(axis+depth),y,z],Array.from({length:n},(_,i)=>point(i*2*PI/n,radius,depth)),mat,normal)
 const hub=patrol||utility?'hub':'spoke'
 if(!near){
   if(detail)patch([-.198,-.025].map(d=>steps(n,u=>point(u*PI*2,r,d,u,d===-.198?0:1))),[0x444343,'tread'],[0,0,1])
   disc(-.017,r,sideWall);disc(-.013,r*.621,[burnt?0x60574d:white,hub,.22])
   return
 }
 const ring=(profile,style,face=normal)=>patch(profile.map(([d,rad,v])=>steps(n,u=>{
   const a=u*PI*2
   const gain=rad/r
   return point(a,rad,d,v==null?.5+.5*cos(a)*gain:u,v??.5+.5*sin(a)*gain)
 })),style,face)
 // Tread, bead, sidewall and a darker inner sidewall.
 ring([[-.227,r-.025,0],[-.202,r,.106],[-.041,r,.894],[-.022,r-.014,1]],[0x34363a,'tread',.01],[0,0,1])
 ring([[-.022,r-.014],[-.007,r*.914],[0,r*.762],[-.016,r*.60]],sideWall)
 disc(-.224,r-.019,black)
 const lip=burnt?resin:metal
 const inner=r*.585
 ring([[-.016,r*.628],[-.006,inner],[-.016,inner-.008],[-.057,inner-.015]],lip)
 disc(-.06,inner,[burnt?0x71584a:white,patrol||utility?'hub':'rotor',.09])
 if(!patrol&&!utility){
   for(let i=0;i<5;i++){
     const a=i*PI*.4+.337
     const p=(rad,da,d)=>point(a+da,rad,d)
     patch([.056,inner-.009].map(rad=>[-1,-.71,0,.71,1].map((q,j)=>p(rad,q*(rad===.056?.52:.179),[-.038,-.02,-.015,-.022,-.044][j]))),[0xbec3c0,'alloy',.21],normal)
   }
 }
 rod([s*.907,y,z],[s*.958,y,z],.077,lip,12)
 disc(.002,.054,[burnt?0x53473f:0xe4e7dd,'hub',.17])
 for(let i=0;i<5;i++){
   const a=i*PI*.4+.22
   rod(point(a,.061,-.005),point(a,.061,.006),.011,burnt?resin:satin,6)
 }
}

function carMesh(style,lod){
 const {pow}=Math
 const b=shapes(motor,{metal:true,shade:(x,y,z,n)=>{
   const low=min(1,max(0,y*1.79))
   const ao=1-.41*max(0,1-abs(abs(z)-1.427)*1.92)*max(0,1-(y-.3)*2.1)
   return (.47+.58*low)*max(.52,ao)*(1-.31*max(0,-n.y))
 }})
 const {patch,quad,box,rod,fan}=b
 const close=lod===2,detail=lod>0
 const coupe=style==='fastback'
 const patrol=style==='police',taxi=style==='taxi',wreck=style==='wreck',estate=style==='wagon',suv=estate||wreck
 const paint=wreck?[0x975643,'char',.034]:patrol?[0x294360,'white',.165]:taxi?[0xffac36,'paint',.155]:[white,'white',.155,0,1]
 const side=wreck?[0x7b5648,'char',.02]:[white,patrol?'police':taxi?'taxi':estate?'wood':'doors',.103,0,style==='sedan'||coupe?1:0]
 const roofPaint=patrol?[0xe2e3dc,'white',.16]:paint
 const ivory=[0xece5c9,'paint',.11]
 const trim=wreck?resin:taxi?black:metal
 const line=wreck?resin:rubber
 const sideGlass=wreck?[0x3c3631,'char',.053]:[0xcad6d4,'side',.53]
 const dim=[0x877b65,'alloy',.071]
 const roof=suv?1.745:coupe?1.357:1.466
 const backPost=suv?-2.04:coupe?-1.966:-1.565,frontPost=suv?1.053:coupe?.704:1.014
 const aft=suv?-1.883:coupe?-.847:-.844,fore=suv?.475:coupe?-.192:.35
 const belt=suv?1.097:coupe?.957:.977
 const end=2.278,axle=1.436,well=suv?.418:.392,hubY=suv?.37:.345
 const low=suv?.263:.227
 const inner=axle-well,outer=axle+well
 const width=z=>.97-.028*pow(z/end,2)-.105*pow(z/end,10)
 const height=z=>belt+(coupe&&z<0?.087:-.032)*pow(z/end,2)-(z>0?(suv?.038:coupe?.133:.109):.028)*pow(z/end,4)
 const lip=z=>width(z)-(suv?.056:.08)
 const top=(t,z)=>[t*lip(z),height(z)+.055*(1-t*t),z]
 const xs=detail?close?[-1,-.924,-.808,-.72,-.46,0,.46,.72,.808,.924,1]:[-1,-.8,0,.8,1]:[-1,0,1]
 // Quarter panels are cut around actual wheel arches. The two edges of
 // the opening are vertically straight below the springline of the arch.
 const arch=(ax)=>steps(close?14:6,t=>[ax*axle-cos(PI*t)*well,hubY+well*sin(PI*t)])
 for(const s of [-1,1]){
   const face=[s,0,0]
   function panel(columns,mat,door=false){
     const rows=close?[[0,-.049,.58],[.083,.002,.78],[.192,.006,1],[.68,.002,1],[.825,.0,1],[.88,-.005,1.12],[.94,-.039,1.14],[1,-.08,.94]]:
       detail?[[0,-.036,.62],[.43,.002,.96],[.866,0,1.08],[1,-.08,.95]]:[[0,-.034,.71],[1,-.07,1.17]]
     const a=columns[0][0],span=columns.at(-1)[0]-a
     patch(rows.map(([f,off,shade])=>columns.map(([z,y])=>{
       const d=f===1?lip(z):width(z)+off*(door?1:min(1,(height(z)-y)*1.36))
       return [s*d,mix(y,height(z),f),z,(z-a)/span,f,shade]
     })),mat,face,s===1)
   }
   panel((detail?[-inner,-.9,-.475,-.123,.202,.631,inner]:[-inner,inner]).map(z=>[z,low]),side,true)
   for(const ax of [-1,1]){
     const fenderPaint=patrol?[0x2d4964,'paint',.14]:paint
     const a=ax*axle
     if(!detail){
       panel([[ax*inner,low],[ax*end,low]],paint)
     }else{
       const arc=arch(ax)
       panel(arc,fenderPaint)
       panel((close?[outer,1.977,2.098,2.206,end]:[outer,2.073,end]).map(k=>[k*ax,low]),paint)
       const edge=[[a-well,low],...arc,[a+well,low]]
       // Return the lip into the dark wheel well. Separate inner skirt
       // behind each arch avoids a see-through crescent at ankle height.
       patch([.008,-.239].map(q=>edge.map(([z,y])=>[s*(width(z)+q),y,z])),recess,[0,0,1])
       if(close){
         fan([s*.724,hubY,a],edge.map(([z,y])=>[s*.724,y,z]),black,face)
         patch([-.014,.009,.024].map((th,j)=>edge.map(([z,y])=>{
           const t=y<hubY?0:(y-hubY)/well
           return [s*(width(z)+(j===1?.012:j===0?.002:.005)),y+t*th,z+th*(z-a)/well]
         })),suv?black:paint,face)
       }
     }
     wheel(b,s,a,lod,patrol,suv,wreck)
   }
   if(detail){
     box(s*.942,low+.027,0,.054,.084,inner*1.99,resin)
     const run=(zs,h,inc,color,w=.01)=>patch([0,w].map(d=>zs.map(z=>[s*(width(z)+inc),h+d,z])),color,face)
     run([-inner,-.44,.43,inner],low+.157,.011,trim,.015)
     if(coupe){
       run([-inner,-.45,.194,inner],low+.178,.012,ivory,.072)
       run([-inner,-.45,.194,inner],low+.266,.012,ivory,.011)
       if(close)for(let j=0;j<3;j++)box(.982*s,.614,.729+j*.079,.026,.131,.043,resin,-.279)
     }
     for(const s of [-1,1]){
       const body=[.94,1.14,1.38,1.74,1.861].map(z=>z*s)
       run(body,belt-.111,.009,line,.014)
     }
     for(const z of (coupe?[-.838]:[-.893,.043])){
       box(s*(width(z)+.012),belt-.149,z,.034,.044,.163,line)
       if(close)box(s*(width(z)+.028),belt-.138,z+.008,.032,.023,.139,trim)
     }
     if(close){
       for(const z of (coupe?[-.967,.573]:[-1.01,-.113,.886])){
         const values=[[.041,.19],[.315,0],[.67,0],[.871,0],[.926,-.028],[1,-.079]]
         patch(values.map(([h,q])=>[-.006,.006].map(d=>{
           const k=z+d+(h===.041&&z<-.8?.12:0)
           return [s*(width(k)+(h===.041?-.011:q)+.009),mix(low,height(k),h),k]
         })),black,face)
       }
       // Filler cap and separate key cylinder.
       if(s<0)rod([s*.952,belt-.2,-1.86],[s*.959,belt-.2,-1.86],.071,paint,14)
       const lock=coupe?-.852:.027
       rod([s*.965,belt-.182,lock],[s*.986,belt-.195,lock],.014,metal,8)
     }
   }
 }
 box(0,.337,0,1.51,.238,4.335,black)

 // Coordinates are longitudinal at both the sill and roof, so the
 // windscreen, pillars, side glass, seals and roof meet along one curve.
 const crown=t=>roof-.049*t*t
 const capWidth=suv?.771:coupe?.635:.701
 const dome=(t,z)=>[capWidth*t,crown(t)-.038*pow(abs((z-aft)/(fore-aft)-.5)*2,3),z]
 const archPoint=(t,h,z,k)=>{
   const a=top(t,z),d=dome(t,k)
   return [mix(a[0],d[0],h)+t*.024*sin(h*PI),mix(a[1],d[1],h),mix(z,k,h)]
 }
 for(const sign of [-1,1]){
   const nose=sign>0
   const z=nose?frontPost:backPost,k=nose?fore:aft
   const glass=nose?(patrol||wreck?'cracked':'wind'):'side'
   const screen=wreck?(nose?[0x98877a,glass,.13]:[0x211e1c,'char',.04]):[0xf2fcfc,glass,.535]
   const full=detail?xs:[-1,1]
   const widths=close?[0,.042,.23,.68,.964,1]:detail?[0,.56,1]:[0,1]
   const windowRow=h=>full.map(t=>[...archPoint(t,h,z,k),(1+t)/2,h])
   patch(widths.map(windowRow),screen,[0,0,sign],!nose)
   if(coupe&&detail&&!nose){
     for(let j=0;j<8;j++){
       const h=.062+j*.117
       const row=(t,d)=>[-1,-.5,0,.5,1].map(u=>{
         const p=archPoint(u*.932,t,z,k)
         p[1]+=.03+d;p[2]-=.012
         return p
       })
       patch([row(h,0),row(h+.071,-.015)],rubber,up)
       patch([row(h,-.019),row(h,0)],satin,back)
     }
   }
   if(close){
     for(const [lo,hi] of [[0,.049],[.966,1]]){
       patch([lo,hi].map(h=>windowRow(h).map(([x,y,z])=>[x,y+.005,z+sign*.006])),line,[0,0,sign])
     }
   }
   // Bonnet and deck lid have a small pressed-in channel near each rim.
   const zs=close?[0,.096,.49,.782,.92,1]:detail?[0,.6,1]:[0,1]
   const cap=zs.map(d=>xs.map(t=>{
     const v=mix(sign*end,z,d)
     const point=top(t,v)
     if(close&&abs(t)>.72&&abs(t)<.91)point[1]+=.023*sin(d*PI)
     return [...point,(1+t)*.5,d]
   }))
   patch(cap,wreck&&nose?[0xa99676,'cowl',.08]:patrol&&nose?[white,'hood',.176]:paint,up,!nose)
   if(coupe)stripes(zs.map(d=>mix(sign*end,z,d)),top,detail)
   if(close){
     for(const s of [-1,1]){
       // fine black line at the join and a folded bright edge
       const q=(c,h)=>zs.map(d=>{
         const v=mix(sign*end,z,d)
         const p=top(s*c,v)
         p[1]+=h
         return p
       })
       patch([q(.917,.006),q(.93,.004)],black,up)
     }
   }
 }
 function stripes(rows,surface,pin){
   for(const s of [-1,1]){
     for(const [from,to] of (pin?[[.056,.316],[.342,.366]]:[[.056,.316]])){
       patch(rows.map(z=>[from,to].map(x=>{
         const p=surface(x*s,z)
         p[1]+=.006
         return p
       })),ivory,up)
     }
   }
 }
 const canopy=steps(close?6:detail?3:1,t=>mix(aft,fore,t))
 patch(canopy.map(z=>xs.map(q=>dome(q,z))),roofPaint,up)
 if(coupe){
   stripes(canopy,dome,detail)
   // Raised trailing lip and two slotted supports above the hatch.
   for(const s of [-1,1])box(s*.492,1.082,-2.095,.061,.198,.112,rubber,-.272)
   const wing=(z,t)=>[t*.856,1.146+.036*t*t-(z+2.115)*.114,z]
   const points=[-1,-.733,0,.733,1]
   patch([-1.996,-2.206].map(z=>points.map(t=>wing(z,t))),rubber,up)
   for(const z of [-1.996,-2.206]){
     patch([-.041,0].map(h=>points.map(t=>{const p=wing(z,t);p[1]+=h;return p})),rubber,z< -2?back:front)
   }
   for(const s of [-1,1])box(.854*s,1.176,-2.104,.027,.074,.228,paint,.113)
 }
 for(const s of [-1,1]){
   const face=[s,0,0]
   // The B-pillar leans forward slightly and the estate's rear quarter
   // glass is separated by another pair of straight pillars.
   const sections=[]
   const closed=(kind,a,b)=>sections.push([kind,a,b])
   closed(paint,backPost,aft)
   closed(sideGlass,backPost+(suv?.113:coupe?.512:.231),aft+(suv?.087:coupe?.089:.173))
   if(suv){
     closed(black,-1.051,-1.026)
     closed(sideGlass,-.984,-.949)
   }
   closed(black,coupe?-.838:-.194,coupe?-.672:-.217)
   closed(close&&(wreck||patrol&&s===1||estate&&s===-1)?null:sideGlass,coupe?-.742:-.086,coupe?-.601:-.117)
   closed(paint,frontPost-.092,fore-.101)
   closed(null,frontPost,fore)
   const sill=(a,b,h,gap=0)=>{
     const p=archPoint(s,h,a,b)
     p[0]+=s*gap
     return p
   }
   const spans=detail?sections:[[sideGlass,backPost,aft],[null,frontPost,fore]]
   for(let i=0;i<spans.length-1;i++){
     const [type,a,k]=spans[i],[,d,j]=spans[i+1]
     const row=(h,gap=0)=>steps(close&&d-a>.4?3:1,t=>sill(mix(a,d,t),mix(k,j,t),h,gap))
     if(type){
       patch((close?[0,.31,.74,1]:[0,1]).map(h=>row(h)),type,face,s>0)
     }else if(close){
       // Broken side window, with teeth of glass left in the gasket.
       for(let q=0;q<11;q++){
         if(q===3||q===7)continue
         const r=q/11,h=.033+(.5+.5*sin(q*73.38))**3*(q<2?.26:.125)
         const point=(u,v)=>sill(mix(a,d,u),mix(k,j,u),v,.001)
         const bottom=point(r,0),end=point(r+.087,0),high=point(r+.051,h)
         quad(bottom,end,high,point(r+.021,h*.65),q%3?sideGlass:metal,face)
       }
     }
     if(detail){
       patch([row(0,.006),row(.054,.006)],trim,face)
       patch([row(.93,.005),row(1,.005)],paint,face)
     }
     if(close){
       for(const t of [0,.979]){
         patch([0,.51,1].map(h=>[t,t+.022].map(u=>sill(mix(a,d,u),mix(k,j,u),h,.006))),line,face)
       }
     }
   }
   if(!detail)continue
   if(wreck&&s===-1)continue
   // Narrow mirror stalk and a tapered painted mirror shell.
   const mirrorZ=frontPost-.28
   box(s*.92,belt+.029,mirrorZ,.174,.04,.066,black,0,-s*.22)
   if(close){
     const ring=(z,rx,ry,x)=>steps(12,q=>{
       const u=q*2*PI
       return [s*(x+rx*cos(u)),belt+.08+ry*sin(u),mirrorZ+z-.027*cos(u)]
     })
     patch([ring(-.046,.11,.06,1.035),ring(-.01,.116,.064,1.035),ring(.04,.101,.049,1.025),ring(.082,.049,.016,1.015)],paint,face)
     fan([s*1.015,belt+.08,mirrorZ+.082],ring(.082,.049,.016,1.015).slice(0,-1),paint,front)
     fan([s*1.035,belt+.08,mirrorZ-.046],ring(-.046,.11,.06,1.035).slice(0,-1),black,back)
     fan([s*1.035,belt+.08,mirrorZ-.049],ring(-.049,.099,.051,1.035).slice(0,-1),[0x869797,'side',.76],back)
   }else box(s*1.04,belt+.072,mirrorZ,.212,.102,.108,paint,0,s*.21)
 }
 if(close){
   if(wreck||patrol||estate){
     // Upholstery and dash visible through a broken door window.
     box(0,.705,-.42,1.68,.403,2.774,recess)
     box(0,belt-.071,.62,1.57,.15,.54,[0x433d37,'trim'],.073)
     box(0,belt-.111,-1.079,1.564,.25,.235,resin,-.134)
     const seat=[wreck?0x402f27:0x6a7379,'seat']
     for(const s of [-1,1]){
       const x=.413*s
       box(x,belt-.011,-.194,.508,.47,.162,seat,-.22)
       box(x,belt-.165,.069,.512,.105,.49,seat)
       for(const q of [-1,1])rod([x+.069*q,belt+.092,-.241],[x+.069*q,belt+.329,-.245],.009,metal,5)
       box(x,belt+.236,-.245,.298,.17,.129,seat,-.198)
       box(x,belt-.05,-1.129,.742,.338,.189,seat,-.245)
     }
     box(.364,belt+.003,.368,.362,.124,.011,[white,'dash'])
     rod([.382,belt-.136,.511],[.382,belt+.04,.293],.036,black)
     const steering=new T.TorusGeometry(.166,.014,5,17)
     b.mesh(steering,black,.382,belt+.04,.293,1,1,1,new T.Quaternion().setFromEuler(new T.Euler(.523,0,0)))
     steering.dispose()
     box(.382,belt+.04,.293,.324,.05,.026,black)
     if(patrol)box(-.18,belt+.047,.546,.223,.134,.124,satin)
   }
   // Two articulated, parked wiper assemblies on the windscreen.
   for(const i of [0,1]){
     const u=-.041+.977*i
     const blade=(t,h)=>{
       const p=archPoint(t,h,frontPost,fore)
       p[1]+=.012;p[2]+=.017
       return p
     }
     rod(blade(u-.066,.047),blade(u-.49,.177),.011,black,5)
     rod(blade(u-.858,.214),blade(u-.107,.142),.013,line,5)
     rod(blade(u-.51,.176),blade(u-.05,.142),.005,satin,4)
   }
 }

 // Rounded fascias carry the moulded rubber bumper, lamp housings,
 // grilles, reflectors and recessed licence plate on both ends.
 for(const sign of [-1,1]){
   const nose=sign===1
   const dir=[0,0,sign]
   const z=end*sign,H=height(z)
   const row=h=>xs.map(t=>{
     const x=t*mix(width(z)-.039,lip(z),h)
     return [x,mix(low,H+.055*(1-t*t),h),z]
   })
   patch([row(0),row(1)],paint,dir,!nose)
   function tile(x,y,w,h,delta,material,slant=0){
     const pts=(s,q)=>[x+s*w*.5,y+q*h*.5,z+sign*(delta+s*slant)]
     quad(pts(-1,-1),pts(1,-1),pts(1,1),pts(-1,1),material,dir,!nose)
   }
   const half=suv?.131:.098
   const grilleY=H-half-.041
   const noseHeight=grilleY-half
   const edge=(x,y,q,d)=>[x*q,y,z+sign*d]
   const bumper=(y1,y2,x,d,material)=>{
     const points=(y,a)=>[-1,-.86,-.61,.61,.86,1].map((t,i)=>edge(x,y,t,[-.012,d*.56,d,d,d*.56,-.012][i]+a))
     patch([points(y1,0),points(y2,0)],material,dir)
     if(detail){
       for(const [y,axis] of [[y1,-1],[y2,1]])patch([points(y,-d-.018),points(y,0)],material,[0,axis,0])
       for(const s of [-1,1]){
         const tail=[s*.948,y1,sign*(end-.351)]
         const head=edge(x,y1,s,-.012)
         quad(tail,head,[head[0],y2,head[2]],[tail[0],y2,tail[2]],material,[s,0,0])
       }
     }
   }
   if(detail)bumper(low+.028,noseHeight-.014,.884,.079,paint)
   bumper(noseHeight-.145,noseHeight-.04,.903,.112,suv&&!wreck?metal:rubber)
   if(close)bumper(noseHeight-.045,noseHeight-.032,.906,.122,trim)
   if(nose){
     tile(0,grilleY,.874,half*2.21,.009,trim)
     tile(0,grilleY,.828,half*1.84,.013,[0xcfd1cb,'grille',.052])
     if(close){
       const bright=taxi||suv
       const n=bright?3:6
       for(let i=1;i<n;i++)box(0,grilleY-half+2*i*half/n,z+.021,.81,.014,.027,bright?trim:resin)
       if(!bright)for(const s of [-1,1])box(.205*s,grilleY,z+.023,.018,half*1.784,.03,resin)
       rod([0,grilleY,z+.023],[0,grilleY,z+.048],.061,trim,6)
       rod([0,grilleY,z+.041],[0,grilleY,z+.053],.047,patrol?paint:rubber,6)
       box(0,grilleY,z+.054,.067,.016,.009,metal)
       tile(0,low+.079,.918,.136,.084,[0x8a8987,'grille'])
     }
   }else if(detail){
     tile(0,grilleY,.922,.204,.009,resin)
     tile(0,grilleY+.118,.958,.029,.013,trim)
     if(close){
       box(0,grilleY+.074,z-.023,.188,.027,.034,black)
       rod([.238,grilleY,z],[.238,grilleY,z-.016],.019,trim)
       box(.324,grilleY+.057,z-.021,.159,.022,.009,metal)
       for(const s of [-1,1]){
         rod([s*.57,low+.024,z+.224],[s*.57,low+.021,z-.052],.055,metal,10)
         rod([s*.57,low+.019,z-.052],[s*.57,low+.019,z-.06],.046,recess,10)
       }
     }
   }
   if(detail){
     const y=nose?noseHeight-.095:grilleY-.02,d=nose?.13:.021
     tile(0,y,.384,.185,d,black)
     tile(0,y,.344,.143,d+.005,[white,patrol?'unit':taxi?'cab':wreck||estate||coupe?style:'plate',.099,.08])
   }
   for(const s of [-1,1]){
     const x=s*.629
     const cover=nose?(patrol&&s===1?[0xffd192,'beam',.23,2.51]:[0xd2d1c5,'beam',.34,.038]):[0xb31d16,'tail',.24]
     const amber=[0xed7622,'rack',.23]
     const lamp=wreck?[0x645043,'char',.034]:cover
     if(coupe){
       tile(x,grilleY,.404,.231,.011,rubber)
       if(nose){
         for(const dx of [-.095,.095]){
           const c=x+dx
           const disc=(r,dist,m)=>fan([c,grilleY,z+dist],steps(close?15:7,t=>{
             const angle=t*PI*2*(close?15/16:7/8)
             return [c+cos(angle)*r,grilleY+sin(angle)*r,z+dist]
           }),m,front)
           disc(.094,.021,metal)
           disc(.076,.024,[0xfff0d8,'spot',.286,.051])
           if(close)disc(.06,.026,[0xe8dcca,'spot',.33,.081])
         }
         if(detail)box(s*.598,noseHeight-.093,2.397,.168,.043,.019,amber)
       }else for(let i=-1;i<2;i++)tile(x+.124*i,grilleY,.096,.189,.024,lamp)
       if(close)box(.889*s,grilleY-.038,z-sign*.18,.014,.047,.119,nose?amber:lamp)
       continue
     }
     tile(x,grilleY,.395,half*2.06,.014,line)
     tile(x-.027*s,grilleY,.305,half*1.606,.022,lamp,-s*.005)
     if(detail){
       tile(x+.151*s,grilleY,.046,half*1.635,.023,wreck?dim:amber)
       if(!nose)tile(x-.129*s,grilleY-.023,.079,.058,.031,[white,'beam',.19])
     }
     if(close){
       const beam=(a,c,y)=>[s*a,y,sign*c]
       const from=grilleY-half*.811,to=grilleY+half*.794
       quad(beam(.82,2.287,from),beam(.919,2.145,from),beam(.9,2.145,to),beam(.818,2.287,to),nose&&!wreck?amber:lamp,[s,0,sign])
       box(x,grilleY-half-.002,z+sign*.016,.402,.014,.046,trim)
       box(x,grilleY+half,z+sign*.016,.404,.012,.046,line)
       box(x+.178*s,grilleY,z+sign*.016,.016,half*2,.029,rubber)
       if(nose){
         box(s*.569,noseHeight-.181,2.341,.177,.069,.061,black)
         tile(s*.569,noseHeight-.181,.152,.048,.101,wreck?dim:amber)
         box(x-.029*s,grilleY,z+.031,.017,half*1.68,.008,trim)
       }
     }
   }
 }
 if(patrol){
   // Flat light bar with individual reflector pods under two coloured
   // lenses. Pulses use the same clock as the street's light halos.
   box(0,roof+.052,-.179,1.374,.055,.274,black)
   for(const s of [-1,1]){
     const red=s===1
     const lens=[red?0xff2814:0x2b68ff,'rack',.17,red?-1:-2]
     box(.36*s,roof+.132,-.18,.625,.128,.249,lens)
     if(!detail)continue
     box(.356*s,roof+.205,-.18,.646,.017,.268,black)
     box(.52*s,roof-.021,-.18,.126,.137,.186,resin)
     box(.383*s,.59,2.407,.064,.513,.135,black,.157)
     box(.375*s,.684,2.429,.068,.056,.153,metal,.157)
     if(!close)continue
     for(let i=-2;i<=2;i++){
       box(s*.36+i*.121,roof+.129,-.176,.106,.094,.269,lens)
     }
     const x=s*.507
     rod([x,.896,-2.022],[x,1.079,-2.022],.024,resin)
     rod([x,1.064,-2.022],[x,s===1?1.99:1.605,-2.11],.006,black,5)
     box(.39*s,.528,2.421,.076,.198,.151,resin)
   }
   if(detail){
     box(0,roof+.137,-.182,.085,.11,.258,metal)
     rod([-.79,.51,2.433],[.79,.51,2.433],.042,resin,8)
     rod([-.406,.793,2.459],[.406,.793,2.459],.031,black,8)
     rod([.877,belt,.638],[.936,belt+.053,.612],.033,resin)
     rod([.928,belt+.051,.612],[.944,belt+.312,.566],.021,satin)
     rod([.944,belt+.304,.477],[.944,belt+.304,.608],.096,black,10)
     rod([.944,belt+.304,.603],[.944,belt+.304,.62],.095,metal,10)
     if(close){
       fan([.944,belt+.304,.624],Array.from({length:14},(_,i)=>[.944+.082*cos(i*PI/7),belt+.304+.082*sin(i*PI/7),.624]),[white,'spot',.23],front)
     }
   }
 }else if(taxi){
   box(0,roof+.011,-.198,.687,.052,.233,resin)
   box(0,roof+.12,-.198,.6,.196,.171,[0xf7cc48,'white',.156,.23])
   for(const s of [-1,1]){
     const face=[0,0,s],z=-.198+s*.09
     quad([-.284,roof+.036,z],[.284,roof+.036,z],[.284,roof+.21,z],[-.284,roof+.21,z],[white,'taxiLight',.054,.32],face,s<0)
     if(close)box(s*.298,roof+.122,-.198,.023,.186,.185,rubber)
   }
   if(close)rod([.674,.925,-2.011],[.691,1.72,-2.158],.005,rubber,5)
 }else if(suv){
   for(const s of [-1,1]){
     box(s*.528,roof+.011,-.681,.054,.06,1.855,black)
     if(detail)for(const z of [-1.476,.091])box(s*.528,roof-.035,z,.084,.109,.15,resin)
   }
   if(detail)for(const z of [-1.44,-.011])box(0,roof+.038,z,1.141,.056,.088,trim)
   if(wreck){
     // A buckled hood over the open engine bay.
     const cols=[-.692,-.552,-.27,.066,.38,.596,.684]
     const rows=[[1.091,1.152,.03],[1.441,1.368,.084],[1.603,1.315,-.017],[1.818,1.384,.119]]
     const warped=rows.map(([z,y,k])=>cols.map((x,i)=>[x,y+k*sin(i*2.433),z+k*x*.42]))
     patch(warped,paint,up)
     patch(warped,resin,[0,-1,0])
     if(close){
       box(0,1.128,1.813,.85,.12,.33,resin)
       for(let i=-3;i<=3;i++)box(i*.107,1.212,1.81,.049,.07,.374,dim,.069)
       rod([-.644,1.079,2.071],[-.436,1.196,1.615],.029,black,6)
       rod([.651,1.079,1.88],[.428,1.309,1.436],.032,resin,6)
       box(-.11,.48,2.422,1.618,.104,.096,resin,-.138,.105,.113)
     }
   }else if(detail){
     // Road luggage secured to the station wagon.
     const case1=[0x956030,'paint',.043],case2=[0x4d665e,'seat',.018]
     for(const [x,w,h,c] of [[-.261,.465,.318,case1],[.185,.398,.258,case2]]){
       const y=roof+.061
       box(x,y+h*.5,-.802,w,h,1.215,c)
       box(x,y+h*.56,-.802,w+.008,.023,1.222,line)
       box(x,y+h*.549,-.181,.159,.061,.035,black)
       if(close){
         for(const s of [-1,1]){
           box(x+s*(w/2-.029),y+h-.022,-.221,.062,.051,.057,dim)
           box(x,y+h*.52,-.802+s*.37,w+.014,h+.017,.041,[0x634125,'trim'])
         }
       }
     }
   }
 }
 return b.build()
}

function shadowTexture(){
 const w=128,h=256,bytes=new Uint8Array(w*h*4)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=abs((i+.5)/w-.5)*3.5,z=abs((j+.5)/h-.5)*6.06
   const d=Math.hypot(max(0,x-.638),max(0,z-1.82))
   const contact=((x-.858)/.291)**2+((z-1.44)/.485)**2
   bytes[(j*w+i)*4+3]=Math.round(255*min(.943,.68*Math.exp(-d*d*5.6)+.54*Math.exp(-contact)+.18*Math.exp(-d*d*1.78)))
 }
 const t=new T.DataTexture(bytes,w,h)
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true
 return t
}

export function motorPool(ctx){
 const cars=scenery(ctx,'Greyhaven motor pool',coachwork(ctx)),cache={}
 const shade=new T.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false,userData:{contact:true}})
 const card=new T.PlaneGeometry(3.5,6.06)
 function put(x,z,yaw,tint,style='sedan'){
   let model=cache[style]
   if(style==='ambulance'||style==='service'){
     const service=style==='service'
     model=cache[style]||={geo:van(service,2,wheel),mid:van(service,1,wheel),far:van(service,0,wheel)}
     const graphics=new T.Mesh(vanGraphics(service),shopSurface(ctx))
     graphics.position.set(x,0,z);graphics.rotation.y=yaw
     ctx.add(graphics)
   }else if(!model)model=cache[style]={geo:carMesh(style,2),mid:carMesh(style,1),far:carMesh(style,0)}
   cars.place(model,x,0,z,yaw,{tint:style==='sedan'||style==='wagon'||style==='fastback'?tint:null,near:13.9,mid:35,range:145})
   const shadow=new T.Mesh(card,shade)
   shadow.rotation.order='YXZ';shadow.rotation.set(-PI*.5,yaw,0)
   shadow.position.set(x,.017,z);ctx.add(shadow)
 }
 return {put,bake:cars.bake}
}
