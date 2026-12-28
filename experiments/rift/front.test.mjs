import test from 'node:test'
import assert from 'node:assert/strict'
import {start,scene,step,spawn,checkpoint,objectiveText} from './dist/flight.mjs'
import {launchData,learn,leviathan,strike} from './dist/front.mjs'
import {bank,ridgeAt,ridges} from './dist/valley.mjs'
import {mineral} from './dist/systems.mjs'
import {geometry} from './dist/yard.mjs'
import {ascend} from './campaign-run.mjs'
import {fly} from './simulate.mjs'
const run=(s,n,input={})=>{for(let i=0;i<n;i++){step(s,input);s.events.length=0}}
const fresh=()=>scene(launchData(start(2)))
const quiet=()=>{const s=fresh();s.ships=[];return s}
const orbit=()=>scene({...launchData(start(3)),stage:0,seedPod:true,comet:true})
test('new slot begins on land, legacy launch begins in orbit, save arrays never alias',()=>{
 const data=launchData(start(7)),s=scene(data)
 assert.equal(scene(start(7)).land,undefined)
 assert.equal(s.land,true);assert.match(objectiveText(s),/жилу/)
 assert.ok(mineral(s).deposit);run(s,78,{mine:true})
 assert.ok(s.seedPod);assert.equal(s.xp,1);assert.equal(learn(s,1),false)
 assert.ok(learn(s,0));assert.equal(data.ranks[0],0);assert.equal(learn(s,0),false)
 const next=checkpoint(s);assert.equal(next.seams,0);assert.equal(next.ranks[0],1)
 assert.equal(scene(next).xp,1)
})
test('missing the seam with a pulse or charging through it cannot block a mission',()=>{
 let s=quiet(),target=mineral(s);step(s,{pulse:true});run(s,16,{x:1,boost:true})
 assert.ok(!target.dead);run(s,86,{mine:true});assert.ok(s.seedPod)
})
test('high flight crosses low passes, blocks descent on rock and stops at tall peaks',()=>{
 let s=quiet(),p=s.p
 Object.assign(p,{x:-54,y:83});step(s,{height:true})
 assert.equal(s.high,true);assert.equal(p.x,-54)
 step(s,{height:true});assert.ok(s.high)
 Object.assign(p,{x:333,y:264});step(s);assert.ok(Math.hypot(p.x-333,p.y-264)>120)
 Object.assign(p,{x:5,y:575});step(s,{mine:true});assert.ok(!s.high&&s.drill)
 assert.ok(ridgeAt(-54,83,false));assert.ok(!ridgeAt(-54,83,true))
})
test('capture needs a mined pod and a low pass, optional second battery yields one more point',()=>{
 let s=quiet()
 run(s,74,{mine:true});s.p.x=-545;s.p.y=-118;step(s,{height:true});run(s,117)
 assert.ok(!s.comet);step(s,{height:true});run(s,110);assert.equal(s.bases[0].capture,1)
 assert.ok(s.comet);assert.equal(s.xp,2)
 s.p.x=529;s.p.y=-247;run(s,113);assert.equal(s.xp,3)
})
test('drought and rain, scorched earth and falling trees are persistent within this mission',()=>{
 let s=quiet(),tree=s.trees.find(a=>bank(a.x,a.y)>30)
 let a=spawn(s,'dart',tree.x,tree.y);a.hp=1;Object.assign(s.p,{x:tree.x,y:tree.y});step(s,{pulse:true})
 assert.ok(s.scars.length&&tree.down);run(s,750);assert.ok(s.rain>.7);run(s,1300);assert.equal(s.rain,0)
})
test('turret egg rejects water, redeploys after cooldown, two nests form a damaging beam',()=>{
 const s=quiet();s.seedPod=true;s.ranks[2]=3
 Object.assign(s.p,{x:-385,y:618});step(s,{turret:true});assert.equal(s.pods.length,0)
 Object.assign(s.p,{x:-95,y:555});step(s,{turret:true});step(s,{turret:true});assert.equal(s.pods.length,1)
 run(s,361);s.p.x=97;step(s,{turret:true});assert.equal(s.pods.length,2)
 const a=spawn(s,'gun',0,555);a.stun=12;step(s);assert.ok(a.hp<a.max)
 s.shots.push({x:-62,y:555,vx:0,vy:0,life:1,damage:18});step(s);assert.ok(!s.shots.some(b=>!b.friendly))
})
test('ordinary weapons cannot free a held pilot, a single cutter command can',()=>{
 const s=quiet();s.p.inv=0;leviathan(s,157,575);run(s,125);assert.ok(s.grab)
 const n=s.beast.arms;run(s,10,{boost:true,fire:true,pulse:true});assert.ok(s.grab)
 step(s,{mine:true});run(s,61)
 assert.ok(!s.grab);assert.equal(s.beast.arms,n-1);assert.equal(s.p.hp,100)
})
test('failed escape costs 65 hull even with a full shield, changing altitude evades the lunge',()=>{
 const s=quiet();s.p.inv=0;leviathan(s,173,575);run(s,374)
 assert.equal(s.p.hp,35);assert.ok(!s.grab)
 const q=quiet();q.p.inv=0;leviathan(q,173,575);run(q,60);step(q,{height:true});run(q,88);assert.ok(!q.grab&&!q.beast.prey)
})
test('the predator feeds on a patrol, but a shot through its tentacle frees its prey',()=>{
 for(let intervene of [true,false]){
  const s=quiet();leviathan(s,32,475);const b=s.beast;b.hp=455
  const victim=spawn(s,'dart',32,343);victim.stun=14
  s.p.y=820;s.p.x=500;run(s,125);assert.equal(b.prey,victim);assert.ok(b.hold)
  if(intervene)assert.ok(strike(s,{x:b.x,y:b.y-70,life:1,damage:57}))
  run(s,125);assert.equal(s.ships.includes(victim),intervene);assert.equal(b.hp>455,!intervene)
 }
})
test('meteors hit foes in either layer, pilots can fly above the impact',()=>{
 for(const high of [false,true]){
  const s=orbit();s.t=6.5;s.high=high;s.p.inv=0;step(s);assert.equal(s.falls.length,7)
  const a=spawn(s,'gun',s.p.x+57,s.p.y);a.stun=7;s.falls=[{x:s.p.x,y:s.p.y,life:.01}];step(s)
  assert.equal(s.p.shield===45,high);assert.ok(a.hp<=0)
 }
})
test('a comet pair detonates on a group and applies frost',()=>{
 const s=orbit();s.ranks[1]=3;s.salvo=0
 const a=spawn(s,'gun',-140,430);a.hp=a.max=405
 step(s);assert.equal(s.orbs.length,2);run(s,23)
 assert.ok(a.hp<a.max&&a.stun>0)
})
test('cyst stops the gate timer and can only be removed by mining',()=>{
 const s=quiet();s.p.x=s.home.x;s.p.y=s.home.y
 s.seedPod=s.comet=true;s.invasion=true;s.siege=10;step(s)
 s.ships=[];let time=s.siege;run(s,126,{fire:true,pulse:true})
 assert.equal(s.siege,time);assert.equal(mineral(s),s.cyst);run(s,85,{mine:true})
 assert.ok(s.cyst.dead&&s.siege>time)
})
test('both ground routes reach orbit through the real controls, with all equipment',()=>{
 for(const east of [false,true]){
  let s=ascend(1,false,east);assert.equal(s.mode,'ascent');assert.ok(s.wave&&s.cyst.dead)
  let a=fly(checkpoint(s),'orbit',0,1).s;assert.equal(a.mode,'route');assert.equal(a.seams,2)
  let b=fly(checkpoint(a,'ghost')).s;assert.equal(b.mode,'kit')
  let c=fly(checkpoint(b,'ghost',1)).s;assert.equal(c.mode,'won');assert.ok(c.seedPod&&c.comet)
 }
})
test('forest, peaks, batteries, crystals and all articulations have finite 3D meshes',()=>{
 for(let key of ['pine:0','pine:1','vein:4','maw','arm:0','arm:1','arm:2','arm:3','emplacement:2','hauler',...ridges.map((r,i)=>'ridge:'+i)]){
  let a=geometry(key);assert.ok(a.length&&a.length%30===0&&a.every(Number.isFinite),key)
 }
})
test('one specialization only, four supporting ranks are bounded by a seven-point budget',()=>{
 let s=quiet();s.seedPod=s.comet=true;s.xp=7
 for(const i of [1,1,1,2,2])assert.ok(learn(s,i))
 assert.ok(!learn(s,2));assert.equal(s.xp,2)
 assert.ok(learn(s,0));assert.ok(learn(s,0))
 assert.equal(checkpoint(s).xp,0)
})
test('harvesters heal anti-air batteries, stealing the vein provokes the hauler',()=>{
 const s=fresh(),o=s.ships.find(a=>a.harvest),gun=s.ships.find(a=>a.flak)
 gun.hp=22;o.wait=.001;step(s);assert.ok(gun.hp>22)
 s.p.x=o.x;s.p.y=o.y;step(s,{mine:true})
 assert.equal(o.type,'gun');assert.equal(o.harvest,null)
})
