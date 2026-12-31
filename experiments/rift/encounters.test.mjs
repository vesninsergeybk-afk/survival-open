import assert from 'node:assert/strict'
import * as d from './dist/delta.mjs'
import {shore} from './dist/atlas.mjs'
import {approachWarning} from './dist/salvo.mjs'
import {advanceFire,flashover} from './dist/wildland.mjs'
const tick=(s,i={})=>{d.step(s,i);s.events.length=0}
function dogfight(type){
 const s=d.estuary()
 Object.assign(s.p,{x:160,y:220,inv:100})
 s.ships=[];s.blocks=[];s.nextAuto=100;s.silence=100
 const a=d.unit(s,type,510,190,{fire:s.t+.15})
 return {s,a}
}
for(const type of ['guard','scout','flank','interceptor','jammer']){
 const {s,a}=dogfight(type)
 let rounds=0,rockets=0,mind=999
 const seen=new Set()
 for(let j=0;j<600;j++){
  tick(s)
  mind=Math.min(mind,d.dist(a,s.p))
  for(const b of [...s.shots,...s.missiles]){
   if(b.src!==a.id||seen.has(b))continue
   seen.add(b)
   if(b.enemy)rockets++;else rounds++
  }
 }
 console.log(type,rounds,'shots',rockets,'rockets',Math.round(mind),'min range')
 assert(rounds>=4&&mind>120)
}
{
 let {s,a}=dogfight('guard')
 for(let j=0;j<130&&!approachWarning(s);j++)tick(s)
 assert(approachWarning(s)&&!s.missiles.length)
 const start=s.t
 tick(s,{pulse:true});assert.equal(a.id,s.catchId)
 let copy=d.restore(d.snapshot(s));copy.ships[0].stun=copy.t+3
 tick(copy)
 assert(copy.catchId==null&&copy.pulseAt<=copy.t)
 s=d.restore(d.snapshot(s))
 for(let i=0;i<180&&!s.returns;i++)tick(s)
 console.log('tap to catch',s.t-start,'s',s.returns,'returns')
 assert.equal(s.returns,1);assert(s.t-start>1.16)
 const late=dogfight('guard').s
 for(let i=0;i<130&&!approachWarning(late);i++)tick(late)
 for(let i=0;i<62;i++)tick(late)
 tick(late,{pulse:true});for(let i=0;i<78;i++)tick(late)
 assert.equal(late.returns,1)
}
{
 const s=d.wildfire()
 for(let j=0;j<427;j++)tick(s)
 assert(s.grass.some(a=>a.depth>=2));assert(s.scars.some(a=>a.tree))
 assert(s.slicks.length===1&&s.slicks[0].fire>0)
 const c=d.restore(d.snapshot(s))
 for(let j=0;j<480;j++){tick(s);tick(c)}
 for(const k of ['grass','slicks','charred','felled'])assert.deepEqual(s[k],c[k])
 console.log('wet bank',s.grass.length,'patches',s.scars.filter(a=>a.burn).length,'burning',s.slicks[0].fire,'fuel')
 assert(s.grass.every(a=>shore(a.x,a.y)>0&&!a.heat))
 assert(s.slicks.every(a=>shore(a.x,a.y)<0&&a.fire>0))
 s.slicks[0].fire=0;flashover(s,s.slicks[0],26);assert(s.slicks[0].fire)
 s.t+=50;for(let i=0;i<100;i++){s.t+=.51;advanceFire(s,[],()=>{},()=>{})}
 assert(!s.slicks.length)
}
const s=d.radar()
assert(d.count(s)===2&&s.way===2&&!s.scan)
assert.equal(d.task(s),'Перехватите сигнал радара')
for(let i=0;i<180;i++)tick(s)
assert(s.mode==='play')
const r=d.grotto()
let peel=new Set()
for(let i=0;i<480;i++){
 const a=r.ships.find(a=>!a.roost&&a.type==='bird'&&d.dist(r.p,a)<520)
 tick(r,i%120===72&&a?{point:{x:a.x,y:a.y}}:{fire:true})
 for(const a of r.ships)if(a.peelUntil>r.t)peel.add(a.id)
}
console.log('birds breaking',peel.size,'kills',r.birdKills)
assert(peel.size>3&&r.birdKills<25)
console.log('Encounters OK')
