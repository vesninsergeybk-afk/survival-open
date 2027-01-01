import {reactionTime} from './combat-ui.mjs'
import {reverseOne} from './salvo.mjs'
import {relay,tune,trialAllowed,occluded} from './colossus.mjs'
import {skill,limit} from './specialties.mjs'
import {profile,comet,rackRange,fireRackAt} from './salvo.mjs'
export const labConfig=Object.freeze({version:1,reserve:8,entry:.45,order:.45,recharge:.25,slow:.91,maxOrders:2,range:800,stun:1.95})
export const permanentVersion=1
// Read-only contract for a future earned unlock. Never grants an unlock.
export function tacticalProgress(s){
 const q=s?.tactical
 return q?.version===permanentVersion&&q.unlocked===true&&q.receipt==='colossus.nav-core.v1'&&Array.isArray(q.upgrades)&&q.upgrades.every(x=>typeof x==='string')&&new Set(q.upgrades).size===q.upgrades.length
  ?{version:permanentVersion,unlocked:true,receipt:q.receipt,upgrades:[...q.upgrades]}
  :{version:permanentVersion,unlocked:false,receipt:null,upgrades:[]}
}
const finite=x=>Number.isFinite(x),clamp=x=>Math.max(0,Math.min(labConfig.reserve,x)),D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const isLab=s=>s?.tacticalLab?.version===labConfig.version&&finite(s.tacticalLab.reserve)&&s.tacticalLab.reserve>=0&&s.tacticalLab.reserve<=labConfig.reserve
export function newLab(s){s.tacticalLab={version:labConfig.version,reserve:labConfig.reserve};return s}
export function labLedger(s,pending=false){return isLab(s)?{version:labConfig.version,reserve:s.tacticalLab.reserve,pending:!!pending}:null}
export function recoverLab(s,q){
 if(!isLab(s))return false
 // An interrupted plan has no replayable instructions and cannot refill charge.
 if(q?.version===labConfig.version&&finite(q.reserve)&&q.reserve>=0&&q.reserve<=labConfig.reserve&&typeof q.pending==='boolean')s.tacticalLab.reserve=Math.min(s.tacticalLab.reserve,q.pending?0:q.reserve)
 else s.tacticalLab.reserve=0
 return true
}
export const canPlan=s=>isLab(s)&&s.mode==='play'&&s.fixed&&s.armed&&(trialAllowed(s)||tacticalProgress(s).unlocked)&&!s.entryScene&&!s.ending&&!s.grip&&!s.hive?.rig&&!s.hive?.stand&&!s.hive?.left&&['quiet','done','battle'].includes(s.hive?.stage)&&s.carrying<0
const labels={guard:'Дозор',flank:'Маневренный дозор',gun:'Батарея',walker:'Шагоход',scout:'Разведчик',interceptor:'Перехватчик',jammer:'Связной'}
export const targetLabel=a=>a?.relayKey?a.label:a?.threat?'Ракета':a?.ancient?['','Излучатель','Бастион','Глушитель','Заградитель'][a.ancient]:a?.heavy?'Тяжёлый '+(labels[a.type]||'страж'):labels[a?.type]||'Цель'
export const actionLabels=Object.freeze({pulse:'Импульс',comet:'Комета',rack:'Ракеты',swarm:'Звено',catch:'Вернуть',dodge:'Рывок'})
export function eligible(s,a){
 return !!(a&&Number.isSafeInteger(a.id)&&a.id>0&&a.hp>0&&!a.roost&&!a.caught&&!a.retired&&(!a.port||!(a.unlock>s.t))&&!['core','carrier'].includes(a.type)&&D(a,s.p)<=labConfig.range&&!occluded(s,s.p,a))
}
const danger=(s,m)=>m.enemy&&!m.mark&&!m.bait&&!m.miss&&m.kind!=='hammer'&&D(m,s.p)<=550&&(m.age<.02||m.vx*(s.p.x-m.x)+m.vy*(s.p.y-m.y)>0)&&s.ships.some(a=>a.id===m.src&&a.hp>0&&!a.caught)
const asThreat=m=>({...m,r:13,threat:m,id:'m'+m.id})
export function targetFor(s,id){
 if(typeof id==='string'){
  if(id.startsWith('key')){const a=relay(s);return a?.id===id?a:null}
  const a=s.missiles.find(m=>'m'+m.id===id&&danger(s,m));return a?asThreat(a):null
 }
 return s.ships.find(a=>a.id===id&&eligible(s,a))
}
export function targets(s){
 if(!canPlan(s))return []
 const k=relay(s),ms=skill(s,'catch')?s.missiles.filter(m=>danger(s,m)).map(asThreat):[]
 return [...(k?[k]:[]),...ms.sort((a,b)=>D(a,s.p)-D(b,s.p)),...s.ships.filter(a=>eligible(s,a)).sort((a,b)=>D(a,s.p)-D(b,s.p))]
}
export function advice(s,a){
 if(!a)return s.colossus?'Подлетите ближе к узлу':'Цель вне радиуса'
 if(a.relayKey)return ['Импульс','Комета','Импульс → Комета'][s.colossus.index]
 if(a.threat)return 'Возврат · одна ракета за команду'
 if(a.port)return 'Уязвимость · '+({rocket:'ракеты',gun:'орудия',rail:'рельса',nano:'Рой',cut:'резак',comet:'Комета'}[a.method]||a.method)
 if(a.jammed>s.t)return 'ПРО отключена на '+(a.jammed-s.t).toFixed(1)+' с'
 if(a.insulated&&!skill(s,'break'))return 'Изоляция · примените Комету'
 if(a.heavy||a.sentry||['jammer','interceptor'].includes(a.type))return 'ПРО · подавите перед залпом'
 return 'Манёвр · следите за курсом'
}
export function resolveAction(s,command){
 if(!canPlan(s))return {ok:false,reason:'Сейчас режим недоступен'}
 if(!command||!Object.hasOwn(actionLabels,command.kind))return {ok:false,reason:'Команда недоступна'}
 const a=targetFor(s,command.targetId)
 if(!a)return {ok:false,reason:'Цель недоступна'}
 const k=command.kind,fail=reason=>({ok:false,reason})
 if(a.relayKey&&!(['pulse','comet'].includes(k)&&(s.colossus.index===2||['pulse','comet'][s.colossus.index]===k)))return fail('Другая частота')
 if(!!a.threat!==(k==='catch'))return fail('Выберите другую цель')
 if(k==='catch'&&!skill(s,'catch')||k==='dodge'&&(!skill(s,'dodge')||s.dashAt>s.t)||k==='swarm'&&(!skill(s,'flight')||!s.hive.gift||s.hive.cool>0||s.wingAt>s.t))return fail('Система недоступна')
 if(a.port&&(k==='pulse'||k==='swarm'||k==='rack'&&!['rocket','gun'].includes(a.method)||k==='comet'&&!['gun','comet'].includes(a.method)))return fail('Защита узла')
 if(command.kind==='comet'){
  const b=profile(s,a)
  if(!b.inRange)return {ok:false,reason:'Цель вне дальности «Кометы»'}
  if(!b.ready)return {ok:false,reason:'«Комета» перезаряжается'}
 }
 if(command.kind==='rack'&&(!s.rack||s.nextRack>s.t||D(a,s.p)>rackRange(s)))return {ok:false,reason:!s.rack?'Ракеты не установлены':'Ракеты не готовы'}
 return {ok:true,target:a}
}
const permits=new WeakMap()
function emit(s,a,api){
 if(a.port||a.insulated&&!skill(s,'break'))return false
 a.stun=Math.max(a.stun||0,s.t+labConfig.stun);a.jammed=a.muted=s.t+2.55
 api.fx(s,'pulse',a,'#79f4ff',0)
 s.links.push({x:s.p.x,y:s.p.y,z:s.p.z,x2:a.x,y2:a.y,z2:a.z,life:.36,col:'#81faff'})
 return true
}
export function wingStep(s,dt,api){
 if(!(s.wingEnd>s.t)||!s.wingTargets)return
 for(const id of s.wingTargets){
  const a=s.ships.find(b=>b.id===id&&b.hp>0)
  if(!a||D(a,s.p)>960||occluded(s,s.p,a))continue
  if(a.insulated&&a.barrier>s.t&&!(a.jammed>s.t))continue
  a.jammed=s.t+.32
  if(s.t>=(a.bitten||0)){api.damage(s,a,9,'nano');a.bitten=s.t+.28;api.fx(s,'spark',a,'#69ecd4',3)}
 }
 if(s.wingScreen){
  const m=s.missiles.find(a=>danger(s,a)&&D(s.p,a)<200)
  if(m){m.miss=true;s.wingScreen--;api.fx(s,'parry',m)}
 }
}
export function executeTactical(s,command,api){
 const permitted=permits.get(s)===command
 if(permitted)permits.delete(s)
 const r=permitted?resolveAction(s,command):{ok:false,reason:'Устаревшая команда'}
 let ok=r.ok,reason=r.reason
 if(ok){
  const a=r.target
  if(command.kind==='pulse'){
   if(a.relayKey){ok=tune(s,'pulse',command.serial);api.fx(s,'pulse',a,'#79f4ff',0)}
   else{
    ok=emit(s,a,api)
    if(!ok)reason='Изоляция · примените Комету'
    if(ok&&a.heavy&&skill(s,'siphon'))s.p.shield=Math.min(s.maxShield,s.p.shield+12)
    if(ok&&skill(s,'arc')){
     const b=s.ships.find(b=>a!==b&&eligible(s,b)&&D(a,b)<205&&!b.port)
     if(b)emit(s,b,api)
    }
   }
  }else if(command.kind==='catch'){
   reverseOne(s,api,a.threat)
   if(skill(s,'loop'))s.tacticalLab.reserve=clamp(s.tacticalLab.reserve+2)
   if(skill(s,'heat'))for(const j of [-1,1])s.decoys.push({id:++s.projectileId,enemy:false,x:s.p.x,y:s.p.y,z:s.p.z,vx:j*211,vy:0,vz:34,born:s.t,life:1.1,trail:[]})
  }else if(command.kind==='dodge'){
   const u=Math.atan2(a.y-s.p.y,a.x-s.p.x)+(skill(s,'exit')?Math.PI:skill(s,'slide')?.33:Math.PI/2)
   s.p.dir=u;s.p.dash=.205;s.dashAt=s.t+2.6;api.fx(s,'dash',s.p)
   if(skill(s,'exit')){const m=s.missiles.filter(b=>danger(s,b)).sort((a,b)=>D(s.p,a)-D(s.p,b))[0];if(m)m.miss=true}
  }else if(command.kind==='swarm'){
   s.wingTargets=[a.id];s.wingEnd=s.t+3.3;s.wingAt=s.t+11;s.wingScreen=skill(s,'screen')?2:0
   if(skill(s,'split')){const b=s.ships.find(b=>!b.port&&eligible(s,b)&&a!==b&&D(a,b)<345);if(b)s.wingTargets.push(b.id)}
  }else if(command.kind==='comet'){
   const before=s.manual
   const lead=skill(s,'lead')?profile(s,a).time:0
   comet(s,{x:a.x+(a.vx||0)*lead,y:a.y+(a.vy||0)*lead},api)
   ok=s.manual!==before;reason=ok?undefined:'«Комета» не запущена'
   if(ok&&a.relayKey){ok=tune(s,'comet',command.serial);if(!ok)reason='Сначала импульс в этом же плане'}
  }else{
   ok=fireRackAt(s,a.id,api);reason=ok?undefined:'Ракеты не запущены'
  }
 }
 const e={type:'tacticalResult',serial:command?.serial,kind:command?.kind,targetId:command?.targetId,ok:!!ok,reason:reason||'',until:ok&&command.kind==='pulse'?r.target.stun:0}
 s.events.push(e)
 return e
}
export class TacticalPlan{
 constructor(){this.mode='idle';this.orders=[];this.selected=null;this.serial=0;this.last='';this.anchor=0;this.bound=null;this.effect=null}
 bind(s){if(this.bound)permits.delete(this.bound);this.mode='idle';this.orders=[];this.selected=null;this.last='';this.bound=s;this.blend=0;this.anchor=0;this.effect=null}
 get busy(){return this.mode!=='idle'}
 get planning(){return this.mode==='plan'}
 get executing(){return this.mode==='execute'}
 charge(s){return isLab(s)?s.tacticalLab.reserve:0}
 start(s,now){
  if(this.busy||s!==this.bound||!canPlan(s)||s.planAfter>s.t||!finite(now)||this.charge(s)<=labConfig.entry)return false
  s.tacticalLab.reserve=clamp(s.tacticalLab.reserve-labConfig.entry)
  this.mode='plan';this.orders=[];this.selected=targets(s)[0]?.id??null;this.anchor=now;this.last=''
  return true
 }
 consume(s,now){
  if(!this.planning||s!==this.bound||!isLab(s)||!finite(now))return 0
  const dt=Math.max(0,(now-this.anchor)/1000)
  this.anchor=Math.max(this.anchor,now)
  const used=Math.min(dt,this.charge(s));s.tacticalLab.reserve=clamp(s.tacticalLab.reserve-used)
  return used
 }
 cancel(s,now,reason='План отменён'){
  if(!this.busy)return false
  this.consume(s,now)
  if(this.bound)permits.delete(this.bound)
  this.mode='idle';this.orders=[];this.selected=null;this.last=reason;return true
 }
 choose(s,id){if(!this.planning||s!==this.bound||!targetFor(s,id))return false;this.selected=id;return true}
 cycle(s){
  if(!this.planning||s!==this.bound)return false
  const a=targets(s);if(!a.length)return false
  const i=a.findIndex(o=>o.id===this.selected);return this.choose(s,a[(i+1)%a.length].id)
 }
 add(s,kind){
  if(!this.planning||s!==this.bound||!this.canAdd(s,kind))return false
  const q={kind,targetId:this.selected,serial:++this.serial},r=resolveAction(s,q)
  if(!r.ok){this.last=r.reason;return false}
  this.orders.push({...q,label:targetLabel(r.target)});this.last='';return true
 }
 canAdd(s,kind){return this.planning&&s===this.bound&&this.orders.length<limit(s)&&(!this.orders.some(o=>o.kind===kind)||kind==='catch'&&skill(s,'pair')&&this.orders.filter(o=>o.kind===kind).length===1&&!this.orders.some(o=>o.targetId===this.selected))&&resolveAction(s,{kind,targetId:this.selected}).ok}
 commit(s,now){
  if(!this.planning||s!==this.bound)return false
  this.consume(s,now)
  if(!canPlan(s)||this.charge(s)<=0){this.cancel(s,now,'Запас исчерпан · план отменён');return false}
  const cost=labConfig.order*this.orders.length
  if(!this.orders.length||this.charge(s)<cost){this.last='Не хватает запаса для исполнения';return false}
  s.tacticalLab.reserve=clamp(this.charge(s)-cost)
  s.planAfter=s.t+2.6;this.mode='execute';this.last='';this.blend=.21;return true
 }
 frame(s,simDt,now,cometAim,reaction){
  if(this.busy&&(s!==this.bound||!canPlan(s)))this.cancel(this.bound,now,'Режим недоступен · план отменён')
  if(this.planning){
   // Charge is real elapsed time, not the capped simulation catch-up time.
   const used=this.consume(s,now)
   if(this.charge(s)<=0)this.cancel(s,now,'Запас исчерпан · план отменён')
   return simDt-Math.min(simDt,used)*labConfig.slow
  }
  if(this.blend>0){
   const f=Math.min(1,this.blend/.21)
   this.blend-=simDt
   return simDt*(1-.82*f*f)
  }
  if(this.executing)return simDt
  const d=reactionTime(s,cometAim,simDt,reaction)
  if(canPlan(s)&&!cometAim&&d===simDt)s.tacticalLab.reserve=clamp(this.charge(s)+simDt*labConfig.recharge)
  return d
 }
 take(s){
  if(!this.executing||s!==this.bound||!canPlan(s))return null
  const q=this.orders.shift()
  if(!q){this.mode='idle';return null}
  const command={kind:q.kind,targetId:q.targetId,serial:q.serial};permits.set(s,command);return command
 }
 afterStep(s,cmd){
  if(!cmd)return
  permits.delete(s)
  const r=s.events.find(e=>e.type==='tacticalResult'&&e.serial===cmd.serial)
  this.last=r?.ok?actionLabels[cmd.kind]+' · выполнено':r?.reason||'Действие отменено'
  if(r?.ok&&cmd.kind==='pulse')this.effect={id:cmd.targetId,until:r.until}

  if(!this.orders.length){this.mode='idle';this.selected=null}
 }
}
