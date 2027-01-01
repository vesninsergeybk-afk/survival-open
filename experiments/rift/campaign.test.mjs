import {fly} from './expedition.test.mjs'
// Full-length regression flights at 60 Hz. No inventory grants, position
// edits or invulnerability. The pilot follows the in-game route marker.
import assert from 'node:assert/strict'
import * as D from './dist/delta.mjs'
import {approachWarning} from './dist/salvo.mjs'
import * as f from './dist/flight.mjs'
import {learn} from './dist/front.mjs'
import {orbitSave} from './dist/ascent.mjs'
import {secret} from './dist/systems.mjs'

const {dist}=D
function campaign(style){
 let s=D.create()
 const rockets=style==='rockets'
 let phase='',phaseAt=0
 for(let frame=0;frame<60*230&&s.mode==='play';frame++){
  const p=s.p,q=D.target(s),ctx=D.context(s)
  const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)
  const i={fire:true}
  if(phase!==q.label){phase=q.label;phaseAt=s.t}
  if(!s.fixed||!s.armed){
   i.x=dx/Math.max(60,d);i.y=dy/Math.max(60,d)
   i.use=['dock','cache'].includes(ctx?.key)
  }else{
   for(const b of (rockets?[7,3,0,2,1]:[4,3,0,1,2])){
    D.buy(s,b,0);D.buy(s,b,b===7?2:1);D.buy(s,b,3)
   }
   if(!s.rack&&rockets)D.equip(s,true)
   const a=s.ships.filter(a=>a.hp>0&&!a.roost&&!a.caught&&dist(p,a)<590).sort((a,b)=>dist(p,a)-dist(p,b))[0]
   i.use=!!ctx&&!['iva','dock'].includes(ctx.key)
   i.pulse=!!approachWarning(s)&&!s.catchId
   i.tower=a&&dist(a,p)<378
   if(a&&s.nextComet<=s.t&&dist(a,p)<550)i.point={x:a.x+a.vx*.19,y:a.y+a.vy*.19}
   let phi=Math.atan2(dy,dx)
   if(!s.seekKit&&s.carrying<0&&!s.cells[s.way].free&&D.count(s)<3&&d<338&&s.way!==2)phi+=1.46
   if(s.t-phaseAt>12&&d>410)phi+=.88*Math.sin(s.t*.73)
   i.x=Math.cos(phi);i.y=Math.sin(phi)
   if(i.use&&ctx.key==='mine')i.x=i.y=0
   i.height=!i.use&&s.high!==(d>650&&s.carrying>=0)
   i.rescue=true;i.cover=true
  }
  D.step(s,i);s.events=[];if(s.mission){s=fly(s,"jam","tug",false);break}
 }
 console.log(style,s.mode,D.task(s),Math.round(s.t),'seconds',s.kills,'kills',s.survivors,'rescued')
 assert.equal(s.mode,'won');assert.equal(D.count(s),3);assert.equal(s.survivors,3)
 assert.equal(s.mods[rockets?7:4].length,3)
 return s
}
for(const style of ['rail','rockets']){
 const s=campaign(style)
 const next=D.toOrbit(D.restore(D.snapshot(s)))
 assert.deepEqual(next.mods,s.mods)
 assert.deepEqual(next.training,s.training)
 assert.equal(next.rack,s.rack)
 assert.equal(next.hive.eaten,s.hive.eaten)
 assert.equal(next.hive.memory,s.hive.memory)
 assert.equal(next.hive.gift,true)
 const end=fly(next,style==='rail'?'jam':'rescue',style==='rail'?'tug':'lens',false)
 assert.equal(end.mode,'victory')
 console.log(style,'Delta + orbit',Math.round(end.t),'seconds',end.mission.saved,'transports')
 for(const route of ['jam','rescue','ghost']){ 
  let save=orbitSave(s)
  for(let stage=0;stage<3;stage++){
   const o=f.scene(JSON.parse(JSON.stringify(save)))
   let shield=false,backup=false
   let t=0
   for(;o.mode==='play'&&t<5400;t++){
    const p=o.p
    if(o.xp){for(const i of [1,2,0])learn(o,i)}
    if(o.core===-1&&o.ships.filter(a=>a.type==='node').length<2)o.core=0
    let goal=f.objectives(o).sort((a,b)=>f.distance(p,a)-f.distance(p,b))[0]||o.home
    if(route==='ghost'&&stage===0&&o.seams<2)goal=o.rocks.filter(a=>a.vein&&!a.dead).sort((a,b)=>f.distance(p,a)-f.distance(p,b))[0]||goal
    const d=f.distance(goal,p)
    let phi=Math.atan2(goal.y-p.y,goal.x-p.x)
    let orbit=goal===o.exit?0:d<(o.ark?121:188)&&!o.exit&&(!goal.vein)?1.49:0
    if(d>320&&o.t>14)phi+=.54*Math.sin(o.t)
    const mine=o.grab||goal.vein&&d<186
    let i={x:Math.cos(phi+orbit),y:Math.sin(phi+orbit),turret:t%33===0,mine,boost:d>320&&!goal.vein&&t%29===0,pulse:!goal.vein&&d<247}
    if(mine)i.x=i.y=0
    f.step(o,i);o.events=[]
    if(o.shielded)shield=true
    if(o.ships.some(a=>a.backup))backup=true
   }
   console.log(route,stage,o.mode,o.p.hp,o.ranks,o.seams,Math.round(t/60),f.objectiveText(o))
   assert.equal(o.mode,['route','kit','won'][stage])
   if(route==='ghost'&&stage===0)assert(secret(o))
   if(route==='jam'&&stage===1)assert(backup)
   if(stage===2)assert(shield)
   save=stage===0?f.checkpoint(o,route):f.checkpoint(o,undefined,0)
  }
 }
}

