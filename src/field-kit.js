import * as T from 'three'

// The atlas and both meshes for each item are built once. Each atlas region
// reserves a small border so adjacent prints remain separate in the mip chain.
const TAU = 2 * Math.PI
const {cos,sin} = Math
const paper = '#f5ebcd', ink = '#192526', gold = '#ffb33e'
const white = 0xffffff, leather = 0x473327, brass = 0xe9b660
const charcoal = 0x212121, trim = 0x33372f, leaf = 0x708147, steel = 0xd1d9d9
const area = {}
function atlas(){
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const g = canvas.getContext('2d',{alpha:false})
  g.scale(.5,.5)
  let seed = 71123
  const rand = ()=> (seed=seed*16807%2147483647)/2147483647
  const frame = (tile,j,w,h,name,paint)=>{
    const x=tile*256, y=j*256
    area[name]=[(x+6)/2048,(1030-y-h)/1024,(w-12)/2048,(h-12)/1024]
    g.save()
    g.translate(x,y)
    g.beginPath();g.rect(0,0,w,h);g.clip()
    paint()
    g.restore()
  }
  const square = (x,y,n,f)=>frame(x,y,256,256,n,f)
  const panel = (x,y,n,f)=>frame(x,y,512,256,n,f)
  const rect = (c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const gradient = (x,y,u,v,...colors)=>{
    const f=g.createLinearGradient(x,y,u,v)
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
    return f
  }
  const poly = (c,...p)=>{
    g.fillStyle=c;g.beginPath()
    for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.closePath();g.fill()
  }
  const oval = (c,x,y,w,h=w,a=0)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fill()
  }
  const label = (s,x,y,size,w,c=paper,font='Arial,sans-serif',weight='bold')=>{
    g.font=weight+' '+size+'px '+font
    g.textAlign='center';g.fillStyle=c;g.fillText(s,x,y,w)
  }
  const line = (c,w,...p)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath()
    for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.stroke()
  }
  const barCode = (x,y,w,h)=>{
    rect('#ece3c9',x-4,y-4,w+8,h+8)
    for(let j=0;j<w;j+=3)rect('#251e1b',x+j,y,rand()*2.5,h)
  }
  const stitch = (x,y,w,h,r=5)=>{
    g.beginPath();g.roundRect(x,y,w,h,r)
    g.lineWidth=8;g.strokeStyle='#0d0d0b75';g.stroke()
    g.setLineDash([5,3]);g.lineWidth=2;g.strokeStyle='#fff2cfbc';g.stroke();g.setLineDash([])
  }
  const zipper = (x,y,w)=>{
    rect('#100e0b88',x,y-14,w,31)
    rect('#242427',x,y-6,w,12)
    for(let n=x;n<x+w;n+=5){
      rect('#8e8a78',n,y-6,3,5);rect('#c9bea8',n+2,y,3,4)
    }
  }
  const folds = (w,h,n,s=1)=>{
    for(let i=0;i<n;i++){
      const x=rand()*w,y=rand()*h
      g.save();g.translate(x,y);g.rotate((rand()-.5)*4)
      const a=6+rand()*21,b=s*(10+rand()*72)
      poly(gradient(-a,0,a,0,'#10151200','#1a1b1340','#ffffff22','#ffffff00'),0,-b,a,0,0,b,-a,0)
      g.restore()
    }
    rect(gradient(0,0,0,h,'#0808004a','#ffffff0b','#ffffff00','#1112141c','#0f0e0970'),0,0,w,h)
  }
  const cloth = (w,h,c,step=3)=>{
    rect(c,0,0,w,h)
    for(let i=0;i<w;i+=step){
      rect(i%24?'#2c241b1b':'#25170e4a',i,0,1,h)
      rect(i%24?'#ffffff1a':'#ffffff38',0,i,w,1)
    }
    folds(w,h,52)
  }

  // Full wrap labels. The principal illustration is opposite the seam,
  // leaving a small ingredients panel and batch number on the reverse.
  for(const fish of [false,true]){
    panel(fish?2:0,0,fish?'salmon':'soup',()=>{
      const bg=fish?'#235946':'#bd321e'
      rect(bg,0,0,512,256)
      rect(paper,0,33,512,77)
      for(const y of [13,21,115,228,239])rect(y===21||y===228?gold:paper,0,y,512,y===13||y===239?2:5)
      label(fish?'CAPE GREY':'RED HILL',256,87,53,162,bg,'Georgia,serif')
      oval(gold,256,123,58,21)
      label(fish?'WILD':'ORIGINAL',256,130,17,90,ink)
      if(fish){
        for(let i=0;i<3;i++){
          for(let x=114;x<388;x+=26){
            line('#acd3b9',2,x,177+7*i,x+13,181+7*i,x+26,177+7*i)
          }
        }
        poly('#f2b448',182,167,147,149,156,173,147,191)
        poly('#efd1aa',240,162,236,139,272,154)
        oval('#ef9f60',257,170,85,22,-.03)
        oval('#f2d6aa',266,177,67,12,-.06)
        oval(ink,315,164,5)
        poly(bg,216,168,242,170,238,181)
        for(let i=0;i<20;i++)oval('#9a4836',201+rand()*80,158+rand()*9,1.6)
      }else{
        for(let i=0;i<3;i++){
          const x=207+i*50,y=i===1?163:170
          oval('#76200c',x,y,33,29,.12)
          oval('#f46823',x-2,y-3,29,24,-.05)
          oval('#ffbe53',x-13,y-10,9,5,-.46)
          poly('#233720',x-20,y-22,x-3,y-20,x,y-32,x+6,y-18,x+23,y-16,x+7,y-13,x+5,y-6,x-3,y-14,x-13,y-11,x-8,y-19)
        }
      }
      label(fish?'PINK SALMON':'TOMATO SOUP',256,220,23,143,paper)
      rect(paper,21,52,82,140)
      label('Nutrition',62,70,16,74,ink)
      rect(ink,25,75,74,6)
      for(let j=0;j<12;j++)rect(ink,26,88+5*j,46+rand()*26,j%4?2:4)
      barCode(29,177,64,30)
      label('CANNED IN',445,65,12,66,bg)
      label('GREYHAVEN',445,87,20,80,bg)
      for(let j=0;j<10;j++)rect(paper,406,138+4*j,45+rand()*31,2)
      label(fish?'190 g':'350 g',442,207,17,70)
      for(let i=0;i<9;i++)rect('#69584436',0,30+i*24,512,1)
      rect(gradient(0,0,0,256,'#2419088e','#ffffff0e','#e5cda608','#c6a12910','#2e170d99'),0,0,512,256)
    })
  }
  panel(4,0,'cell',()=>{
    rect('#101c25',0,0,512,256)
    rect('#1ebdcd',0,0,512,48)
    rect('#1ebdcd',0,209,512,47)
    for(const y of [18,231])for(let x=0;x<530;x+=16)poly('#063a46',x,y,x+7,y,x+1,y+11,x-6,y+11)
    for(const y of [49,202])rect('#afd9d6',0,y,512,4)
    for(const x of [65,447]){
      for(let n=0;n<13;n++)rect('#77a5a6',x-40,73+8*n,49+29*rand(),3)
      label('GH  /  12',x,191,13,75,'#b3d7d7','monospace')
    }
    for(const x of [159,349])poly('#20dfdc',x,50,x+28,50,x-14,207,x-42,207)
    poly('#ffd572',256,62,286,62,261,94,280,94,235,138,248,105,231,105)
    label('VOLT',255,170,49,129,'#e1f8f6')
    label('HIGH CAPACITY',254,191,13,106,'#5feaf1','monospace')
    rect(gradient(0,0,512,0,'#f2feff09','#fff0','#fbffff4f','#fff0','#24292919','#fff0','#f3ffff28'),0,0,512,256)
  })
  panel(6,0,'bar',()=>{
    rect('#f29b1f',0,0,512,256)
    poly('#553522',0,246,130,28,512,72,512,256,0,256)
    for(let i=0;i<85;i++)oval('#daa256',340+106*rand(),127+109*rand(),8+7*rand(),7,5*rand())
    poly('#16554e',66,75,369,19,342,179,53,211)
    g.save();g.translate(211,121);g.rotate(-.145)
    label('CANYON',0,5,65,258)
    label('TRAIL OATS',0,47,31,169,gold)
    g.restore()
    for(let i=0;i<9;i++)for(const x of [0,466])rect(i%2?'#4d1d1899':'#fff7cb70',x+i*5,0,3,256)
    folds(512,256,112)
  })

  const metal=()=>gradient(0,0,246,177,'#a2a395','#f2f3de','#babbae','#fcf7dd','#9d9f95','#eeede0')
  square(0,1,'lid',()=>{
    rect('#9a998d',0,0,256,256)
    for(const [r,c] of [[124,metal()],[112,'#514f45'],[110,'#f3ebcf'],[107,metal()],[98,'#636159'],[96,metal()],[79,'#a9a393'],[75,metal()],[68,'#96988c'],[66,metal()]])oval(c,128,128,r)
    label('GH31-P 27',128,66,11,88,'#555245','monospace')
    oval('#655e51',128,155,27,46)
    oval('#e1dcc3',128,151,25,43)
    oval('#797870',128,167,18,21)
    oval('#bab8ab',128,170,16,18)
    oval('#636054',128,127,9);oval('#d5d4c2',127,125,7)
  })
  square(1,1,'polish',()=>{
    rect(gradient(0,0,0,256,'#999992','#deddd7','#e4e0d6','#96958e','#ece7de','#e6e2d2','#b4b8b0'),0,0,256,256)
    rect(gradient(0,0,256,0,'#0001','#0004','#fff7','#0002','#0004','#fff4','#0001'),0,0,256,256)
    for(let i=0;i<94;i++)rect('#ffffff28',0,rand()*256,256,1)
  })
  square(2,1,'metal',()=>{
    rect(metal(),0,0,256,256)
    for(let i=0;i<700;i++){
      const x=rand()*256, y=rand()*256
      line(i%2?'#332c2361':'#ffffffa3',.5+rand(),x,y,x+rand()*28,y+rand()*27)
    }
    for(let i=0;i<5;i++)rect('#28100329',rand()*252,0,rand()*3,256)
  })
  square(3,1,'rust',()=>{
    rect('#8b5333',0,0,256,256)
    for(let i=0;i<410;i++){
      const x=rand()*256,y=rand()*256,r=1+rand()*24
      oval(['#53211a68','#31231e61','#f3b06472','#b36d3296','#3c311d58'][i%5],x,y,r,r*.6,rand()*TAU)
      for(let j=0;j<6;j++)oval('#f59d5364',x+rand()*r,y+rand()*r,rand()*3)
    }
    for(let i=0;i<186;i++)rect('#c1afa680',rand()*255,rand()*256,rand()*14,rand()*3)
  })
  square(4,1,'matte',()=>{
    rect('#e6e5e0',0,0,256,256)
    for(let i=0;i<123;i++)rect('#553e2926',rand()*256,rand()*256,rand()*8,rand()*4)
  })
  square(5,1,'terminal',()=>{
    rect('#161b21',0,0,256,256)
    for(const [r,c] of [[120,'#63777a'],[116,'#0e1617'],[110,'#1ab6c9'],[100,'#1a3038'],[78,'#101b21'],[68,'#22505e'],[62,'#171e20'],[51,'#adbcb6']])oval(c,128,128,r)
    for(let i=0;i<30;i++){
      g.save();g.translate(128,128);g.rotate(TAU*i/30)
      rect(i%3?'#459c98':'#ebdac4',-3,78,6,19)
      g.restore()
    }
  })
  square(6,1,'bearing',()=>{
    rect('#96968a',0,0,256,256)
    for(const [r,c] of [[119,metal()],[98,'#3d3733'],[95,metal()],[54,'#3e3531'],[46,metal()],[36,'#262623']])oval(c,128,128,r)
    for(let i=0;i<6;i++){
      const x=128+72*sin(i*TAU/6),y=128+72*cos(i*TAU/6)
      oval('#f5e5d6',x,y+2,15);oval('#3c3633',x,y,15)
    }
    for(let i=0;i<432;i++)rect('#6d331a75',rand()*256,rand()*256,rand()*9,rand()*5)
  })
  square(7,1,'spiral',()=>{
    rect('#cbc8ba',0,0,256,256)
    for(let i=0;i<=270;i++){
      const r=120*i/270,t=i*.147
      oval('#554e46',128+r*cos(t),128+r*sin(t),12)
      oval('#ede6d9',128+r*cos(t),128+r*sin(t),9)
    }
  })

  const cross=(x,y,n,c)=>{
    rect(c,x-.5*n,y-.17*n,n,.34*n)
    rect(c,x-.17*n,y-.5*n,.34*n,n)
  }
  panel(0,2,'rescue',()=>{
    cloth(512,256,'#c93220')
    stitch(18,19,476,220,27)
    zipper(30,43,450)
    cross(155,141,119,'#fff7dc')
    label('FIRST AID',309,141,47,154)
    rect('#ffe2af',236,152,147,3)
    label('GREYHAVEN',309,182,19,146,paper,'monospace')
    for(let x=239;x<379;x+=12)rect('#eee3d0a0',x,192,8,4)
  })
  panel(2,2,'salvage',()=>{
    rect(gradient(0,0,16,256,'#915025','#f08430','#b9571f','#8d431c'),0,0,512,256)
    for(const x of [23,56,413,446])for(const y of [31,96,161]){
      rect('#ffad4c',x+1,y+6,24,59)
      rect('#713721',x,y,24,59)
      rect('#432b1d',x,y+6,24,49)
    }
    rect('#6f3218',98,36,291,175)
    rect('#272922',104,45,289,172)
    rect('#dbd2aa',116,56,265,8)
    label('SALVAGE',249,138,60,246)
    label('CITY  RECLAMATION',249,176,19,230,gold,'monospace')
    for(let j=0;j<20;j++)poly('#ecc174',120+13*j,188,127+13*j,188,120+13*j,202,113+13*j,202)
    for(let i=0;i<1400;i++)rect(i%2?'#34170887':'#ffd8a987',rand()*512,rand()*256,rand()*13,rand()*3)
  })
  square(4,2,'patch',()=>{
    cloth(256,256,'#bd3825')
    rect('#bba98d',0,187,256,24)
    rect('#fae5a7',0,191,256,5)
    stitch(20,18,216,220,28)
    cross(128,105,113,'#fff4dc')
  })
  const badge=(x,y)=>{
    g.save();g.translate(x,y)
    poly('#d6b573',-73,-46,73,-46,73,24,0,51,-73,24)
    poly('#173432',-67,-40,67,-40,67,19,0,44,-67,19)
    oval(gold,27,-16,15)
    poly(paper,-54,0,-28,-24,-16,-14,0,-34,29,0)
    poly('#48786a',-38,0,-14,-14,-16,-7,-4,-17,14,0)
    label('RIDGE 48',0,21,21,108,paper)
    g.restore()
  }
  square(5,2,'hood',()=>{
    cloth(256,256,'#737f47')
    stitch(17,20,222,210,25)
    zipper(19,55,218)
    g.translate(128,138);g.scale(.83,1.05)
    badge(0,0)
  })
  square(6,2,'pocket',()=>{
    cloth(256,256,'#697349')
    stitch(17,17,221,222,25)
    zipper(20,62,216)
    for(const y of [105,152,198]){
      rect('#1a1c18a4',19,y-2,218,31)
      rect('#383c27',18,y,220,22)
      rect('#86825d',20,y+1,216,2)
      for(let x=26;x<232;x+=40)line('#aaa66b',1,x,y,x+5,y+20,x,y+20,x+5,y)
    }
    rect('#292922',113,12,105,29)
    label('ALDER',166,34,20,86,gold)
  })
  frame(7,2,256,128,'linen',()=>{
    cloth(256,128,'#e3d9b7')
    stitch(14,14,228,100)
    label('LINEN',128,77,52,156,ink,'Georgia,serif')
    label('FIELD ISSUE',128,99,16,168,ink,'monospace')
  })
  frame(7,2.5,256,128,'vial',()=>{
    rect('#f6ead4',0,0,256,128)
    rect('#ab311d',0,12,256,31)
    cross(128,28,24,paper)
    label('MEDICAL',128,75,28,120,ink)
    barCode(163,89,58,14)
    for(let i=0;i<8;i++)rect(ink,19,49+i*7,rand()*26+20,3)
    for(let i=0;i<3;i++)rect(ink,72,83+i*7,rand()*32+44,3)
  })
  square(0,3,'ripstop',()=>{
    cloth(256,256,'#deddc9')
    for(let i=0;i<80;i++)rect('#47392d26',rand()*256,rand()*256,rand()*6,rand()*3)
  })
  square(1,3,'strap',()=>{
    rect('#c7c5b9',0,0,256,256)
    for(const x of [14,227]){
      rect('#615d52',x,0,14,256)
      rect('#f2ede0',x,0,4,256)
      for(let i=2;i<256;i+=7)rect('#f0e9d5',x+7,i,5,4)
    }
    for(let i=0;i<256;i+=3)rect(i%6?'#0e131420':'#ffffff57',0,i,256,1)
  })
  square(2,3,'clasp',()=>{
    rect('#31312b',0,0,256,256)
    for(let y=11;y<256;y+=7)rect('#99977f',0,y,256,2)
    rect('#151912',20,22,216,212)
    rect(gradient(0,25,0,222,'#747670','#363b33','#2f312b','#596050'),25,26,206,197)
    rect('#b2af99',26,26,204,7)
    rect('#171715',57,49,142,38)
    rect('#181812',57,166,142,36)
    rect('#e5b962',97,112,62,19)
    for(const x of [8,211])rect('#10120f',x,89,36,78)
    for(let i=0;i<130;i++)rect('#c5baa660',rand()*256,rand()*256,rand()*10,rand()*3)
  })
  square(3,3,'check',()=>{
    cloth(256,256,'#e2d9be')
    for(let r=0;r<2;r++){
      for(let i=0;i<256;i+=64){
        rect('#07504b96',i,0,30,256)
        rect('#083438af',i+4,0,8,256)
        rect('#8b3116bf',i+45,0,4,256)
        rect('#fff2cece',i+22,0,2,256)
      }
      g.translate(256,0);g.rotate(TAU/4)
    }
  })
  square(4,3,'stripe',()=>{
    cloth(256,256,'#8aaba2')
    for(let j=0;j<4;j++)for(const x of [22,208]){
      const s=x+j*7
      rect('#152f3863',s,0,5,256)
      rect('#e6ecd2aa',s+4,0,3,256)
    }
  })
  square(5,3,'cotton',()=>{
    cloth(256,256,'#ddd6c0')
    for(let i=0;i<10;i++)rect('#fffde187',i*27,0,1,256)
    for(const y of [19,222]){
      rect('#21403cd9',0,y,256,15)
      rect('#d6e4d2ab',0,y+3,256,3)
      rect('#b13d21ce',0,y-8,256,4)
      rect('#903618ae',0,y+20,256,4)
    }
  })
  square(6,3,'roll',()=>{
    cloth(256,256,'#d69434')
    for(let i=0;i<17;i++){
      const x=rand()*256
      poly('#57311933',x,0,x+15,0,x+rand()*18,98)
      poly('#4b221a33',x,256,x+7,256,x-rand()*11,162)
    }
    for(let x=21;x<256;x+=22)line('#ffe691da',2,x,0,x+5,0)
    rect('#36261880',0,8,256,7)
  })
  square(7,3,'side',()=>{
    cloth(256,256,'#566344')
    stitch(18,18,222,222,30)
    zipper(18,75,220)
    rect('#322b25',56,145,140,48)
    label('48 L',123,182,37,117,gold)
  })
  // Combine low-frequency discoloration with fine, uncorrelated flecks.
  const dirt=document.createElement('canvas')
  dirt.width=dirt.height=256
  const brush=dirt.getContext('2d'),noise=brush.createImageData(256,256)
  for(let i=0;i<noise.data.length;i+=4){
    const shade=(rand()+rand())*126
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=shade
    noise.data[i+3]=255
  }
  brush.putImageData(noise,0,0)
  g.globalCompositeOperation='overlay'
  for(const [size,alpha] of [[512,.19],[256,.42],[2048,.25]]){
    g.globalAlpha=alpha
    for(let x=0;x<2048;x+=size)for(let y=0;y<1024;y+=size)g.drawImage(dirt,x,y,size,size)
  }
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=2
  return t
}


