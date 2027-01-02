import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as d from './dist/delta.mjs'
import {shore} from './dist/atlas.mjs'
import {bases} from './dist/outposts.mjs'
import {ground,visible} from './dist/strata.mjs'
import {TacticalPlan,maneuver} from './dist/nanotactics.mjs'
import {impulse} from './dist/geology.mjs'
import {install,has,catalogue} from './dist/advanced.mjs'
import {undo} from './dist/progress.mjs'
import {salvo} from './dist/salvo.mjs'
import {spill,waterPath} from './dist/wildland.mjs'
const save=(s,n)=>{if(process.env.PICS)fs.writeFileSync('webqa/qa/'+n+'.json',d.snapshot(s))}
function fly(s,n){
 for(let j=0;j<n;j++){d.step(s,{});s.events=[]}
}
const copy=s=>d.restore(d.snapshot(s))
const b=bases[4],p=b.face
{
 const s=d.strait()
 const cut=side=>{impulse(s,{x:p.x+p.r*.69*side,y:p.y,z:4},111,1);s.t+=1.1}
 const point=x=>({x:p.x+p.r*x,y:p.y,z:43})
 cut(1)
 const height=x=>ground(80,s.terrain[80],x,0,s.t)
 assert(height(.4)<50&&height(-.4)>156)
 assert(!d.rockAt(point(.4).x,p.y,43,false,s))
 assert(d.rockAt(point(-.4).x,p.y,43,false,s))
 cut(-1)
 assert(height(-.4)<51&&height(.4)<51&&height(0)>120)
 assert(!visible(s,point(-1.32),point(1.32)))
 cut(1);cut(-1)
 const loaded=copy(s)
 assert(visible(loaded,point(-1.32),point(1.32)))
 assert(!d.rockAt(p.x,p.y,43,false,loaded))
 console.log('Cuts on opposing slopes open local notches, then a through pass')
}
{
 let s=d.strait()
 Object.assign(s.p,{x:p.x-p.r-11,y:p.y,inv:90})
 assert.equal(d.context(s).o.face,b.id)
 s.latch=true;fly(s,117)
 assert.equal(s.terrain[80].n,2);assert(s.latch)
 save(s,'cut13')
 s=copy(s);s.latch=true;fly(s,131)
 assert(s.forts[4].fall&&!s.latch)
 s.p.x=p.x+36;s.p.y=p.y+132;save(s,'slide13')
 const money=s.ore;fly(s,58)
 assert.equal(s.forts[4].down,'slide')
 assert.equal(s.ore,money+9)
 save(s,'after13')
 console.log('Held cutter, resumed mid-cut, tower buried, loot once')
}
function strike(destroyed){
 const s=d.strait(),a=bases[6]
 Object.assign(s.p,{x:a.x+223,y:a.y+150,inv:60});s.raid=6
 if(destroyed)s.forts={4:{down:'assault'}}
 fly(s,1)
 for(const target of s.ships)if(target.garrison===7)target.hp=0
 fly(s,176)
 return s
}
{
 const a=strike(false),b=strike(true)
 assert(a.strike?.network)
 assert(!b.strike?.network)
 fly(a,243);assert(a.forts[6].relief)
 const c=strike(false);c.forts[5]={down:'slide'};fly(c,271);assert(!c.forts[6].relief)
 assert(maneuver(a,a.ships.find(a=>a.fort===7)))
 console.log('Scout reports, artillery, hangar reserve, eastern dodge')
}
{
 const s=d.strait()
 const y=-2395
 let x=4700
 while(x<5900&&shore(x,y)<-19)x++
 while(x>4120&&shore(x,y)>-14)x--
 assert(shore(x,y)<0)
 Object.assign(s.p,{x:x-154,y:y+81,inv:25})
 spill(s,{x,y},true)
 fly(s,309)
 assert(s.tar?.length>0&&s.slicks[0].patches.every(q=>shore(q.x,q.y)<0))
 assert(s.tar.every(b=>shore(b.x,b.y)>=0&&shore(b.x,b.y)<.2))
 assert(!waterPath({x:6896,y:-1960},{x:6962,y:-1960}))
 const v=copy(s)
 fly(s,60);fly(v,60);assert.deepEqual(s.tar,v.tar);assert.deepEqual(s.slicks,v.slicks)
 save(s,'oil13');s.rain=1;s.wet=.98;s.windX=-41;save(s,'storm13')
 console.log('Bank residue, oil parcels, deterministic replay',x,y,s.tar.length)
}
{
 for(let j=0;j<8;j++){
  const s=d.strait()
  s.mods[j]=[0,1,3]
  const before=[s.insight,s.ore]
  assert.equal(catalogue[j].length,4)
  assert(!install(s,j,3))
  for(const n of [0,1,3])assert(install(s,j,n))
  assert(!undo(s,j))
  assert(install(s,j,2))
  assert(has(copy(s),j,2)&&!has(copy(s),j,1))
  assert(!install(s,j,0,true))
  for(const n of [3,2,0])assert(install(s,j,n,true))
  assert.deepEqual([s.insight,s.ore],before)
 }
 console.log('8 advanced trees, locks, swaps, exact refunds')
}
function room(){
 const s=d.strait()
 Object.assign(s.p,{x:61,y:250,inv:100})
 s.ships=[];s.blocks=[];s.raid=null;s.nextAuto=1000
 return s
}
{
 const s=room()
 for(const n of [0,1,3])assert(install(s,7,n))
 const pack=Array.from({length:5},(_,i)=>d.unit(s,'scout',270+i*34,252))
 salvo(s,s.p,'lance',pack[0])
 assert.equal(new Set(s.salvos.map(m=>m.to)).size,5)
 s.salvos=[];pack[0].jammed=s.t+2
 salvo(s,s.p,'lance',pack[0])
 assert.equal(new Set(s.salvos.map(m=>m.to)).size,1)
 s.missiles=[{enemy:false,to:pack[0].id,age:.05}]
 d.damage(s,pack[0],110,'rocket')
 assert(s.missiles[0].retargeted&&s.missiles[0].to===pack[1].id)
}
{
 const s=room()
 for(const n of [0,1,3])assert(install(s,6,n))
 s.hive.left=9;s.hive.born=s.t;s.nextComet=84
 for(let i=0;i<8;i++)d.damage(s,d.unit(s,'scout',233,204),200,'nano')
 assert(Math.abs(s.hive.left-13.2)<1e-6&&s.nextComet===s.t)
}
{
 const s=room()
 for(const n of [0,1,3])assert(install(s,0,n))
 const a=d.unit(s,'guard',330,251,{jammed:s.t+2,lock:{}}),b=d.unit(s,'interceptor',378,252)
 d.damage(s,a,31,'comet')
 assert(b.jammed>s.t&&a.magnetic>s.t&&!a.lock)
 const plan=new TacticalPlan();plan.bind(s);assert(plan.start(s,12))
 assert(plan.paint(s,[a.id,b.id]))
 assert(new Set(plan.orders.map(q=>q.targetId)).size===2)
}
console.log('Guidance, retarget, swarm feed cap and tactical queue passed')

