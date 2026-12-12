import './bagui.css'
import {createElement,Backpack,Soup,BatteryFull,BatteryCharging,Layers,Hammer,HeartPulse,BriefcaseMedical,Bandage,Footprints,Flashlight,Anvil,Zap,ArrowUpRight,Utensils} from 'lucide'

const icon=shape=>createElement(shape).outerHTML
const packs=['Satchel','Daypack','Expedition']
const supplies=[[Soup,'Rations'],[BatteryFull,'Cells'],[Anvil,'Scrap'],[Layers,'Cloth']]
const meters=[[HeartPulse,'Health'],[Utensils,'Fullness'],[Footprints,'Stamina'],[Flashlight,'Light']]
const actions=[
 [Soup,'Eat ration','+38 fullness','You need a ration'],
 [Zap,'Fit battery','+70 charge','You need a battery'],
 [BriefcaseMedical,'Apply medkit','+55 health','You need a medkit'],
 [Bandage,'Craft medkit','2 cloth  +  1 scrap'],
 [Hammer,'Craft boards','2 scrap'],
 [BatteryCharging,'Craft battery','3 scrap'],
 [ArrowUpRight,'Upgrade pack','2 cloth  +  3 scrap']
]

// Stitched canvas, buckles, side pouches and the Greyhaven trail patch.
const illustration=`<svg class="bag-art" viewBox="0 0 164 132" aria-hidden="true">
 <g stroke="#111819" stroke-width="3.5" stroke-linejoin="round">
 <path d="M66 15V10Q66 5 73 5H91Q98 5 98 10V15" fill="none" stroke="#a4ad92" stroke-width="6"/>
 <path fill="#4b594a" d="M21 56H143V119H21Z"/>
 <path fill="#7d8769" d="M20 56H144L148 73H16Z"/>
 <path fill="#737d60" d="M30 105V42L45 18L85 11L124 17L135 41V109L127 123H38Z"/>
 <path fill="#546047" d="M38 102V30L67 16L118 17L125 33V113H42Z"/>
 <path fill="#949b76" d="M31 27L44 15L81 12L119 15L133 27L128 48L81 57L36 48Z"/>
 <path fill="#899271" d="M41 119L44 78L52 72H112L121 78L124 119Z"/>
 <path fill="#62694e" d="M41 90H123V117H41Z"/>
 <path d="M46 82H117M30 99H22M138 99H145" fill="none"/>
 <path stroke="#28332e" stroke-width="12" d="M52 17V74M112 17V74"/>
 <path stroke="#c4934f" stroke-width="5" d="M52 16V74M112 16V74"/>
 <path fill="#abb7af" d="M44 39H60V53H44ZM104 39H120V53H104Z"/>
 <path stroke="#131d17" stroke-width="3" d="M47 46H57M107 46H117"/>
 <path fill="#e2a043" d="M69 25H95V44H69Z"/>
 <path stroke="none" fill="#222b24" d="M73 40L79 30L82 34L86 29L92 40Z"/>
 <path stroke="#baad81" stroke-dasharray="3 3" stroke-width="1.2" fill="none" d="M49 95H115V113H49Z"/>
 <path stroke="#303a30" stroke-width="4" d="M53 101H111M53 107H111"/>
 </g></svg>`

