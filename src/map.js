// A live paper map in world coordinates. Hold Tab for a glance or toggle with M.
export function districtMap(ctx,items){
 const map=document.createElement('canvas')
 map.id='districtMap'
 map.hidden=true
 document.getElementById('hud').append(map)
 const g=map.getContext('2d'),gold='#ffb743',paper='#f3efdf'
 map.width=940;map.height=1100
 const label=(s,x,y,color=paper,size=20,font='Barlow Condensed')=>{
  g.fillStyle=color;g.font='600 '+size+'px "'+font+'"';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y)
 }
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x-w/2,y-h/2,w,h)}
 const X=x=>470+4*x,Z=z=>625+4*z
 const types={1:'SHOTGUN',2:'CARBINE',fuse:'FUSE',med:'MEDKIT',supply:'SUPPLIES'}
 return (p,angle,fuses,siege,show)=>{
   map.hidden=!show
   if(!show)return
   g.fillStyle='#131a19';g.fillRect(0,0,940,1100)
   label('GREYHAVEN',470,51,paper,46,'Anton')
   label('N   ↑',827,56,gold,26)
   rect(470,549,884,878,'#23332d')
   rect(470,Z(0),576,576,'#282c29')
   for(let i=-5;i<=5;i++){
     rect(470,Z(18*i),882,1,'#ffffff19');rect(X(i*18),549,1,878,'#ffffff19')
   }
   for(let i of [-36,0,36]){
     rect(X(i),i?Z(0):549,39,i?576:878,'#494d46')
     rect(470,Z(i),576,39,'#494d46')
   }
   for(let a of items){
    let x=X(a.x),z=Z(a.z)
    if(a.type==='relay'){
     rect(x,z,16,16,gold)
     label(siege<0?'RADIO RELAY':'EXTRACTION',x+99,z,gold,24)
    }else if(Math.abs(a.x)===18||Math.abs(a.x)===54){
     rect(x,z,104,89,'#171e1d')
     label(ctx.sites.find(s=>s.x===a.x&&s.z===a.z).name,x,z-13,'#adbaaf',15)
     label(a.taken?'—':types[a.type],x,z+12,a.type==='fuse'?gold:paper,20)
    }else if(!a.taken){
     rect(x,z,11,11,paper)
    }
   }
   for(const a of ctx.havens){
     const x=X(a.x),y=Z(a.z)
     rect(x,y,28,26,'#76f6d6');label('+',x,y,'#11251d',24)
     if(a.z<-75)label('PINE WATCH',x-62,y-26,'#85ffe2',16)
   }
   label('+  SAFEHOUSE',735,91,'#85ffe2',16)
   // Pin the player to the border while roaming in the outer woods.
   g.save()
   g.translate(Math.min(886,Math.max(54,X(p.x))),Math.min(961,Math.max(139,Z(p.z))))
   g.rotate(-angle);g.fillStyle='#80f4dd';g.lineWidth=4;g.strokeStyle='#091414'
   g.beginPath();g.moveTo(0,-22);g.lineTo(16,16);g.lineTo(0,10);g.lineTo(-16,16);g.closePath();g.stroke();g.fill();g.restore()
   label('▲  YOU',134,1040,'#80f4dd',23)
   label('■  SUPPLY CACHE',348,1040,paper,23)
   label(fuses+' / 2  FUSES',565,1040,gold,23)
   label('[ M ]   CLOSE',796,1040,paper,23)
 }
}
