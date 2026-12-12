import fs from 'node:fs'
const embedded=fs.readFileSync('/tmp/small-trailer.mp4').toString('base64')
const poster=fs.readFileSync('./dist/trailer.jpg').toString('base64')
const template=fs.readFileSync('./dist/trailer.html','utf8').split('</style>')[0].split('/*player*/')[0]
const styles=`/*player*/
footer{gap:20px}footer span{white-space:nowrap}
button{cursor:pointer;background:transparent;border:0;padding:4px 0;color:#d0cecb;font:inherit;letter-spacing:inherit;text-transform:uppercase}
button:hover{color:#ffb644}
a[download]{white-space:nowrap}
#msg:not(:empty){color:#f0eada;font:16px/1.5 system-ui}
@media(max-width:640px){footer{gap:12px;flex-wrap:wrap}footer span{margin-right:auto}.wide{display:none}}
`
const make=(dir='')=>template+styles+`</style></head>
<body><main>
<video controls playsinline preload="metadata" poster="data:image/jpeg;base64,${poster}" aria-label="Afterlight feature trailer">
<source type="video/mp4" src="data:video/mp4;base64,${embedded}">
<source type="video/webm" src="${dir}Afterlight.webm">
</video>
<div id="msg" role="status"></div>
<footer><span><b>Afterlight</b><span class="wide"> &nbsp;/&nbsp; The Last Broadcast</span></span>
<button id="format">Try WebM</button>
<a download="Afterlight.mp4" href="${dir}Afterlight.mp4?download=1">Download MP4 ↓</a></footer>
</main>
<script>
const v=document.querySelector('video'),b=document.getElementById('format'),m=document.getElementById('msg')
function alternate(){
 const src=v.querySelector('source[type="video/webm"]').src
 if(v.currentSrc===src){m.textContent='Use Download MP4 to play the video in your device’s media player.';return}
 v.src=src;b.hidden=true;v.load()
 v.play().catch(()=>{m.textContent='Press play to start the WebM version.'})
}
b.addEventListener('click',alternate)
v.addEventListener('error',alternate)
v.addEventListener('playing',()=>{m.textContent='';if(v.currentSrc.endsWith('.webm'))b.hidden=true})
</script></body></html>`
fs.writeFileSync('dist/watch/index.html',make())
fs.writeFileSync('dist/trailer.html',make('watch/'))
