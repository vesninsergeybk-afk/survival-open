// Fixed 60 Hz simulation. "circle" just holds a wide turn. No target logic or aim.
import {estuary,rangeFlight,intercept,step,unit} from './dist/delta.mjs'
function duel(kind){
 const s=estuary()
 s.ships=[];s.blocks=[];s.hive.marked=false
 Object.assign(s.p,{x:0,y:3000,inv:0,dir:0})
 if(kind==='heavy')unit(s,'walker',435,3000,{heavy:true,max:164,hp:164,r:33,fire:s.t+2})
 else unit(s,kind,435,3000)
 return s
}
for(const type of ['guard','walker','range','heavy','intercept'])for(const action of ['idle','circle','fire','defend','fight']){
 const s=type==='intercept'?intercept():type==='range'?rangeFlight():duel(type),initial=s.t,ids=new Set(),bait=new Set()
 let damage=0,parry=0,first=null
 for(let i=0;i<60*20&&s.mode==='play';i++){
  const t=i/60,active=action==='defend'||action==='fight',move=action==='circle'||active
  const p=s.p,near=s.missiles.some(m=>m.enemy&&!m.bait&&!m.miss&&Math.hypot(m.x-p.x,m.y-p.y)<280)
  const before=p.hp+p.shield
  step(s,{x:move?-.68*Math.sin(t*.92):0,y:move?-.68*Math.cos(t*.92):0,fire:action==='fire'||action==='fight',pulse:active&&near,tower:action==='fight'&&i%60===0})
  damage+=Math.max(0,before-Math.max(0,p.hp)-p.shield)
  for(const m of s.missiles)if(m.enemy){ids.add(m.id);if(m.bait)bait.add(m.id);first??=t}
  parry+=s.events.filter(e=>e.type==='parry').length;s.events=[]
 }
 console.log(type,action,(s.t-initial).toFixed(1),s.mode,'hp',Math.max(0,Math.round(s.p.hp)),'shield',Math.round(s.p.shield),'damage',Math.round(damage),'rockets',ids.size,'first',first?.toFixed(1),'deceived',bait.size,'parry',parry,'kills',s.kills)
}