// Every surface belongs to the same indexed draw. Lofting in horizontal
// sections leaves enough vertices for squashed corners and cloth folds.
function builder(){
  const positions=[],colors=[],uv=[],indices=[],seams=[]
  const p=new T.Vector3(),c=new T.Color()
  let matrix = new T.Matrix4()
  function at(x,y,z,rx,ry,rz,build){
    const parent=matrix
    matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z)
    matrix.premultiply(parent)
    build()
    matrix=parent
  }
  function vertex(q,u,v,t,tint){
    p.fromArray(q).applyMatrix4(matrix)
    positions.push(p.x,p.y,p.z)
    const [x,y,w,h]=area[t]
    uv.push(x+u*w,y+v*h)
    // Darken the immediate contact area of each pickup. Tailoring,
    // panel gaps and recessed facets add their own ambient occlusion.
    const ao=.56+.44*Math.min(1,Math.max(0,p.y/.145))
    c.set(tint).multiplyScalar(ao*(q[3]??1))
    colors.push(c.r,c.g,c.b)
    return positions.length/3-1
  }
  function patch(rows,t,tint=white,us,vs){
    const n=rows[0].length,first=positions.length/3
    for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
      const id=vertex(rows[j][i],us?.[i]??i/(n-1),vs?.[j]??j/(rows.length-1),t,tint)
      if(j&&i)indices.push(id-n-1,id-n,id,id,id-1,id-n-1)
    }
    return first
  }
  function face(a,b,c,d,t,tint=white){patch([[a,b],[d,c]],t,tint)}
  function box(x,y,z,w,h,d,tint,t='matte',front,top,back){
    const l=x-w/2,r=x+w/2,b=y-h/2,u=y+h/2,q=z-d/2,k=z+d/2
    face([l,b,k],[r,b,k],[r,u,k],[l,u,k],front||t,front?white:tint)
    face([r,b,q],[l,b,q],[l,u,q],[r,u,q],back||t,back?white:tint)
    face([r,b,k],[r,b,q],[r,u,q],[r,u,k],t,tint)
    face([l,b,q],[l,b,k],[l,u,k],[l,u,q],t,tint)
    face([l,u,k],[r,u,k],[r,u,q],[l,u,q],top||t,top?white:tint)
    face([l,b,q],[r,b,q],[r,b,k],[l,b,k],t,tint)
  }
  function disk(y,r,t,tint=white,n=16,dir=1,inner=0,radiusAt){
    const center=inner?null:vertex([0,y,0],.5,.5,t,tint)
    const rim=[],hole=[]
    for(let i=0;i<n;i++){
      const a=i*TAU/n,x=sin(a),z=dir*cos(a)
      const point=(s)=>vertex([s*x,y,s*z],.5+x*.5*s/r,.5-dir*z*.5*s/r,t,tint)
      rim.push(point(radiusAt?radiusAt(i):r))
      if(inner)hole.push(point(inner))
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      indices.push(inner?hole[i]:center,rim[i],rim[j])
      if(inner)indices.push(rim[j],hole[j],hole[i])
    }
  }
  function shell(profile,t,tint=white,n=16,vs){
    const rows=profile.map(([y,r,s])=>Array.from({length:n+1},(_,i)=>{
      const a=TAU*(i/n-.5)
      return [r*sin(a),y,r*cos(a),s]
    }))
    const first=patch(rows,t,tint,undefined,vs)
    for(let i=0;i<rows.length;i++)seams.push([first+i*(n+1),first+i*(n+1)+n])
  }
  function can(y,height,r,t,tint=white,n=12,cap=t,base=true){
    shell([[y,r],[y+height,r]],t,tint,n)
    if(cap)disk(y+height,r,cap,cap===t?tint:white,n)
    if(base)disk(y,r,t,tint,n,-1)
  }
  function satchel(w,h,d,tint,t,front,top,profile,wave=0,back){
    // The side surfaces have separate UV islands. Weld only the normals
    // over their shared boundaries, leaving the lid and sole creased.
    const corners=[[-.86,.86],[-.60,.985],[.04,1],[.62,.98],[.86,.86],[1,.2],[.99,-.56],[.86,-.86],[0,-1],[-.86,-.86],[-1,-.44],[-.99,.31]]
    const rings=profile.map(([v,a,b,shade=1,dx=0,dz=0],i)=>corners.map(([px,pz],j)=>{
      const r=Math.sin(j*15+i*28+v)*wave
      return [(px*a+dx+r)*w*.5,(v+(v===1||!v?0:r*.5))*h,(pz*b+dz+r)*d*.5,shade*(.986-.75*r)]
    }))
    const vs=profile.map(q=>q[0]),joins=rings.map(()=>[])
    for(const [lo,hi] of [[0,4],[4,7],[7,9],[9,12]]){
      const tex=front&&lo===0?front:back&&lo===7?back:t
      const start=patch(rings.map(row=>row.concat([row[0]]).slice(lo,hi+1)),tex,tex===t?tint:white,undefined,vs)
      for(let i=0;i<rings.length;i++){
        const a=start+i*(hi-lo+1)
        joins[i].push(a,a+hi-lo)
      }
    }
    for(const ids of joins)for(let j=1;j<ids.length;j+=2)seams.push([ids[j],ids[(j+1)%ids.length]])
    for(const [row,dir,tex] of [[rings[0],-1,t],[rings.at(-1),1,top||t]]){
      const paint=tex===t?tint:white
      const center=vertex([0,dir>0?h:0,0],.5,.5,tex,paint)
      const points=row.map((q,i)=>vertex(q,.5+.5*corners[i][0],.5-.5*corners[i][1]*dir,tex,paint))
      if(dir<0)points.reverse()
      for(let i=0;i<points.length;i++)indices.push(center,points[i],points[(i+1)%points.length])
    }
  }
  // A path in the YZ plane, travelling up the front and over the top.
  function web(x,width,path,tint,back=false,gauge=0){
    const ribbon=curve=>curve.map(([y,z,s])=>[[x-width/2,y,z,s],[x+width/2,y,z,s]])
    const rows=ribbon(path)
    patch(rows,'strap',tint)
    if(gauge){
      const inner=ribbon(offset(path,-gauge))
      patch([rows.map(row=>row[0]),inner.map(row=>row[0])],'strap',tint)
      patch([inner.map(row=>row[1]),rows.map(row=>row[1])],'strap',tint)
      if(back)patch(inner.reverse(),'strap',tint)
    }else if(back)patch(rows.reverse(),'strap',tint)
  }
  function finish(){
    const g=new T.BufferGeometry()
    for(const [name,a,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,n))
    g.setIndex(indices)
    g.computeVertexNormals()
    const normal=g.attributes.normal,q=new T.Vector3()
    for(const [a,b] of seams){
      p.fromBufferAttribute(normal,a).add(q.fromBufferAttribute(normal,b)).normalize()
      for(const i of [a,b])normal.setXYZ(i,p.x,p.y,p.z)
    }
    g.computeBoundingBox()
    // Centre the visible silhouette on the pickup's interaction point.
    const {min,max}=g.boundingBox
    g.translate(-(min.x+max.x)*.5,-min.y,-(min.z+max.z)*.5)
    g.computeBoundingSphere()
    return g
  }
  return {at,box,face,patch,disk,shell,can,satchel,web,finish}
}

