// KITE 3 • original three-pulse prop. Distances are local view-model art units.
import * as T from 'three'

export const kitePose=[17.7,-15.9,-35,.147,.018,11.55,2.7,-50.8]

const steel='steel',enamel='polymer',glow='glow'
const ink=0x101620,graphite=0x202832,slate=0x495865,edge=0x9caab0,
      oxblood=0x832927,red=0xf03626,flare=0xff5233,ivory=0xffedc8,
      brass=0xe3a063,mint=0x70ffda
const side=-Math.PI/2

// A clipped-corner lens floating between the two fins. Preserve a clear
// view above the reticle, with the colored reflection confined to the edge.
function glass(body,{paint,prism}) {
  const map=paint(128,128,(c,w,h)=>{
    const tint=c.createLinearGradient(0,0,w*.34,h)
    for(const [t,color] of [[0,'#e2fff498'],[.12,'#76efe161'],[.46,'#1f7d8627'],
      [.49,'#bbfff64b'],[.52,'#20576928'],[1,'#ff84454a']])tint.addColorStop(t,color)
    c.fillStyle=tint
    c.fillRect(0,0,w,h)
    c.strokeStyle='#bcfffbba';c.lineWidth=2
    c.beginPath();c.moveTo(1,96);c.lineTo(1,30);c.lineTo(23,1)
    c.lineTo(105,1);c.lineTo(127,30);c.lineTo(127,96);c.stroke()
    c.fillStyle='#c4fff295'
    for(let i=0;i<3;i++){
      c.fillRect(9,55+i*8,i===1?8:4,2)
      c.fillRect(i===1?111:115,55+i*8,i===1?8:4,2)
    }
  })
  const shape=new T.Shape([[-4.26,-3.22],[4.26,-3.22],[4.26,1.75],[2.7,3.22],
    [-2.7,3.22],[-4.26,1.75]].map(([x,y])=>new T.Vector2(x,y)))
  const geo=new T.ShapeGeometry(shape),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/8.52,.5+uv.getY(i)/6.44)
  const pane=new T.Mesh(geo,prism(map))
  pane.position.set(0,kitePose[5],-9.2)
  body.add(pane)
}

// The tail badge is cut from matte foil so it picks up the same nicks and
// changes in illumination as its surroundings. No texture or extra draw.
function badge(b) {
  const letters=[
    // K, I, T, E and the red flight number.
    [[0,0],[0,1],[.22,1],[.22,.61],[.54,1],[.82,1],[.42,.52],[.82,0],[.53,0],[.22,.4],[.22,0]],
    [[.92,0],[.92,1],[1.15,1],[1.15,0]],
    [[1.26,1],[2.03,1],[2.03,.81],[1.76,.81],[1.76,0],[1.53,0],[1.53,.81],[1.26,.81]],
    [[2.14,0],[2.14,1],[2.83,1],[2.83,.81],[2.36,.81],[2.36,.6],[2.77,.6],[2.77,.41],[2.36,.41],[2.36,.19],[2.83,.19],[2.83,0]],
    [[3.1,0],[3.1,.2],[3.59,.2],[3.59,.41],[3.22,.41],[3.22,.6],[3.59,.6],[3.59,.8],[3.1,.8],[3.1,1],[3.68,1],[3.82,.87],[3.82,.59],[3.73,.5],[3.82,.41],[3.82,.13],[3.68,0]]
  ]
  letters.forEach((path,i)=>{
    const shape=new T.Shape(path.map(([x,y])=>new T.Vector2((x-1.98+.16*y)*1.37,y*1.43)))
    b.piece(new T.ShapeGeometry(shape),enamel,i===4?flare:ivory,0,1.74,8.53,0,0,0,.14,.14)
  })
  b.foil(steel,slate,-.74,1.28,8.53,4.04,.095)
  for(let i=0;i<3;i++)b.foil(enamel,flare,1.75+i*.39,1.28,8.53,.22,.29,-.43)
}

