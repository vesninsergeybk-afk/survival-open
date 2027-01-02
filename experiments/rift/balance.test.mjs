import assert from 'node:assert/strict'
import * as d from './dist/delta.mjs'
import * as f from './dist/flight.mjs'
import * as w from './dist/wings.mjs'
import {learn} from './dist/front.mjs'
import {orbitSave} from './dist/ascent.mjs'
import {specialize,total,undo,swap,practice,refund,trained} from './dist/progress.mjs'
import {approachWarning} from './dist/salvo.mjs'
const tick=(s,i={})=>{d.step(s,i);s.events=[]}
const roundTrip=s=>d.restore(d.snapshot(s))
const funded=()=>{
 const s=d.estuary();s.ore=100;s.insight=100;s.hive.gift=s.hive.won=true;s.hive.eaten=14
 return s
}
for(let j=0;j<8;j++)for(const opt of [1,2]){
 let s=funded()
 assert(!d.buy(s,j,opt))
 assert(d.buy(s,j,0));assert(!d.buy(s,j,0));assert(!d.buy(s,j,3))
 assert(d.buy(s,j,opt));assert(!d.buy(s,j,3-opt))
 assert(d.buy(s,j,3));assert.equal(s.ore,84);assert.equal(s.insight,96)
 assert(specialize(s,1));assert(trained(s,1))
 s=roundTrip(s)
 assert(swap(s,j,3-opt));assert.deepEqual(s.mods[j],[0,3-opt,3])
 assert(swap(s,j,opt));s.lastHit=s.t
 assert(!swap(s,j,3-opt));assert(!undo(s,j));assert(!specialize(s,2))
 s.lastHit=0
 assert(undo(s,j));assert(!trained(s,1));assert(undo(s,j));assert(undo(s,j));assert(!undo(s,j))
 assert.equal(s.ore,100);assert.equal(s.insight,100);assert.equal(total(s),0)
 assert.deepEqual([s.maxHp,s.maxShield,s.p.hp,s.p.shield],[100,30,100,30])
}
console.log('8 branches, 16 paths, resale & specialization OK')
{
 let s=d.radar();delete s.training;s.kills=70;s.birdKills=40
 s=roundTrip(s);assert.equal(s.insight,7);assert(!refund(s,7))
 assert.equal(roundTrip(s).insight,7)
 assert(swap(s,2,2));assert(!refund(s,2))
 s.grip=2;s.p.hp=1;const code=d.snapshot(s),b=d.retry(code)
 assert(b.p.inv>=2.8&&b.p.hp===1&&!b.grip)
 assert(d.restore(code).grip===2)
}
{
 let s=d.estuary()
 for(let n=0;n<100;n++){practice(s,'combat');practice(s,'mining')}
 assert.equal(s.insight,3+7+6) // first seven combat and six mining milestones
}
for(const id of [1,2,3]){
 let s=funded()
 for(const n of [0,2,3])d.buy(s,4,n)
 assert(specialize(s,id));s=roundTrip(s)
 if(id===1){
  s.blocks=[];s.ships=[];s.nextAuto=100
  Object.assign(s.p,{x:160,y:220,inv:100})
  d.unit(s,'guard',510,190,{fire:s.t+.15})
  for(let n=0;n<120&&!approachWarning(s);n++)tick(s)
  tick(s,{pulse:true});s.dashAt=s.t+2.6
  for(let n=0;n<140&&!s.returns;n++)tick(s)
  assert.equal(s.returns,1);assert(s.dashAt<=s.t);assert(Math.abs(s.pulseAt-s.t-6.5)<.001)
 }
 if(id===2){
  const a=d.unit(s,'guard',s.p.x+30,s.p.y);s.nextComet=19
  d.damage(s,a,1,'rail');d.damage(s,a,1,'rocket')
  assert(Math.abs(s.nextComet-18.35)<.001)
 }
 if(id===3){
  s.p.hp=42;s.drops=[{...s.p,ttl:3}];tick(s);assert.equal(s.p.hp,58)
 }
}
console.log('Old save, retry, caps and 3 pilot skills OK')
{
 const s=funded();s.ore=222;s.survivors=3
 for(let j=0;j<8;j++)for(const k of [0,1,3])assert(d.buy(s,j,k))
 s.p.hp=108
 let a=orbitSave(s)
 for(let stage=0;stage<3;stage++){
  const o=f.scene(JSON.parse(JSON.stringify(a)))
  assert.deepEqual(o.ranks,stage===0?[2,2,2]:[2,2,3])
  assert.equal(o.xp,stage===0?1:0)
  assert(o.transfer.cut&&o.transfer.comet&&o.transfer.turret)
  if(stage===0)assert(learn(o,2))
  assert(!learn(o,1))
  assert.equal(o.stage,stage)
  assert.equal(o.p.hp,135);assert.equal(o.p.shield,65)
  assert.equal(o.transfer.rack,12);assert.equal(o.transfer.rail,12)
  for(let i=0;i<60;i++)f.step(o,{})
  assert(o.p.shield<=65&&o.p.shield>45)
  a=f.checkpoint(o,'jam',2)
 }
}
console.log('Orbit inheritance OK')
for(const alt of [false,true]){
 let s=d.estuary()
 w.meet(s);w.decide(s,'enter')
 let peaks=0
 for(let n=0;n<60*110&&s.mode==='play'&&!s.hive.won;n++){
  const h=s.hive,p=s.p,i={}
  function steer(o,r=25){
   const d0=Math.max(50,d.dist(p,o))
   if(d0>r){i.x=(o.x-p.x)/d0;i.y=(o.y-p.y)/d0}
  }
  if(h.stage==='flight'){
   let g=w.gate(s,h.rings);if(alt&&g.z)g=w.flip(g)
   steer(g);i.height=s.high!==(g.z?g.z>88:alt)
  }
  if(h.stage==='lesson'&&h.echoes){
   const g=w.sideTarget(s)
   if(alt){
    if(h.rig&&d.dist(p,g)>800)i.siege=true;else if(!h.rig)steer(g,435)
    if(d.dist(p,g)<510&&!h.rig)i.siege=true
    if(h.stand===1&&h.volley<=s.t)i.point=g
   }else{
    steer(g,70);i.height=s.high!==(g.z>88)
    if(h.echoes.carry!=null&&w.currents(s.t).some(a=>d.dist(p,a)<164))i.dash=true
   }
  }else if(h.stage==='lesson'){
   steer(w.perch,90)
   if(d.dist(p,w.perch)<130&&!h.rig)i.siege=true
   if(h.stand===1&&h.fly.length&&h.volley<=s.t){
    const target=h.fly[0];i.point={x:target.x+target.vx*.19,y:target.y+target.vy*.19};peaks++
   }
  }
  if(h.stage==='gift')i.skip=true
  if(h.stage==='battle'){
   if(!h.nest){if(h.left>0)i.swarm=true;else steer(w.iva,140)}
   else if(!h.nest.open){
    if(h.left>0)i.swarm=true
    else if(!h.rig){if(d.dist(p,h.nest)<1050)i.siege=true;else steer(h.nest)}
    else if(h.stand===1&&h.volley<=s.t)i.point={x:h.nest.x,y:h.nest.y}
   }else{
    if(!(h.left>0))i.swarm=true
    if(h.nest.fed<h.nest.need&&h.fly.length)steer(d.target(s),36)
    else {steer(h.nest);i.fire=true}
   }
  }
  tick(s,i)
  if(n===491||n===955)s=roundTrip(s)
 }
 console.log('Iva',alt,s.hive.stage,s.hive.memory,s.hive.seals,peaks,Math.round(s.t),s.mode,d.task(s),Math.round(s.p.x),Math.round(s.p.y))
 assert.equal(s.hive.seals,3);assert.equal(s.hive.memory,alt?'hunt':'shelter');assert(peaks>=2)
}
{
 const s=funded()
 for(const n of [0,1,3])assert(d.buy(s,3,n))
 s.spent=true
 assert(undo(s,3))
 assert(!d.buy(s,3,3))
}
