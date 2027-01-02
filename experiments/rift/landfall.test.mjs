import * as D from './dist/delta.mjs'
import {TacticalPlan,targets,canPlan} from './dist/nanotactics.mjs'
import {synapse,landGoal} from './dist/landfall.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const shots=new Set()
function shot(s,id){
 if(!process.env.PICS||shots.has(id))return
 shots.add(id)
 fs.writeFileSync('webqa/qa/'+id+'11.json',D.snapshot(s))
}
export function approach(s,swarm=false){
 const plan=new TacticalPlan();plan.bind(s)
 let last,turn=0,saved=false
 for(let k=0;k<60*90&&s.mode==='play'&&!s.relic?.done;k++){
  const p=s.p,q=landGoal(s),d=D.dist(p,q),a=targets(s).find(b=>b.bastion)
  if(q.label!==last||process.env.LOG&&k%120===0){
   console.log(Math.round(s.t),q.label,Math.round(d),Math.round(p.hp),p.x|0,p.y|0,s.hive.left|0,canPlan(s),a?.bastion,plan.last)
   last=q.label
  }
  const i={use:D.context(s)?.key==='wreck',pulse:!!s.catchId}
  const dt=plan.frame(s,1/60,k*1000/60,false,false)
  if(s.relic?.stage===1&&!saved){
   s=D.restore(D.snapshot(s));plan.bind(s);saved=true
   assert.equal(s.relic.stage,1);assert.equal(s.ships.filter(a=>a.bastion).length,2)
   continue
  }
  if(a&&d<555&&!plan.busy&&!(a.jammed>s.t)&&!s.hive.surge){
   if(swarm&&q.bastion===2&&!s.hive.left&&s.hive.cool<=0){i.swarm=true}
   else if(plan.start(s,k*1000/60)){
    shot(s,'ready')
    plan.choose(s,a.id)
    if(!plan.quick(s,k*1000/60+330,a))plan.cancel(s,k*1000/60+330)
    else turn++
   }
  }
  if(s.hive.surge&&s.t-s.hive.surge.start>.17)shot(s,'dash')
  i.tactical=plan.take(s)
  i.fire=!i.tactical&&!i.use&&(!a||!!a.jammed)
  i.tower=!s.hive.left&&i.fire
  let b=q
  if(q.bastion===2&&p.x>-2920)b={x:-3010,y:-2420}
  if(q===synapse&&p.x<-2280&&p.x>-3590)b={x:-2220,y:-2390}
  const l=Math.max(42,D.dist(p,b))
  if((d>(q===synapse?67:224)||b!==q||!a)&&!i.use){
   i.x=(b.x-p.x)/l;i.y=(b.y-p.y)/l
  }
  D.step(s,i,dt);plan.afterStep(s,i.tactical);s.events=[]
 }
 console.log('Ground',swarm?'swarm':'rail',s.mode,D.task(s),turn,s.kills,s.t|0)
 assert(s.relic?.done&&s.tactical?.unlocked);assert(turn>=1)
 shot(s,'won')
 const t=D.restore(D.snapshot(s))
 assert(t.tactical?.unlocked&&t.relic.done)
 return t
}
if(process.argv[1].endsWith('landfall.test.mjs'))for(const mode of [true,false])approach(D.shoreline(),mode)
