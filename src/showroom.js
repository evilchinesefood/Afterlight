import * as T from 'three'

// The turntable only renders on change while the game is paused. It shares
// the view's procedural artwork, without any world effects or glove geometry.
export function showroom(canvas,presentation){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(25,1,.3,1400)
 const stage=new T.Group(),cache=new Map()
 const light=(color,power,x,y,z)=>{
   const l=new T.DirectionalLight(color,power)
   l.position.set(x,y,z);scene.add(l)
 }
 scene.add(stage,new T.HemisphereLight(0xe2edff,0x806456,1.64))
 light(0xffedca,2.75,-3,4,1.3)
 light(0xace9ff,3,2,2,-1.4)
 light(0xffbd79,.58,4,.7,3)
 let renderer,current,drag,frame,yaw,pitch,zoom
 function reset(){
   yaw=1.16;pitch=.18;zoom=1
 }
 function draw(){
   frame=0
   if(!current||!canvas.clientWidth||!canvas.clientHeight)return
   if(!renderer){
     renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
     renderer.setClearColor(0,0)
     renderer.setPixelRatio(Math.min(1.75,devicePixelRatio*1.25))
     renderer.toneMapping=T.ACESFilmicToneMapping
     renderer.toneMappingExposure=1.34
   }
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
   camera.aspect=w/h
   const b=current.size,fit=Math.max(b.y+Math.min(b.x,15)*.12,b.z/camera.aspect)
   camera.position.z=fit*2.58/zoom
   camera.updateProjectionMatrix()
   stage.rotation.set(pitch,yaw,0,'XYZ')
   stage.rotation.order='ZXY';stage.rotation.z=-.067
   renderer.render(scene,camera)
 }
 function request(){
   if(!frame&&current)frame=requestAnimationFrame(draw)
 }
 function show(index,kit){
   if(!cache.has(index)){
     const model=presentation(index)
     const bounds=new T.Box3().setFromObject(model.body,true)
     model.size=bounds.getSize(new T.Vector3())
     bounds.getCenter(model.body.position).negate()
     cache.set(index,model)
   }
   const model=cache.get(index)
   if(current!==model){stage.clear();stage.add(model.body);current=model;reset()}
   current.show(kit);request()
 }
 function hide(){
   current=drag=null;stage.clear()
   if(frame)cancelAnimationFrame(frame)
   frame=0
 }
 const clamp=T.MathUtils.clamp
 canvas.onpointerdown=e=>{
   if(e.button!==0)return
   drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
   if(!drag)return
   yaw+=(e.clientX-drag[0])*.011
   pitch=clamp(pitch+(e.clientY-drag[1])*.009,-1.05,1.05)
   drag[0]=e.clientX;drag[1]=e.clientY;request()
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>drag=null
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.67,1.66);request()}
 canvas.ondblclick=()=>{reset();request()}
 canvas.oncontextmenu=e=>e.preventDefault()
 window.addEventListener('resize',request)
 return {show,hide,reset(){reset();request()}}
}
