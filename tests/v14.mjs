export async function run({page,shot}){
 await shot('01-scavenge',()=>{
  lab.reset();qa.frames(45);qa.view(.35,13.35,-.56,-.39)
 })
 await shot('02-backpack',()=>{
  const {check,view,press,frames}=qa,{supplies,bagKey}=lab
  const {bag,items}=supplies
  check(items.length>30,'stocked world')
  for(const type of ['pack','food','battery','cloth','scrap','medicine']){
   const a=items.find(i=>i.type===type)
   view(a.x,a.z+.32);press('KeyE')
   check(a.taken,'pickup '+type)
  }
  check(bag.level===1&&bag.capacity===20,'daypack fitted')
  const hunger=bag.hunger
  press('KeyQ');check(bag.hunger>hunger,'eat')
  press('KeyT');frames(45)
  view(0,14);bagKey('KeyI');bagKey('KeyS');bagKey('Enter')
  check(bag.battery===1&&lab.state.battery===100,'fit cell')
  bagKey('KeyS');bagKey('KeyS');bagKey('Enter')
  check(lab.state.packs===3&&bag.cloth===2,'craft using materials')
 })
 await shot('03-pine-watch',()=>{
  lab.bagKey('KeyI');lab.reset();lab.setTime(64)
  qa.view(-5.3,-89.5,Math.PI/2,.04);qa.frames(36)
 })
 await shot('04-safehouse',()=>{
  const {check,view,press,frames}=qa
  view(-13.5,-90,-Math.PI/2);press('KeyB')
  check(lab.ctx.barricades.length===1,'secure cabin')
  view(-14.45,-90.5,Math.PI/2,-.12);frames(12)
  check(lab.supplies.rest,'rest near bunk')
 })
 await page.evaluate(()=>{
  qa.press('KeyG')
  qa.check(lab.climate.day===2&&lab.climate.hour<7&&lab.supplies.bag.food===0,'sleep to dawn')
 })
}
