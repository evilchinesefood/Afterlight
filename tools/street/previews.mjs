// Pre-encode the small web gallery previews. The comparison itself and
// the full-size links always use the unscaled in-game frames.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
const folder='reports/street'
for(const file of fs.readdirSync(folder).filter(f=>f.endsWith('-after.webp'))){
 const src=folder+'/'+file
 execFileSync('ffmpeg',['-nostdin','-loglevel','error','-y','-i',src,
   '-vf','scale=288:162:flags=lanczos','-frames:v','1','-c:v','libwebp','-q:v','83',
   src.replace('-after.webp','-preview.webp')])
}
