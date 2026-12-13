import * as T from 'three'

// Municipal storm-grid relic. Dimensions are in the hand camera's art units.
export const lumenPose=[17.5,-16.65,-37,.167,.029,12.45,3.7,-60]

const steel='steel',casework='polymer',lit='glow'
const ink=0x111a1f,blue=0x293740,chrome=0x97acaf,brass=0xe7ac62,copper=0xcc7240
const teal=0x1e6868,darkTeal=0x103f44,yellow=0xf5ae27,cream=0xffe1a6,ion=0x54eaff
const pi=Math.PI,axisY=3.7

// Enamel strips, contacts and slots on the two concentric dials.
function radial(b,type,color,a,r,z,w,h,y=axisY,lean=0){
  b.foil(type,color,-Math.sin(a)*r,y+Math.cos(a)*r,z,w,h,a+lean)
}

function turbine(b,anim,mats,{batch,screw}){
  // The central rotor turns under the stationary charge counter.
  const rotor=batch(anim,mats)
  anim.position.y=axisY
  b.drum(steel,blue,0,axisY,3.73,5.87,1.82,'z',32,6.08)
  b.drum(steel,chrome,0,axisY,4.66,5.6,.22,'z',32,5.77)
  b.drum(casework,ink,0,axisY,4.9,5.43,.42,'z',32)
  b.disc(steel,darkTeal,0,axisY,5.13,5.24,36)
  b.disc(casework,ink,0,axisY,5.15,4.95,36)
  b.disc(steel,copper,0,axisY,5.17,3.96,36)
  for(let i=0;i<6;i++){
    const a=(2-i)*pi/3+pi/6
    radial(b,steel,0x5c747a,a,4.49,5.19,2.4,.81)
    radial(b,casework,ink,a,4.49,5.21,2.28,.69)
    b.lamp(i,-Math.sin(a)*4.49,axisY+Math.cos(a)*4.49,5.23,2.1,.49,a)
    const t=a+pi/6
    radial(b,steel,brass,t,4.43,5.21,.28,.84)
    radial(b,casework,ink,t,4.53,5.23,.13,.58)
    screw(b,-Math.sin(t)*5.35,axisY+Math.cos(t)*5.35,5.12,'z',.3)
  }
  rotor.drum(steel,ink,0,0,4.15,3.8,2.61,'z',32)
  rotor.drum(steel,copper,0,0,4.47,3.83,.13,'z',32,3.83,true)
  rotor.drum(lit,ion,0,0,4.25,3.84,.22,'z',32,3.84,true)
  rotor.drum(steel,copper,0,0,5.49,3.46,.28,'z',32,3.79)
  rotor.disc(casework,ink,0,0,5.64,3.29,32)
  for(let i=0;i<18;i++){
    const t=i*pi/9
    radial(rotor,steel,i%3===0?brass:teal,t,2.81,5.66,.56,.92,0,-.43)
    radial(rotor,lit,i%3===0?0xffbf62:0x338c9b,t,2.86,5.68,.18,.62,0,-.43)
  }
  rotor.drum(steel,blue,0,0,5.72,2.03,.39,'z',6,2.38)
  rotor.disc(steel,chrome,0,0,5.93,1.77,24)
  rotor.disc(casework,darkTeal,0,0,5.95,1.65,24)
  rotor.disc(casework,ink,0,0,5.97,1.41,24)
  rotor.plate(lit,ion,[[-.2,1.09],[.68,1.09],[.06,.21],[.86,.21],[-.68,-1.2],[-.2,-.22],[-.87,-.22]],0,0,6,.02,.005)
  rotor.bake()
}

