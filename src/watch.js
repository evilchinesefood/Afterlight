import {summary,after} from '../reports/close-quarters/metrics.json'

const $=selector=>document.querySelector(selector)
const film=$('video'),start=$('#start')
$('#download').href=film.src
start.hidden=false
start.onclick=()=>film.play().catch(()=>{start.hidden=true})
film.onplay=()=>{start.hidden=true}
film.onended=()=>{start.hidden=false}

const count=summary.after[0].runs
$('#method').textContent=count+' runs per scene in Chromium with audio on. Software WebGL rendered '+after.resolution.join(' × ')+'. All three scenes fell short of 60 FPS on this machine.'
for(const [i,area] of ['City','Forest','17 infected'].entries()){
 const a=summary.before[i],b=summary.after[i]
 const row=$('tbody').insertRow()
 const title=document.createElement('th')
 title.scope='row';title.textContent=area;row.append(title)
 for(const item of [a.fps.toFixed(1)+' FPS',b.fps.toFixed(1)+' FPS',b.p95.toFixed(1)+' ms']){
   row.insertCell().textContent=item
 }
}

const images=import.meta.glob('../reports/close-quarters/preview/*.jpg',{eager:true,query:'?url',import:'default'})
function choose(button){
 const scene=button.dataset.scene
 for(const b of document.querySelectorAll('[data-scene]'))b.setAttribute('aria-pressed',String(button===b))
 for(const version of ['before','after']){
   const img=$('#'+version)
   img.alt=button.textContent+' at High quality, '+version+' the update'
   img.src=images['../reports/close-quarters/preview/'+scene+'-'+version+'.jpg']
 }
}
for(const button of document.querySelectorAll('[data-scene]'))button.onclick=()=>choose(button)
choose($('[aria-pressed="true"]'))
const slide=$('.show input')
slide.oninput=()=>$('.show').style.setProperty('--split',slide.value+'%')
slide.oninput()
