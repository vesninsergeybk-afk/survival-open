import test from 'node:test'
import assert from 'node:assert/strict'
import {create,estuary,snapshot,restore,step,context,unit,buy,canBuy,target,dist,task} from './dist/delta.mjs'
import {fly} from './delta-run.mjs'
import {iva,withdraw,sideTarget} from './dist/wings.mjs'

const tick=(s,n,i={})=>{for(let j=0;j<n;j++){step(s,i);s.events.length=0}return s}
function field(gift=false){
 const s=estuary()
 s.ships=[];s.hive.marked=false;s.ore=80;s.insight=8
 Object.assign(s.p,{x:0,y:3000})
 if(gift)Object.assign(s.hive,{stage:'done',gift:true,won:true})
 return s
}

test('Load a pre-Iva campaign without revealing the location or losing old upgrades',()=>{
 const old=JSON.parse(snapshot(create()))
 delete old.hive;old.mods=old.mods.slice(0,5);old.mods[1]=[0,2]
 const s=restore(JSON.stringify(old))
 assert.deepEqual(s.mods[1],[0,2]);assert.equal(s.mods.length,8)
 assert.ok(!s.hive.found&&!sideTarget(s));assert.ok(!canBuy(field(),6,0))
 assert.notEqual(target(s).label,iva.label)
 assert.equal(estuary().hive.marked,true)
})

test('Unarmed pilots can discover the signal. Decline, re-enter and withdraw safely',()=>{
 const s=field();s.armed=false;s.p.x=iva.x-118;s.p.y=iva.y
 tick(s,1);assert.ok(s.hive.found);assert.notEqual(context(s)?.key,'iva')
 s.armed=true;s.carrying=0;assert.notEqual(context(s)?.key,'iva')
 s.carrying=-1;assert.equal(context(s).key,'iva')
 s.latch=true;tick(s,65);assert.equal(s.hive.stage,'meet')
 step(s,{decision:'leave'});assert.equal(s.hive.stage,'quiet')
 s.latch=true;tick(s,65);step(s,{decision:'enter'})
 assert.equal(s.hive.stage,'flight');assert.ok(dist(s.p,iva)>500)
 const resumed=restore(snapshot(s))
 withdraw(resumed);assert.equal(resumed.hive.stage,'quiet')
 assert.ok(dist(resumed.p,iva)<203);assert.equal(context(resumed).key,'iva')
})

test('Dry land only. A single tap during deployment fires, raises the alarm and allows a retreat',()=>{
 const s=field();s.p.x=700;step(s,{siege:true});assert.ok(!s.hive.rig)
 s.p.x=0;const gun=unit(s,'gun',800,3000)
 step(s,{siege:true,point:{x:gun.x,y:gun.y}});assert.ok(s.hive.primed)
 tick(s,110)
 assert.equal(gun.hp,54);assert.equal(s.manual,1);assert.equal(s.hive.stand,1)
 assert.equal(s.ships.filter(a=>a.breacher).length,5)
 tick(s,30,{x:1});assert.equal(s.hive.stand,0);assert.ok(s.p.x>0)
})

test('Cargo blocks both forms. An interrupted deployment cancels a buffered shot',()=>{
 const s=field(true);s.carrying=1
 step(s,{siege:true,swarm:true});assert.ok(!s.hive.rig&&!s.hive.left)
 s.carrying=-1;step(s,{siege:true,point:{x:766,y:3000}});step(s,{siege:true});tick(s,45)
 step(s,{siege:true});tick(s,80);assert.equal(s.manual,0)
})

test('Swarm lasts 15 s, eats the walker, restores the hull shape, recharges in 24 s',()=>{
 const s=field(true),h=s.hive
 unit(s,'walker',80,3000)
 step(s,{swarm:true});tick(s,60)
 assert.ok(h.mass>=4);assert.ok(!s.ships.length);assert.equal(h.duration,15)
 tick(s,835);assert.ok(h.left>0);tick(s,6)
 assert.equal(h.left,0);assert.ok(h.cool>23.9)
 step(s,{swarm:true});assert.equal(h.left,0)
 tick(s,1440);step(s,{swarm:true});assert.ok(h.left>14)
})

test('Devourer grip releases, its remains replace explosion. Specialisations are mutually exclusive',()=>{
 const s=field(true),h=s.hive
 h.won=false
 assert.ok(buy(s,6,0));assert.ok(!canBuy(s,6,2))
 s.beast={x:83,y:3000,hp:281,wind:0,cool:0};s.grip=3
 step(s,{swarm:true});assert.equal(s.grip,0);assert.equal(h.duration,21)
 tick(s,100,{fire:true});assert.ok(!s.beast&&h.carcass)
 assert.ok(buy(s,6,1));assert.ok(!buy(s,6,2));assert.ok(!buy(s,6,3))
 tick(s,1);assert.ok(h.screen)
 h.won=true;assert.ok(buy(s,6,3))
 s.p.hp=70;step(s,{swarm:true});assert.ok(s.p.hp>70)
 tick(s,1441);step(s,{swarm:true});assert.equal(h.duration,25)
})

test('The two memories alter growth and shield recovery independently',()=>{
 function eat(memory){
  const s=field(true);s.hive.memory=memory;s.p.shield=0;s.lastHit=s.t
  unit(s,'walker',65,3000);step(s,{swarm:true});tick(s,49);return s
 }
 const a=eat('hunt'),b=eat('shelter')
 assert.ok(a.hive.mass>b.hive.mass);assert.ok(a.p.shield<b.p.shield)
})

for(const memory of ['hunt','shelter'])test('Wreck, memory, siege, three breaches, batteries and liftoff / '+memory,()=>{
 const seen=new Set(),costs=new Set()
 let restored=false,echo=false
 const s=fly(731,memory==='hunt'?[0,1,2]:[2,1,0],(s,f,i,log)=>{
  if(log)return
  const h=s.hive
  seen.add(h.stage)
  if(h.nest)costs.add(h.nest.need)
  if(h.ghost?.path.length>5)echo=true
  if(h.seals===1&&h.nest?.open&&h.left>0&&!restored){
   const resumed=restore(snapshot(s))
   assert.deepEqual(resumed.hive,h)
   assert.equal(task(resumed),task(s))
   Object.assign(s,resumed);restored=true
  }
 },true,memory)
 assert.deepEqual([...seen],['quiet','meet','flight','lesson','gift','battle','done'])
 assert.deepEqual([...costs],[0,8,16]);assert.ok(restored&&echo)
 assert.ok(s.hive.won&&s.hive.seals===3&&s.hive.siegeKills>=30)
 assert.equal(s.hive.memory,memory);assert.equal(s.mode,'won')
})
