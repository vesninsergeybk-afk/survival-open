import {series,approachWarning,spareReturn} from './salvo.mjs'

// Real seconds. Switching the sight off and on cannot renew the reserve.
// A fixed simulation step still advances everything, including enemy weapons.
export function flightTime(s,aiming,seconds){
 const reserve=s.focus??1.1
 const used=aiming?Math.min(seconds,reserve):0
 s.focus=aiming?Math.max(0,reserve-used):Math.min(1.1,reserve+seconds*.25)
 return seconds-used*.64
}

// Count down in wall time. Real-time reaction aid does not borrow
// Comet's aiming reserve and cannot be extended by opening the map.
export const returnWindow=1.65
export function reactionTime(s,aiming,seconds,tapped=false){
 const step=flightTime(s,aiming,seconds)
 const p=s.p,t=s.t
 if(aiming||tapped||s.catchId!=null||s.grip||s.hive.left>0||!s.fixed||s.entryScene||s.ending||s.pulseUntil>t||s.pulseAt>t&&!spareReturn(s)){
  s.slowReturn=0
  return step
 }
 let threat,eta=1.18
 for(const a of s.missiles){
  if(!a.enemy||a.mark||a.bait||a.miss||a.kind==='hammer')continue
  const dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy,a.z-p.z)
  if(a.age>.02&&dx*a.vx+dy*a.vy<=0)continue
  if(!s.ships.some(b=>b.id===a.src&&b.hp>0&&!b.caught))continue
  // Give automatic countermeasures first refusal when flying away.
  if(!(p.flareAt>t)&&!s.hive.stand&&Math.hypot(p.vx,p.vy)>=55&&Math.cos(p.dir-Math.atan2(dy,dx))>=.65&&d>400)continue
  const q=d/series[a.kind].speed
  if(q<eta){eta=q;threat=a}
 }
 if(!threat){s.slowReturn=0;return step}
 const key=threat.src+'/'+(threat.serial??threat.id)
 if(!s.slowReturn&&s.lastResponse!==key&&!(s.responseAt>t)){
  s.slowReturn=returnWindow;s.lastResponse=key;s.responseAt=t+2.35
 }
 const use=Math.min(seconds,s.slowReturn||0)
 s.slowReturn=Math.max(0,(s.slowReturn||0)-use)
 return step-.69*use
}
const causes={
 ancient:['Разряд Колосса','Уходите из красного сектора или смените высоту. Справа в ущелье находится шина защиты.'],
 rock:['Обломок уступа','Наберите высоту над обвалом или уйдите рывком за край осыпи.'],
 vent:['Выброс из недр','Над свежим разломом поднимитесь выше, пока выброс не стихнет.'],
 wreck:['Падение корабля','Покиньте траекторию падения или наберите высоту.'],
 claw:['Клешни шагохода','При появлении оранжевого сектора сделайте рывок поперёк него или наберите высоту.'],
 hive:['Ракеты шагохода','Наберите высоту до пуска или ударьте «Кометой» по шагоходу, пока он целится.'],
 orbital:['Свой орбитальный удар','Покиньте голубой круг или наберите высоту до удара.'],
 fire:['Пожар','Наберите высоту или облетите очаг пожара.'],
 acid:['Кислота','Уходите из зелёного круга. Пролетите низко над водой, чтобы смыть кислоту.'],
 hammer:['Осадный удар','Смотрите на красный круг. Покиньте его рывком. Ловушки и турель этот снаряд не остановят.'],
 spire:['Ракеты ПВО','Снижайтесь, пока ПВО целится. Если ракеты уже в воздухе, используйте импульс.'],
 dart:['Ракеты дозора','Летите от ракет для сброса ловушек. Если они перезаряжаются, включите импульс.'],
 strike:['Удар по радиомаяку','Выйдите из круга, смените высоту или включите импульс в зоне подсветки.'],
 powder:['Взрыв склада','Держите дистанцию, когда открываете огонь по взрывоопасным грузам.'],
 bird:['Атака стаи','Сместитесь поперёк полёта стаи. Ударьте «Кометой», когда птицы пикируют на корабль.'],
 grip:['Захват Пожирателя','При захвате удерживайте резак. Уходите на высоту, пока щупальца тянутся к вам.'],
 walker:['Огонь шагохода','Смените курс, когда покажется пунктир. После ремонта можно набрать высоту.'],
 gun:['Наземная батарея','Зайдите сбоку или пролетите над огнём на верхнем эшелоне.'],
 aa:['Воздушный перехватчик','Смените курс после захвата. На малой высоте перехватчики ведут огонь из пушек.'],
 pilot:['Огонь дозора','Смените курс, когда увидите пунктир. Не давайте патрулю зайти с двух сторон.'],
 nest:['Разряд гнезда','Снимитесь с опор и выйдите из зоны удара.'],
 nanite:['Атака нанитов','Оторвитесь от скопления нанитов или включите Рой.']
}
export function cause(s){
 return causes[s.hitLog?.kind]||['Повреждение корпуса',s.fixed?'Меняйте курс между залпами. Вне огня щит начнёт восстанавливаться через 6,5 с.':'Сначала доберитесь до ремонтного дока.']
}
export function defences(s){
 return 'Сбито '+Math.max(0,(s.intercepts||0)-(s.returns||0))+'  ·  Отражено '+(s.returns||0)+'  ·  Ушло на ловушки '+(s.lures||0)
}
export function alertState(s){
 const t=s.t,p=s.p
 const active=s.missiles.filter(m=>m.enemy&&!m.miss&&!m.bait)
 const distance=m=>Math.hypot(m.x-p.x,m.y-p.y)
 const nearest=active.reduce((a,b)=>a&&distance(a)<distance(b)?a:b,null)
 const waiting=s.salvos.filter(m=>m.enemy)
 let lock,claw
 for(const a of s.ships){
  if(!a.lock||a.hp<=0)continue
  if(a.lock.claw)claw=true
  if(a.lock.rocket&&(!lock||a.lock.end<lock.end))lock=a.lock
 }
 const kind=nearest?.kind||waiting[0]?.kind||lock?.rocket
 const serial=nearest?.serial??waiting[0]?.serial
 const n=serial==null?series[kind]?.n:active.concat(waiting).filter(m=>m.serial===serial).length
 const warn=approachWarning(s),queued=s.catchId!=null
 const reverse=!!warn&&!queued
 const danger=kind==='spire'?'ПВО':kind==='hive'?'Шагоход':'Ракеты'
 const flee=s.fixed&&!(p.flareAt>t)&&!s.hive.stand&&!s.grip
 const response=s.pulseUntil>t?'Импульс активен':reverse?'Отразите импульсом':flee?(Math.hypot(p.vx,p.vy)<55?'Разгонитесь от ракет':'Держите ракеты за кормой'):s.pulseAt<=t?'Импульс':s.dashAt<=t?'Рывок':'За укрытие'
 const cue=queued?'Перехват готов · Ещё раз для ручного пуска':reverse?(spareReturn(s)?'Ручной перехват · Одна ракета':s.slowReturn>0?'Нажмите «Отразить»':'Захват · Нажмите «Отразить»'):claw?'Клешни · Рывок в сторону':kind==='hammer'?'Обстрел · Выйдите из круга':
   !kind?'':s.hive.rig?'Захват · Снимайтесь с опор':serial==null?'Захват · '+danger+' × '+n:danger+' × '+n+' · '+response
 const feedback=s.singleReturn>t-.97?'Ручной перехват · ракета возвращена':s.returnAt>t-.97?'Ракета отражена':s.stoppedAt>t-.72?s.stoppedBy+' · Перехват':s.luredAt>t-.72?'Ракета ушла на ловушку':s.plateAt>t-1?'Броня · Зайдите сбоку':''
 return {cue,feedback,reverse,queued,urgent:!!(claw||nearest||warn||queued)}
}
