// ATLAS 8 · a weathered survey instrument repurposed by the city couriers.
// All geometry, enamel artwork and lens coatings are generated here.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sin,cos}=Math
const steel='steel',polymer='polymer',fabric='fabric',glow='glow'
const ink=0x15171a,coal=0x302f2f,slate=0x4e5151,rim=0x848582,
  copper=0xbd7744,gilt=0xeabb74,bone=0xe3d4af,umber=0x97744f,amber=0xffaa45
const eye=15.85
export const atlasPose=[18.5,-19.15,-35.7,.144,.028,eye,2.6,-82]

// Two surfaces share one canvas and draw. The upper label is printed
// extra tall so the lettering reads correctly at a shallow angle.
function markings(body,b,paint){
  const tilt=.228
  b.plate(steel,slate,[[9.47,4.51],[9.47,6.56],[15.73,5.1],[15.73,4.51]],0,0,0,6.48,.09,-PI/2)
  b.box(steel,coal,0,6.18,11.76,7.58,.78,8.72,.24,tilt)
  b.box(steel,copper,0,6.49,11.83,6.59,.27,8.18,.11,tilt)
  b.box(polymer,ink,0,6.6,11.86,6.32,.16,7.95,.06,tilt)
  for(const s of [-1,1]){
    b.box(steel,slate,s*3.49,6.55,11.84,.49,.33,8.21,.14,tilt)
    for(let i=0;i<5;i++)b.box(steel,i===4?gilt:ink,s*3.49,7.34-i*.25,9.34+i*1.08,.5,.16,.44,0,tilt)
  }
  const map=paint(512,512,(c,w,h)=>{
    c.textAlign='center';c.fillStyle='#f3deb0'
    c.save();c.translate(256,226);c.scale(1,1.13)
    c.font='bold 103px monospace';c.fillText('ATLAS 8',0,10,423)
    c.restore()
    c.fillStyle='#e4a962';c.fillRect(46,58,149,8);c.fillRect(317,58,149,8)
    c.beginPath();c.moveTo(256,11);c.lineTo(303,94);c.lineTo(256,72);c.lineTo(209,94);c.fill()
    c.fillStyle='#ffdb8c';c.font='bold 39px monospace';c.fillText('S U R V E Y   03',256,311,399)
    for(let i=0;i<17;i++)c.fillRect(51+i*25,334,9,i%4===0?21:11)
    c.fillStyle='#28231f';c.font='bold 82px monospace';c.fillText('ATLAS  8',256,467,470)
    c.font='bold 33px monospace';c.fillText('SURVEY  /  SERIES 03',256,503,470)
    for(let i=0;i<2300;i++)c.clearRect((i*197.63)%w,(i*i*.137)%h,1+i%7,1+i%3)
  })
  function plate(w,h,t0,t1){
    const p=new T.PlaneGeometry(w,h),uv=p.attributes.uv
    for(let i=0;i<4;i++)uv.setY(i,1-(uv.getY(i)?t0:t1)/512)
    return p
  }
  const upper=plate(6.03,7.83,0,376).rotateX(tilt-PI/2).translate(0,6.73,11.89)
  const side=plate(9.23,2.24,376,512).rotateY(-PI/2).translate(-4.8,2.43,-10.52)
  const material=new T.MeshBasicMaterial({map,transparent:true,opacity:.89,depthWrite:false})
  body.add(new T.Mesh(mergeGeometries([upper,side]),material))
}

// The same graticule shader as the other glass props holds the center
// steady during movement. The drawn coatings are concentrated at the rim.
function glass(body,{paint,prism}){
  const map=paint(512,512,c=>{
    const tint=c.createRadialGradient(256,256,14,256,256,257)
    for(const [stop,color] of [[0,'#7c956d06'],[.54,'#977b4920'],[.78,'#ce8c5541'],
      [.91,'#e5793c80'],[.96,'#ffc063bd'],[1,'#695544d6']])tint.addColorStop(stop,color)
    c.fillStyle=tint;c.fillRect(0,0,512,512)
    const glaze=c.createLinearGradient(92,0,340,512)
    for(const [stop,color] of [[0,'#fff4959b'],[.21,'#ffd78435'],[.235,'#fff7ca52'],
      [.248,'#fbb77510'],[.5,'#ffd88400'],[.83,'#66a19435'],[1,'#eeb768a5']])glaze.addColorStop(stop,color)
    c.fillStyle=glaze;c.fillRect(0,0,512,512)
    c.translate(256,256)
    c.strokeStyle='#ffdd87ab';c.lineWidth=2
    for(let i=0;i<4;i++){
      c.rotate(PI/2);c.beginPath();c.arc(0,0,223,.085,PI/2-.085);c.stroke()
      c.fillStyle='#ffe083d9'
      c.fillRect(-2,177,4,52)
      for(let j=1;j<=5;j++){
        c.fillRect(25*j-1,210-j*j*1.51,2,8)
        c.fillRect(-25*j-1,210-j*j*1.51,2,8)
      }
    }
  })
  const lens=new T.Mesh(new T.CircleGeometry(5.82,48),prism(map))
  lens.position.set(0,eye,-2.9)
  body.add(lens)
}

