// Usage: node tools/showcase.mjs [release directory] [output HTML]
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs'
import {resolve, join} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const folder=resolve(process.argv[2]||join(root,'../Afterlight-releases'))
const output=resolve(process.argv[3]||join(folder,'../Afterlight-showcase.html'))
const data=(file,mime)=>'data:'+mime+';base64,'+readFileSync(file).toString('base64')
const font=name=>join(root,'node_modules/@fontsource',name)
const headFont=data(join(font('anton'),'files/anton-latin-400-normal.woff2'),'font/woff2')
const monoFont=data(join(font('ibm-plex-mono'),'files/ibm-plex-mono-latin-500-normal.woff2'),'font/woff2')
const licenses=['anton','ibm-plex-mono'].map(name=>readFileSync(join(font(name),'LICENSE'),'utf8')).join('\n')
const names={
 'late-afternoon':'Late afternoon on Main Street',sundown:'Dusk at the roadblock',nightfall:'A storm rolls through Greyhaven',shelter:'Barricading the pharmacy',
 scavenge:'Scavenging on Main Street',backpack:'Crafting from the backpack','pine-watch':'Pine Watch at dusk',safehouse:'Safehouse bunks',
 'east-district':'Greyhaven Hospital',hospital:'Emergency department',police:'Police station booking desk',apartments:'Apartment lobby',market:'Supermarket checkout',highway:'Highway road closure',drive:'Behind the wheel',variants:'Infected in the East District',map:'Greyhaven district map',
 'road-mechanic':'Cal at South Camp','camp-log':'Mara’s handwritten note','relief-drop':'Daily relief drop in Endless',survivor:'An offer for Cal',medic:'Mara at Greyhaven Hospital',broadcast:'The last broadcast',modes:'Continue a saved game',menu:'Choose a game mode','south-camp':'South Camp',cal:'Cal at South Camp',mara:'Mara at the hospital','north-camp':'North Camp',drop:'Daily relief drop',endless:'Endless survival',choice:'The last broadcast'
}
const versions=[
 ['1.3','Nightfall','Watch the last light fade on Main Street. As rain sets in and the power fails, a boarded doorway buys time.'],
 ['1.4','Survival','Salvage supplies, make room in your pack and craft what you need. A ration and a secured safehouse can get you through the night.'],
 ['1.5','Dead City','Search the hospital, police station, apartments and supermarket in the East District. Take a truck onto the abandoned highway.'],
 ['1.6','The Last Broadcast','Follow the camp logs and meet Cal and Mara. Their fate depends on your choices at the relay. In Endless, track daily relief drops to stay alive.']
].map(([id,title,intro])=>{
 const dir=join(folder,id)
 const files=existsSync(dir)?readdirSync(dir).filter(s=>/\.jpg$/i.test(s)).sort():[]
 const shots=files.map(file=>{
   const slug=file.replace(/^\d+-/,'').replace(/\.jpg$/i,'')
   const caption=names[slug]||slug.replaceAll('-',' ').replace(/^./,c=>c.toUpperCase())
   return {caption,src:data(join(dir,file),'image/jpeg')}
 })
 const file=join(dir,'fps.json')
 const stats=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):null
 if(stats){delete stats.hits;delete stats.states}
 return {id,title,intro,shots,stats}
}).filter(v=>v.shots.length)
if(!versions.length)throw Error('No release screenshots in '+folder)
const shots=versions.reduce((n,v)=>n+v.shots.length,0)
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l-7 7 7 7"/></svg>'
const nav='<button aria-label="Previous screenshot" class="prev">'+arrow+'</button><button aria-label="Next screenshot" class="next">'+arrow+'</button>'
const below=versions.some(v=>v.stats?.averageFPS<60)
const html=`<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Afterlight / Greyhaven release gallery</title>
<script type="text/plain" id="font-licenses">${licenses}</script>
<style>
@font-face{font-family:Anton;src:url(${headFont}) format("woff2")}
@font-face{font-family:Plex;src:url(${monoFont}) format("woff2")}
:root{--gold:#ffb234;--paper:#f2eee2;--muted:#adb1a9;--line:#373a35;--ink:#101211;--code:12px Plex,monospace}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 5% -10%,#302a1a55,transparent 55%),var(--ink);color:var(--paper);font:15px/1.5 Arial,sans-serif}
main{width:min(94%,1660px);margin:auto;padding-bottom:26px}
h1,h2,h3,p{margin:0}
header,.credit,.mark,.keys,.tools,.caption,.controls,.label,.viewer{display:flex;align-items:center}
header{justify-content:space-between;border-bottom:1px solid var(--line);padding:clamp(15px,2.4vh,28px) 0;margin-bottom:clamp(20px,3.2vh,42px)}
.mark{gap:11px}
h1{font:clamp(31px,2.8vw,49px)/1.08 Anton,sans-serif;letter-spacing:.01em}
.mark svg{width:30px;height:35px;fill:var(--gold);stroke:none}
.mark::after{content:'';height:27px;border-right:1px solid #5e5d54;margin-inline:9px 20px}
.eyebrow,.label,.keys,.mini,.serial,.caption small,.tools{font:var(--code);letter-spacing:.09em;text-transform:uppercase}
.eyebrow{color:var(--gold);line-height:1.55}
.eyebrow span{color:var(--muted);display:block}
.keys{gap:7px;color:var(--muted);font-size:11px}
kbd{display:inline-flex;justify-content:center;font:var(--code);color:var(--paper);padding:2px 5px;border:1px solid #52544e;border-radius:3px;min-width:25px}
kbd:nth-child(3){margin-left:14px}
.stage{display:grid;grid-template-columns:minmax(0,1fr) clamp(325px,26vw,400px);gap:clamp(23px,2.65vw,48px)}
button{background:none;color:inherit;cursor:pointer;border:0;padding:0;font:inherit;touch-action:manipulation}
button:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
svg{width:22px;height:22px;stroke:currentColor;stroke-width:1.8;fill:none;display:block}
figure{margin:0;min-width:0}
#zoom{display:block;width:100%;aspect-ratio:16/9;background:#060706;cursor:zoom-in}
#hero,.thumb img{display:block;width:100%;height:100%;object-fit:contain}
.caption{padding:15px 0;gap:15px;min-height:64px}
.caption small,.serial{color:var(--gold);white-space:nowrap}
#caption{font-weight:600;font-size:clamp(16px,1.3vw,22px);line-height:1.22}
.controls{gap:6px;margin-left:auto}
.controls button,.close{border:1px solid #464942;width:36px;height:36px;display:grid;place-items:center}
.controls button:hover,.close:hover{background:var(--gold);color:var(--ink);border-color:var(--gold)}
.next svg{transform:rotate(180deg)}
#thumbs{display:flex;overflow-x:auto;padding:4px;gap:10px;margin:0 -4px;scrollbar-width:thin;scrollbar-color:#615440 transparent}
.thumb{flex:0 1 16%;min-width:85px;aspect-ratio:16/9;opacity:.62;background:black}
.thumb:hover,.thumb[aria-pressed=true]{opacity:1}
.thumb[aria-pressed=true]{outline:2px solid var(--gold);outline-offset:2px}
.label{justify-content:space-between;padding-bottom:12px;color:var(--muted);font-size:11px}
.label b{font-weight:400;color:var(--gold)}
#tabs{border-top:1px solid var(--line)}
.tab{display:grid;grid-template-columns:50px 1fr 48px 52px;align-items:center;gap:5px;width:100%;padding:clamp(12px,1.95vh,20px) 9px;text-align:left;border-bottom:1px solid var(--line)}
.tab.start{font:11px Plex,monospace;color:var(--muted);padding-block:8px;cursor:default}
.tab span{font:13px Plex,monospace;text-align:right}
.tab .ver{text-align:left;color:var(--muted);padding-left:3px}
.tab strong{font:clamp(16px,1.27vw,22px)/1.3 Anton,sans-serif;text-transform:uppercase;letter-spacing:.025em}
.tab:not(.start):hover{background:#ffffff0c}
.tab[aria-pressed=true]{box-shadow:inset 3px 0 var(--gold);background:linear-gradient(90deg,#ffb23422,#ffb23407)}
.tab[aria-pressed=true] strong,.tab[aria-pressed=true] .ver{color:var(--gold)}
.tab.start span{font:inherit}
.notes{padding:clamp(18px,3.65vh,38px) 0;color:#deddd6}
.mini{font-size:11px;color:var(--gold);margin-bottom:8px}
#intro{max-width:48ch}
.perf{border-top:1px solid var(--line);padding-top:clamp(15px,2.6vh,24px);color:var(--muted);font-size:14px}
#numbers{color:var(--paper);font:13px/1.6 Plex,monospace;margin:0 0 9px}
.perf p+p{margin-top:9px}
.perf strong{font-weight:400;color:var(--paper)}
dialog{position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:100%;max-height:100%;background:#080908f7;color:var(--paper);padding:10px 14px;border:0}
dialog::backdrop{background:#000}
dialog[open]{display:flex;align-items:center;justify-content:center;flex-direction:column}
body:has(dialog[open]){overflow:hidden}
dialog img{max-height:calc(100dvh - 88px);max-width:100%;min-height:0;width:100%;object-fit:contain}
.viewer{padding-top:12px;gap:14px;width:min(100%,1500px)}
.viewer h3{font-size:15px}
@media(max-width:1030px){main{width:95%}.stage{gap:18px;grid-template-columns:minmax(0,1fr) 302px}.notes,.perf{padding-block:16px;font-size:14px}.tab{padding:10px 6px;grid-template-columns:39px 1fr 45px 51px}.keys{font-size:10px}}
@media(max-width:890px){main{width:92%}.stage{display:flex;flex-direction:column;gap:24px}.notes{padding-top:24px}.keys{display:none}.label{padding-bottom:8px}.tab{padding:13px 9px;grid-template-columns:50px 1fr 58px 65px}.tab strong{font-size:18px}.notes,.perf{font-size:15px}.thumb{min-width:94px}#intro{max-width:none}.caption{gap:10px}.mark{gap:6px}.mark::after{margin-inline:6px 12px}.eyebrow{font-size:10px}.controls{gap:4px}header{margin-bottom:16px}.caption small{font-size:10px}}
@media(max-width:540px){#expand{display:none}.caption{padding:10px 0}.caption small{letter-spacing:0}#caption{font-size:14px}.mark svg{width:22px}.mark h1{font-size:26px}.eyebrow{font-size:9px}.thumb{min-width:78px}.serial{display:none}}
</style></head>
<body><main>
<header>
<div class="credit"><div class="mark"><svg aria-hidden="true" viewBox="0 0 30 35"><path d="M0 34 11 1h7L7 34zm12 0L23 1h7L19 34z"/></svg><h1>AFTERLIGHT</h1></div>
<div class="eyebrow">Release gallery<span>Greyhaven, Oregon</span></div></div>
<div class="keys"><kbd>←</kbd><kbd>→</kbd> Browse <kbd>1–${versions.length}</kbd> Release <kbd>F</kbd> Expand</div>
</header>
<div class="stage">
<figure>
<button id="zoom" aria-label="Expand screenshot"><img id="hero" alt=""></button>
<figcaption class="caption" aria-live="polite"><small id="count"></small><h2 id="caption"></h2>
<div class="controls">${nav}<button id="expand" aria-label="Expand screenshot"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg></button></div></figcaption>
<div id="thumbs" aria-label="Screenshots"></div>
</figure>
<aside>
<div class="label"><b>Releases</b><span>${shots} screenshots</span></div>
<nav id="tabs" aria-label="Choose release">
<div class="tab start"><span class="ver">VER.</span>RELEASE<span title="Average frames per second">FPS</span><span title="95th percentile frame time in milliseconds">P95 ms</span></div>
</nav>
<div class="notes"><h3 class="mini" id="heading"></h3><p id="intro"></p></div>
<div class="perf"><h3 class="mini">Combat benchmark</h3><p id="numbers"></p><p id="method"></p>
<p><strong>${below?'The test fell short of 60 FPS. ':''}</strong>FPS is the average frame rate. 95% of frames took at most the listed P95 time in milliseconds.</p>
<p>Screenshots show staged scenes at High quality, captured separately from the benchmark.</p>
</div>
</aside></div>
</main>
<dialog id="lightbox" aria-label="Expanded screenshot">
<img id="large" alt=""><div class="viewer"><div class="serial"></div><h3 aria-live="polite"></h3><div class="controls">${nav}</div><button class="close" aria-label="Close expanded view"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5"/></svg></button></div>
</dialog>
<script>
const versions=${JSON.stringify(versions).replaceAll('<','\\u003c')}
const $=id=>document.getElementById(id)
const dlg=$('lightbox'),pad=n=>String(n).padStart(2,'0')
let version=-1,frame=0
const links=versions.map((v,n)=>{
 const b=document.createElement('button')
 b.className='tab'
 b.innerHTML='<span class="ver">'+v.id+'</span><strong>'+v.title+'</strong><span>'+(v.stats?.averageFPS.toFixed(1)??'–')+'</span><span>'+(v.stats?.p95Ms.toFixed(1)??'–')+'</span>'
 b.onclick=()=>show(n,0)
 $('tabs').append(b)
 return b
})
function show(n,k){
 const v=versions[n],shot=v.shots[k]
 if(!shot)return
 if(n!==version){
   version=n
   links.forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
   $('heading').textContent=v.id+' / '+v.title
   $('intro').textContent=v.intro
   const m=v.stats
   $('numbers').textContent=m?m.frames+' frames  /  '+m.duration.toFixed(1)+' s  /  '+m.volume+'% audio':'No sample'
   $('method').textContent=m?'Performance preset at '+m.internal.join(' × ')+' in a '+m.viewport.join(' × ')+' viewport. '+(/llvmpipe/i.test(m.device)?'Mesa llvmpipe used software rendering on the CPU.':m.device):''
   $('thumbs').replaceChildren(...v.shots.map((s,i)=>{
     const b=document.createElement('button'),img=new Image()
     b.className='thumb'
     b.title=img.alt=s.caption
     b.onclick=()=>show(n,i)
     img.src=s.src;b.append(img)
     return b
   }))
 }
 frame=k
 const thumbs=$('thumbs')
 Array.from(thumbs.children).forEach((t,i)=>t.setAttribute('aria-pressed',i===k))
 const active=thumbs.children[k].getBoundingClientRect(),row=thumbs.getBoundingClientRect()
 if(active.left<row.left+3||active.right>row.right-3)thumbs.scrollLeft+=active.left-row.left-(row.width-active.width)/2
 $('count').textContent=pad(k+1)+' / '+pad(v.shots.length)
 $('caption').textContent=shot.caption
 $('hero').alt=v.title+' — '+shot.caption
 $('hero').src=shot.src
 dlg.querySelector('.serial').textContent=v.id+' / '+v.title
 dlg.querySelector('h3').textContent=shot.caption
 $('large').alt=$('hero').alt
 $('large').src=shot.src
}
function step(d){
 const k=frame+d,max=versions.length
 if(k<0){const n=(version+max-1)%max;show(n,versions[n].shots.length-1)}
 else if(k>=versions[version].shots.length)show((version+1)%max,0)
 else show(version,k)
}
function zoom(){if(dlg.open)dlg.close();else dlg.showModal()}
$('zoom').onclick=$('expand').onclick=document.querySelector('.close').onclick=zoom
for(const b of document.querySelectorAll('.prev,.next'))b.onclick=()=>step(b.classList.contains('next')?1:-1)
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 if(e.key.toLowerCase()==='f'&&!e.repeat)zoom()
 if(versions[Number(e.key)-1])show(Number(e.key)-1,0)
})
for(const image of [$('zoom'),$('large')]){
 let x,y
 image.ontouchstart=e=>{const t=e.touches[0];x=t.clientX;y=t.clientY}
 image.ontouchend=e=>{
   const t=e.changedTouches[0],dx=t.clientX-x
   if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(t.clientY-y)*1.5)step(dx<0?1:-1)
 }
}
show(0,0)
</script></body></html>`
writeFileSync(output,html)
console.log('Wrote',output,versions.length,'releases,',shots,'screenshots')
