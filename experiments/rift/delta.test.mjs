import test from 'node:test'
import assert from 'node:assert/strict'
import {create,unit,step,context,dist,buy,canBuy,target,rockAt,dock,pad,cache,ruins,zones,restore,snapshot,count,lock} from './dist/delta.mjs'
import {microRadioAdvance,microRadioPublish} from './dist/network.mjs'
import {fly} from './delta-run.mjs'
const tick=(s,n,i={})=>{for(let j=0;j<n;j++){step(s,i);s.events.length=0}return s}
const isolated=()=>{
 const s=create();s.ships=[];s.blocks=[];s.fixed=s.armed=true;s.p.shield=s.maxShield;s.p.hp=100
 return s
}
const place=(s,o)=>Object.assign(s.p,{x:o.x,y:o.y,vx:0,vy:0})
test('Emergency — action at the dock and arsenal, safe checkpoint, no live contact at arrival',()=>{
 const s=create();assert.equal(target(s),dock);assert.equal(s.p.hp,38)
 s.ships=[];s.viewRange=1300
 place(s,dock);s.latch=true;tick(s,160)
 assert.equal(s.fixed,true);assert.equal(s.p.hp,100);assert.equal(target(s),cache)
 assert.equal(s.sputter,false);tick(s,86)
 assert.equal(s.ships.length,4)
 assert.ok(s.ships.every(a=>dist(a,s.p)>s.viewRange))
 place(s,cache);s.latch=true;tick(s,55)
 assert.ok(s.armed);assert.equal(s.weapon,'rail');assert.equal(s.insight,2);assert.equal(s.seekKit,true)
 const r=restore(snapshot(s));assert.equal(r.ore,4);assert.ok(r.armed);assert.equal(r.latch,false)
})
test('Low altitude is required for work. One tap descends and completes an action. No mirrored altitude.',()=>{
 const s=isolated(),w=unit(s,'walker',310,3000),f=unit(s,'interceptor',-460,3000)
 step(s,{height:true});tick(s,48);assert.equal(s.p.z,134);assert.equal(w.z,14);assert.equal(f.z,134)
 place(s,ruins[3]);s.latch=true;tick(s,93)
 assert.equal(s.p.z,43);assert.equal(s.friends.length,1);assert.deepEqual(s.found,[3])
 assert.ok(rockAt(-626,-167,43));assert.ok(!rockAt(-626,-167,134))
})
test('Rail acquires a target behind the pilot while travelling forward, reverse keeps heading',()=>{
 const s=isolated();s.p.dir=0;const w=unit(s,'walker',-281,3000)
 step(s,{x:1,fire:true});assert.ok(s.p.vx>0);assert.equal(s.p.dir,0);assert.ok(w.hp<w.max)
 tick(s,35,{x:-1,reverse:true});assert.equal(s.p.dir,0);assert.ok(s.p.vx<0)
})
test('Reactor needs a manual comet even with the shield offline',()=>{
 const s=isolated(),r=unit(s,'core',180,3000)
 tick(s,140,{fire:true});assert.equal(r.hp,r.max);assert.equal(lock(s,{},false),null)
 step(s,{point:{x:r.x,y:r.y}});tick(s,120,{fire:true});assert.ok(r.exposed);assert.ok(r.hp<r.max)
})
test('The five original trees enforce two mutually exclusive routes to their final node',()=>{
 for(let j=0;j<5;j++)for(const path of [1,2]){
  const s=isolated();s.ore=23;s.insight=4;assert.ok(!canBuy(s,j,3))
  assert.ok(buy(s,j,0));assert.ok(buy(s,j,path));assert.ok(!canBuy(s,j,3-path));assert.ok(buy(s,j,3))
  assert.equal(s.ore,0);assert.ok(!buy(s,j,3));assert.deepEqual(restore(snapshot(s)).mods[j],[0,path,3])
 }
})
test('A patrol must wait for the relay. Destruction or suppression cuts the second hop.',()=>{
 for(const mode of ['ok','dead','muted']){
  const s=isolated(),a=unit(s,'scout',0,0),b=unit(s,'jammer',570,0),c=unit(s,'flank',1100,0)
  const w={members:s.ships}
  microRadioPublish(w,a,'contact',{at:0,x:42},0);assert.ok(!b.microIntel)
  microRadioAdvance(w,.5);assert.equal(b.microIntel.x,42);assert.ok(!c.microIntel)
  if(mode==='dead')b.hp=0
  if(mode==='muted')b.muted=3
  microRadioAdvance(w,1.1);assert.equal(c.microIntel?.x,mode==='ok'?42:undefined)
 }
})
test('Actual reports lead to a telegraphed strike. Altitude evades it and a convoy pulse redirects it.',()=>{
 const s=isolated();unit(s,'scout',368,3000);unit(s,'flank',408,3000)
 tick(s,29);assert.ok(s.strike);assert.ok(s.strike.until>s.t+1)
 const a=s.ships.find(a=>a.id===s.strike.sender);s.delivered[2]=true
 step(s,{pulse:true});assert.ok(s.strike.back);tick(s,26)
 assert.ok(a.hp<=0);assert.ok(s.lastStrike);assert.ok(!s.strike)
 for(const high of [false,true]){
  const v=isolated();v.p.inv=0;v.strike={x:0,y:3000,z:43,until:.96}
  step(v,{height:high});tick(v,60);assert.equal(v.p.hp,high?100:81)
 }
})
test('Bastion bounces shells, cave dash distracts enemies with a decoy',()=>{
 const s=isolated();s.delivered=[true,true,false]
 const w=unit(s,'guard',339,3000)
 s.shots.push({x:180,y:3000,z:43,vx:-150,vy:0,hurt:16,life:2,src:w.id})
 step(s,{pulse:true,dash:true,x:1});assert.equal(s.shots[0].reflected,true);assert.equal(s.echo.x,0)
 tick(s,22);assert.ok(w.hp<w.max);assert.ok(s.p.x>100);assert.equal(w.microIntel.x,0)
 tick(s,173);assert.equal(s.echo,null)
})
test('The three flocks emerge in stages instead of spawning in combat range in one frame',()=>{
 const s=create();s.fixed=s.armed=true;s.p.inv=99;place(s,zones[1])
 // Auto-fire can already have destroyed some of the first brood.
 const emerged=()=>s.ships.filter(a=>a.type==='bird'&&!a.roost).length+s.birdKills
 assert.equal(emerged(),0);tick(s,123);assert.equal(emerged(),18)
 tick(s,390);assert.equal(emerged(),36);tick(s,390);assert.equal(emerged(),54)
})
test('A trapped pilot can cut the arm. Ordinary fire cannot defeat the predator.',()=>{
 for(const cut of [false,true]){
  const s=isolated();s.beast={x:131,y:3000,hp:281,wind:0,cool:0}
  tick(s,82,{fire:true});assert.ok(s.grip>0);assert.equal(s.beast.hp,281)
  tick(s,248,{use:cut});assert.equal(s.grip,0);assert.equal(s.p.hp,cut?100:35)
  if(cut)assert.equal(s.beast,null)
 }
})
test('The pilot can be rescued. The lost shield and interception of an otherwise fatal meteor both persist.',()=>{
 for(const rescue of [true,false]){
  const s=isolated();place(s,pad);s.entryScene=.001;tick(s,460,{rescue})
  assert.equal(!!s.ally,rescue);assert.equal(s.p.shield,rescue?0:s.maxShield)
  const r=restore(snapshot(s));tick(r,10)
  if(rescue)assert.ok(Number.isFinite(r.ally.x+r.ally.y))
  r.ending=.001;tick(r,1982)
  assert.equal(r.mode,'won');assert.equal(r.survivors||0,rescue?1:0);assert.ok(r.broken)
 }
})
test('Default seed — fly from wreck to orbit, no teleports or state overrides at gates',()=>{
 const s=fly(731)
 assert.equal(s.mode,'won');assert.equal(count(s),3);assert.ok(s.manual>0)
 assert.ok(s.birdKills>=40);assert.ok(s.broken);assert.ok(s.seen);assert.equal(s.survivors,3)
 assert.ok(s.kills>60);assert.ok(s.net.radioSerial>0)
})
test('Docking from a moving craft needs only a tap, no frame-perfect stop',()=>{
 const s=create();s.ships=[]
 place(s,{x:dock.x+124,y:dock.y});s.p.vx=-141;s.latch=true
 tick(s,160,{x:-1});assert.equal(s.fixed,true);assert.ok(dist(s.p,dock)<140)
})
