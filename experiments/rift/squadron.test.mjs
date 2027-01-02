import * as d from './dist/delta.mjs'
import {sortie,vector} from './dist/squadrons.mjs'
import {bases} from './dist/outposts.mjs'
import {visible} from './dist/strata.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const tick=(s,i={})=>{d.step(s,i);s.events=[]}
const save=(s,n)=>{if(process.env.PICS)fs.writeFileSync('webqa/qa/'+n+'.json',d.snapshot(s))}
for(const t of [165,270,330]){
 let damage=[]
 for(const pulse of [false,true]){
  let s=d.convoyRun(),a=s.ships.find(a=>a.courier)
  const start=a.hp
  for(let n=0;n<t+158;n++){
   tick(s,{pulse:pulse&&n===t,fire:n===t+6})
   if(t===270&&pulse&&n===t+10)save(s,'em14')
   if(t===270&&!pulse&&n===t-50)save(s,'cross14')
   if(n===t+18&&pulse&&a.hp>0){s=d.restore(d.snapshot(s));a=s.ships.find(o=>o.courier)}
  }
  damage.push(start-Math.max(0,a.hp))
  if(t===270&&pulse)assert.equal(s.dispatch,'isolated')
 }
 console.log('Same ship and course. Tick, HP lost, with pulse:',t,...damage)
 if(t>=165)assert(damage[1]>damage[0])
}
{
 const s=d.convoyRun();s.p.inv=60
 const events=new Set(),modes=new Set()
 for(let n=0;n<1000;n++){
  tick(s)
  for(const a of s.ships)if(a.figure)modes.add(a.figure.kind)
  for(const a of s.shots)if(a.ordnance)events.add(a.ordnance)
 }
 assert.equal(s.dispatch,'relayed')
 console.log('Unopposed arrival. Observed',...events,...modes)
 assert(events.size>=2&&modes.size>=1)
}
{
 const s=d.create()
 const send=()=>sortie(s,d.dock,4,1,bases,d.unit,()=>{})
 send();const squad=s.ships.filter(a=>a.wing)
 assert.equal(squad.length,4)
 assert(squad.every(a=>d.dist(a,bases[a.field])<200&&d.dist(a,s.p)>1050))
 send();assert.equal(s.ships.filter(a=>a.wing).length,4)
 const b=bases[squad[0].field];sortie(s,{x:b.x+310,y:b.y},4,2,bases,d.unit,()=>{});assert.equal(squad[0].rally.x,b.x+310)
 const x=d.restore(d.snapshot(s))
 assert.deepEqual(x.fields,s.fields)
 for(const a of s.ships)if(a.wing)a.hp=0
 s.forts=Object.fromEntries(bases.map(b=>[b.k,{down:'slide'}]))
 s.t+=60;send()
 assert(!s.ships.some(a=>a.wing&&a.hp>0))
 const report={x:100,y:10,vx:110,vy:85,at:58}
 const [r,l]=squad,lead=vector(s,r,report)
 s.p.x+=1300;s.p.y-=500;assert.deepEqual(vector(s,r,report),lead)
 assert(d.dist(lead,vector(s,l,report))>100)
 console.log('Flight reassigned, reports independent of hidden ship, destroyed stations silent')
}
{
 const s=d.strait()
 const o=bases[4].face
 s.ships=[];s.blocks=[];s.nextAuto=100
 Object.assign(s.p,{x:o.x-181,y:o.y,z:43})
 const a=d.unit(s,'guard',o.x+182,o.y,{fire:200})
 assert(!visible(s,s.p,a))
 assert.equal(d.pulseCount(s),0)
 tick(s,{pulse:true})
 assert(!(a.jammed>s.t))
}
{
 const s=d.strait(),b=bases[6]
 Object.assign(s.p,{x:b.x+213,y:b.y+120,inv:90})
 tick(s);for(const q of s.ships)if(q.garrison===7)q.hp=0
 for(let j=0;j<600&&!s.forts[6].relief;j++)tick(s)
 let pair=s.ships.filter(a=>a.transfer)
 assert.equal(pair.length,2)
 assert(pair.every(a=>d.dist(a,bases[5])<160))
 const dist=d.dist(pair[0],b)
 for(let n=0;n<210;n++)tick(s)
 assert(d.dist(pair[0],b)<dist-600)
 console.log('Shipyard to Battery. Distance at launch and after 3.5s:',Math.round(dist), Math.round(d.dist(pair[0],b)))
}
