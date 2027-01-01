import * as d from './dist/delta.mjs'
import {floorZ,fracture,rubbleStep,detach} from './dist/bedrock.mjs'
import {reactionTime} from './dist/combat-ui.mjs'
import {spareReturn,salvo} from './dist/salvo.mjs'
import {TacticalPlan} from './dist/nanotactics.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const capture=(s,name)=>{if(process.env.PICS)fs.writeFileSync('android-build/qa/'+name+'.json',d.snapshot(s))}
const s=d.exercise(),o={x:-1380,y:-4850},m=s.mission
m.phase='rim';m.n=1;Object.assign(s.p,{x:o.x+284,y:o.y+152})
const h=floorZ(s,o.x,o.y)
fracture(s,o,235);detach(s,0,o,1.43)
const tick=a=>{a.t+=1/60;rubbleStep(a,1/60,{fx(){},hurt(){}})}
for(let i=0;i<32;i++)tick(s)
assert(floorZ(s,o.x,o.y)<h-5)
const restored=d.restore(d.snapshot(s))
for(let i=0;i<430;i++){
 tick(s);tick(restored)
 if(i===41)capture(s,'collapse')
}
assert.equal(floorZ(s,o.x,o.y),floorZ(restored,o.x,o.y))
assert.deepEqual(m.rubble,restored.mission.rubble)
assert(m.rubble.length);assert(!m.fragments.length)
console.log('quarry',h,floorZ(s,o.x,o.y),m.rubble.length)
const combat=()=>{
 const a=d.exercise(true);a.brief=null;a.ships=[];a.rack=true;a.weapon='missile';a.p.inv=0
 a.tactical={version:1,upgrades:[],unlocked:true,receipt:'colossus.nav-core.v1'}
 a.tacticalLab={version:1,reserve:8}
 return a
}
function run(a,orders){
 const plan=new TacticalPlan();plan.bind(a);assert(plan.start(a,500))
 for(const [kind,id] of orders){assert(plan.choose(a,id));assert(plan.add(a,kind),kind)}
 assert(plan.commit(a,1100))
 while(plan.executing){
  const cmd=plan.take(a);d.step(a,{tactical:cmd});plan.afterStep(a,cmd)
  assert.match(plan.last,/выполнено/)
 }
}
{
 const a=combat(),p=a.p,b=d.unit(a,'guard',p.x+507,p.y)
 p.flareAt=a.t+7;a.pulseAt=a.t+4
 const m={kind:'dart',src:b.id,id:300,serial:9,trail:[],age:.19,x:p.x+260,y:p.y,z:p.z,vx:-740,vy:0,dir:Math.PI,side:1,j:0,enemy:true}
 a.missiles.push(m)
 m.bait=13;assert.equal(reactionTime(a,false,.1),.1);m.bait=null
 let elapsed=0
 for(let i=0;i<100;i++)elapsed+=reactionTime(a,false,.0165)
 assert(Math.abs(elapsed-.31*1.65)<.00001)
 assert(Math.abs(reactionTime(a,false,.1)-.1)<1e-8)
 assert(spareReturn(a));const cooldown=a.pulseAt
 d.step(a,{pulse:true})
 assert.equal(a.returns,1);assert.equal(a.pulseAt,cooldown);assert(!spareReturn(a))
 console.log('reaction',elapsed,'spare',a.returns)
}
{
 const a=combat(),p=a.p,b=d.unit(a,'gun',p.x+514,p.y)
 a.tactical.upgrades=['catch','pair'];p.flareAt=a.t+7
 salvo(a,b,'spire',p)
 for(let j=0;j<20;j++)d.step(a)
 const ms=a.missiles.filter(m=>Math.hypot(m.x-p.x,m.y-p.y)<550)
 run(a,ms.slice(0,2).map(m=>['catch','m'+m.id]))
 assert.equal(a.returns,2)
 for(let j=0;j<80;j++)d.step(a)
 console.log('barrage',a.returns,'shield',a.p.shield)
}
function duel(type,extra,actions,n=1){
 const a=combat(),p=a.p
 a.tactical.upgrades=['link','deep','flight','split']
 const group=Array.from({length:n},(_,i)=>d.unit(a,type,p.x+490,p.y+84*i,{...extra,fire:a.t+5}))
 const b=group[0],before=group.reduce((v,k)=>v+k.hp,0)
 if(actions)run(a,actions.map(k=>[k,b.id]))
 else d.step(a,{fire:true})
 for(let i=0;i<121;i++){d.step(a);if(i===28&&actions?.length===3)capture(a,'coordinated')}
 return [before-group.reduce((v,k)=>v+Math.max(0,k.hp),0),a.pdKills||0]
}
for(const [type,extra,n] of [['gun',{},5],['walker',{heavy:true,max:240,hp:240}],['interceptor',{max:185,hp:185}],['gun',{sentry:true,max:240,hp:240}],['gun',{insulated:true,ancient:2,barrier:1000,sentry:true,hp:210,max:210}]]){
 const direct=duel(type,extra,null,n),combo=duel(type,extra,extra.insulated?['comet','rack']:['pulse','rack'],n),wing=duel(type,extra,['swarm','comet','rack'],n)
 console.log('damage, interceptions',type,n||1,extra.ancient||0,direct,combo,wing)
 if(extra.heavy)assert(combo[0]>direct[0])
}
