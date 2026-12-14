import {loadFilm} from './watch-controls.js'
import video from '../media/Afterlight-1.10-Street-Level.mp4?url'
import zip from '../releases/1.10/Afterlight-1.10-Street-Level.zip?url'

const images=import.meta.glob('../reports/street/*-{before,after,preview}.webp',{eager:true,query:'?url',import:'default'})
const groups={
 Vehicles:[
   ['police','Patrol car','The light bar pulses over a curved roof. Look through the broken side window for the seats and steering wheel.'],
   ['cab','Metro taxi','A checkered belt, a lit roof sign and a worn fare decal pick out the cab in the fog.'],
   ['coupe','Fastback','The two-door fastback has a low roof, twin stripes, round headlights and a louvered rear window.'],
   ['truck','Forestry truck','Pressed body panels, a county seal and a work-worn cargo bed distinguish the drivable truck.'],
   ['clinic','Ambulance','The hospital approach has a high-roof ambulance with storage bays, steps and emergency lighting.'],
   ['fieldvan','Utility van','The Greyhaven Electric crew left their ladder and tool locker strapped to the roof outside the supermarket.']
 ],
 Streets:[
   ['spawn','Main Street','Patrol lights, a fallen bicycle and a trail of supplies lead to the quarantine barricade.'],
   ['street','After the rain','Wet road markings show through scattered glass, old papers and leaves caught under the wheels.'],
   ['stop','Pharmacy stop','A newspaper dispenser, mailbox, bench and parking meter line the edge of the pharmacy sidewalk.'],
   ['drain','Storm drain','Folded leaves collect against the iron grate. Look above the chipped curb for the abandoned lunch.'],
   ['bike','Fallen bicycle','A dropped bicycle with narrow spokes and red reflectors lies beside a knocked-over cone.'],
   ['cart','Shopping cart','A wire basket, swivel casters and the last cardboard box sit in the middle of the crosswalk.']
 ],
 Supplies:[
   ['bag','Field pack','Stitched webbing, a rolled blanket and side pockets give the backpack a recognizable outline.'],
   ['can','Field rations','Printed labels and ring pulls distinguish the two cans even up close.'],
   ['med','First aid','A soft medical bag, bandages and a bottle replace the square first-aid marker.'],
   ['fuse','Radio fuse','A hard case with protective corners, snap latches and a transmitter label marks each objective.'],
   ['fuelcan','Generator fuel','The bright metal can has stamped sides, raised grips and a threaded filler cap.'],
   ['bin','Supply crate','The crate sits just clear of the dumpster. Its timber slats and webbing straps surround a load of visible supplies.']
 ],
 Places:[
   ['cockpit','Driver’s seat','A new dashboard, radio, door trim and windshield frame the view from the forestry truck.'],
   ['gate','Last bus','The county bus on Route 8 has separate window bays, weathered panels and a destination sign.'],
   ['freight','Freight lane','A Northline truck and concrete barriers block the shoulder. Look for the reflectors and small solar warning lamps.'],
   ['pharmacy','First-aid aisle','Look for price strips on the shelves, printed medicine boxes and category symbols over the supplies.'],
   ['coffee','Orbit Diner','There are still menus and a cup on the table. The vinyl seats, wood grain and metal trim catch the light from outside.'],
   ['relay','North relay','Cables climb from the radio cabinet into the steel lattice. Dials, a channel readout and warning stripes mark the controls.']
 ],
 Camps:[
   ['camp','South Camp','Beside the Star Hotel, the green tent has a sagging rain fly, sewn panels and a rolled blanket under a caged lantern.'],
   ['campDawn','North Camp','The first light catches the orange canvas. Ropes and stakes hold the sides taut, with luggage packed by the entrance.'],
   ['coals','Burn barrel','A drum from Greyhaven Public Works holds the fire. Its smoke, sparks and flames follow the weather.'],
   ['post','Camp note','Tape holds the corners to a wooden noticeboard. The handwriting, coffee ring and drawing carry the same message as the original note.'],
   ['outfit','Field trunk','The red satchel rests on a relief trunk with metal latches and canvas straps. Empty tins and deliveries lie beside it.'],
   ['wireless','Portable radio','The last transmission is still on the dial. The radio at North Camp is tuned to 91.3 FM.']
 ]
}
const $=selector=>document.querySelector(selector)
const files=(id,side)=>images['../reports/street/'+id+'-'+side+'.webp']
const scenes=Object.values(groups).flat()
const pad=n=>String(n).padStart(2,'0')
const picker=$('.show input')
const groupsEl=$('#groups'),scenesEl=$('#scenes')
const caption=$('#comparison'),current=$('#place'),counter=$('#position')
let collection='',index=0,request=0
const groupButtons=[]
for(const [name,items] of Object.entries(groups)){
 const button=document.createElement('button')
 button.type='button'
 button.textContent=name
 button.onclick=()=>show(items[0][0])
 groupsEl.append(button)
 groupButtons.push({button,name})
}
function selectGroup(name){
 collection=name
 for(const pair of groupButtons)pair.button.setAttribute('aria-pressed',String(name===pair.name))
 const buttons=groups[name].map(([id,title],i)=>{
   const b=document.createElement('button')
   b.type='button';b.dataset.id=id
   const img=new Image(160,90)
   img.src=files(id,'preview')
   img.decoding='async';img.alt=''
   const label=document.createElement('span')
   label.textContent=title
   b.append(img,label)
   b.addEventListener('click',()=>show(id))
   b.addEventListener('keydown',e=>{
     const offset=['ArrowUp','ArrowLeft'].includes(e.key)?-1:['ArrowDown','ArrowRight'].includes(e.key)?1:0
     if(!offset)return
     e.preventDefault()
     const next=(i+offset+buttons.length)%buttons.length
     buttons[next].focus()
     show(buttons[next].dataset.id)
   })
   return b
 })
 scenesEl.replaceChildren(...buttons)
}
function slide(){
 const pct=+picker.value
 $('.show').style.setProperty('--split',pct+'%')
 picker.setAttribute('aria-valuetext',pct+'% before, '+(100-pct)+'% after')
}
picker.oninput=slide
slide()
async function show(id,mark=true){
 index=Math.max(0,scenes.findIndex(s=>s[0]===id))
 const [key,title,text]=scenes[index]
 const name=Object.keys(groups).find(n=>groups[n].includes(scenes[index]))
 if(name!==collection)selectGroup(name)
 for(const b of scenesEl.children)b.setAttribute('aria-pressed',String(b.dataset.id===key))
 const url=new URL(location.href)
 if(mark){
   url.searchParams.set('view',key)
   history.replaceState(null,'',url)
 }
 const ticket=++request
 $('#problem').hidden=true
 $('.show').setAttribute('aria-busy','true')
 const pair=['before','after'].map(side=>{
   const image=new Image(1920,1080)
   image.id=side;image.alt=title+' in Afterlight '+(side==='before'?'1.9':'1.10')
   image.src=files(key,side)
   return image
 })
 try{
   await Promise.all(pair.map(img=>img.decode()))
   if(ticket!==request)return
   for(const img of pair)$('#'+img.id).replaceWith(img)
   $('#oldImage').href=pair[0].src
   $('#newImage').href=pair[1].src
   current.textContent=title
   caption.textContent=text
   counter.textContent=pad(index+1)+' / '+pad(scenes.length)
 }catch{
   if(ticket===request)$('#problem').hidden=false
 }finally{
   if(ticket===request)$('.show').setAttribute('aria-busy','false')
 }
}
$('#next').onclick=()=>show(scenes[(index+1)%scenes.length][0])
$('#prev').onclick=()=>show(scenes[(index+scenes.length-1)%scenes.length][0])
show(new URL(location.href).searchParams.get('view'),false)
$('#offline').href=zip
loadFilm(video)