function offset(path,delta){
  return path.map(([y,z],i)=>{
    const [a,b]=path[Math.max(0,i-1)],[c,d]=path[Math.min(path.length-1,i+1)]
    const f=delta/Math.hypot(c-a,d-b)
    return [y-f*(d-b),z+f*(c-a)]
  })
}

function food(m,far){
  for(let i=0;i<2;i++){
    const r=i?.099:.098,h=i?.194:.259,n=far?9:18
    m.at(i?.095:-.105,0,i?.028:-.033,0,i?.236:.052,0,()=>{
      if(far){
        m.shell([[0,r],[h-.012,r]],i?'salmon':'soup',white,n)
        m.can(h-.012,.012,r,'polish',white,n,'lid',false)
        return
      }
      m.shell([[.011,r,.8],[h-.012,r]],i?'salmon':'soup',white,n)
      m.shell([[0,r],[.004,r+.004],[.012,r+.004],[.017,r]],'polish',white,n)
      m.disk(0,r,'metal',steel,n,-1)
      m.shell([[h-.015,r],[h-.011,r+.004],[h-.003,r+.004],[h,r+.001],[h-.003,r-.004]],'polish',white,n)
      m.disk(h-.003,r-.004,'lid',white,n)
      // The ring is raised just above the scored steel lid.
      m.at(0,h-.002,.031,0,0,0,()=>{
        m.disk(.004,.019,'metal',steel,10,1,.012)
        m.shell([[0,.019],[.004,.019]],'polish',white,10)
        m.shell([[.004,.012],[0,.012,.68]],'matte',steel,10)
        m.box(0,.002,-.026,.018,.004,.023,steel,'metal')
      })
    })
  }
  m.at(-.011,.021,.18,0,-.19,.002,()=>{
    const shape=[[-.145,-.006,.002,.036],[-.118,-.005,.004,.04],[-.086,0,.021,.047],[.074,0,.02,.046],[.113,-.002,.005,.041],[.14,-.007,.002,.039]]
    const row=(a,b,shade)=>shape.map(([x,y,h,w])=>[x,y+h*a,b*w,shade])
    if(far){
      m.patch([row(-1,1,.64),row(1,.86,1),row(1,-.86,1),row(-1,-1,.62)],'bar',white,[0,.09,.2,.74,.89,1],[0,.1,.9,1])
      return
    }
    m.patch([row(-1,1,.71),row(.7,1,.86),row(1,.74,1.03),row(1,-.8,1),row(.65,-1,.8),row(-1,-1,.58)],'bar',white,[0,.09,.20,.74,.89,1],[0,.075,.12,.89,.936,1])
    m.patch([row(-1,-1,.69),row(-1,1,.69)],'bar')
    for(const end of [shape[0],shape.at(-1)]){
      const [x,y,h,w]=end
      const q=Math.sign(x)*w
      m.face([x,y-h,q],[x,y-h,-q],[x,y+h,-q],[x,y+h,q],'metal',brass)
    }
  })
}