function optic(body,b,kit){
  const {screw}=kit
  // Hollow turned profiles share vertices along each ring. The inner
  // surface flares away from the eye to leave a wide, clear opening.
  function ring(type,color,profile){
    const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),48)
    // The fast batch accepts an alternate index stream. Re-use every
    // second segment on small screens while preserving the same profiles.
    const indices=[],n=profile.length
    for(let i=0;i<48;i+=2)for(let j=0;j<n-1;j++){
      const a=i*n+j,d=a+2*n
      indices.push(a,d,a+1,d,d+1,a+1)
    }
    g.userData.stitches=indices
    b.piece(g,type,color,0,eye,0,PI/2,0,0,1.92,.51)
  }
  ring(polymer,ink,[[6.56,-13.78],[6.59,.28],[6.44,.53],[5.56,.53],
    [5.3,.25],[5.38,-2.7],[5.84,-9.74],[6.03,-13.82],[6.56,-13.78]])
  ring(steel,coal,[[6.77,-13.94],[6.97,-13.63],[6.97,-11.73],[6.62,-11.31],
    [6.61,-1.72],[6.99,-1.38],[6.99,.13],[6.75,.57],[6.35,.57]])
  ring(steel,copper,[[6.61,-11.6],[6.84,-11.2],[6.84,-10.6],[6.59,-10.4]])
  ring(steel,gilt,[[6.77,.5],[6.55,.63],[6.38,.63],[6.23,.52]])
  ring(steel,copper,[[5.61,.54],[5.37,.51],[5.25,.32],[5.25,-.17],[5.33,-.33]])
  ring(steel,slate,[[5.29,-.63],[5.18,-.72],[5.18,-1.07],[5.37,-1.25]])
  ring(polymer,bone,[[6.51,-9.97],[6.92,-9.73],[6.92,-3.39],[6.57,-3.14]])
  ring(steel,umber,[[6.59,-4.23],[6.98,-4.13],[6.98,-3.55],[6.69,-3.44]])
  for(let i=0;i<48;i++){
    const a=i*PI/24,major=i%6===0
    b.foil(major?glow:steel,major?amber:rim,-6*sin(a),eye+6*cos(a),.585,
      major?.28:.11,major?.58:.28,a)
    if(i%2===0)b.box(steel,slate,-6.99*sin(a),eye+6.99*cos(a),-.62,.82,.2,1.38,0,0,0,a)
  }
  // Copper compass dial on the left, set in a broad scalloped ivory band.
  b.drum(steel,coal,-6.9,eye,-6.6,2.96,1.55,'x',24)
  b.drum(steel,copper,-7.78,eye,-6.6,2.76,.48,'x',24)
  b.drum(steel,ink,-8.32,eye,-6.6,2.53,.76,'x',24)
  b.disc(polymer,bone,-8.72,eye,-6.6,2.02,24,'x')
  b.disc(steel,coal,-8.74,eye,-6.6,1.5,24,'x')
  b.disc(steel,copper,-8.76,eye,-6.6,.91,16,'x')
  screw(b,-8.79,eye,-6.6,'x',.68)
  for(let i=0;i<20;i++){
    const a=i*PI/10
    b.box(steel,i===5?gilt:slate,-8.33,eye+2.53*cos(a),-6.6+2.53*sin(a),.92,.22,.36,0,a)
  }
  for(const side of [-1,1]){
    b.box(steel,coal,side*3.8,9.15,-6.98,1.65,4.6,8.95,.34,0,0,-side*.39)
    b.box(steel,copper,side*3.86,9.93,-3.57,1.82,3.16,1.64,.18,0,0,-side*.39)
    screw(b,side*3.61,9.42,-2.7,'z',.54)
  }
  b.box(steel,slate,-4.58,9.46,-7.69,.27,2.84,6.17,.12,0,0,.39)
  for(let i=0;i<5;i++){
    b.box(polymer,ink,-4.72,9.41,-9.88+1.09*i,.24,2.26,.55,0,0,0,.39)
    b.box(steel,i===0?gilt:rim,-4.96,9.97,-9.88+1.09*i,.25,.85,.27,0,0,0,.39)
  }
  glass(body,kit)
}

