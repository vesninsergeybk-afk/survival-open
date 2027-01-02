import * as d from './dist/delta.mjs'
import {TacticalPlan} from './dist/nanotactics.mjs'
import {synapse} from './dist/landfall.mjs'
import {impulse} from './dist/geology.mjs'
import {peaks} from './dist/atlas.mjs'
import assert from 'node:assert/strict'
const step=(s,i={})=>{d.step(s,i);s.events=[]}
let base=d.shoreline()
Object.assign(base.p,{x:synapse.x,y:synapse.y})
for(let j=0;j<90;j++)step(base,{use:true})
assert.equal(base.relic.stage,1)
const towers=base.ships.filter(a=>a.bastion)
assert.equal(towers.length,2)
const before=towers[0].hp
d.damage(base,towers[0],380,'rocket');assert.equal(towers[0].hp,before)
const terrain=d.restore(d.snapshot(base))
const j=peaks.findIndex(([x,y])=>x===-2555&&y===-1915)
const [x,y]=peaks[j]
assert(d.rockAt(x,y,43,false,terrain))
for(let l=0;l<2;l++){
 impulse(terrain,{x:x+95,y,z:0},160,1.8)
 for(let k=0;k<16;k++)step(terrain)
}
assert(terrain.relic.cut)
assert(!d.rockAt(x,y,43,false,terrain))
const b=terrain.ships.find(a=>a.bastion)
d.damage(terrain,b,380,'rocket');assert(b.hp<=0)
console.log('Pass opened, reactor shield lost.')
const p=new TacticalPlan();p.bind(base)
assert(p.start(base,1000));assert(p.choose(base,towers[0].id))
assert(p.quick(base,1300))
for(let k=0;k<180&&!base.relic.wave;k++){
 const cmd=p.take(base)
 d.step(base,{fire:true,tactical:cmd});p.afterStep(base,cmd);base.events=[]
}
assert.equal(base.ships.filter(a=>a.guardian).length,14)
for(let k=0;k<174;k++)step(base)
step(base,{swarm:true})
assert(p.start(base,4900))
const wing=base.ships.filter(a=>a.guardian&&a.hp>0)
const aim=wing.sort((a,b)=>d.dist(b,base.p)-d.dist(a,base.p))[0]
assert(p.quick(base,5150,aim||synapse))
for(let k=0;k<55;k++)step(base)
console.log('Guardians intercepted by swarm',base.relic.down,'bonus',base.relic.harvest)
assert(base.relic.down>=6&&base.relic.harvest)
const t=d.restore(d.snapshot(base))
assert(t.relic.harvest&&t.hive.mass>0)

