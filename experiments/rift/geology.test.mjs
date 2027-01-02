import * as d from './dist/delta.mjs'
import {shore,peaks} from './dist/atlas.mjs'
import {impulse} from './dist/geology.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
function save(s,id){if(process.env.PICS)fs.writeFileSync('webqa/qa/'+id+'11.json',d.snapshot(s))}
const s=d.shoreline()
Object.assign(s.p,{x:3390,y:-680})
const b={x:3580,y:-741,z:0};assert(shore(b.x,b.y)<0)
for(let i=0;i<94;i++){
 if(i%36===0)impulse(s,b,153,2)
 d.step(s);s.events=[]
}
save(s,'heat')
assert(s.boil[0].heat>1)
const j=peaks.findIndex(([x,y])=>x===-2555),[x,y]=peaks[j]
Object.assign(s.p,{x:x+260,y:y-209})
for(let i=0;i<4;i++){
 impulse(s,{x:x+61,y,z:16},121,1)
 for(let t=0;t<27;t++){d.step(s);s.events=[]}
 assert.equal(s.terrain[j].n,i+1)
 if(i===1)save(s,'crack')
}
assert(s.terrain[j].gone)
assert(d.restore(d.snapshot(s)).terrain[j].gone)
for(let i=0;i<970;i++){d.step(s);s.events=[]}
assert.equal(s.boil.length,0)
const a=d.exercise(),m=a.mission
Object.assign(a.p,{x:0,y:-3870,inv:50})
m.phase='rim';save(a,'rim')
Object.assign(a.p,{x:-53,y:-5537})
Object.assign(m,{phase:'rise',goal:{x:0,y:-5700,z:0,label:'Разлом'},since:a.t,boss:{x:0,y:-5700,z:60,r:240,dir:0},n:3,fired:0,part:0})
for(let j=0;j<772;j++){
 d.step(a);a.events=[]
 if(j===412)save(a,'rise')
 if(j===722)save(a,'titan')
}
assert.equal(m.phase,'boss')
console.log('saved rock cut, cooling, rise and boss ok')