function battery(m,far){
  function positive(h){
    for(const [a,b] of [[.013,.003],[.003,.013]]){
      m.face([-a,h,b],[a,h,b],[a,h,-b],[-a,h,-b],'matte',charcoal)
    }
  }
  for(let i=0;i<2;i++){
    const r=.077,n=far?8:20,h=.252
    m.at(i?.078:-.083,0,i?.016:-.019,0,i?.16:-.16,0,()=>{
      if(far){
        m.can(0,h,r,'cell',white,n,'terminal')
        m.can(h,.018,.035,'metal',brass,6,'metal',false)
        return
      }
      m.can(0,.021,r+.001,'matte',charcoal,n,null)
      m.shell([[.021,r+.001],[h-.018,r+.001]],'cell',white,n)
      m.shell([[h-.018,r+.001],[h-.01,r+.001],[h,r-.002]],'matte',charcoal,n)
      m.disk(h,r-.002,'terminal',white,n)
      m.shell([[h,.036],[h+.004,.036],[h+.01,.03],[h+.019,.03],[h+.022,.027]],'polish',brass,14)
      m.disk(h+.022,.027,'metal',brass,14)
      positive(h+.0227)
    })
  }
  // One cell has rolled forward, leaving its insulated end visible.
  m.at(-.011,.079,.191,0,.13,0,()=>m.at(0,0,0,-.672,0,-TAU/4,()=>{
    const n=far?8:16
    m.can(-.119,.244,.075,'cell',white,n,'terminal',far)
    if(!far){
      m.shell([[-.128,.072],[-.125,.079],[-.113,.079],[-.112,.074]],'matte',charcoal,n)
      m.disk(-.128,.072,'metal',steel,n,-1)
      m.shell([[.107,.075],[.107,.079],[.12,.079],[.125,.075]],'matte',charcoal,n)
      m.can(.125,.018,.031,'metal',brass,12,'metal',false)
      positive(.1437)
    }
  }))
}


