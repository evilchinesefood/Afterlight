// Camera blocking for the press stills. This runs inside the development
// game. Keep all street props, fog, weather, dynamic lights and skin LODs.
// The comparison view omits the weapon pass and HUD on both releases.
export function prepareStage(){
  const {camera,horde,look,ctx,draw,tick,renderer,setTime,reset}=lab
  document.querySelector('#hud').hidden=true
  let lens=50,hands=false
  const render=renderer.render.bind(renderer)
  renderer.render=(s,c,...args)=>{
    if(c.isPerspectiveCamera&&c!==camera&&!hands)return
    return render(s,c,...args)
  }
  const project=camera.updateProjectionMatrix.bind(camera)
  camera.updateProjectionMatrix=()=>{camera.fov=lens;project()}
  const p=camera.position,canvas=renderer.domElement,pi=Math.PI
  function picture(time,x,y,z,yaw,pitch,fov,firstPerson=false){
    setTime(time);lens=fov;hands=firstPerson
    p.set(x,y,z);look(yaw,pitch);p.set(x,y,z)
    draw(.016,.016);draw(.016,.016)
    return canvas.toDataURL('image/jpeg',.974).split(',')[1]
  }
  function start(mode){
    reset(mode)
    for(let i=0;i<48;i++)tick(1/60)
  }
  function park(){
    for(const {root} of horde.list){
      root.position.set(39,0,-35)
      root.visible=false
    }
  }
  function pose(i,x,z,angle,at=11.15,speed=0,attack=0){
    const a=horde.list[i]
    a.root.position.set(x,0,z)
    a.root.rotation.y=angle
    a.root.visible=true
    a.animate(0)
    for(let j=0;j<=15;j++)a.animate(at+(j-15)/30,speed,j===15?attack:0)
    return a
  }
  function street(){
    start('extract')
    park()
    lab.line=(light=28,reverse=false,front=0)=>{
      park()
      const axis=reverse?-1:1
      const ids=[0,1,2,4,5,3]
      for(let n=0;n<ids.length;n++){
        const x=(n-2.5)*.856
        pose(ids[n],axis*x,6-axis*front,reverse?pi-.085*x:-.085*x)
      }
      horde.groundShadows?.()
      return picture(light,0,1.097,6+axis*(4.43-front),reverse?pi:0,-.025,44)
    }
    lab.study=(ids=[0,2],time=26,dist=1.11,height=1.53,spacing=.58,frame=14,hit=0)=>{
      park()
      for(let n=0;n<ids.length;n++){
        const x=(n-(ids.length-1)/2)*spacing
        pose(ids[n],x,6,-x*.32,frame,0,hit)
      }
      horde.groundShadows?.()
      return picture(time,0,height,6+dist,0,0,39)
    }
  }
  function crowd(seeds){
    start('extract')
    const pool=horde.snapshot()
    for(const role of pool.reserve)horde.spawnVariant(role.variant,0,0,0,0)
    const shot=horde.snapshot()
    if(seeds)for(let i=6;i<shot.list.length;i++)shot.list[i].seed=seeds[i-6]
    if(!horde.restore(shot))throw Error('Unable to stage the cast')
    if(horde.list.length!==24)throw Error('The resident cast needs 24 actors')
    lab.company=({time=22,reverse=false,y=4.05,d=4.28,yaw=0,tilt=-.447,fov=42,rows=[7,8,9],
      spacing=[.843,1.091,1.105],depth=[0,2.22,5.27],z=1.62,x=.13,order=[],frame=10.8}={})=>{
      const axis=reverse?-1:1
      const ids=[]
      let num=0
      rows.forEach((count,r)=>{
        for(let n=0;n<count;n++){
          const id=order[num]??num
          const sx=(n-(count-1)/2)*spacing[r]+Math.sin(id*11.1)*.061
          const span=d+depth[r]+Math.cos(id*2.8)*.107
          const actor=pose(id,x+sx*axis,z-span*axis,(reverse?pi:0)-Math.atan2(sx,span)+.128*Math.sin(id*5.72),
            frame,.53+.58*Math.abs(Math.cos(id*26)))
          const a=actor.root.userData.appearance
          ids.push([actor.seed,a.variant,a.outfit,a.hat||a.hair,a.gear,a.face,a.wounds,Math.round(a.height*100)])
          num++
        }
      })
      horde.groundShadows()
      const data=picture(time,x,y,z,(reverse?pi:0)+yaw,tilt,fov)
      return {data,ids}
    }
  }
  function people(){
    start('story')
    park()
    lab.person=(i,close=false,time=32.8)=>{
      const loc=ctx.people[i]
      const y=close?(i?1.535:1.64):1.015
      const z=loc.z+(close?.986:2.67)
      p.set(loc.x,y,z);look(0,0)
      lab.story.update(time-1,p,true)
      horde.groundShadows?.()
      return picture(time,loc.x,y,z,0,close?-.04:-.028,close?37:44)
    }
  }
  lab.lens=(degrees,first=false)=>{lens=degrees;hands=first}
  Object.assign(lab,{street,crowd,people})
}