// The loose pulse cell has an independent transform during the exchange.
function cell(b,screw){
  b.box(steel,graphite,0,-11.32,-15.4,7.18,16.9,10.52,.69,.11)
  b.box(steel,slate,0,-3.59,-14.57,6.34,2.73,9.74,.52,.11)
  b.box(enamel,ink,0,-18.72,-16.22,7.67,2.01,11.24,.38,.11)
  b.box(enamel,red,0,-17.93,-16.14,7.74,1.04,11.15,.32,.11)
  b.plate(enamel,oxblood,[[-20.02,-6.6],[-11.9,-6.6],[-10.77,-8.25],[-11.61,-16.53],[-19.08,-16.53],[-20.91,-14.37]],-3.56,0,0,.36,.14,side)
  for(let i=0;i<3;i++){
    const z=-13.74-2.31*i
    b.box(steel,graphite,-3.88,-11.62,z,.47,8.95,1.87,.23,.105)
    b.inlay(enamel,ink,-4.13,-11.62,z,1.13,7.75,.105)
    b.inlay(glow,mint,-4.16,-9.42,z+.23,.42,2.5,.105)
    b.inlay(steel,brass,-4.16,-13.02,z-.15,.41,2.38,.105)
    const port=-11.52-i*2.86
    b.drum(steel,ink,0,-2.24,port,1.22,.99,'y',12)
    b.disc(steel,brass,0,-1.72,port,.93,12,'y')
    b.disc(glow,mint,0,-1.69,port,.42,12,'y')
  }
  b.box(enamel,graphite,0,-11.6,-10.14,4.75,9.89,.7,.29,.11)
  for(let i=0;i<4;i++)b.box(steel,slate,0,-8.89-i*1.83,-9.41-i*.2,3.78,.86,.21,.09,.11)
  b.box(enamel,ivory,0,-16.74,-16,7.62,.52,11.02,.11,.11)
  for(const x of [-2.42,2.42])screw(b,x,-18.88,-10.58,'z',.4)
  b.bake()
}

