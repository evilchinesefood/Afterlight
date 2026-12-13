import {newCaches} from './arsenal.js'
// Live paper map. One transform for all districts, vehicles and objectives.
export function districtMap(ctx,items){
 const map=document.createElement('canvas')
 map.id='districtMap'
 map.hidden=true
 document.getElementById('hud').append(map)
 const g=map.getContext('2d'),gold='#ffb743',paper='#f3efdf',mint='#80f4dd'
 map.width=1392;map.height=1536
 const label=(s,x,y,color=paper,size=20,font='Barlow Condensed',limit=600)=>{
  g.fillStyle=color;g.font='600 '+size+'px "'+font+'"';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,limit)
 }
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x-w/2,y-h/2,w,h)}
 const X=x=>696+3.78*x,Z=z=>764+3.78*z
 const types={1:'SHOTGUN',2:'CARBINE',fuse:'FUSE',med:'MEDKIT',supply:'SUPPLIES'}
 return (p,angle,fuses,siege,show)=>{
   map.hidden=!show
   if(!show)return
   g.fillStyle='#131a19';g.fillRect(0,0,map.width,map.height)
   label('GREYHAVEN',163,55,paper,54,'Anton')
   label('[ M ]  DISTRICT MAP     /     [ U ]  TRACK A GUN',696,58,gold,23,'IBM Plex Mono')
   label('N  ↑',1297,56,paper,32)
   rect(696,764,1322,1322,'#23332d')
   rect(X(0),Z(0),547,547,'#292d2d')
   rect(X(109),Z(0),282,291,'#333233')
   for(let i=-4;i<=4;i++){
     rect(696,Z(36*i),1322,1,'#ffffff1c');rect(X(i*36),764,1,1322,'#ffffff1c')
   }
   for(const x of [-36,0,36,72,108,144])rect(X(x),Z(0),35,x===0?1322:x<72?545:283,'#494d46')
   for(const z of [-36,0,36])rect(X(z?0:36),Z(z),z?545:817,35,'#494d46')
   rect(696,Z(88),1322,68,'#51534b')
   for(let x=48;x<1350;x+=25)rect(x,Z(88),14,2,'#ffba4766')
   label('SOUTH HIGHWAY',257,Z(88)-15,paper,22,'IBM Plex Mono')
   label('EAST DISTRICT',X(108),Z(-48),'#c4d0c7',24,'IBM Plex Mono')
   label('GREYHAVEN FOREST',X(-81),Z(-136),'#91ac95',27,'IBM Plex Mono')
   for(const a of items){
    const x=X(a.x),z=Z(a.z)
    if(a.type==='relay'){
     if(ctx.mode==='endless'||ctx.mode==='blackout')continue
     rect(x,z,20,20,gold);label(siege<0?'RADIO RELAY':'EXTRACTION',x+110,z,gold,25)
    }else{
     const site=ctx.sites.find(s=>s.x===a.x&&s.z===a.z)
     if(site){
       rect(x,z,111,88,'#171e1d')
       label(site.name,x,z-16,'#c4d3c9',19,'Barlow Condensed',103)
       label(a.taken?'—':types[a.type],x,z+12,a.type==='fuse'?gold:paper,22,'Barlow Condensed',103)
     }else if(!a.taken){
       const gun=newCaches.find(c=>c.type===a.type)
       if(gun){
         rect(x,z,29,30,'#0b1114');label(String(1+a.type),x,z,gun.color,24)
       }else rect(x,z,12,12,paper)
     }
    }
   }
   for(const a of ctx.havens){
     const x=X(a.x),z=Z(a.z)
     rect(x,z,29,28,mint);label('+',x,z,'#11251d',27)
     if(a.z<-75)label('PINE WATCH',x-90,z-28,mint,22)
   }
   for(const car of ctx.drive?.cars||[]){
     const x=X(car.x),z=Z(car.z)
     rect(x,z,25,28,'#94c7ff');label('V',x,z,'#1a252b',23)
   }
   ctx.mapExtras?.({g,label,rect,X,Z,gold,mint,paper})
   g.save()
   g.translate(X(p.x),Z(p.z));g.rotate(-angle);g.fillStyle=mint;g.lineWidth=5;g.strokeStyle='#091414'
   g.beginPath();g.moveTo(0,-24);g.lineTo(17,17);g.lineTo(0,10);g.lineTo(-17,17);g.closePath();g.stroke();g.fill();g.restore()
   label('▲  YOU',110,1480,mint,25)
   label('■  CACHE',312,1480,paper,25)
   label('+  SAFEHOUSE',552,1480,mint,25)
   label('V  TRUCK',810,1480,'#94c7ff',25)
   label(ctx.mode==='blackout'?'J   RADIO':ctx.mode==='endless'?'◆  RELIEF':fuses+' / 2  FUSES',1045,1480,gold,25)
   label('[ M ]  CLOSE',1265,1480,paper,25)
 }
}
