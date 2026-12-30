import test from 'node:test'
import assert from 'node:assert/strict'
import {estuary,create,step,unit,equip,buy,canBuy,restore,snapshot,rangeFlight,damage} from './dist/delta.mjs'
import {salvo,aimPoint,profile} from './dist/salvo.mjs'
import {Lens} from './dist/lens.mjs'
const field=()=>{
 const s=estuary()
 s.ships=[];s.blocks=[];s.hive.marked=false
 Object.assign(s.p,{x:0,y:3000,inv:0,dir:0})
 return s
}
const tick=(s,n,cmd={})=>{for(let j=0;j<n;j++)step(s,cmd)}
test('Aimed coordinates round trip through rotated, foreshortened screens',()=>{
 const s=field(),l=new Lens()
 for(const z of [17,43,134])for(const u of [0,.9,-2.62])for(const scale of [.21,1.8]){
  Object.assign(l,{u:Math.cos(u),v:Math.sin(u),scale,x:132,y:2812,ox:422,oy:195,c:Math.cos(1.05),d:Math.sin(1.05)})
  s.p.z=z
  const [x,y]=l.screen(-245,2730,43-z),q=aimPoint(s,l,x,y)
  assert.ok(Math.hypot(q.x+245,q.y-2730)<1e-8)
 }
})
test('Comet targets empty ground and cannot follow a unit that changes course',()=>{
 const s=field(),a=unit(s,'gun',433,3000)
 tick(s,6,{point:{x:800,y:3000}});assert.equal(s.manual,0)
 step(s,{point:{x:433,y:3000}})
 assert.equal(s.comets.length,1);a.y-=200
 tick(s,52);assert.equal(a.hp,a.max)
 assert.ok(s.events.some(e=>e.type==='nova'&&e.x===433&&e.y===3000))
 tick(s,70);step(s,{point:{x:433,y:2800}});tick(s,46)
 assert.equal(a.hp,a.max-91)
})
test('Manual area, two distinct specializations, and a larger siege footprint',()=>{
 for(const route of [1,2]){
  const s=field();s.ore=40;s.insight=5
  const q={x:323,y:2910}
  assert.equal(profile(s,q).r,106)
  assert.ok(buy(s,0,0)&&buy(s,0,route));assert.equal(profile(s,q).r,146)
  assert.equal(canBuy(s,0,3-route),false)
  const a=unit(s,'gun',350,2920)
  step(s,{point:q});assert.equal(s.comets.length,route===1?2:1)
  tick(s,60);assert.equal(a.max-a.hp,route===1?145:91)
  if(route===2)assert.ok(a.stun>s.t)
  step(s,{siege:true});assert.equal(profile(s,q).r,228)
 }
})
test('Arsenal and mining have separate gates. Resources alone cannot buy a capstone',()=>{
 const s=create();s.ships=[];s.armed=s.fixed=true;s.ore=93;s.insight=0
 assert.ok(!canBuy(s,7,0));step(s,{siege:true});assert.ok(!s.hive.rig)
 s.rocks=[{x:0,y:3000,cut:0}];tick(s,99,{use:true})
 assert.ok(s.siegeUnlocked);assert.equal(s.ore,98);assert.equal(s.insight,0)
 s.insight=3;assert.ok(buy(s,7,0)&&buy(s,7,1));assert.ok(!buy(s,7,3))
 s.insight++;assert.ok(buy(s,7,3));assert.equal(s.ore,75)
 const old=JSON.parse(snapshot(s));delete old.siegeUnlocked;delete old.insight;delete old.salvos;old.mods=old.mods.slice(0,7);old.weapon='comet'
 const resumed=restore(JSON.stringify(old))
 assert.ok(resumed.siegeUnlocked&&resumed.mods.length===8&&resumed.ore===75)
 assert.equal(resumed.weapon,'rail')
})
test('Rack size, launch intervals and reloading survive a checkpoint in mid-air',()=>{
 for(const [mods,n] of [[[],6],[[0,1],3],[[0,2],9],[[0,1,3],5],[[0,2,3],12]]){
  const s=field();s.mods[7]=mods;equip(s,true);unit(s,'gun',633,3000)
  step(s,{fire:true});assert.equal(s.missiles.length,1)
  assert.equal(s.salvos.length,n-1);assert.equal(equip(s,false),false)
  assert.equal(s.missiles[0].kind,mods.includes(1)?'hammer':'lance')
  tick(s,13);const r=restore(snapshot(s))
  assert.equal(r.salvos.length,s.salvos.length);assert.equal(r.nextRack,s.nextRack)
  tick(r,116,{fire:true});assert.equal(r.manual,1)
  assert.ok(r.plumes.length);assert.ok(equip(r,false));tick(r,250)
  assert.equal(r.plumes.length,0);assert.ok(r.decoys.length<6)
 }
})
function incoming(kind,x,kit){
 const s=field();if(kit)s.mods[7].push(0)
 s.p.dir=x<0?Math.PI:0
 const a=unit(s,'guard',451,3000,{fire:999})
 salvo(s,a,kind,s.p)
 const diverted=new Set()
 for(let j=0;j<139;j++){
  step(s,{x})
  for(const m of s.missiles)if(m.bait)diverted.add(m.id)
 }
 return [diverted.size,s.p.shield,s.p.hp]
}
test('A moving stern presents two basic decoys or a full fan. A stationary ship takes the salvo',()=>{
 assert.deepEqual(incoming('dart',-1,true),[4,30,100])
 assert.deepEqual(incoming('dart',-1,false),[2,6,100])
 assert.deepEqual(incoming('dart',0,true),[0,0,82])
 assert.deepEqual(incoming('dart',1,true),[0,0,94])
 assert.deepEqual(incoming('spire',0,true),[0,0,64])
 assert.deepEqual(incoming('spire',-1,true),[5,19,100])
 assert.deepEqual(incoming('hive',0,false),[0,0,70])
 assert.deepEqual(incoming('hammer',0,false),[0,0,98])
 assert.deepEqual(incoming('hammer',-1,true),[0,30,100])
})
test('A guard banks away, draws rockets and cannot divert every missile',()=>{
 const s=field();equip(s,true)
 const a=unit(s,'guard',451,3000,{fire:999})
 const diverted=new Set()
 for(let j=0;j<130;j++){step(s,{fire:true});for(const m of s.missiles)if(m.bait)diverted.add(m.id)}
 assert.ok(s.events.some(e=>e.type==='decoy'));assert.ok(a.flareAt>s.t)
 assert.ok(diverted.size>0&&diverted.size<6);assert.ok(a.hp<a.max)
})
test('A sentry glows before contact. A sacrifice prevents splash on nearby flockmates',()=>{
 const s=field();equip(s,true)
 for(let j=0;j<9;j++)unit(s,'bird',460+15*(j%3),3000+12*j,{phase:0,flock:0})
 let glow=0
 for(let j=0;j<110;j++){
  step(s,{fire:true})
  if(s.ships.some(a=>a.sacrifice))glow++
  if(s.events.some(e=>e.type==='parry'))break
 }
 assert.ok(glow>5)
 assert.equal(s.birdKills,1)
 assert.equal(s.ships.filter(a=>a.hp===a.max).length,8)
 assert.ok(s.events.some(e=>e.type==='fracture'&&e.method==='screen'))
})
test('The automatic blaster alone loses an exposed duel against two guards',()=>{
 const s=field()
 unit(s,'guard',412,3000);unit(s,'guard',292,3086)
 tick(s,1200);assert.equal(s.mode,'lost');assert.ok(s.t-17>5)
 const r=rangeFlight();tick(r,225)
 const source=r.ships.find(a=>a.lock?.rocket==='dart')
 assert.ok(source)
 const dir=Math.atan2(r.p.y-source.y,r.p.x-source.x)
 tick(r,180,{x:Math.cos(dir),y:Math.sin(dir)})
 assert.ok(r.luredAt)
 assert.ok(r.p.flareAt>r.t&&r.mode==='play')
})
test('Common kills no longer fund a full build',()=>{
 const s=field()
 for(let j=0;j<20;j++)damage(s,unit(s,'guard',52,3000),180,'rail')
 step(s);assert.equal(s.kills,20);assert.equal(s.ore,12)
})
test('Shatter spends remaining freeze time and sends one pulse to a second unit',()=>{
 const s=field();s.mods[0]=[0,2];s.mods[7]=[0,2]
 const a=unit(s,'gun',523,3000),b=unit(s,'gun',652,3000)
 damage(s,a,91,'comet');assert.ok(a.stun>s.t)
 damage(s,a,26,'rocket');assert.equal(b.max-b.hp,34);assert.equal(a.stun,s.t)
 damage(s,a,26,'rocket');assert.equal(b.max-b.hp,34)
})
test('Harpoon needs a live moving-class target and a recharging Comet',()=>{
 const s=field();s.mods[0]=[0,1];s.mods[4]=[0,1];s.nextComet=s.t+1.85
 damage(s,unit(s,'gun',534,3000),43,'rail')
 assert.equal(s.nextComet,s.t+1.85)
 const a=unit(s,'guard',544,3000)
 damage(s,a,43,'rail');assert.equal(s.nextComet,s.t+1)
 damage(s,a,43,'rail');assert.equal(s.nextComet,s.t+1)
})
test('The capacitor counts a decoyed salvo once even if two seekers are fooled',()=>{
 const s=field();s.mods[3]=[0,1];s.mods[7]=[0];s.p.shield=10;s.lastHit=s.t;s.p.dir=Math.PI
 salvo(s,unit(s,'guard',451,3000,{fire:999}),'dart',s.p)
 tick(s,144,{x:-1});assert.equal(s.p.shield,18)
})
