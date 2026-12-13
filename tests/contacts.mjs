import assert from 'node:assert/strict'
import {Ray,Vector3} from 'three'
import {capsule} from '../src/contacts.js'
import './cast-fixture.mjs'
import {createInfected} from '../src/infected.js'

const v=(x,y,z)=>new Vector3(x,y,z)
const a=v(0,-1,0),b=v(0,1,0),r=new Ray(v(0,0,5),v(0,0,-1))
assert.equal(capsule(r,a,b,.5),4.5)
assert.equal(capsule(r,a,a,1),5,'degenerate sphere')
r.origin.x=1
assert.equal(capsule(r,a,b,.5),Infinity,'near miss')
r.origin.set(0,2,0)
r.direction.set(0,-1,0)
assert.equal(capsule(r,a,b,.5),.5,'parallel along the axis')
r.origin.set(0,0,0)
assert.equal(capsule(r,a,b,.2),0,'inside')
r.origin.set(0,0,-1)
r.direction.set(0,0,-1)
assert.equal(capsule(r,a,b,.2),Infinity,'facing away')

let id=0
for(const kind of ['brute','walker','siren','stalker']){
  const model=createInfected(112,kind)
  const {root,contact,animate}=model
  const head=root.skeleton.bones[2]
  root.position.set(-7,0,11)
  for(const hit of [0,.36,.81]){
    for(const angle of [.1,1.41,2.82,5.75]){
      root.rotation.y=angle
      animate(++id*.031,2,hit,.1,0,hit)
      root.updateMatrixWorld()
      root.skeleton.update()
      const center=v(0,.131,.03).applyMatrix4(head.matrixWorld).applyMatrix4(root.matrixWorld)
      r.origin.copy(center).add(v(Math.sin(angle)*6,1.8,Math.cos(angle)*6))
      r.lookAt(center)
      assert.equal(contact(r,8,0,id)?.part,'head',kind+' moving head')
      assert.equal(contact(r,4,0,id),undefined,'nearer obstacle blocks hit')
      assert.equal(contact(r,8,0,id)?.part,'head','same pose reused within a volley')
      r.origin.y=1.04
      r.lookAt(root.position.clone().add(v(0,1,0)))
      assert.ok(contact(r,9,0,id),'torso')
      r.origin.x+=4
      r.lookAt(r.origin.clone().add(v(0,1,0)))
      assert.equal(contact(r,9,0,id),undefined,'empty sky')
    }
  }
  root.geometry.dispose();root.skeleton.dispose()
}
console.log('Animated contact, obstruction and capsule checks passed')
