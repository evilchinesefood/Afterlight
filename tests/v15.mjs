export async function run({page,shot}){
 await shot('01-east-district',()=>{
  lab.reset();qa.view(90,5,0,.13);qa.frames(44)
 })
 for(const [file,x,z,sign] of [['02-hospital',90,-18,.46],['03-police',126,-18,-.5],['04-apartments',90,18,Math.PI-.58],['05-market',126,18,Math.PI+.6]]){
  await page.evaluate(v=>window.place=v,[file,x,z,sign])
  await shot(file,()=>{
    const {view,press,check,frames}=qa
    const [file,x,z,sign]=window.place
    view(x,Math.sign(z)*6.7,z>0?Math.PI:0)
    press('KeyE')
    check(lab.ctx.clear(x,Math.sign(z)*8.16,.32),'door '+file)
    lab.keys.add('KeyW');frames(55);lab.keys.clear()
    check(Math.abs(lab.camera.position.z)>9.5,'enter on foot '+file)
    lab.look(sign,-.11)
  })
  await page.evaluate(([x,z])=>{
    qa.view(x,z-Math.sign(z)*1.2,z>0?Math.PI:0)
    qa.press('KeyE')
    qa.check(lab.loot.items.find(a=>a.x===x&&a.z===z).taken,'search center')
  },[x,z])
 }
 await shot('06-highway',()=>{
  lab.reset();qa.view(8,88,-Math.PI/2,.075);qa.frames(36)
 })
 await shot('07-drive',()=>{
   const c=lab.drive.cars[1]
   console.log('Truck',c.x,c.z)
   qa.view(c.x,c.z-1.7,Math.PI)
   qa.press('KeyV');qa.check(lab.ctx.driving,'pickup entered')
   const x=c.x
   lab.keys.add('KeyW');qa.frames(118);lab.keys.clear()
   qa.check(lab.drive.speed>5&&c.x>x+2,'driving highway')
 })
 await shot('08-variants',()=>{
   lab.keys.add('Space');qa.frames(110);lab.keys.clear();qa.press('KeyV')
   qa.check(!lab.ctx.driving,'exit after braking')
   lab.reset();qa.view(107,1,0,-.13);qa.frames(36)
   for(const [i,type] of ['siren','brute','stalker'].entries()){
    const z=lab.horde.spawnVariant(type,107+(i-1)*1.55,-2.9,0,14)
    qa.check(z?.variant===type,'variant '+type)
   }
   qa.frames(18)
 })
 await shot('09-map',()=>qa.press('KeyM'))
}
