import {scenery} from './scenery'
import {fieldKit} from './field-kit'

const names={food:'Field ration',battery:'Battery',scrap:'Scrap metal',cloth:'Cloth',medicine:'Medical supplies',pack:'Backpack'}

export function fieldSupplies(ctx){
  const {material,models}=fieldKit(),items=[]
  material.emissiveMap=material.map
  material.emissive.set(0xffffff)
  material.emissiveIntensity=.036
  const layer=scenery(ctx,'Field supplies',material,{moving:true,cast:false})
  const avoid=[[-24.4,-22.35],[60.4,-13.65],[-16,-90],[-5.14,12.84],[6.6,-25],[-6.3,-43],[6.4,-57],[-3,-82],[11,-101],[17,-108],[14,-105],...ctx.sites.map(s=>[s.x,s.z])]
  function put(type,x,z,heading=0,indoor=false){
    for(const [dx,dz] of [[0,0],[.86,.47],[-.83,-.6],[-.55,1.18],[.69,-1.43],[1.7,.21],[-1.55,.31],[0,1.85]]){
      const X=x+dx,Z=z+dz
      if(!ctx.clear(X,Z,.52)||avoid.some(([a,b])=>(X-a)**2+(Z-b)**2<7.84))continue
      const verge=Math.max(Math.abs(X),Math.abs(Z))>72&&Math.abs(X)>5.45&&Math.abs(Z-88)>9
      const y=indoor?.057:verge?-.039:-.002
      const model=models[type],{width,height,depth}=model
      const display={width,depth,height,yaw:heading,y,range:19}
      const owner={display,x:X,z:Z,type,title:names[type],taken:false,d:Infinity}
      layer.place(model,X,y,Z,heading,{owner,near:type==='pack'?6.4:5.2,range:display.range})
      avoid.push([X,Z])
      items.push(owner)
      return
    }
  }
  put('pack',1.78,11.16,-.54)
  put('food',-1.74,11.12,.53)
  put('cloth',-5,17.34,1.14)
  put('battery',4.82,15.61,-1.83)
  put('scrap',-4.56,3.79,.74)
  put('medicine',4.47,-7.73,-.35)
  const stock=[
    ['scrap','cloth'],['medicine','battery'],['food','food'],['pack','scrap'],
    ['food','cloth'],['scrap','battery'],['pack','cloth'],['food','battery'],
    ['scrap','pack'],['medicine','cloth'],['battery','scrap'],['cloth','medicine'],
    ['food','battery'],['food','medicine'],['pack','scrap'],['battery','cloth']
  ]
  ctx.sites.forEach(({x,z},i)=>{
    const s=Math.sign(x),pair=stock[i%stock.length]
    put(pair[0],x-5.87*s,z-4.01*s,s*.4,true)
    put(pair[1],x+5.48*s,z+([2,11].includes(i)?-4.25:4.18)*s,Math.PI-s*.5,true)
  })
  for(const [type,x,z] of [
    ['scrap',-3.7,-21],['food',3.79,-30],['cloth',-3.73,-40],
    ['battery',3.35,-51],['medicine',-3.13,-66],['food',-3.9,-75],
    ['cloth',7.7,-81],['scrap',-8,-90],['battery',4,-95],
    ['pack',18.8,-102],['medicine',9,-111],['food',-2.52,-115],
    ['food',-5,81],['cloth',4,95],['battery',-4,110]
  ])put(type,x,z,x>0?-.49:.47)
  layer.bake()
  return items
}
