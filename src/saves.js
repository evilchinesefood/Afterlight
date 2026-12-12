const key=mode=>'afterlight.16.'+mode
export function loadSlot(mode){
 try{
  const d=JSON.parse(localStorage.getItem(key(mode)))
  if(d?.version===1&&d.mode===mode&&d.life>0&&d.time>=0)return d
 }catch{}
}
export function writeSlot(mode,d){
 try{localStorage.setItem(key(mode),JSON.stringify(d));return true}catch{return false}
}
export function forget(mode){
 try{localStorage.removeItem(key(mode))}catch{}
}
export function record(day=0){
 try{
  const best=Number(localStorage.getItem(key('best')))||0
  if(day>best)localStorage.setItem(key('best'),String(day))
  return Math.max(day,best)
 }catch{return day}
}
