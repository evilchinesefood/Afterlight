import './radio.css'
import {createElement,RadioTower,NotebookText,Radio,LockKeyhole,Backpack,Footprints,Shirt,Flashlight,Archive,
  PackageOpen,House,Star,Anvil,Lightbulb,ShieldCheck,Fuel,HeartPulse} from 'lucide'
import {stations,signals,calls,distance,gearNames,tiers,abilities,stationNames,builds,resources,
 resourceNames,steps,rank,points,isReady,transfer,build,repair,unlock} from './grid'

const tabs=['Signals','Equipment','Shelter','Locker','Skills','Log']
const shapes=[RadioTower,Backpack,House,Archive,Star,NotebookText]
const icon=g=>createElement(g).outerHTML
const fmt=(n,s)=>String(Math.max(0,Math.ceil(n)))+s
const n2=n=>String(n).padStart(2,'0')
const dot=(a,b)=>Math.ceil(distance(a,b))+' m'
const status=g=>g.start>=0?'STARTING':g.on?'ONLINE':g.primed?'STANDBY':'DARK'
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const info=[
 ['A weathered shell. Absorbs 6% of a hit while intact.','Heavy lining absorbs 24% of a hit.','The insulated rescue liner absorbs 40% of a hit.'],
 ['Utility boots. Worn soles make sprinting more tiring.','Soft soles reduce movement noise by 13%.','Trail soles reduce movement noise by 26%.'],
 ['Use T to toggle the lamp. Replace its battery in your pack.','An efficient bulb draws 20% less charge.','A ceramic lens saves 40% charge and throws a brighter beam.']
]

// The receiver has its own small, paused-world schematic. Coordinates use
// the same district projection as the full map. The selected waypoint is
// never inferred from the direction the player happens to face.
function scope(canvas,d,p,pt){
 const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 const cx=pt?(p.x+pt.x)*.5:p.x,cz=pt?(p.z+pt.z)*.5:p.z
 const s=Math.min(10,(W-126)/Math.max(1,Math.abs((pt?.x??p.x)-p.x)),(H-108)/Math.max(1,Math.abs((pt?.z??p.z)-p.z)))
 const X=x=>W*.5+(x-cx)*s,Z=z=>H*.5+(z-cz)*s
 function road(x,z,a,b,w,color){
   g.strokeStyle=color;g.lineWidth=w
   g.beginPath();g.moveTo(X(x),Z(z));g.lineTo(X(a),Z(b));g.stroke()
 }
 function circle(x,z,r,col,fill=true){
   g.strokeStyle=g.fillStyle=col;g.lineWidth=3
   g.beginPath();g.arc(X(x),Z(z),r,0,Math.PI*2)
   if(fill)g.fill();else g.stroke()
 }
 g.fillStyle='#142726';g.fillRect(0,0,W,H)
 for(let i=-180;i<=180;i+=12){
   road(i,-180,i,180,1,'#28423c');road(-180,i,180,i,1,'#28423c')
 }
 for(const x of [-36,0,36,72,108,144]){
   const v=!x?180:x>40?37:70
   road(x,-v,x,v,8*s,'#354745')
 }
 for(const z of [-36,0,36])road(-72,z,z?72:145,z,s*8,'#354745')
 road(-175,88,175,88,16*s,'#354745')
 g.setLineDash([10,10]);road(-175,88,175,88,2,'#a69358');g.setLineDash([])
 for(let i=0;i<4;i++){
   const a=stations[i]
   g.fillStyle=isReady(d.grid[i])?'#68e8be':'#adbab5'
   g.fillRect(X(a.x)-7,Z(a.z)-7,14,14)
 }
 for(const a of d.packs)if(a.count){
   circle(a.x,a.z,Math.max(12,s*4.2),'#fb61443b')
   circle(a.x,a.z,6,'#ff7853')
 }
 if(pt){
   g.setLineDash([8,8]);road(p.x,p.z,pt.x,pt.z,3,'#ffc154');g.setLineDash([])
   circle(pt.x,pt.z,24,'#ffb447',false);circle(pt.x,pt.z,10,'#ffb447')
 }
 circle(p.x,p.z,17,'#71f1c4',false);circle(p.x,p.z,8,'#71f1c4')
 g.fillStyle='#b7c7c4';g.font='500 20px "IBM Plex Mono"';g.textAlign='left'
 g.fillText('N',22,40);g.fillRect(27,48,2,25)
 g.textAlign='right';g.fillText(pt?dot(p,pt):'NO TARGET',W-20,H-17)
}

