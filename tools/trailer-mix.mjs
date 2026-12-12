// 36 s Afterlight game-audio stem. Source assets follow public/ASSETS.txt.
// Additional trailer Foley below is original synthesized material.
// Usage: node tools/trailer-mix.mjs [events.json] [output.wav]
import {chromium} from 'playwright'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'

const sr=48000, seconds=36
const input=process.argv[2]||process.env.EVENTS||(process.env.OUT||'/tmp/campaign')+'/events.json'
const target=process.argv[3]||process.env.FX||'/tmp/afterlight-fx.wav'
const events=JSON.parse(fs.readFileSync(input,'utf8'))
const seen=(sound,t,window)=>events.some(([at,key,name])=>key==='play'&&name===sound&&Math.abs(at-t)<window)
if(!seen('beacon',30,1.7))events.push([30,'play','beacon'])
if(!seen('thunder',3,2.8))events.push([3.02,'play','thunder',0,-.42])
if(!seen('thunder',30.8,1.5))events.push([30.68,'play','thunder',0,.44])
events.sort((a,b)=>a[0]-b[0])

async function liveAudio(){
 const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage'],executablePath:process.env.CHROME||'/usr/bin/chromium'})
 try{
   const page=await browser.newPage()
   page.on('pageerror',e=>console.error(e))
   await page.goto(process.env.GAME_URL||'http://127.0.0.1:3011/')
   const b64=await page.evaluate(async ({events,sr,seconds})=>{
     let seed=42816
     Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
     const {makeAudio}=await import('/src/audio.js')
     const ctx=new OfflineAudioContext(2,sr*seconds,sr)
     const audio=makeAudio(ctx)
     audio.start();await audio.ready;audio.volume(.98)
     // Web Audio permits one suspend for each render quantum. Combine
     // simultaneous footsteps, collisions and distant events before playback.
     const grouped=new Map()
     for(const [t,key,...args] of events){
       if(!Number.isFinite(t)||t>=seconds||!['play','update'].includes(key))continue
       const block=Math.max(0,Math.round(t*sr/128))
       if(block*128>=seconds*sr)continue
       if(!grouped.has(block))grouped.set(block,[])
       grouped.get(block).push([key,args])
     }
     for(const [block,list] of grouped){
       const run=()=>list.forEach(([key,a])=>audio[key](...a))
       if(!block)run()
       else ctx.suspend((block*128+.01)/sr).then(()=>{try{run()}finally{ctx.resume()}})
     }
     const data=await ctx.startRendering()
     const L=data.getChannelData(0),R=data.getChannelData(1)
     const stereo=new Float32Array(2*data.length)
     for(let j=0;j<data.length;j++){stereo[2*j]=L[j];stereo[2*j+1]=R[j]}
     const raw=new Uint8Array(stereo.buffer),parts=[]
     for(let j=0;j<raw.length;j+=24576)parts.push(btoa(String.fromCharCode(...raw.subarray(j,j+24576))))
     return parts.join('')
   },{events,sr,seconds})
   const raw=Buffer.from(b64,'base64')
   if(raw.length!==sr*seconds*8)throw Error('Unexpected audio length')
   return new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
 }finally{await browser.close()}
}

