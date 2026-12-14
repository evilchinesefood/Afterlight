// A small deterministic print shop for authored game textures.
export function studio(layout,seed){
 const canvas=document.createElement('canvas')
 canvas.width=layout.width;canvas.height=layout.height
 const g=canvas.getContext('2d',{willReadFrequently:true})
 const pi=Math.PI
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const pick=list=>list[Math.floor(rand()*list.length)]
 const lerp=(a,b)=>a+rand()*(b-a)
 function rect(x,y,w,h,color){
   g.fillStyle=color;g.fillRect(x,y,w,h)
 }
 function ellipse(x,y,r,h,color,stroke=0,angle=0){
   g.beginPath();g.ellipse(x,y,r,h,angle,0,2*pi)
   if(stroke){g.strokeStyle=color;g.lineWidth=stroke;g.stroke()}
   else{g.fillStyle=color;g.fill()}
 }
 const circle=(x,y,r,col,line=0)=>ellipse(x,y,r,r,col,line)
 function path(p,color,width=0){
   g.beginPath();g.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
   if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke()}
   else{g.closePath();g.fillStyle=color;g.fill()}
 }
 const line=(x,y,u,v,c,w=1)=>path([x,y,u,v],c,w)
 function type(s,x,y,size,c,w,font='sans-serif',weight=900,align='center'){
   g.font=weight+' '+size+'px '+font
   g.textAlign=align;g.textBaseline='middle';g.fillStyle=c
   g.fillText(s,x,y,w)
 }
 function rotate(x,y,angle,fn){
   g.save();g.translate(x,y);g.rotate(angle)
   fn();g.restore()
 }
 function gradient(grad,colors){
   colors.forEach((v,i)=>grad.addColorStop(...(Array.isArray(v)?v:[i/(colors.length-1),v])))
   return grad
 }
 const fade=(x,y,u,v,...colors)=>gradient(g.createLinearGradient(x,y,u,v),colors)
 const bloom=(x,y,r,...colors)=>gradient(g.createRadialGradient(x,y,0,x,y,r),colors)
 function tile(name,color,fn=()=>{}){
   const [x,y,w,h]=layout[name]
   g.save();g.translate(x,y)
   g.beginPath();g.rect(0,0,w,h);g.clip()
   if(color)rect(0,0,w,h,color)
   fn(w,h)
   g.restore()
   // Extrude the outer texel to keep the UV island isolated through mip 3.
   const pad=4
   for(const dy of [-1,1]){
     g.drawImage(canvas,x,y+(dy>0?h-1:0),w,1,x,y+(dy>0?h:-pad),w,pad)
     g.drawImage(canvas,x+(dy>0?w-1:0),y-pad,1,h+pad*2,x+(dy>0?w:-pad),y-pad,pad,h+pad*2)
   }
 }
 function wear(w,h,amount=1,grime=1){
   for(let i=0;i<w*h*.008*amount;i++){
     const x=rand()*w,y=rand()*h
     g.globalAlpha=lerp(.04,.32)
     const sw=lerp(.7,3)
     ellipse(x,y,sw*(i%13?1:3),rand()*sw+.2,i%3?'#34251c':'#fffeea',0,lerp(-.28,.28))
   }
   for(let i=0;i<w*.17*grime;i++){
     const x=rand()*w,y=h*(1-rand()**3*.5)
     g.globalAlpha=lerp(.08,.29)
     const r=lerp(.001,.035)*w
     ellipse(x,y,r+.5,r*lerp(.41,.97)+.4,bloom(x,y,r+1,'#352217','#52311a00'))
   }
   for(let i=0;i<w*.086*amount;i++){
     const x=rand()*w,y=rand()*h,k=lerp(3,w*.16),l=k*lerp(-.27,.18)
     g.globalAlpha=lerp(.13,.45)
     path([x,y,x+k*.37,y+l*.5,x+k,y+l],'#261914',rand()*1.7+.3)
     path([x,y+1,x+k*.37,y+l*.5+1,x+k,y+l+.6],'#fff2dc',rand()*.8+.25)
   }
   g.globalAlpha=1
 }
 function grain(power=1){
   const image=g.getImageData(0,0,canvas.width,canvas.height)
   const pixels=image.data,W=canvas.width,H=canvas.height
   const noise=new Float32Array(W*H)
   for(const f of [2,5,12,35,71]){
     const stride=Math.ceil(W/f)+1
     const grid=Float32Array.from({length:stride*(Math.ceil(H/f)+1)},()=>rand()-.5)
     for(let i=0,y=0;y<H;y++){
       const v=y/f,b=Math.floor(v),dy=v-b
       for(let x=0;x<W;x++){
         const u=x/f,a=Math.floor(u),dx=u-a,j=b*stride+a
         const top=grid[j]+dx*(grid[j+1]-grid[j]),bot=grid[j+stride]+dx*(grid[j+stride+1]-grid[j+stride])
         noise[i++]+=top+dy*(bot-top)
       }
     }
   }
   for(let i=0,j=0;i<pixels.length;i+=4,j++){
     if(!pixels[i+3])continue
     const v=(noise[j]*14+(rand()-.5)*17)*power
     pixels[i]+=v;pixels[i+1]+=v*.985;pixels[i+2]+=v*.97
   }
   g.putImageData(image,0,0)
 }
 function finish(power=1){
   if(power)grain(power)
   return canvas
 }
 return {g,canvas,pick,rand,lerp,path,type,rotate,circle,ellipse,tile,rect,line,fade,bloom,pi,wear,finish}
}
