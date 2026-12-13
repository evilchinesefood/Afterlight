// Budget the number of pixels actually rendered. Treat a 4K monitor and
// a laptop alike at the same budget, including on portrait displays.
export function resolution(software){
 const ladder=software?[512,576,640,704,800]:[640,752,864,960,1088,1280,1440,1600]
 let level=software?2:5,elapsed=0,frames=0,good=0,drops=0,previous
 return function sample(quality,width,height,dpr,dt,cached){
   const span=Math.sqrt(width*height*16/9)
   if(quality!==previous){
     previous=quality
     elapsed=frames=good=drops=0
   }
   if(quality==='high')return Math.min(dpr,1.5)
   if(quality==='low')return Math.min(.55,900/span)
   // Ignore tab suspension. One isolated stall from e.g. a new shader
   // shouldn't resize every framebuffer. Do react quickly to sustained load.
   if(dt>0&&dt<.5){
     frames++
     elapsed+=Math.min(dt,.1)
     if(dt>.020)drops++
     if(frames>=6 && (elapsed>=.42||frames>=45)){
       const fps=frames/elapsed
       good=fps>=59&&!cached?good+1:0
       if(fps<55&&drops>=2){
         while(level>0&&ladder[level-1]>=span)level--
         level=Math.max(0,level-(fps<38?2:1))
       }else if(good>=7&&level<ladder.length-1&&ladder[level]<span){
         level++
         good=0
       }
       elapsed=frames=drops=0
     }
   }
   return Math.min(1,ladder[level]/span)
 }
}