// Stereo spot effects with early reflections. Every gesture has an independent
// direct sound, two room returns and a short attack to avoid edit clicks.
function foley(track){
 let state=23321
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const noise=()=>rand()*2-1, tau=2*Math.PI
 const clamp=x=>Math.min(1,Math.max(0,x))
 const ramp=x=>{const a=clamp(x);return a*a*(3-2*a)}
 function layer(at,length,gain,pan,fn){
   const start=Math.round(at*sr),n=Math.round(length*sr)
   const a=Math.cos((1+pan)*Math.PI/4)*gain,b=Math.sin((1+pan)*Math.PI/4)*gain
   for(let k=0;k<n;k++){
     const i=(start+k)*2,x=fn(k/sr,k/n)*Math.min(1,k/25,(n-k)/86)
     track[i]+=x*a;track[i+1]+=x*b
     track[i+1636]+=x*b*.14;track[i+2537]+=x*a*.12
   }
 }
 function band(f,q=.7){
   const w=tau*f/sr,h=Math.sin(w)/(2*q),k=h/(1+h)
   const a=2*Math.cos(w)/(1+h),b=2*k-1,g=Math.sqrt(k)*.61
   let x1=0,x2=0,y1=0,y2=0
   return ()=>{const x=noise(),y=(x-x2)*g+a*y1+b*y2;x2=x1;x1=x;y2=y1;y1=y;return y}
 }
 function rustle(at,duration,amp,hz,pan,attack=.09,q=1){
   const source=band(hz,q)
   layer(at,duration,amp,pan,(t,x)=>source()*ramp(x/attack)*Math.exp(-3.9*x))
 }
 function knock(at,life,amp,f,pan=0,drift=0){
   layer(at,life,amp,pan,(t,x)=>Math.sin(tau*f*t*(1+drift/(1+24*x)))*Math.exp(-6*x))
 }
 // A deep roll meets the storm. The production thunder provides its crack.
 rustle(3.62,2.32,.25,62,-.26,.09,1.7)
 rustle(3.79,1.8,.13,103,.54,.12,1.3)
 knock(3.7,1.35,.109,43,0,1.7)
 // Canvas shifting, a zip opening and a pair of brass buckle sounds.
 rustle(9.86,.63,.135,740,-.21,.2)
 rustle(9.98,.35,.058,2230,.28,.19)
 for(let j=0;j<28;j++){
   const p=j/28,t=9.974+.27*p+.018*p*p+.001*noise()
   rustle(t,.024,.031+.029*Math.sin(p*Math.PI),1150+1600*p,-.35+.7*p,.025,1.4)
 }
 for(const at of [10.264,10.335]){
   knock(at,.12,.084,390,.33,.24)
   knock(at,.098,.022,2780,.24)
   rustle(at,.069,.121,1750,.32,.025)
 }
 // Relief beacon flare and isolated embers.
 rustle(13.965,2.85,.048,1340,-.22,.17,1.6)
 for(let i=0;i<18;i++)rustle(14.06+rand()*1.63,.035+rand()*.064,.019+rand()*.046,630+rand()*3500,-.31+.5*rand(),.034,1.4)
 // Pickup acceleration. Follow the in-game idle and loaded pitch range.
 let phase=0
 const body=band(130,1.1),rattle=band(800,.62)
 layer(15.79,2.87,.174,-.1,(t,x)=>{
   const down=ramp((t-1.41)/.16),engage=ramp((t-1.53)/.21)
   const hz=32+59*(1-Math.exp(-1.62*t))-24*down+16*ramp((t-1.57)/1.15)
   phase+=tau*(hz+.57*Math.sin(t*24)+.19*noise())/sr
   const s=Math.sin(phase),chug=Math.pow(.5+.5*s,4)
   const drive=.63*s+.43*Math.sin(phase*2+.4)+.23*Math.sin(phase*3+.1)+.12*Math.sin(phase*5)+.07*Math.sin(phase*8)
   return (drive+.34*body()+.23*rattle()*chug)*ramp(t/.24)*ramp((2.87-t)/.19)*(.74+.25*x-.32*(down-engage))
 })
 for(const pan of [-.67,.72]){
   const tyre=band(390,.54),wind=band(1950,.68)
   layer(15.95,2.65,.114,pan,(t,x)=>(tyre()+wind()*.39)*ramp(t/1.38)*ramp((2.65-t)/.16))
 }
 for(const t of [16.34,17.26,17.38,18.07]){
   knock(t,.21,.107,81,.25,.53)
   rustle(t,.28,.073,260,-.21)
 }
 // A page catches, flexes, then unfolds. The larger impulse follows the cut.
 for(const t of [25.91,27.85]){
   rustle(t,.43,.102,1410,-.34,.17)
   rustle(t+.067,.34,.071,3610,.39,.27)
   for(let i=0;i<45;i++){
     const p=rand()
     rustle(t+.033+.24*p,.014+.05*rand(),.013+.035*rand(),750+rand()*4200,-.43+p*.86,.06,1.46)
   }
   knock(t+.22,.154,.031,230,.16,.47)
 }
 // Shortwave tuning noise before the live beacon, repeating as the signal fades.
 for(const [t,a] of [[29.94,1],[31.77,.76],[32.092,.46]]){
   rustle(t,.27,.107*a,2450,.23,.04,1.44)
   rustle(t+.02,.31,.079*a,1080,-.26,.051)
   knock(t,.105,.063*a,538,.05,-.29)
 }
 for(let k=0;k<3;k++)knock(30.85+k*.28,.43,.022*(.61**k),1244,k%2?-.61:.55)
}

function master(track,target){
 for(let j=0;j<track.length;j+=2){
   const t=j/(2*sr)
   const fade=Math.min(1,t/.17)*(.5+.5*Math.cos(Math.PI*Math.min(1,Math.max(0,(t-32)/2))))
   track[j]*=fade;track[j+1]*=fade
 }
 const data=Buffer.from(track.buffer,track.byteOffset,track.byteLength)
 const ffmpeg=(options,stdin=data)=>{
   const result=spawnSync('ffmpeg',['-hide_banner','-nostats','-y',...options],{input:stdin,encoding:'utf8'})
   if(result.status!==0)throw Error(result.stderr)
   return result.stderr
 }
 const args=['-f','f32le','-ar',String(sr),'-ac','2','-i','pipe:0']
 const scan=['-af','ebur128=peak=true','-f','null','-']
 const report=ffmpeg([...args,...scan]).split('Summary:').at(-1)
 const measured=Number(report.match(/I:\s*(-?[\d.]+) LUFS/)?.[1])
 if(!Number.isFinite(measured))throw Error(report)
 const boost=Math.min(10,-21.5-measured)
 const chain='highpass=f=25,volume='+boost+'dB,alimiter=limit=.756:attack=4:release=105:level=0:latency=1,apad=whole_dur=36,atrim=duration=36'
 ffmpeg([...args,'-af',chain,'-c:a','pcm_s24le',target])
 console.log('Saved',target,ffmpeg(['-i',target,...scan],null).split('Summary:').at(-1))
}
const track=await liveAudio()
foley(track)
master(track,target)
