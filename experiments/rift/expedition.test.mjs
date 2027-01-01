import * as d from './dist/delta.mjs'
import assert from 'node:assert/strict'
import {options,engines,strikePart} from './dist/expedition.mjs'
import {approachWarning} from './dist/salvo.mjs'
export function fly(s,route,device,log=true){
 let key='',last=s.t,cp=s.saveId,code=d.snapshot(s),loss=0,visited=[]
 const start=s.t
 for(let f=0;f<60*900;f++){
  if(s.mode==='lost'){
   if(++loss>8)throw Error('repeated losses '+key)
   s=d.retry(code)
  }
  if(s.mode==='won'||s.mode==='victory')break
  if(s.saveId!==cp){cp=s.saveId;code=d.snapshot(s);s=d.restore(code)}
  const m=s.mission
  s.brief=null
  if(m&&options(s).length){assert(d.decision(s,m.phase==='split'?(route==='jam'?'evacuate':'silent'):m.phase==='route'?route:device));continue}
  const a=d.target(s),p=s.p,dd=d.dist(a,p),q=d.context(s)
  const part=m&&s.ships.find(a=>a.id===m.actor)
  const k=[m?.sector,m?.n,m?.phase,m?.index,m?.part,a.label].join('/')
  if(k!==key){
   key=k;last=s.t;visited.push(k)
   if(log)console.log(Math.round(s.t-start),k,Math.round(p.hp),s.hive.cool.toFixed(1),loss)
  }
  if(s.t-last>85)throw Error(JSON.stringify([key,dd,part?.method,part?.hp,Math.round(p.hp),s.hive.left,s.hive.cool,d.task(s),[p.x,p.y],[a.x,a.y],s.high]))
  const close=part?.method==='nano',swarm=s.hive.left>0
  let i={fire:true,cover:true,rescue:true}
  let phi=Math.atan2(a.y-p.y,a.x-p.x),mag=Math.min(1,dd/92)
  if(part&&!close&&dd<344){phi+=1.46;mag=1}
  if(m?.phase==='repair'&&dd<175){phi+=1.51;mag=1}
  if(close&&!swarm&&dd<308&&s.hive.cool<=0)i.swarm=true
  if(!close&&swarm)i.swarm=true
  i.x=Math.cos(phi)*mag;i.y=Math.sin(phi)*mag
  const enemy=s.ships.find(o=>!o.port&&o.hp>0&&d.dist(p,o)<478&&!o.roost)
  if(s.t>=s.nextComet&&!swarm&&(!part||part.method!=='comet'||dd<530)){
   let b=part?.method==='comet'||part?.method==='gun'?part:enemy
   if(b&&d.dist(p,b)<549)i.point=m?.phase==='regulator'?{x:b.x-0.18*(b.y-m.cy),y:b.y+.08*b.x}:{x:b.x,y:b.y}
  }
  i.pulse=m?.phase==='sync'?dd<215&&s.t>=s.pulseAt:!!approachWarning(s)
  if(m?.phase==='convoy'&&m.mines.some(b=>!b.off&&d.dist(p,b)<248))i.pulse=true
  i.dash=m?.ring&&!m.ring.safe||dd>860&&f%128===0&&m?.phase!=='lift'&&m?.phase!=='convoy'
  i.height=s.high!==(dd>520&&m?.phase!=='lift'&&!q&&!close)
  i.tower=!!enemy&&f%35===1
  i.use=!!q&&['mission','pad','mount'].includes(q.key)
  d.step(s,i);s.events=[]
 }
 if(log)console.log('RESULT',s.mode,Math.round(s.t-start),'seconds',s.kills,'kills',loss,'retries')
 assert.equal(s.mode,s.mission?.orbit?'victory':'won')
 return s
}
if(import.meta.url.endsWith('/'+process.argv[1]?.split('/').pop())){
 const r=d.exercise()
 for(let i=0;i<250;i++)d.step(r,{})
 assert.equal(r.mission.phase,'rim')
 const {x,y}=r.mission.goal
 Object.assign(r.p,{x,y})
 for(let i=0;i<160;i++)d.step(r,{use:true})
 assert(r.mission.field)
 Object.assign(r.p,{x:engines[0].x,y:engines[0].y})
 d.step(r,{swarm:true})
 assert(!r.hive.left&&d.dist(r.p,engines[0])>380)
 for(const method of ['nano','rail','rocket','comet']){
  const a={port:true,hp:245,method,compressed:true}
  r.hive.squeeze=false
  for(const by of ['rail','rocket','comet','nano','auto','strike','siege']){
   if(method===by&&by!=='nano')continue
   strikePart(r,a,400,by,{fx(){}})
   assert.equal(a.hp,245)
  }
  a.weak=true;a.unlock=r.t+3
  strikePart(r,a,400,method,{fx(){}})
  assert.equal(a.hp,245)
 }
 const weak=d.exercise()
 weak.mods=weak.mods.map(()=>[]);weak.maxHp=weak.p.hp=100;weak.maxShield=weak.p.shield=30
 assert(fly(weak,'rescue','lens',false).quarryDone)
 let s=fly(d.exercise(),'jam','tug')
 assert(s.quarryDone)
 for(let route of ['jam','rescue','ghost'])fly(d.toOrbit(d.restore(d.snapshot(s))),route,route==='jam'?'tug':'lens')
}

