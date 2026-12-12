// Master the trailer from in-engine frames, UI holds, titles and two stereo stems.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
const shots=process.env.OUT||'/tmp/campaign',titles=process.env.TITLES||'/tmp/camp-overlay'
const score=process.env.SCORE||'/tmp/afterlight-score.wav',fx=process.env.FX||'/tmp/afterlight-fx.wav'
const filename=process.env.VIDEO||'../Afterlight-The-Last-Broadcast.mp4'
const parts=[
 [0,300],[300,360,.049,.54,.48],[360,780],[780,840,.083,.51,.4],
 [840,848],[848,900,.085,.55,.78],[900,1080]
]
function push(a,b,amount,x,y){
 if(!amount)return ''
 const k='('+amount+'*in/'+(b-a-1)+')'
 const dx='W*'+x+'*'+k, dy='H*'+y+'*'+k
 const r='W*(1-'+(1-x)+'*'+k+')',bot='H*(1-'+(1-y)+'*'+k+')'
 return ',perspective=x0='+dx+':y0='+dy+':x1='+r+':y1='+dy+':x2='+dx+':y2='+bot+':x3='+r+':y3='+bot+':eval=frame:interpolation=cubic'
}
const graph=[
 '[0:v]setsar=1,split='+parts.length+parts.map((v,i)=>'[s'+i+']').join(''),
 ...parts.map(([a,b,k,x,y],i)=>'[s'+i+']trim=start_frame='+a+':end_frame='+b+',setpts=PTS-STARTPTS'+push(a,b,k,x,y)+'[v'+i+']'),
 parts.map((v,i)=>'[v'+i+']').join('')+'concat=n='+parts.length+':v=1:a=0,fps=30,format=rgba[scene]',
 '[1:v]format=rgba[art]',
 '[scene][art]overlay=shortest=1:format=rgb,scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p[master]',
 '[2:a]volume=1.08[score]',
 '[3:a]volume=1.34[world]',
 '[score][world]amix=inputs=2:normalize=0,alimiter=limit=0.88:level=false:attack=5:release=70:latency=1,afade=t=out:st=35.68:d=0.31[stereo]'
]
for(let n=0;n<1080;n++){
 const stem='/'+String(n).padStart(4,'0')
 for(const file of [shots+stem+'.jpg',titles+stem+'.png'])if(!fs.existsSync(file))throw Error('Missing '+file)
}
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-stats','-y','-filter_complex_threads','3',
 '-framerate','30','-i',shots+'/%04d.jpg','-framerate','30','-i',titles+'/%04d.png',
 '-i',score,'-i',fx,'-filter_complex',graph.join(';'),'-map','[master]','-map','[stereo]',
 '-t','36','-c:v','libx264','-preset','fast','-crf','16','-threads','4','-pix_fmt','yuv420p',
 '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
 '-c:a','aac','-ar','48000','-b:a','256k','-movflags','+faststart',
 '-metadata','title=Afterlight | The Last Broadcast','-metadata','comment=In-engine feature trailer for Afterlight 1.3 to 1.6. Original score Channel 08.',filename],{stdio:'inherit'})
