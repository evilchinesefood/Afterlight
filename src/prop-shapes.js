import * as T from 'three'

// Small indexed modelling helpers for props authored in metres. UV boxes
// are in atlas pixels, origin at the upper left. Every part shares one
// material. Finish stores reflection and illumination for enamel and glass.
export function shapes(sheet,{metal=false,shade=null}={}){
 const position=[],normal=[],uv=[],colors=[],indices=[],finish=[],dyes=[]
 let painted=false,frame=null
 const v=new T.Vector3(),normalAt=new T.Vector3()
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),n=new T.Vector3()
 const paint=new T.Color()
 const q=new T.Quaternion(),axis=new T.Vector3(0,1,0),euler=new T.Euler()
 const sources=new Map()
 const sample=info=>{
   const [tint,cell,reflect=0,glow=0,dye=0]=info
   paint.set(tint)
   const [x=0,y=0,w=1,h=1]=typeof cell==='string'?sheet[cell]:cell||[]
   if(dye)painted=true
   return {r:paint.r,g:paint.g,b:paint.b,u:x/sheet.width,v:1-(y+h)/sheet.height,du:w/sheet.width,dv:h/sheet.height,reflect,glow,dye}
 }
 function vertex(x,y,z,s,t,m,gain=1){
   v.set(x,y,z);normalAt.copy(n)
   if(frame){v.applyMatrix4(frame);normalAt.transformDirection(frame)}
   const f=(shade?shade(v.x,v.y,v.z,normalAt,m):1)*gain
   position.push(v.x,v.y,v.z)
   normal.push(normalAt.x,normalAt.y,normalAt.z)
   uv.push(m.u+s*m.du,m.v+t*m.dv)
   colors.push(m.r*f,m.g*f,m.b*f)
   dyes.push(m.dye)
   if(metal)finish.push(m.reflect,m.glow)
 }
 // Rows are ordered bottom to top. Smooth normals follow both tangent
 // directions so reflections run across a whole curved panel.
 function patch(rows,style,face,flip=false){
   const k=position.length/3,m=sample(style)
   const w=rows[0].length,h=rows.length
   let back
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const row=rows[j],p=row[i]
     a.fromArray(row[i+1]||p);b.fromArray(row[i-1]||p)
     c.fromArray(rows[j+1]?.[i]||p);d.fromArray(rows[j-1]?.[i]||p)
     n.crossVectors(a.sub(b),c.sub(d)).normalize()
     if(back==null)back=face===-1||face instanceof Array&&n.x*face[0]+n.y*face[1]+n.z*face[2]<0
     if(back)n.negate()
     const s=p[3]??i/(w-1)
     vertex(p[0],p[1],p[2],flip?1-s:s,p[4]??j/(h-1),m,p[5])
     if(i===w-1||j===h-1)continue
     const o=k+j*w+i
     if(back)indices.push(o,o+w+1,o+1,o,o+w,o+w+1)
     else indices.push(o,o+1,o+w+1,o,o+w+1,o+w)
   }
 }
 function quad(p1,p2,p3,p4,style,face,flip=false){
   patch([[p1,p2],[p4,p3]],style,face,flip)
 }
 function fan(center,rim,style,face){
   const m=sample(style),start=position.length/3
   a.fromArray(center)
   n.crossVectors(b.fromArray(rim[0]).sub(a),c.fromArray(rim[1]).sub(a)).normalize()
   const back=face===-1||face instanceof Array&&n.x*face[0]+n.y*face[1]+n.z*face[2]<0
   if(back)n.negate()
   vertex(...center.slice(0,3),.5,.5,m)
   for(let i=0;i<rim.length;i++){
     const p=rim[i],angle=i*2*Math.PI/rim.length
     vertex(p[0],p[1],p[2],p[3]??.5+Math.cos(angle)*.5,p[4]??.5+Math.sin(angle)*.5,m,p[5])
     const k=start+1+i,l=start+1+(i+1)%rim.length
     if(back)indices.push(start,l,k)
     else indices.push(start,k,l)
   }
 }
 function mesh(g,style,x,y,z,sx,sy,sz,rotation){
   const m=sample(style),k=position.length/3
   const {position:p,normal:norm,uv:t}=g.attributes
   for(let i=0;i<p.count;i++){
     a.fromBufferAttribute(p,i);n.fromBufferAttribute(norm,i)
     a.x*=sx;a.y*=sy;a.z*=sz
     if(rotation){
       a.applyQuaternion(rotation);n.applyQuaternion(rotation)
     }
     vertex(a.x+x,a.y+y,a.z+z,t.getX(i),t.getY(i),m)
   }
   if(g.index)for(const i of g.index.array)indices.push(k+i)
   else for(let i=0;i<p.count;i++)indices.push(k+i)
 }
 function box(x,y,z,w,h,depth,style,rx=0,ry=0,rz=0){
   if(!sources.has(0))sources.set(0,new T.BoxGeometry())
   mesh(sources.get(0),style,x,y,z,w,h,depth,rx||ry||rz?q.setFromEuler(euler.set(rx,ry,rz)):null)
 }
 function rod(p1,p2,r,style,sides=7,open=false){
   const key=open?-sides:sides
   if(!sources.has(key))sources.set(key,new T.CylinderGeometry(1,1,1,sides,1,open))
   d.fromArray(p2).sub(c.fromArray(p1))
   const l=d.length()
   if(l<.00001)return
   c.addScaledVector(d,.5)
   mesh(sources.get(key),style,c.x,c.y,c.z,r,l,r,q.setFromUnitVectors(axis,d.normalize()))
 }
 function at(x,y,z,yaw,fn,pitch=0,roll=0,scale=1){
   const parent=frame
   frame=new T.Matrix4().makeRotationFromEuler(euler.set(pitch,yaw,roll,'YXZ'))
   if(scale!==1)frame.scale(v.setScalar(scale))
   frame.setPosition(x,y,z)
   if(parent)frame.premultiply(parent)
   fn()
   frame=parent
 }
 function build(){
   const g=new T.BufferGeometry()
   for(const [key,values,s] of [['position',position,3],['normal',normal,3],['uv',uv,2],['color',colors,3],['finish',finish,2]]){
     if(values.length)g.setAttribute(key,new T.Float32BufferAttribute(values,s))
   }
   if(painted)g.userData.dye=Float32Array.from(dyes)
   g.setIndex(indices)
   g.computeBoundingSphere()
   for(const item of sources.values())item.dispose()
   sources.clear()
   return g
 }
 return {box,rod,patch,quad,fan,mesh,at,build}
}

export function surfaceMap(name,aniso=4){
 const file='world/'+name+'.webp'
 const draw=window.streetArtwork?.[name]
 const t=draw?new T.CanvasTexture(draw()):new T.TextureLoader().load(window.packedTextures?.[file]||file)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso
 return t
}
