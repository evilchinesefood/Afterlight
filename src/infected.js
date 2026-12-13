import {infectedMotion} from './infected-motion.js'
import {contacts} from './contacts.js'
import {casting,randomSource} from './casting.js'
import {character} from './character.js'

export function createInfected(seed=1,variant='walker'){
  const c=casting(seed,variant)
  const rig=character(c)
  const {root,hips,spine,head,arms,legs,resetLOD}=rig
  const {height,brute,siren,stalker,build}=c
  const contact=contacts(root,hips,spine,head,arms,legs,build)
  const style=randomSource(Math.imul(seed,2654435761))
  const injured=style()<.5?-1:1
  const gait=style()*Math.PI*2
  const lurch=stalker?.29:siren?.11:.087+style()*.194
  const tilt=(style()-.5)*.49,hanging=.024+style()*.156
  const animate=infectedMotion({...rig,injured,gait,lurch,tilt,hanging,
    siren,stalker,brute,build,style},resetLOD)
  animate(0)
  return {root,height,animate,variant,contact}
}
