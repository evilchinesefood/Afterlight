import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const dir=process.env.OUT||'/tmp/afterlight-frames'
const video=process.env.VIDEO||'media/Afterlight-1.9-Restless.mp4'
const street=video.includes('Street-Level')
const {fps,seconds}=JSON.parse(fs.readFileSync(dir+'/timeline.json'))
assert.equal(fs.statSync(dir+'/mix.pcm').size,seconds*48000*4)
const n=fps*seconds
for(let i=0;i<n;i++)assert.ok(fs.statSync(dir+'/'+String(i).padStart(4,'0')+'.jpg').size>1000)
execFileSync('ffmpeg',[
 '-hide_banner','-loglevel','error','-y','-framerate',String(fps),'-i',dir+'/%04d.jpg',
 '-f','s16le','-ar','48000','-ac','2','-i',dir+'/mix.pcm','-frames:v',String(n),
 '-vf','scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p',
 // Leave room for the audio track and container under the host's 25 MiB static file limit.
 '-c:v','libx264','-preset','slow','-crf',street?'17':'18','-maxrate',street?'7300k':'7500k','-bufsize',street?'9400k':'10500k',
 '-profile:v','high','-level:v','4.1','-g',String(fps*2),
 '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
 ...street?['-af','acompressor=threshold=0.125:ratio=3:attack=12:release=210:makeup=1.6,alimiter=limit=0.91:level=false:latency=true']:[],
 '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',video
],{stdio:'inherit'})
const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
 'stream=codec_name,duration,width,height,nb_frames,channels','-of','json',video],{encoding:'utf8'}))
console.log(streams,fs.statSync(video).size)
assert.ok(fs.statSync(video).size<=25*1024*1024,'Clip exceeds the hosting limit')
assert.ok(streams.some(s=>s.codec_name==='h264'&&Number(s.nb_frames)===n&&s.height*16===s.width*9))
assert.ok(streams.some(s=>s.codec_name==='aac'&&s.channels===2))
assert.ok(streams.every(s=>Math.abs(+s.duration-seconds)<1/fps))
