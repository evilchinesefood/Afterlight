import {Vector3} from 'three'

// Analytic intersection with a capsule. Return distance along a unit ray.
// The cap tests also cover parallel rays and a zero-length segment.
export function capsule(ray,start,end,r){
  const d=ray.direction,o=ray.origin
  const x=o.x-start.x,y=o.y-start.y,z=o.z-start.z
  const u=end.x-start.x,v=end.y-start.y,w=end.z-start.z
  const axis=u*u+v*v+w*w
  const along=d.x*u+d.y*v+d.z*w,offset=x*u+y*v+z*w
  const facing=x*d.x+y*d.y+z*d.z
  const near=x*x+y*y+z*z-r*r,far=near+axis-2*offset
  if(near<=0||far<=0)return 0
  const a=axis-along*along,b=axis*facing-offset*along,c=axis*near-offset*offset
  if(c<=0&&offset>0&&offset<axis)return 0
  const delta=b*b-a*c
  if(a>1e-10&&delta>=0){
    const t=(-b-Math.sqrt(delta))/a
    const y=offset+t*along
    if(t>=0&&y>=0&&y<=axis)return t
  }
  const cap=facing-along
  const h=facing*facing-near,k=cap*cap-far
  return Math.min(facing<0&&h>=0?-facing-Math.sqrt(h):Infinity,cap<0&&k>=0?-cap-Math.sqrt(k):Infinity)
}

// Local anchors follow the same joints in the detailed mesh and the
// shared crowd. Resolve the few actors near a shot, at most once each,
// including for multi-point effects. No pose evaluation on idle frames.
export function contacts(root,hips,spine,head,arms,legs,build){
  const anchors=[],shapes=[],center=new Vector3()
  function anchor(joint,y=0,z=0){
    const point=new Vector3()
    anchors.push({joint,y,z,point})
    return point
  }
  const scale=root.scale.y
  function add(a,b,r,part){
    shapes.push({a,b,r:r*scale,part})
  }
  const width=Math.sqrt(build)
  add(anchor(head,.089,.031),anchor(head,.151,.017),.111,'head')
  add(anchor(spine,.093),anchor(spine,.369),.193*width,'body')
  add(anchor(hips,-.032),anchor(spine,.109),.174*width,'body')
  for(const {upper,lower,hand} of arms){
    const elbow=anchor(lower),wrist=anchor(hand)
    add(anchor(upper),elbow,.094*width,'arm')
    add(elbow,wrist,.08*width,'arm')
    add(wrist,anchor(hand,-.151,.006),.062*width,'arm')
  }
  for(const {thigh,shin,foot} of legs){
    const knee=anchor(shin),ankle=anchor(foot)
    add(anchor(thigh),knee,.119*width,'leg')
    add(knee,ankle,.094*width,'leg')
    add(ankle,anchor(foot,-.023,.129),.09*width,'leg')
  }
  const result={distance:0,part:''}
  let previous=-1
  return (ray,limit,extra,id)=>{
    center.copy(root.position)
    center.y+=.86*scale
    const reach=1.55*scale+extra
    if(ray.distanceSqToPoint(center)>reach*reach||ray.origin.distanceToSquared(center)>(limit+reach)**2)return
    if(previous!==id){
      previous=id
      root.updateMatrixWorld()
      root.skeleton.update()
      for(const {joint,y,z,point} of anchors){
        point.set(0,y,z).applyMatrix4(joint.matrixWorld).applyMatrix4(root.matrixWorld)
      }
    }
    let part
    for(const s of shapes){
      const t=capsule(ray,s.a,s.b,s.r+extra)
      if(t<limit){limit=t;part=s.part}
    }
    if(!part)return
    result.distance=limit;result.part=part
    return result
  }
}
