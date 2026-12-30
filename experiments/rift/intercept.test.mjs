import test from 'node:test'
import assert from 'node:assert/strict'
import {estuary,intercept,step,unit,restore,snapshot,damage,rangeFlight} from './dist/delta.mjs'
import {salvo,series} from './dist/salvo.mjs'
import {geometry} from './dist/yard.mjs'

const tick=(s,n,input={})=>{for(let i=0;i<n;i++)step(s,input)}
function field(){
 const s=estuary()
 s.ships=[];s.blocks=[];s.hive.marked=false
 Object.assign(s.p,{x:0,y:3000,inv:0,dir:0})
 return s
}
const heavy=(s,x)=>unit(s,'walker',x,3000,{heavy:true,max:164,hp:164,r:33,fire:s.t+2,dir:Math.PI})

test('Incoming rockets track a moving pilot across the original line of fire',()=>{
 const s=field(),a=unit(s,'guard',515,3000,{fire:999})
 salvo(s,a,'dart',s.p)
 const ids=new Set()
 let turned=0,maxSpeed=0
 for(let i=0;i<80;i++){
  step(s,{y:1})
  for(const m of s.missiles){
   ids.add(m.id)
   if(m.ty>3050&&m.vy>120)turned++
   maxSpeed=Math.max(maxSpeed,Math.hypot(m.vx,m.vy))
  }
 }
 assert.equal(ids.size,4);assert.ok(turned>4)
 assert.ok(maxSpeed>930&&maxSpeed<=series.dart.speed+.001)
 assert.ok(s.p.y>3170&&s.p.hp<100)
})
test('Pulse covers successive arrivals, then closes. A later salvo still hurts.',()=>{
 const s=field(),a=unit(s,'guard',535,3000,{fire:999})
 salvo(s,a,'dart',s.p)
 tick(s,17);step(s,{pulse:true});tick(s,63)
 assert.equal(s.stoppedBy,'Импульс')
 assert.equal(s.events.filter(e=>e.type==='parry').length,4)
 assert.equal(s.p.shield,30);assert.ok(s.pulseUntil<s.t)
 salvo(s,a,'dart',s.p);tick(s,84,{pulse:true})
 assert.ok(s.p.hp<100)
})
test('Turret point defence leaves a gap in a six-round salvo and needs the upgrade',()=>{
 for(const armed of [false,true]){
  const s=field(),a=unit(s,'gun',550,3000,{fire:999})
  if(armed)s.mods[2]=[0,1]
  s.pods.push({x:48,y:3030,z:26,r:24,hp:143,fire:999,dir:0,born:s.t})
  salvo(s,a,'spire',s.p);tick(s,99)
  const n=s.events.filter(e=>e.type==='parry').length
  if(armed){assert.equal(s.stoppedBy,'ПВО');assert.ok(n>=2&&n<6);assert.ok(s.p.shield<30)}
  else assert.equal(n,0)
 }
})
test('Pincers telegraph, cannot rotate through a dodge, and only hit on the lower layer',()=>{
 for(const dodge of ['none','dash','height']){
  const s=field(),a=heavy(s,96)
  step(s);assert.ok(a.lock?.claw)
  const bearing=a.dir
  step(s,dodge==='dash'?{dash:true,y:1}:dodge==='height'?{height:true}:{})
  tick(s,24,dodge==='dash'?{y:1}:{})
  assert.equal(a.dir,bearing);assert.equal(s.p.shield,30)
  tick(s,10);assert.ok(a.snapAt>0)
  assert.equal(s.p.hp,dodge==='none'?88:100)
 }
 for(let i=0;i<=8;i++){
  const mesh=geometry('pincer:'+i)
  assert.ok(mesh.length>0&&mesh.length%30===0&&mesh.every(Number.isFinite))
 }
})
test('Armour faces the attacker. A Comet interrupts an aimed shot. Running pilots draw a rack instead.',()=>{
 const s=field(),a=heavy(s,485)
 damage(s,a,43,'rail')
 assert.equal(a.hp,144)
 damage(s,a,43,'rail',{x:550,y:3000})
 assert.equal(a.hp,101)
 tick(s,130)
 assert.ok(a.lock?.fixedPoint)
 damage(s,a,91,'comet')
 assert.equal(a.lock,null)
 const run=field(),walker=heavy(run,440)
 tick(run,127,{y:.4});assert.equal(walker.lock?.rocket,'hive')
})
test('A known friendly strike no longer wipes both pilots before they have fired',()=>{
 const s=rangeFlight()
 let moving=0
 for(let i=0;i<320;i++){
  step(s,{x:-.68*Math.sin(i/60*.92),y:-.68*Math.cos(i/60*.92)})
  moving=Math.max(moving,s.missiles.filter(m=>m.kind==='dart').length)
 }
 assert.ok(moving>=2);assert.ok(s.p.shield<30)
})
test('The combat flight is separate, playable with a turret, and can be restored during a salvo',()=>{
 const s=intercept()
 assert.ok(s.intercept&&s.mods[2].includes(1)&&s.mods[7].includes(0))
 assert.ok(!rangeFlight().intercept)
 step(s,{tower:true});assert.equal(s.pods.length,1)
 tick(s,149)
 const resumed=restore(snapshot(s))
 assert.ok(resumed.intercept&&resumed.pods.length)
 assert.ok(resumed.salvos.length||resumed.missiles.length)
 tick(resumed,120);assert.ok(resumed.mode==='play')
})

test('Planting turrets and standing still cannot clear the drill. A siege strike passes point defence.',()=>{
 const s=intercept()
 for(let n=0;n<1200&&s.mode==='play';n++)step(s,{tower:n%60===0})
 assert.equal(s.mode,'lost')
 const r=field(),a=unit(r,'gun',510,3000,{fire:999})
 r.mods[2]=[0,1]
 r.pods.push({x:35,y:3000,z:26,r:24,hp:143,fire:999,dir:0,born:r.t})
 salvo(r,a,'hammer',r.p);tick(r,82)
 assert.equal(r.p.hp,98);assert.equal(r.stoppedAt,undefined)
})