function readout(b,screw){
  // Raised split bezel, two banks of four pin lights and a registration line.
  b.plate(steel,slate,[[-4.82,6.16],[-5.04,8.28],[-4.28,9.13],[4.28,9.13],
    [5.04,8.28],[4.82,6.16],[3.5,5.61],[-3.5,5.61]],0,.64,4.29,4.24,.19)
  b.box(steel,copper,0,8.48,6.56,8.74,2.27,.58,.28)
  b.box(polymer,ink,0,8.48,6.82,8.31,1.88,.24,.11)
  b.foil(steel,rim,0,8.48,6.97,.085,1.28)
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.942+(i<4?-.14:.14)
    b.lamp(i,x,8.48,6.99,.55,1.17,-.12)
  }
  for(const side of [-1,1]){
    b.box(polymer,bone,side*4.59,4.06,8.58,1.32,3.84,1.71,.23,0,0,-side*.13)
    screw(b,side*4.62,4.14,9.47,'z',.45)
  }
}

function cell(m){
  m.box(steel,coal,0,-12.11,-15.25,7.13,17.53,10.72,.78,.11)
  m.box(steel,copper,0,-19.1,-16.03,7.5,.98,11.23,.25,.11)
  m.box(polymer,ink,0,-20.38,-16.16,7.92,1.69,11.53,.34,.11)
  m.box(polymer,bone,-3.44,-11.97,-15.36,.71,11.98,9.49,.22,.11)
  m.box(steel,ink,-3.89,-12.07,-15.35,.26,9.73,6.54,.11,.11)
  for(let i=0;i<4;i++){
    const y=-8.78-i*2.18
    m.inlay(steel,copper,-4.04,y,-14.97-i*.24,5.38,1.52)
    m.inlay(glow,amber,-4.06,y,-14.91-i*.24,4.56,.44)
  }
  m.bake()
}

