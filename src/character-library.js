import * as T from 'three'
import {inflateSync} from 'three/addons/libs/fflate.module.js'

// One packed library for every actor. The immutable streams share an
// ArrayBuffer. Actors only copy the layers and morphs they actually wear.
let cast,shared
export function unpackCast(compressed,wardrobe=null,damage=null){
  const bytes=inflateSync(compressed)
  const length=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true)
  cast=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+length)))
  for(const a of Object.values(cast.parts)){
    const view=(Type,offset,n)=>new Type(bytes.buffer,bytes.byteOffset+length+4+offset,n)
    a.index=view(Uint16Array,a.index,a.sizes.reduce((a,b)=>a+b))
    a.p=view(Int16Array,a.p,a.n*3)
    a.uv=view(Uint16Array,a.uv,a.n*2)
    a.norm=view(Int8Array,a.norm,a.n*3)
    a.ao=view(Uint8Array,a.ao,a.n)
    if(a.collar!=null)a.collar=view(Uint8Array,a.collar,a.n)
    a.skin=view(Uint8Array,a.skin,a.n*3)
    for(const shape of Object.values(a.morphs))shape[0]=view(Int8Array,shape[0],a.n*3)
  }
  shared=skin(wardrobe,damage)
}
export async function loadCast(){
  if(cast)return
  const loader=new T.TextureLoader()
  const file='actors/cast.bin'
  const [packed,wardrobe,damage]=await Promise.all([
    fetch(window.packedTextures?.[file]||file).then(r=>{
      if(!r.ok)throw Error('Missing cast library')
      return r.arrayBuffer()
    }),
    loader.loadAsync('actors/wardrobe.webp'),loader.loadAsync('actors/injuries.webp')
  ])
  wardrobe.colorSpace=damage.colorSpace=T.SRGBColorSpace
  unpackCast(new Uint8Array(packed),wardrobe,damage)
}
export function library(){
  if(!cast)throw Error('Cast must finish loading before actors are constructed')
  return cast
}
export function actorMaterial(){return shared}

// .xy = local damage UV, .z = stain amount (negative for the catchlight),
// .w = surface (skin, hair, leather, cotton and wet enamel).
function skin(map,damage){
  const mat=new T.MeshStandardMaterial({
    map,vertexColors:true,roughness:.92,alphaTest:.27
  })
  mat.userData.scars=damage
  mat.customProgramCacheKey=()=>mat.userData.fast?'cast-diffuse':'cast-film'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.scars={value:damage}
    shader.vertexShader='attribute vec4 wear; varying vec4 distress;\n'+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\ndistress=wear;')
      .replace('#include <skinbase_vertex>',`
        mat4 pose = getBoneMatrix(skinIndex.x);
        if(skinWeight.y>.0)pose+=(getBoneMatrix(skinIndex.y)-pose)*skinWeight.y;
      `)
      .replace('#include <skinnormal_vertex>', 'objectNormal=mat3(pose)*objectNormal;')
      .replace('#include <skinning_vertex>','transformed=(pose*vec4(transformed,1.)).xyz;')
    const fast=mat.userData.fast
    if(fast)shader.fragmentShader=T.ShaderLib.lambert.fragmentShader
    else shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=max(.22,roughnessFactor-distress.w-wet*.26);
    `)
    shader.fragmentShader='uniform sampler2D scars; varying vec4 distress;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float wet=0.;
        if(distress.z>0.){
          vec4 layer=texture2D(scars,distress.xy);
          wet=min(1.,layer.a*distress.z);
          diffuseColor.rgb=mix(diffuseColor.rgb,layer.rgb,wet);
        }
      `)
      .replace('#include <emissivemap_fragment>',`
        totalEmissiveRadiance+=max(0.,-distress.z)*vec3(.76,.73,.55)*min(1.,.13+diffuseColor.g*1.9);
      `)
      .replace('#include <opaque_fragment>',`
        // A soft bounce reaches eye sockets in backlight. Keep the sun
        // rim directional and subtle enough to preserve a dark night.
        float key=saturate(dot(normal,vec3(.32,.48,.81)));
        outgoingLight+=diffuseColor.rgb*vec3(.31,.31,.28)*(.35+key);
        #if NUM_DIR_LIGHTS > 0
          float rim=1.-saturate(dot(normal,geometryViewDir));
          float back=saturate(-dot(geometryViewDir,directionalLights[0].direction));
          outgoingLight+=directionalLights[0].color*(.021*back*rim*rim*rim);
        #endif
        #include <opaque_fragment>
      `)
  }
  return mat
}
