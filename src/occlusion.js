// An opaque wall casts a volume away from the eye. Select a likely wall
// using the center ray, then test the complete face or block against
// that volume. An empty or imperfect lookup costs work but cannot hide a face.
// Four directions at each of two heights. A slope step of 1/32
// only controls which plane we try. It never quantizes the plane test.
const span=256,scale=32,stride=13,margin=.411
export function makeOcclusion(boxes){
  const permanent=boxes.filter(b=>b.occluder&&!b.initial)
  const walls=[...permanent]
  // A closed door and an intact infill are opaque. The latter can share a
  // wider rectangle with contiguous side walls, up to their common height.
  // Remove this rectangle as soon as that panel is breached.
  for(const panel of boxes){
    if(!panel.shutter)continue
    const {min,max}=panel
    const dir=max.x-min.x>max.z-min.z?'x':'z',across=dir==='x'?'z':'x'
    const lo={x:min.x,y:min.y,z:min.z},hi={x:max.x,y:max.y,z:max.z}
    for(const wall of permanent){
      const a=wall.min,b=wall.max
      if(a.y>min.y||b.y<max.y||a[across]>min[across]||b[across]<max[across])continue
      if(Math.abs(b[dir]-min[dir])<.00001)lo[dir]=a[dir]
      if(Math.abs(a[dir]-max[dir])<.00001)hi[dir]=b[dir]
    }
    walls.push({min:lo,max:hi,panel})
  }
  // The upper storey overlaps its supporting walls. Join only matching
  // solid footprints and never change the collision boxes themselves.
  const upper=walls.filter(b=>b.min.y>3)
  const height=new Map()
  for(const {min,max} of walls){
    if(min.y>3)continue
    const block=upper.find(s=>s.min.y<=max.y+.00001&&s.min.x<=min.x+.00001&&s.min.z<=min.z+.00001&&
      s.max.x>=max.x-.00001&&s.max.z>=max.z-.00001)
    if(block)height.set(min,block.max.y)
  }
  const slots=new Int32Array(8*span)
  const planes=new Float64Array(1+walls.length*2*stride)
  let n=1,ex,ey,ez,reach,revision=0
  // Move the eye to the worst corner of the +/- 40 cm reuse interval
  // for each slope. Leave an extra 11 mm for rounding and small seams.
  const lo=(x,d)=>(x+margin)/(x+margin>0?d-margin:d+margin)
  const hi=(x,d)=>(x-margin)/(x-margin<0?d-margin:d+margin)
  function plate(off,d,from,to,bottom,top){
    if(d<margin+.08||d>reach||to<=-d*4||from>=d*4)return
    const first=Math.max(0,Math.floor(from/d*scale)+span/2)
    const end=Math.min(span,Math.floor(to/d*scale)+span/2+1)
    const i=n;n+=stride
    planes[i]=d
    const l=lo(from,d),r=hi(to,d),b=lo(bottom,d),t=hi(top,d)
    planes[i+1]=from;planes[i+2]=to;planes[i+3]=bottom;planes[i+4]=top
    planes[i+5]=l;planes[i+6]=r;planes[i+7]=b;planes[i+8]=t
    planes[i+9]=Math.sqrt(1+l*l);planes[i+10]=Math.sqrt(1+r*r)
    planes[i+11]=Math.sqrt(1+b*b);planes[i+12]=Math.sqrt(1+t*t)
    for(let s=first+off;s<end+off;s++){
      if(!slots[s]||d<planes[slots[s]])slots[s]=i
    }
  }
  function prepare(eye,far){
    if(ex===eye.x&&ey===eye.y&&ez===eye.z&&reach===far)return
    ex=eye.x;ey=eye.y;ez=eye.z;reach=far
    n=1;slots.fill(0)
    for(const {min,max,panel} of walls){
      if(panel?.gone)continue
      if(min.x>ex+far||max.x<ex-far||min.z>ez+far||max.z<ez-far)continue
      const x0=min.x-ex+.012,x1=max.x-ex-.012,z0=min.z-ez+.012,z1=max.z-ez-.012
      const b=min.y-ey+.012,t=(height.get(min)??max.y)-ey-.012
      const off=min.y>2.5?span*4:0
      if(x1-x0>.68){
        if(z0>0)plate(off,z0,x0,x1,b,t)
        else if(z1<0)plate(off+span,-z1,x0,x1,b,t)
      }
      if(z1-z0>.68){
        if(x0>0)plate(off+span*2,x0,z0,z1,b,t)
        else if(x1<0)plate(off+span*3,-x1,z0,z1,b,t)
      }
    }
  }
  function buried(off,depth,x,y,r){
    if(depth<=margin+r||Math.abs(x)>=4*depth)return false
    const j=Math.floor(x*scale/depth)+span/2
    if(j<0||j>=span)return false
    const i=slots[off+j]
    if(!i)return false
    const d=depth-planes[i]
    // Offset each edge plane inward by the face radius along its normal.
    return d>r&&x>planes[i+1]+d*planes[i+5]+r*planes[i+9]&&x<planes[i+2]+d*planes[i+6]-r*planes[i+10]&&
      y>planes[i+3]+d*planes[i+7]+r*planes[i+11]&&y<planes[i+4]+d*planes[i+8]-r*planes[i+12]
  }
  function hidden(x,y,z,r){
    const off=y+ey>3.87?span*4:0
    return n>1&&(buried(z>0?off:off+span,Math.abs(z),x,y,r)||buried(x>0?off+span*2:off+span*3,Math.abs(x),z,y,r))
  }
  // A sphere enclosing a long panel can intersect an edge plane even
  // when the panel lies behind it. One plane must hide every vertex.
  function covers(i,d,x,y){
    const a=d-planes[i]
    return a>.002&&x>planes[i+1]+a*planes[i+5]&&x<planes[i+2]+a*planes[i+6]&&
      y>planes[i+3]+a*planes[i+7]&&y<planes[i+4]+a*planes[i+8]
  }
  function face(off,d,x,y,pos,idx,start,count,swapped){
    const depth=Math.abs(d)
    if(depth<=margin||Math.abs(x)>=4*depth)return false
    const j=Math.floor(x*scale/depth)+span/2
    if(j<0||j>=span)return false
    const i=slots[off+(d<0?span:0)+j]
    if(!i||!covers(i,depth,x,y))return false
    const sign=d>0?1:-1
    for(let k=start;k<start+count;k++){
      const at=idx[k]*3
      const x=pos[at]-ex,z=pos[at+2]-ez
      if(!covers(i,sign*(swapped?x:z),swapped?z:x,pos[at+1]-ey))return false
    }
    return true
  }
  function hiddenFace(x,y,z,pos,idx,start,count){
    const off=y+ey>3.87?span*4:0
    return n>1&&(face(off,z,x,y,pos,idx,start,count,false)||face(off+span*2,x,z,y,pos,idx,start,count,true)||
      y+ey>2.65&&(face(span*4-off,z,x,y,pos,idx,start,count,false)||face(span*6-off,x,z,y,pos,idx,start,count,true)))
  }
  return {prepare,hidden,hiddenFace,invalidate(){ex=undefined;revision++},get revision(){return revision}}
}