export function atlas(body,anim,mats,kit){
  const {batch,paint,screw}=kit
  const b=batch(body,mats)
  cell(batch(anim,mats))
  b.box(polymer,ink,0,-6.3,.8,5,12.6,6.7,1,-.2)
  b.box(polymer,coal,0,.53,15.46,7.83,9.18,22.6,1.13)
  b.box(polymer,bone,0,3.3,17.19,8.41,3.6,13.85,.96)
  b.box(fabric,0x70472a,0,.63,21.04,8.89,10.88,3.1,.6,-.19)
  b.box(fabric,ink,0,.63,21.49,9.03,10.96,.53,.19,-.19)
  b.box(fabric,0xbd8859,0,.63,20.21,9.02,10.95,.27,.12,-.19)
  for(let i=0;i<10;i++)b.inlay(fabric,bone,-4.51,-3.2+i*.86,21.73-i*.162,.19,.43,-.19)
  b.box(steel,umber,-4.45,-.7,21.23,.49,2.32,3.29,.22,-.19)
  screw(b,-4.74,-.7,21.23,'x',.67)
  b.plate(steel,slate,[[10.41,-2.78],[10.41,1.46],[12.33,2.45],[18.51,2.45],
    [18.51,-2.78]],-3.88,0,0,.42,.14,-PI/2)
  for(let i=0;i<4;i++){
    b.inlay(polymer,ink,-4.26,.04,12.23+1.47*i,.78,3.08,-.27)
    b.inlay(steel,copper,-4.27,1.16,12.54+1.47*i,.78,.29,-.27)
  }

  // Angular cream shells over a darker spine. A diagonal copper seam
  // repeats on the front shell, the rear plate and the cell.
  b.box(steel,coal,0,1.64,-6.55,8.5,10.37,29.48,1.12)
  b.box(steel,slate,0,6.72,-10.62,6.45,2.24,27.68,.56)
  b.box(steel,ink,0,-3.9,-14.52,8.74,4.18,13.6,.56,-.06)
  b.box(steel,copper,0,-5.52,-14.67,8.91,.72,13.78,.19,-.06)
  b.box(steel,slate,0,2.6,-29.94,7.94,8.74,21.32,.86)
  const shell=[[-20.8,2.94],[-18.37,6.39],[4.32,6.39],[7.61,4.85],[7.61,1.4],
    [4.41,-1.76],[-2.45,-1.76],[-5.91,.93],[-17.6,.93]]
  b.plate(polymer,bone,shell,-4.1,0,0,.88,.19,-PI/2)
  b.plate(steel,umber,[[-19.48,3.77],[-18.06,5.59],[-3.16,5.59],[-4.89,3.77]],-4.8,0,0,.08,.04,-PI/2)
  b.plate(steel,ink,[[-18.65,4],[-17.74,5.41],[-3.87,5.41],[-5.09,4]],-4.93,0,0,.045,.025,-PI/2)
  for(let i=0;i<7;i++)b.inlay(steel,i===6?gilt:slate,-4.99,4.69,-16.79+1.86*i,.8,1.32,-.48)
  b.inlay(steel,copper,-4.77,2.6,-1.95,1.37,7.42,-.34)
  b.inlay(polymer,ink,-4.8,2.22,-.47,.33,7.11,-.34)
  b.drum(steel,coal,-4.8,2.51,3.31,2.06,.47,'x')
  b.disc(steel,gilt,-5.07,2.51,3.31,1.76,20,'x')
  screw(b,-5.09,2.51,3.31,'x',1.13)
  screw(b,-4.82,2.37,-16.39,'x',.51)
  b.box(steel,ink,-4.35,-1.66,-12.66,.68,2.97,11.54,.27)
  for(let i=0;i<6;i++){
    b.box(steel,slate,-4.74,-1.59,-16.71+1.61*i,.26,2.14,.89,.11,.25)
    b.inlay(steel,i===0?gilt:rim,-4.89,-.94,-16.56+1.61*i,.78,.11)
  }
  b.plate(steel,coal,[[-4.3,2.19],[-4.3,4.93],[-3.23,6.49],[3.23,6.49],
    [4.3,4.93],[4.3,2.19],[3.28,1.42],[-3.28,1.42]],0,0,7.71,4.18,.26)
  markings(body,b,paint)
  readout(b,screw)

  // The long swept forebody follows the support glove's existing contour.
  b.box(polymer,ink,0,1.79,-37.35,8.21,8.56,31.89,1.23)
  b.inlay(steel,coal,-4.13,1.21,-39.83,23.55,3.74)
  for(let i=0;i<10;i++){
    b.inlay(polymer,ink,-4.17,1.21,-49.74+2.18*i,1.31,3.41,-.26)
    b.inlay(steel,rim,-4.21,2.21,-49.47+2.18*i,.94,.21,-.26)
  }
  b.box(polymer,bone,0,4.96,-37.32,8.46,3.32,32.53,.87)
  b.box(steel,copper,0,5.2,-34.92,8.63,3.11,.78,.24,.17)
  b.box(steel,coal,0,6.65,-37.38,3.25,.67,32.51,.22)
  b.box(steel,slate,0,6.84,-37.38,2.52,.41,26.42,.11)
  for(let i=0;i<7;i++){
    const z=-29.8-3.41*i
    b.inlay(polymer,ink,-4.27,4.99,z,2.15,1.09,.3)
    b.inlay(steel,umber,-4.31,5.37,z+.18,1.87,.14,.3)
    b.box(polymer,ink,0,7.09,z,1.72,.11,1.03)
  }
  b.box(fabric,0x754c35,0,1.81,-24.96,8.88,9.91,4.92,.68,-.08)
  b.box(fabric,coal,0,1.81,-24.74,9.11,10.11,2.59,.41,-.08)
  b.box(fabric,0xc18849,0,1.81,-24.11,9.24,10.19,.58,.28,-.08)
  b.box(steel,slate,0,2.01,-53.48,8.05,8.61,3.62,1.15)
  b.drum(steel,ink,0,2.6,-64.41,2.19,20.37,'z',20)
  b.drum(steel,copper,0,2.6,-56.99,3.04,4.19,'z',20,3.51)
  for(let i=0;i<3;i++)b.drum(steel,slate,0,2.6,-60.26-i*2.25,2.49,1.59,'z',18)
  b.drum(steel,coal,0,2.6,-76.08,3.09,11.19,'z',16)
  b.drum(steel,copper,0,2.6,-71.46,3.28,1.39,'z',16)
  for(let i=0;i<3;i++)b.drum(steel,ink,0,2.6,-75.81-i*2.28,3.24,1.43,'z',16)
  optic(body,b,kit)
  return b
}
