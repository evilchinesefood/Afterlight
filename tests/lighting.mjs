import assert from 'node:assert/strict'
import {enter} from './play.mjs'
const {page,browser}=await enter(1280,720,'low')
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,512))})
try{
 const report=await page.evaluate(()=>{
  const {ctx,camera,renderer,look,draw,tick,field,opts,pressed}=lab
  const scene=ctx.scene
  const sun=scene.children.find(s=>s.isDirectionalLight)
  const spot=scene.children.find(s=>s.isSpotLight)
  const shadow=renderer.shadowMap.render
  let solar=0,beam=0,actors=0
  renderer.shadowMap.render=function(lights,...args){
    if(this.needsUpdate&&lights.includes(sun)&&sun.shadow.needsUpdate)solar++
    if(this.needsUpdate&&lights.includes(spot)&&spot.shadow.needsUpdate)beam++
    return shadow.call(this,lights,...args)
  }
  const buffer=renderer.renderBufferDirect
  renderer.renderBufferDirect=function(c,s,g,m,o,...args){
    if(c===spot.shadow.camera&&o.isSkinnedMesh&&g.drawRange.count>0)actors++
    return buffer.call(this,c,s,g,m,o,...args)
  }
  function check(pass,msg){if(!pass)throw Error(msg)}
  function frame(dt=1/60){tick(dt);draw(dt,dt)}
  const out=[]
  for(const kind of ['low','auto','high','low']){
    opts.quality=kind
    lab.reset('blackout')
    lab.setTime(56)
    camera.position.set(0,1.62,13);look(0,-.052)
    frame()
    for(let j=0;j<20;j++)tick(1/60)
    const start=solar
    const old=beam
    pressed.add('KeyT');frame()
    for(let i=0;i<8;i++){look(.046*i,-.05);frame()}
    check(lab.state.torch&&beam>old,'flashlight depth not refreshed')
    check(solar===start,'beam forced static shadow redraw')
    check(kind!=='high'||actors>0,'near characters missing from beam')
    const gl=renderer.getContext()
    const pixels=new Uint8Array(4)
    gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    check(!gl.getError()&&pixels[0]+pixels[1]+pixels[2]>0,'invalid world render')
    check(spot.shadow.map.width===spot.shadow.mapSize.x,'spot atlas size mismatch')
    check(sun.shadow.map.width===sun.shadow.mapSize.x,'sun atlas size mismatch')
    out.push({kind,solar,beam,actors,buffer:gl.drawingBufferWidth,sun:sun.shadow.map.width,spot:spot.shadow.map.width})
    const lights=ctx.bunkLights[0]
    field.state.shelters[0].builds[0]=true
    frame();check(lights.bloom.opacity===0,'ungrounded shelter')
    Object.assign(field.state.grid[0],{on:true,primed:true,start:-1})
    frame();check(lights.bloom.opacity===1,'powered shelter')
    pressed.add('KeyT');frame()
    const idle=beam
    for(let i=0;i<5;i++){look(.12*i,-.04);frame()}
    check(beam===idle,'idle flashlight rendered a new shadow')
  }
  return out
 })
 assert.deepEqual(errors,[])
 console.log('Shadow atlases and live preset switches verified',JSON.stringify(report))
}finally{await browser.close()}
