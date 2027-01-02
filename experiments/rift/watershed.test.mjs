import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as d from './dist/delta.mjs'
import {shore,peaks} from './dist/atlas.mjs'
import {impulse} from './dist/geology.mjs'
import {bases} from './dist/outposts.mjs'
import {fall} from './dist/biosphere.mjs'
import {watershed,plunge,surge} from './dist/watershed.mjs'
import {geometry} from './dist/yard.mjs'
import {visible} from './dist/strata.mjs'
const fly=(s,n)=>{while(n--){d.step(s,{});s.events=[]}}
const save=(s,n)=>{if(process.env.PICS)fs.writeFileSync('webqa/qa/'+n+'.json',d.snapshot(s))}
for(const name of ['equipment:0','equipment:1','equipment:2','slab:8','hulk:2:1','wood:4','wood:9']){
 const m=geometry(name)
 assert(m.length%30===0&&m.length>100&&m.every(Number.isFinite))
}
{
 const s=d.strait()
 const [x,y,r]=peaks[74],dir=-1.62
 const o={x:x+.7*r*Math.cos(dir),y:y+.7*r*Math.sin(dir),z:0}
 Object.assign(s.p,{x:o.x+127,y:o.y-22,inv:60});s.raid=null
 assert(shore(o.x,o.y)>3)
 impulse(s,o,160,1.52)
 fly(s,48);impulse(s,o,160,1.52)
 save(s,'riverbank')
 fly(s,70)
 assert(s.splashes.length>0&&s.waves.some(a=>a.kind==='stone'))
 assert(!s.boil?.length)
 assert(Object.keys(s.felled).length>2)
 const next=d.restore(d.snapshot(s));save(s,'crest')
 fly(s,178);fly(next,178)
 assert(s.driftwood?.length&&s.talus?.length)
 assert(s.driftwood.every(a=>shore(a.x,a.y)<0))
 const a=s.driftwood[0]
 console.log('Coastal collapse, afloat',a.x,a.y,'talus',s.talus.length,'trees',Object.keys(s.felled).length)
 for(const key of ['driftwood','felled','talus','waves','splashes'])assert.deepEqual(next[key],s[key])
 save(s,'drift')
}
{
 const s=d.strait(),trees=[{x:0,y:950,r:43,a:1},{x:36,y:949,r:29,a:0},{x:36,y:1025,r:40,a:1}]
 fall(s,0,trees[0],0,s.t,1.8)
 for(let i=0;i<125;i++){s.t+=1/60;watershed(s,1/60,trees)}
 assert(s.felled[1]?.landed&&!s.felled[2])
 plunge(s,6896,-1960,26,10,0,-134);s.t+=66/86
 assert.deepEqual(surge(s,6962,-1960),[0,0])
 assert(surge(s,6830,-1960)[0]<0)
}
function guard(k){
 const s=d.strait(),b=bases[k]
 Object.assign(s.p,{x:b.x+180,y:b.y+90,inv:60})
 s.raid=k;fly(s,3)
 const core=s.ships.find(a=>a.fort===k+1),a=s.ships.find(a=>a.garrison===k+1&&a.special)
 assert(a&&core);return {s,core,a,b,w:s.forts[k]}
}
{
 const {s,a,w,b}=guard(4)
 assert(a.paintUntil>s.t&&w.spotter===a.id)
 const old=w.fix
 a.jammed=s.t+2;fly(s,8)
 assert(w.fix>old&&w.spotter!==a.id)
 for(const q of s.ships)if(q.garrison===5)q.jammed=s.t+8
 Object.assign(s.p,{x:b.face.x-b.face.r-105,y:b.face.y})
 assert(!visible(s,b,s.p))
 fly(s,170);assert(!w.fix&&!s.strike)
 console.log('Observer jammed, terrain cancels tracking')
}
{
 const {s,a,core}=guard(5)
 core.hp=100;a.x=core.x+101;a.y=core.y+26
 fly(s,1);assert.equal(core.hp,148);assert.equal(a.charges,2)
 fly(s,2);assert.equal(core.hp,148)
}
{
 const {s,a,core}=guard(6)
 Object.assign(a,{x:core.x+125,y:core.y+46})
 fly(s,1);assert(core.escortShield>s.t)
 const before=core.hp
 d.damage(s,core,60,'rocket')
 const x=core.hp
 a.jammed=s.t+2
 d.damage(s,core,60,'rocket')
 assert(x-core.hp>before-x)
 console.log('Tug and escort interruption passed')
}