import {connect,linked} from './dist/doctrine.mjs'
import {bomb} from './dist/wings.mjs'
function pair(s,key){
 for(const i of [1,3,5])if(!s.mods[i]?.length)s.mods[i]=[0]
 assert(connect(s,key))
 assert(linked(s,key))
}
{
 const s=room()
 pair(s,'spill')
 const a=d.unit(s,'guard',295,245),near=Array.from({length:4},(_,j)=>d.unit(s,'guard',326+j*18,260))
 d.damage(s,a,7,'comet')
 const h=near.map(b=>b.hp)
 d.damage(s,a,7,'nano');d.damage(s,a,7,'nano')
 assert.deepEqual(near.map((b,j)=>h[j]-b.hp),[39,39,39,0])
}
{
 const s=room()
 pair(s,'net')
 const a=d.unit(s,'guard',295,245),b=d.unit(s,'scout',330,261),c=d.unit(s,'guard',310,272,{insulated:true})
 d.damage(s,a,7,'nano')
 assert(a.hound>s.t)
 d.damage(s,a,7,'rocket')
 assert(b.jammed>s.t&&b.flareAt>s.t&&!(c.jammed>s.t))
}
{
 const s=room()
 pair(s,'sling')
 d.step(s,{x:1,dash:true})
 s.p.shield=0
 const a=d.unit(s,'guard',295,245)
 d.damage(s,a,7,'rail');d.damage(s,a,7,'rail')
 assert.equal(s.p.shield,14)
}
{
 const s=d.strait()
 pair(s,'quench')
 Object.assign(s.p,{x:p.x-p.r-11,y:p.y,inv:90})
 s.latch=true;fly(s,65);s.latch=false;fly(s,12)
 assert.equal(s.terrain[80].n,1)
 bomb(s,{...p,z:4,r:208},{fx(){},blast(){},damage:d.damage,demolish(){}})
 assert(s.terrain[80].gone)
 fly(s,83)
 assert.equal(s.raid,5)
 const q=copy(s)
 q.raid=4
 assert.match(d.target(q).label,/Ремонт/)
 assert.match(d.task(q),/руинам/)
 for(const k of [5,6]){
  const a=bases[k]
  Object.assign(s.p,{x:a.x+148,y:a.y+196})
  fly(s,1)
  d.damage(s,s.ships.find(a=>a.fort===k+1),900,'rail')
  fly(s,3)
  assert.equal(s.raid,k<6?k+1:null)
 }
 assert.equal(s.promotion.reason,'Пролив свободен')
 const n=s.insight;fly(s,63);assert.equal(n,s.insight)
}
console.log('Four new cross-branch links, repair route and 3/3 strait reward passed')
{
 const s=room(),p=new TacticalPlan()
 p.bind(s);assert(p.start(s,0))
 const entry=p.charge(s)
 p.frame(s,.13,3050,false,false)
 assert.equal(p.charge(s),entry)
 p.frame(s,.13,7540,false,false)
 assert(Math.abs(p.charge(s)-(entry-7.54+2.1+3.2))<.0001)
 p.frame(s,.13,14100,false,false)
 assert(!p.planning&&p.charge(s)===0)
 p.frame(s,.13,14230,false,false)
 assert.equal(p.charge(s),0)
 s.t+=1.3
 p.frame(s,.13,15600,false,false);assert(p.charge(s)>0)
 s.tacticalLab.reserve=8;s.hive.left=9
 assert(p.start(s,16000))
 assert.equal(p.quick(s,35000,{x:450,y:280}),false)
 assert(!s.hive.surge)
 console.log('Bounded stall credit, cooldown and expired swarm order passed')
}
{
 // Two orders displayed as affordable. A long render stalls confirmation.
 function planFor(cost){
  const s=room(),p=new TacticalPlan()
  const a=d.unit(s,'guard',330,251),b=d.unit(s,'interceptor',378,252)
  s.tacticalLab.reserve=cost;p.bind(s);assert(p.start(s,0))
  p.frame(s,.04,40,false,false)
  assert(p.paint(s,[a.id,b.id]))
  assert.equal(p.orders.length,2)
  return [s,p]
 }
 let [s,p]=planFor(1.35)
 assert(p.commit(s,3550),'accept the last displayed pair during a render stall')
 assert(p.charge(s)<1e-8)
 ;[s,p]=planFor(1.35)
 assert(!p.commit(s,6100),'cannot spend beyond the remaining allowance')
 assert(p.charge(s)<.11)
 p.frame(s,.13,6400,false,false)
 assert(!p.planning)
}
console.log('Last displayed pair survives a slow frame, stale confirmation rejected')
