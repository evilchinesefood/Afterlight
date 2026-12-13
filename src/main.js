import {loadSlot,forget,record} from './saves'
import './style.css'
import {createElement,Play,Settings,Keyboard,MapPin,Volume2,VolumeX,Maximize,Minimize,X,LogOut,Users,Skull,Clock,Plus,BriefcaseMedical,Diamond,ArrowUpRight} from 'lucide'
const icons={play:Play,settings:Settings,keys:Keyboard,pin:MapPin,expand:Maximize,close:X,exit:LogOut,credits:Users,skull:Skull,clock:Clock,cross:Plus,kit:BriefcaseMedical,target:Diamond,arrow:ArrowUpRight}
export const $=id=>document.getElementById(id)
for(const i of document.querySelectorAll('[data-i]')) i.replaceWith(createElement(icons[i.dataset.i]))
const rnd=Math.random
function wear(w,h,edge){
 const c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=w;c.height=h;g.fillRect(0,0,w,h)
 g.globalCompositeOperation='destination-out'
 for(let i=0;i<w*h*.038;i++){
   let x=rnd()*w,y=rnd()*h,r=.2+rnd()**6*3
   g.globalAlpha=rnd()*(edge?.48:.95)
   for(let k=0;k<r*4;k++)g.fillRect(x+rnd()*r*2,y+rnd()*r,r*rnd(),r*rnd())
 }
 if(edge){
   g.globalAlpha=1
   for(let i=0;i<w;i++){
     g.fillRect(i,0,2,rnd()**3*5);g.fillRect(i,h,2,-(rnd()**3)*5)
     g.fillRect(0,i,3+rnd()**6*12,2);g.fillRect(w,i,-3-rnd()**6*14,2)
   }
 }
 document.documentElement.style.setProperty(edge?'--edges':'--wear','url('+c.toDataURL()+')')
}
wear(1230,250,false);wear(550,128,true)
for(let i=0;i<74;i++){
 let b=document.createElement('b'),s=rnd()*2.5+.75
 b.style.cssText='left:'+rnd()*96+'%;top:'+(42+rnd()*87)+'%;width:'+s+'px;height:'+s*.65+'px;animation-duration:'+(6+rnd()*13)+'s;animation-delay:-'+rnd()*20+'s'
 $('sparks').append(b)
}
$('bindings').innerHTML=[['Move','W A S D'],['Look','Mouse'],['Fire / Aim','LMB / RMB'],['Sprint / Jump','Shift / Space'],['Search / Open / Activate','E'],['Reload / Shove','R / F'],['Weapons','1–6 / Wheel'],['Armory / upgrades','U'],['Inspect','X'],['Crouch / throw noise lure','C / L'],['Field radio / track call','J / Y'],['Radio navigation','Arrows / Enter'],['Withdraw from locker','R'],['Use medkit','H'],['District map','M / Tab'],['Flashlight','T'],['Barricade / remove','B'],['Backpack / eat','I / Q'],['Rest at safehouse','G'],['Enter / exit truck','V'],['Drive / brake','WASD / Space'],['Save run','K'],['Dialogue','1 / 2 / 3'],['Pause','Esc / P']].map(([a,b])=>'<div>'+a+'<kbd>'+b+'</kbd></div>').join('')
let saved={}
try{saved=JSON.parse(localStorage.afterlight||"{}")}catch{}
const opts=Object.assign({volume:65,sens:80,quality:'auto',showfps:false,muted:false},saved)
const profiling=new URLSearchParams(location.search).get("benchmark")==="1"
let game,audio,ended=false,playing=false,loading=false
const modes={
 blackout:['Blackout','Restore four power stations. Hold the last one through the storm.'],
 story:['The last broadcast','Find the missing convoy. Decide who gets out.'],
 extract:['Last signal','Recover two fuses and hold the forest relay for rescue.'],
 endless:['Endless survival','Survive as many days as you can. Find daily relief drops.']
}
let slot,supportIssue=false
function select(mode){
 opts.mode=mode
 slot=loadSlot(mode)
 for(const button of document.querySelectorAll('#modes button'))button.setAttribute('aria-pressed',button.dataset.mode===mode)
 $('brief').textContent=modes[mode][1]
 $('resume').hidden=!slot
 if(slot)$('slot').textContent='Day '+slot.day+'    /    '+slot.life+' HP   /   '+slot.kills+' kills'
 else if(mode==='endless'&&record())$('brief').textContent='Best day '+record()+'    ·    Find a fresh relief drop each day.'
 $('play').querySelector('span').textContent=slot?'Continue':'Start survival'
 $('loading').querySelector('h2').textContent=modes[mode][0]
 $('loading').querySelector('p').textContent=slot?'Returning to Greyhaven on day '+slot.day+'…':modes[mode][1]
 update()
}
for(const b of document.querySelectorAll('#modes button'))b.onclick=()=>select(b.dataset.mode)
$('fresh').onclick=()=>{
 if(!confirm('Replace this mode’s saved run and start over?'))return
 forget(opts.mode);select(opts.mode);play()
}
$('world').addEventListener('assist-unavailable',()=>{
 supportIssue=true
 $('quality').querySelector('[value="cpu"]').disabled=true
 $('quality').value=opts.quality
 $('cpuHint').textContent='CPU assist is unavailable here. The other graphics settings still work.'
 update()
})
if(profiling){
 $('device-test').hidden=true
 opts.mode='extract'
 $('modes').hidden=$('controls').hidden=true
 $('tag').textContent='Greyhaven   /   Performance test'
 $('brief').textContent='City, forest and a fight with 24 infected. Keep this tab in view. Your saves stay untouched.'
 $('loading').querySelector('h2').textContent='Performance test'
 $('loading').querySelector('p').textContent='Preparing three scenes at your selected graphics setting.'
 $('play').querySelector('span').textContent='Run benchmark'
 $('exit').hidden=false
 update()
}else select(import.meta.env.DEV&&location.search.includes('test')?'extract':Object.hasOwn(modes,opts.mode)?opts.mode:'blackout')
window.addEventListener('pagehide',()=>{if(playing)game.save()})
function update(){
 $('cpuHint').hidden=!supportIssue&&opts.quality!=='cpu'
 if(!profiling)try{localStorage.afterlight=JSON.stringify(opts)}catch{}
 $('sound').replaceChildren(createElement(opts.muted||!opts.volume?VolumeX:Volume2))
 $('sound').ariaLabel=opts.muted||!opts.volume?'Unmute audio':'Mute audio'
 audio?.volume(opts.muted?0:opts.volume/100)
}
update()
$('sound').onclick=()=>{opts.muted=!opts.muted;if(!opts.volume){opts.muted=false;opts.volume=65;$('volume').value=65}update()}
$('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})
document.onfullscreenchange=()=>$('expand').replaceChildren(createElement(document.fullscreenElement?Minimize:Maximize))
const panel=$('panel')
for(const [b,d] of [['controls','help'],['settings','options'],['credits','about']]){
 $(b).onclick=()=>{
  panel.querySelector('h3').textContent=$(b).textContent
  for(const e of panel.querySelectorAll(':scope>div'))e.hidden=e.id!==d
  panel.showModal()
 }
}
$('close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel && !e.target.matches(':hover'))panel.close()}
for(const id of ['volume','sens','quality','showfps']){
 let el=$(id),check=id==='showfps'
 el[check?'checked':'value']=opts[id]
 el.oninput=()=>{
   opts[id]=check?el.checked:id==='quality'?el.value:+el.value
   if(id==='volume')opts.muted=false
   update()
 }
}
$('exit').onclick=()=>profiling?location.assign(location.pathname):location.reload()
function menu(stop,win=false){
 if(!playing)return
 playing=false;ended=stop
 game.pause()
 let stored
 if(!stop){audio.pause();stored=game.save()}
 else if(win||opts.mode==='endless')forget(opts.mode)
 if(stop)slot=loadSlot(opts.mode)
 if(stop){audio.update(0,0);audio.play(win?'win':'lose')}
 document.exitPointerLock?.()
 $('menu').className='session';$('menu').hidden=false;$('hud').hidden=true
 $('title').hidden=$('credits').hidden=true
 $('result').hidden=$('exit').hidden=false
 $('device-test').hidden=true
 $('status').textContent=game.zone()
 const ending=win&&game.ending
 $('summary').textContent=ending?ending[0]:stop?(win?'Evacuated':'You died'):'Paused'
 $('epilogue').hidden=!ending&&stop
 $('epilogue').textContent=ending?ending[1]:stored?'Progress saved on this device.':'Browser storage unavailable. Progress could not be saved.'
 $('stats').textContent=game.stats()
 $('play').querySelector('span').textContent=stop?(slot?'Load save':'Play again'):'Resume'
}
document.onpointerlockchange=()=>{if(!document.pointerLockElement&&playing&&game.locked&&!game.armoryOpen)menu(false);else if(document.pointerLockElement&&game)game.locked=true}
window.addEventListener('blur',()=>{if(playing)menu(false)})
document.addEventListener('keydown',e=>{if(playing&&(e.code==='KeyP'||e.code==='Escape'&&!game.armoryOpen))menu(false)})
async function play(){
 if(loading||playing)return
 loading=true
 document.activeElement?.blur()
 if(!profiling)$('world').requestPointerLock?.()?.catch(()=>{})
 const firstLaunch=!game
 if(firstLaunch){
  $('menu').hidden=true
  $('loading').hidden=false
  try{
   const [{makeAudio},{createGame}]=await Promise.all([import('./audio.js'),import('./game.js')])
   audio=makeAudio();audio.start();update()
   game=await createGame(opts,audio,win=>menu(true,win),profiling)
   if(profiling){
     const {benchmark}=await import('./benchmark.js')
     $('menu').hidden=$('loading').hidden=true
     $('hud').hidden=false
     try{await benchmark(game.testScene)}finally{game.pause();audio.pause()}
     return
   }
  }catch(err){
   console.error(err);$('loading').hidden=false;$('loadtext').textContent='Unable to start. Enable WebGL 2 and reload. '+err.message;document.exitPointerLock?.();return
  }
 }
 if(slot&&(firstLaunch||ended)){
   try{game.restore(slot)}catch(e){console.error(e);game.reset()}
 }else if(ended)game.reset()
 audio.start()
 game.locked=!!document.pointerLockElement
 $('menu').hidden=$('loading').hidden=true
 $('hud').hidden=false;playing=true;loading=ended=false
 game.start()
}
$('play').onclick=play
