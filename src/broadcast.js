import {survivor} from './people'
import {journalUI} from './journal'
import * as T from 'three'

const logs=[
 {eyebrow:'South camp   /   17 October',title:'The missing bus',body:'The last bus left my brother behind. Cal is still here, watching the bend. If you see him, say I made it to Greyhaven Hospital. Bring two radio fuses north. The tower may still reach the coast.',signature:'Mara'},
 {eyebrow:'North camp   /   19 October',title:'A clear channel',body:'Three nights of static. Then a voice from the water. They will listen on channel 8 when the light comes on. Give the tower forty-five seconds. If there are others, send their names first.',signature:'R. Ortiz   /   Dispatch'}
]
const endings={
 seat:['Last ferry','You take the last seat. The lights of Greyhaven vanish below the fog. A voice keeps calling for a brother on the road.'],
 watch:['Night watch','You stay at the relay and guide strangers through the hills. By sunrise, three more porch lights are burning.'],
 convoy:['All aboard','Cal starts the field truck. Mara brings the last patients out of the hospital. A second ferry turns back for the convoy.']
}
const storySteps=['Read the South Camp log','Talk to Cal at South Camp','Find Mara at the hospital','Recover two radio fuses','Find the North Camp log','Activate the forest relay']
export function broadcast(ctx){
 const show=journalUI()
 const [south,north]=ctx.camps
 const cal={x:-2.45,z:45.95,name:'Cal',id:'cal'},mara={x:91.04,z:-15.4,name:'Mara',id:'mara'}
 const people=[cal,mara]
 const actors=people.map(a=>survivor(ctx,a.id,a.x,a.z))
 const objects=[south,north,cal,mara]
 const v=new T.Vector3()
 let data,active=null
 function reset(){
   data={read:[false,false],cal:0,mara:0,ending:''}
   active=null;show(null)
 }
 function step(fuses){
   if(!data.read[0])return 0
   if(!data.cal)return 1
   if(!data.mara)return 2
   if(fuses<2)return 3
   return data.read[1]?5:4
 }
 function objective(fuses){
   const i=step(fuses)
   return {title:storySteps[i]+(i===3?'  ·  '+fuses+' / 2':''),target:[south,cal,mara,null,north,null][i],index:i}
 }
 function update(t,p,enabled){
   for(let i=0;i<actors.length;i++){
     const o=actors[i],a=people[i]
     o.root.visible=enabled&&Math.hypot(a.x-p.x,a.z-p.z)<34
     if(o.root.visible)o.update(t,p)
   }
 }
 function prompt(p,dir,fuses){
   const goal=objective(fuses).target
   let best=2.25,target
   for(const a of objects){
     const x=a.x-p.x,z=a.z-p.z,d=Math.hypot(x,z)
     if(d>2.25)continue
     const facing=(x*dir.x+z*dir.z)/Math.max(.2,d)
     if(d>1.1&&facing<.3)continue
     v.set(x,0,z).normalize()
     if(d>.3&&ctx.ray(p,v,d-.28))continue
     const score=d-.78*facing-(a===goal?.52:0)
     if(score<best){best=score;target=a}
   }
   if(!target)return
   const a=target
   return {label:a.id?'Talk to '+a.name:'Read camp log',use(){
     active=a
     if(!a.id){
       const i=a===north?1:0
       data.read[i]=true
       show({...logs[i],type:'note',options:[]})
     }else if(data[a.id]){
       show({type:'dialog',eyebrow:a===cal?'Mechanic  /  South camp':'Medic  /  Greyhaven',title:a.name,
        body:data[a.id]===1?(a===cal?'The truck is ready. Get to the tower and give us a channel.':'I have the patients packed. Cal knows the road. We just need your signal.'):'I’ll stay here and keep the shelter open. Find the relay before the roads close.',options:[]})
     }else{
       show({type:'dialog',eyebrow:a===cal?'Road mechanic  /  South camp':'Field medic  /  Greyhaven Hospital',title:a.name,
        body:a===cal?'My sister is at the hospital. I can get a truck running for her patients, but I haven’t eaten in days. Can you spare a ration?':'Two patients are still waiting for transport. Give me a medkit and I can get them ready for the road. I’ll patch you up, too.',
        options:[a===cal?'Give a ration':'Give a medkit','Leave them at the shelter','Decide later']})
     }
   }}
 }
 function choose(code,s,bag,tell){
   if(!active)return
   const n=Number(code.replace('Digit',''))
   if(active==='ending'){
     if(n===1||n===2||n===3&&data.cal===1&&data.mara===1)data.ending=['seat','watch','convoy'][n-1]
     else return
   }else if(active.id&&!data[active.id]){
     if(n===1){
       if(active===cal){
         if(!bag.food){tell('Bring Cal a ration');return close()}
         bag.food--;bag.used--;s.charge=100;s.boards+=2;tell('Cal joined  ·  Charge and boards supplied')
       }else{
         if(!s.packs){tell('Bring Mara a medkit');return close()}
         s.packs--;s.life=100;tell('Mara joined  ·  Wounds treated')
       }
       data[active.id]=1
     }else if(n===2)data[active.id]=-1
     else if(n!==3)return
   }else if(!['KeyE','Enter','Space'].includes(code))return
   close()
 }
 function close(){active=null;show(null)}
 function finish(){
   if(active==='ending'||data.ending)return
   active='ending'
   const both=data.cal===1&&data.mara===1
   const options=['Take the last seat','Stay on the radio']
   if(both)options.push('Send the convoy coordinates')
   show({type:'choice',title:'The last broadcast',eyebrow:'Channel 08   /   Coast Guard',
    body:both?'One seat on the departing ferry. A second boat can come back for the hospital convoy. The radio operator is waiting for your decision.':'There is one seat on the departing ferry. Without a driver and a medic together, the convoy cannot leave. Someone still needs to guide those on foot.',options})
 }
 return {people,update,reset,objective,prompt,choose,finish,close,get active(){return !!active},get ending(){return endings[data.ending]},snapshot:()=>data,restore:d=>{data=d;close()}}
}