export function fieldRadio(ctx,supplies,actions){
 const panel=document.createElement('div')
 panel.id='field';panel.hidden=true
 document.getElementById('hud').append(panel)
 let tab=0,row=0,message='',rows=[],guide=''
 const home=()=>ctx.havens.indexOf(supplies.site)
 const flash=(text)=>'<span class="tune">'+text+'</span>'
 function paint(){
   const {d,p,time}=actions.get(),bag=supplies.bag,id=home(),camp=d.shelters[id]
   const r=rank(d.xp),available=points(d),ratio=r===steps.length?1:(d.xp-steps[r-1])/(steps[r]-steps[r-1])
   const where=supplies.site?.name||'Outside a safehouse'
   const cost=n=>' × '+n
   rows=[]
   function add(g,title,right,tag,body,btn,apply,pt){
     rows.push({g,title,right,tag,body,btn,apply,pt})
   }
   function pin(key){
     return ()=>{actions.track(key);close()}
   }
   if(tab===0){
     guide='Track a signal'
     for(const [i,a] of stations.entries()){
       const cell=d.grid[i]
       const body=isReady(cell)?'Streetlights and indoor fixtures stay on through outages. A running generator draws moving hordes. Switch it off here for quiet.':
         'Take one fuel can here, start the generator with E and guard it for five seconds. A primed station can restart without fuel.'
       add(RadioTower,a.name,status(cell),n2(i+1)+'   /   Circuit',body,'Track substation',pin('grid'+i),a)
     }
     const fuel=actions.nearestFuel()
     if(fuel)add(Fuel,'Nearest fuel',dot(p,fuel),'Supply signal','Look for a yellow can marked with a lightning bolt. Press E to collect it. Supply crates also contain fuel.','Track fuel',pin('fuel'),fuel)
     const box=actions.nearestVault()
     if(box)add(LockKeyhole,'Danger cache',dot(p,box),'HIGH RISK   /   '+box.name,'The orange lockbox contains rare or relic equipment. Power this district to open it. Watch for infected guarding the approach.','Track cache',pin('vault'),box)
     const a=d.call
     if(a&&!a.resolved){
       add(Radio,calls[a.type],fmt(a.end-time,' SEC'),'LIVE   /   91.3 FM',signals[a.type],'Track call',pin('call'),a)
       rows.unshift(rows.pop())
     }
     for(const item of rows)if(item.pt===actions.tracked()){
       item.btn='Clear pin'
       item.right='● '+item.right
     }
   }
   if(tab===1){
     guide='Repair equipment'
     for(const [i,item] of d.gear.entries()){
       const condition=fmt(item.condition,'%')
       add([Shirt,Footprints,Flashlight][i],gearNames[i],condition,tiers[item.tier]+'   /   '+(item.condition?'Equipped':'Broken'),
        info[i][item.tier]+(item.condition?'':' No benefit until repaired.')+' Use a shelter workbench to restore it for one scrap.',
        'Repair  /  1 scrap',()=>actions.service(repair(d,bag,id,i),'restore',gearNames[i]+' repaired'))
     }
   }
   if(tab===2){
     guide='Build an upgrade'
     for(let i=0;i<4;i++){
       const [desc,k,c]=builds[i],done=camp?.builds[i]
       add([Lightbulb,ShieldCheck,Anvil,Archive][i],stationNames[i],done?'BUILT':k.toUpperCase()+cost(c),
         where,desc+' '+(camp?'This upgrade stays here when you leave.':'Find a mint cross on the district map and enter the building.'),
         done?'Installed':'Build upgrade',()=>actions.service(build(d,bag,id,i),'upgrade',stationNames[i]+' installed',i))
     }
   }
   if(tab===3){
     guide='Store one item'
     for(const [i,k] of resources.entries()){
       const store=camp?.storage[i]||0
       const move=take=>actions.service(transfer(d,bag,id,i,take),'pickup',(take?'Withdrew ':'Stored ')+resourceNames[i].toLowerCase())
       add([PackageOpen,Flashlight,Backpack,Anvil][i],resourceNames[i],bag[k]+'   /   '+store,
        where,'Pack on the left, locker on the right. Each shelter has its own storage. Build the locker first, then press Enter to store or R to withdraw.',
        'Store one',()=>move(false))
       rows.at(-1).take=()=>move(true)
     }
   }
   if(tab===4){
     guide='Learn a skill'
     for(const [i,[title,desc]] of abilities.entries()){
       add([Footprints,HeartPulse,PackageOpen][i],title,d.perks[i]+'  /  3','Rank '+n2(r)+'   /   '+available+' points',
         desc+' Gain field experience by restoring power, helping survivors, searching caches and surviving the infected.',
         'Spend 1 point',()=>actions.service(unlock(d,i),'upgrade',title+' improved'))
     }
   }
   if(tab===5){
     guide='Recent transmissions'
     const live=d.call&&!d.call.resolved
     const open=()=>{tab=0;row=0}
     for(const msg of d.history){
       const seconds=Math.floor(Math.max(0,time-msg.time))
       const stamp=n2(Math.floor(msg.time/60))+':'+n2(Math.floor(msg.time%60))
       const title=safe(msg.title.endsWith('LIVE')?msg.title.split('/')[0].trim()+' online':msg.title.split('/').at(-1).trim())
       add(Radio,title,seconds<60?seconds+' SEC AGO':Math.floor(seconds/60)+' MIN AGO',
         'RECORDED  /  '+stamp,safe(msg.body),live?'View current signal':'Open signals',open)
     }
     if(!rows.length)add(NotebookText,'No transmissions','91.3 FM','Waiting for a signal',
       'Recent broadcasts appear here. Press Y during a call to track its location.','Open signals',open)
   }
   row=Math.max(0,Math.min(row,rows.length-1))
   const a=rows[row]
   const cap=camp?.storage.reduce((n,v)=>n+v,0)??0
   const nums=tab===0?d.grid.filter(isReady).length+' / 4 online':tab===3?cap+' / 24 stored':tab===5?d.cleared+' answered':'Rank '+n2(r)
   const result=message||actions.feedback()
   panel.innerHTML=`<section class="receiver">
    <div class="field-head">
     <div>${icon(Radio)}<h3>Field radio</h3><span>GH &nbsp; / &nbsp; 91.3 FM</span></div>
     <div class="xp">${icon(Star)}<div>Rank ${n2(r)} &nbsp; ${d.xp} XP<div class="xp-bar"><i style="width:${ratio*100}%"></i></div></div><b>${available} PT</b></div>
    </div>
    <div class="channels">${tabs.map((t,i)=>'<span class="'+(tab===i?'selected':'')+'">'+icon(shapes[i])+t+'</span>').join('')}</div>
    <div class="receiver-body"><div class="receive-left">
      <div class="field-meta"><b>${guide}</b><span>${nums}</span></div>
      ${rows.map((a,i)=>'<div class="field-item '+(i===row?'selected':'')+'">'+icon(a.g)+a.title+'<span>'+a.right+'</span></div>').join('')}
    </div>
    <div class="receive-right">
      ${a.pt?'<canvas width="736" height="244" aria-label="Area map"></canvas>':'<div class="field-icon">'+icon(a.g)+'</div>'}
      <div class="field-meta"><b>${a.tag}</b></div><h4>${a.title}</h4>
      <p>${a.body}</p><div class="field-accept">${flash('Enter')} ${a.btn} ${tab===3?flash('R')+' Withdraw':''}</div>
    </div></div>
    <div class="resources"><span>${icon(Fuel)} Fuel ${d.fuel}</span><span>Scrap ${bag.scrap}</span><span>Cloth ${bag.cloth}</span><span>Pack ${bag.used}/${bag.capacity}</span><b>${result||where}</b></div>
    <div class="shortcuts">${flash('A D')} Channel ${flash('W S')} Choose ${flash('Enter')} Confirm ${flash('J')} Back to game</div>
   </section>`
   if(a.pt)scope(panel.querySelector('canvas'),d,p,a.pt)
 }
 function close(){
   panel.hidden=true;panel.textContent=''
 }
 function open(preferred=home()>=0?2:0){
   tab=preferred;row=0;message='';panel.hidden=false;paint()
 }
 function input(k){
   if(k==='KeyJ'){close();return}
   message=''
   if(k==='ArrowRight'||k==='KeyD'){tab=(tab+1)%tabs.length;row=0}
   else if(k==='ArrowLeft'||k==='KeyA'){tab=(tab+tabs.length-1)%tabs.length;row=0}
   else if(['ArrowUp','KeyW'].includes(k))row=(row+rows.length-1)%rows.length
   else if(['ArrowDown','KeyS'].includes(k))row=(row+1)%rows.length
   else if(k==='Enter'||k==='Space')message=rows[row].apply()||''
   else if(k==='KeyR'&&rows[row].take)message=rows[row].take()
   else return
   if(!panel.hidden)paint()
 }
 return {open,close,input,get active(){return !panel.hidden}}
}
