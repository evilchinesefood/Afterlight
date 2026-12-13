// Budget the number of rendered pixels, not a fraction of monitor width.
// A portrait display and a 4K monitor get the same total pixel allowance.
export function resolution(software){
 const ladder=software?[512,576,640,704,800]:[640,752,864,960,1088,1280,1440,1600]
 let level=software?2:5,elapsed=0,frames=0,good=0,drops=0,previous
 let cooldown=0,trial=-1,hysteresis=0,live=0
 return function sample(quality,width,height,dpr,dt,cached){
   const span=Math.sqrt(width*height*16/9)
   if(quality!==previous){
     previous=quality
     elapsed=frames=good=drops=live=cooldown=hysteresis=0;trial=-1
   }
   if(quality==='high')return Math.min(dpr,1.5)
   if(quality==='cpu')return Math.min(1,384/span)
   if(quality==='low')return Math.min(.55,900/span)
   // A single compilation, window resize or tab suspension shouldn't
   // trigger a reallocation. Detect a sustained horde slowdown quickly.
   if(dt>0&&dt<.25){
     frames++;elapsed+=Math.min(dt,.068)
     if(!cached)live++
     if(dt>.0205)drops++
     const overloaded=drops>=4&&drops*2>=frames
     if(frames>=7&&(overloaded||elapsed>=.42||frames>=45)){
       const fps=frames/elapsed
       cooldown=Math.max(0,cooldown-elapsed)
       // Cached stationary scenes cost much less than walking past the
       // same view. Do not upshift the first step out of cover.
       good=fps>=58.8&&drops<=1&&live>=frames*.8?good+1:0
       if(fps<57.5&&drops>=2){
         while(level>0&&ladder[level-1]>=span)level--
         if(level>0){
           // If the previous attempt to grow immediately went over budget,
           // spend longer at this rung before repeating the experiment.
           if(trial===level)hysteresis=Math.min(12,hysteresis*2+2)
           cooldown=1.5+hysteresis
           trial=-1
           level=Math.max(0,level-(fps<37.5?2:1))
         }
         good=0
       }else if(good>=7&&!cooldown&&level<ladder.length-1&&ladder[level]<span){
         if(trial===level)hysteresis=Math.max(0,hysteresis*.5-1)
         trial=++level
         good=0
       }
       elapsed=frames=drops=live=0
     }
   }
   return Math.min(1,ladder[level]/span)
 }
}