function scrap(m,far){
  const orange=0xe57026
  if(far){
    m.box(0,.096,0,.465,.192,.283,orange,'metal','salvage',null,'salvage')
    for(const d of [-1,1])m.at(0,.237+.005*d,.073*d,0,-d*.08,-TAU/4-.013*d,()=>{
      m.can(-.255,.51,.039,d===1?'rust':'metal',white,6)
    })
    m.at(0,.267,0,0,.02,-TAU/4+.025,()=>m.can(-.225,.478,.044,'metal',steel,6))
    m.at(.076,.301,.046,.309,0,-.051,()=>m.can(0,.03,.103,'metal',steel,10,'bearing',false))
    m.at(-.128,.304,.008,.184,-.1,.106,()=>{
      m.can(0,.058,.073,'polish',0xdd6333,8,null,false)
      m.disk(.058,.073,'polish',0xe97638,8,1,.037)
      m.disk(.057,.038,'matte',leather,8)
    })
    return
  }
  // A tapered, open recycling tote with a rolled lip.
  m.box(0,.016,0,.42,.03,.249,0x67442c,'metal')
  for(const s of [-1,1]){
    m.at(0,0,0,0,s===1?0:Math.PI,0,()=>{
      m.face([-.2,.016,.116,.64],[.2,.016,.116,.64],[.233,.184,.141],[-.233,.184,.141],'salvage')
      m.face([.2,.016,.112,.3],[-.2,.016,.112,.3],[-.233,.184,.137,.6],[.233,.184,.137,.6],'metal',orange)
      m.box(0,.192,.141,.489,.021,.017,orange,'metal')
      for(const x of [-.158,.158])m.box(x,.105,.134,.017,.185,.032,orange,'metal')
    })
    m.at(.22*s,.104,0,0,0,-.18*s,()=>{
      m.box(0,0,0,.018,.167,.274,orange,'metal')
      m.box(.009*s,.02,0,.009,.044,.138,charcoal)
      m.box(0,.086,0,.029,.023,.289,orange,'metal')
    })
  }
  // Oxidation and intact galvanizing separate the stacked offcuts.
  m.box(-.003,.141,-.014,.421,.048,.212,0x706660,'metal')
  for(let i=0;i<3;i++){
    const r=i===1?.045:.039, t=i===2?'rust':'metal'
    m.at(.02-.022*i,[.232,.267,.243][i],.082*(i-1),0,.12-i*.1,-TAU/4+[.013,.025,-.034][i],()=>{
      const left=-.252+.026*i,right=.281-i*.014
      m.shell([[left,r],[right,r]],t,white,10)
      m.shell([[right,r*.73,.48],[left,r*.73,.26]],'matte',0x393227,10)
      for(const d of [-1,1])m.disk(d<0?left:right,r,'metal',steel,10,d,r*.73)
      if(i===0)m.can(.137,.084,.046,'polish',brass,10,null,false)
    })
  }
  // A worn gear laid diagonally against the lip. The centre hole and
  // the teeth change the silhouette from both side and overhead views.
  m.at(.076,.301,.046,.309,0,-.051,()=>{
    const outer=[],inner=[],tooth=i=>i%4<2?.11:.089
    for(let i=0;i<=36;i++){
      const r=tooth(i),a=TAU*i/36
      outer.push([r*sin(a),.026,r*cos(a)])
      inner.push([.03*sin(a),.026,.03*cos(a)])
    }
    const start=outer.map(q=>[q[0],0,q[2],.6])
    m.patch([start,outer],'metal',steel)
    const innerLow=inner.map(q=>[q[0],0,q[2],.45])
    m.patch([inner,innerLow],'matte',charcoal)
    m.patch([innerLow,start],'metal',trim)
    m.disk(.026,.11,'bearing',white,36,1,.03,tooth)
  })
  m.at(-.128,.304,.008,.184,-.1,.106,()=>{
    const coil=[[0,.067,.48]]
    for(let i=0;i<3;i++)coil.push([i*.02+.009,.078],[i*.02+.02,.068,.46])
    m.shell(coil,'polish',0xe77540,12)
    m.disk(.06,.068,'polish',0xed7d42,12,1,.037)
    m.disk(0,.067,'polish',0x9d4228,12,-1,.037)
    m.shell([[.06,.037],[0,.037,.38]],'matte',0x762b18,12)
    for(const s of [-1,1])m.box(0,.03,.061*s,.024,.068,.042,trim,'strap')
  })
}