// Double insulated leads looping around the side of the housing. The
// contrasting outer braid is deliberately asymmetrical in the hand camera.
function leads(b){
  b.box(casework,blue,-6.58,5.26,-2.36,.7,2.85,1.98,.24)
  b.box(casework,ink,-5.12,6.12,-18.46,1.29,2.87,2.53,.26)
  for(let i=0;i<2;i++){
    const color=i?0xe75725:ink,h=5.78-i*1.04
    const curve=new T.CatmullRomCurve3([
      [-5.27,h,-2],[-7.4,h+.52,-3],[-7.66,h+1.64,-8],
      [-6.87,h+1.96,-14.5],[-5.56,h+.96,-17.83],[-4.73,h+.72,-18.7]
    ].map(p=>new T.Vector3(...p)))
    b.piece(new T.TubeGeometry(curve,12,.44,6),casework,color,0,0,0)
    b.drum(steel,brass,-6.95,h+.14,-2.53,.59,.56,'x',10)
    b.drum(steel,brass,-5.76,h+.97,-17.99,.6,.41,'x',10)
  }
  b.box(casework,ink,-7.37,7.14,-9.5,1.64,2.54,1.19,.28,0,-.13,.21)
  b.inlay(steel,chrome,-8.28,7.17,-9.5,.54,1.1)
}

// Painted markings follow the facets of the die-cast shoulders.
function shoulder(b,s){
  const angle=-s*Math.atan2(2.47,2.58)
  function strip(color,z,width,depth,tilt=0){
    const plane=new T.PlaneGeometry(width,depth).rotateZ(tilt).rotateX(-pi/2).rotateZ(angle)
    b.piece(plane,steel,color,s*5.04,8.81,z,0,0,0,width/20,depth/20)
  }
  strip(darkTeal,-7.12,2.3,5.27)
  strip(ink,-3.71,2.31,.3)
  for(let j=0;j<3;j++)strip(ink,-2.48+j*1.29,2.2,.68,-.42*s)
  for(let j=0;j<5;j++){
    const plane=new T.PlaneGeometry(1.69,.4).rotateX(-pi/2).rotateZ(angle)
    b.piece(plane,steel,j===0?cream:brass,s*5.065,8.837,-8.86+j*.87,0,0,0,.1,.04)
  }
}

