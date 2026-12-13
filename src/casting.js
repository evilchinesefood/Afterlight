// A small, repeatable casting director. Each body, wardrobe and performance
// gets its own random stream. Saves still need just a seed and a role.
export const capacity=24
export function randomSource(seed){
  return ()=>{
    seed=(seed+0x6D2B79F5)|0
    let t=Math.imul(seed^seed>>>15,seed|1)
    t^=t+Math.imul(t^t>>>7,t|61)
    return ((t^t>>>14)>>>0)/4294967296
  }
}
const clothes={
  thermal:'male_casualsuit02',flannel:'male_casualsuit03',tee:'male_casualsuit04',
  jacket:'male_casualsuit05',polo:'male_casualsuit06',overalls:'male_worksuit01',
  suit:'male_elegantsuit01',tank:'female_casualsuit01',shorts:'female_casualsuit02',
  track:'female_sportsuit01',dress:'female_elegantsuit01'
}
const dyes=[0x852f24,0x3f6275,0x505559,0x677362,0x95a8b4,0xb35335,0x354a47,0xaea483,
  0xe4d8c3,0x417a81,0x714455,0xcd9143,0x484c66,0x95716b,0x88a07d,0x786058,0xa73932,0x36383a]
const canvas=[0x444343,0x476279,0x40404a,0x66584a,0x474f3f,0x322f2d,0x63768a,0x997b59,0x3a4c56,0x6f725e]
const hairColors=[0x241c1b,0x513327,0x926649,0x3c3735,0xc5a879,0x352a24,0x272427,0x65372a]
const grey=[0x71696a,0xc0b6a4,0x514d4b,0x857b6a,0xa09e92]
const profiles=['caucasian','african','asian']
const eyes=['brown_eye','blue_eye','ice_eye']
const faces=['young','middleage','old']
const living={
  cal:{name:'Cal',height:1.815,frame:.93,mass:.16,athletic:.78,age:1,profile:1,hair:'short01',
    outfit:'overalls',top:0xcf9239,pants:0x3b4a56,gear:'mechanic',hairColor:0x302521,eye:0,hat:'cap'},
  mara:{name:'Mara',height:1.69,frame:-.91,mass:.045,athletic:.22,age:1,profile:1,hair:'ponytail01',
    outfit:'polo',top:0x80b4a5,pants:0x4f7475,gear:'medic',hairColor:0x412e29,eye:0},
  hiker:{name:'June',height:1.61,frame:-.77,mass:.02,athletic:.31,age:0,profile:2,hair:'bob02',
    outfit:'tank',top:0x719aba,pants:0x484e5e,gear:'hiker',hairColor:0x342924,eye:0},
  raider:{name:'Toll keeper',height:1.854,frame:.97,mass:.29,athletic:.65,age:2,profile:0,hair:'short03',
    outfit:'jacket',top:0x9e4632,pants:0x4c463b,gear:'keeper',hairColor:0x827664,eye:1}
}
const shortHair=['short04','short01','afro01','short03','short02','bald','bald','short04','short01']
const longHair=['bob01','bob02','braid01','long01','short02','ponytail01','afro01','short04','ponytail01']
const regular=['thermal','flannel','tee','jacket','polo','overalls','suit','tee','jacket']
const light=['tank','shorts','dress','track','polo','tee','jacket','flannel','thermal','track','tank']
// The first six survivors of First Avenue read clearly from the spawn point.
const avenue={
  10:{frame:.83,age:2,hair:'short02',height:1.768,outfit:'overalls',top:0xbad166,pants:0x454541,gear:'works'},
  30:{frame:-.91,age:1,hair:'bob02',height:1.695,outfit:'dress',top:0xad6966,pants:0x604345},
  3:{frame:.84,age:0,hair:'afro01',height:1.84,outfit:'polo',top:0x3e6180,pants:0x303b47,gear:'guard'},
  7:{frame:-1,hair:'ponytail01',age:1,outfit:'tank',gear:'medic'},
  9:{hair:'short01',gear:'runner',hat:'hood'},15:{age:2,hat:'helmet',hair:'bald',gear:'works'}
}

