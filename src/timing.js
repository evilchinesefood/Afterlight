// Rook's paired pickups are audible beats in the original Foley track.
// A partial refill starts later in the same clip and animation.
export const pairTimes=[.44,.91,1.38]
export const pairInterval=.47
export const rookDuration=2.4
export const cancelTime=.085
export const inspectTime=2.55
export function pairStart(missing,reserve,groupSize=2){
 return pairInterval*(pairTimes.length-Math.ceil(Math.min(missing,reserve)/groupSize))
}
