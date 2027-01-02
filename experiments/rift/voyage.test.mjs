import assert from 'node:assert/strict'
import * as d from './dist/delta.mjs'
import {practiceShip,returnShip} from './dist/voyage.mjs'
import {CY,validate,relay} from './dist/colossus.mjs'
import {TacticalPlan} from './dist/nanotactics.mjs'
import {learn,replaceChoice} from './dist/specialties.mjs'
import fs from 'node:fs'
for(const route of ['service','seam']){
 let s=practiceShip()
 const shot=id=>{if(process.env.PICS)fs.writeFileSync('webqa/qa/'+id+'.json',d.snapshot(s))}
 function tick(i){
  s.events=[];s.brief=null;d.step(s,i)
  if(s.mode!=='play'||!validate(s))throw Error(JSON.stringify([s.mode,s.p,s.colossus,s.t]))
 }
 function go(x,y,use=false){
  for(let n=0;n<680;n++){
   const dx=x-s.p.x,dy=y+CY-s.p.y,r=Math.hypot(dx,dy)
   if(r<17){for(let j=0;j<20;j++)tick({});return}
   tick({x:dx/Math.max(71,r),y:dy/Math.max(71,r),use})
  }
  throw Error('blocked '+JSON.stringify([s.p,x,y,d.task(s),d.context(s)]))
 }
 function use(){
  const o=d.context(s);assert(o,JSON.stringify([s.p,d.task(s)]))
  for(let n=0;n<170&&d.context(s)?.action===o.action;n++)tick({use:true})
  console.log(route,Math.round(s.t),o.action,d.task(s),s.p.hp)
  s=d.restore(d.snapshot(s))
 }
 function run(...actions){
  for(let j=0;j<400&&(s.planAfter>s.t||s.nextComet>s.t);j++)tick({})
  const plan=new TacticalPlan();plan.bind(s);assert(plan.start(s,100))
  assert.equal(plan.selected,relay(s)?.id)
  for(const a of actions)assert(plan.add(s,a),plan.last)
  assert(plan.commit(s,800))
  for(const a of actions){
   const cmd=plan.take(s);tick({tactical:cmd});plan.afterStep(s,cmd);assert.match(plan.last,/выполнено/)
  }
  s=d.restore(d.snapshot(s))
 }
 assert(!returnShip(s))
 if(route==='service'){
  go(600,2440);go(600,1700);go(742,1680);use();shot('ravine');go(562,1920);go(-767,1920);go(-767,832);use();go(-768,1220);go(-477,1150);go(-470,797);go(0,787)
 }else{
  go(0,2224);shot("canyon");use();for(let j=0;j<19;j++)tick({});shot("cut10");go(0,1450);use();go(0,800)
 }
 go(0,310)
 if(route==='seam'){go(0,99);use();go(0,-201)}
 else{go(385,209);go(385,-203)}
 assert.equal(s.colossus.route,route)
 go(-170,-440);use()
 go(-244,-185);shot('west');run('pulse')
 go(407,-638);run('comet')
 go(220,-523);for(let n=0;n<170;n++)tick({});shot('trial');run('pulse','comet')
 assert.equal(s.colossus.stage,'extract')
 if(route==='service'){go(388,-341);go(389,200)}else{go(0,-237);go(0,180)}
 go(0,310);use()
 for(let n=0;n<8700&&!s.colossus.ark.arrived;n++){
  const a=s.colossus.ark,dx=a.x-s.p.x,dy=a.y-s.p.y,r=Math.max(66,Math.hypot(dx,dy))
  const b=s.ships.find(a=>a.ancient===4&&a.hp>0&&d.dist(a,s.p)<526)
  tick({x:dx/r,y:dy/r,fire:!!b,point:b,use:a.down,pulse:s.missiles.some(m=>m.enemy&&d.dist(s.p,m)<309)})
  if(n%600===0)s=d.restore(d.snapshot(s))
 }
 assert(s.colossus.ark.arrived);go(0,2620);use()
 const a=returnShip(s);assert(a.tactical.unlocked)
 assert(learn(a,'link'));assert(learn(a,'deep'));assert(!learn(a,'loop'))
 assert(learn(a,'flight'));assert(learn(a,'catch'))
 assert(!learn(a,'flight'))
 const before=[a.insight,a.ore]
 assert(replaceChoice(a,'loop'));assert(!a.tactical.upgrades.includes('deep'))
 assert(replaceChoice(a,'deep'));assert.deepEqual(before,[a.insight,a.ore])
 assert(d.decision(a,'lens'));s=d.restore(d.snapshot(a));assert.equal(s.tactical.upgrades.length,4)
 console.log('passed',route,s.tactical,s.mission.phase)
 shot('after')
}