const cushion=[[0,.78,.78,.68],[.12,.97,.94,.89],[.48,1,1],[.91,.96,.95],[1,.83,.78,.94]]
const fold=[[0,.90,.88,.66],[.5,1,1,1],[1,.92,.91,.86]]

function medicine(m,far){
  const red=0xe12e1e
  if(far){
    m.box(0,.126,0,.39,.246,.23,red,'ripstop','rescue','patch','rescue')
    m.box(.21,.12,.005,.08,.18,.165,red,'ripstop')
    m.box(-.21,.12,.005,.08,.18,.165,red,'ripstop')
    m.box(0,.306,-.051,.152,.039,.04,trim)
    for(const s of [-1,1]){
      m.at(.092*s,.276,-.051,0,0,.56*s,()=>m.box(0,0,0,.019,.09,.036,trim))
      m.web(s*.155,.03,[[0,.118],[.253,.118],[.253,-.118],[0,-.118]],trim)
    }
    m.at(.217,0,.152,0,0,0,()=>m.can(0,.13,.041,'vial',white,7,'matte'))
    m.at(.099,0,.169,0,0,0,()=>m.can(0,.059,.059,'ripstop',white,7,'ripstop'))
    return
  }
  m.satchel(.414,.25,.231,red,'ripstop','rescue','patch',cushion,.023,'rescue')
  for(const s of [-1,1]){
    m.at(.203*s,.025,.002,0,s*TAU/4,0,()=>{
      m.satchel(.188,.178,.096,red,'ripstop','patch',null,cushion,.018)
      m.box(0,.18,.01,.113,.009,.033,trim,'strap')
    })
    m.web(s*.155,.029,[[.011,.091],[.043,.109],[.123,.114],[.219,.107],[.253,.079],[.253,-.078],[.225,-.104],[.197,-.108],[.041,-.109],[.008,-.081]],trim,false,.003)
    m.box(.155*s,.168,.11,.036,.043,.013,trim,'matte','clasp')
    m.at(.089*s,.281,-.051,0,0,.661*s,()=>{
      m.box(0,0,0,.011,.095,.042,charcoal,'strap')
      m.box(0,-.017,0,.016,.014,.049,steel,'metal')
    })
    m.box(.115*s,.252,-.051,.04,.011,.053,trim,'strap')
  }
  m.at(0,.314,-.051,0,0,-TAU/4,()=>{
    m.shell([[-.078,.017],[-.072,.024],[-.064,.022],[0,.019],[.064,.022],[.072,.024],[.078,.017]],'strap',trim,9)
    for(const s of [-1,1])m.disk(.078*s,.017,'matte',charcoal,9,s)
  })
  m.at(.217,0,.152,0,.106,0,()=>{
    m.shell([[0,.034],[.008,.041],[.087,.041],[.1,.032],[.108,.031]],'polish',0xcc681a,13)
    m.shell([[.014,.042],[.079,.042]],'vial',white,13)
    m.can(.101,.029,.04,'strap',0xfff4de,13,'matte',false)
  })
  m.at(.099,0,.169,0,0,0,()=>{
    m.shell([[0,.059],[.059,.059]],'ripstop',white,15)
    m.disk(.059,.059,'spiral',0xfffde8,15,1,.028)
    m.shell([[.059,.028],[0,.028,.28]],'matte',0xb18f6a,15)
  })
}

