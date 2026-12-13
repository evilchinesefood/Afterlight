import fs from 'node:fs'
import {build} from 'esbuild'

const bundle=await build({
  entryPoints:['src/main.js'],bundle:true,write:false,outdir:'dist',
  minify:true,format:'iife',define:{'import.meta.env.DEV':'false','import.meta.url':'""'},
  loader:{'.woff':'dataurl','.woff2':'dataurl'},external:['/cover.webp']
})
function data(file){
  const mime=file.endsWith('jpg')?'jpeg':file.split('.').pop()
  return 'data:'+(mime==='bin'?'application/octet-stream':mime==='wasm'?'application/wasm':'image/'+mime)+';base64,'+fs.readFileSync('public/'+file).toString('base64')
}
const assets={'assist.wasm':data('assist.wasm')}
for(let dir of ['world','buildings','forest','actors']){
  for(let f of fs.readdirSync('public/'+dir)){
    assets[dir+'/'+f]=data(dir+'/'+f)
  }
}
const style=bundle.outputFiles.find(f=>f.path.endsWith('.css')).text.replace('/cover.webp',data('cover.webp'))
const script=bundle.outputFiles.find(f=>f.path.endsWith('.js')).text
const notices=JSON.stringify(fs.readFileSync('public/ASSETS.txt','utf8'))
let html=fs.readFileSync('index.html','utf8')
  .replace('href="./watch.html"','href="https://afterlight-greyhaven.knitcharm4.chatgpt.site/watch.html"')
  .replace(/<link rel="preload".*?>/,()=>'<style>'+style+'</style>')
  .replace(/<script type="module".*?<\/script>/,()=>'<script>window.packedTextures='+JSON.stringify(assets)+';document.querySelector("#about a").href=URL.createObjectURL(new Blob(['+notices+'],{type:"text/plain;charset=utf-8"}));'+script+'</script>')
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/Afterlight.html',html)
