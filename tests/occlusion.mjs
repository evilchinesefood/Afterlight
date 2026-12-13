// Compare the two world buffers before postprocessing and the first-person
// overlay, using the same camera, pose, time and lights for each pair.
export function compareOcclusion(samples){
 const {renderer:r,ctx,look,tick,draw,camera}=lab
 const {scene}=ctx,occluders=scene.userData.occlusion
 if(!occluders)throw Error('Missing wall culling')
 const gl=r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
 const hdr=gl.getExtension('EXT_color_buffer_float')
 const Type=hdr?Float32Array:Uint8Array
 const pixels=[new Type(w*h*4),new Type(w*h*4)],results=[]
 const original=r.render,now=performance.now
 let target
 try{
  // Capture the game's actual render target without adding debug hooks
  // to a production build. Stop animation based on the wall clock.
  performance.now=()=>800
  r.render=function(s,c){
    if(s===scene&&c===camera)target=r.getRenderTarget()
    return original.call(this,s,c)
  }
  for(const area of ['city','horde','forest','interiors']){
   const interiors=area==='interiors'
   setup(interiors?'city':area)
   if(interiors)for(const b of ctx.boxes)if(b.initial)ctx.hide(b)
   const frames=interiors?ctx.sites.length*6:samples
   for(let t=0;t<frames;t++){
    if(interiors){
      // Look through both sides of the open entrances and up at the lintels.
      const site=ctx.sites[Math.floor(t/6)],side=t%6
      const angle=site.x>72?(site.z<0?0:Math.PI):-Math.sign(site.x)*Math.PI*.5
      const offset=side<3?11.6:6.5
      camera.position.x=site.x+offset*Math.sin(angle)
      camera.position.z=site.z+offset*Math.cos(angle)
      look(angle+(side<3?0:Math.PI)+(side%3-1)*.69,.19*(side%3)-.11)
    }else{
      camera.position.x=3*Math.sin(t*.42)
      camera.position.z=(area==='forest'?-87:14)-Math.floor(t/12)*8
      look(1.7*Math.sin(.45*t),-.04+.19*Math.sin(.07*t))
    }
    tick(1/60);draw(1/60,0)
    if(!target)throw Error('No world pass')
    const triangles=[],calls=[]
    for(let i=0;i<2;i++){
      scene.userData.occlusion=i?occluders:null
      r.info.reset();r.setRenderTarget(target);r.clear();r.render(scene,camera)
      gl.readPixels(0,0,w,h,gl.RGBA,hdr?gl.FLOAT:gl.UNSIGNED_BYTE,pixels[i])
      const err=gl.getError()
      if(err)throw Error('WebGL error '+err)
      triangles.push(r.info.render.triangles);calls.push(r.info.render.calls)
    }
    const [p,q]=pixels
    let changed=0
    for(let k=0;k<p.length;k+=4){
      if(p[k]!==q[k]||p[k+1]!==q[k+1]||p[k+2]!==q[k+2])changed++
    }
    results.push({area,t,triangles,calls,changed})
    r.setRenderTarget(null)
   }
  }
  return results
 }finally{
  performance.now=now
  r.render=original
  scene.userData.occlusion=occluders
  r.setRenderTarget(null)
 }
}
