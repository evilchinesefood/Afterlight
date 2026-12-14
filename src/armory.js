import {createElement,Anvil,Box,Check,ChevronsUp,Crosshair,Focus,HeartPulse,
 LockKeyhole,MapPin,Mouse,PackageOpen,RotateCcw,SlidersHorizontal,Volume1,Wrench,X,Zap} from 'lucide'
import {weapons,finishes,ranks,slots,configure,proposal} from './arsenal.js'
import {showroom} from './showroom.js'
import './armory.css'

const icons={Anvil,Box,Check,ChevronsUp,Crosshair,Focus,HeartPulse,LockKeyhole,MapPin,
 Mouse,PackageOpen,RotateCcw,SlidersHorizontal,Volume1,Wrench,X,Zap}
const icon=n=>'<i data-icon="'+n+'"></i>'
function decorate(parent){
 for(const i of parent.querySelectorAll('[data-icon]'))i.replaceWith(createElement(icons[i.dataset.icon]))
}
const maxCapacity=Math.max(...weapons.map(w=>w.extended))
const rows=['rank','core','control','finish']
const digits=n=>String(n).padStart(2,'0')
const wrap=(v,n)=>(v+n)%n
const keys=[['PackageOpen','Zap','Box','HeartPulse'],['SlidersHorizontal','Crosshair','Volume1','Focus']]
function controls(slot){
 const core=slot==='core'
 return `<div class="ar-label">${core?'Core':'Control'} <span data-fitted="${slot}"></span></div>
   <div class="ar-options">${slots[slot].map((m,i)=>`<button data-slot="${slot}" data-id="${i}" style="--chip:${m.color||'#adbbb8'}">${icon(keys[+!core][i])}${m.name}<small></small></button>`).join('')}</div>`
}
function template(){
 return `<div class="ar-shell">
  <div class="ar-head">
   <div class="ar-title"><b></b><h2 id="ar-heading">Armory</h2><span class="ar-owned"></span></div>
   <div class="ar-tools"><span class="ar-bench">${icon('Anvil')}<span></span></span><span class="ar-scrap">${icon('Wrench')}<b></b> Scrap</span>
    <button data-action="close" aria-label="Close armory">${icon('X')}</button></div>
  </div>
  <div class="ar-body">
   <div class="ar-rack" role="group" aria-label="Weapon selection">${weapons.map((w,i)=>`
     <button data-gun="${i}"><kbd>${i+1}</kbd><span>${w.name}<small>${w.role}</small></span><b></b></button>`).join('')}
   </div>
   <div class="ar-show">
    <div class="ar-identity"><h3></h3><span></span><em></em></div>
    <div class="ar-stage">
     <div class="ar-grid"></div>
     <div class="ar-shadow"></div>
     <canvas aria-label="Drag to rotate the model. Scroll to zoom and double-click to reset."></canvas>
     <button data-action="reset" aria-label="Reset view">${icon('RotateCcw')}</button>
     <div class="ar-guide">${icon('Mouse')} Drag to rotate &nbsp; / &nbsp; Scroll to zoom</div>
    </div>
    <div class="ar-hint"></div>
    <div class="ar-stats"></div>
    <div class="ar-use"><div></div><button data-action="use"></button></div>
   </div>
   <div class="ar-panel">
    <button data-slot="rank" data-id="0">${icon('ChevronsUp')}<span></span><small></small></button>
    ${controls('core')}${controls('control')}
    <div class="ar-label">Finish <span data-fitted="finish"></span></div>
    <div class="ar-paints">${finishes.map((p,i)=>`<button data-slot="finish" data-id="${i}" title="${p.name}" aria-label="${p.name}" style="--ink:${p.color};--stripe:${p.trim||'#a0a4a2'}"></button>`).join('')}</div>
    <div class="ar-info" aria-live="polite"><b></b><span></span></div>
    <button data-action="apply"></button>
   </div>
  </div>
  <div class="ar-keys"><span><kbd>1–6</kbd> Select</span><span><kbd>↑ ↓ ← →</kbd> Preview</span><span><kbd>Enter</kbd> Confirm</span><span><kbd>U</kbd> Return to game</span></div>
 </div>`
}
function stats(i,current,next){
 const zoom=w=>(Math.tan(Math.PI/5)/Math.tan((72-w.zoom)*Math.PI/360)).toFixed(1)
 const stats=[
   ['Damage',w=>w.damage,145,i===1?'×10':''],
   ['Capacity',w=>w.mag,maxCapacity,''],
   ['Spread',w=>(w.spread*w.steady*180/Math.PI).toFixed(2),5,'°',true],
   ['Zoom',zoom,3.6,'×'],
   ['Sound',w=>w.hush?12:39,48,' m',true]
 ]
 return stats.map(([name,get,limit,unit,lower])=>{
    const a=get(current),b=get(next),d=b-a
    const change=d===0?'':(d>0)!==!!lower?'up':'down'
    return `<div class="${change}"><small>${name}</small><b>${d?'<s>'+a+'</s> ':''}${b}${unit}</b>
     <div><i style="width:${Math.min(100,Math.max(3,b/limit*100))}%"></i></div></div>`
 }).join('')
}
export function armory(api){
 let root,view,index,row,col,message=''
 const $=s=>root.querySelector(s)
 const active=()=>!!root&&!root.hidden
 function build(){
   root=document.createElement('section')
   root.id='armory';root.tabIndex=-1
   root.setAttribute('role','dialog');root.setAttribute('aria-modal','true')
   root.setAttribute('aria-labelledby','ar-heading')
   root.innerHTML=template()
   decorate(root);document.body.append(root)
   view=showroom($('canvas'),api.presentation)
   root.onclick=e=>{
     const b=e.target.closest('button')
     if(!b)return
     if(e.detail)root.focus({preventScroll:true})
     if(b.hasAttribute('data-gun'))return select(+b.dataset.gun)
     if(b.dataset.slot){
       row=rows.indexOf(b.dataset.slot);col=+b.dataset.id
       message='';refresh()
       return
     }
     const cmd=b.dataset.action
     if(cmd==='use')use()
     if(cmd==='close')close()
     if(cmd==='reset')view.reset()
     if(cmd==='apply')apply()
   }
 }
 function select(i){
   index=i;row=-1;col=0;message=''
   refresh()
 }
 function refresh(){
   const {owned,arms,index:held,kits,mag,reserve,bag,bench,locations,pin}=api.state()
   const slot=rows[row],kit=kits[index]
   const item=row<0?{after:kit,installed:true,price:0,name:'Loadout',
     hint:'Select a mod or finish to preview it. Unlocked mods can be swapped for free.'}:proposal(kit,slot,col)
   const now=arms[index],future=configure(index,item.after)
   const locked=!owned[index],tracked=pin===index
   $('.ar-owned').textContent=digits(owned.filter(Boolean).length)+' / 06 found'
   $('.ar-scrap b').textContent=digits(bag.scrap)
   $('.ar-bench span').textContent=bench?'Workbench online':'Field kit'
   $('.ar-bench').classList.toggle('online',bench)
   for(const b of root.querySelectorAll('[data-gun]')){
     const n=+b.dataset.gun
     b.setAttribute('aria-pressed',n===index)
     b.classList.toggle('locked',!owned[n])
     b.querySelector('b').innerHTML=pin===n?icon('MapPin'):!owned[n]?icon('LockKeyhole'):held===n?icon('Check'):ranks[kits[n].rank]
   }
   $('.ar-identity h3').textContent=now.name
   $('.ar-identity span').textContent=now.role+'  /  '+ranks[kit.rank]
   $('.ar-identity em').textContent=locked?'Unclaimed':item.installed?'Fitted':'Preview'
   $('.ar-hint').textContent=now.hint
   $('.ar-stats').innerHTML=stats(index,now,future)
   const loc=locations[index]
   $('.ar-use div').innerHTML=locked?icon('MapPin')+(loc?loc.name+' &nbsp;·&nbsp; '+loc.d+' m':now.place):icon('Box')+mag[index]+' loaded &nbsp; / &nbsp; '+reserve[index]+' spare'
   const useButton=$('[data-action=use]')
   useButton.innerHTML='<kbd>E</kbd>'+(locked?(tracked?'Stop tracking':'Track on map'):held===index?'Continue':'Equip')
   const rank=proposal(kit,'rank',0)
   $('[data-slot=rank] span').textContent=kit.rank===2?'Grade III  ·  Max':'Upgrade to '+rank.name
   $('[data-slot=rank] small').textContent=rank.price?rank.price+' scrap':''
   for(const s of ['core','control','finish']){
     const all=s==='finish'?finishes:slots[s]
     const next=s===slot?col:kit[s]
     $('[data-fitted='+s+']').textContent=(next!==kit[s]?all[kit[s]].name+' → ':'')+all[next].name
   }
   for(const b of root.querySelectorAll('[data-slot]')){
     const s=b.dataset.slot,id=+b.dataset.id
     const selected=s===slot&&id===col
     b.setAttribute('aria-pressed',selected)
     b.classList.toggle('fitted',s!=='rank'&&kit[s]===id)
     if(s==='core'||s==='control'){
       const {price,installed}=proposal(kit,s,id)
       b.querySelector('small').innerHTML=installed?icon('Check'):price?price:''
       b.title=slots[s][id].hint
     }
   }
   const needsBench=item.bench&&!bench,short=item.price>bag.scrap
   const applyButton=$('[data-action=apply]')
   const problem=locked||item.installed||needsBench||short
   let action=locked?'Find this gun':row<0?'Select a change':item.installed?(slot==='rank'?'Max grade':'Fitted'):needsBench?'Needs workbench':
     short?'Need '+(item.price-bag.scrap)+' more scrap':slot==='rank'?'Upgrade':slot==='finish'?'Apply finish':!col?'Remove mod':item.price?'Unlock & fit':'Fit mod'
   if(!problem)action='<kbd>Enter</kbd>'+action
   if(item.price&&!problem)action+='<b>'+item.price+' scrap</b>'
   applyButton.disabled=problem
   applyButton.innerHTML=action
   $('.ar-info b').textContent=message||item.name
   $('.ar-info span').textContent=needsBench?'Build a workbench with J in a safehouse, then open U inside.':item.hint
   decorate(root)
   view.show(index,item.after)
 }
 function apply(){
   if(!api.state().owned[index]){use();return}
   if($('[data-action=apply]').disabled)return
   const err=api.install(index,rows[row],col)
   message=err||(row===0?'Grade upgraded':row===3?'Finish applied':col?'Mod fitted':'Mod removed')
   if(!row)row=-1
   refresh()
 }
 function use(){
   api.use(index);close()
 }
 function open(){
   if(active())return
   if(!root)build()
   root.hidden=false;root.focus({preventScroll:true})
   select(api.state().index)
 }
 function close(resume=true){
   if(!active())return
   view.hide();root.hidden=true
   if(resume)api.resume()
 }
 function tab(backward){
   const buttons=[...root.querySelectorAll('button:enabled')]
   const n=buttons.indexOf(document.activeElement)
   buttons[wrap((n<0&&backward?0:n)+(backward?-1:1),buttons.length)].focus()
 }
 function input(code){
   if(code==='KeyU'||code==='Escape')return close()
   if(code==='KeyE')return use()
   if(/^Digit[1-6]$/.test(code))return select(+code.at(-1)-1)
   if(code==='Enter'||code==='Space'){
     if(document.activeElement?.matches('#armory button'))document.activeElement.click()
     else apply()
     return
   }
   root.focus({preventScroll:true});message=''
   if(code==='ArrowUp'||code==='KeyW'||code==='ArrowDown'||code==='KeyS'){
     const d=['ArrowUp','KeyW'].includes(code)?-1:1
     row=wrap(row<0?d<0?rows.length-1:0:row+d,rows.length)
     col=api.state().kits[index][rows[row]]||0
     if(!row)col=0
   }else if(['ArrowRight','ArrowLeft','KeyA','KeyD'].includes(code)){
     const d=code==='ArrowRight'||code==='KeyD'?1:-1
     if(row<=0)return select(wrap(index+d,weapons.length))
     col=wrap(col+d,row===3?finishes.length:4)
   }else return
   refresh()
 }
 return {get active(){return active()},input,open,close,tab}
}