function cloth(m,far){
  const layers=['cotton','stripe','check']
  for(let i=0;i<3;i++){
    const w=.46-i*.015
    m.at(-.008+(i%2)*.021,i*.054,0,0,[.032,-.092,.072][i],0,()=>{
      if(far){m.box(0,.026,0,w,.052,.279,white,layers[i]);return}
      m.satchel(w,.058,.285,white,layers[i],null,null,[
        [0,.909,.872,.61],[.23,.998,.991],[.43,.98,1,.88],[.503,.94,.92,.36],[.62,1,1,.82],[.8,.994,.985],[1,.928,.917,.89]
      ],.014)
    })
  }
  const y=.234,z=-.024
  m.at(0,y,z,0,.027,-TAU/4,()=>{
    if(far)m.can(-.218,.436,.076,'cotton',white,9,'spiral')
    else{
      m.shell([[-.217,.069,.65],[-.209,.079],[.012,.081],[.206,.078],[.216,.07]],'cotton',white,15,[0,.021,.513,.977,1])
      for(const s of [-1,1])m.disk(.216*s+(s<0?-.001:0),.07,'spiral',white,15,s)
    }
  })
  for(const s of [-1,1]){
    const x=s*.143
    if(far){
      m.web(x,.027,[[0,.164],[.166,.164],[.29,.05],[.32,-.017],[.29,-.098],[.16,-.163],[0,-.163]],0xb57945,true)
      continue
    }
    const path=s<0?[[0,.127],[.022,.146],[.077,.149],[.144,.151],[.164,.144]]:
      [[0,.117],[.026,.137],[.077,.152],[.096,.153],[.158,.128]]
    for(let i=0;i<=7;i++){
      const a=.28+i*.409
      path.push([y+.085*sin(a),z-.004*s+.085*cos(a)])
    }
    if(s<0)path.push([.157,-.13],[.098,-.148],[.06,-.146],[.012,-.134],[0,-.117])
    else path.push([.152,-.146],[.093,-.145],[.024,-.141],[0,-.123])
    m.web(x,.027,path,0xb57945,true,.004)
    m.box(x,.093,.154,.034,.037,.014,leather,'metal','clasp')
  }
  m.at(.006,.181,.091,-1.17,-.039,-.02,()=>m.box(0,0,0,.183,.083,.009,0xdecd9f,'matte','linen'))
}


