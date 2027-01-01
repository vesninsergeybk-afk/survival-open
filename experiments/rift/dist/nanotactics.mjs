// Experimental, fictional game controls. No campaign unlock or balance change.
import {flightTime} from './combat-ui.mjs'
import {profile,comet,rackRange,fireRackAt} from './salvo.mjs'
export const labConfig=Object.freeze({version:1,reserve:8,entry:.45,order:.45,recharge:.25,slow:.64,maxOrders:2,range:550,stun:1.25})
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
export const canPlan=s=>isLab(s)&&s.mode==='play'&&s.fixed&&s.armed&&!s.mission&&!s.entryScene&&!s.ending&&!s.grip&&!s.hive?.rig&&!s.hive?.stand&&!s.hive?.left&&['quiet','done'].includes(s.hive?.stage)&&s.carrying<0
const labels={guard:'Дозор',flank:'Маневренный дозор',gun:'Батарея',walker:'Шагоход',scout:'Разведчик',interceptor:'Перехватчик',jammer:'Связной'}
export const targetLabel=a=>labels[a?.type]||'Цель'
export const actionLabels=Object.freeze({pulse:'Импульс',comet:'Комета',rack:'Ракеты'})
// Only ordinary, living actors. A story part or locked plot shield is never
// a tactical target, even if a future mission has the same actor ID.
export function eligible(s,a){
 return !!(a&&Number.isSafeInteger(a.id)&&a.id>0&&finite(a.hp)&&a.hp>0&&finite(a.x)&&finite(a.y)&&finite(a.z)&&!a.roost&&!a.caught&&!a.retired&&!a.port&&!a.relay&&!a.escort&&!a.weak&&!a.method&&Object.hasOwn(labels,a.type)&&D(a,s.p)<=labConfig.range)
}
export function targetFor(s,id){return Number.isSafeInteger(id)?s.ships.find(a=>a.id===id&&eligible(s,a)):undefined}
export function targets(s){return canPlan(s)?s.ships.filter(a=>eligible(s,a)).sort((a,b)=>D(a,s.p)-D(b,s.p)||a.id-b.id):[]}
// All adapters use a current actor ID or fail, not a stale coordinate or
// nearest-neighbor fallback. Swarm/intercept/maneuver need a separate design.
export function resolveAction(s,command){
 if(!canPlan(s))return {ok:false,reason:'Сейчас режим недоступен'}
 if(!command||!Object.hasOwn(actionLabels,command.kind))return {ok:false,reason:'Команда недоступна'}
 const a=targetFor(s,command.targetId)
 if(!a)return {ok:false,reason:'Цель недоступна'}
 if(command.kind==='comet'){
  const b=profile(s,a)
  if(!b.inRange)return {ok:false,reason:'Цель вне дальности «Кометы»'}
  if(!b.ready)return {ok:false,reason:'«Комета» перезаряжается'}
 }
 if(command.kind==='rack'&&(!s.rack||s.nextRack>s.t||D(a,s.p)>rackRange(s)))return {ok:false,reason:!s.rack?'Ракеты не установлены':'Ракеты не готовы'}
 return {ok:true,target:a}
}
const permits=new WeakMap()
export const futureAdapters=Object.freeze({swarm:'Группа и цель по ID; форму и ограничения проверяет swarm/wings',intercept:'Точный ID источника и приближающейся угрозы; проверяет salvo',maneuver:'Явное игровое направление; исполняет pilot'})
// Called from the authoritative fixed step at the normal action boundary.
// This does not expose a shield, damage an actor, mint a reward, or grant a skill.
export function executeTactical(s,command,api){
 const permitted=permits.get(s)===command
 if(permitted)permits.delete(s)
 const r=permitted?resolveAction(s,command):{ok:false,reason:'Устаревшая команда'}
 let ok=r.ok,reason=r.reason
 if(ok){
  const a=r.target
  if(command.kind==='pulse'){
   a.stun=Math.max(a.stun||0,s.t+labConfig.stun)
   a.muted=Math.max(a.muted||0,s.t+labConfig.stun)
   api.fx(s,'pulse',a,'#79f4ff',0)
   api.say(s,targetLabel(a)+' · подавление',1.8)
  }else if(command.kind==='comet'){
   const before=s.manual
   comet(s,{x:a.x,y:a.y},api)
   ok=s.manual!==before;reason=ok?undefined:'«Комета» не запущена'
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
 bind(s){if(this.bound)permits.delete(this.bound);this.mode='idle';this.orders=[];this.selected=null;this.last='';this.bound=s;this.anchor=0;this.effect=null}
 get busy(){return this.mode!=='idle'}
 get planning(){return this.mode==='plan'}
 get executing(){return this.mode==='execute'}
 charge(s){return isLab(s)?s.tacticalLab.reserve:0}
 start(s,now){
  if(this.busy||s!==this.bound||!canPlan(s)||!finite(now)||this.charge(s)<=labConfig.entry)return false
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
  if(!this.planning||s!==this.bound||this.orders.length>=labConfig.maxOrders||this.orders.some(o=>o.kind===kind))return false
  const q={kind,targetId:this.selected,serial:++this.serial},r=resolveAction(s,q)
  if(!r.ok){this.last=r.reason;return false}
  this.orders.push({...q,label:targetLabel(r.target)});this.last='';return true
 }
 canAdd(s,kind){return this.planning&&s===this.bound&&this.orders.length<labConfig.maxOrders&&!this.orders.some(o=>o.kind===kind)&&resolveAction(s,{kind,targetId:this.selected}).ok}
 commit(s,now){
  if(!this.planning||s!==this.bound)return false
  this.consume(s,now)
  if(!canPlan(s)||this.charge(s)<=0){this.cancel(s,now,'Запас исчерпан · план отменён');return false}
  const cost=labConfig.order*this.orders.length
  if(!this.orders.length||this.charge(s)<cost){this.last='Не хватает запаса для исполнения';return false}
  s.tacticalLab.reserve=clamp(this.charge(s)-cost)
  this.mode='execute';this.last='';return true
 }
 frame(s,simDt,now,cometAim,reaction){
  if(this.busy&&(s!==this.bound||!canPlan(s)))this.cancel(this.bound,now,'Режим недоступен · план отменён')
  if(this.planning){
   // Charge is real elapsed time, not the capped simulation catch-up time.
   const used=this.consume(s,now)
   if(this.charge(s)<=0)this.cancel(s,now,'Запас исчерпан · план отменён')
   return simDt-Math.min(simDt,used)*labConfig.slow
  }
  if(this.executing)return simDt
  if(canPlan(s)&&!cometAim&&!reaction)s.tacticalLab.reserve=clamp(this.charge(s)+simDt*labConfig.recharge)
  // Exactly the previous Comet / mobile reaction combination, by itself.
  return flightTime(s,cometAim,simDt*(reaction?.76:1))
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
  if(!r?.ok){this.orders=[];this.mode='idle';this.selected=null;return}
  if(!this.orders.length){this.mode='idle';this.selected=null}
 }
}
