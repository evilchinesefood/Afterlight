import {enter} from './play.mjs'
const {browser,page}=await enter(1024,576,'low')
try{
for(const [width,height] of [[1024,576],[640,360],[480,270]]){
 await page.setViewportSize({width,height})
 console.log(await page.evaluate(async()=>{
  const frame=()=>new Promise(requestAnimationFrame)
  const stats=[]
  for(let i=0;i<50;i++){
   let t=await frame()
   if(i>7)stats.push(t)
   lab.tick(.016);lab.draw(.016)
  }
  let gl=lab.renderer.getContext()
  return [gl.drawingBufferWidth,gl.drawingBufferHeight,1000*(stats.length-1)/(stats.at(-1)-stats[0]),lab.state.stats]
 }))
}
}finally{await browser.close()}