export function lumen(body,anim,mats,kit){
  const {batch,decal,screw}=kit,b=batch(body,mats)
  b.box(casework,ink,0,-6.44,.8,5.12,12.58,6.66,.95,-.19)
  b.box(casework,blue,0,-2.02,-8.2,8.22,4.98,16.94,.72)
  const profile=[[-4.44,-2.34],[-6.33,-.26],[-6.33,7.1],[-3.75,9.57],[3.75,9.57],[6.33,7.1],[6.33,-.26],[4.44,-2.34]]
  b.plate(steel,yellow,profile,0,0,-5.1,16.27,.32)
  b.plate(casework,blue,profile,0,0,-11.82,1.38,.51)
  b.plate(steel,teal,profile,0,0,-13.94,1.66,.13)
  b.plate(casework,ink,profile,0,0,2.71,1.14,.45)
  b.plate(steel,yellow,profile,0,0,3.42,.61,.13)
  for(const s of [-1,1]){
    shoulder(b,s)
    b.foil(casework,ink,s*5.04,7.87,3.9,2.53,.44,-s*pi/4)
    b.foil(steel,cream,s*5.04,7.87,3.92,.97,.23,-s*pi/4)
    b.box(steel,blue,s*6.24,1.12,-3.8,1.39,4.84,14.54,.42)
    b.box(steel,teal,s*6.62,1.11,-3.72,1.16,4.17,13.33,.33)
    b.box(casework,ink,s*6.26,1.1,3.6,1.55,4.4,1.11,.23)
    b.foil(steel,teal,s*6.33,1.09,4.18,.61,3.61)
    for(let k=0;k<3;k++)b.foil(steel,chrome,s*6.33,1.04+k*.48,4.2,.68,.15,-s*.19)
  }
  b.inlay(casework,ink,-7.218,1.13,-3.74,11.36,3.42)
  decal(body,'LUMEN / 06','CITY GRID    •    STORM DIV.',10.29,2.6,-7.25,1.19,-3.77)
  screw(b,-7.24,1.1,-9.9,'x',.38)
  screw(b,-7.24,1.1,2.36,'x',.38)
  leads(b)
  turbine(b,anim,mats,kit)

  // Projecting power spine and nested copper windings.
  b.box(steel,blue,0,3.64,-22.66,10.25,10.13,16.44,1.09)
  b.box(steel,teal,0,3.71,-36.75,8.9,12.62,15.38,.97)
  b.box(casework,ink,0,.29,-36.75,9.42,6.27,14.7,.78)
  b.box(steel,blue,0,7.26,-25.03,5.72,3.46,23.44,.52)
  b.box(steel,chrome,0,8.85,-21.09,4,.45,10.94,.15)
  for(let i=0;i<6;i++){
    b.inlay(casework,ink,-5.14,2.25,-17.1-1.97*i,.98,4.12,.23)
    b.inlay(steel,copper,-5.16,2.24,-17.12-1.97*i,.47,3.58,.23)
    b.box(steel,ink,0,.5,-31.65-i*2,9.63,6.62,1.09,.14)
  }
  b.drum(steel,ink,0,axisY,-49.1,5.18,13.93,'z',16)
  for(let i=0;i<5;i++){
    b.drum(steel,copper,0,axisY,-45.41-i*2.15,6.06,1.21,'z',20)
    b.drum(lit,ion,0,axisY,-46.36-i*2.15,6.12,.53,'z',20,6.12,true)
  }
  b.drum(steel,blue,0,axisY,-56.82,5.66,2.48,'z',12,5.99)
  for(const s of [-1,1]){
    b.box(steel,blue,s*4.31,5.99,-36.11,2.17,5.69,17.73,.51)
    b.box(steel,yellow,s*4.62,6.27,-36.6,2.17,4.73,16.61,.49)
    b.box(steel,ink,s*4.32,8.43,-36.44,1.46,.84,11.1,.15)
    b.box(lit,ion,s*4.32,8.9,-36.44,.67,.15,9.99)
    b.box(steel,blue,s*5.13,axisY,-56.86,2.16,8.18,6.21,.47)
    b.box(steel,yellow,s*5.27,axisY,-56.82,2.27,7.73,5.1,.37)
    b.box(lit,ion,s*5.89,axisY,-53.66,.64,5.21,.22)
  }
  b.inlay(casework,ink,-5.72,6.33,-36.68,13.95,3.12)
  for(let j=0;j<6;j++)b.inlay(steel,j===0?cream:yellow,-5.74,6.31,-42.26+j*2.24,.94,2.58,-.51)
  b.box(steel,blue,0,8.89,-37.07,4.76,2.66,15.56,.37)
  b.box(steel,teal,0,10.16,-37.07,2.87,.65,11.72,.21)
  b.drum(lit,ion,0,axisY,-58.62,2.88,2.38,'z',12,1.1)

  // Open arc framing the bright point. Keep the space above it clear.
  b.box(steel,ink,0,9.88,-5.18,6.83,1.02,10.6,.25)
  for(const s of [-1,1]){
    b.box(steel,blue,s*2.92,11.19,-2.96,1.71,3.36,4.99,.33,0,0,-s*.19)
    b.box(steel,teal,s*2.94,11.31,-.52,1.44,2.76,.51,.13,0,0,-s*.19)
    b.foil(lit,ion,s*2.92,12.44,-.24,.88,.19)
    b.foil(casework,ink,s*2.92,11.65,-.24,.63,.36)
  }
  b.box(steel,ink,0,10.31,-55.58,1.24,4.83,2.37,.24)
  b.disc(casework,ink,0,12.45,-54.25,.71,14)
  b.disc(lit,0xfff9be,0,12.45,-54.22,.36,14)
  return b
}
