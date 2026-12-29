import test from 'node:test'
import assert from 'node:assert/strict'
import {breach,estuary,snapshot,restore,step,unit,damage} from './dist/delta.mjs'
import {geometry} from './dist/yard.mjs'
import {positionSound} from './dist/soundscape.mjs'

test('A grazing burst leaves the firing solution intact. A heavy hit throws a walker away from the shooter.',()=>{
 const s=estuary(),a=unit(s,'walker',0,3000,{lock:{x:1,y:1,end:s.t+.34}})
 damage(s,a,5,'auto',{x:-40,y:3000})
 assert.ok(a.lock);assert.ok(a.vx>0)
 const first=a.vx
 damage(s,a,16,'rail',{x:-40,y:3000})
 assert.ok(!a.lock&&a.recover>s.t&&a.vx>4*first)
 assert.ok(s.events.at(-1).x<a.x)
 damage(s,a,13,'rail',{x:40,y:3000})
 assert.ok(a.cracked&&s.events.at(-1).cracked&&s.events.at(-1).x>a.x)
 damage(s,a,9,'auto')
 assert.ok(!s.events.at(-1).cracked)
 damage(s,a,900,'rail');damage(s,a,900,'rail')
 assert.equal(s.events.filter(e=>e.type==='fracture').length,1)
})

test('Unexposed reactor responds with shield deflection only',()=>{
 const s=estuary(),a=s.ships.find(a=>a.type==='core')
 damage(s,a,617,'comet')
 assert.equal(a.hp,a.max);assert.ok(!a.cracked&&!a.hitAt)
 assert.equal(s.events.at(-1).type,'deflect')
})

test('Interception, rescue, directed swarm, feeding, folding and a separate save slot',()=>{
 const s=breach()
 for(let j=0;j<460&&s.entryScene;j++)step(s,{rescue:j===100})
 assert.ok(s.rescued&&s.ally&&s.beast&&!s.entryScene&&s.hive.gift)
 assert.equal(s.p.shield,0)
 const start=s.ore
 for(let j=0;j<240&&s.beast;j++){
  const x=s.beast.x-s.p.x,y=s.beast.y-s.p.y,r=Math.max(65,Math.hypot(x,y))
  step(s,{swarm:j===0,fire:true,x:x/r,y:y/r})
 }
 assert.ok(!s.beast&&s.hive.mass>=14&&s.ore>=start+8&&s.p.hp===100)
 for(const name of ['roar','flux','digest','dissolve'])assert.ok(s.events.some(e=>e.type===name),name)
 const copy=restore(snapshot(s))
 assert.ok(copy.breach&&copy.hive.carcass&&!copy.beast&&copy.hive.left>0)
 step(copy,{swarm:true})
 assert.ok(copy.hive.cool>0&&copy.hive.left===0&&copy.events.some(e=>e.type==='reform'))
 assert.ok(!estuary().breach)
})

test('A held cutter frees the hull and the torn arm stays gone on reload',()=>{
 const s=estuary()
 s.ships=[];s.hive.marked=false
 Object.assign(s.p,{x:0,y:3000})
 s.beast={x:80,y:3000,dir:Math.PI,hp:281,wind:0,cool:0}
 s.grip=4
 for(let j=0;j<62;j++)step(s,{use:true})
 assert.equal(s.grip,0);assert.equal(s.beast.lost,1)
 assert.equal(restore(snapshot(s)).beast.severAt,s.beast.severAt)
 assert.ok(s.beast.severAt>17&&s.beast.hp<=227)
 const prev=s.saveId,ore=s.ore
 for(let j=0;j<230&&s.beast;j++)step(s,{use:true})
 assert.ok(!s.beast&&s.ore===ore+8)
 assert.equal(s.saveId,prev+1)
 const restored=restore(snapshot(s))
 step(restored,{use:true})
 assert.ok(!restored.beast&&restored.ore===s.ore)
})

test('Angle of the camera changes stereo balance, distance stays in world units',()=>{
 const s={p:{x:0,y:0}},e={x:840,y:0}
 const a=positionSound(e,s),b=positionSound(e,s,{u:-1,v:0})
 assert.ok(a.pan>0&&b.pan===-a.pan&&a.pan<1)
 assert.equal(b.d,a.d)
})

test('Organic, terrain and aircraft meshes have complete finite triangles in each detail tier',()=>{
 const names=['husk','bluff:12','canopy:3','canopy:0','walker:7','corsair:2','corsair:3']
 for(const name of ['iris','mantle','gullet','corsair'])names.push(name+':0',name+':1')
 for(const name of names){
  const mesh=geometry(name)
  assert.ok(mesh.length>0&&mesh.length%30===0&&mesh.every(Number.isFinite),name)
  assert.equal(geometry(name),mesh)
 }
 assert.ok(geometry('mantle:0').length>geometry('mantle:1').length)
})


test('The eight animated arms never submit mixed material IDs or invalid triangles, even while severing',async()=>{
 const {leviathan}=await import('./dist/abyss.mjs')
 const noop=()=>{},c={createRadialGradient:()=>({addColorStop:noop}),beginPath:noop,arc:noop,stroke:noop,save:noop,restore:noop,fillRect:noop}
 const s=breach(),v={c,lens:{x:0,y:0,scale:2}}
 step(s);s.entryScene=0;s.grip=2;s.viewRange=900
 const run=()=>{
  let n=0
  leviathan(v,s,(key)=>{
   const a=typeof key==='string'?geometry(key):key
   n+=a.length/30
   assert.ok(a.length&&a.length%30===0&&a.every(Number.isFinite))
   for(let j=9;j<a.length;j+=30)assert.ok(a[j]===a[j+10]&&a[j]===a[j+20])
  },o=>[o.x,o.y])
  return n
 }
 const hi=run();v.eco=true;const lo=run()
 assert.ok(hi>lo&&lo>1000)
 v.eco=false;s.beast.lost=1;s.beast.severAt=s.t-.59
 run();s.t+=1.2;assert.ok(run()<hi)
})

test('Upgraded swarm in motion renders a finite stream with all four shield lines',async()=>{
 const noop=()=>{}
 globalThis.Image=class{async decode(){}}
 const {murmuration}=await import('./dist/murmuration.mjs')
 const s=breach(),v={lens:{scale:1.04},clean:true}
 let lines=0,batches=0
 v.c=new Proxy({createRadialGradient:()=>({addColorStop:noop}),quadraticCurveTo:()=>lines++},{get:(o,k)=>o[k]??noop})
 globalThis.document={createElement:()=>({getContext:()=>v.c})}
 Object.assign(s.hive,{left:12,duration:15,born:s.t-3,screen:true,mass:55})
 for(let i=0;i<6;i++){
  s.p.x+=3;s.p.y-=1;s.t+=.05
  s.hive.trace.push({...s.p,t:s.t})
  murmuration(v,s,mesh=>{assert.ok(mesh.every(Number.isFinite)&&mesh.length===816*7*30);batches++},o=>[o.x,o.y],.05)
 }
 assert.equal(batches,6)
 assert.ok(lines>=4*58*2*6)
})
