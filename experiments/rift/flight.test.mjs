import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {start,scene,step,spawn,checkpoint,objectives,objectiveText} from './dist/flight.mjs'
import {fly} from './simulate.mjs'
const frames=(s,n,input={})=>{for(let i=0;i<n;i++)step(s,input)}
const bullet=p=>({x:p.x,y:p.y-20,vx:0,vy:85,dir:Math.PI/2,life:2,damage:12,friendly:false})
test('repeatable seed, saved launch is immutable',()=>{
 const data=start(111),a=scene(data),b=scene(JSON.parse(JSON.stringify(data)))
 assert.deepEqual(a.rocks,b.rocks)
 frames(a,120,{x:1});frames(b,120,{x:1})
 assert.deepEqual(a.p,b.p);assert.ok(a.p.x>0)
 assert.deepEqual(data,start(111))
 assert.notDeepEqual(a.rocks,scene(start(55)).rocks)
})
test('dash reflects a projectile and cannot be spammed',()=>{
 const s=scene(start())
 s.shots.push(bullet(s.p));step(s,{boost:true})
 assert.ok(s.shots[0].friendly);assert.ok(s.shots[0].vy<0)
 frames(s,17,{boost:true});assert.equal(s.p.dash,0);assert.ok(s.p.cd>0)
})
test('pulse clears nearby fire and stuns active threats',()=>{
 const s=scene(start()),a=spawn(s,'gun',s.p.x+120,s.p.y)
 s.shots.push(bullet(s.p));step(s,{pulse:true})
 assert.ok(a.stun>0);assert.equal(s.p.charge,0)
 assert.ok(s.shots.every(b=>b.friendly))
 step(s,{pulse:true});assert.ok(s.p.charge>0)
})
test('ore boosts shield and charge',()=>{
 const s=scene(start());s.p.charge=1;s.p.shield=0
 s.drops.push({...s.p,life:2,amount:8});step(s)
 assert.equal(s.ore,8);assert.ok(s.p.shield>=24);assert.ok(s.p.charge>=57)
 assert.ok(s.events.some(e=>e.type==='note'))
})
test('the first gate only opens after both locks fall',()=>{
 const s=scene(start(44));assert.equal(objectives(s).length,2)
 const locks=s.ships.filter(a=>a.type==='node');locks[0].hp=0;step(s)
 assert.equal(s.exit,null);assert.match(objectiveText(s),/1\/2/)
 locks[1].hp=0;step(s);assert.ok(s.exit)
 Object.assign(s.p,s.exit);step(s);assert.equal(s.mode,'route')
})
test('checkpoint keeps route, repairs damage and restores shield',()=>{
 const s=scene(start(12));s.p.hp=25;s.p.shield=0;s.ore=9
 const save=checkpoint(s,'rescue'),r=scene(save)
 assert.equal(r.p.hp,60);assert.equal(r.p.shield,45);assert.equal(r.ore,9)
 assert.ok(r.ark);assert.equal(r.kit,-1);assert.equal(r.stage,1)
 assert.equal(scene(checkpoint(s,'jam')).ships.filter(a=>a.type==='relay').length,2)
})
test('leaving Iskra pauses repairs and keeps progress',()=>{
 const s=scene({...start(),stage:1,route:'rescue'});s.ships=[];s.timer=60
 Object.assign(s.p,{x:0,y:-30});frames(s,120)
 const prev=s.ark.repair;assert.ok(prev>0)
 s.p.y=430;frames(s,60);assert.equal(s.ark.repair,prev)
 s.p.y=-30;frames(s,905);assert.ok(s.exit);assert.equal(s.ark,null)
})
test('routes affect boss armour, ally, reinforcements and equipment',()=>{
 const d={...start(),stage:2},a=scene({...d,route:'jam',kit:2}),b=scene({...d,route:'rescue',kit:1})
 assert.ok(a.ships[0].max<b.ships[0].max);assert.ok(b.ally&&!a.ally)
 assert.equal(b.friends.length,2);assert.equal(a.dashMax,b.dashMax/2)
 a.timer=b.timer=.001;step(a);step(b);assert.equal(a.ships.length,1);assert.ok(b.ships.length>3)
})
test('boss shield absorbs shots until both emitters are gone',()=>{
 const s=scene({...start(),stage:2,route:'jam',kit:1}),b=s.ships[0]
 b.hp=b.max*.53;s.p.y=b.y+170;step(s,{pulse:true})
 assert.ok(s.shielded);assert.equal(objectives(s).length,2);const hp=b.hp
 frames(s,25);assert.equal(b.hp,hp)
 for(const a of s.ships)if(a.anchor)a.hp=0
 step(s);assert.ok(!s.shielded);frames(s,55);assert.ok(b.hp<hp)
})
test('fatal hit stops play and retry starts fresh at same checkpoint',()=>{
 const save={...start(),hull:1},s=scene(save);s.p.inv=s.p.shield=0
 let b=bullet(s.p);b.y=s.p.y;s.shots.push(b);step(s)
 assert.equal(s.mode,'lost');const t=s.t;frames(s,10);assert.equal(s.t,t)
 assert.equal(scene(save).p.hp,1);assert.equal(scene(save).p.shield,45)
})
for(let route of ['jam','rescue'])for(let kit=0;kit<3;kit++)
 test(route+' / '+kit+' – full run from launch to escape',()=>{
   for(let seed of [1,6,12]){
     const first=fly(start(seed)).s;assert.equal(first.mode,'route')
     const second=fly(checkpoint(first,route)).s;assert.equal(second.mode,'kit')
     const end=fly(checkpoint(second,route,kit)).s
     assert.ok(end.second);assert.equal(end.mode,'won');assert.equal(end.route,route)
   }
 })
test('WebP chunk headers and lengths are consistent for every graphic',()=>{
 const root=new URL('./dist/art/',import.meta.url)
 for(const file of readdirSync(root).filter(x=>x.endsWith('.webp'))){
   const b=readFileSync(new URL(file,root))
   assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.readUInt32LE(4)+8,b.length)
   let i=12
   while(i<b.length){assert.ok(i+8<=b.length,file);const n=b.readUInt32LE(i+4);i+=8+n+(n%2)}
   assert.equal(i,b.length,file)
 }
})
