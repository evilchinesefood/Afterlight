import * as T from 'three'

// Draw one tile of lobed leaves. Several overlapping generations of tendrils
// give a shaded interior, sunlit edges and the wood visible through gaps.
function vineAtlas(r){
  const c=document.createElement('canvas')
  c.width=512;c.height=1024
  const g=c.getContext('2d',{willReadFrequently:true})
  function leaf(x,y,angle,s,light){
    g.save()
    g.translate(x,y);g.rotate(angle);g.scale(s*r(.75,1.25),s)
    const h=r(54,96),l=light*r(.78,1.32)
    g.fillStyle='hsl('+h+',42%,'+l+'%)'
    g.beginPath()
    g.moveTo(0,0);g.lineTo(-.74,-.22);g.lineTo(-.54,.41)
    g.lineTo(-1,.94);g.lineTo(-.36,.86);g.lineTo(0,1.82)
    g.lineTo(.46,.83);g.lineTo(.94,1.04);g.lineTo(.55,.34)
    g.lineTo(.76,-.19);g.closePath();g.fill()
    g.beginPath()
    g.moveTo(0,0);g.lineTo(0,1.82);g.lineTo(.46,.83)
    g.lineTo(.94,1.04);g.lineTo(.55,.34);g.lineTo(.76,-.19)
    g.fillStyle='#0e231644';g.fill()
    g.strokeStyle='#eeeaaa77';g.lineWidth=.033
    g.beginPath();g.moveTo(0,0);g.lineTo(0,1.66)
    for(const d of [-1,1]){
      g.moveTo(0,.14);g.lineTo(.84*d,.86)
      g.moveTo(0,.55);g.lineTo(.36*d,.76)
    }
    g.stroke();g.restore()
  }
  for(let i=0;i<44;i++){
    const x=r(65,447),h=r(270,1030)*(1-Math.abs(x-256)/590),drift=r(-.65,.65)
    let y=-12,u=x
    const l=i<21?r(17,31):r(29,56)
    for(let j=0;y<h&&u>30&&u<482;j++){
      const f=y/h
      g.lineWidth=1.8+(1-f)*4.7;g.strokeStyle=i<20?'#242116':'#634c2b'
      g.beginPath();g.moveTo(u,y)
      y+=r(7,19)
      u+=r(-9,9)+Math.sin(j*.29)*5+drift
      g.lineTo(u,y);g.stroke()
      if(r(0,1)>.12)leaf(u,y,(j%2?-1:1)*r(.12,1.1),r(10,22)*(1-.51*f),l)
    }
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  return tex
}

function fractureAtlas(r){
  const c=document.createElement('canvas')
  c.width=c.height=512
  const g=c.getContext('2d',{willReadFrequently:true})
  function split(x,y,a,len,w){
    const pts=[[x,y]]
    for(let i=0;i<len;i++){
      const angle=a+r(-.75,.75)
      x+=Math.cos(angle)*r(3,10);y+=Math.sin(angle)*r(4,12)
      if(x<9||y<9||x>503||y>503)break
      pts.push([x,y])
      if(w>2&&r(0,1)<.11)split(x,y,a+(i%2?-1:1)*r(.8,1.35),len*.42,w*.45)
    }
    for(const [color,size,offset] of [['#41371e40',3,0],['#dec2907a',1.35,1.3],['#0f0d05',1,0]]){
      g.beginPath()
      for(const [u,v] of pts)g.lineTo(u+offset,v)
      g.strokeStyle=color;g.lineWidth=w*size;g.stroke()
    }
  }
  for(let i=0;i<7;i++)split(256,256,i*.96,r(14,39),r(2,4.5))
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  return tex
}

export function reclaim(ctx,batch,put,tufts,shrubs){
  let seed=79391
  const r=(a,b)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
  const ivy=[],cracks=[]
  const curtain=new T.PlaneGeometry(1,1,4,3)
  const pos=curtain.attributes.position
  // Top edge sewn to the stone sill, hanging side edges curl toward the wall.
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),y=pos.getY(i)
    pos.setXYZ(i,u,y-.5,(.5-y)*(.034+.10*Math.cos(u*3)+r(-.023,.022)))
  }
  curtain.computeVertexNormals()
  const vines=new T.MeshLambertMaterial({map:vineAtlas(r),alphaTest:.31,side:T.DoubleSide})
  const scar=new T.MeshBasicMaterial({map:fractureAtlas(r),transparent:true,depthWrite:false,opacity:.79})
  const stone=new T.MeshLambertMaterial({color:0x7e7c6e})
  const soil=new T.MeshLambertMaterial({color:0x362b21})
  function bed(x,z){
    // Recessed planters sit flush with the sidewalk, well clear of the door.
    function slab(dx,dz,w,d,h,m){
      const o=new T.Mesh(new T.BoxGeometry(w,h,d),m)
      o.position.set(x+dx,h*.5-.03,z+dz);ctx.add(o)
    }
    slab(0,0,.53,1.6,.079,soil)
    for(const side of [-1,1]){
      slab(.3*side,0,.08,1.76,.13,stone)
      slab(0,.84*side,.53,.08,.13,stone)
    }
    ctx.shadow(x,z,1.54,2.85)
    for(let j=0;j<5;j++){
      const s=r(.33,.56)
      put(shrubs,x+r(-.13,.13),z+r(-.63,.63),s,r(.64,1.29),new T.Color(j===0?0xc69a3c:0x7da74c).multiplyScalar(r(.7,1.3)),r(0,6.28),s,.036)
    }
  }
  function weeds(x,z,n,span,wide){
    for(let j=0;j<n;j++){
      const s=r(.12,.49),h=r(.14,.6)
      put(tufts,x+r(-span,span),z+r(-wide,wide),s,h,new T.Color(j%3?0x97b15d:0xb4a04b),r(0,6.28))
    }
  }
  for(const {x,z} of ctx.sites){
    // Only downtown blocks use the original 20 × 19 facade measurements.
    if(Math.abs(x)>72 || Math.abs(z)>72)continue
    const sign=Math.sign(x)
    for(const s of [-1,1]){
      if(r(0,1)<.78)bed(x-sign*10.03,z+s*8.77)
      // Side wall infills and rear service doors remain clear.
      for(const edge of [-1,1]){
        const a=x+edge*r(4.9,7.94),b=z+s*10
        put(ivy,a,b+s*.052,r(1.88,3.02),r(3.29,5.17),new T.Color(0xd4e9af),s===1?0:Math.PI,1,4.18)
        weeds(a,b+s*.19,8,1.07,.14)
      }
      const a=x+9.54*sign,b=z+s*7.34
      put(ivy,a,b,r(1.61,3.18),r(2.57,4.96),new T.Color(0xacc69c),sign*Math.PI/2,1,4.18)
      weeds(a+sign*.27,b,7,.19,1.24)
      // Spill over the front awning at the stone end piers.
      if(r(0,1)<.84){
        put(ivy,x-sign*9.55,z+s*8.89,1.44,r(1.82,3.81),new T.Color(0xe4e5ae),-sign*Math.PI/2,1,4.18)
      }
    }
  }
  // The roots follow asphalt fissures, avoiding the painted centre lines.
  for(const road of [-36,0,36])for(let i=0;i<22;i++){
    const dx=road+(i%2?1:-1)*r(2.47,4.91),dz=r(-68,68)
    if(Math.abs(dz-Math.round(dz/36)*36)<8)continue
    for(const [x,z] of [[dx,dz],[dz,dx]]){
      const s=r(1.24,3.33)
      put(cracks,x,z,s,1,new T.Color(0xffffff),r(0,6.28),s,.001)
      weeds(x,z,5,.21,.13)
    }
  }
  return [
    batch(ctx.scene,curtain,vines,ivy,77,false),
    batch(ctx.scene,new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),scar,cracks,28,false)
  ]
}
