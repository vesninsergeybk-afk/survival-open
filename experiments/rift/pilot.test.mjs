import assert from 'node:assert/strict'
import {create,estuary,intercept,breach,rangeFlight,wildfire,step,snapshot,restore} from './dist/delta.mjs'
import {tilt,axes,steer,corrosion,firefront,designate,patchHull} from './dist/pilot.mjs'
import {meet,decide,sequence,gate,flip} from './dist/wings.mjs'
import {alertState} from './dist/combat-ui.mjs'
for(const start of [create,intercept,estuary,breach,wildfire,rangeFlight]){
 let a=start()
 for(let j=0;j<600&&a.mode==='play';j++){
  step(a,{...steer(a.p,Math.sin(j/70),-.85),fire:true,dash:j===155})
  alertState(a)
  if(j===200)a=restore(snapshot(a))
  assert(Number.isFinite(a.p.x+a.p.y+a.p.dir+a.p.hp))
 }
 console.log(start.name,a.mode,a.p.hp)
}
let s=intercept()
s.p.hp=71;s.ore=8;s.lastHit=s.t-3
assert(!patchHull(s));s.lastHit-=4;assert(patchHull(s));assert.equal(s.ore,5);assert.equal(s.p.hp,100)
assert(!designate(s,s.p));s.found.push(1)
assert(!designate(s,{x:s.p.x+1101,y:s.p.y}))
assert(designate(s,{x:s.p.x+312,y:s.p.y}));assert.equal(s.ore,1)
s=restore(snapshot(s))
for(let j=0;j<158;j++)step(s)
assert(!s.orbital);assert(s.lastStrike);assert(!designate(s,s.p))
assert.deepEqual(tilt([1,0],[0,0]),[0,0])
for(let a of [-90,90])assert.equal(tilt(axes(22*Math.sign(a),0,a),[0,0])[0],1)
s=estuary();meet(s);decide(s,'enter')
const initial=s.ore
for(let j=0;j<4;j++){
 const g=gate(s,j)
 Object.assign(s.p,j<3?flip(g):{...g,z:43})
 sequence(s,{},1/60,{say(){},fx(){}})
 assert.equal(s.hive.rings,j+1)
}
assert.equal(s.hive.stage,'lesson');assert.equal(s.ore,initial+3)
s=intercept();s.acid={...s.p,land:0,end:s.t+4}
let n=0
corrosion(s,.02,()=>1,()=>n++,()=>{});assert.equal(n,1)
corrosion(s,.02,()=>-1,()=>n++,()=>{});assert.equal(s.coat,0)
s.scars=[{x:0,y:0,t:s.t-5,burn:2,r:128}];s.rain=0
const grove=[{x:109,y:0,r:23}]
firefront(s,()=>20,()=>{},grove);assert.equal(s.scars.length,2)
s.rain=.9;s.wet=.95;s.t+=.25;firefront(s,()=>20,()=>{},grove)
assert(s.scars[0].heat>0&&s.scars[0].heat<1)
for(let j=0;j<20;j++){s.t+=.25;firefront(s,()=>20,()=>{},grove)}
assert(s.scars.every(a=>!a.burn))
console.log('OK')
