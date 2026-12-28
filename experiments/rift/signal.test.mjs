import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scene,start,step,spawn,checkpoint,roam,objectives,objectiveText} from './dist/flight.mjs'
import {mineral,trajectory,secret,epilogue} from './dist/systems.mjs'
import {geometry} from './dist/yard.mjs'
import {fly} from './simulate.mjs'
const frames=(s,n,input={})=>{for(let i=0;i<n;i++)step(s,input)}
const arena=()=>{
 const s=scene(start(11));s.ships=[];spawn(s,'node',900,880);s.timer=60
 s.p.x=0;s.p.y=0;s.rocks=[];return s
}
function seam(s,x,y,gold=true){
 const o={x,y,r:34,gold};s.rocks.push(o);return o
}
test('starting vein survives three seconds of automatic crossfire on 200 maps',()=>{
 for(let i=1;i<=200;i++){
  const s=scene(start(i));frames(s,180);frames(s,76,{mine:true})
  assert.equal(s.seams,1,'seed '+i);assert.equal(s.mined,4)
 }
})
test('holding the cutter interrupts guns, partial cut survives release and switching tools',()=>{
 const s=arena(),r=seam(s,180,0);spawn(s,'gun',-196,0)
 frames(s,24,{mine:true});assert.ok(!s.shots.length&&r.cut>0&&r.cut<1)
 const f=r.cut;frames(s,4);assert.equal(f,r.cut);assert.ok(s.shots.some(b=>b.friendly))
 frames(s,52,{mine:true});assert.equal(s.mined,4);assert.ok(!s.rocks.includes(r))
})
test('vein distance and noise make extraction interruptible',()=>{
 const s=arena(),r=seam(s,199,0)
 frames(s,37,{mine:true});const noise=s.noise,c=r.cut;s.p.x=-440
 step(s,{mine:true});assert.equal(s.drill,null);frames(s,60);assert.ok(s.noise<noise);assert.equal(r.cut,c)
})
test('undisturbed free flight tolerates loud mining',()=>{
 const s=scene(roam(603));s.rocks=[];seam(s,133,200);seam(s,-144,200)
 frames(s,260,{mine:true});assert.equal(s.mined,8);assert.equal(s.noise,0);assert.equal(s.patrols,0);assert.equal(s.ships.length,0)
})
function drill(mod=-1){
 const s=arena();s.mod=mod;seam(s,-148,0);seam(s,159,0);frames(s,150,{mine:true});return s
}
test('signal warning attracts a patrol to the last known source',()=>{
 const s=drill();assert.ok(s.alert>0);assert.equal(s.patrols,0)
 const point={...s.trace};s.p.x=-780;s.p.y=740;frames(s,200)
 assert.equal(s.patrols,1)
 const group=s.ships.filter(a=>a.hunt);assert.equal(group.length,2)
 assert.ok(group.every(a=>a.hunt.x===point.x&&a.hunt.y===point.y))
 frames(s,300);assert.equal(s.patrols,1)
})
test('a charged pulse spoofs the patrol instead of deleting the cut vein',()=>{
 const s=arena();seam(s,-148,0);seam(s,159,0);frames(s,120,{mine:true})
 assert.ok(s.alert>0);step(s,{mine:true,pulse:true});frames(s,38,{mine:true})
 assert.equal(s.seams,2);assert.equal(s.noise,0);assert.equal(s.alert,0)
 frames(s,270);assert.equal(s.patrols,0)
 const b=drill();b.p.charge=4;step(b,{pulse:true});assert.ok(b.alert>0)
})
test('silent cutter preserves mobility and reduces detection',()=>{
 const s=drill(1);assert.equal(s.seams,2);assert.equal(s.alert,0);assert.ok(s.noise<30)
 const a=arena(),b=arena();b.mod=1
 for(const x of [a,b]){seam(x,230,0);frames(x,24,{mine:true,x:1})}
 assert.ok(b.p.vx>a.p.vx*1.7)
})
test('nova hurts ships near the vein and spares the pilot',()=>{
 const s=arena();s.mod=2;seam(s,150,0);const gun=spawn(s,'gun',260,55);frames(s,75,{mine:true})
 assert.ok(!s.ships.includes(gun));assert.equal(s.p.hp,100);assert.ok(s.events.some(e=>e.type==='nova'))
})
test('beam hits a line of targets and stops at the rock face',()=>{
 const s=arena();let a=spawn(s,'node',130,0),b=spawn(s,'node',280,0),c=spawn(s,'node',490,0)
 const r=seam(s,380,0,false),input={fire:true,ax:1,ay:0}
 assert.equal(trajectory(s,input).wall,r);frames(s,48,input)
 assert.ok(a.hp<a.max&&b.hp<b.max&&c.hp===c.max)
 assert.ok(s.railCd>0);assert.equal(s.shots.filter(o=>o.friendly).length,0)
 assert.equal(s.events.filter(e=>e.type==='rail').length,1)
})
test('induction chains from a full charge and quick release is weaker',()=>{
 const s=arena(),a=spawn(s,'node',220,0),b=spawn(s,'node',220,-166)
 s.mod=0;frames(s,31,{fire:true,ax:1,ay:0});assert.ok(b.hp<b.max)
 assert.ok(s.events.some(e=>e.type==='arc'))
 const q=arena(),c=spawn(q,'node',220,0);frames(q,6,{fire:true});step(q)
 assert.ok(c.hp<c.max&&c.hp>a.hp)
})
test('thrust and firing operate independently and interceptors dodge a charged beam',()=>{
 const s=arena();let f=spawn(s,'dart',240,5);frames(s,18,{fire:true,ax:1,ay:0,y:-1})
 assert.ok(f.evade>s.t);assert.ok(s.p.y<0&&s.scope.x>s.p.x&&s.volts>0)
})
test('only two rich cuts reveal the transponder code, and jumps retain the upgrade',()=>{
 const s=arena();for(const x of [170,-170])seam(s,x,0,false)
 frames(s,110,{mine:true});assert.equal(s.mined,4);assert.ok(!secret(s));assert.equal(mineral(s),null)
 const a=drill(1);assert.ok(secret(a));const b=scene(checkpoint(a,'ghost'))
 assert.equal(b.mod,1);assert.equal(b.seams,2);assert.equal(b.mined,8)
 const old=scene(start(1));assert.equal(old.mod,-1);assert.equal(old.seams,0)
})
test('jammers block transfer, both jammers must die before the rescue timer starts',()=>{
 const s=scene(checkpoint(drill(1),'ghost'));s.p.y=0
 let j=objectives(s);assert.equal(j.length,2);assert.ok(j.every(a=>a.decoder))
 frames(s,15);assert.equal(s.ark.repair,0)
 s.ships.find(a=>a.decoder).hp=0;frames(s,10);assert.equal(s.ark.repair,0)
 s.ships.find(a=>a.decoder).hp=0;frames(s,10);assert.ok(s.ark.repair>0);assert.match(objectiveText(s),/код/)
 const b=scene(checkpoint(s,'ghost',1)),normal=scene({...start(),stage:2,route:'rescue'})
 assert.ok(b.ally&&b.ships[0].max<normal.ships[0].max);const escorts=b.ships.map(a=>a.id);b.timer=0;step(b);assert.deepEqual(b.ships.map(a=>a.id),escorts)
 assert.match(epilogue(b),/сорок два/)
})
test('debris, mineral crystals and afterburners have finite 3D geometry',()=>{
 for(const key of ['jet','shard:0','shard:1','shard:2']){
   const a=geometry(key);assert.ok(a.length&&a.length%30===0&&a.every(Number.isFinite))
 }
})
test('the third route and final boss can be completed with each module',()=>{
 for(const mod of [0,1,2]){
   const first=fly(start(1),'orbit',0,mod).s
   assert.equal(first.mode,'route');assert.ok(secret(first));assert.ok(first.mined>=8);assert.equal(first.mod,mod)
   const b=fly(checkpoint(first,'ghost')).s
   assert.equal(b.mode,'kit')
   for(const kit of [0,1,2]){
     const c=fly(checkpoint(b,'ghost',kit)).s;assert.equal(c.mode,'won');assert.equal(c.mod,mod)
   }
 }
})
