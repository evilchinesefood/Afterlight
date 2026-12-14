// Route 08 and Northline Freight. One hand-authored sheet for both fleets.
// Each elevation has its own projection, shared by all three mesh tiers.
import {cells,N} from '../../src/transit-layout.js'
const {PI,cos,sin,max,min}=Math
const TAU=PI*2
export function draw(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=N
  const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  let seed=87113
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const teal='#156461',deep='#093635',paper='#eae2c9',gold='#ee9b21',ink='#111518'
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const disk=(x,y,a,c)=>{g.beginPath();g.arc(x,y,a,0,TAU);g.fillStyle=c;g.fill()}
  function panel(x,y,w,h,c,a=3){
    g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,a);g.fill()
  }
  function path(c,pts,width=0){
    g.beginPath()
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])
    if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke()}
    else{g.closePath();g.fillStyle=c;g.fill()}
  }
  function label(s,x,y,size,c=paper,w=600,align='center',style='900',family='Arial,sans-serif'){
    g.textAlign=align;g.font=style+' '+size+'px '+family
    g.fillStyle=c;g.fillText(s,x,y,w)
  }
  function grad(y,h,colors){
    const a=g.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c))
    return a
  }
  // UVs are inset by pad texels to guard each region against mip bleed.
  function tile(name,fn){
    const [x,y,w,h]=cells[name]
    g.save();g.translate(x,y)
    g.beginPath();g.rect(0,0,w,h);g.clip()
    rect(0,0,w,h,'#848178')
    fn(w,h)
    g.restore()
  }
  function seam(x,y,h,step=0){
    rect(x-1,y,4,h,'#2e231b45');rect(x,y,1.4,h,'#211a16a1');rect(x+2,y,1,h,'#fff8cc85')
    if(step)for(let i=5;i<h;i+=step)bolt(x-4,y+i,1.7)
  }
  function bolt(x,y,q){
    disk(x,y+1,q*1.55,'#0b0d0c77');disk(x,y,q,'#88867b');disk(x-.3*q,y-.3*q,q*.6,'#eeeedd')
  }
  function slot(x,y,w,h,n){
    const d=h/n
    rect(x,y,w,h,'#20201f')
    for(let i=0;i<n;i++){
      const t=y+i*d
      rect(x,t,w,d*.54,grad(t,d*.54,['#090e11','#252623','#808174']))
      rect(x,t+1,w,1,'#dbdacc74')
    }
  }
  function wear(w,h,power=1){
    const height=h*.25*power
    rect(0,0,w,h*.25,grad(0,h*.25,['#281b1373','#281b132b','#281b1300']))
    rect(0,h-height,w,height,grad(h-height,height,['#4a261200','#60422758','#301f17b0']))
    for(let i=0;i<w*.17;i++){
      const width=r()**3*17+.4,tall=r()**2*h,x=r()*w
      rect(x,0,width,tall,'#39200917')
      rect(x,h-r()**2*height,width*.59,height,'#29130f36')
      if(i%5===0){
        const y=r()<.5?9:h*.7+r()*h*.26,q=3+14*r()
        rect(x,y,1+5*r(),h*.18*r(),'#943e1b53')
        for(let j=0;j<24;j++){
          const t=r()*q
          rect(x+r()*q-q/2,y+t*r(),1+r()*4,.5+3*r(),j%3?'#6b260a72':'#24130f9a')
        }
      }
    }
    for(let i=0;i<w*3.5;i++){
      const x=r()*w,y=h*(.45+r()*.55)
      rect(x,y,1+r()**7*17,.3+r()**4*4,i%4?'#2d150f4d':'#f4dcc368')
    }
    for(let i=0;i<w/64;i++){
      const x=r()*w,y=h*(.58+r()*.42),l=r()**3*w*.29
      for(let j=0;j<18;j++)rect(x+r()*l,y+r()*6,1+l*.23*r(),.45+1.55*r(),j%3?'#34281f60':'#fffce984')
    }
  }
  function crack(x,y,len,count=13){
    const branches=[]
    for(let i=0;i<count;i++){
      const ray=TAU*(i+.5*r())/count,n=3+Math.floor(r()*6),a=len*(.18+r()*.82)
      let u=x,v=y
      const pts=[x,y]
      for(let j=1;j<=n;j++){
        const t=ray+(r()-.5)*.89
        u+=cos(t)*a/n;v+=sin(t)*a/n
        pts.push(u,v)
        if(j===3&&r()<.75)path('#e4ffff71',[u,v,u+cos(t+.71)*a*.31,v+sin(t+.71)*a*.31],.87)
      }
      path('#041013aa',pts,2.2);path('#d5eeeeca',pts,.95)
      const last=branches.at(-1)
      if(last)for(let j=1;j<=2;j++)if(r()<.73)
        path('#e2fffda0',[pts[j*2],pts[j*2+1],last[j*2],last[j*2+1]],.8)
      branches.push(pts)
    }
    for(let i=0;i<50;i++)rect(x+19*(r()-.5),y+17*(r()-.5),.3+2*r(),.3+2*r(),'#e4f8f597')
  }
  // One continuous reflection across the row of bus windows. Broad silhouettes
  // and a few telephone lines suggest the roadside through the salt haze.
  function panorama(){
    const horizon=document.createElement('canvas')
    horizon.width=2048;horizon.height=384
    const f=horizon.getContext('2d')
    const sky=f.createLinearGradient(0,0,0,384)
    for(const [a,c] of [[0,'#172832'],[.24,'#57747e'],[.46,'#a9bfbc'],[.57,'#c7c4ae'],[.64,'#5c665f'],[.78,'#494542'],[1,'#102126']])sky.addColorStop(a,c)
    f.fillStyle=sky;f.fillRect(0,0,2048,384)
    const sun=f.createRadialGradient(747,181,10,750,164,336)
    sun.addColorStop(0,'#fff2c17c');sun.addColorStop(1,'#fffdeb00')
    f.fillStyle=sun;f.fillRect(0,0,2048,384)
    for(let i=0;i<240;i++){
      const x=r()*2048,y=r()*144+54
      f.fillStyle=i%2?'#ddd9bd21':'#949e9914';f.fillRect(x,y,30+r()*140,.3+r()*4)
    }
    function pine(x,y,h,c){
      f.fillStyle=c
      const a=h*.16
      f.fillRect(x-h*.009,y-h,h*.018,h)
      f.beginPath();f.moveTo(x,y-h)
      for(const s of [1,-1]){
        for(let j=0;j<=32;j++){
          const t=s===1?j/32:1-j/32
          f.lineTo(x+s*(.59+r()*.73)*t*a,y-h+t*h*.84+(j%2?r()*h*.076:0))
          if(j%2)f.lineTo(x+s*t*a*.27,y-h+t*h*.75)
        }
      }
      f.closePath();f.fill()
    }
    for(let j=0;j<3;j++){
      const c=['#82918a','#485e60','#243539'][j]
      f.fillStyle=c
      for(let x=-40;x<2116;x+=1+r()*13){
        const y=184+j*26+11*sin(x*.024)+22*sin(x*.0065+j*.49)
        f.fillRect(x,y,29,284-y)
        if(r()>(j===2?.83:.58))pine(x,y+5,21+r()**3*(36+32*j),c)
      }
    }
    for(const x of [235,524,1706]){
      f.fillStyle='#102029ac'
      f.fillRect(x,168,97,110);f.fillRect(x-5,163,106,6);f.fillRect(x+17,148,16,21)
      for(let j=0;j<12;j++){
        f.fillStyle=j%4?'#66727067':'#20262c'
        f.fillRect(x+11+21*(j%4),181+23*Math.floor(j/4),11,16)
      }
    }
    for(let x=122;x<2250;x+=613){
      f.fillStyle='#182122';f.strokeStyle='#182122'
      f.fillRect(x,85,6,192);f.fillRect(x-21,98,46,5);f.fillRect(x-21,113,46,4)
      for(let j=0;j<=2;j++){
        f.beginPath();f.moveTo(x,94+j*8);f.quadraticCurveTo(x-337,155+j*8,x-613,94+j*8);f.stroke()
      }
    }
    return horizon
  }
  const horizon=panorama()
  function glass(x,y,w,h,broken=0,offset=0){
    panel(x-2,y-2,w+4,h+5,'#828683',8)
    panel(x-1,y-1,w+2,h+2,'#080e0f',7)
    panel(x+3,y+3,w-6,h-6,'#354145',6)
    g.save()
    g.beginPath();g.roundRect(x+6,y+6,w-12,h-12,5);g.clip()
    g.translate(x,y)
    const crop=x>0?(x*1.22+69+offset)%2018:260
    g.drawImage(horizon,crop,0,min(2048-crop,w*1.22),384,0,0,w,h)
    rect(0,0,w,h,grad(0,h,['#10192039','#16324333','#3233335e','#2326298a','#0c1c22d3']))
    for(let i=0;i<5;i++)rect(r()*w,h*(.41+r()*.12),w*r(),.5+r()*2,'#e6ecd53a')
    for(let i=w*.095;i<w;i+=w*.57){
      const level=h*(.66+r()*.12)
      panel(i-3,level,w*.34,h,'#11151996',9)
      panel(i,level+4,w*.29,h,'#1820268a',7)
    }
    rect(w*.25,0,2,h,'#e6c68934')
    rect(w*.25-2,0,2,h,'#23333298')
    path('#c3dbd81d',[0,h,0,.57*h,w*.52,0,w*.95,0])
    path('#d1fff710',[w*.27,h,w,h*.18,w,h*.28,w*.39,h])
    rect(0,0,w,h*.16,grad(0,h*.16,['#09111bba','#0d181c00']))
    rect(0,h*.92,w,.08*h,grad(h*.92,h*.08,['#30838b00','#b9d0be40']))
    for(let i=0;i<55;i++)rect(w*r(),0,r()*5,r()*h,'#06070a18')
    // The seal holds dark mildew. Hairline rain trails catch the pale sky.
    const z=seed
    for(let i=0;i<w*.16;i++){
      const dx=9+r()*(w-18),dy=8+r()**2*h*.71,l=r()**2*h*.27
      path('#bfd3cd35',[dx,dy,dx+.31,dy+l*.34,dx-.81,dy+l],.65)
      disk(dx-.7,dy+l,.6+r(),i%3?'#d8e6dc30':'#15222257')
    }
    for(let i=0;i<w*.59;i++){
      const dx=7+r()*(w-14),dy=h-7-r()**2*16
      rect(dx,dy,2+r()*4,.8+r()*3,i%3?'#2a311d88':'#79704662')
      rect(dx,7+r()**4*23,.7+r()*3,1+r()*2,i%3?'#0c0a0d76':'#78785648')
    }
    seed=z
    if(broken===1)crack(w*.36,h*.55,min(h,w)*.82)
    if(broken===2){
      // The torn film outlines the missing safety glass in shallow perspective.
      const pts=[]
      for(let i=0;i<36;i++){
        const a=TAU*i/36,s=.37+.19*r()
        pts.push(w*(.46+s*cos(a)),h*(.46+s*sin(a)))
      }
      path('#090f11',pts);path('#b2d4cd',pts,2.1)
      g.beginPath();for(let j=0;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1]);g.clip()
      rect(w*.6,0,7,h,'#594525');rect(w*.6+1,0,2,h,'#907344')
      panel(-20,h*.61,w*.61,h,'#323c3e',11);panel(-22,h*.634,w*.61,h,'#142027',10)
      rect(0,h*.22,w,6,'#181c1d')
    }
    g.restore()
  }
  function emblem(x,y,R){
    g.save();g.translate(x,y);g.scale(R/50,R/50)
    disk(0,0,50,deep);disk(0,0,46,paper);disk(0,0,42,teal)
    disk(11,-14,13,gold)
    path(paper,[-41,6,-9,-29,9,-7,18,-14,39,5,34,11,15,0,4,3,-10,-15,-32,10])
    for(const [a,b] of [[11,36],[19,30],[27,23]])rect(-b,a,2*b,4,paper)
    g.restore()
  }
  function marquee(x,y,w,h,s){
    panel(x-3,y-3,w+6,h+6,'#54524d',6)
    panel(x,y,w,h,'#091112',5)
    label(s,x+w/2,y+h*.79,h*.75,'#ffc05b',w*.93,'center','bold','monospace')
    for(let j=1;j<h;j+=3.5)rect(x,y+j,w,1,'#19130de0')
    for(let j=1;j<w;j+=3)rect(x+j,y,1,h,'#19130d92')
    rect(x,y,w,h*.5,grad(y,h*.5,['#62727a55','#6a726800']))
  }
  function door(x,w,front){
    panel(x-4,36,w+8,403,'#34322e',5)
    rect(x,39,w,397,'#111719')
    for(let j=0;j<2;j++){
      const u=x+j*w/2
      glass(u+4,46,w*.5-8,212)
      glass(u+4,274,w*.5-8,116)
      rect(u+7,398,w*.5-14,23,'#414947')
      rect(u+7,424,w*.5-14,5,gold)
      rect(u+23,177,3,70,'#cea5549e')
    }
    label(front?'ENTRY':'EXIT',x+w*.25,271,14,paper,w*.39);label('PUSH',x+w*.75,271,14,paper,w*.39)
  }
  function busSide(right){
    rect(0,0,1536,448,grad(0,448,['#d6d2c7','#fbf9e1','#d7d2c1']))
    rect(0,0,1536,11,teal)
    rect(0,17,1536,5,gold)
    rect(0,387,1536,61,deep);rect(0,312,1536,75,teal)
    rect(0,373,1536,10,gold)
    const l=right?1:-1,a=right?0:1536
    g.save();g.translate(a,0);g.scale(l,1)
    path(teal,[0,242,180,255,426,373,642,410,0,408])
    path(gold,[0,265,199,265,408,364,277,318,0,290])
    rect(0,33,1536,210,ink)
    g.restore()
    for(let x=19;x<1536;x+=151.5){
      seam(x,244,155,29)
      rect(x+128,284,15,7,'#292e2b');rect(x+129,285,12,2,'#beb8a7')
    }
    for(const x of [0,1531])rect(x,0,5,448,'#555452')
    for(const y of [27,244,307,390,433]){
      rect(0,y,1536,3,'#222724c4');rect(0,y+3,1536,2,'#f4ebc98c')
    }
    const bounds=right?[4,157,310,463,662,824,986,1148,1305,1333]:[4,181,354,528,702,876,1050,1224,1397,1532]
    for(let i=1;i<bounds.length;i++){
      const x=bounds[i-1],w=bounds[i]-x
      if(w<50||right&&i===4)continue
      glass(x+4,39,w-8,198,right?i===3?2:i===7?1:0:i===2?2:i===6?1:0)
      rect(x+4,90,w-8,7,'#101517');rect(x+5,91,w-10,1,'#899da0')
      rect(x+w*.56,43,5,50,'#11191d')
      if(i%3===0){
        rect(x+10,209,67,19,'#fcf0dfdc')
        rect(x+10,209,67,9,'#983720')
        label('EMERGENCY',x+43,217,8,'#fff2c2',56)
        label('PULL   TO   OPEN',x+43,226,7,'#232c33',56)
      }else panel(x+10,218,29,7,'#e8e5d1a6')
    }
    const rear=right?13:1363
    slot(rear,301,158,72,11)
    rect(rear,394,164,26,'#242c2d')
    slot(rear+3,397,158,20,4)
    label('427',rear+80,287,32,deep,100)
    const cx=right?928:717
    panel(cx-210,249,419,118,teal,13)
    rect(cx-207,255,412,107,paper)
    emblem(cx-148,308,48)
    label('GREYHAVEN',cx+46,316,57,deep,267,'center','italic 900')
    label('C O U N T Y    T R A N S I T',cx+46,346,20,deep,258)
    if(right){
      door(465,190,false);door(1322,207,true)
      marquee(1154,51,145,34,'08  EVAC')
    }else{
      panel(190,251,200,38,deep)
      label('R T   0 8    /    E X I T   1 4',290,277,19,'#ffe7ac',180)
    }
    const x=right?1185:150
    rect(x,18,69,11,'#58534b');rect(x+2,20,65,7,'#e2a14a')
    wear(1536,448)
  }

  tile('right',()=>busSide(true))
  tile('left',()=>busSide(false))
  function redLens(x,y,w,h,orange=false){
    const a=orange?['#8c3e10','#fda62c','#fdd772','#ab5314']:['#6c120d','#d92917','#fc6754','#81091a']
    panel(x,y,w,h,ink,5);panel(x+3,y+3,w-6,h-6,grad(y,h,a),4)
    for(let j=6;j<w-5;j+=5)rect(x+j,y+4,2,h-9,'#350e0841')
    for(let j=5;j<h-5;j+=5)rect(x+5,y+j,w-9,1,'#fff9bf59')
  }
  function light(x,y,w,h){
    panel(x,y,w,h,'#070d0e',5)
    panel(x+3,y+3,w-6,h-6,grad(y,h,['#38362c','#d5d8c4','#a3896a','#fcf5c4','#ada994']),4)
    for(let i=6;i<w-6;i+=4)rect(x+i,y+4,2,h-8,'#44372655')
    rect(x+6,y+h*.37,w-12,5,'#fffee480')
  }
  function plate(x,y,w,h,id){
    g.save();g.translate(x,y);g.scale(w/384,h/160)
    rect(0,0,384,160,paper);rect(4,4,376,152,'#395861');rect(8,8,368,144,paper)
    path('#82a4a98c',[13,114,95,63,112,73,191,33,266,78,304,67,363,107,363,132,13,132])
    label('GREYHAVEN',192,37,27,'#26454c')
    label(id,192,119,85,'#274247',338,'center','bold','monospace')
    label('CEDAR FALLS',192,148,16,teal)
    bolt(47,23,6);bolt(338,23,6)
    g.restore()
  }
  for(const face of ['nose','tail'])tile(face,(w,h)=>{
    const front=face==='nose'
    rect(0,0,w,h,grad(0,h,['#bbb9a9','#fffce3','#d2c7b0']))
    rect(0,395,w,139,teal)
    rect(0,486,w,12,gold)
    rect(0,499,w,77,deep)
    rect(0,529,w,47,grad(529,47,['#484944','#181916','#090a0a']))
    if(front){
      panel(3,14,506,331,'#13191c',13)
      marquee(24,20,464,67,'08 EVACUATION')
      glass(7,95,247,235)
      glass(258,95,247,235,1)
      rect(6,333,500,9,'#0b1014')
      label('427',65,391,44,deep,91,'center','italic bold')
      emblem(256,394,44)
      label('Greyhaven',418,387,26,deep,137,'center','italic 900')
      slot(152,447,208,34,5)
      for(const x of [11,368]){
        panel(x,417,133,65,'#1c272a')
        light(x+5,423,53,47);light(x+60,423,49,47)
        redLens(x+109,423,22,47,true)
      }
    }else{
      rect(0,0,w,32,teal)
      panel(25,42,462,234,'#202328',14)
      glass(34,50,444,211,1,450)
      marquee(357,59,106,54,'08')
      label('EMERGENCY EXIT',256,249,15,'#dddda7',162)
      label('GREYHAVEN    TRANSIT',201,315,29,deep,339)
      label('427',441,315,39,deep,82)
      slot(97,346,318,116,14)
      for(const x of [12,439]){
        panel(x-3,343,67,166,ink)
        for(let i=0;i<3;i++)redLens(x,348+51*i,61,50,i===0)
      }
    }
    for(const x of [6,493])for(let i=0;i<5;i++)bolt(x+4,i*42+359,2.5)
    wear(w,h,1.3)
  })
  function mount(x,y,u){
    g.save();g.translate(x,y);g.scale(u,u)
    disk(0,0,70,'#e67b2c')
    path('#12393e',[-114,57,-53,-19,-32,0,0,-43,76,59])
    path('#eee4cf',[-60,34,-3,-38,48,20,13,-2,15,8,-8,-9,-26,19,-28,11])
    path('#507779',[-27,46,12,19,70,-4,119,58,32,60])
    path('#f1dfc9',[20,53,67,3,95,32,71,23,66,32,62,21])
    for(let i=0;i<11;i++){
      const x=-98+15*i,y=35+6*sin(i*2)
      for(let j=0;j<3;j++)path('#132f30',[x-7-j*2,y+7+j*8,x,y-9+j*6,x+7+j*2,y+7+j*8])
    }
    g.restore()
  }
  tile('cargo',(w,h)=>{
    rect(0,0,w,h,grad(0,h,['#a59e91','#e0d9c8','#f0ead5','#cebfaa']))
    rect(0,245,w,h,teal);rect(0,249,w,10,'#e77a23')
    rect(0,336,w,h,'#184649')
    mount(166,192,1.18)
    label('NORTHLINE',632,234,131,'#123c43',635,'center','italic 900')
    label('F R E I G H T',447,308,45,paper,252,'center','italic bold')
    label('GREYHAVEN',832,304,31,paper,244,'center','bold')
    label('COLD STORAGE     /     SINCE 1968',708,329,17,'#ccd7bf',471)
    for(let x=0;x<w;x+=18){
      rect(x,0,3,h,'#0c111436');rect(x+3,0,1,h,'#0c111446')
      rect(x+5,0,3,h,'#faf7c83c')
    }
    for(const x of [8,w-16,252,504,756]){
      rect(x-4,0,13,h,'#19151139');rect(x-1,0,7,h,'#c0beab69')
      seam(x+4,0,h,22)
    }
    for(const y of [0,411]){
      rect(0,y,w,37,grad(y,37,['#4b4e4b','#a5a497','#605f56','#363837']))
      for(let i=3;i<w;i+=22)bolt(i,y+6,2)
    }
    for(let x=17;x<w-42;x+=92){rect(x,426,41,10,'#be341d');rect(x+42,426,39,10,'#e8dfc2')}
    label('NL 037',904,392,38,'#c4b89b',125,'center','bold','monospace')
    // A long scrape through the freight box with exposed zinc and rusty edges.
    for(let i=0;i<260;i++){
      const x=21+r()*507,y=345-x*.089+(r()-.5)*43*r()
      rect(x,y,(1-x/605)*49*r(),.6+4*r(),['#f1dfbf8e','#0b0808a7','#52270bce','#aea89dab'][i%4])
    }
    wear(w,h,1.17)
  })
  tile('roll',(w,h)=>{
    rect(0,0,w,h,'#b6afa1')
    rect(0,0,w,64,teal);rect(0,284,w,104,deep)
    mount(260,156,.87)
    label('NORTHLINE',256,273,66,'#142f34',413,'center','italic 900')
    label('F R E I G H T',256,320,31,paper)
    label('UNIT   037',424,44,19,paper,128)
    for(let y=1;y<h;y+=32){
      rect(0,y,w,2,'#21190fbc');rect(0,y+3,w,1,'#f5e8cd')
      rect(0,y+4,w,6,'#2218092a')
    }
    for(const x of [30,464]){
      rect(x,0,12,h,'#d2d1c5')
      for(let y=18;y<h;y+=64)bolt(x+6,y,3)
    }
    rect(0,408,w,40,'#494840')
    for(let x=23;x<475;x+=113){rect(x,419,53,19,'#c02d16');rect(x+53,419,53,19,'#fff1c8')}
    wear(w,h,2)
  })
  for(const k of ['cab','door'])tile(k,(w,h)=>{
    // Neutral zinc is painted through the crew cab's vertex color. The window
    // and trim are isolated from the replaceable part of the livery.
    rect(0,0,w,h,grad(0,544,['#d4d6d2','#fefffe','#f5f0ee','#e0dcdf','#b0a9a6']))
    rect(0,457,w,87,'#262726')
    rect(0,493,w,12,'#655f58')
    rect(0,44,w,232,'#1c2527')
    if(k==='cab'){
      glass(8,51,496,219,1,710)
      rect(105,283,302,8,'#302b25')
      for(const x of [21,471]){
        seam(x,291,163)
        for(let i=0;i<5;i++)bolt(x+7,307+i*33,1.9)
      }
    }else{
      glass(13,55,486,211,0,1227)
      panel(387,61,10,205,'#272e30')
      for(const x of [18,487])seam(x,265,196,20)
      for(let x=46;x<w-29;x+=27)bolt(x,427,2)
      // Angled scrapes from brushing a guardrail.
      for(let i=0;i<74;i++){
        const x=r()*201,y=416-x*.19+(r()-.5)*20*r()
        rect(x,y,5+r()**2*79,r()*4+.4,i%2?'#3a302991':'#a65c308f')
      }
    }
    wear(w,h,1.28)
  })
  tile('rim',(w,h)=>{
    const cx=192
    for(const [d,c] of [[192,'#1b1b1a'],[169,'#282626'],[161,'#151717'],[158,'#262626'],[151,'#242528'],[130,'#343332'],[126,'#141614'],[117,'#686351'],[113,'#b9b2a0'],[109,'#61584b'],[104,'#4d4c45'],[90,'#8f8d85']])disk(cx,cx,d,c)
    g.save();g.translate(cx,cx)
    for(let i=0;i<64;i++){
      g.rotate(TAU/64);rect(-2,-183,5,15,'#02020164');rect(-1,-132,2,6,'#bca5895b')
    }
    for(let i=0;i<10;i++){
      g.rotate(TAU/10)
      disk(0,85,15,'#c9bd9a');disk(.5,87,14,'#141818');disk(.5,85,11,'#090c0d')
      disk(0,53,10,'#32261a');disk(0,53,7,'#897954');disk(0,51,5,'#ada693')
    }
    for(const name of ['PACIFIC','RADIAL']){
      g.rotate(PI)
      for(const c of name){
        g.rotate(.175);label(c,0,-137,24,'#514b41',20)
      }
    }
    g.restore()
    disk(cx,cx,42,'#423d37');disk(cx,cx,36,'#7c7b69');disk(cx,cx,30,'#4e4c40')
    for(let i=0;i<1700;i++)rect(w*r(),h*r(),1+r()*6,1+r()*2,i%4?'#2d1b144a':'#e7dfb939')
  })
  tile('tread',(w,h)=>{
    rect(0,0,w,h,'#191816')
    for(let i=0;i<5;i++)for(let j=-1;j<18;j++){
      const x=i*27,y=j*24
      path('#33322f',[x,y+2,x+24,y+9,x+24,y+25,x,y+18])
      path('#141413',[x,y,x+24,y+7],3)
    }
  })
  tile('vent',(w,h)=>slot(0,0,w,h,12))
  tile('fan',(w,h)=>{
    rect(0,0,w,h,'#626760')
    for(const x of [134,378]){
      disk(x,192,121,'#1b1e1c')
      g.save();g.translate(x,192)
      for(let i=0;i<8;i++){
        g.rotate(PI/4);path('#585c57',[0,0,20,107,-38,93,-25,50])
      }
      disk(0,0,29,'#9f9c85');disk(0,0,23,'#616256')
      g.restore()
    }
    for(let y=0;y<h;y+=11){rect(0,y,w,4,'#30302d');rect(0,y+4,w,1,'#c6c2aa')}
    wear(w,h,.53)
  })
  tile('grill',(w,h)=>{
    slot(0,0,w,h,11)
    for(let i=11;i<w;i+=42)rect(i,1,3,h,'#302e2d')
  })
  tile('plate',(w,h)=>plate(0,0,w,h,'GH  0427'))
  tile('truckTag',(w,h)=>plate(0,0,w,h,'NL  2037'))
  tile('logo',(w,h)=>{
    rect(0,0,w,h,'#f1e8cc');rect(7,7,w-14,h-14,'#d5cfbb');rect(9,9,w-18,h-18,'#f1e8cc')
    mount(128,46,.46)
    label('NORTHLINE',128,114,37,deep,218,'center','italic 900')
    label('FREIGHT    /    UNIT 037',128,137,16,deep,199)
    wear(w,h,.31)
  })
  tile('metal',(w,h)=>{
    rect(0,0,w,h,grad(0,h,['#dadbd7','#fcf4d6','#bdbcb3','#f9f8da','#93908f']))
    for(let i=0;i<1800;i++)rect(r()*w,r()*h,r()*34,1,'#56361732')
  })
  tile('paint',(w,h)=>{
    rect(0,0,w,h,grad(0,h,['#f3eadd','#fffaf0','#d5d5cd']))
    for(let i=0;i<1300;i++)rect(r()*w,r()*h,1+r()**5*15,.8+2*r(),i%3?'#59443245':'#2d17081f')
  })
  tile('lens',(w,h)=>light(0,0,w,h))
  tile('rear',(w,h)=>redLens(0,0,w,h))
  tile('mirror',(w,h)=>glass(-1,-1,w+2,h+2,1))
  tile('roof',(w,h)=>{
    rect(0,0,w,h,'#dcd5c6')
    for(let i=1;i<h;i+=17){
      rect(0,i,w,3,'#4b483d59');rect(0,i+3,w,1,paper)
    }
    wear(w,h,.4)
  })
  tile('tape',(w,h)=>{
    rect(0,0,w,h,'#dfd6ba')
    for(let x=-20;x<w+20;x+=18)path('#b83012',[x,0,x+9,0,x+23,h,x+14,h])
    wear(w,h)
  })
  // Road salt peels paint around the wheel houses and leaves rusty blooms
  // where the panel folds inward. Use a second pass to keep the seed stable.
  function corrosion(name,arcs,lower){
    const [x,y,w,h]=cells[name]
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
    g.globalAlpha=.82
    for(const [u,v,d] of arcs){
      for(let i=0;i<1150;i++){
        const a=r()*PI,t=d+r()**1.8*d*.49
        const cx=u+cos(a)*t,cy=v-sin(a)*t
        rect(cx,cy,r()**2*6+.4,r()**3*6+.5,['#221b1369','#73604772','#75371491','#d3ae7c62'][i%4])
      }
    }
    for(let i=0;i<w*1.5;i++){
      const cx=w*r(),cy=lower-17*r()**2
      rect(cx,cy,r()*5,1+r()*5,i%3?'#2a211860':'#9e7f5746')
    }
    for(let i=0;i<w*.025;i++){
      const cx=w*r(),cy=lower-12*r()
      const q=r()*24
      for(let j=0;j<49;j++){
        const u=r()*q,v=(r()-.5)*(q-u)*.41
        rect(cx+u,cy+v,1+r()**3*10,r()*2+.6,['#ad6033a7','#3a1c0d81','#68503aa9','#e3b38176'][j%4])
      }
      rect(cx+q*.31,cy,2+r()*4,r()*37,'#6c301782')
    }
    g.restore()
  }
  for(const k of ['left','right'])corrosion(k,[[303,412,87],[1232,412,87]],393)
  corrosion('cargo',[],417)
  corrosion('door',[[256,505,115]],463)
  corrosion('tail',[],484)
  corrosion('nose',[],509)
  // A faded hand dragged across the inside of the boarding door.
  function smear(x,y,a,color){
    g.save();g.translate(x,y);g.rotate(a)
    g.fillStyle=color
    g.beginPath();g.ellipse(0,0,7,8,.2,0,TAU);g.fill()
    for(let i=-2;i<2;i++){
      const u=i*3.5,v=-8+r()*2,t=v-8+r()*4
      path(color,[u+1,-4,u,v,u+i*1.1,t],2.2)
      disk(u+i*1.1,t,1.35,color)
    }
    path(color,[3,3,8,-1,11,-8],3)
    for(let i=0;i<15;i++){
      const u=r()*12-6
      path('#661f1645',[u,0,u+3,10,u+1,15+r()*24],r()*1.9)
    }
    g.restore()
  }
  smear(1474,183,.37,'#6f2418be')
  smear(1442,205,-.23,'#7a281991')
  // Fine oxidized grain and larger areas of oxidized paint.
  const grain=document.createElement('canvas')
  grain.width=grain.height=128
  const z=grain.getContext('2d'),pixels=z.createImageData(128,128)
  for(let i=0;i<pixels.data.length;i+=4){
    const v=255*r()
    pixels.data[i]=v;pixels.data[i+1]=v*.97;pixels.data[i+2]=v*.90;pixels.data[i+3]=255
  }
  z.putImageData(pixels,0,0)
  g.globalCompositeOperation='overlay'
  for(const [size,a] of [[128,.082],[512,.153],[2048,.12]]){
    g.globalAlpha=a
    for(let x=0;x<N;x+=size)for(let y=0;y<N;y+=size)g.drawImage(grain,x,y,size,size)
  }
  return canvas
}