export function casting(seed,variant){
  const npc=living[variant]
  const brute=variant==='brute',siren=variant==='siren',stalker=variant==='stalker'
  const rng=randomSource(seed^0x953e7a14),choose=a=>a[Math.floor(rng()*a.length)]
  const range=(lo,hi)=>lo+rng()*(hi-lo)
  const preset=npc||avenue[seed]
  const frame=preset?.frame??((brute||rng()>.43)?range(.45,1):range(-1,-.48))
  const femme=frame<0
  const age=preset?.age??choose([0,1,1,2,0])
  const profile=preset?.profile??choose([0,1,2,0,1,0,2])
  const height=preset?.height??(brute?range(1.94,2.072):stalker?range(1.56,1.78):femme?range(1.55,1.837):range(1.637,1.968))
  const build=brute?range(1.17,1.255):stalker?range(.876,.959):range(.947,1.076)+frame*.04
  const weight=stalker?-.53:brute?.59:range(-.86,1.08)
  const mass=preset?.mass??Math.max(0,weight),athletic=preset?.athletic??(brute?1:range(0,.8))
  const lean=npc?0:Math.max(0,-weight)
  const outfit=preset?.outfit??(brute?choose(['overalls','jacket','thermal']):stalker?choose(['jacket','thermal','track']):siren?choose(['polo','tank','tee']):choose(femme?light:regular))
  const dress=randomSource(seed^0x96e7066)
  const item=items=>items[Math.floor(dress()*items.length)]
  let gear=preset?.gear??(brute?item(['works','pack','keeper','works']):siren?item(['medic','','strap','medic']):
    stalker?item(['runner','scarf','pack']):choose(['','','','', '','pack','strap','guard','scarf']))
  if(gear==='guard'&&['tank','shorts','dress'].includes(outfit))gear='strap'
  const fixed=npc||siren||['overalls','dress','suit','shorts','track'].includes(outfit)
  const lower=fixed?outfit:item(['thermal','tank',brute?'thermal':'track','suit',!gear&&femme?'shorts':'tee'])
  const top=preset?.top??(brute?choose([0xff7927,0xcd9f31,0xbd5c2a]):siren?choose([0x9adbc8,0xb1ccd2,0x6cb1c0]):stalker?choose([0x9e2830,0xad4a37,0x793943]):gear==='guard'?0x345175:choose(dyes))
  const pants=preset?.pants??(siren?choose([0x427369,0x618487,0x436171]):outfit==='dress'?top:choose(canvas))
  const hat=preset?.hat??(npc?'':gear==='works'?'helmet':gear==='guard'?'cap':
    stalker&&dress()<.58?'hood':brute?item(['beanie','','']):dress()<.22?item(['cap','fedora','beanie','gauze']):'')
  const hair=preset?.hair??(hat?item(['bald','short04','bald']):choose(femme?longHair:shortHair))
  const beard=!femme&&!siren&&(rng()<.52||variant==='cal'||variant==='raider')
  const hairColor=preset?.hairColor??((age===2||age===1&&rng()<.14)?choose(grey):choose(hairColors))
  const brow=choose(['eyebrow001','eyebrow004','eyebrow009'])
  const boots=choose(['shoes01','shoes02','shoes03','shoes05','shoes06'])
  const face=[faces[age],profiles[profile],femme?'female':'male'].join('_')
  const eye=npc?eyes[preset.eye]:item(['ice_eye','ice_eye','blue_eye','brown_eye'])
  const a=range(.52,.98),b=range(-.23,.27)
  const blend={frame,mass,athletic,lean,old:age===2?range(.72,1):age===1?range(.19,.52):0,
    faceA:profile===0?-a:profile===1?a:b,faceB:profile===0?-a:profile===1?b:a,snarl:npc?0:range(.52,1.24)}
  const structure=randomSource(seed^0x196d1b45)
  blend.square=frame>0?structure()*.86:structure()*.22
  blend.round=structure()*.68
  blend.hollow=npc?0:.15+.79*structure()
  blend.cheeks=mass*.68
  const index=[10,30,3,9,7,15].indexOf(seed)
  const wounds=index>=0?[6,0,2,3,5,7][index]:Math.abs(seed)%8,tear=index>=0?[1,2,3,0,1,3][index]:Math.floor(rng()*4)
  const mirror=rng()<.5
  const scaleX=range(.948,1.083),scaleY=range(.964,1.045)
  const eyeInjury=!npc&&rng()<.28?choose([-1,1]):0
  const glasses=!hat&&(!npc?variant==='walker'&&rng()<.11:variant==='raider')
  const helmet=seed===10?0xd5cead:seed===15?0xf9b428:item([0xd36822,0xcac6aa,0xf4c948,0x914331])
  const bandage=!npc&&dress()<.32?item([-1,1]):0
  return {seed,variant,helmet,bandage,npc:!!npc,name:npc?.name||variant,brute,siren,stalker,frame,build,height,blend,face,
    age,profile,scaleX,scaleY,outfit,lower,cloth:clothes[outfit],bottom:clothes[lower],top,pants,boots,brow,eye,eyeInjury,beard,
    hair,hat,hairColor,gear,glasses,wounds,tear,mirror,bruise:range(.86,1.26),soil:range(.63,1.19),
    complexion:range(.8,1.17),jowl:range(-.006,.009),pallor:choose([0xb0c1b9,0xb9c2ab,0xc0b9a8,0xbcb6b7,0xa3aba4])}
}

// Reserve slots at load time. Score candidates before constructing any
// geometry. Single-role waves should still have visibly different people.
export function reserveSeed(seed,type,cast){
  let best=Infinity,pick=seed
  for(let i=0;i<32||(i<128&&best===Infinity);i++,seed+=2039){
    const look=casting(seed,type)
    let score=0
    for(const a of cast){
      // Even a wave made entirely of one role should not repeat an
      // outfit. A different face alone doesn't read from across the road.
      if(a.seed===seed||a.outfit===look.outfit&&a.lower===look.lower&&
        a.top===look.top&&a.pants===look.pants){score=Infinity;break}
      const sameHeadwear=(a.hat||a.hair)===(look.hat||look.hair)
      if(sameHeadwear&&a.face===look.face&&a.beard===look.beard)score+=500
      if(a.top===look.top&&a.gear===look.gear&&(sameHeadwear||a.outfit===look.outfit))score+=500
      if(a.top===look.top)score+=6
      if(a.outfit===look.outfit)score+=3
      if(a.gear&&a.gear===look.gear)score+=1.4
      if(a.face===look.face)score+=2
      if(sameHeadwear)score+=2.2
      if(a.wounds===look.wounds)score+=.64
      if(a.tear===look.tear&&a.mirror===look.mirror)score+=.37
      if(a.variant===type&&Math.abs(a.height-look.height)<.047)score+=.9
    }
    if(score<best){best=score;pick=seed}
    if((i>=7&&best<120)||best===0)break
  }
  return pick
}
