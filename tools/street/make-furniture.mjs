// Recreate the authored atlas offline. Usage (from the repository root)
//   node tools/street/make-furniture.mjs public/world/furniture.webp
// Requires Playwright Chromium, or set CHROME to a system Chromium binary.
// Fonts are browser system fonts. Glyphs can vary across host platforms.
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
const out=process.argv[2]||'furniture.webp'
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME})
try {
  const page=await browser.newPage()
  const uri=await page.evaluate(()=>{
      // The same sheet serves every distance, including printed text and baked
      // recesses. Coordinates are in canvas pixels, with Y down in the atlas.
      const tiles={
        front:[0,0,1024,512], side:[1024,0,512,512], lid:[1536,0,512,512],
        warning:[0,512,1024,128], warning2:[0,640,1024,128], wood:[0,768,1024,256],
        cone:[1024,512,512,512], red:[1536,512,512,512],
        back:[0,1024,768,384], iron:[0,1408,768,128],
        cap:[768,1024,256,256], coin:[768,1280,128,256], tag:[896,1280,128,256],
        press:[1024,1024,512,512], flyers:[1536,1024,512,512],
        post:[0,1536,512,512], hours:[512,1536,256,256], time:[768,1536,256,256],
        banner:[512,1792,512,128], code:[512,1920,128,128], nut:[640,1920,128,128],
        tape:[768,1920,256,128], steel:[1024,1536,512,256],
        rubber:[1024,1792,256,256], copy:[1280,1792,256,256], wear:[1536,1536,512,512]
      }
      const {sin,cos,PI}=Math
      const size=2048
      const sheet=document.createElement('canvas')
      sheet.width=sheet.height=size
      const g=sheet.getContext('2d',{willReadFrequently:true})
      let seed=284101
      const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      const ink='#252821',paper='#efe4be',honey='#ffc050',scarlet='#bd3923'
      let w,h
      g.save()
      function box(x,y,width,height,c){g.fillStyle=c;g.fillRect(x,y,width,height)}
      function tile(key,c){
        g.restore();g.save()
        const [x,y,width,height]=tiles[key]
        w=width;h=height
        g.translate(x,y)
        g.beginPath();g.rect(0,0,w,h);g.clip()
        if(c)box(0,0,w,h,c)
      }
      function gradient(stops,x=0,y=h,x0=0,y0=0){
        const f=g.createLinearGradient(x0,y0,x,y)
        stops.forEach((c,i)=>f.addColorStop(i/(stops.length-1),c))
        return f
      }
      function fill(...args){box(0,0,w,h,gradient(...args))}
      function path(c,p,s=0){
        g.beginPath()
        for(let j=0;j<p.length;j+=2)g.lineTo(p[j],p[j+1])
        if(s){g.strokeStyle=c;g.lineWidth=s;g.stroke()}
        else {g.fillStyle=c;g.closePath();g.fill()}
      }
      function disk(x,y,d,c){
        g.fillStyle=c;g.beginPath();g.arc(x,y,d,0,2*PI);g.fill()
      }
      function bolt(x,y,d=6){
        disk(x+1,y+3,d+2,'#1e110991');disk(x,y,d+1,'#322e24')
        disk(x,y,d,'#958675');disk(x-1,y-2,d*.79,'#efdfbe')
        box(x-d*.52,y-1,d*1.04,2,'#51493e')
      }
      function text(t,x,y,size,max,c=paper,font='Arial, sans-serif'){
        g.textAlign='center';g.font='900 '+size+'px '+font;g.fillStyle=c;g.fillText(t,x,y,max)
      }
      function placed(x,y,a,f,s=1){
        g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);f();g.restore()
      }
      function print(x,y,width,lines,pitch,c='#464337ba'){
        for(let j=0;j<lines;j++){
          const end=x+width*(j===lines-1?.54:1)
          for(let i=x;i<end;){
            const span=4+width*r()*.22
            box(i,y+j*pitch,Math.min(span,end-i),pitch*(.35+.2*r()),c)
            i+=span+2
          }
        }
      }
      function bars(x,y,width,height){
        for(let i=0;i<width;){
          const l=1+Math.floor(r()*4)
          box(i+x,y,l,height,ink);i+=l+1+Math.floor(r()*3)
        }
      }
      // Chipped enamel. Pool oxidation around fasteners, the bottom hem
      // and horizontal seams. Rain streaks run below, never above the chip.
      function chips(n,span,material=0){
        const dark=material===1?'#140e09a8':material===2?'#19120c94':'#512011cb'
        const edge=material===1?'#c4c0a269':material===2?'#edd5a689':'#d4853f88'
        for(let i=0;i<n;i++){
          const row=r(),x=w*r(),y=h*(i%4===1?1-row**4:i%4===2?row**3:row)
          const s=.8+span*r()**3
          if(i%6===0){
            const length=h*(.03+.43*r()**3)
            box(x,y,s*.3+1,length,material?'#0705001f':'#47230f42')
            box(x-s*.3,y,s,length*.54,'#38261519')
          }
          for(let j=0;j<4;j++){
            const a=x+s*(r()-.5),b=y+s*.65*(r()-.5)
            const width=s*(.18+.55*r()),height=.4+s*r()*.37
            box(a,b+.9,width,height+.6,edge);box(a,b,width,height,j===0?edge:dark)
          }
        }
      }
      function scratches(n){
        for(let i=0;i<n;i++){
          const x=w*r(),y=h*r(),s=w*r()*.12,d=h*(r()-.5)*.08
          path('#e1d4bb61',[x,y,x+.68*s,y+d*.54,x+s,y+d],.6+r())
          path('#1d140c80',[x,y+1,x+s,y+d+1],.8)
        }
      }
      function frame(amount=1){
        g.save();g.globalAlpha=amount
        for(const [x,y] of [[0,h],[w,0]]){
          const f=g.createLinearGradient(0,0,x,y)
          for(const [u,c] of [[0,'#110d08aa'],[.037,'#0909092b'],[.12,'#15151500'],[.8,'#03101900'],[.985,'#170d0766'],[1,'#140d09a3']])f.addColorStop(u,c)
          box(0,0,w,h,f)
        }
        g.restore()
      }
      function band(x,y,width,height,c=scarlet){
        box(x-2,y-2,width+4,height+4,'#160d0866')
        const count=Math.ceil(width/height*.42)
        for(let i=0;i<count;i++){
          const l=x+i*width/count
          box(l,y,width/count,height,i%2?paper:c)
          for(let u=0;u<height;u+=4)box(l,y+u,width/count,1,'#28241d39')
        }
        box(x,y,width,1,'#fffdcb')
      }
      function scrawl(c){
        // Original tag in three overlapping spray passes.
        g.lineJoin=g.lineCap='round'
        const strokes=[
          [-9,62,86,-19,61,5,28,127,56,72,95,28,102,38,74,95,113,70],
          [163,12,139,1,118,47,142,57,101,94,126,97,158,69],
          [192,5,160,95,190,47,202,8,182,93],[157,66,221,40],
          [266,15,248,5,214,33,234,56,206,98,242,75,264,48],
          [27,111,179,98,230,106,188,123,287,106]
        ]
        for(const p of strokes)path('#151a1991',p,19)
        for(const p of strokes)path(c,p,11)
        for(const x of [31,85,88,184,242,267])box(x,106,2,r()*51,c)
      }
      function industrial(){
        fill(['#253937','#558176','#537870','#456961','#48675a','#564a36'])
        box(0,0,w,h,gradient(['#04262170','#452b151b','#eaeeb60f','#20322c36'],w,0))
        for(let i=0;i<235;i++){
          const x=r()*w
          box(x,0,r()*10,h*r()**2,'#15180e17')
          box(x,h,r()*26,-h*r()**3*.45,'#80321130')
        }
        for(let i=0;i<5;i++){
          box(0,12+i*2,w,1,'#211a1544');box(0,h-14-i*3,w,2,'#140a04a8')
        }
        for(const x of [11,w-11]){
          for(let y=25;y<h-20;y+=65)bolt(x,y,4)
          box(x,0,2,h,'#0d171473')
        }
      }
      function caution(){
        box(0,0,193,144,'#e5d8af');box(5,5,183,43,ink)
        path(honey,[18,36,29,10,40,36]);text('!',29,34,20,10,ink)
        text('WARNING',109,39,37,134,honey)
        text('KEEP OUT',96,87,40,154,ink);text('MOVING LID',96,111,18,154,ink)
        print(14,117,167,3,5)
        for(let i=0;i<33;i++)box(193*r(),144*r(),r()*4,r()*4,'#3a35285d')
      }
      tile('front',0)
      industrial()
      placed(46,65,-.033,()=>{
        box(-4,-4,471,172,'#0d1e1b6b')
        box(0,0,466,163,'#e0dfbd');box(6,6,454,151,'#154b46')
        path('#f9b64e',[27,89,65,27,79,54,66,54,51,80,65,80,37,107])
        path('#f9b64e',[75,115,47,115,70,94,70,103,107,103,91,78,99,63,136,126,75,126])
        path('#f9b64e',[81,26,118,26,135,60,144,56,133,83,102,69,115,66,101,41,89,41])
        text('GREYHAVEN',298,82,65,283);text('S A N I T A T I O N',298,126,34,277,honey)
      })
      placed(770,97,.083,caution,.99)
      text('64 – 172',596,105,34,115,'#f2e3c3ac','monospace')
      placed(410,278,-.16,()=>scrawl('#e8e8cecc'),1.65)
      text('2 YD',83,392,34,110,'#e2e0c4ad')
      band(21,438,205,26);band(798,438,205,26)
      for(const x of [235,508,760])box(x,0,31,h,gradient(['#00000000','#100b0a33','#100b0a00'],x+31,0,x,0))
      chips(405,16);scratches(95);frame()
      tile('back',0)
      industrial()
      for(let x=44;x<760;x+=142){
        box(x,35,10,167,'#1b140840');bolt(x+3,44,7);bolt(x+3,86,6)
      }
      placed(47,152,-.21,()=>scrawl('#9dd7b6ad'),1.1)
      placed(540,132,-.075,caution,.91)
      text('GH  64 – 172',383,88,32,240,'#e4ddc7bb','monospace')
      band(16,313,189,22);band(550,313,189,22)
      chips(233,17);scratches(67);frame()
      tile('side',0)
      industrial()
      placed(78,68,-.05,()=>{
        box(0,0,154,90,'#e2d9ba');bars(12,8,130,47)
        text('GH-22  64172',77,78,20,132,ink,'monospace')
      })
      placed(283,44,.053,caution,.87)
      band(33,298,440,25)
      placed(144,347,-.15,()=>scrawl('#172629b5'),.82)
      chips(202,18);scratches(49);frame()
      tile('lid',0)
      fill(['#272829','#393b39','#2d3131','#353834','#252829'])
      for(let x=69;x<490;x+=93) {
        box(x-36,12,72,470,gradient(['#0b111103','#03060581','#0f161440','#12151605'],x+36,0,x-36,0))
        for(let i=0;i<16;i++)box(x+26+r()*34,h,4+r()*12,-(r()**2*209),'#140d0833')
      }
      for(const x of [22,490])for(const y of [27,485])bolt(x,y,6)
      chips(211,13,1);scratches(33);frame()
      // Chipped reflective paint on timber crossing boards.
      for(let j=0;j<2;j++){
        tile(j?'warning2':'warning','#292b2a')
        for(let i=-2;i<10;i++){
          const x=i*127+j*35
          path('#ffbc48',[x,-4,x+69,-4,x+136,131,x+67,131])
        }
        for(let i=0;i<125;i++)box(w*r(),h*r(),r()**3*336,r()*2,'#20180335')
        for(const x of [141,883])for(const y of [33,91]){
          box(x-6,y,8,51,'#48281880');bolt(x,y,5)
        }
        box(0,0,w,10,'#2e271ee3');box(0,h-11,w,12,'#422d1ac9')
        for(let i=0;i<6;i++)box(0,r()*h,w,1,'#241a148a')
        for(let i=0;i<37;i++){
          const x=w*r(),y=i%3?r()*h:i%2?9:h-10
          const l=60*r()**2
          path('#87613a',[x,y,x+l*.3,y-3,x+l,y-4,x+l*.5,y+2,x-11,y+2])
          path('#deba81a1',[x,y,x+l,y-2],1)
        }
        chips(75,11,2);scratches(15);frame(.55)
      }
      tile('wood',0)
      fill(['#875335','#c88e51','#b6804d','#bd8753','#98613b'])
      for(let i=0;i<455;i++){
        const y=r()*h,x=w*r(),l=w*r()**2
        path(i%3?'#34211661':'#ffdd9363',[x,y,x+.4*l,y+6*r(),x+l,y+5*(r()-.5)],r()**2*3+.4)
      }
      for(let i=0;i<14;i++)placed(r()*w,r()*h,.04*r(),()=>{
        g.scale(3.4,1)
        for(let k=8;k>=1;k--)disk(0,0,k*1.25,k%2?'#3c1c136e':'#e1ab704d')
      },r()*.92+.22)
      for(let i=0;i<35;i++){
        const x=w*r(),y=r()*h,l=w*r()**3*.44
        path('#38221983',[x,y,x+l*.26,y-1,x+l,y+3,x+l*.3,y+2])
      }
      for(const y of [32,96,160,224]){
        for(const x of [101,923]){
          box(x-4,y,8,21,'#51291387')
          bolt(x,y,7)
        }
        box(0,y-32,w,64,gradient(['#ffe7a470','#ecddae00','#26181866'],0,y+32,0,y-32))
      }
      chips(177,9,2)

      tile('cone','#e95c20')
      for(const [y,len] of [[76,86],[222,65]]){
        box(0,y-2,w,len+4,'#973e1899')
        box(0,y,w,len,'#f4f1df')
        for(let i=0;i<20;i++)box(0,y+i*len/20,w,1,'#444c411f')
        for(let i=0;i<3;i++)box(i*170+7,y,3,len,'#87734d73')
        box(0,y+len-3,w,3,'#fff6dc9c')
      }
      for(let i=0;i<4;i++){
        text('PUBLIC WORKS',i*128+64,438,25,97,'#482918d6')
        disk(i*128+7,429,2.5,'#6b2b168a')
      }
      for(let i=0;i<150;i++)box(r()*w,h,2+r()*7,-(h*r()**4*.29),'#2a150d35')
      box(0,472,w,5,'#f89e54')
      chips(241,13,2);scratches(74);frame(.63)
      tile('red',0)
      fill(['#8d2720','#de4934','#c62b1e','#8f241d'])
      for(let j=0;j<12;j++){
        const x=512*j/12
        box(x,0,2,139,'#ff9377bd');box(x+2,0,4,174,'#570e0f68')
        box(x+1,389,3,119,'#2708053f')
      }
      for(const y of [70,391]){
        box(0,y,w,3,'#701c16d6');box(0,y+3,w,2,'#f7885bad')
      }
      for(const x of [121,383]){
        text('GH',x,296,54,88,'#732219','serif')
        text('GH',x-2,292,54,88,'#ed6c45','serif')
      }
      chips(260,14);scratches(23);frame(.67)
      tile('cap','#c43726')
      for(const [d,c] of [[127,'#ab2514'],[111,'#661b0d'],[109,'#ec7a44'],[103,'#9b2419'],[83,'#671307'],[77,'#cc3015']])disk(128,128,d,c)
      const hoop=(s,radius,space,size,c)=>[...s].forEach((ch,n)=>{
        const a=(n-(s.length-1)/2)*space
        placed(128+radius*sin(a),128-radius*cos(a),a,()=>text(ch,0,0,size,.93*size,c))
      })
      hoop('GREYHAVEN',79,.243,22,'#ed9160')
      hoop('GREYHAVEN',80,.243,22,'#faac71')
      placed(256,256,PI,()=>hoop('W A T E R',82,.204,19,'#f28e4f'))
      for(const x of [38,218])disk(x,128,5,'#ffa45c')
      chips(47,9);scratches(6)
      tile('iron',0)
      fill(['#5d5d53','#baae94','#a7a598','#929084','#5a534a'])
      for(let i=0;i<62;i++)box(w*r(),0,r()*13,h*r(),'#232b282b')
      chips(126,13);scratches(27);frame(.63)
      tile('coin',0)
      fill(['#342e28','#b8b1a4','#736a58','#554d40'])
      box(11,8,106,232,'#333028')
      box(14,11,100,75,'#dbc9a0')
      text('75¢',64,59,45,95,ink)
      text('EXACT ONLY',64,78,12,90,ink)
      box(27,103,74,6,'#15120d');box(28,111,74,2,'#e9d1a4')
      text('RETURN',64,150,18,92,honey)
      disk(64,190,27,'#151614')
      disk(64,190,19,'#c1b088')
      for(const x of [20,108])bolt(x,230,5)
      chips(25,5,1)
      tile('tag','#d8d1ba')
      box(6,12,116,39,scarlet);text('NOTICE',64,43,32,109)
      text('RED ZONE',64,78,26,105,ink)
      text('AREA 08',64,98,16,95,ink)
      print(14,116,102,16,6)
      text('GH   /   PS',64,234,16,99,ink)
      chips(14,8,2)
      tile('press','#e3d8b7')
      box(0,0,w,28,'#1a3b47')
      text('WEDNESDAY     •     SPECIAL EDITION     •     75¢',256,21,17,462,paper,'serif')
      text('The Daily Press',256,94,72,475,'#282826','Georgia,serif')
      box(15,103,482,5,ink);box(15,111,482,2,ink)
      text('CITY SEALED',256,190,87,470,ink)
      box(15,203,482,3,ink)
      text('Bridge closed    •    Last convoy at dusk',256,236,28,469,ink,'Georgia,serif')
      // Woodcut of the river crossing from South Camp.
      placed(19,245,0,()=>{
        box(0,0,317,164,'#6a7068')
        disk(235,46,37,'#c8c2aa')
        path('#424844',[0,78,89,30,169,68,216,57,301,29,317,36,317,152,0,152])
        for(let j=0;j<24;j++){
          const l=j*13,k=23*r()
          path('#2e3432',[l,99,l+6,58+k,l+15,99])
        }
        box(0,86,317,78,'#565f5c')
        for(let i=0;i<97;i++)box(r()*284,86+r()*77,r()*33,r()*2+1,'#c0b49b7b')
        for(const x of [64,193]){
          box(x,12,10,111,'#252928');box(x+17,20,8,101,'#353634')
          for(const y of [19,45,74,102])box(x-2,y,30,5,'#252928')
        }
        path('#1a211f',[0,55,71,12,111,32,137,34,157,31,197,12,317,55],3)
        for(let x=4;x<309;x+=12){
          let y=x<65?55-x*.65:x<198?13+20*sin((x-65)*.024):13+(x-198)*.35
          box(x,y,2,67-y,'#303731')
        }
        box(0,67,317,9,ink)
        for(let i=0;i<34;i++)box(0,i*5,317,2,'#ddc99830')
        print(0,170,309,2,7)
      })
      text('Shelters',422,272,32,136,ink,'Georgia,serif');text('at capacity',422,299,27,134,ink,'Georgia,serif')
      print(350,310,138,14,8)
      for(let i=0;i<4;i++)print(19+i*121,436,111,9,7)
      // Save a clean copy for the paper left behind on the bench.
      const copy=document.createElement('canvas')
      copy.width=copy.height=256
      copy.getContext('2d').drawImage(sheet,1024,1024,512,512,0,0,256,256)
      // Behind scratched glazing, including a missing triangular corner.
      box(0,0,w,h,gradient(['#181815cf','#39403e00','#765e3f13','#100f11a3']))
      path('#bdd6d92e',[211,0,380,0,89,h,0,h,0,374])
      path('#dce7dc33',[413,0,433,0,146,h,127,h])
      path('#211b18',[411,512,439,487,451,434,501,418,512,402,512,512])
      for(const p of [[432,498,458,423,511,410],[480,417,419,363,407,321,359,298],[483,417,497,336,465,250],[417,365,367,372,327,356]])path('#fffbdca8',p,2)
      chips(59,5,1);scratches(24);frame()
      tile('flyers',0)
      fill(['#d29339','#f7b743','#dc8519','#a55316'])
      for(let y=69;y<374;y+=49){
        box(51,y,408,25,'#be6920');box(51,y,408,3,'#ffeb9777')
        box(51,y+22,408,3,'#74350973')
      }
      placed(108,146,-.071,()=>{
        box(0,0,347,225,'#483424a8')
        box(-4,-8,347,225,'#e1d9bb')
        text('The Daily Press',167,59,54,305,ink,'Georgia,serif')
        box(8,72,317,113,'#1b3843')
        text('ON SALE',166,153,81,294,paper)
        text('LOCAL   /   DAILY   /   INDEPENDENT',166,208,17,292,ink)
      })
      placed(225,251,.21,()=>{
        box(0,0,158,199,'#4c231580')
        box(-3,-7,158,199,'#ebe4ce')
        box(0,0,150,37,scarlet)
        text('MISSING',76,28,33,138)
        disk(75,81,30,'#767365')
        path('#767365',[32,118,72,91,120,118])
        print(10,128,134,5,9)
        box(7,-11,116,17,'#95987696')
      })
      chips(163,12);scratches(38);frame(.65)
      tile('post',0)
      fill(['#182533','#234e67','#2b5070','#193b54','#293640'])
      // Folded envelope and a rush of speed lines.
      function letter(){
        path(paper,[119,118,377,118,344,249,86,249])
        path('#27415a',[109,118,242,193,381,118],10)
        path('#27415a',[91,252,182,165],7)
        path('#27415a',[348,249,290,166],7)
        for(let i=0;i<4;i++)box(356-i*7,123+29*i,102-11*i,12,paper)
      }
      box(0,97,w,11,scarlet);box(0,114,w,3,'#f0dcbaba')
      g.save();g.translate(53,127);g.scale(.79,.72)
      letter()
      text('RIDGE POST',256,338,79,437,paper)
      text('G R E Y H A V E N     •     O R',256,381,30,392,'#ced5c3')
      box(19,403,474,4,'#dacfaf')
      text('N °  0 6 5 4   /   D I S T R I C T   2',256,456,19,367,'#bcc7c3')
      g.restore()
      chips(157,11);scratches(23);frame(.7)
      tile('hours','#d8d7c1')
      box(9,11,238,63,'#162d3a')
      text('COLLECTION',128,56,37,217,paper)
      text('MON - SAT',128,107,28,216,ink)
      text('4 PM',128,148,40,212,ink)
      box(9,162,238,4,ink)
      print(15,177,220,4,10)
      bars(16,222,110,18)
      text('0654',189,239,20,95,ink)
      for(const y of [19,235])for(const x of [14,241])bolt(x,y,5)
      placed(126,156,-.24,()=>{
        box(-119,-20,238,40,'#9b3222')
        text('NO SERVICE',0,13,34,218,'#eee8d0')
      })
      chips(48,9,1)
      tile('time','#696656')
      disk(128,128,126,'#2f352f')
      disk(128,128,117,'#cebda5')
      disk(128,128,113,'#2a2926')
      box(0,92,256,66,'#b83223')
      text('EXPIRED',128,139,42,198,'#ffffcb')
      for(let j=-10;j<=10;j++){
        placed(128,128,.112*j,()=>box(-1,-105,2,j%5?9:18,'#fff5cb'))
      }
      text('0 : 00',128,195,31,95,'#ddb761','monospace')
      path('#cedad334',[112,0,190,0,60,256,0,256])
      path('#e3ffe938',[202,0,218,0,84,256,68,256])
      scratches(14);chips(27,8,1)
      tile('banner','#163e52')
      text('The Daily Press',256,84,76,472,paper,'Georgia,serif')
      box(11,98,490,8,scarlet);box(11,108,490,3,paper)
      frame(.6);chips(27,8,1)
      tile('code','#dfd9c5')
      text('METER',64,32,22,112,ink)
      text('157',64,93,67,114,ink)
      bars(12,99,102,20);chips(14,5,1)
      tile('nut','#514635')
      for(const [d,c] of [[62,'#201c14'],[56,'#b3966a'],[53,'#503826'],[45,'#917452'],[39,'#473323']])disk(64,64,d,c)
      for(let i=0;i<6;i++)placed(64,64,PI*i/3,()=>bolt(0,46,7))
      disk(64,64,31,'#b69f7d');disk(64,64,27,'#a58a69')
      box(49,60,30,7,'#3c3830');chips(19,3,1)
      tile('tape','#bdbaa3')
      band(0,0,256,128);chips(49,7);frame(.65)
      tile('steel',0)
      fill(['#413e35','#d4c9af','#7b7669','#a59c87','#423f3b'])
      chips(182,13);scratches(67)
      tile('rubber',0)
      fill(['#383936','#252723','#1e211f','#2d2d2c','#262828'])
      for(let x=0;x<256;x+=28)path('#060606a1',[x,0,x+7,141,x,256],4)
      chips(72,5,1);scratches(9)
      tile('copy',0)
      g.drawImage(copy,0,0)
      box(0,0,256,256,gradient(['#63321800','#b99b6741','#3f280d79']))
      chips(31,6,1);scratches(7)
      tile('wear',0)
      fill(['#bab3aa','#f1e9d9','#e0dacf','#cdc6ba','#96836e'])
      for(let i=0;i<110;i++)box(w*r(),0,r()*6,h*r()**2,'#54422a1a')
      chips(331,14);scratches(33)
      g.restore()

      // Three spatial frequencies of pigment mottling, sampled from a small
      // tile so generating street art doesn't block the first frame for long.
      const n=document.createElement('canvas')
      n.width=n.height=256
      const brush=n.getContext('2d'),noise=brush.createImageData(256,256)
      for(let i=0;i<noise.data.length;i+=4){
        const value=255*r()
        noise.data[i]=noise.data[i+1]=noise.data[i+2]=value
        noise.data[i+3]=255
      }
      brush.putImageData(noise,0,0)
      g.globalCompositeOperation='overlay'
      for(const [scale,alpha] of [[8,.121],[2,.057],[1,.056]]){
        g.setTransform(scale,0,0,scale,0,0);g.globalAlpha=alpha
        g.fillStyle=g.createPattern(n,'repeat')
        g.fillRect(0,0,size/scale,size/scale)
      }
      return sheet.toDataURL('image/webp',.87)
  })
  if(!uri.startsWith('data:image/webp;'))throw new Error('WebP export unavailable')
  await writeFile(out,Buffer.from(uri.split(',')[1],'base64'))
} finally {
  await browser.close()
}
