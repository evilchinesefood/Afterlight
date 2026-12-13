import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {finishes,slots} from './arsenal.js'

// Original painted castings, shadow panels and trim on the six props. The
// vertices share a batch with the hands, so tag the parts *before* merging.
const zones=[
 [[0x24353b,0x1c5a64,0x214650,0x27464e],[0x404c56],[0x577176,0xe6d6ab,0xad8958]],
 [[0x394144,0x494847,0xc36731,0xb1693a,0x894420,0x7e4326],[0x77472c,0xd37734],[0xe07c3b,0x836e4b,0xed9928,0xb39164]],
 [[0x6d755f,0x5a6459,0x324039],[0x242930,0x404c56],[0xff741d,0x8a946f,0x627068]],
 [[0xf03626],[0x832927],[0xff5233,0xffedc8]],
 [[0xe3d4af],[0x97744f,0x4e5151],[0xbd7744,0xeabb74]],
 [[0xf5ae27],[0x103f44,0x1e6868],[0xe75725,0xffe1a6,0xcc7240]]
].map(groups=>new Map(groups.flatMap((colors,i)=>colors.map(c=>[c,i]))))
export function markPaint(g,index,color){
 const zone=zones[index]?.get(color)
 if(zone!==undefined)g.userData.zone=zone
}
export function paintRange(out,part,start,end){
 if(part.userData.zone!==undefined)(out.zones??=[]).push([start*3,end*3,part.userData.zone])
}
// Store the factory colors only when repainting for the first time.
// The grain, cast wear, moving parts, decals and live inlays stay intact.
function tint(g,id){
 const {color}=g.attributes
 const {zones}=g.userData
 const base=g.userData.original??=color.array.slice()
 const paint=new T.Color(finishes[id].color)
 const palette=[paint,paint.clone().multiplyScalar(.31),new T.Color(finishes[id].trim)]
 for(const [start,end,zone] of zones){
   if(!id){color.array.set(base.subarray(start,end),start);continue}
   const c=palette[zone]
   for(let i=start;i<end;i+=3){
     const v=.7+.36*Math.max(base[i],base[i+1],base[i+2])
     color.array[i]=base[i]*.065+c.r*v
     color.array[i+1]=base[i+1]*.065+c.g*v
     color.array[i+2]=base[i+2]*.065+c.b*v
   }
 }
 // A compact batch can also have a partial LED update pending.
 color.clearUpdateRanges()
 color.needsUpdate=true
}

// One shared draw for the enamel chip, status lights and grade chevrons.
// Each sits on a clear part of the model, away from the aiming mark.
const anchors=[
 [-3.11,-1.32,-12.6,.73],[-8.76,.35,-4.78,1.02],
 [-4.82,4.73,-6.1,1],[-4.9,-.03,-13.8,.91],
 [-4.78,3.8,-10.8,1],[-5.22,4.7,-22.7,1.05]
]
const rear=[
 [-.12,-.43,6.22,.97],[-6.28,1.42,5.6,.76],[0,5.98,9.01,1.34],
 [0,4.39,8.62,1.33],[0,6.61,7.08,1.5],[0,-1.82,5.09,1.2]
]
const chipMaterial=new T.MeshPhongMaterial({vertexColors:true,shininess:43,specular:0x768287})
function badge(index,{rank,core,control}){
 const parts=[]
 function plate(x,y,z,w,h,d,color,tilt=0,bright=1){
   const g=new T.BoxGeometry(w,h,d).rotateX(tilt).translate(x,y,z)
   const c=new T.Color(color).multiplyScalar(bright)
   const rgb=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
   for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,c.r,c.g,c.b)
   g.setAttribute('color',rgb)
   parts.push(g)
 }
 const dark=0x161d23,steel=0x62747b
 plate(.28,0,0,1.12,2.99,10.4,dark)
 plate(-.32,0,0,.58,2.46,10.6,steel)
 plate(-.59,0,0,.29,2.58,10.23,dark)
 // Split the plate into two glowing enamel keys. A vacant key carries
 // a black ribbed cap. The colors match the mod cards in the armory.
 for(const [slot,id,z] of [['core',core,-2.79],['control',control,1.07]]){
   const key=slots[slot][id]
   plate(-.83,0,z,.39,2.19,3.56,id?0x3b464e:0x22282d)
   if(id){
     plate(-1.09,0,z,.16,1.71,2.78,key.color,.0,1.43)
     for(let i=0;i<id;i++)plate(-1.2,0,z+(i-(id-1)/2)*.61,.15,1.42,.26,dark,.29)
     plate(-.64,1.38,z,.45,.18,2.79,key.color,0,1.5)
   }else for(let i=-1;i<=1;i++)plate(-1.07,0,z+i*.76,.14,1.54,.28,steel,.25)
 }
 for(let i=0;i<=rank;i++){
   for(const side of [-1,1])plate(-.8,side*.43,3.28+i*.581,.17,.96,.31,0xffbf42,side*.42,1.4)
 }
 const [x,y,z,s]=anchors[index]
 for(const g of parts)g.scale(s,s,s).translate(x,y,z)
 // Three grade marks face the player. The two colors mirror the side
 // cartridge when viewed from behind, including during a reload.
 const [cx,cy,cz,r]=rear[index]
 plate(cx,cy,cz,4.05*r,.82*r,.45,0x171c1f)
 for(const side of [-1,1]){
   const mod=side<0?slots.core[core]:slots.control[control]
   plate(cx+side*1.4*r,cy,cz+.24,1.02*r,.43*r,.11,mod.color||steel,0,mod.color?1.98:.52)
 }
 for(let i=0;i<3;i++)plate(cx+(i-1)*.45*r,cy,cz+.24,.24*r,.46*r,.1,i<=rank?0xffb540:steel,0,i<=rank?2:.44)
 const mesh=new T.Mesh(mergeGeometries(parts),chipMaterial)
 mesh.name='Armory • grade and modules'
 return mesh
}
export function dresser(index,body,mats){
 const surfaces=[]
 body.traverse(o=>{
   if(!o.geometry)return
   for(const g of [o.geometry,mats.smallBatches.get(o.geometry)])
     if(g?.userData.zones)surfaces.push(g)
 })
 let previous=0,last=0,chip
 return ({finish=0,core=0,control=0,rank=0}={})=>{
   if(previous!==finish){
     for(const g of surfaces)tint(g,finish)
     previous=finish
   }
   const next=core*100+control*10+rank
   if(next===last)return
   if(chip){body.remove(chip);chip.geometry.dispose();chip=null}
   if(next)body.add(chip=badge(index,{core,control,rank}))
   last=next
 }
}
