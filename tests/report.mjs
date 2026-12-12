import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=path=>JSON.parse(readFileSync('reports/'+path+'.json','utf8'))
const old=read('combat-1.1'),current=read('combat'),a=read('motion-1.1'),b=read('motion')
const pairs=[['Combat',old,current],['City movement',a.street,b.street],['Forest movement',a.woods,b.woods]]
const scenes=['street','outskirts','interior'],images={}
for(const version of ['1.1','1.2'])for(const q of ['low','high'])for(const scene of scenes){
 const key=version+'/'+q+'-'+scene
 images[key]='data:image/jpeg;base64,'+readFileSync('reports/'+key+'.jpg').toString('base64')
}
const font=readFileSync('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2').toString('base64')
const page=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Afterlight / Version comparison</title>
<style>
@font-face{font-family:Anton;src:url(data:font/woff2;base64,${font})}
*{box-sizing:border-box}body{margin:0;background:#101414;color:#f5f2e7;font:16px/1.5 system-ui,sans-serif;color-scheme:dark}
main{margin:auto;width:min(94%,1560px);padding:3vw 0}header,nav,.group,.row,.headline,footer{display:flex;align-items:center;gap:1em;justify-content:space-between}
h1,h2,h3{font:400 40px/1.15 Anton,sans-serif;text-transform:uppercase;margin:0}
header{border-bottom:1px solid #363f3f;padding-bottom:1.3em;margin-bottom:2em;flex-wrap:wrap}
h1{letter-spacing:.01em}h1 small,h2,small,button,select,.stamp,footer,summary{font:600 12px/1.4 ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase}
h1 small{vertical-align:middle;margin-left:16px;color:#ffb54a}header>span{color:#abaeaa;font-size:14px}
section{display:grid;grid-template-columns:minmax(0,1fr) clamp(302px,25vw,400px);gap:3vw}
nav{flex-wrap:wrap;margin-bottom:16px}.group{gap:4px}
button,select{cursor:pointer;background:#202929;color:#dcddd6;border:1px solid transparent;padding:10px 14px}
button:hover,select:hover{border-color:#ffb54a}button[aria-pressed=true]{background:#ffb54a;color:#131414}
#stage{position:relative;isolation:isolate;aspect-ratio:16/9;overflow:hidden;background:#252725;--split:43%}
img,#split{position:absolute;inset:0;width:100%;height:100%;margin:0;display:block}
#split{opacity:0;cursor:ew-resize}#stage:focus-within{outline:2px solid #ffb54a}
#before{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
#rule{position:absolute;left:var(--split);top:0;bottom:0;width:2px;background:#fff7de;box-shadow:0 0 3px #000a}
#rule:after{content:'‹ ›';white-space:nowrap;position:absolute;top:50%;transform:translate(-50%,-50%);font:bold 22px/36px sans-serif;border-radius:50%;text-align:center;width:36px;color:#171616;background:#fff7de}
.stamp{position:absolute;top:15%;background:#0a1010de;padding:6px 10px;left:0}
.stamp.next{left:auto;right:0;color:#ffb54a}
p{font-size:14px;color:#c4c8c4;margin:12px 0;line-height:1.6}
aside{padding-top:4px}
.headline{align-items:baseline;padding:8px 0 18px;border-bottom:1px solid #363f3f}h2{color:#ffb54a}small{font-size:11px;color:#aaafaa}
.item{margin-top:20px}.row{margin-bottom:8px;font-weight:600;font-size:15px}
.row strong{color:#ffb54a}i{display:block;background:#27302f;margin-top:4px}
i b{display:block;background:#87918d;height:5px}i:last-child b{background:#ffb54a;height:8px}
h3{font-size:24px;margin:26px 0 4px}aside p{margin-top:6px}
footer{border-top:1px solid #363f3f;margin-top:18px;padding-top:18px;color:#aab4b0;flex-wrap:wrap}
summary{cursor:pointer}details{margin-top:20px}pre{white-space:pre-wrap;overflow-wrap:anywhere;color:#c6c6bc;font-size:12px}
@media(max-width:920px){section{grid-template-columns:minmax(0,1fr)}header{margin-bottom:1.1em}aside{max-width:600px}}
@media(max-width:530px){main{padding:6vw 0}button,select{font-size:11px;padding:8px}h1{font-size:32px}header>span{display:none}.stamp{padding:3px 7px;font-size:10px}}
</style></head><body><main>
<header><h1>Afterlight <small>/ 1.1 → 1.2</small></h1><span>Greyhaven, Oregon &nbsp; / &nbsp; Visual and performance comparison</span></header>
<section><article><nav><div class="group"><button data-scene="street" aria-pressed="true">Main Street</button><button data-scene="outskirts" aria-pressed="false">Forest</button><button data-scene="interior" aria-pressed="false">Shop</button></div>
<select id="preset" aria-label="Screenshot graphics preset"><option value="low">Performance</option><option value="high">High</option></select></nav>
<div id="stage"><img id="after" alt="Afterlight 1.2"><img id="before" alt="Afterlight 1.1"><div id="rule"></div>
<span class="stamp" id="left">1.1</span><span class="stamp next" id="right">1.2</span><input id="split" type="range" min="0" max="100" value="43" aria-label="Move the divider between screenshots"></div>
<p>Drag the divider to compare the same location in both builds. The new lighting softens shadows and brings out more detail through the haze. Scattered objects and particles can vary between runs.</p>
</article><aside>
<div class="headline"><h2>Live tests · Average FPS</h2><small>1.1 → 1.2</small></div>
${pairs.map(([label,one,two])=>`<div class="item"><div class="row"><span>${label}</span><span>${one.averageFPS.toFixed(1)} → <strong>${two.averageFPS.toFixed(1)}</strong></span></div><i><b style="width:${one.averageFPS/60*100}%"></b></i><i><b style="width:${two.averageFPS/60*100}%"></b></i></div>`).join('')}
<h3>Fewer long frames</h3><p>Combat frame time at the 95th percentile fell from ${Math.round(old.p95Ms)} to ${Math.round(current.p95Ms)} ms. The bars show progress toward 60 FPS. All three tests fell short on this software renderer.</p>
<p>The 11.5-second combat run included brief movement, firing, switching and reloading. Each 7-second movement test used continuous strafing and turning.</p>
</aside></section>
<footer><span>Chromium · Mesa llvmpipe · Audio on</span><span>Benchmarks · Performance · 1280 × 720 viewport · 704 × 396 render</span></footer>
<details><summary>Asset credits and licenses</summary><pre>${readFileSync('public/ASSETS.txt','utf8').replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre></details>
</main><script>
const images=${JSON.stringify(images)}, get=id=>document.getElementById(id)
let scene='street'
function load(){
 const suffix='/'+get('preset').value+'-'+scene
 get('before').src=images['1.1'+suffix]
 get('after').src=images['1.2'+suffix]
 for(const b of document.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.scene===scene)
}
for(const b of document.querySelectorAll('button'))b.onclick=()=>{scene=b.dataset.scene;load()}
get('preset').onchange=load
get('split').oninput=e=>{
 const n=e.target.value
 get('stage').style.setProperty('--split',n+'%')
 get('left').style.visibility=n<12?'hidden':'visible'
 get('right').style.visibility=n>88?'hidden':'visible'
}
load()
</script></body></html>`
mkdirSync('dist',{recursive:true})
for(const path of ['dist/compare.html','../Afterlight-comparison.html'])writeFileSync(path,page)
