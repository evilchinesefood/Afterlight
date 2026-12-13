import {contacts} from './contacts.js'
import * as T from 'three';

// Original articulated infected. Dimensions are meters, with +Z forward.
// One indexed skin per actor. All garments, faces and accessories use the
// same small procedurally weathered material, including the eyes.
const tau = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const clamp = v => Math.min(1, Math.max(0, v));
function randomSource(s) {
  return () => {
    s = (Math.imul(1664525,s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let shared;
function weathered() {
  if (shared) return shared;
  const rand = randomSource(4121), n = 512, pixels = new Uint8Array(n*n*4);
  const heights = new Float32Array(n*n);
  for(let f=8; f<=n; f*=2) {
    const grid = Float32Array.from({length:f*f},rand);
    const sample = (x,y) => grid[(x%f)+(y%f)*f];
    for (let y=0; y<n; y++) for(let x=0; x<n; x++) {
      const u=x*f/n, v=y*f/n, i=u|0, j=v|0, a=u-i, b=v-j;
      heights[x+y*n] += (1-b)*((1-a)*sample(i,j)+a*sample(i+1,j))
                       + b*((1-a)*sample(i,j+1)+a*sample(i+1,j+1));
    }
  }
  // Green carries a roughness mask, red a height map. The atlas margin
  // is reserved for the tiny emissive eye highlights.
  const aux = new Uint8Array(pixels.length);
  heights.forEach((h,i) => {
    // Baked twill direction flips at each chevron. The diffuse and height
    // maps share the weave so close folds catch the same diagonal threads.
    const x=i%n,y=(i/n)|0;
    const weave=((x+(x&16?y:-y))&3)===0?-.084:.022;
    const k=i*4, v=clamp(.89+(h-3)*.17+weave);
    pixels[k] = Math.round(v*255);
    pixels[k+1] = Math.round(v**1.21*255);
    pixels[k+2] = Math.round(v**1.14*255);
    pixels[k+3] = 255;
    aux[k]=Math.floor(v*187);
    aux[k+1]=Math.round(206+rand()*48);
    aux[k+3]=255;
    if(i<n*n*.024) { pixels.fill(255,k,k+4); aux.fill(255,k,k+4); }
  });
  // Layered droplets, dried stains and gravity trails in the blue channel.
  // The same atlas is sampled at distinct scales on each part of the body.
  function drop(x,y,r,val,stretch=1) {
    for(let j=Math.floor(y-r*stretch); j<=y+r*stretch; j++) {
      for(let i=Math.floor(x-r); i<=x+r; i++) {
        const d=((i-x)**2+((j-y)/stretch)**2)/(r*r);
        if(d<1) {
          const k=((i+n)%n+((j+n)%n)*n)*4+2;
          aux[k]=Math.max(aux[k],val*(1-.24*d)*(.73+.27*rand()));
        }
      }
    }
  }
  for(let i=0;i<680;i++){
    const x=rand()*n,y=rand()*n,r=2+rand()**3*18;
    drop(x,y,r,rangeDrop(.6),1.5);
    for(let j=0;j<10;j++)
      drop(x+(rand()-.5)*r*4,y+(rand()-.5)*r*5,rand()*r*.39,rangeDrop(.5));
    if(i%3===0)drop(x,y-r*1.75,r*.108,rangeDrop(.8),18);
  }
  function rangeDrop(low){return (low+(1-low)*rand())*255;}
  // The skin is opaque. Pack the stain mask into the unused alpha channel
  // so the fast material can read the fabric and blood in one sample.
  for(let i=0;i<n*n;i++)pixels[4*i+3]=aux[4*i+2];
  const texture = data => {
    const tex = new T.DataTexture(data,n,n);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.generateMipmaps=true;
    tex.magFilter=T.LinearFilter;
    tex.minFilter=T.LinearMipmapLinearFilter;
    tex.needsUpdate=true;
    return tex;
  };
  const map=texture(pixels), detail=texture(aux);
  shared = new T.MeshStandardMaterial({map, vertexColors:true, roughnessMap:detail,
    bumpMap:detail, bumpScale:.0012});
  shared.customProgramCacheKey=()=>shared.userData.fast?'infected-fast':'infected';
  // Use a vertex attribute for unlit eyes so their intensity doesn't vary
  // when mipmaps blend the atlas down at a distance.
  shared.onBeforeCompile = shader => {
    // Each vertex belongs to one joint. The skeleton stays in model space,
    // so one matrix fetch replaces the standard four-way skinning blend.
    shader.vertexShader='attribute float stain; varying float stainLevel; varying float glint;\n'+shader.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nglint=step(abs(uv.y-.012),.0001); stainLevel=stain;')
      .replace('#include <skinbase_vertex>', 'mat4 jointMatrix = getBoneMatrix(skinIndex.x);')
      .replace('#include <skinnormal_vertex>', 'objectNormal = mat3(jointMatrix) * objectNormal;')
      .replace('#include <skinning_vertex>', 'transformed = (jointMatrix * vec4(transformed,1.)).xyz;');
    // Preserve dynamic light, shadow, fog and eye highlights in both modes.
    // At gameplay resolution use diffuse lighting and the color texture's
    // fabric grain instead of per-fragment microfacet and bump evaluation.
    if(shared.userData.fast)
      shader.fragmentShader=T.ShaderLib.lambert.fragmentShader.replace('#include <normal_fragment_maps>', '');
    shader.fragmentShader='varying float stainLevel; varying float glint;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>', `
        vec4 fabric = texture2D(map, vMapUv);
        diffuseColor.rgb *= fabric.rgb;
        float smear = fabric.a;
        float wet = smoothstep(.24,.89,smear*stainLevel+max(0.,stainLevel-.95)*.52);
        vec3 dried = vec3(.17,.011,.008)*(.32+smear);
        diffuseColor.rgb = mix(diffuseColor.rgb, dried, wet*.92);
      `).replace(
      '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=glint*vec3(1.47,.88,.31);')
    .replace('#include <opaque_fragment>', `
      // Forward scatter around the sunlit silhouette separates dark hair
      // and coat edges from the buildings. Use the existing lighting vectors.
      #if NUM_DIR_LIGHTS > 0
        float rim=1.-saturate(dot(normal,geometryViewDir));
        float backlit=saturate(-dot(geometryViewDir,directionalLights[0].direction));
        outgoingLight+=directionalLights[0].color*(.024*backlit*rim*rim*rim);
      #endif
      #include <opaque_fragment>
    `);
  };
  return shared;
}

// Every triangle moves rigidly with a single joint. Cull its back face in
// the bind pose by moving the eye into the 16 local bone frames instead of
// moving every vertex. The GPU still skins all surviving surfaces normally.
function skinVisibility(geom,root,starts,sizes){
  const p=geom.attributes.position.array,joints=geom.attributes.skinIndex.array;
  const src=geom.index.array,length=src.length,offset=starts[1];
  const planes=new Float32Array((length-offset)/3*4);
  const eye=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=offset,k=0;i<length;i+=3,k+=4){
    a.fromArray(p,src[i]*3);
    b.fromArray(p,src[i+1]*3).sub(a);
    c.fromArray(p,src[i+2]*3).sub(a);
    b.cross(c).normalize();
    b.toArray(planes,k);
    planes[k+3]=b.dot(a)-.00005;
  }
  const eyes=new Float32Array(root.skeleton.bones.length*4);
  // One dynamic range at the end of the LOD buffer avoids changing the
  // index object or re-uploading the high quality levels.
  const live=new Uint16Array(length+Math.max(...sizes.slice(1)));
  live.set(src);
  geom.userData.crowdIndices=live.subarray(offset,length);
  const ib=new T.BufferAttribute(live,1).setUsage(T.DynamicDrawUsage);
  geom.setIndex(ib);
  return (camera,lod)=>{
    root.worldToLocal(eye.copy(camera.position));
    const bones=root.skeleton.boneMatrices;
    for(let j=0,m=0;j<eyes.length;j+=4,m+=16){
      const x=eye.x-bones[m+12],y=eye.y-bones[m+13],z=eye.z-bones[m+14];
      eyes[j]=x*bones[m]+y*bones[m+1]+z*bones[m+2];
      eyes[j+1]=x*bones[m+4]+y*bones[m+5]+z*bones[m+6];
      eyes[j+2]=x*bones[m+8]+y*bones[m+9]+z*bones[m+10];
    }
    let n=length;
    const start=starts[lod],end=start+sizes[lod];
    for(let i=start,k=(start-offset)/3*4;i<end;i+=3,k+=4){
      const j=joints[4*live[i]]*4;
      if(eyes[j]*planes[k]+eyes[j+1]*planes[k+1]+eyes[j+2]*planes[k+2]<planes[k+3])continue;
      live[n++]=live[i];live[n++]=live[i+1];live[n++]=live[i+2];
    }
    geom.setDrawRange(length,n-length);
    ib.clearUpdateRanges();
    if(n>length){
      ib.addUpdateRange(length,n-length);
      ib.needsUpdate=true;
    }
  };
}

export function createInfected(seed=1,variant='walker') {
  const brute=variant==='brute',siren=variant==='siren',stalker=variant==='stalker';
  const rnd = randomSource((Math.imul(seed * 101001,23917)^12389475)>>>0);
  const choose = arr => arr[(rnd()*arr.length)|0];
  const range = (a,b) => a+rnd()*(b-a);
  const bones=[], pos=[], stains=[], indices=[], joints=[], weights=[], colors=[], uv=[];
  const near=[], mid=[], far=[], distant=[];
  function bone(parent,x,y,z) {
    const b=new T.Bone();
    b.position.set(x,y,z);
    b.userData.joint=bones.length;
    bones.push(b);
    if (parent) parent.add(b);
    b.userData.origin = new T.Vector3(x,y,z).add(parent?.userData.origin || new T.Vector3());
    return b;
  }
  const cache = new Map();
  function paint(c) {
    if (!cache.has(c)) cache.set(c,new T.Color(c));
    return cache.get(c);
  }
  const tint = (c,k) => paint(c).clone().multiplyScalar(k).getHex();
  const eye=0xfff1bc,iris=0x533e28;
  const vertex = (b,xyz,c,tone,u,v) => {
    const {x,y,z}=b.userData.origin;
    pos.push(x+xyz[0],y+xyz[1],z+xyz[2]);
    const ink=paint(c);
    colors.push(ink.r*tone,ink.g*tone,ink.b*tone);
    joints.push(b.userData.joint,0,0,0);
    weights.push(255,0,0,0);
    let exposure=0;
    if (b === head && xyz[2]>.015) {
      exposure=clamp((.17-xyz[1]) * 8)*1.1;
      if(Math.abs(xyz[0])>.047)exposure*=1.15;
    } else if (b===spine) {
      exposure=clamp(.55+xyz[1]*1.13+xyz[0]*injured);
    } else if (b===hips) exposure=.71;
    else if (legs.some(l=>l.shin===b||l.foot===b||l.thigh===b)) exposure=.57;
    else if (arms.some(a=>a.hand===b)) exposure=1.41;
    else exposure=.86;
    stains.push(c===eye||c===black||c===boneWhite||c===hair?0:exposure);
    const scale=b===head||b===jaw?2.3:1.48;
    const baseV=b===spine?.131:b===head?.21:.789;
    uv.push(.34+u*.1+(xyz[0]+xyz[2]*.53)*scale,c===eye?.012:baseV+v*.02+xyz[1]*scale);
  };
  // The coarser meshes share the original normals, stains, UVs and joints.
  // Connect fewer rings and spokes, omitting subpixel trim and small wounds.
  function reduced(out,first,n,rows,count,rings,cap=true) {
    let prev=first;
    for(let k=1;k<rings;k++) {
      const row=first+n*Math.round(k*(rows-1)/(rings-1));
      for(let j=0;j<count;j++) {
        const a=Math.round(j*n/count), b=Math.round((j+1)*n/count)%n;
        out.push(prev+a,prev+b,row+b,prev+a,row+b,row+a);
      }
      prev=row;
    }
    if(!cap)return;
    for(let j=1;j<count-1;j++) {
      const a=Math.round(j*n/count), b=Math.round((j+1)*n/count);
      out.push(first,first+b,first+a,prev,prev+a,prev+b);
    }
  }
  // Horizontal contours from bottom to top. Each contour specifies vertical
  // offset, half width, half depth, front offset, side offset, and occlusion.
  function loft(b,c,rows,n=10,warp=null) {
    let first=pos.length/3;
    const u0=rnd(), v0=range(.07,.35), stretch=range(1,1.65);
    for(let i=0;i<rows.length;i++) {
      const [y,rx,rz=rx,z=0,x=0,shade=1] = rows[i];
      for(let j=0;j<n;j++) {
        const a=tau*j/n;
        let p=[x+rx*sin(a),y,z+rz*cos(a)];
        if(warp) p=warp(p,a,i,j);
        const u=u0+(z+rz*cos(a)+x+rx*sin(a)*1.4)*stretch;
        const v=v0+Math.abs(y-rows[0][0])*.89;
        vertex(b,p,c,shade*range(.80,1.1)*(p[3]??1),u,v);
        if(i>0) {
          const l=first+n*(i-1)+j, r=l+(j===n-1?1-n:1);
          indices.push(l,r,r+n,l,r+n,l+n);
        }
      }
    }
    const top=first+n*(rows.length-1);
    // Tiny stitches, veins and hair locks end inside the surrounding
    // surface. Reinvest their end caps in the larger clothing details.
    if(rows.length!==2||rows[0][1]>.017||rows[1][1]>.017)
      for(let i=1;i<n-1;i++) indices.push(first,first+i+1,first+i,top,top+i,top+i+1);
    const width=rows.reduce((w,r)=>Math.max(w,r[1]),0);
    // Preserve hair tufts and the eye glint in the intermediate mesh,
    // then spend the remaining triangles on the silhouette and joints.
    const tuft=c===hair && rows.length===2 && width>.012 && first%3===0;
    const palm=arms.some(a=>a.hand===b) && width>=.03;
    const body=width>=.065;
    const highlight=c===eye && width>.003;
    // A closed ring on the inside of a shoulder, hip or knee is hidden
    // by its adjoining limb. Keep caps on exposed details and omit them
    // on the internal joins. Preserve hair, fingers, tooth and eye shapes.
    const face=b===head||b===jaw;
    const hairline=face&&c===hair&&rows.length>2;
    const gaze=c===eye||c===iris;
    const primary=b===hips&&width>=.1||b===spine&&width>=.135||
      legs.some(l=>b===l.thigh||b===l.shin)&&rows.length>=7||
      arms.some(a=>b===a.upper||b===a.lower)&&rows.length>=4&&width>.05;
    const quill=stalker&&b===spine&&width>=.034;
    const cap=(rows.length>2||width>=.03)&&(!primary||b===spine||b===hips||rows.length<9);
    if(width>=(face?.0045:.009)||gaze){
      const small=width<.03;
      const spokes=hairline?n:small?4:Math.max(5,Math.round(n*(face?.59:.53)));
      const rings=hairline?rows.length:Math.min(rows.length,Math.max(3,Math.round(rows.length*(face?.67:.55))));
      reduced(near,first,n,rows.length,spokes,rings,cap);
    }
    // Below 130 px, project the torso and shoulders with extra contours
    // while simplifying the small body details.
    if(width>=.044||palm||tuft||highlight||quill||face&&width>.027){
      const rings=rows.length>=7?(b===spine||b===head?5:4):Math.min(rows.length,3);
      const spokes=width>.13?8:body&&rows.length>=4?6:4;
      reduced(mid,first,n,rows.length,spokes,rings,cap);
    }
    if(width>=.05||palm||highlight||quill||face&&width>.037){
      const rings=rows.length>=7?(b===spine?4:3):Math.min(rows.length,3);
      reduced(far,first,n,rows.length,width>.13?6:4,rings,cap);
    }
    // At ~35 px tall the torso is seven pixels across. Keep all 16
    // articulated joints, quills and the actor's most visible accessories.
    if(primary||palm||quill||b===head&&width>=.067||b===jaw&&width>=.045||
       legs.some(l=>b===l.foot)&&rows.length>2||
       arms.some(a=>b===a.upper||b===a.lower)&&width>.05||
       b===spine&&width>=.065){
      reduced(distant,first,n,rows.length,4,Math.min(rows.length,primary&&rows.length>=9&&b!==spine?2:3),cap);
    }
  }
  function oval(b,c,x,y,z,w,h,d,n=8) {
    loft(b,c,[[-.94,.34],[-.58,.82],[0,1],[.6,.83],[.94,.34]].map(([t,r])=>
      [y+t*h,w*r,d*r,z,x,1+t*.22]),n);
  }
  function limb(b,c,from,to,r,tip=r,n=6) {
    const axis=new T.Vector3(to[0]-from[0],to[1]-from[1],to[2]-from[2]);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize());
    const v=new T.Vector3();
    loft(b,c,[[0,r],[axis.length(),tip]],n,p=>{
      v.fromArray(p).applyQuaternion(q);
      return [v.x+from[0],v.y+from[1],v.z+from[2]];
    });
  }

  const height=brute?range(2.13,2.23):siren?range(1.8,1.94):stalker?range(1.64,1.75):range(1.66,1.98);
  const build=brute?range(1.47,1.56):siren||stalker?range(.8,.9):range(.81,1.26),bulk=build**1.26;
  const skin=choose([0xb2ac91,0x878879,0xc1b39c,0xb0aaa2,0x93877a,0x837c66,0x737967,0x847469]);
  const pallor=tint(skin,1.05), hollow=tint(skin,.32), bruise=0x5a3937;
  const raw=0x93231c, clot=0x4c1616, black=0x1d1416, boneWhite=0xd4c2a4;
  const hair=choose([0x251d19,0x47372c,0x655449,0x333132,0x7b6950,0x3b2c21,0x252628]);
  const outfit=brute?'vest':siren?'tee':stalker?'hood':choose(['uniform','hood','shirt','work','vest','biker','tee']);
  const coat=choose([0x7d342e,0x42647a,0x494a50,0x62716a,0x798795,0x90463a,0x44503e,0x99948b,0xc2b39c,0x415254,0x6f525d,0x9d733f]);
  const jacket=brute?0x423f36:siren?0xb8eedb:stalker?0x891d2b:outfit==='uniform'?0x294256:outfit==='biker'?0x302f2d:coat;
  const top=brute?0xff7329:outfit==='vest'?choose([0xd97426,0xa5a94a]):jacket;
  const pants=siren?0x569e97:outfit==='uniform'?0x343b43:choose([0x424244,0x3e5462,0x393f4a,0x66574a,0x454a3e,0x383536,0x586575]);
  const shoes=choose([0x2f2926,0x382f2d,0x434347,0x574336]);
  let jaw;
  const hips=bone(null,0,.947,0), spine=bone(hips,0,.047,0), head=bone(spine,0,.54,.067);
  const side=[-1,1], legs=[], arms=[];
  const gait=rnd()*tau, lurch=stalker?.36:siren?.1:range(.105,.32), tilt=range(-.29,.29);
  const injured=choose(side);
  const sleeve= ['hood','uniform','biker','work'].includes(outfit);
  const belt=0x302723;
  loft(hips,pants,[[-.1,.117*build,.062,0,0,.72],[-.066,.164*build,.129,-.011],[.024,.154*build,.119]],14);
  loft(hips,belt,[[.003,.159*build,.124],[.043,.16*build,.12]],14);
  oval(hips,0x817664,0,.018,.123,.035,.019,.012,6);
  for(const s of side) {
    const thigh=bone(hips,s*.082*build,-.01,0), shin=bone(thigh,0,-.435,0), foot=bone(shin,0,-.407,0);
    legs.push({thigh,shin,foot,s});
    const width=build**.58;
    const ripped=rnd()<.3;
    loft(thigh,pants,[[-.474,.051,.061,0,0,.66],[-.435,.069,.075,.008,0,.79],[-.409,.071,.074,.009],
      [-.394,.067,.07,.003,0,.6],[-.35,.082,.084,-.007],[-.333,.075,.08,0,0,.85],
      [-.244,.078,.091],[-.113,.09,.111,-.014],[-.042,.093,.115,-.008,0,.64],[.026,.067,.091,0,0,.5]],
      11,p=>[p[0]*width,p[1],p[2]*width]);
    if(ripped) {
      oval(thigh,clot,.003,-.393,.073*width,.044,.028,.008);
      oval(thigh,raw,.004,-.393,.078*width,.026,.014,.006);
      limb(thigh,tint(pants,1.6),[-.036,-.405,.076*width],[.032,-.395,.085*width],.003,.002);
    }
    if(outfit==='work'||outfit==='uniform'||outfit==='vest') {
      oval(thigh,tint(pants,.78),s*.081*width,-.226,0,.023,.081,.069);
      oval(thigh,tint(pants,1.17),s*.091*width,-.18,0,.019,.031,.074);
    }
    loft(shin,pants,[[-.413,.066,.079],[-.384,.075,.079],[-.373,.068,.065,0,0,.6],
      [-.35,.07,.071,.007],[-.335,.056,.068,0,0,.6],[-.275,.06,.067],
      [-.167,.068,.077,-.01],[-.1,.076,.077,-.011],[-.053,.069,.075,0,0,.68],[.003,.068,.071],[.046,.061,.064]],10,
      (p,a,i)=>[p[0]*width,p[1]+.008*cos(a*3+i),p[2]*width]);
    loft(foot,0x221f1c,[[-.095,.069,.151,.061],[-.07,.071,.15,.061]],10);
    loft(foot,shoes,[[-.071,.071,.15,.061],[-.036,.071,.148,.061],[.002,.066,.106,.026],[.058,.062,.072]],10);
    for(let i=0;i<3;i++)limb(foot,tint(shoes,1.92),[-.039,-.01+i*.011,.137-i*.017],[.039,-.01+i*.011,.137-i*.017],.005);
  }

  const torso=[[-.047,.16,.129,0,0,.73],[.017,.164,.13],[.038,.15,.121,0,0,.68],
    [.081,.157,.123],[.11,.138,.11,0,0,.72],[.17,.154,.123],[.27,.178,.13,.006],
    [.358,.194,.138,.003],[.402,.193,.119,-.009],[.44,.172,.103,-.012],[.469,.073,.073,0,0,.57]];
  const tear=range(.12,.88), cx=range(-.8,.8);
  loft(spine,top,torso,22,(p,a,i,j)=>{
    const fold=.0029*sin(a*8+p[1]*17);
    return [p[0]*build+fold,p[1]+(i===0?rnd()*.045:.007*sin(a*2+i*.5)),p[2]*bulk+fold,
      1-.23*(sin(8*a+p[1]*17)**4)-.25*(j===0&&outfit!=='tee')];
  });
  function surface(a,y,out=.006) {
    let i=1;
    while(i<torso.length-1 && y>torso[i][0]) i++;
    const lo=torso[i-1], hi=torso[i], k=clamp((y-lo[0])/(hi[0]-lo[0]));
    const val=j=>(lo[j]||0)*(1-k)+(hi[j]||0)*k;
    return [(val(1)*build+out)*sin(a),y,(val(2)*cos(a)+val(3))*bulk+out*cos(a)];
  }
  function patch(c,a0,a1,y0,y1,depth=.006,ragged=0,steps=5) {
    let first=pos.length/3;
    for(let i=0;i<=steps;i++) {
      const a=a0+(a1-a0)*i/steps;
      for(let k=0;k<2;k++){
        const y=(k?y1:y0)+range(-ragged,ragged);
        vertex(spine,surface(a,y,depth),c,range(.8,1.12),i/steps*.25,y+.21);
      }
      const m=first+i*2;
      if(i>0) indices.push(m-2,m,m+1,m-2,m+1,m-1);
      if(i>0 && (i%2===0 || i===steps)) {
        const prev=m-(i%2?2:4);
        near.push(prev,m,m+1,prev,m+1,prev+1);
        mid.push(prev,m,m+1,prev,m+1,prev+1);
        if(steps>5 && (i%4===0 || i===steps)) {
          const from=m-2*((i-1)%4+1);
          far.push(from,m,m+1,from,m+1,from+1);
          if(steps>12)distant.push(from,m,m+1,from,m+1,from+1);
        }
      }
    }
  }
  if(outfit==='vest') {
    for(const y of [.128,.217]) patch(0xcac7b6,-Math.PI,Math.PI,y,y+.036,.015,0,34);
    for(const s of side) for(let i=0;i<5;i++)
      patch(0xcac7b6,.67*s-.126,.67*s+.126,.244+i*.039,.285+i*.039,.01);
  }
  if(outfit==='hood') {
    oval(spine,tint(top,.68),0,.436,-.088,.184*build,.113,.104);
    oval(spine,top,0,.461,-.067,.165*build,.106,.096);
    for(const s of side) limb(spine,0x938270,surface(s*.3,.426),surface(s*.31,.312),.005);
  }
  if(outfit!=='tee'&&outfit!=='hood') {
    for(let i=0;i<7;i++) {
      patch(tint(top,.58),-.069,.069,.027+i*.055,.082+i*.055,.007,0,2);
      const p=surface(.014,.047+i*.055,.01);
      oval(spine,0x8c8573,...p,.006,.006,.006,5);
    }
    for(const s of side) {
      limb(spine,tint(top,1.25),surface(s*.36,.369,.018),[s*.078*build,.452,.062*bulk],.005,.049,5);
      patch(tint(top,.72),s*.66-.31,s*.66+.31,.23,.322,.011);
      patch(tint(top,1.14),s*.66-.32,s*.66+.32,.297,.333,.016);
    }
    if(outfit==='uniform') patch(0xbaa26c,-.86,-.51,.35,.375,.011);
  }
  loft(spine,skin,[[.423,.078,.08,.01,0,.44],[.484,.069,.072,.032],[.574,.063,.066,.055,0,.42]],12);
  loft(spine,tint(top,.63),[[.427,.106,.097,.004],[.478,.092,.086,.006]],12);
  for(const s of side)limb(spine,tint(skin,.75),[s*.025,.454,.081],[s*.051,.556,.092],.007,.016);

  // Jagged stained fabric. Each streak follows the shape of the torso.
  function wound(a,y,size) {
    patch(clot,a-size*3.14,a+size*3.14,y-size*.5,y+size*.52,.011,size*.53,12);
    patch(raw,a-size*2.08,a+size*2.08,y-size*.19,y+size*.26,.013,size*.28,8);
    for(let i=0;i<9;i++) {
      const b=a+range(-1.98,1.98)*size;
      let p=surface(b,y,.011);
      for(let j=1,n=range(1,5);j<=n;j++){
        const q=surface(b+.04*sin(j),Math.max(0,y-size*.56*j),.010);
        limb(spine,i%4?clot:raw,p,q,.004*(1-j/6),.003*(1-j/6),4);
        p=q;
      }
    }
  }
  wound(cx,.382,.064);
  if(tear>.3) wound(-cx*1.3,.185,range(.04,.09));
  for(const s of side){
    const upper=bone(spine,s*.192*build,.386,-.005),lower=bone(upper,0,-.3,0),hand=bone(lower,0,-.25,0);
    arms.push({s,upper,lower,hand});
    const size=build**.59, exposed=!sleeve || (s===injured&&tear>.43);
    const distort=(p,a,i)=>[p[0]*size,p[1]+.004*cos(i+a*4),p[2]*size];
    loft(upper,jacket,[[exposed?-.193:-.315,.062,.067,0,0,.7],[exposed?-.156:-.274,.071,.076],
      [-.115,.069,.076],[-.066,.076,.085],[.002,.081,.09],[.048,.068,.071],[.071,.034,.045]],10,
      (p,a,i)=>{if(i===0&&exposed)p[1]+=range(-.055,.025); return distort(p,a,i);});
    if(exposed) {
      loft(upper,skin,[[-.317,.042],[-.285,.049],[-.222,.057],[-.156,.056,.055,0,0,.54]],9,distort);
    }
    if(outfit==='uniform'||outfit==='work'){
      oval(upper,0x242d30,s*.073*size,-.081,0,.011,.053,.043);
      oval(upper,0xb09463,s*.081*size,-.078,0,.008,.027,.02,5);
    }
    loft(lower,exposed?skin:jacket,[[-.249,.034],[-.214,.035],[-.19,.034],[-.104,.047],[-.057,.053,.051,-.005],[.017,.047],[.039,.03]],9,
      (p,a,i)=>{if(!exposed) {p[0]*=1.31;p[2]*=1.31;}return distort(p,a,i);});
    if(!exposed) loft(lower,tint(jacket,.62),[[-.242,.047],[-.203,.05]],10,distort);
    if(exposed||s===injured) {
      const w=size*(exposed?.047:.061);
      oval(lower,clot,s*w*.52,-.091,w*.55,w*.41,.058,w*.52);
      oval(lower,raw,s*w*.64,-.086,w*.71,w*.25,.032,w*.26);
      limb(lower,clot,[s*w*.81,-.086,w*.72],[s*w*.62,-.217,w*.5],.008,.002);
    }
    oval(hand,skin,0,-.042,0,.03,.066,.05,8);
    limb(hand,skin,[0,-.038,.028],[-s*.025,-.069,.069],.019,.014);
    limb(hand,hollow,[-s*.025,-.069,.069],[-s*.046,-.104,.064],.014,.009);
    for(let i=0;i<4;i++) {
      const z=-.038+i*.025, l=range(.037,.054), curl=range(.016,.045);
      const p=[0,-.076,z],q=[-s*.007,-.076-l,z*1.46],r=[-s*curl,-.096-l,z*1.48];
      limb(hand,i%3?skin:clot,p,q,.012,.01,6);
      limb(hand,i%3?tint(skin,.66):raw,q,r,.011,.006,6);
      limb(hand,black,r,[r[0]-s*.009,r[1]-.002,r[2]],.006,.001,5);
    }
  }
  // A gaunt skull with recessed orbits, a separate jaw and layered teeth.
  jaw=bone(head,0,.055,.022);
  const breadth=range(.9,1.08), lowerFace=range(.84,1.09);
  const scalp=[
    [-.004,.039*lowerFace,.036,.037,0,.37],
    [.017,.059*lowerFace,.059,.031,0,.53],
    [.047,.066*lowerFace,.084,.027,0,.59],
    [.063,.072,.088,.025,0,.75],
    [.083,.081,.094,.024,0,1],
    [.104,.082,.091,.015,0,.58],
    [.121,.084,.102,.019,0,1.11],
    [.144,.084,.103,.019,0,1.12],
    [.172,.078,.098,.017],
    [.197,.059,.078,.013],
    [.21,.029,.039,.014]
  ];
  loft(head,skin,scalp,17,(p,a,i)=>{
    const gaunt=(i===2||i===3)&&Math.abs(sin(a))>.52;
    const temple=i>5&&i<9&&Math.abs(sin(a))>.82;
    const cheek=i===4&&cos(a)>.3;
    return [p[0]*breadth*(temple?.96:1),p[1],p[2]-(gaunt?.012:0)+(cheek?.004:0),
      gaunt?.42:temple?.68:cheek?1.26:1];
  });
  const oneEye=rnd()<.22, woundSide=choose(side);
  for(const s of side) {
    const injuredEye=oneEye&&s===woundSide;
    const x=s*.035*breadth;
    oval(head,skin,s*.079*breadth,.078,.003,.013,.031,.017);
    oval(head,hollow,s*.089*breadth,.079,.007,.006,.019,.013);
    oval(head,injuredEye?clot:hollow,x,.098,.098,.035,.025,.017,9);
    oval(head,black,x,.101,.105,.028,.016,.014,9);
    if(!injuredEye) {
      oval(head,0xcaa675,x,.099,.112,.015,.0095,.011,9);
      oval(head,eye,x,.099,.119,.009,.007,.006,8);
    } else {
      limb(head,raw,[x-.015,.123,.111],[x+.016,.084,.116],.008,.004);
      limb(head,clot,[x+.005,.099,.126],[x,.037,.114],.008,.003);
    }
    // Overhanging frown and high cheekbones.
    limb(head,pallor,[s*.006,.116,.114],[s*.058,.129,.088],.013,.016,8);
    limb(head,skin,[s*.044,.124,.095],[s*.073*breadth,.114,.062],.016,.009,7);
    limb(head,hair,[s*.012,.122,.125],[s*.052,.136,.103],.003,.0025,6);
    limb(head,skin,[s*.018,.086,.109],[s*.062,.083,.083],.008,.014,7);
    limb(head,pallor,[s*.041,.08,.094],[s*.069*breadth,.085,.071],.015,.013);
    limb(head,bruise,[s*.021,.073,.111],[s*.047,.042,.091],.005,.005);
    limb(head,skin,[s*.02,.073,.11],[s*.048,.044,.091],.014,.013);
    if(s===woundSide) {
      oval(head,clot,s*.051,.049,.089,.019,.024,.018);
      limb(head,raw,[s*.043,.02,.099],[s*.058,.064,.101],.017,.003);
      limb(head,raw,[s*.036,.038,.107],[s*.072*breadth,.071,.084],.012,.002);
      limb(head,clot,[s*.061,.048,.097],[s*.043,.001,.089],.006,.003);
    }
  }
  // Hollowed nasal bridge and nostrils.
  loft(head,skin,[[.061,.009,.008,.118],[.069,.017,.014,.127],
    [.08,.012,.014,.124],[.108,.009,.009,.117],[.123,.013,.009,.112]],8);
  for(const s of side){
    oval(head,skin,s*.013,.069,.121,.011,.01,.013);
    oval(head,black,s*.011,.066,.132,.005,.004,.004,5);
  }
  oval(head,clot,0,.036,.104,.051,.024,.019,11);
  oval(head,black,0,.026,.106,.043,.028,.02,11);
  for(let i=-3;i<=3;i++){
    if(rnd()<.12) continue;
    const x=i*.0098, z=.123-i*i*.00087;
    limb(head,boneWhite,[x,.05,z],[x,.05-range(.009,.015),z+.002],.0058,.0052,5);
    limb(jaw,0xb09878,[x,-.043,z-.019],[x,-.043+range(.008,.012),z-.016],.0052,.0047,5);
  }
  oval(jaw,tint(skin,.72),0,-.049,.069,.048,.023,.032,10);
  oval(jaw,clot,0,-.048,.091,.041,.016,.016,10);
  oval(jaw,black,0,-.034,.075,.041,.024,.025,9);
  for(const s of side){
    limb(jaw,s===woundSide?clot:skin,[s*.045,-.003,.013],[s*.031,-.046,.076],.023,.019,7);
    for(let i=0;i<3;i++){
      const x=range(0,.034)*s;
      limb(jaw,i===2?raw:clot,[x,-.042,.104],[x,-range(.06,.073),.086],.005,.002,5);
    }
  }
  const hairstyle=brute||siren?'bald':stalker?'shaved':choose(['bald','comb','shag','shaved','hawk','receding','fringe','cap','long','beanie']);
  if(hairstyle!=='bald'&&hairstyle!=='hawk'){
    const short=['shaved','receding','cap','beanie'].includes(hairstyle);
    const starting=hairstyle==='receding'?.182:.148;
    const w=short?.003:.009;
    loft(head,hair,[[starting,.085+w,.105+w,.018],[.18,.078+w,.097+w,.016],[.202,.059+w,.078+w,.012],
      [.215,.034+w,.045+w,.012],[.216+w,.012,.016,.012]],18,(p,a,i)=>[
      p[0]*breadth, p[1]-(i===0?.132*Math.pow((1-cos(a))*.5,1.3)+range(0,.014):0), p[2]]);
    if(!short) for(let i=0;i<36;i++){
      const a=i*tau/36+range(-.04,.04);
      const long=hairstyle==='long'||hairstyle==='shag';
      const fringe=hairstyle==='fringe'||hairstyle==='shag';
      const swept=hairstyle==='comb';
      const t=(.5-.5*cos(a));
      const end=.159-(long?(hairstyle==='long'?.29:.193):.145)*t-rnd()*.026-(fringe?.036:0);
      const p=[sin(a)*.076*breadth,.182+range(-.019,.014),.019+cos(a)*.097];
      const q=[sin(a)*.091*breadth+(swept?.03:0),end,.023+cos(a)*.108];
      const bend=[sin(a)*.086*breadth+.002,(end+.186)*.5,.015+cos(a)*.105];
      limb(head,tint(hair,range(.72,1.55)),p,bend,.017,.013,5);
      limb(head,tint(hair,range(.64,1.33)),bend,q,.013,.001,5);
    }
    if(hairstyle==='cap'||hairstyle==='beanie'){
      const hat=choose([0x8d3f31,0x2d373c,0x4e523e,0x303346]);
      loft(head,hat,[[.137,.108,.134,.018],[.184,.105,.13,.018],
        [.212,.082,.102,.016],[.229,.057,.075,.016],[.238,.022,.031,.013]],16,
        (p,a)=>[p[0]*breadth,p[1]+.016*cos(a)-.012*sin(a),p[2]]);
      if(hairstyle==='cap') {
        oval(head,hat,0,.149,.134,.096,.009,.074,14);
        oval(head,tint(hat,.6),0,.24,.012,.013,.008,.013);
        oval(head,0xb8ad90,0,.188,.139,.02,.017,.005,5);
      } else {
        loft(head,tint(hat,.67),[[.13,.113,.142,.018],[.177,.113,.141,.018]],16,
          (p,a)=>[p[0]*breadth,p[1]+.016*cos(a)-.012*sin(a),p[2]]);
      }
    }
  } else if(hairstyle==='hawk') {
    for(let i=0;i<33;i++){
      const a=i*.086-1.68, x=range(-.019,.019);
      limb(head,hair,[x,.124+.08*cos(a),.014+.084*sin(a)],
        [x,.127+range(.111,.149)*cos(a),.013+.118*sin(a)],.019,.002,5);
    }
  } else {
    for(let i=0;i<5;i++) {
      const x=range(-.045,.045);
      limb(head,i===2?raw:clot,[x,.157,.118-x*x*8],[x+.014,.187,.094-x*x*8],.003,.001,5);
    }
  }

  // A few large silhouettes read through fog and remain in coarse meshes.
  // Pieces share the skin, rig and atlas with the standard mixed outfits.
  if(brute){
    const yellow=choose([0xffbf1c,0xf3c928,0xf99a11]);
    loft(head,yellow,[[.141,.118,.142,.018],[.164,.119,.14,.016],[.211,.097,.118,.005],
          [.235,.066,.08],[.245,.039,.049]],16);
    loft(head,yellow,[[.138,.134,.174,.028],[.15,.134,.174,.028]],16);
    loft(head,0x363632,[[.153,.121,.145,.018],[.168,.12,.14,.016]],16);
    for(const s of side){
      limb(head,yellow,[s*.032,.218,.103],[s*.032,.249,-.031],.011,.008,6);
      oval(head,black,s*.104,.106,.007,.037,.06,.042);
      // Heavy fabric panels, kneepads and reflective armbands.
      oval(arms[(s+1)/2].upper,0x4b4d4d,s*.021,.01,0,.116,.11,.134);
      loft(arms[(s+1)/2].lower,0x473f38,[[-.218,.061],[-.183,.065],[-.074,.084]],8);
      loft(arms[(s+1)/2].lower,yellow,[[-.17,.069],[-.142,.076]],8);
      oval(legs[(s+1)/2].shin,black,0,-.03,.082,.081,.106,.067);
      patch(0xebe7b7,s*.63-.11,s*.63+.11,.12,.43,.021,0,8);
    }
  }else if(siren){
    // Swollen throat and cheek sacs rise above the faded scrub collar.
    oval(spine,0x78212b,0,.465,.099,.11,.084,.086,10);
    for(const s of side){
      for(let i=0;i<6;i++){
        const t=i/5,r=range(.032,.055);
        oval(spine,choose([0xde4938,0xc53026,0x8d231e]),s*(.057+t*.086),
             .494+sin(t*3)*.042,.116-t*.071,r,r*1.23,r,7);
        oval(spine,0xe89965,s*(.057+t*.086),.505+sin(t*3)*.042,.11-t*.071+r,r*.36,r*.35,r*.22,5);
      }
      limb(head,clot,[s*.063,.038,.071],[s*.104,.117,.018],.043,.028,7);
      limb(head,raw,[s*.064,.033,.071],[s*.088,.139,-.011],.03,.01,6);
    }
    patch(0x2f6f70,.2,.86,.266,.371,.023,0,7);
    patch(0xf6efd7,.448,.612,.271,.362,.029,0,5);
    patch(0xf6efd7,.288,.772,.301,.334,.029,0,5);
  }else if(stalker){
    // Bone quills break up the crouched silhouette of the torn jacket.
    for(const s of side){
      for(let i=0;i<5;i++){
        const a=i*.043,tail=.085+rnd()*.1;
        limb(spine,tint(boneWhite,range(.69,1.13)),
          [s*(.15-a*.68),.404+a*.28,-.04],[s*(.223-a*.78),.49+tail-a*.36,-.18-a],.036,.001,6);
      }
      for(let i=0;i<3;i++){
        const b=arms[(s+1)/2].lower
        limb(b,boneWhite,[s*.038,-.07-i*.056,.012],[s*.134,-.021-i*.068,-.085],.025,.002,6)
      }
      patch(0xe9c094,s*.81-.082,s*.81+.082,.04,.417,.014,0,9);
    }
  }

  // Close-up details only. Broken capillaries, eyelid folds, sclera rings,
  // chipped teeth and creases follow the curvature of the original skull.
  const ash=tint(skin,.59), scar=tint(skin,.73);
  for(const s of side){
    const x=s*.035*breadth;
    if(!oneEye||s!==woundSide){
      limb(head,ash,[x-s*.017,.102,.117],[x,.109,.123],.0028,.0033,5);
      limb(head,ash,[x,.109,.123],[x+s*.017,.104,.113],.0033,.002,5);
      limb(head,bruise,[x-s*.014,.097,.118],[x,.089,.119],.0014,.0025,5);
      limb(head,bruise,[x,.089,.119],[x+s*.017,.096,.115],.0025,.0014,5);
      oval(head,iris,x,.099,.125,.0036,.004,.0015,6);
      oval(head,eye,x+.001,.101,.126,.0016,.0016,.001,5);
    }
    limb(head,scar,[s*.009,.136,.122],[s*.037,.145,.111],.002,.0011,5);
    limb(head,ash,[s*.008,.147,.122],[s*.02,.155,.118],.0011,.0006,4);
    limb(head,bruise,[s*.067,.118,.088],[s*.055,.098,.112],.0017,.0011,4);
    limb(head,bruise,[s*.055,.098,.112],[s*.065,.078,.093],.0011,.0005,4);
    limb(head,hollow,[s*.017,.061,.123],[s*.036,.046,.113],.0029,.0015,5);
    limb(head,bruise,[s*.003,.054,.122],[s*.028,.048,.12],.004,.0024,5);
    limb(jaw,clot,[s*.006,-.045,.108],[s*.033,-.046,.103],.005,.002,5);
    if(s===woundSide){
      limb(head,boneWhite,[x,.045,.114],[s*.05,.051,.106],.003,.001,5);
      limb(head,raw,[s*.056,.063,.099],[s*.061,.058,.096],.0033,.0014,4);
    }
  }
  const hanging=siren?.21:range(-.046,.095);
  // Cut strips around the actual ribcage instead of floating rectangular
  // patches. The middle ridge catches light and the edges simulate piping.
  function band(a0,a1,y0,y1,width,material,depth,steps=7){
    const first=pos.length/3;
    for(let i=0;i<=steps;i++){
      const t=i/steps,a=a0+(a1-a0)*t,y=y0+(y1-y0)*t;
      for(let j=0;j<3;j++){
        const p=surface(a+(j-1)*width,y,depth+(j===1?.005:0));
        vertex(spine,p,material,j===0?.56:j===2?.82:1.34,j*.13,y+.21);
      }
      if(!i)continue;
      const r=first+i*3;
      for(let k=r;k<r+2;k++)indices.push(k-3,k-2,k+1,k-3,k+1,k);
      if(i%2===0||i===steps){
        const l=r-(i%2?3:6);
        near.push(l,l+2,r+2,l,r+2,r);
        if(width>.079)mid.push(l,l+2,r+2,l,r+2,r);
        if(width>.12&&(i%4===0||i===steps)){
          const m=r-3*((i-1)%4+1);
          far.push(m,m+2,r+2,m,r+2,r);
          distant.push(m,m+2,r+2,m,r+2,r);
        }
      }
    }
  }
  const canvas=0x39332b,steel=0xbdb39e;
  if(outfit==='vest'){
    // Worn high-visibility harness and shoulder clips.
    for(const s of side){
      band(s*.73,s*.61,.022,.442,.165,canvas,.024,10);
      band(s*.73,s*.61,.023,.438,.081,brute?0xf2b13d:0xe2dd8e,.031,10);
      patch(steel,s*.66-.19,s*.66+.19,.26,.295,.04,0,3);
      patch(0x36342b,s*.66-.115,s*.66+.115,.267,.287,.044,0,2);
    }
  }else if(outfit==='shirt'){
    // A torn tie drapes to one side beneath a split shirt collar.
    band(injured*.22,0,.071,.38,.152,0x69252b,.021,10);
    band(.012,0,.376,.43,.136,0x431f26,.029,3);
    for(const s of side)band(s*.17,s*.51,.355,.436,.136,tint(top,1.33),.026,3);
    for(let i=0;i<4;i++){
      const y=.11+i*.067;
      const a=injured*.22*(.38-y)/.31;
      patch(0x9e715d,a-.125,a+.125,y,y+.007,.029,0,2);
    }
  }else{
    // Diagonal pack webbing with a two-tone strap adjuster.
    const strap=siren?0x2c605b:outfit==='uniform'?0x171f24:canvas;
    band(-1.12,.82,.023,.431,.143,strap,.022,11);
    band(-1.03,.88,.023,.431,.02,tint(strap,2.3),.028,11);
    patch(steel,.21,.57,.326,.372,.035,0,3);
    patch(strap,.26,.51,.333,.364,.039,0,2);
    if(outfit==='uniform'||outfit==='work'){
      patch(0x202527,-1.06,-.42,.199,.33,.03,0,5);
      patch(0x515957,-1.09,-.4,.305,.342,.038,0,5);
      patch(0xe2b968,-.98,-.72,.25,.304,.042,0,3);
      patch(0x394651,-.92,-.78,.268,.288,.046,0,2);
    }
  }
  // Small tears and creases along the brow lend asymmetry to the face.
  for(const s of side){
    const z=.127;
    limb(head,scar,[s*.011,.139,z],[s*.046,.156,.103],.0022,.0014,4);
    limb(head,pallor,[s*.016,.134,z],[s*.046,.148,.103],.0025,.001,4);
    if(woundSide===s){
      limb(head,clot,[s*.043,.146,.115],[s*.024,.119,.119],.004,.002,5);
      limb(head,raw,[s*.024,.12,.12],[s*.034,.079,.118],.002,.001,4);
    }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('stain',new T.Float32BufferAttribute(stains,1));
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  // Sixteen rigid joints fit in bytes. Normalized weights still read as
  // [1,0,0,0] on the CPU as well as through WebGL.
  geom.setAttribute('skinIndex',new T.Uint8BufferAttribute(joints,4));
  geom.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  // Preload all detail levels in one buffer for the high quality preset.
  const sizes=[indices.length,mid.length,far.length,distant.length,near.length];
  const starts=[0];
  for(let i=1;i<sizes.length;i++)starts.push(starts[i-1]+sizes[i-1]);
  geom.setIndex(indices.concat(mid,far,distant,near));
  geom.setDrawRange(0,sizes[0]);
  const root=new T.SkinnedMesh(geom,weathered());
  hips.updateMatrixWorld(true);
  root.bindMode=T.DetachedBindMode;
  root.bind(new T.Skeleton(bones),new T.Matrix4());
  const cull=skinVisibility(geom,root,starts,sizes);
  let level=0;
  root.onBeforeRender=(renderer,scene,camera)=>{
    const distance=camera.position.distanceTo(root.position);
    const pixels=renderer.domElement.height*camera.projectionMatrix.elements[5]*height/(2*distance);
    // Use projected size, including the extra magnification when aiming.
    // Hysteresis prevents flicker at the detail boundaries.
    const size=scene.userData.fast?pixels*.84:pixels;
    level=size>(level===0?116:130)?0:size>(level<=1?64:73)?1:size>(level<=2?34:40)?2:3;
    const lod=scene.userData.fast&&level===0?4:level;
    if(scene.userData.fast)cull(camera,lod);
    else geom.setDrawRange(starts[lod],sizes[lod]);
  };
  root.receiveShadow=true;
  root.scale.setScalar(height/1.733);
  root.boundingSphere=new T.Sphere(new T.Vector3(0,.82,0),1.49);
  root.userData.appearance={hairstyle,outfit,variant};
  const contact=contacts(root,hips,spine,head,arms,legs,build);
  root.userData.impact=0;
  let last=0, cycle=gait, pending=false;
  let ability=0,poseSpeed=0,poseAttack=0,poseFlinch=0,poseDeath=0;
  function animate(time,speed=0,attack=0,flinch=0,death=0,special=0) {
    if(time===0){last=poseSpeed=0;cycle=gait;level=0;}
    ability=special;
    const dt=Math.min(.12,Math.max(0,time-last));
    last=time;
    // Distance-driven stride with an uneven cadence on the injured side.
    cycle+=dt*(3.1+speed*2.85)*clamp(speed*1.36)*(1-.105*injured*cos(cycle));
    speed=poseSpeed+(speed-poseSpeed)*(1-Math.exp(-20*dt));
    poseSpeed=speed;poseAttack=attack;poseFlinch=flinch;poseDeath=death;
    pending=true;
  }
  // Three updates a skeleton only after the mesh passes frustum culling.
  // Keep the walk cycle advancing during every simulation tick, but evaluate
  // and upload a single pose for the next frame in which this actor is seen.
  const upload=root.skeleton.update.bind(root.skeleton);
  root.skeleton.update=()=>{
    if(!pending)return;
    pose(last,poseSpeed,poseAttack,poseFlinch,poseDeath);
    hips.updateMatrixWorld(true);
    upload();
    pending=false;
  };
  function pose(time,speed,attack,flinch,death) {
    const blend=clamp(speed*1.4), run=clamp((speed-1.2)*.55);
    const sway=sin(cycle), breath=sin(time*3+gait), shake=sin(time*14+gait);
    // Withdraw first, snap forward near the contact frame, drag back.
    const brace=sin(Math.PI*clamp(attack/.32));
    const strike=clamp((attack-.19)/.28)*clamp((1-attack)/.53);
    const planted=cos(cycle), limp=clamp(planted*injured)*blend;
    const twitch=clamp((sin(time*1.77+gait)-.89)*10)*sin(18*time+gait);
    const reach=clamp((attack-.11)*2.65)*clamp((1-attack)*3.8);
    const recoil=flinch*.69,impact=recoil*root.userData.impact;
    const fall=clamp(death*1.32);
    const dead=fall*fall*(3-2*fall);
    const active=1-dead;
    const heightShift=.012+.042*blend*sway*sway+.023*limp+run*.022+strike*.077;
    hips.position.y=(.945-heightShift+.005*breath)*active+.112*dead;
    hips.position.z=-.17*dead+.13*strike-.044*brace;
    hips.position.x=planted*.033*blend*active;
    hips.rotation.set(-dead*1.60,-sway*.133*blend*active,cos(cycle)*.043*blend*active);
    spine.rotation.set((lurch+.075*run+.027*breath+.05*blend*cos(2*cycle)+strike*.39-brace*.17-recoil*.67)*active-.05*dead,
      (sway*.31*blend+injured*(strike*.51-brace*.28+recoil*.42))*active,(tilt*.34-.057*planted*blend-.066*limp*injured+recoil*.17+impact*.22)*active);
    head.rotation.set((-.78*lurch-.031-.065*run-.045*limp+sin(time*2+gait)*.048+shake*.013-strike*.14-recoil*.42)*active+.15*dead,
      (-sway*.18*blend+.081*breath+.13*twitch-.34*strike*injured+recoil*.35)*active+.59*dead*injured,
      (tilt+sin(time*3.8+gait)*.066+shake*.022+recoil*.29*injured+impact*.31)*active);
    jaw.rotation.x=.036+hanging+(.043*sin(time*5+gait)+.056*twitch+.225*strike+.046*run)*active;
    jaw.rotation.z=.044*injured+.027*breath*active;
    if(siren&&ability>0){
      head.rotation.x-=.64*ability;spine.rotation.x-=.12*ability;
      jaw.rotation.x+=.63*ability;
    }
    if(stalker){
      spine.rotation.x+=.14*active;head.rotation.x-=.1*active;
      hips.position.y-=(.054+.046*ability)*active;
    }
    for(const {thigh,shin,foot,s} of legs) {
      const phase=s*sway, raised=clamp(-s*planted);
      const swing=phase*(.36+.22*run)*blend*(s===injured?.87:1);
      const knee=(stalker?.65:.286)+raised**2*blend*(s===injured?.43:.64)+raised*.52*run+.24*strike+(s===injured?.14*limp:0);
      thigh.rotation.set((swing-knee*.56+.031*s)*active-(s===injured?.59:.19)*dead,
        .14*s,s*(.074+dead*.17));
      shin.rotation.x=knee*active+(s===injured?1.18:.39)*dead;
      foot.rotation.x=(-.67*swing-.41*knee)*active+.23*dead;
    }
    for(const {upper,lower,hand,s} of arms) {
      const lead=s===injured;
      const swing=-s*sin(cycle-.24)*(.41+run*.23)*blend;
      const rest=lead?.22:.77;
      upper.rotation.set((-lurch-rest+swing+.11*breath+.08*shake*run+brace*(lead?.33:.12)-reach*(lead?1.25:.79)+recoil*.19)*active+.28*dead,
        -s*.12+strike*.49*injured,
        s*((.23+.083*breath+.08*blend+strike*.28)*active+(lead?.88:1.51)*dead));
      lower.rotation.set((-rest*.55-.28-.16*sin(cycle+s)-run*.18+reach*.16)*active-.17*dead,
        s*(.2+strike*.15),-s*(.14+strike*.16));
      if(siren)upper.rotation.z+=s*.89*ability;
      if(brute)upper.rotation.x-=.51*brace;
      if(stalker)upper.rotation.z+=s*.16*active;
      hand.rotation.set(.21+.16*sin(time*5+s)-reach*.61+.21*twitch,s*.46,s*(.19+strike*.22));
    }
  }
  // The animation closures outlive mesh construction. Discard their
  // shared scratch arrays once the immutable attribute buffers exist.
  for(const data of [pos,stains,indices,joints,weights,colors,uv,near,mid,far,distant])data.length=0;
  cache.clear();
  animate(0);
  return {root,height,animate,variant,contact};
}