export function makeBagUI(){
 const ui=document.createElement('section')
 ui.id='bagUI'
 ui.hidden=true
 ui.setAttribute('aria-label','Backpack')
 ui.innerHTML=`<article>
 <div class="bag-banner"><div>${icon(Backpack)}<h3>Backpack</h3></div><span>Greyhaven &nbsp; / &nbsp; Field supplies</span></div>
 <div class="bag-grid">
  <div>
   <div class="bag-profile">${illustration}<div><div class="bag-cap"></div><div class="bag-name"></div><div class="bag-load"></div><div class="bag-slots"></div></div></div>
   <div class="bag-stocks">${supplies.map(([shape,label])=>`<div>${icon(shape)}<b></b><span>${label}</span></div>`).join('')}</div>
   <div class="bag-outside">${icon(BriefcaseMedical)}<span></span>${icon(Hammer)}<span></span></div>
   <div class="bag-meters">${meters.map(([shape,label])=>`<div>${icon(shape)}${label}<i></i><b></b></div>`).join('')}</div>
  </div>
  <div class="bag-list" role="listbox" aria-label="Actions">${actions.map(([shape,title,cost],i)=>`
    ${i===0?'<div class="bag-group">Use supplies</div>':i===3?'<div class="bag-group">Crafting</div>':''}
    <div class="bag-action" role="option">${icon(shape)}<b>${title}</b><span>${cost}</span></div>`).join('')}
    <div class="bag-tip" aria-live="polite"></div>
  </div>
 </div>
 <div class="bag-hints"><span><kbd>W</kbd><kbd>S</kbd> or <kbd>↑</kbd><kbd>↓</kbd> Select</span><span><kbd>Enter</kbd> Confirm</span><span><kbd>I</kbd> Close</span></div>
 </article>`
 document.getElementById('hud').append(ui)
 const find=s=>ui.querySelector('.bag-'+s)
 const rows=ui.querySelectorAll('.bag-action'),stock=ui.querySelectorAll('.bag-stocks b'),status=ui.querySelectorAll('.bag-meters div')
 const pct=n=>Math.max(0,Math.min(100,Math.ceil(n)))
 let previous=''
 return function render(open,bag,stats){
   if(!open){if(!ui.hidden)ui.hidden=true;return}
   ui.hidden=false
   const {food,battery,scrap,cloth,level,hunger,used,capacity,selection}=bag
   const {life,charge,boards,packs:med,msg,stamina}=stats
   const counts=[food,battery,scrap,cloth]
   const values=[life,hunger,stamina,charge].map(pct)
   const key=[...counts,...values,level,used,capacity,selection,boards,med,msg].join('|')
   if(previous===key)return
   previous=key
   find('cap').textContent='Tier 0'+(level+1)+'  /  03'
   find('name').textContent=packs[level]
   find('load').textContent=used+' / '+capacity+' slots'
   const line=find('slots')
   line.style.setProperty('--slots',capacity)
   line.style.setProperty('--load',100*used/capacity+'%')
   stock.forEach((b,i)=>{b.textContent=counts[i];b.parentElement.classList.toggle('empty',counts[i]===0)})
   find('outside span').textContent=med+' medkit'+(med===1?'':'s')
   find('outside span:last-child').textContent=boards+' board'+(boards===1?'':'s')
   status.forEach((row,i)=>{
     row.querySelector('b').textContent=values[i]+'%'
     row.querySelector('i').style.setProperty('--load',values[i]+'%')
     row.classList.toggle('low',values[i]<25)
   })
   const needed=[food,battery,med,cloth>=2&&scrap,scrap>=2,scrap>=3,cloth>=2&&scrap>=3]
   const full=[hunger>=99.5,charge>=99.5,life>=100,false,false,false,level>=2]
   rows.forEach((row,i)=>{
     row.setAttribute('aria-selected',String(i===selection))
     row.setAttribute('aria-disabled',String(!needed[i]||full[i]))
     if(i===6)row.lastChild.textContent=level>=2?'Maximum tier':actions[i][2]
   })
   const notes=['Fullness restored','Flashlight fully charged','Health restored','','','','Backpack fully upgraded']
   const ready=['Consumes one ration','Consumes one cell','Consumes one medkit','Makes one medkit','Reinforce an entrance with B','Makes one spare cell','Next pack  /  '+packs[level+1]]
   find('tip').textContent=msg||(full[selection]?notes[selection]:needed[selection]?ready[selection]:actions[selection][3]||'Insufficient materials')
 }
}
