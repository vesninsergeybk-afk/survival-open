import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,scene,step,spawn,checkpoint,roam,objectives} from './dist/flight.mjs'
import {geometry} from './dist/yard.mjs'
import {Lens} from './dist/lens.mjs'
import {fly} from './simulate.mjs'
const tick=(s,n)=>{for(let i=0;i<n;i++)step(s)}
const base=(core=-1)=>{
 const s=scene({...start(9),core});s.rocks=[];s.ships=[];spawn(s,'node',900,880);s.timer=60
 return s
}
test('view rotation and zoom round-trip a navigation point and keep ship controls screen-relative',()=>{
 const s=scene(roam(603))
 for(const [w,h] of [[320,568],[390,844],[844,390],[1363,936]]){
  const l=new Lens();l.update(s,w,h,0)
  for(const zoom of [.18,.33,1,3.8,7.8])for(const bearing of [0,.5,1.5,2.7,5.84]){
   l.bearing=bearing;l.setZoom(zoom);l.update(s,w,h,5)
   const xy=l.screen(50,130),p=l.world(...xy);assert.ok(Math.hypot(p.x-50,p.y-130)<1e-8)
   let [vx,vy]=l.input(0,-1),[u,v]=l.screen(50+vx,130+vy)
   assert.ok(Math.abs(u-xy[0])<1e-7&&v<xy[1])
   if(zoom===.18)for(let x of [-s.wx,s.wx])for(let y of [-s.wy,s.wy]){
    const [a,b]=l.screen(x,y);assert.ok(a>0&&a<w&&b>0&&b<h)
   }
  }
 }
})
test('all models have nonzero depth and normalized face normals',()=>{
 for(let name of ['hero:-1:1','hero:0:1','hero:1:0','hero:2:1','boss','ark','gun','hunter','ram','dart','gate','node','relay','rock:3:3','ore:1:2']){
  const a=geometry(name);assert.equal(a.length%30,0)
  let lo=Infinity,hi=-Infinity
  for(let i=0;i<a.length;i+=10){
    lo=Math.min(lo,a[i+2]);hi=Math.max(hi,a[i+2])
    assert.ok(Math.abs(Math.hypot(a[i+3],a[i+4],a[i+5])-1)<1e-5)
  }
  assert.ok(hi>lo);assert.ok(a.every(Number.isFinite))
 }
})
test('quiet flight has no hostile spawns or forced exit and counts each beacon once',()=>{
 const s=scene(roam(603));assert.equal(objectives(s).length,3);tick(s,1200)
 for(let b of s.beacons){s.p.x=b.x;s.p.y=b.y;step(s);step(s)}
 assert.equal(s.discoveries,3);assert.equal(s.mode,'play');assert.equal(s.ships.length,0)
 assert.equal(s.p.hp,100);assert.equal(s.exit,null)
})
test('a moving rock absorbs missiles',()=>{
 const s=base()
 const m={x:200,y:264,vx:70,lane:200,r:26}
 s.rocks=[m];s.shots=[{x:200,y:265,dir:0,damage:17,life:2,kind:'missile'}]
 step(s);assert.ok(m.x>200);assert.equal(m.wear,17);assert.equal(s.shots.length,0)
})
test('priority targeting selects the designated ship, with nearest fallback',()=>{
 const s=base()
 spawn(s,'dart',110,430);let b=spawn(s,'gun',-250,430);s.focus=b.id
 step(s);assert.ok(s.shots[0].vx<0)
 b.hp=0;s.p.reload=0;step(s);assert.ok(s.shots.at(-1).vx>0)
})
test('parry returns a rocket, restores charge and briefly slows hostile fire',()=>{
 const s=base();s.p.charge=0
 s.shots.push({x:0,y:410,dir:Math.PI/2,damage:17,life:2,kind:'missile'})
 step(s,{boost:true});assert.ok(s.counter>0);assert.equal(s.deflections,1);assert.ok(s.p.charge>=18)
 assert.ok(s.shots[0].friendly);assert.equal(s.shots[0].damage,116)
 tick(s,45);assert.equal(s.counter,0)
})
test('captured escorts survive the jump without being duplicated',()=>{
 const s=base(1)
 for(let i=0;i<3;i++){spawn(s,'dart',120,430);s.p.charge=100;step(s,{pulse:true})}
 assert.equal(s.captures,2);assert.equal(s.friends.length,2)
 const next=scene(checkpoint(s,'jam'));assert.equal(next.friends.length,2);assert.equal(next.core,1)
})
test('the fourth hit arcs to another ship',()=>{
 const s=base(0);s.volley=3
 spawn(s,'gun',0,330);const b=spawn(s,'gun',107,341);tick(s,10)
 assert.ok(b.hp<b.max);assert.ok(s.events.some(e=>e.type==='arc'))
})
test('a delayed mine explodes behind the pilot',()=>{
 const s=base(2);let a=spawn(s,'gun',112,430);step(s,{boost:true})
 assert.equal(s.mines.length,1);tick(s,55);assert.equal(s.mines.length,0);assert.ok(a.hp<a.max)
})
test('echo follows the pilot and fires only twice',()=>{
 const s=base(3);step(s,{pulse:true});tick(s,121)
 assert.equal(s.events.filter(e=>e.type==='pulse').length,2)
})
test('old checkpoints still work without optional fields',()=>{
 const data={...start(),stage:2,route:'rescue',kit:1};delete data.core;delete data.captures
 const s=scene(data);step(s);assert.equal(s.core,-1);assert.equal(s.friends.length,2)
})
test('a pilot can finish each route with every core and module',()=>{
 for(let core=0;core<4;core++){
  const a=fly(start(1),'orbit',core).s;assert.equal(a.core,core);assert.equal(a.mode,'route')
  for(let route of ['jam','rescue']){
   const b=fly(checkpoint(a,route)).s;assert.equal(b.mode,'kit')
   for(let kit=0;kit<3;kit++){
    const c=fly(checkpoint(b,route,kit)).s
    assert.equal(c.mode,'won',route+' '+core+' '+kit)
   }
  }
 }
})
test('far view keeps a tilted camera, sector fits, height is visible',()=>{
 const s=scene(start(9)),l=new Lens();l.update(s,844,390,0);l.setZoom(.18);l.update(s,844,390,4)
 assert.ok(l.pitch>.5 && l.screen(0,0,45)[1]<l.screen(0,0,0)[1]-5)
 for(const x of [-s.wx,s.wx])for(const y of [-s.wy,s.wy]){
  const [u,v]=l.screen(x,y);assert.ok(u>=0&&v>=0&&u<=844&&v<=390)
 }
})
