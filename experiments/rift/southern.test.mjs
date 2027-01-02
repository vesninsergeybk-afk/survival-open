import * as d from './dist/delta.mjs'
import {shore} from './dist/atlas.mjs'
import {bases} from './dist/outposts.mjs'
import {impulse} from './dist/geology.mjs'
import {spill} from './dist/wildland.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
function save(s,id){if(process.env.PICS)fs.writeFileSync('webqa/qa/'+id+'12.json',d.snapshot(s))}
const fly=(s,n)=>{while(n--){d.step(s,{});s.events=[]}}
for(const b of bases){
 let s=d.shoreline()
 assert(shore(b.x,b.y)>100)
 Object.assign(s.p,{x:b.x+161,y:b.y+202,inv:10})
 s.raid=b.k
 fly(s,10);assert.equal(d.target(s).label,b.face.label)
 if(!b.k)save(s,'base')
 let gun=s.ships.find(a=>a.fort)
 assert(gun)
 let direct=d.restore(d.snapshot(s))
 d.damage(direct,direct.ships.find(a=>a.fort),900,'rail')
 fly(direct,3)
 assert.equal(direct.forts[b.k].down,'assault')
 for(let j=0;j<2;j++){
  impulse(s,{...b.face,z:0},142,2)
  fly(s,23)
 }
 if(!b.k)save(s,'slide')
 s=d.restore(d.snapshot(s));fly(s,61)
 assert.equal(s.forts[b.k].down,'slide')
 assert.equal(s.raid,null)
 let ore=s.ore;fly(s,8);assert.equal(ore,s.ore)
 console.log(b.name,'assault, slide, resume ok')
}
const raid=d.raidFlight()
fly(raid,122)
assert(!raid.strike&&raid.forts[0]?.id&&raid.tactical.unlocked)
const s=d.shoreline()
const y=-741
let x=3580;while(shore(x,y)<-22)x--
console.log('shore',x,y)
Object.assign(s.p,{x:x-91,y:y+94,z:43,inv:15})
spill(s,{x,y},true)
s.t=42;s.slicks[0].t=42;s.rain=0
for(let j=0;j<289;j++){
 fly(s,1)
 assert(s.waves.every(w=>Number.isFinite(w.power)))
}
assert(s.scars.some(a=>a.bank))
assert(s.grass.length>0&&s.slicks[0].patches.length===19)
assert(s.slicks[0].patches.every(q=>shore(q.x,q.y)<0))
save(s,'fire')
console.log('oil',s.slicks[0]?.r,s.grass?.length)
s.rain=1;s.windX=-52;s.windY=21;save(s,'rain')
