import './journal.css'

// The field sketch is drawn in the same blue ink as the signed page.
const sketch=`<svg viewBox="0 0 216 76" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
  <g stroke-width="1.65">
    <path d="M3 61l12-5 10 2 14-9 18 5 10-6 7 1 13-6 13 4 5-2 13 4 13-4 12 3 19-10 7 2 9-4 7 2 11-5 16 3M8 65l26-4 10 1 15-3m35 1 16-3 13 2 10-3 16 1m18-10 24-5 12 1"/>
    <path d="M70 57l8-44 11 41m-15-9 11-5-9-9 5-9-5 1 7 7-9 10 13 8-16 7m7-39-1-9m-5 5 10-1M69 54l-3 4m21-6 6 2"/>
    <circle cx="77" cy="10" r="2.5"/>
    <path d="M69 6q-4 6 0 10M63 3q-7 8 0 16m22-14q5 6 1 10m5-13q7 8 1 16" />
    <path d="M26 59l-1-33m0 2-6 11 7-4 7 5-7-12m-1 5-9 16 11-6 9 4-10-13m-1 8L13 56l14-6 12 6-9-10M44 56V34l-6 10 7-4 6 6-7-11m0 7-8 11 8-3 9 3-9-11M113 52l-1-22m0 0-5 9 5-2 8 3-7-10m-1 7-9 11 9-5 11 5-9-11" />
  </g>
  <path stroke-dasharray="4 4" stroke-width="2.4" d="M95 67q22 0 44-21t32-19q14-7 21-6"/>
  <path stroke="#9c3726" stroke-width="3.4" d="M194 14l11 12m0-14-12 15"/>
  <path stroke="#9c3726" stroke-width="1.4" d="M208 7c-13-3-24 4-23 13 1 15 27 13 28 0 1-6-9-13-15-13"/>
</svg>`

export function journalUI(){
 const hud=document.getElementById('hud')
 const layer=document.createElement('div')
 layer.id='fieldJournal'
 layer.setAttribute('role','dialog')
 layer.setAttribute('aria-labelledby','fieldTitle')
 layer.setAttribute('aria-describedby','fieldText')
 layer.hidden=true
 layer.innerHTML=`
  <section class="field-card">
   <div class="field-tape"></div>
   <article>
    <div class="field-eyebrow"></div>
    <div id="fieldTitle"></div>
    <div id="fieldText"></div>
    <div class="field-end">${sketch}<div class="field-sign"></div></div>
    <div class="field-actions"></div>
   </article>
   <div class="field-close"><kbd>E</kbd> Close note</div>
  </section>`
 hud.append(layer)
 const find=selector=>layer.querySelector(selector)
 // Warm the handwritten face before the first interaction in the field.
 document.fonts?.load('600 28px "Caveat"').catch(()=>{})
 const article=find('article'),actions=find('.field-actions')
 let visible=''
 function fit(){
   if(layer.hidden)return
   const wrap=find('section')
   wrap.style.removeProperty('font-size')
   const limit = innerHeight * (layer.dataset.type === "note" ? 0.90 : 0.74)
   if(wrap.offsetHeight>limit)
     wrap.style.fontSize=parseFloat(getComputedStyle(wrap).fontSize)*limit/wrap.offsetHeight+'px'
 }
 window.addEventListener('resize',fit)
 return function render(card){
  if(!card){
   if(!layer.hidden){layer.hidden=true;hud.classList.remove('field-open')}
   visible=''
   return
  }
  const stamp=JSON.stringify(card)
  if(stamp===visible)return
  visible=stamp
  layer.hidden=false
  hud.classList.add('field-open')
  const {type='dialog',eyebrow,title,body,signature,options=[]}=card
  layer.dataset.type=type
  find('.field-eyebrow').textContent=eyebrow||''
  find('#fieldTitle').textContent=title||''
  find('#fieldText').textContent=body||''
  find('.field-sign').textContent=signature||''
  find('.field-close').hidden=type!=='note'||options.length>0
  actions.replaceChildren()
  const labels=options.length?options:type==='note'?[]:['Close']
  for(let i=0;i<labels.length;i++){
    const item=document.createElement('div'),key=document.createElement('kbd')
    key.textContent=options.length?String(i+1):'E'
    item.append(key,document.createTextNode(labels[i]))
    actions.append(item)
  }
  article.classList.toggle('many',labels.length>1)
  fit()
 }
}
