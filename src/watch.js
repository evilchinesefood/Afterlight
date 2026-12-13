import arsenalGuide from '../reports/arsenal/Afterlight-1.8-Arsenal.pdf?url'
import guide from '../reports/blackout/Afterlight-1.7-Blackout.pdf?url'
import blackout from '../media/Afterlight-1.7-Blackout.mp4?url'
import previous from '../releases/1.7/Afterlight.zip?url'
import offline from '../releases/1.8/Afterlight-1.8-Arsenal.zip?url'
import {summary,after} from '../reports/arsenal/metrics.json'

const $=selector=>document.querySelector(selector)
const film=$('video'),start=$('#start')
$('#download').href=film.src
$('#arsenal-guide').href=arsenalGuide
$('#guide').href=guide
$('#offline').href=offline
$('#previous').href=previous
$('#blackout').href=blackout
start.hidden=false
start.onclick=()=>film.play().catch(()=>{start.hidden=true})
film.onplay=()=>{start.hidden=true}
film.onended=()=>{start.hidden=false}

const count=summary.after[0].runs
$('#method').textContent=count+' runs per scene in Chromium with audio on. Software WebGL rendered '+after.resolution.join(' × ')+'. '+(summary.after.every(s=>s.fps<60)?'All three scenes fell short of 60 FPS on this machine.':'The target is 60 FPS in every scene.')
for(const [i,area] of ['City','Forest','17 infected'].entries()){
 const a=summary.before[i],b=summary.after[i]
 const row=$('tbody').insertRow()
 const title=document.createElement('th')
 title.scope='row';title.textContent=area;row.append(title)
 for(const item of [a.fps.toFixed(1)+' FPS',b.fps.toFixed(1)+' FPS',b.p95.toFixed(1)+' ms']){
   row.insertCell().textContent=item
 }
}

const images=import.meta.glob('../reports/arsenal/preview/*.jpg',{eager:true,query:'?url',import:'default'})
const kits={
 vale:['Signal','Reserve','Hush'],rook:['Canopy','Leech','Anchor'],nyx:['Indigo','Surge','Anchor'],
 kite:['Glacier','Surge','Hush'],atlas:['Carbon','Reserve','Focus'],lumen:['Indigo','Leech','Focus']
}
function choose(button){
 const scene=button.dataset.scene
 const [finish,core,mod]=kits[scene]
 $('#finish').textContent='III  /  '+finish
 $('#comparison').textContent=button.textContent+'  ·  '+finish+' finish, '+core+' core and '+mod+' control mod.'
 for(const b of document.querySelectorAll('[data-scene]'))b.setAttribute('aria-pressed',String(button===b))
 for(const version of ['before','after']){
   const img=$('#'+version)
   img.alt=button.textContent+(version==='before'?' in its factory finish':' with the '+finish+' finish at grade III')
   img.src=images['../reports/arsenal/preview/'+scene+'-'+version+'.jpg']
 }
}
for(const button of document.querySelectorAll('[data-scene]'))button.onclick=()=>choose(button)
choose($('[aria-pressed="true"]'))
const slide=$('.show input')
slide.oninput=()=>$('.show').style.setProperty('--split',slide.value+'%')
slide.oninput()
