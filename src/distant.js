// At a few pixels per limb, independent simplification of shirt, skin,
// cuffs and footwear opens gaps. Build continuous rings in the same bind
// space instead. Keep the character's head, hair and kit on their own LODs.
import {Color} from 'three'
const tau=Math.PI*2
const clamp=x=>Math.min(1,Math.max(0,x))
const boots={shoes01:0x423328,shoes02:0x986643,shoes03:0x272726,shoes05:0x4b5b7a,shoes06:0xbab9b0}
const short=new Set(['tee','tank','shorts','polo','track','overalls'])

export function distant(c,layers,tex){
  const pos=[],rgb=[],wear=[],norm=[],skin=[],uv=[],index=[],sizes=[0,0,0]
  const {build,blend,outfit}=c
  const frame=.985+blend.frame*.054+blend.mass*.15+blend.athletic*.045-blend.lean*.096
  const girth=build*frame
  const upper=new Color(c.top).multiplyScalar(
    outfit==='dress'||outfit==='suit'?.39:outfit==='overalls'?.8:.72)
  const lower=new Color(c.pants).multiplyScalar(outfit==='dress'?.46:.78)
  const leather=new Color(boots[c.boots])
  const shirt=outfit==='overalls'?lower:upper
  const trousers=outfit==='overalls'?upper:lower
  const bare=layers[2].dye.clone().multiply(new Color(0xd5a98e))
  const hair=new Color(c.hairColor)
  const [u,v,w,h]=tex.twill
  const mirror=c.mirror?-1:1
  const dress=c.lower==='dress'
  const shoulders=.184*build
  const uniform=['guard','medic','works','keeper','runner','hiker','strap','pack'].includes(c.gear)
  const bib=outfit==='overalls'
  const work=c.gear==='works'
  const cross=c.gear==='medic'||c.gear==='keeper'||c.gear==='strap'
  function rings(x,count,rows){
    for(let j=0;j<rows.length;j++){
      const [y,rx,rz,joint,dye,shade=1,z=0,jointB=joint,weight=0]=rows[j]
      const base=pos.length/3
      for(let k=0;k<count;k++){
        const a=tau*(k+.5)/count,nx=Math.sin(a),nz=Math.cos(a)
        const X=x+nx*rx,Z=z+nz*rz
        const light=shade*(.87+.08*nz+.05*Math.sin(3*a+y*23))
        pos.push(X,y,Z)
        norm.push(nx*.972,j===0?-.235:.235,nz*.972)
        rgb.push(light*dye.r,light*dye.g,light*dye.b)
        skin.push(joint,jointB,Math.round(255*weight))
        uv.push((u+(.5+nx*.46)*w)/4096,(v+(.5+.46*Math.sin(y*10))*h)/4096)
        wear.push((512*c.tear+4+504*clamp(.5+mirror*X*1.23))/2048,
          .002+.496*clamp(y/1.6),c.npc?0:c.soil*(dye===bare?.77:.91),.09)
        if(j){
          const l=base+k,r=base+(k+1)%count
          index.push(l-count,r-count,l,r-count,r,l)
        }
      }
    }
  }
  for(const far of [false,true]){
    const start=index.length
    const sides=far?4:5,body=far?6:8
    const width=.155*girth,depth=.117*frame
    rings(0,body,[
      [.845,width,depth,0,trousers,.7],
      [.958,width*1.051,depth,0,uniform?new Color(0x352921):upper,.71],
      ...far?[]:[[1.108,.965*width,depth*.96,1,upper,.93]],
      [1.357,shoulders*1.12,depth*1.15,1,bib?shirt:upper,1.05,.012],
      ...far?[]:[[1.434,shoulders,depth*.86,1,shirt]],
      [1.48,.074,.072,1,shirt,.86,.017],
      [1.579,.058,.06,2,bare,.64,.018]
    ])
    if(uniform||bib){
      const web=work?new Color(0xdfdabc):new Color(0x413739)
      const panel=(y0,y1,left,right,slope,dye)=>{
        const i=pos.length/3
        for(let k=0;k<4;k++){
          const x=(k%2?right:left)+(k<2?0:slope),y=k<2?y0:y1
          const z=depth*(1.18+.17*(y-1))
          pos.push(x,y,z)
          norm.push(0,.1,.995)
          rgb.push(dye.r,dye.g,dye.b)
          uv.push((u+w*(k%2))/4096,(v+h*(k>>1))/4096)
          skin.push(1,0,y<=1.04?196:0)
          wear.push((512*c.tear+4+504*clamp(.5+mirror*x*1.23))/2048,
             .002+.496*clamp(y/1.6),c.npc?0:c.soil*.52,.08)
        }
        index.push(i,i+1,i+2,i+2,i+1,i+3)
      }
      if(bib)panel(1.01,1.276,-.116*girth,.116*girth,0,upper)
      if(cross)panel(1,1.424,.109*mirror-.019,.109*mirror+.019,-.216*mirror,web)
      else for(const s of [-1,1])panel(1.02,1.428,.119*s*build-.019,.119*s*build+.019,-.021*s,web)
      panel(.975,1.028,-.147*girth,.147*girth,0,new Color(0x332723))
      if(c.gear==='guard'||c.gear==='medic'){
        const badge=c.gear==='guard'?-.072:-mirror*.072
        panel(1.32,1.38,badge-.03,badge+.03,0,new Color(0xa79e88))
      }
    }
    if(dress)rings(0,body,[
      [.612,width*1.31,depth*1.46,0,trousers,.82,-.019],
      [.931,width*1.13,depth*1.1,0,trousers]
    ])
    for(const sign of [-1,1]){
      const a=sign<0?9:12,b=sign<0?3:6
      const r=.061*girth*(far?1.22:1)
      const sleeve=short.has(outfit)
      const arm=sleeve?bare:shirt
      const calf=dress||c.lower==='shorts'?bare:trousers
      rings(sign*.18*build,sides,[
        [.689,.025,.039,a+2,bare,.76,.026],
        [.858,.037,.049,a+2,arm,.78,0,a+1,.39],
        [1.101,r*.78,r*.78,a+1,arm,1,0,a,.47],
        ...far?[]:[[1.227,r*.94,r*1.08,a,arm],[1.25,r,r*1.1,a,shirt]],
        [1.367,r*1.12,r*1.12,a,shirt,.94,0,1,.16],
        [1.432,r*.59,r*.64,a,shirt,.94,0,1,.52]
      ])
      const leg=.076*girth*(far?1.23:1)
      rings(sign*.099*build,sides,[
        [.004,.063,.142,b+2,leather,.73,.063],
        [.097,leg*.83,.077,b+2,calf,.88,.012,b+1,.3],
        ...far?[]:[[.32,leg*.93,leg*1.05,b+1,calf,.9,-.024]],
        [.499,leg*.99,leg,b,calf,.86,0,b+1,.49],
        [.799,leg*1.18,leg*1.26,b,trousers,.88],
        [.966,leg*1.01,leg*1.08,0,trousers,.71,0,b,.24]
      ])
    }
    if(far&&(c.hair!=='bald'||c.hat)){
      const dye=c.hat==='helmet'?new Color(c.helmet):c.hat?shirt:hair
      rings(0,6,[[1.65,.106,.117,2,dye,.78,.018],[1.749,.061,.072,2,dye,1.04,.016]])
    }
    sizes.push(index.length-start)
  }
  return {kind:'trim',coords:pos,colors:rgb,wear,a:{n:pos.length/3,index,sizes,norm,skin,uv}}
}
