// Replay time-stamped events through the production sound engine. Suspend at
// each event so all delayed sources use the same audio clock as live gameplay.
import {chromium} from 'playwright'
import fs from 'node:fs'
const out=process.env.OUT||'/tmp/afterlight-frames'
const events=JSON.parse(fs.readFileSync(out+'/events.json'))
const seconds=fs.existsSync(out+'/timeline.json')?JSON.parse(fs.readFileSync(out+'/timeline.json')).seconds:27
const browser=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e))
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:3000/')
 const file=await page.evaluate(async ({events,seconds})=>{
  const {makeAudio}=await import('/src/audio.js')
  const engine=events.some(e=>e[1]==='engine')?await import('/src/engine.js'):null
  const rate=48000,ctx=new OfflineAudioContext(2,rate*seconds,rate)
  const audio=makeAudio(ctx)
  audio.start();await audio.ready;audio.volume(.98)
  if(engine){
    let voice
    audio.engine=speed=>{
      if(speed<0){voice?.stop();voice=null;return}
      voice||=engine.engineVoice(audio.engineBus)
      voice.update(speed)
    }
  }
  const grouped=new Map()
  for(let [t,m,...a] of events){
   if(!grouped.has(t))grouped.set(t,[])
   grouped.get(t).push([m,a])
  }
  for(const [t,list] of grouped){
   const run=()=>list.forEach(([k,v])=>audio[k](...v))
   if(!t)run()
   else ctx.suspend(t).then(()=>{run();ctx.resume()})
  }
  const data=await ctx.startRendering()
  const L=data.getChannelData(0),R=data.getChannelData(1)
  const pcm=new Int16Array(data.length*2)
  for(let i=0;i<data.length;i++){
    const k=Math.min(1,(data.length-i)/15500)*32765
    pcm[2*i]=Math.min(1,Math.max(-1,L[i]))*k
    pcm[2*i+1]=Math.min(1,Math.max(-1,R[i]))*k
  }
  const bytes=new Uint8Array(pcm.buffer)
  const b64=[]
  for(let i=0;i<bytes.length;i+=24576)b64.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))))
  return b64.join('')
 },{events,seconds})
 fs.writeFileSync(out+'/mix.pcm',Buffer.from(file,'base64'))
}finally{await browser.close()}