function pack(m,far){
  const tarp=.621
  if(far){
    m.box(0,.254,0,.398,.508,.234,leaf,'ripstop')
    m.box(0,.152,.139,.334,.238,.126,leaf,'ripstop','pocket')
    m.box(0,.44,.044,.425,.222,.269,leaf,'ripstop','hood')
    for(const s of [-1,1]){
      m.box(.207*s,.171,.009,.114,.212,.176,leaf,'ripstop')
      m.box(.128*s,.378,.182,.031,.228,.02,trim,'strap')
      m.web(s*.125,.037,[[.087,.206],[.297,.206],[.506,.182],[.604,.083],[.719,.031],[.719,-.073],[.622,-.125],[.34,-.185],[.104,-.172]],0x78623d)
      m.at(.226*s,.242,.006,0,0,-s*.184,()=>m.can(0,.148,.05,'ripstop',s===1?trim:steel,5,'ripstop',false))
    }
    m.at(0,tarp,-.02,0,0,-TAU/4,()=>m.can(-.25,.5,.09,'roll',white,8,'spiral'))
    return
  }
  m.satchel(.413,.55,.263,leaf,'ripstop',null,null,[
    [0,.77,.69,.56],[.051,.948,.916,.82],[.17,1,.994],[.39,.99,.96,.87],
    [.54,.973,1,1,.019,-.043],[.58,.968,.977,.85,-.011],[.79,.99,.965],[.954,.88,.89,.79],[1,.77,.71]
  ],.023)
  m.at(0,.013,0,0,0,0,()=>m.satchel(.419,.068,.275,leather,'ripstop',null,null,fold))
  m.at(0,.317,.048,-.036,0,.013,()=>m.satchel(.429,.24,.279,leaf,'ripstop','hood',null,[
    [0,.68,.72,.64],[.069,.898,.95],[.218,.964,1],[.53,1,.986],[.86,.935,.94],[1,.754,.78,.77]
  ],.026))
  m.at(.009,.064,.132,-.037,0,0,()=>m.satchel(.347,.241,.165,leaf,'ripstop','pocket',null,cushion,.02))
  // Rolled rainfly and a short grab loop above the harness.
  m.at(0,tarp,-.02,0,.039,-TAU/4+.021,()=>{
    m.shell([[-.25,.073,.7],[-.24,.09],[-.126,.084,.76],[.014,.094],[.128,.084,.76],[.233,.09],[.248,.075,.74]],'roll',white,14)
    m.disk(-.25,.073,'spiral',0xd5882c,14,-1)
    m.disk(.248,.075,'spiral',0xd5882c,14,1)
  })
  m.at(0,.537,-.116,.018,0,-TAU/4,()=>{
    m.shell([[-.063,.01],[-.051,.014],[0,.013],[.051,.014],[.063,.01]],'strap',0x726145,8)
    for(const s of [-1,1])m.disk(.063*s,.01,'matte',trim,8,s)
  })
  // A chest strap spans the padded back.
  m.at(0,.285,-.226,0,Math.PI,.061,()=>{
    m.box(0,0,0,.229,.027,.009,0x747255,'strap')
    m.box(.025,0,0,.047,.038,.016,trim,'matte','clasp')
    m.box(-.069,0,0,.014,.035,.014,0xbca486,'metal')
  })
  for(const s of [-1,1]){
    // Back padding and adjustable shoulder loops.
    m.at(.067*s,.494,-.114,0,0,.343*s,()=>m.box(0,0,0,.018,.093,.024,0x755f40,'strap'))
    m.at(.087*s,.104,-.12,0,Math.PI,0,()=>m.satchel(.124,.37,.081,trim,'ripstop',null,null,fold))
    m.web(.101*s,.061,[[.517,-.093],[.47,-.168],[.355,-.218],[.19,-.213],[.105,-.18],[.055,-.106]],trim,true,.012)
    m.web(.101*s,.034,[[.093,-.177],[.194,-.218],[.34,-.222],[.412,-.198]],leaf,true)
    m.at(.101*s,.173,-.215,.292,Math.PI,0,()=>m.box(0,0,0,.058,.053,.022,leather,'matte','clasp'))
    m.at(.21*s,.055,.002,0,s*1.21,0,()=>{
      m.satchel(.184,.226,.122,leaf,'ripstop','side',null,cushion,.018)
    })
    // Tensioned webbing follows the bulging front pocket and the rolled fly.
    const path=[[.026,.105],[.061,.162],[.089,.202],[.21,.206],[.287,.195],[.322,.158],[.363,.182],[.414,.187],[.521,.178],[.571,.104]]
    for(let i=0;i<=8;i++){
      const a=i*.42
      path.push([tarp+.095*sin(a),-.021+.095*cos(a)])
    }
    path.push([.497,-.121],[.455,-.123])
    m.web(s*.125,.039,path,0x313729,true,.005)
    m.web(s*.125,.015,offset(path,.0024),0xc89246)
    for(const y of [.174,.371,.513]){
      m.at(s*.125,y,y===.174?.211:y===.371?.188:.181,y===.513?-.251:0,0,0,()=>{
        m.box(0,0,0,.046,.055,.021,charcoal,'matte','clasp')
      })
    }
    m.at(s*.125,.341,.193,-.154,0,.16*s,()=>{
      m.web(0,.026,[[.01,0],[-.01,.007],[-.078,.003]],trim,true)
      m.web(0,.01,[[.01,.003],[-.01,.01],[-.078,.006]],0xc89246)
    })
    // Short side compression bands.
    m.at(.165*s,.35,-.031,0,s*TAU/4,TAU/4,()=>{
      m.web(0,.032,[[-.092,.033],[-.058,.047],[.084,.052],[.12,.026]],trim,true)
    })
  }
  // A refillable flask in the left mesh pocket.
  m.at(-.211,.245,-.009,0,0,.115,()=>{
    m.shell([[0,.049],[.077,.055],[.105,.048],[.12,.028]],'polish',0x8db2b4,13)
    m.can(.114,.038,.036,'strap',charcoal,12,'matte',false)
    m.disk(.154,.026,'matte',0x5f6564,12)
  })
  m.at(.209,.307,.019,0,-.4,-.26,()=>{
    m.shell([[-.068,.055],[.085,.055],[.116,.044]],'ripstop',trim,10)
    m.disk(.116,.044,'spiral',0xaaba73,10)
    m.shell([[.039,.057],[.07,.057]],'strap',0xba6f2f,10)
  })
  for(const [x,y,z] of [[-.084,.496,.18],[.08,.239,.208]]){
    m.at(x,y,z,-.163,0,x>0?-.29:.218,()=>{
      m.box(0,0,0,.019,.014,.014,steel,'metal')
      m.box(0,-.014,.003,.011,.03,.009,brass,'metal')
      m.box(0,-.036,.003,.017,.036,.01,0xed9623,'strap')
    })
  }
  m.at(.208,.461,.074,.063,1.037,-.226,()=>{
    m.web(0,.027,[[-.015,.019],[.062,.006],[.076,-.026]],trim,true)
    m.at(0,-.022,.022,TAU/4,0,0,()=>{
      m.shell([[-.005,.037],[.005,.037]],'polish',0xef7f26,12)
      m.shell([[.005,.029],[-.005,.029]],'matte',0x9a5527,12)
      for(const s of [-1,1])m.disk(.005*s,.037,'metal',0xf78c27,12,s,.029)
      m.box(.032,0,0,.014,.015,.041,steel,'metal')
    })
  })
}

export function fieldKit(){
  const material=new T.MeshLambertMaterial({map:atlas(),vertexColors:true})
  const models={}
  for (const [type,build] of Object.entries({food,battery,scrap,cloth,medicine,pack})){
    const hi=builder(),lo=builder()
    build(hi,false);build(lo,true)
    const geo=hi.finish(),far=lo.finish()
    const size=geo.boundingBox.getSize(new T.Vector3())
    models[type]={geo,far,width:size.x,height:size.y,depth:size.z}
  }
  return {material,models}
}
