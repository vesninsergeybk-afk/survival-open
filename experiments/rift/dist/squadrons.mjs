// Sector control. Orders contain observations, never a reference to the player.
const {hypot,min,max,sin,cos,atan2,PI,abs}=Math
const D=(a,b)=>hypot(a.x-b.x,a.y-b.y)
export const fighter=a=>['flank','scout','guard','interceptor','jammer'].includes(a.type)&&!a.ancient&&!a.guardian&&!a.breacher&&!a.bastion
const live=(s,a)=>a.hp>0&&!(a.stun>s.t||a.muted>s.t||a.jammed>s.t)
export function sortie(s,o,n,kind,bases,unit,radio){
 const t=s.t
 const field=s.fields??={}
 const active=s.ships.filter(a=>a.raid&&a.hp>0&&!a.convoy14&&!a.retired)
 if(kind!==7){
  if(active.some(a=>a.raid!==7&&a.rally&&D(a.rally,o)<245&&t-a.born<12))return
  const pair=active.filter(a=>a.raid!==7&&live(s,a)&&!a.lock&&D(a,o)<1690&&!((a.microIntel?.at??-30)>t-4))
  if(pair.length>=2){
   for(const a of pair){a.rally={x:o.x,y:o.y};a.born=t;a.sweep=null}
   radio(s,'Кордон · Меняем курс. Проверить сигнал.');return
  }
  if(active.length>=8||s.jam>t)return
 }
 // The hive response belongs to a different faction and has its own reserves.
 const stations=kind===7?[{x:3400,y:-1750,k:8,name:'Кордон'},{x:-2900,y:1810,k:9,name:'Улей'}]:bases.slice(0,4)
 const viable=stations.filter(b=>!s.forts?.[b.k]?.down&&!s.forts?.[b.k]?.fall&&!(field[b.k]?.ready>t)
  &&(field[b.k]?.stock??1)>0&&D(s.p,b)>max(1050,s.viewRange||0)+220)
 viable.sort((a,b)=>D(a,o)-D(b,o))
 const b=viable[0];if(!b)return
 const g=field[b.k]??={stock:kind===7?10:6}
 const size=min(n,g.stock,kind===7?n:8-active.length)
 g.stock-=size;g.ready=t+32
 const wing=++s.serial
 for(let j=0;j<size;j++){
  const side=j%2?1:-1
  const type=j===0?'scout':j===1?'jammer':j===2?'interceptor':'flank'
  unit(s,type,b.x+68+j*24,b.y+side*(42+32*j),{raid:kind,breacher:kind===7,z:kind===7?43:j===2?134:43,
    rally:{x:o.x,y:o.y},born:t,side,wing,field:b.k,launch:t+j*.46,fire:t+j*.46+1.6})
 }
 radio(s,kind===7?'Кордон · Засекли орудие. Атакуем снизу.':b.name+' · Поднимаем звено. '+(kind===1?'Проверить док.':'Перехватить груз.'))
}
// A contact ages continuously through the radio relays. Units fan out along
// the last velocity vector; the scout goes long, the screen holds the exit.
export function vector(s,a,m){
 const age=s.t-m.at,h=atan2(m.vy||0,m.vx||0),v=min(252,hypot(m.vx||0,m.vy||0))
 const side=a.side||(a.id%2?1:-1),u=h+side*(1.1+min(age,6)*.49)
 const f=min(age,1.52)*v, r=min(1,age*.85)*(a.type==='scout'?381:a.type==='guard'?117:247)
 return {x:m.x+cos(h)*f+cos(u)*r,y:m.y+sin(h)*f+sin(u)*r}
}
export function breakTurn(s,a,target,d,path,dt,group){
 const t=s.t,k=a.type,side=a.side||(a.id%2?1:-1)
 const jam=a.jammed>t||a.muted>t
 const b=atan2(target.y-a.y,target.x-a.x)
 let u=a.figure
 if(u&&t>=u.end){a.figure=u=null}
 if(!u&&!jam&&!(a.lock||a.duty&&a.assist?.until>t||a.rejoin>t)&&!s.comets.some(c=>D(c,a)<c.r+101)){
  const vx=target.vx||0,vy=target.vy||0
  const closing=(a.vx-vx)*cos(b)+(a.vy-vy)*sin(b)
  const kind=d<213&&closing>55?'loop':d<390&&s.hive.left>0?'roll':
    d<475&&abs(vx*sin(b)-vy*cos(b))>110?'scissors':d<355&&k==='flank'?'roll':null
  if(kind&&!(group?.pass>t)){
   const span=kind==='loop'?1.76:kind==='roll'?1.34:1.88
   if(group)group.pass=t+1.24
   a.figure=u={kind,side,start:t,end:t+span,z:a.z,heading:hypot(a.vx,a.vy)>60?atan2(a.vy,a.vx):b}
   a.rejoin=t+span+3.1+(a.id%4)*.68
  }
 }
 if(u&&!jam){
  const f=min(1,max(0,(t-u.start)/(u.end-u.start))),w=sin(PI*f)
  const sign=u.z<90?1:-1
  let h=u.heading
  if(u.kind==='loop'){
   h+=u.side*PI*f*f*(3-2*f)
   a.z=u.z+sign*97*f*f*(3-2*f)
   a.tilt=sign*.83*w;a.spin=u.side*PI*w*w
  }else if(u.kind==='roll'){
   h+=u.side*.91*sin(2*PI*f)
   a.z=u.z+sign*81*w*w;a.spin=u.side*2*PI*f;a.tilt=sign*.39*sin(2*PI*f)
  }else{
   h+=u.side*1.24*sin(2*PI*f)
   a.z=u.z+sign*51*w*w;a.spin=u.side*.98*cos(2*PI*f)*w;a.tilt=0
  }
  // Reserve room to pass the nose even at full throttle.
  if(d<249){
   const diff=atan2(sin(h-b),cos(h-b)),arc=1.74*(1-(max(0,d-161)/88))
   if(abs(diff)<arc)h=b+arc*(diff>=0?1:-1)
  }
  return {x:a.x+340*cos(h),y:a.y+340*sin(h),speed:283+43*w,rate:9}
 }
 settle(a,dt)
 if(jam||!group)return path
 const ally=group.lead
 if(ally&&ally!==a&&live(s,ally)&&D(a,ally)<820){
  // Free-fire wingman uses a crossing run against a fast target. A jammer
  // holds behind its escort until the lead takes damage.
  const hurt=ally.hp<ally.max*.44
  const heading=hypot(target.vx||0,target.vy||0)>60?atan2(target.vy,target.vx):atan2(ally.y-target.y,ally.x-target.x)
  const h=heading+side*(hurt?.73:1.58),r=hurt?211:k==='jammer'?446:337
  if(k!=='scout'&&!(a.assist?.until>t)&&!(s.comets.some(q=>D(q,a)<q.r+140))){
   path.x=.27*path.x+.73*(target.x+r*cos(h));path.y=.27*path.y+.73*(target.y+r*sin(h))
  }
 }
 return path
}
export function settle(a,dt){
 a.spin=0;a.tilt=0
 const z=a.type==='interceptor'&&!a.breacher?134:43
 a.z+=(z-a.z)*min(1,dt*2.35)
}
export function formations(s){
 const groups=new Map()
 for(const a of s.ships){
  const id=a.wing||-a.garrison
  if(!id||!fighter(a)||!live(s,a)||a.launch>s.t||a.transfer)continue
  let g=groups.get(id)
  if(!g)groups.set(id,g={pass:0})
  if(!g.lead||a.type==='scout'||g.lead.hp<g.lead.max*.4)g.lead=a
  if(a.figure)g.pass=max(g.pass,a.figure.start+1.24)
 }
 return groups
}
export function armSpecial(s,a,aim,d){
 if(a.loadAt>s.t||a.jammed>s.t||a.muted>s.t||a.figure||a.special==='tug'||d<176)return false
 const k=a.type, ion=k==='jammer',lance=k==='interceptor',spread=k==='guard'&&d<334
 if(!ion&&!lance&&!spread)return false
 const speed=ion?336:lance?806:425, delay=ion?.85:lance?.94:.61
 const lead=delay+min(.89,d/speed),x=aim.x+(aim.vx||0)*lead,y=aim.y+(aim.vy||0)*lead
 a.lock={ordnance:ion?'ion':lance?'needle':'fan',x,y,z:aim.z,end:s.t+delay}
 a.loadAt=s.t+(ion?7.3:lance?5.8:4.8)
 return true
}
export function releaseSpecial(s,a,b,fx){
 const k=b.ordnance, ion=k==='ion',fast=k==='needle',spread=k==='fan'
 const h=atan2(b.y-a.y,b.x-a.x),speed=ion?336:fast?806:425
 for(let j=spread?-2:0;j<=(spread?2:0);j++){
  const u=h+j*.195
  s.shots.push({src:a.id,x:a.x,y:a.y,z:a.z,endZ:b.z,vx:speed*cos(u),vy:speed*sin(u),life:2.1,hurt:ion?5:fast?18:6,ordnance:k,cause:'pilot'})
 }
 a.fire=s.t+(spread?1.55:1.8);fx(s,'enemy',a)
}
// A ship pulse disables electronics, never the armour of a story objective.
export function inPulse(s,a,api){
 return a.hp>0&&!a.retired&&!a.roost&&!a.caught&&!a.port&&!['bird','core','carrier'].includes(a.type)&&!a.ancient&&!a.guardian&&!a.bastion&&!a.insulated&&D(s.p,a)<=438&&api.visible(s,s.p,a)&&!api.shelf(s,s.p,a)&&!api.occluded(s,s.p,a)
}
export function disrupt(s,api){
 const t=s.t,p=s.p,hit=[]
 for(const a of s.ships){
  if(!inPulse(s,a,api))continue
  const d=D(p,a)
  const strong=d<=292
  const u=atan2(a.y-p.y,a.x-p.x)
  a.lock=null;a.figure=null;a.evade=0;a.paintUntil=0
  a.stun=max(a.stun||0,t+(strong?1.55:.56))
  a.jammed=max(a.jammed||0,t+(strong?3.9:2.35));a.muted=max(a.muted||0,a.jammed)
  a.microIntel=null;a.order=null;a.assist=null
  if(fighter(a)){
   a.vx=cos(u)*158;a.vy=sin(u)*158;a.shoveUntil=t+.42;a.spin=a.tilt=0
  }
  hit.push(a.id)
 }
 if(hit.length){
  s.bursts=s.bursts?.filter(b=>!hit.includes(b.id))||[]
  s.salvos=s.salvos?.filter(b=>!hit.includes(b.src))||[]
  s.pulseReport={t,x:p.x,y:p.y,z:p.z,hit}
  if(s.ionUntil>t){s.ionUntil=t;if(s.suppressed<=t+1.95)s.suppressed=t}
  api.say(s,'Подавлено целей · '+hit.length+'   /   Бейте по голубой метке',2.15)
 }
}
