import fs from 'node:fs'
import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
const dir=process.env.OUT||'/tmp/afterlight-frames'
const run=JSON.parse(fs.readFileSync(process.env.RESULT||'/tmp/afterlight-combat.json'))
const browser=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:3000/')
 await page.evaluate(async r=>{
   const software=/llvmpipe|swiftshader|software/i.test(r.device)
   const gpu=(r.device.match(/llvmpipe|swiftshader/i)?.[0] || r.device.replace(/^ANGLE \(|\)$/g,'').split(',')[1] || r.device).trim().slice(0,60)
   document.body.innerHTML='<div id="cover"></div><div id="shade"></div><main><small>AFTERLIGHT &nbsp; / &nbsp; LIVE CHROMIUM TEST</small><h2>'+r.averageFPS.toFixed(1)+' FPS</h2><div>Combat average &nbsp; / &nbsp; '+r.duration.toFixed(1)+' seconds &nbsp; / &nbsp; Audio on</div><p>'+gpu+(software?' · Software rendering':'')+'<br>Performance preset · '+r.viewport.join(' × ')+' viewport<br>'+r.internal.join(' × ')+' internal resolution</p><small>'+(r.averageFPS>=60?'AVERAGE REACHED 60 FPS':'60 FPS TARGET NOT MET')+'</small></main>'
   document.querySelector('main').style.fontSize='22px'
   document.querySelector('#shade').style.background='linear-gradient(90deg,#050808f5,#0508089c 44%,#05080845)'
   document.querySelector('h2').style.fontSize='103px'
   document.querySelector('p').style.margin='25px 0'
   await document.fonts.ready
 },run)
 await page.screenshot({path:dir+'/result.png'})
}finally{await browser.close()}
execFileSync('ffmpeg',['-y','-hide_banner','-loglevel','error','-framerate','30','-i',dir+'/%04d.jpg','-loop','1','-framerate','30','-t','3.6','-i',dir+'/result.png','-f','s16le','-ar','48000','-ac','2','-i',dir+'/mix.pcm','-filter_complex','[0:v]setsar=1,format=yuv420p,fade=t=out:st=19.70:d=0.30[v0];[1:v]setsar=1,format=yuv420p,fade=t=in:d=0.2[v1];[v0][v1]concat=n=2:v=1:a=0[v];[2:a]volume=-1.5dB,apad=pad_dur=3.6[a]','-map','[v]','-map','[a]','-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','20','-c:a','aac','-b:a','224k','-movflags','+faststart',process.env.VIDEO||'../Afterlight-combat.mp4'],{stdio:'inherit'})
