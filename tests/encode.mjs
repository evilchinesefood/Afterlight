import fs from 'node:fs'
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'

const dir=process.env.OUT||'/tmp/afterlight-frames'
const run=JSON.parse(fs.readFileSync(process.env.RESULT||'reports/blackout/metrics.json'))
const browser=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:3000/')
 await page.evaluate(async r=>{
   const paired=!!r.summary
   const id=paired?r.after.renderer:r.device
   const gpu=(id.match(/llvmpipe|swiftshader/i)?.[0]||id.replace(/^ANGLE \(|\)$/g,'').split(',')[1]||id).trim().slice(0,54)
   document.body.innerHTML='<div id="cover"></div><div id="shade"></div><main></main>'
   document.querySelector('#shade').style.background='linear-gradient(90deg,#050808fd,#050808dd 34%,#05080838)'
   const card=document.querySelector('main')
   const line=(tag,label,style='')=>{
     const el=document.createElement(tag)
     el.textContent=label
     el.style.cssText=style
     card.append(el)
     return el
   }
   const gold='color:var(--gold)'
   line('small','AFTERLIGHT   /   LIVE CHROMIUM TEST',gold+';font-size:16px')
   line('h2',paired?'Frame report':r.averageFPS.toFixed(1)+' FPS','font-size:92px;margin:14px 0 24px')
   if(paired){
     const row=(cells,header=false)=>{
       const grid=line('div','','display:grid;grid-template-columns:255px 157px 157px;align-items:center;border-bottom:1px solid #fff4;padding:10px 0')
       for(const [i,label] of cells.entries()){
         const el=document.createElement('span')
         el.textContent=label
         el.style.cssText='text-align:'+(i?'right':'left')+';'+(header?'font:500 17px var(--mono);letter-spacing:.05em':i?'font:500 29px var(--mono)':'font:600 31px var(--bold)')+';'+(i===2?gold:'')
         grid.append(el)
       }
     }
     row(['AVG FPS','BEFORE','AFTER'],true)
     for(const [i,name] of ['City','Forest','17 infected'].entries()){
       row([name,r.summary.before[i].fps.toFixed(1),r.summary.after[i].fps.toFixed(1)])
     }
     const size=r.after.resolution.join(' × ')
     line('div',(/llvmpipe|swiftshader/i.test(id)?'Software WebGL  ·  ':'')+gpu+'   /   '+r.after.preset+'   /   '+size+'   /   Audio on','font-size:22px;margin:21px 0 4px')
     line('div','60 FPS target     /     Settings → Test this device','font-size:21px;color:#d1cbbd')
   }else{
     line('div','Combat average   /   '+r.duration.toFixed(1)+' seconds   /   Audio on','font-size:26px')
     line('p',gpu+'   /   Performance   /   '+r.internal.join(' × '),'font-size:23px')
     line('small',r.averageFPS>=60?'Average reached 60 FPS':'60 FPS target not met',gold)
   }
   await document.fonts.ready
 },run)
 await page.screenshot({path:dir+'/result.png'})
}finally{await browser.close()}

const seconds=fs.existsSync(dir+'/timeline.json')?JSON.parse(fs.readFileSync(dir+'/timeline.json')).seconds:27
const hold='4.8'
const video=process.env.VIDEO||'../Afterlight-1.7-Blackout.mp4'

execFileSync('ffmpeg',[
 '-y','-hide_banner','-loglevel','error','-xerror','-framerate','30','-t',String(seconds),'-i',dir+'/%04d.jpg',
 '-loop','1','-framerate','30','-t',hold,'-i',dir+'/result.png',
 '-f','s16le','-ar','48000','-ac','2','-i',dir+'/mix.pcm',
 '-filter_complex','[0:v]setsar=1,format=yuv420p,fade=t=out:st='+(seconds-.3)+':d=0.30[v0];'+
   '[1:v]setsar=1,format=yuv420p,fade=t=in:d=0.2[v1];[v0][v1]concat=n=2:v=1:a=0[v];'+
   '[2:a]volume=-1.5dB,apad=pad_dur='+hold+'[a]',
 '-map','[v]','-map','[a]','-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-preset','fast','-crf','20','-maxrate',seconds>30?'4600k':'6200k','-bufsize','7000k',
 '-c:a','aac','-b:a','192k','-movflags','+faststart',video
],{stdio:'inherit'})

// A missing frame can otherwise silently truncate video while AAC continues.
const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
  'stream=codec_name,duration,width,height','-of','json',video],{encoding:'utf8'}))
if(!streams.some(s=>s.codec_name==='h264'&&s.width===1280&&s.height===720)||
   !streams.some(s=>s.codec_name==='aac')||
   !streams.every(s=>Math.abs(+s.duration-seconds-Number(hold))<1/30)){
  throw Error('Expected a complete 720p video with synchronized audio')
}
