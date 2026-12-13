// Original Greyhaven equipment. Cut panels against the actual morphed shirt
// and head, then fold them into the same index ranges as the base character.
// No separate meshes, texture requests or per-frame fitting.
import {Color} from 'three'
import {randomSource} from './casting.js'
const {sin,cos,sqrt,min,max,abs,PI}=Math
const tau=2*PI
const clamp=x=>max(0,min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
const sides=[-1,1]
const ivory=0xece7d7,rubber=0x282723,buckle=0xbfb9ad,web=0x443d32

// Rasterise the two faces of the coat once, in the bind pose. This keeps
// a strap on the outside even for a large build or thick padded jacket.
function tailor(layers){
  const cols=45,rows=83,front=new Float32Array(cols*rows),back=front.slice()
  const X=x=>x*100+22,Y=y=>y*125-110
  for(const {coords:p,a,kind} of layers){
    if(kind!=='cloth')continue
    const indices=a.index
    for(let f=0;f<a.sizes[0];f+=3){
      const i=indices[f]*3,j=indices[f+1]*3,k=indices[f+2]*3
      const ax=X(p[i]),ay=Y(p[i+1]),bx=X(p[j]),by=Y(p[j+1]),cx=X(p[k]),cy=Y(p[k+1])
      const bottom=max(0,Math.ceil(min(ay,by,cy))),top=min(rows-1,max(ay,by,cy))
      if(top<bottom)continue
      const left=max(0,Math.ceil(min(ax,bx,cx))),right=min(cols-1,max(ax,bx,cx))
      const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay
      const cross=ux*vy-uy*vx
      if(abs(cross)<1e-5)continue
      for(let y=bottom;y<=top;y++)for(let x=left;x<=right;x++){
        const u=((x-ax)*vy-(y-ay)*vx)/cross,v=((y-ay)*ux-(x-ax)*uy)/cross
        if(u<0||v<0||u+v>1)continue
        const index=y*cols+x,z=p[i+2]*(1-u-v)+p[j+2]*u+p[k+2]*v
        front[index]=max(front[index],z)
        back[index]=min(back[index],z)
      }
    }
  }
  const surface=(x,y,sign=1)=>{
    const ix=Math.round(X(x)),iy=Math.round(Y(y))
    let out=0
    const a=sign>0?front:back
    for(let j=max(0,iy-2);j<=min(rows-1,iy+2);j++)
      for(let i=max(0,ix-1);i<=min(cols-1,ix+1);i++)out=max(out,sign*a[j*cols+i])
    return sign*(out||.088)
  }
  surface.ridge=x=>{
    const i=Math.round(X(x))
    for(let j=rows-1;j>45;j--){
      const p=j*cols+i
      if(front[p]||back[p])return (j+111)/125
    }
    return 1.469
  }
  return surface
}

function bounds(p){
  let l=2,r=-2,t=-2,b=2,f=-2,a=2
  for(let i=0;i<p.length;i+=3){
    l=min(l,p[i]);r=max(r,p[i]);t=max(t,p[i+1]);b=min(b,p[i+1]);f=max(f,p[i+2]);a=min(a,p[i+2])
  }
  return {wide:(r-l)*.5,top:t,mid:(b+t)*.5,fore:f,back:a}
}

export function outfitter(c,layers,atlas){
  const {hat,gear,build,npc}=c
  const seed=randomSource(c.seed^0x87234896)
  const damaged=!npc,mirror=c.mirror?-1:1
  const work=gear==='works',guard=gear==='guard',medic=gear==='medic',runner=gear==='runner'
  const pack=runner||gear==='pack'||gear==='hiker'
  const shoulder=work||medic||guard||pack||gear==='strap'||gear==='keeper'
  const skull=bounds(layers.find(l=>l.kind==='head').coords)
  const eyes=bounds(layers.find(l=>l.kind==='eyes').coords)
  const shell=tailor(layers)
  const pts=[],index=[[],[],[],[],[]],rgb=[],skin=[],norm=[],uv=[],wear=[]
  const ink=new Color()
  let joint=1
  // Nonuniform thinning keeps the silhouette at the far levels and
  // drops stitching, small hardware and piping below a few pixels.
  function panel(w,h,tile,dye,last,vertex,reverse=false,shine=.09,stain=.63){
    const [l,b,s,t]=atlas[tile]
    const first=pts.length/3
    ink.set(dye)
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const u=i/w,v=j/h
      const [x,y,z,shade=1]=vertex(u,v,j,i)
      pts.push(x,y,z)
      rgb.push(ink.r*shade,ink.g*shade,ink.b*shade)
      uv.push((l+u*s)/4096,(b+v*t)/4096)
      const hood=joint===2&&hat==='hood'&&y<1.575
      const flex=joint===1?clamp((1.167-y)*7.5):hood?clamp((1.575-y)*7.8):0
      skin.push(joint,hood?1:0,Math.round(255*flex))
      wear.push((512*c.tear+4+504*clamp(.5-mirror*x*1.23))/2048,
        .002+.496*clamp(y/1.6),damaged?c.soil*stain:0,shine)
      norm.push(0,0,0)
    }
    for(let level=0;level<=last;level++){
      const dst=index[level]
      const sx=level>0&&w>=8?level>=3&&w>=16?4:2:1
      const sy=level>0&&h>=5?level>=2?4:2:1
      for(let y=0;y<h;y+=sy)for(let x=0;x<w;x+=sx){
        const a=first+(w+1)*y+x,b=a+min(sx,w-x),d=a+(w+1)*min(sy,h-y),q=d+b-a
        if(reverse)dst.push(a,d,b,b,d,q)
        else dst.push(a,b,d,b,q,d)
      }
    }
  }
  function ring(cx,cz,rows,tile,color,n=16,last=2,power=1,tilt=0){
    const f=x=>Math.sign(x)*abs(x)**power
    panel(n,rows.length-1,tile,color,last,(u,v,j)=>{
      const [y,rx,rz,light=1]=rows[j],a=tau*(u-.5),x=f(sin(a))*rx
      return [cx+x,y+tilt*x,cz+f(cos(a))*rz,light]
    },false,tile==='enamel'?.29:.07,joint===2?.24:.41)
  }
  function patch(x,y,z,w,h,tile,dye,last=1,angle=0,sign=1){
    panel(1,1,tile,dye,last,(u,v)=>[x+(u-.5)*w*sign,y+h*(v-.5),z+(u-.5)*w*angle],false,.2,.25)
  }
  function box(x,y,z,w,h,d,tile,dye,last=1){
    const a=.5*w,b=.5*h,r=.5*d
    for(const side of sides){
      patch(x,y,z+side*r,w,h,tile,dye,last,0,side)
      panel(1,1,tile,dye,last,(u,v)=>[x+side*a,y+(v-.5)*h,z+(u-.5)*-side*d,.67])
      panel(1,1,tile,dye,last,(u,v)=>[x+(u-.5)*w,y+side*b,z+(v-.5)*-side*d,side>0?.87:.46])
    }
  }
  function badge(x,y,size,tile,lift=.015){
    const front=max(shell(x,y),shell(x-size*.4,y),shell(x+size*.4,y))
    patch(x,y,front+lift,size,size,tile,0xffffff,2,-x*2)
  }

  // Headwear, bridge and temple positions follow the morphed skull.
  joint=2
  const rx=skull.wide*1.055,rz=.105,cz=skull.back+.088
  const brow=eyes.mid+.032
  if(hat==='helmet'){
    const plastic=c.helmet
    ring(0,cz,[[brow-.014,rx*1.12,.139,.49],[brow-.009,rx*1.14,.141,.78],
      [brow-.003,rx*1.1,.14],[brow+.001,rx*1.04,rz],[brow+.044,rx,.102],
      [brow+.077,rx*.78,.08],[brow+.093,.046,.041],[brow+.097,.001,.001]],'enamel',plastic,24,3)
    ring(0,cz,[[brow+.006,rx*1.085,.11],[brow+.015,rx*1.073,.109]],'webbing',rubber,16,2)
    for(const s of [-1,0,1]){
      const width=s?.012:.024
      panel(3,10,'enamel',plastic,1,(u,v)=>{
        const a=(v-.5)*PI
        return [s*.033+(u-.5)*width,brow+.042+cos(a)*(s?.052:.064)-.005*abs(u-.5),cz-.103*sin(a)]
      })
    }
    patch(0,brow+.043,cz+.104,.041,.041,'county',ivory,1)
  }
  if(hat==='cap'||hat==='beanie'){
    const bill=hat==='cap',dye=gear==='mechanic'?0xd0903a:guard?0x314863:gear==='keeper'?0x392f2b:c.top
    const textile=bill?'twill':'knit'
    const crown=skull.top+(bill?.018:.037)
    ring(0,cz,[[brow-.018,rx,rz,.68],[brow+.016,rx*1.03,rz*1.03],
      [brow+.044,rx,.098],[crown-.019,.063,.072],[crown-.006,.038,.048],[crown,.002,.002]],textile,dye,20,3)
    if(bill){
      for(const s of sides)panel(12,3,'twill',dye,2,(u,v)=>{
        const a=u*2-1
        return [a*.087,brow-.005-.013*a*a+.022*v+.0018*s,cz+.164-.061*a*a-v*.104,s>0?1-.34*v:.49]
      },s<0)
      panel(12,1,'webbing',dye,1,(u,v)=>{
        const a=u*2-1
        return [a*.087,brow-.007-.013*a*a+.004*v,cz+.164-.061*a*a]
      })
      patch(0,brow+.045,cz+.103,.042,.036,guard?'patrol':'county',ivory)
      box(0,crown,cz,.015,.008,.014,'enamel',rubber,0)
    }else ring(0,cz,[[brow-.021,rx*1.04,.11,.69],[brow+.016,rx*1.1,.112],[brow+.021,rx*1.04,.106]],'knit',dye,20,2)
  }
  if(hat==='gauze'){
    for(const s of sides)ring(0,cz,[[brow-.021,rx*1.04,.109,.78],[brow+.006,rx*1.01,.111],
      [brow+.025,rx,.107,.87]],'folds',s>0?0xc5b8a1:0x968b76,20,2,1,s*.18)
    patch(mirror*.04,brow+.002,cz+.108,.039,.041,'folds',0x7c3932,1,-mirror*.35)
  }
  if(hat==='hood'){
    const hue=runner?0x592b26:c.top
    const crown=skull.top+.032
    // One open arch, with a stitched edge. Keep the lower edge weighted
    // to the shoulders instead of dragging the coat with every head turn.
    const hood=(u,v,lip=0)=>{
      const a=(u-.5)*4.52+PI
      const top=clamp((v-.59)*2.44)
      const arch=Math.cos(top*1.52),w=(.105+.036*(1-v))*arch
      const ends=Math.pow(abs(2*u-1),12)
      return [w*sin(a),1.432+(crown-1.432)*(.75*v+.25*sin(v*PI*.5))-.022*ends*top,
        .029+(.121+.035*top)*arch*cos(a)+ends*(.035+lip+.023*top),.64+.49*v-.19*ends]
    }
    for(const s of sides)panel(18,9,'folds',hue,3,(u,v)=>hood(u,v),s<0)
    for(const s of sides)panel(1,10,'webbing',0x966450,2,(u,v)=>hood((s>0?1-u*.031:u*.031),v,.008),s>0)
    ring(0,cz,[[crown-.076,.095,.111,.76],[crown-.026,.085,.09],[crown,.037,.052],[crown+.002,.001,.001]],'folds',hue,16,3)
  }
  if(c.glasses){
    const bridge=eyes.fore+.013
    const hue=damaged?0x624b35:0x302f2f
    for(const s of sides){
      const skew=s>0&&damaged?.007:0
      const mx=eyes.wide*.7*s
      panel(16,1,'enamel',hue,1,(u,v)=>{
        const a=tau*u,k=1-.16*v,dx=cos(a)*.027*k
        return [mx+dx,eyes.mid+.018*sin(a)*k-skew,bridge-s*dx*.28]
      },false,.45)
      box(mx+s*.026,eyes.mid+.006-skew,bridge-.058,.003,.005,.102,'enamel',hue,0)
    }
    box(0,eyes.mid+.004,bridge+.006,.016,.004,.003,'enamel',hue,1)
  }

  // Cloth wristband or watch. Seat it on the lower arm so the wrist and
  // fingers can move freely underneath. Keep small hardware at close LOD.
  if(npc||(!c.bandage&&c.seed%5===2)){
    const s=c.variant==='mara'||c.seed%2===0?1:-1
    joint=s>0?13:10
    const x=s*build*.18,r=.034*build+.002
    const dye=gear==='hiker'?0xd59a49:gear==='mechanic'?0x957145:rubber
    ring(x,0,[[.894,r,r,.6],[.9,r+.001,r+.001],[.924,r,r],[.927,r*.9,r*.9]],'webbing',dye,12,1)
    box(x,.911,r,.034,.035,.008,'enamel',buckle,0)
    box(x,.911,r+.005,.027,.028,.004,'enamel',rubber,0)
    patch(x,.912,r+.008,.021,.02,'radio',ivory,0)
  }
  if(c.bandage){
    const s=c.bandage
    joint=s>0?13:10
    for(let i=0;i<3;i++){
      const y=.915+i*.03,r=.038+.005*i
      ring(s*build*.18,.003,[[y,r,r,.6],[y+.007,r+.003,r+.003],[y+.039,r+.002,r+.003]],
        'folds',i===1?0x8a4d39:0xc5b493,12,2,1,.093*(i-1))
    }
  }
  joint=1
  if(c.siren){
    // A crimson, swollen throat stays readable in silhouette even with
    // different hairstyles, shirts and occupations.
    ring(0,.023,[[1.392,.104,.104,.52],[1.462,.095,.103],[1.49,.08,.088],[1.525,.057,.064]],
      'folds',0x812e25,20,2,.92,-mirror*.113)
    for(const s of sides)for(let i=0;i<4;i++){
      const r=(.029-.003*i)*(.84+seed()*.34)
      const y=1.471+.023*sin(i*2.4)+seed()*.015
      const x=s*(.047+.014*i),z=.096-.011*i
      ring(x,z,[[y-r,.005,.006,.41],[y-.014,r*.77,r*.75,.69],[y,r,r],[y+r,.007,.008]],
        'enamel',i%2?0xa33925:0x912f23,8,1)
    }
  }
  const cargo=gear==='hiker'?0xb1773e:medic?0x496865:runner?0x493533:0x5d5a46
  if(shoulder){
    const crossing=medic||gear==='strap'||gear==='keeper'
    for(const s of crossing?[mirror]:sides){
      const w=work?.046:pack?.045:.032
      for(const sign of sides){
        panel(2,20,work?'reflector':'webbing',work?0xe0dfc8:web,2,(u,v)=>{
          const start=clamp(v*1.18)
          const bend=clamp((v-.85)/.15)
          const strap=crossing?(.244*start-.14):(.132-.034*start+.007*sin(PI*start))
          const x=s*strap*build+(u-.5)*w*sign
          const rim=shell.ridge(x)
          const y=mix(.996,rim-.027,start)+.036*sin(bend*1.571)
          const z=(shell(x,min(y,rim-.023),sign)+sign*.009)*cos(bend*1.571)
          return [x,y,z,.85+.21*v-.28*(u===0||u===1)]
        })
      }
      const x=s*.105*build
      if(!crossing&&!work){
        const z=shell(x,1.328)+.012
        box(x,1.328,z,.05,.046,.014,'enamel',rubber,1)
        patch(x,1.328,z+.008,.033,.028,'webbing',buckle,1)
      }
    }
    if(work){
      panel(18,1,'webbing',ivory,2,(u,v)=>{
        const x=(u-.5)*.29*build,y=1.121+.033*v
        return [x,y,shell(x,y)+.012]
      })
    }
    if(guard||medic||gear==='hiker')badge((medic?mirror:-1)*.072*build,1.351,.068,guard?'patrol':medic?'clinic':'trail',.015)
  }
  if(guard||medic||gear==='mechanic'){
    const x=(medic?-mirror:1)*.093*build,z=shell(x,1.267)+.026
    box(x,1.256,z,.063,.102,.036,'enamel',rubber,1)
    patch(x,1.256,z+.019,.055,.081,'radio',ivory,1)
    box(x+.019,1.344,z,.008,.09,.01,'enamel',rubber,1)
    if(gear==='mechanic')badge(-.082,1.281,.064,'badge')
  }
  if(gear==='mechanic'){
    // Stitched name tape and two pens tucked into the bib pocket.
    const x=.002,y=1.195,z=shell(x,y)+.016
    box(x,y,z,.114,.071,.009,'twill',0xcf913a,1)
    box(x,y+.031,z+.006,.114,.009,.004,'webbing',0xedc973,1)
    for(const s of sides){
      const l=x-.014+s*.01
      box(l,y+.051,z-.001,.009,.043,.008,'enamel',s>0?0x304753:0x8c3f29,0)
      box(l+.003,y+.04,z+.009,.003,.042,.004,'enamel',buckle,0)
    }
  }
  if(medic&&npc){
    // Stethoscope hanging across the shoulders. Lay the twin tubes against
    // the uniform before bending them up to the back of the neck.
    const cord=0x26423f
    for(const side of sides){
      const sections=[]
      for(let i=0;i<=18;i++){
        const v=i/18
        const x=side*(.123-.044*v+.021*sin(v*PI))
        const top=shell.ridge(x)
        const bend=clamp((v-.67)/.33)
        const t=clamp(v/.67)
        const y=mix(side===mirror?1.228:1.34,top-.051,t)+.053*sin(PI*bend*.785)
        const z=(shell(x,min(y,top-.032))+.026)*cos(bend*2.38)
        sections.push([x,y,z])
      }
      panel(8,18,'enamel',cord,1,(u,v,i)=>{
        const [x,y,z]=sections[i]
        const prev=sections[max(0,i-1)],next=sections[min(18,i+1)]
        const angle=Math.atan2(next[2]-prev[2],next[1]-prev[1])
        const d=.006*cos(tau*u)
        return [x+.006*sin(tau*u),y-d*sin(angle),z+d*cos(angle)]
      })
      const [x,y,z]=sections[0]
      if(side===mirror){
        box(x,y+.003,z,.012,.026,.012,'enamel',buckle,0)
        for(const [r,lift,hue] of [[.027,.003,rubber],[.023,.005,buckle],[.019,.007,ivory]]){
          panel(16,1,'enamel',hue,1,(u,v)=>[x+r*cos(u*tau)*(1-v),y-.019+r*sin(u*tau)*(1-v),z+lift+.001*v],false,.48)
        }
      }else{
        for(const s of sides){
          panel(6,12,'enamel',buckle,1,(u,v)=>{
            const a=tau*u
            return [x+s*(.019*sin(v*PI)+.011*v)+.003*sin(a),y-.125*v,z+.007*sin(v*PI)+.003*cos(a)]
          },true,.45)
          box(x+s*.011,y-.128,z,.011,.019,.012,'enamel',rubber,0)
        }
      }
    }
  }
  if(pack){
    const back=min(shell(.05,1.23,-1),shell(-.05,1.185,-1))
    const z=back-.063
    ring(0,z,[[.979,.072,.035,.64],[1.009,.142,.102,.77],[1.348,.151,.101],[1.431,.136,.083],[1.465,.08,.042]],'twill',cargo,16,3,.44)
    ring(0,z,[[1.328,.156,.108,.64],[1.391,.16,.112],[1.449,.134,.092],[1.47,.004,.004]],'twill',cargo,12,2,.49)
    for(const s of sides){
      box(s*.129,1.139,z,.074,.167,.112,'twill',cargo,2)
      box(s*.129,1.21,z,.08,.043,.115,'webbing',web,1)
      box(s*.089,1.266,z-.105,.033,.265,.012,'webbing',web,1)
      box(s*.089,1.284,z-.115,.046,.038,.012,'enamel',buckle,1)
    }
    patch(0,1.276,z-.108,.091,.074,'trail',ivory,2,0,-1)
  }
  if(runner||gear==='scarf'||gear==='keeper'){
    const dye=runner?0x942e25:gear==='keeper'?0x673029:0x556a67
    ring(0,.013,[[1.395,.147,.13,.62],[1.439,.128,.128],[1.454,.105,.112,.65],
      [1.476,.117,.113],[1.498,.093,.104],[1.507,.086,.092,.78],[1.515,.08,.085],[1.507,.056,.063]],'folds',dye,20,2,.91,mirror*.118)
  }
  joint=0
  if(shoulder||gear==='mechanic'){
    const wide=(.168+.018*c.blend.mass)*build,depth=max(.141,shell(0,1.02)+.002)
    ring(0,.009,[[.975,wide,depth,.72],[1.025,wide*.988,depth]],'webbing',web,20,2,.87)
    box(0,1.003,depth+.009,.075,.047,.017,'enamel',buckle,1)
    box(-.002,1.003,depth+.019,.046,.028,.004,'webbing',rubber,0)
    if(medic||gear==='keeper'||gear==='strap'||gear==='mechanic'||guard){
      const x=-mirror*.118*build,z=depth
      const dye=medic?0xdbd5bc:cargo
      ring(x,z,[[.854,.062,.024,.62],[.867,.084,.045,.88],[1.012,.084,.044],[1.033,.054,.029]],'twill',dye,12,2,.35)
      box(x,.989,z+.003,.169,.061,.092,'twill',dye,2)
      patch(x,.925,z+.048,.061,.06,medic?'clinic':'badge',ivory,1)
    }
  }
  // Individual hanging shreds cross the hem into the thigh weights.
  if(damaged&&c.outfit!=='overalls'){
    const n=2+Math.floor(seed()*5)
    for(let i=0;i<n;i++){
      const x=(seed()-.5)*.29,y=.932+seed()*.053,z=shell(x,y)+.004
      const h=seed()*.085+.037,tilt=seed()*.034-.017,w=.009+.044*seed()
      panel(2,3,'twill',c.top,1,(u,v)=>[x+(u-.5)*w*(.17+v)+tilt*(1-v),
        y-h*(1-v)-abs(u-.51)*.031,z+.017*(1-v)+.007*sin(PI*v+u),.64+.27*v])
    }
  }

  const faces=index[0]
  for(let k=0;k<faces.length;k+=3){
    const i=3*faces[k],j=3*faces[k+1],l=3*faces[k+2]
    const ax=pts[j]-pts[i],ay=pts[j+1]-pts[i+1],az=pts[j+2]-pts[i+2]
    const bx=pts[l]-pts[i],by=pts[l+1]-pts[i+1],bz=pts[l+2]-pts[i+2]
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
    for(let q=k;q<k+3;q++){
      const m=3*faces[q]
      norm[m]+=nx;norm[m+1]+=ny;norm[m+2]+=nz
    }
  }
  for(let i=0;i<norm.length;i+=3){
    const f=1/max(1e-10,sqrt(norm[i]**2+norm[i+1]**2+norm[i+2]**2))
    norm[i]*=f;norm[i+1]*=f;norm[i+2]*=f
  }
  return {kind:'trim',coords:pts,colors:rgb,wear,
    a:{n:pts.length/3,skin,norm,uv,index:index.flat(),sizes:index.map(t=>t.length)}}
}
