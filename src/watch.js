import {loadFilm,comparison} from './watch-controls.js'
import showcase from '../media/Afterlight-1.9-Restless.mp4?url'
import guide from '../reports/blackout/Afterlight-1.7-Blackout.pdf?url'
import arsenalGuide from '../reports/arsenal/Afterlight-1.8-Arsenal.pdf?url'
import offline from '../releases/1.9/Afterlight-1.9-Restless.zip?url'
import report from '../reports/restless/summary.json'
import portraits from '../reports/restless/portraits.jpg?url'

const $=selector=>document.querySelector(selector)
$('#arsenal-guide').href=arsenalGuide
$('#guide').href=guide
$('#offline').href=offline
const group=$('.wide img'),description=$('#group-note')
const street={src:group.src,alt:group.alt,note:description.textContent}
$('#full').href=$('.wide').href=street.src
for(const button of document.querySelectorAll('[data-group]'))button.onclick=()=>{
 const close=button.dataset.group==='portraits'
 for(const b of document.querySelectorAll('[data-group]'))b.setAttribute('aria-pressed',String(b===button))
 group.width=close?3456:2560
 group.height=close?2304:1440
 group.alt=close?'Close-ups of all 24 infected on Main Street in a grid of six columns and four rows':street.alt
 description.textContent=close?'Read from left to right. The first seven portraits match the front row in the street view, the next eight the middle row, and the last nine the back.':street.note
 group.src=$('#full').href=$('.wide').href=close?portraits:street.src
}
loadFilm(showcase)

const images=import.meta.glob('../reports/restless/*-{before,after}.jpg',{eager:true,query:'?url',import:'default'})
const captions={
 lineup:'Six infected at rest. Look at where the wrists fall relative to the hips.',
 faces:'The construction worker and the woman in the striped dress. Look for the jaw, hairline and damaged eye.',
 attack:'A security guard reaches for the player. The shoulders turn before the hand comes forward.',
 cal:'Cal at South Camp. His shoulders, elbows and wrists move independently as he turns.',
 mara:'Mara at Greyhaven Hospital. Her hands rest alongside her thighs.',
 medic:'Mara up close. The collar, buttons, badge and stethoscope follow the fitted uniform.'
}
function choose(button){
 const scene=button.dataset.scene
 $('#comparison').textContent=captions[scene]
 for(const item of document.querySelectorAll('[data-scene]')){
   item.setAttribute('aria-pressed',String(item===button))
 }
 for(const version of ['before','after']){
   const img=$('#'+version)
   img.alt=button.textContent+' in Afterlight '+(version==='before'?'1.8':'1.9')
   img.src=images['../reports/restless/'+scene+'-'+version+'.jpg']
   $(version==='before'?'#oldImage':'#newImage').href=img.src
 }
}
for(const b of document.querySelectorAll('[data-scene]'))b.onclick=()=>choose(b)
choose($('[data-scene][aria-pressed="true"]'))
comparison()

function showResults(button){
 const cpu=button.dataset.profile==='assist'
 const info=cpu?report.assist:report
 for(const item of document.querySelectorAll('[data-profile]')){
   item.setAttribute('aria-pressed',String(item===button))
 }
 $('#method').textContent=info.method
 const headings=$('thead tr').cells
 headings[1].textContent=cpu?'Uncapped':'1.8'
 headings[2].textContent=cpu?'60 Hz':'1.9'
 $('tbody').replaceChildren()
 const rate=n=>n==null?'—':n.toFixed(1)+' FPS'
 for(const {name,oldFps,rawFps,fps,p95} of info.rows){
   const row=$('tbody').insertRow()
   const title=document.createElement('th')
   title.scope='row';title.textContent=name;row.append(title)
   for(const value of [rate(cpu?rawFps:oldFps),rate(fps),p95.toFixed(1)+' ms']){
     row.insertCell().textContent=value
   }
 }
}
if(!report.assist)$('.profiles').hidden=true
for(const b of document.querySelectorAll('[data-profile]'))b.onclick=()=>showResults(b)
showResults($('[data-profile="webgl"]'))
