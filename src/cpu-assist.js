import * as T from 'three'

// Optional path for a browser doing both game logic and WebGL on the CPU.
// Keep one scene graph, one visibility system and one set of actor poses.
// Three still submits transparent objects, custom materials, shadow casters
// and the player's entire view. This adapter owns only opaque triangles.
export async function createAssist(renderer,scene,camera,sun,sky,lamp){
  const file='assist.wasm',request=await fetch(window.packedTextures?.[file]||file)
  if(!request.ok)throw Error('Missing CPU assist module')
  const {instance}=await WebAssembly.instantiate(await request.arrayBuffer())
  return raster(instance.exports,renderer,scene,camera,sun,sky,lamp)
}

function raster(e,renderer,scene,camera,sun,sky,lamp){
  // Fixed memory keeps all the mapped JS and GL views stable. The mesh
  // and texture caches are bounded. Anything unsupported stays on WebGL.
  const heap=e.memory.buffer,bytes=new Uint8Array(heap)
  const maxPoints=e.maxPoints(),maxPixels=e.maxPixels()
  let next=e.__heap_base.value
  function reserve(n){
    const p=next,end=(p+n+15)&-16
    if(n<=0||end<=p||end>bytes.length)return 0
    next=end
    return p
  }

  const stored=new WeakMap(),free=new Map()
  function release({target:geo}){
    const recycle=attr=>{
      const array=attr?.array,entry=stored.get(array)
      if(!entry)return
      stored.delete(array)
      let list=free.get(array.byteLength)
      if(!list)free.set(array.byteLength,list=[])
      list.push(entry.ptr)
    }
    recycle(geo.index)
    for(const a of Object.values(geo.attributes))recycle(a)
    geo.removeEventListener('dispose',release)
  }
  function upload(geo,source,size=0){
    if(!source)return 0
    const attr=source.isInterleavedBufferAttribute?source.data:source
    const array=attr.array
    let entry=stored.get(array)
    if(!entry){
      const ptr=free.get(array.byteLength)?.pop()||reserve(array.byteLength)
      if(!ptr)return 0
      entry={ptr,version:-1}
      stored.set(array,entry)
      geo.addEventListener('dispose',release)
    }
    if(attr.version!==entry.version){
      const n=size&&attr.usage!==T.StaticDrawUsage?size*array.BYTES_PER_ELEMENT:array.byteLength
      bytes.set(new Uint8Array(array.buffer,array.byteOffset,n),entry.ptr)
      entry.version=attr.version
    }
    return entry.ptr+(source.offset||0)*4
  }

  const canvas=document.createElement('canvas'),brush=canvas.getContext('2d',{willReadFrequently:true})
  const maps=[new WeakMap(),new WeakMap()]
  const powers=x=>1<<Math.max(0,Math.round(Math.log2(x)))
  function pixels(tex){
    const img=tex?.image
    if(!img?.width||!img.height||img.data||tex.isRenderTargetTexture)return 0
    const cache=maps[+tex.flipY],entry=cache.get(img)
    if(entry&&(!tex.isCanvasTexture||entry.version===tex.version))return entry.ptr
    const scale=Math.min(1,(img.width===4096?2048:1024)/Math.max(img.width,img.height))
    const w=powers(img.width*scale),h=powers(img.height*scale)
    // Map header, full-resolution RGBA and a contiguous chain of mip levels.
    const ptr=entry?.w===w&&entry?.h===h?entry.ptr:reserve(64+Math.ceil(w*h*16/3))
    if(!ptr)return 0
    canvas.width=w;canvas.height=h
    if(tex.flipY){brush.translate(0,h);brush.scale(1,-1)}
    try{
      brush.drawImage(img,0,0,w,h)
      bytes.set(brush.getImageData(0,0,w,h).data,ptr+64)
    }catch{return 0}
    new Uint32Array(heap,ptr,2).set([w,h])
    e.pyramid(ptr,ptr+64)
    cache.set(img,{ptr,w,h,version:tex.version})
    return ptr
  }

  // Stream and Camera layouts are shared with tools/raster/assist.c.
  const a=new Uint32Array(heap,e.camera()),b=new Float32Array(heap,e.camera())
  const u=new Uint32Array(heap,e.stream()),v=new Float32Array(heap,e.stream())
  const matrix=new T.Matrix4(),fill=new T.Vector3(),identity=new T.Matrix4()
  const clip=new T.Matrix4(),frustum=new T.Frustum(),bound=new T.Sphere()
  const poseBytes=24*18*16*4,pose=reserve(poseBytes)
  const poses=new Float32Array(heap,pose,poseBytes/4)
  const attrOK=(attr,n,stride)=>!attr||attr.array instanceof Float32Array&&attr.itemSize===n&&
    (attr.data?.stride||0)===stride
  function lightStream(c,value){
    v[44]=c.r*value;v[45]=c.g*value;v[46]=c.b*value
  }
  function paint(g,m,o){
    if(!o.isMesh||m.transparent||m.isShaderMaterial||m.emissiveMap&&m.emissiveMap!==m.map||!m.depthWrite||!m.depthTest||
        m.wireframe||m.polygonOffset||!(m.isMeshLambertMaterial||m.isMeshStandardMaterial||m.isMeshBasicMaterial))return false
    const {position:p,normal,uv,color,wear,skinIndex,skinWeight}=g.attributes,ib=g.index
    const skinned=o.isSkinnedMesh,t=m.map,inst=o.isInstancedMesh,stride=p?.data?.stride||0
    const {start:first,count}=g.drawRange
    const tile=g.attributes.caseTile
    if(!p||p.count>maxPoints||tile&&(!inst||!t)||ib&&!(ib.array instanceof Uint16Array||ib.array instanceof Uint32Array)||
       !attrOK(p,3,stride)||!attrOK(normal,3,stride)||!attrOK(uv,2,stride)||!attrOK(color,3,stride)||
       t&&(!uv||t.rotation)||first<0||skinned&&(!m.userData.scars||!t||stride!==19||!wear||!skinIndex||!skinWeight||
       !attrOK(skinIndex,2,stride)||!attrOK(skinWeight,2,stride)||!attrOK(wear,4,stride)))return false
    const n=Math.min(count,(ib?ib.count:p.count)-first)
    if(n<=0)return true
    if(n%3)return false
    u[0]=upload(g,ib,n+first);u[1]=first;u[2]=n;u[3]=ib?.array.BYTES_PER_ELEMENT===2
    u[4]=upload(g,p);u[5]=upload(g,normal);u[6]=upload(g,uv);u[7]=m.vertexColors?upload(g,color):0
    if(ib&&!u[0]||!u[4]||normal&&!u[5]||uv&&!u[6]||m.vertexColors&&color&&!u[7])return false
    if(skinned){
      if(o.skeleton.boneMatrices.length>poses.length)return false
      poses.set(o.skeleton.boneMatrices)
      u[8]=upload(g,wear);u[9]=pose;u[10]=upload(g,skinIndex);u[11]=upload(g,skinWeight)
      u[17]=pixels(m.userData.scars)
      if(!u[8]||!u[10]||!u[11]||!u[17])return false
    }
    u[12]=stride;u[13]=Math.round(m.alphaTest*255);u[14]=m.side
    u[15]=skinned?2:m.isMeshBasicMaterial?3:1
    u[16]=t?pixels(t):0
    if(t&&!u[16])return false
    u[18]=!!t&&(t.repeat.x!==1||t.repeat.y!==1||t.offset.x!==0||t.offset.y!==0)
    u[19]=inst||!o.matrixWorld.equals(identity)
    v[20]=m.color.r;v[21]=m.color.g;v[22]=m.color.b;v[23]=m.opacity
    // Building signs and supply labels use the same texel for light and pigment.
    if(m.emissiveMap)lightStream(m.emissive,m.emissiveIntensity)
    else v[44]=v[45]=v[46]=0
    if(u[18]){
      v[40]=t.repeat.x;v[41]=t.repeat.y;v[42]=t.offset.x;v[43]=t.offset.y
    }
    let submitted=1
    if(inst){
      // Trees and fragments are submitted as groups. Avoid transforming
      // each invisible instance in groups that touch the edge of the view.
      if(!g.boundingSphere)g.computeBoundingSphere()
      submitted=0
      for(let i=0;i<o.count;i++){
        matrix.fromArray(o.instanceMatrix.array,i*16).premultiply(o.matrixWorld)
        if(!frustum.intersectsSphere(bound.copy(g.boundingSphere).applyMatrix4(matrix)))continue
        submitted++
        v.set(matrix.elements,24)
        if(tile){
          u[18]=1;v[40]=v[41]=.948/3
          v[42]=(tile.getX(i)+.026)/3;v[43]=(tile.getY(i)+.026)/3
        }
        if(o.instanceColor){
          const q=o.instanceColor.array
          v[20]=q[3*i]*m.color.r;v[21]=q[3*i+1]*m.color.g;v[22]=q[3*i+2]*m.color.b
        }
        e.mesh()
      }
    }else{
      v.set(o.matrixWorld.elements,24)
      e.mesh()
    }
    // Count the offloaded geometry in the in-game renderer statistics.
    if(submitted)renderer.info.update(n,4,submitted)
    return true
  }
  const triangle=new T.BufferGeometry()
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const uniforms={
    rgb:{value:null},depth:{value:null},weather:{value:scene.fog.color},density:{value:0},
    clip:{value:new T.Vector2()},solar:{value:null},sunView:{value:new T.Matrix4()},
    cone:{value:null},lampView:{value:new T.Matrix4()},flash:{value:new T.Color()},torch:{value:0}
  }
  // Write real depth, including when the renderer reserves a separate
  // foreground range. Smoke, debris, sparks and rain still meet the actors.
  const composite=new T.Mesh(triangle,new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 ray,sunRay;
      uniform mat4 sunView;
      void main(){
        ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        sunRay=mat3(sunView)*ray;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      #include <packing>
      uniform sampler2D rgb,depth,solar,cone;
      uniform vec2 clip;
      uniform float density,torch;
      uniform mat4 sunView,lampView;
      uniform vec3 weather,flash;
      varying vec3 ray,sunRay;
      void main(){
        ivec2 p=ivec2(gl_FragCoord.xy);
        float q=texelFetch(depth,p,0).r;
        if(q<=0.)discard;
        float d=clip.y*(1.-clip.x*q);
        gl_FragDepth=gl_DepthRange.near+gl_DepthRange.diff*d;
        vec3 c=texelFetch(rgb,p,0).rgb;
        vec3 light=sunView[3].xyz+sunRay/q;
        float mask=unpackRGBAToDepth(texture2D(solar,light.xy));
        float shade=mask<light.z-.0015?.86:1.10;
        vec3 colour=c*c*shade;
        if(flash.r>.0001){
          float radius=length(ray);
          float a=smoothstep(.875,.97,1./radius);
          if(torch>0.&&a>0.){
            vec4 v=lampView*vec4(ray/q,1.);
            vec3 tex=v.xyz/v.w;
            if(unpackRGBAToDepth(texture2D(cone,tex.xy))<tex.z-.0015)a*=.19;
          }
          colour+=c*flash*(a/(1.+4.5*radius/q));
        }
        float fog=density/q;
        gl_FragColor=vec4(mix(weather,colour,exp(-fog*fog)),1.);
      }`
  }))
  composite.renderOrder=999 // last opaque surface, before the sky
  composite.visible=composite.frustumCulled=false
  scene.add(composite)
  let w=0,h=0,slot=0
  const frames=[]
  function present(){
    // Rotate the upload targets so a software driver can finish a previous
    // frame while the next is submitted.
    slot=(slot+1)%3
    let frame=frames[slot]
    if(!frame||frame.rgb.image.width!==w||frame.rgb.image.height!==h){
      frame?.rgb.dispose();frame?.depth.dispose()
      frame=frames[slot]={
        rgb:new T.DataTexture(new Uint8Array(heap,e.buffer(),w*h*4),w,h),
        depth:new T.DataTexture(new Float32Array(heap,e.depth(),w*h),w,h,T.RedFormat,T.FloatType)
      }
    }
    const u=uniforms
    u.rgb.value=frame.rgb;u.depth.value=frame.depth
    frame.rgb.needsUpdate=frame.depth.needsUpdate=true
    u.clip.value.set(camera.near,camera.far/(camera.far-camera.near))
    u.density.value=scene.fog.density
    u.solar.value=sun.shadow.map?.texture
    u.sunView.value.multiplyMatrices(sun.shadow.matrix,camera.matrixWorld)
    u.flash.value.copy(lamp.color).multiplyScalar(lamp.intensity)
    u.cone.value=lamp.shadow.map?.texture
    u.torch.value=lamp.shadow.intensity
    u.lampView.value.multiplyMatrices(lamp.shadow.matrix,camera.matrixWorld)
  }

  const light=(p,c,value)=>{b[p]=c.r*value;b[p+1]=c.g*value;b[p+2]=c.b*value;b[p+3]=1}
  let direct
  function route(cam,world,geo,mat,obj,group){
    if(obj===composite)present()
    else if(cam===camera&&world===scene&&!group&&paint(geo,mat,obj))return
    direct.call(renderer,cam,world,geo,mat,obj,group)
  }
  function draw(){
    const target=renderer.getRenderTarget()
    if(!target||target.width*target.height>maxPixels)return renderer.render(scene,camera)
    w=a[0]=target.width;h=a[1]=target.height
    b[2]=camera.projectionMatrix.elements[0]*.5;b[3]=camera.projectionMatrix.elements[5]*.5
    b.set(camera.matrixWorldInverse.elements,4)
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    light(20,sky.color,sky.intensity/Math.PI)
    light(24,sky.groundColor,sky.intensity/Math.PI)
    light(28,sun.color,sun.intensity/Math.PI)
    scene.userData.lightAxis.toArray(b,32)
    fill.set(.32,.48,.81).applyQuaternion(camera.quaternion).toArray(b,36)
    b[40]=camera.near;b[41]=camera.far
    e.begin()
    direct=renderer.renderBufferDirect
    renderer.renderBufferDirect=route
    composite.visible=true
    try{renderer.render(scene,camera)}
    finally{
      renderer.renderBufferDirect=direct
      composite.visible=false
    }
  }
  return draw
}