export function kite(body,anim,mats,kit){
  const {batch,screw,decal}=kit
  const b=batch(body,mats)
  cell(batch(anim,mats),screw)

  // Dark underbody and the stepped shoulder of the enamel shell.
  b.box(enamel,graphite,0,-6.32,.81,5,12.6,6.7,1,-.2)
  b.box(enamel,ink,0,-12.43,2.12,5.29,1.63,6.98,.46,-.2)
  b.box(enamel,red,0,-11.61,1.94,5.17,.39,6.83,.15,-.2)
  for(let i=0;i<4;i++)b.inlay(enamel,ink,-2.54,-6.97-i*1.17,.96+i*.23,4.45,.62,.2)
  b.box(steel,ink,0,-2.22,-4.67,6.04,1.89,9.73,.61)
  b.box(enamel,oxblood,-3.08,-2.38,-6.5,.62,1.28,5.65,.29)
  screw(b,-3.42,-2.47,-7.85,'x',.42)
  b.plate(enamel,graphite,[[-24,1],[-21.34,-5.42],[-10.2,-5.42],[-7.24,-2.15],[3.85,-2.15],
    [7.67,.64],[7.67,4.61],[-21,4.61]],0,0,0,7.89,.22,side)
  b.box(steel,ink,0,-4.83,-14.78,8.72,2.02,12.57,.35)
  b.box(enamel,oxblood,0,-3.04,-14.79,8.45,2.56,12.33,.44)
  b.box(enamel,graphite,0,-5.86,-14.78,7.44,.21,11.13,.1)
  b.box(enamel,ink,0,-6.01,-14.78,6.55,.16,10.38)
  for(let i=0;i<3;i++){
    b.drum(steel,slate,0,-6.13,-11.86-i*2.92,1.32,.19,'y',12)
    b.drum(enamel,ink,0,-6.27,-11.86-i*2.92,1.06,.12,'y',12)
    b.inlay(steel,brass,-4.25,-3.02,-11.7-i*.87,.55,.97,-.32)
  }
  for(let i=0;i<5;i++)b.inlay(steel,slate,-4.38,-4.91,-18.04+i*1.57,.68,1.27,-.32)
  b.box(steel,graphite,-4.24,-2.88,-17.44,.32,1.31,5.39,.14)
  b.inlay(enamel,ink,-4.42,-2.86,-17.47,4.53,.84)
  b.inlay(enamel,flare,-4.44,-2.86,-17.47,3.84,.25)
  b.plate(steel,slate,[[-4.38,-.84],[-4.38,4.5],[-3.01,6.65],[3.31,6.65],[4.34,5.36],
    [4.34,-.84],[3.42,-1.51],[-3.65,-1.51]],0,0,-7.33,29.41,.17)
  b.box(enamel,ink,0,6.1,-7.85,7.33,2.56,29.99,.52)
  b.box(steel,graphite,4.44,4,-9,.52,2.92,7.36,.21)
  b.box(enamel,ink,4.71,4,-9,.15,1.91,6.42)
  b.box(steel,brass,4.81,4.76,-9,.14,.19,5.93)

  // Swept left cowl. Repeated diagonal cuts carry the same racing stripe
  // across the inset flank, the wing and the tail of the prop.
  b.plate(enamel,oxblood,[[-22.38,1.07],[-22.38,5.77],[-18.4,7.09],[4.1,7.09],
    [6.78,5.36],[6.78,1.53],[2.94,-1.56],[-18.93,-1.56]],-4.11,0,0,1.07,.19,side)
  b.plate(enamel,red,[[-21.74,3.63],[-20.32,6.5],[-2.08,6.5],[.29,5.09],[3.6,5.09],
    [5.6,3.19],[4.4,.16],[1.81,-1.09],[-3.45,-1.09],[-6.09,.39],[-20.11,.39]],-4.57,0,0,.75,.18,side)
  b.plate(steel,graphite,[[-21.74,6.54],[-21.74,7.19],[-2.35,7.19],[.79,6.32],
    [5.61,6.32],[6.83,5.31],[3.25,5.31],[.41,5.72],[-1.41,6.54]],-4.11,0,0,1.08,.13,side)
  b.inlay(enamel,ivory,-5.16,5.92,-11.11,16.98,.17)
  for(let i=0;i<3;i++)b.inlay(enamel,ivory,-5.17,3.35,-5.07+i*1.16,.73,4.76,-.32)
  decal(body,'KITE  3','▲   K-03  /  TRIPLEX',10.54,3.99,-5.17,3.41,-12.16)
  for(const z of [-19.43,-7.14])screw(b,-5.14,1.31,z)
  // Independent rings, a warm brass index and an inset luminous sector.
  const dialZ=1.92,dialY=2.12
  b.drum(steel,ink,-5.1,dialY,dialZ,2.99,.57,'x',28)
  b.drum(steel,edge,-5.49,dialY,dialZ,2.61,.39,'x',28)
  b.drum(enamel,graphite,-5.81,dialY,dialZ,2.33,.37,'x',28)
  b.disc(steel,slate,-6.02,dialY,dialZ,1.59,24,'x')
  b.disc(enamel,ink,-6.04,dialY,dialZ,1.19,20,'x')
  b.piece(new T.RingGeometry(1.84,2.06,20,1,.05,2.85),glow,mint,-6.02,dialY,dialZ,0,side)
  for(let i=0;i<7;i++){
    const a=3.62+i*.35
    b.inlay(steel,brass,-6.02,dialY+1.93*Math.sin(a),dialZ+1.93*Math.cos(a),.38,.11,a)
  }
  b.box(steel,brass,-6.18,dialY,dialZ,.29,.42,1.71,.11,-.72)

  // Graphite core shared by both sweeping red wings. The top stays flat
  // around z -28 to leave room for the optional customization artwork.
  b.plate(enamel,graphite,[[-4.04,-1.72],[-4.04,4.51],[-2.46,6.5],[2.46,6.5],[4.04,4.51],
    [4.04,-1.72],[2.77,-3.09],[-2.77,-3.09]],0,0,-32.65,24.08,.19)
  b.box(steel,slate,0,6.83,-30.35,5.8,1.54,27.57,.42)
  b.box(enamel,ink,0,7.59,-28.18,4.41,.61,17.26,.19)
  for(let i=-1;i<2;i++)b.box(steel,i===0?edge:slate,i*1.44,7.89,-28.18,.29,.08,14.54)
  b.plate(enamel,red,[[-44.93,4.69],[-42.39,6.51],[-36.32,6.51],[-35.48,5.89],[-26.02,5.89],
    [-24.18,4.82],[-22.47,4.82],[-22.47,1],[-25.98,-1.5],[-31.18,-1.5],[-34.77,1.67],[-43.31,1.67]],-3.7,0,0,1.29,.17,side)
  b.plate(enamel,ink,[[-36.37,4.88],[-25.16,4.88],[-24.01,1.56],[-33.36,1.56]],-4.52,0,0,.26,.08,side)
  for(let i=0;i<6;i++){
    const z=-33.02+i*1.5
    b.box(steel,slate,-4.83,3.21,z,.36,3.01,.74,.12,-.4)
    b.inlay(glow,mint,-5.04,3.22,z,.24,1.76,.4)
  }
  b.box(enamel,ink,0,-3.09,-33.67,5.78,1.23,18.93,.49)
  for(let i=0;i<7;i++)b.box(steel,slate,0,-3.58,-26.02-i*2.52,5.44,.66,1.17,.24)
  b.box(steel,ink,0,2.48,-21.79,9.48,10.46,1.97,.73)
  b.box(enamel,ivory,0,2.48,-22.27,9.64,10.61,.61,.24)
  b.box(enamel,red,0,2.48,-21.37,9.64,10.61,.85,.23)
  b.box(steel,graphite,0,2.59,-44.16,8.41,8.59,2.41,.87)
  b.drum(steel,ink,0,2.7,-47,3.36,5.41,'z',16)
  for(let i=0;i<3;i++){
    b.drum(steel,i===2?slate:graphite,0,2.7,-46.19-1.59*i,3.72,1.04,'z',16)
    b.drum(i===1?glow:enamel,i===1?mint:red,0,2.7,-46.84-1.59*i,3.53,.26,'z',16)
  }
  b.drum(steel,ink,0,2.7,-50.24,3.25,.69,'z',16,3.53)
  b.box(enamel,red,0,7.21,-41.56,6.02,1.36,5.33,.45)
  for(let i=0;i<3;i++)b.box(steel,ink,0,7.88,-43.02+i*1.47,4.22,.12,.84,.04)

  // Low open crown, two raked ceramic fins and mint guide marks.
  b.box(steel,graphite,0,7.34,-9.31,8.92,1.95,16.72,.53)
  b.box(enamel,ink,0,8.24,-9.35,8.35,.8,9.32,.26)
  for(const s of [-1,1]){
    b.plate(steel,graphite,[[-16.3,7.1],[-16.3,8.21],[-11,12.82],[-6.55,12.82],
      [-6.55,9.02],[-3.89,8.41],[-3.89,7.1]],s*4.21,0,0,1.19,.15,side)
    b.plate(enamel,red,[[-15.76,7.46],[-15.76,8.03],[-10.97,12.27],[-7.22,12.27],
      [-7.22,7.46]],s*4.88,0,0,.47,.12,side)
    b.box(enamel,ivory,s*4.34,12.5,-8.87,1.64,.82,4.55,.28)
    b.box(steel,slate,s*4.19,10.53,-6.54,1.59,4.62,.58,.2)
    b.foil(enamel,ink,s*4.19,10.59,-6.22,1.17,4.11)
    b.foil(glow,mint,s*4.19,11.43,-6.19,.33,1.62)
    screw(b,s*4.18,9.35,-6.16,'z',.43)
    b.box(steel,slate,s*3.5,8.01,-3.76,2.14,1.45,4.51,.31)
    b.foil(enamel,ink,s*3.5,8.04,-1.46,1.54,.91)
    for(let i=0;i<3;i++)b.foil(steel,edge,s*3.5+.45*(i-1),8.01,-1.43,.23,.67,-.25)
  }
  for(let i=0;i<3;i++)b.inlay(enamel,ivory,-5.26,9.31,-11.48+i*1.27,.64,3.16,-.32)
  b.box(enamel,red,0,7.92,-2.57,4.74,.82,2.8,.21)
  b.foil(enamel,ivory,0,7.99,-1.12,2.64,.18)
  glass(body,kit)

  // Player-facing turbine tail. One batch contains all seven segments so
  // changes to the meter only touch its vertex colors, never a texture.
  b.plate(enamel,red,[[-4.75,1.18],[-4.75,5.79],[-3.33,7.54],[3.34,7.54],
    [4.75,6.08],[4.75,1.18],[3.54,-.18],[-3.51,-.18]],0,0,6.94,1.68,.21)
  b.box(steel,ink,0,2.26,7.88,8.94,4.05,1.16,.37)
  b.box(enamel,graphite,0,2.3,8.21,6.71,3.61,.54,.23)
  badge(b)
  b.box(enamel,ink,0,-.91,7.21,7.27,1.46,1.25,.33)
  for(let i=-2;i<=2;i++)b.foil(steel,slate,i*1.13,-.94,7.87,.75,.4,-.26)
  for(const s of [-1,1]){
    screw(b,s*3.83,2.29,8.48,'z',.52)
    b.box(enamel,red,s*3.46,6.78,2.71,1.91,1.44,7.36,.47)
    b.box(enamel,ivory,s*3.46,6.84,3.14,1.98,1.47,.91,.21)
  }
  b.box(steel,graphite,0,7.18,2.63,5.69,1.06,7.86,.29)
  b.box(enamel,ink,0,7.74,2.38,4.8,.14,6.56,.06)
  for(let i=0;i<5;i++)b.box(steel,slate,0,7.86,.01+i*1.18,4.18,.24,.62,.09)
  b.box(steel,edge,0,5.86,8.07,7.83,2.79,.36,.16)
  b.box(enamel,ink,0,5.86,8.29,7.54,2.55,.24,.12)
  b.foil(enamel,0x08231f,0,5.98,8.44,7.27,1.93)
  for(let i=0;i<7;i++)b.lamp(i,(i-3)*.92,6.07,8.49,.61,1.28,-.21)
  for(let i=0;i<7;i++)b.foil(steel,edge,(i-3)*.92-.17,5.03,8.49,.34,.14)
  return b
}
