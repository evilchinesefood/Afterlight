// Offline baking keeps the vector artwork, multi-scale grain and material
// weathering off the browser's critical path. No network requests.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage()
 const formats={motor:.87,transit:.90,forestry:.92,stores:.88,litter:.865,trade:.86,camp:.887}
 const names=process.argv.length>2?process.argv.slice(2):Object.keys(formats)
 for(const name of names){
   if(name==='camp'){
     const face=readFileSync('src/journal.css','utf8').match(/@font-face\{font-family:Caveat;[^}]+}/)[0]
     await page.addStyleTag({content:face})
     await page.evaluate(async()=>{
       if(!(await document.fonts.load('600 64px Caveat')).length)throw Error('Missing handwriting font')
     })
   }
   const built=await build({entryPoints:['tools/street/'+name+'.js'],bundle:true,write:false,format:'iife',globalName:'studio'})
   await page.addScriptTag({content:built.outputFiles[0].text})
   const data=await page.evaluate(q=>studio.draw().toDataURL('image/webp',q),formats[name]??.88)
   const bytes=Buffer.from(data.split(',')[1],'base64')
   if(data.split(';')[0]!=='data:image/webp')throw Error('WebP required')
   writeFileSync('public/world/'+name+'.webp',bytes)
   console.log(name,bytes.length)
 }
}finally{await browser.close()}
