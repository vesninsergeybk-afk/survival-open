import * as d from './dist/delta.mjs'
import {schools,learnPerk,hasPerk,fixHull} from './dist/mastery.mjs'
import {connect,linked} from './dist/doctrine.mjs'
import {reverseOne} from './dist/salvo.mjs'
import {bases} from './dist/outposts.mjs'
import assert from 'node:assert/strict'
const create=()=>{
 const s=d.shoreline()
 s.mods=s.mods.map(()=>[0])
 Object.assign(s,{lastHit:-20,ore:95,ships:[],missiles:[],salvos:[],comets:[],strike:null,catchId:null})
 return s
}
const s=create()
for(const [,,...skills] of schools){
 const keys=skills.map(([k])=>k)
 assert(!learnPerk(s,keys[4]))
 for(const k of keys.slice(0,5))assert(learnPerk(s,k),k)
 assert(!learnPerk(s,keys[5]))
 assert(!learnPerk(s,keys[2]))
 assert(learnPerk(s,keys[4]))
 assert(learnPerk(s,keys[5]))
 const restored=d.restore(d.snapshot(s));assert(hasPerk(restored,keys[5]))
 for(const k of [keys[5],...keys.slice(0,4).reverse()])assert(learnPerk(s,k))
 assert.equal(s.ore,95)
}
for(const k of ['tag','sabotage','prime','salvage','wave','back','blink','echo','evac','safe','supply','fault','mineral','patch','rearm'])assert(learnPerk(s,k),k)
assert(connect(s,'cross'));assert(connect(s,'breach'))
assert(linked(s,'cross')&&linked(s,'breach'))
const a=d.unit(s,'guard',s.p.x+80,s.p.y,{hp:520,max:520})
const b=d.unit(s,'scout',s.p.x+135,s.p.y,{})
d.damage(s,a,19,'rail');d.damage(s,a,38,'comet')
assert(a.cracked&&a.stun>s.t)
d.damage(s,a,19,'rail')
assert.equal(b.hp,21)
s.nextRack=s.t+5.4
d.damage(s,a,45,'rocket',{...s.p,id:1});d.damage(s,a,45,'rocket',{...s.p,id:2})
assert(a.jammed>s.t)
d.damage(s,a,500,'rocket')
assert(b.stun>s.t);assert(Math.abs(s.nextRack-s.t-3)<.001)
s.p.hp=47;s.p.shield=0
reverseOne(s,{fx(){},say(){}},{x:b.x-20,y:b.y,z:b.z,src:b.id,trail:[]})
assert(b.jammed>s.t);assert.equal(s.p.hp,59);assert.equal(s.p.shield,14)
const z=create(),face=bases[0].face
for(const k of ['fault','mineral','supply','patch','scavenge'])assert(learnPerk(z,k))
Object.assign(z.p,{x:face.x-face.r-18,y:face.y,inv:0,shield:0,hp:z.maxHp,z:43})
z.high=false;z.lift=0
z.shots.push({x:z.p.x,y:z.p.y,z:z.p.z,vx:0,vy:0,life:1,hurt:z.maxHp*.82})
d.step(z);assert.equal(z.hullFault,2);assert(!fixHull(z))
assert.equal(d.restore(d.snapshot(z)).hullFault,2)
const ore=z.ore
z.p.inv=8 // Isolate excavation from enemy fire during the repair cooldown.
for(let j=0;j<125;j++){d.step(z,{use:true});z.events=[]}
assert(z.terrain[76].gone);assert(z.ore>=ore+3)
for(let j=0;j<353;j++){d.step(z,{});z.events=[]}
assert(z.forts[0].down)
assert(fixHull(z));assert.equal(z.hullFault,0);assert(!fixHull(z));assert(z.p.hp>=.55*z.maxHp)
console.log('24 skills, prerequisites, respec, saved module damage, cutter, two links, combo, counter, repair OK')
