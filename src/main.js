import './style.css'
import {createElement,Play,Settings,Keyboard,MapPin,Volume2,VolumeX,Maximize,Minimize,X,LogOut,Users,Skull,Clock,Plus,BriefcaseMedical,Diamond} from 'lucide'
const icons={play:Play,settings:Settings,keys:Keyboard,pin:MapPin,expand:Maximize,close:X,exit:LogOut,credits:Users,skull:Skull,clock:Clock,cross:Plus,kit:BriefcaseMedical,target:Diamond}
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
$('bindings').innerHTML=[['Move','W A S D'],['Look','Mouse'],['Fire / Aim','LMB / RMB'],['Sprint / Jump','Shift / Space'],['Search / Open / Activate','E'],['Reload / Shove','R / F'],['Weapons','1 2 3 / Wheel'],['Use medkit','H'],['District map','M / Tab'],['Flashlight','T'],['Barricade / remove','B'],['Backpack / eat','I / Q'],['Rest at safehouse','G'],['Enter / exit truck','V'],['Drive / brake','WASD / Space'],['Pause','Esc / P']].map(([a,b])=>'<div>'+a+'<kbd>'+b+'</kbd></div>').join('')
let saved={}
try{saved=JSON.parse(localStorage.afterlight||"{}")}catch{}
const opts=Object.assign({volume:65,sens:80,quality:'auto',showfps:false,muted:false},saved)
let game,audio,ended=false,playing=false,loading=false
function update(){
 try{localStorage.afterlight=JSON.stringify(opts)}catch{}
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
$('exit').onclick=()=>location.reload()
function menu(stop,win=false){
 if(!playing)return
 playing=false;ended=stop
 game.pause()
 if(!stop)audio.pause()
 else {audio.update(0,0);audio.play(win?'win':'lose')}
 document.exitPointerLock?.()
 $('menu').className='session';$('menu').hidden=false;$('hud').hidden=true
 $('title').hidden=$('credits').hidden=true
 $('result').hidden=$('exit').hidden=false
 $('status').textContent=game.zone()
 $('summary').textContent=stop?(win?'Evacuated':'You died'):'Paused'
 $('stats').textContent=game.stats()
 $('play').querySelector('span').textContent=stop?'Try again':'Resume'
}
document.onpointerlockchange=()=>{if(!document.pointerLockElement&&playing&&game.locked)menu(false);else if(document.pointerLockElement&&game)game.locked=true}
window.addEventListener('blur',()=>{if(playing)menu(false)})
document.addEventListener('keydown',e=>{if(playing&&(e.code==='KeyP'||e.code==='Escape'))menu(false)})
async function play(){
 if(loading||playing)return
 loading=true
 $('world').requestPointerLock?.()?.catch(()=>{})
 if(!game){
  $('loading').hidden=false
  try{
   const [{makeAudio},{createGame}]=await Promise.all([import('./audio.js'),import('./game.js')])
   audio=makeAudio();audio.start();update()
   game=await createGame(opts,audio,win=>menu(true,win))
  }catch(err){
   console.error(err);$('loadtext').textContent='Unable to start. Enable WebGL 2 and reload. '+err.message;document.exitPointerLock?.();return
  }
 }
 if(ended)game.reset()
 audio.start()
 game.locked=!!document.pointerLockElement
 $('menu').hidden=$('loading').hidden=true
 $('hud').hidden=false;playing=true;loading=ended=false
 game.start()
}
$('play').onclick=play
