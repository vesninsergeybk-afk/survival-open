import {hasPerk as perk} from './mastery.mjs'
import {initProgress,retoolReason} from './progress.mjs'
export const links=[
 ['spill',0,6,'Солнечный ветер','Поразите врага «Кометой». Если за 6 с его коснутся дроны, электрический разряд перескочит на три соседние цели.'],
 ['net',7,6,'Гончие','Дроны ставят метку на 5 с. Первая ракета по метке выключает ловушки и ПРО незащищённых изоляцией соседей в радиусе 245 м.'],
 ['sling',3,4,'Выстрел с разворота','В течение 2 с после рывка попадите рельсой. Корабль заберёт до 14 ед. щита. Один раз за рывок.'],
 ['quench',1,5,'Подрыв','Надрежьте скалу резаком. В течение 12 с накройте её осадным выстрелом. Даже одного надреза хватит для обвала.'],
 ['fork',4,2,'Дуга','Попадите из рельсы рядом с турелью. От неё разряд перескочит на другого врага в пределах 320 м. Раз в 2 с.'],
 ['wake',3,7,'Тепловой след','Отразите ракету и за 4 с совершите рывок. Две ловушки уйдут в стороны, даже если автомат перезаряжается.'],
 ['glass',0,1,'Закалка','Накройте жилу «Кометой». За 9 с доберитесь до неё и включите резак. Добыча мгновенная, щит получит до 28 ед.'],
 ['cross',7,2,'Второй фронт','Отойдите от турели на 70 м. Она выпустит половину залпа по видимым целям до 620 м. Пуски выдают её позицию.'],
 ['breach',4,6,'Под обшивку','Отметьте врага рельсой. За 6 с направьте на него Рой или звено. Дроны вскроют броню и заглушат ПРО на 4 с, если нет изоляции.'],
 ['siege',5,2,'Глухой гром','При выстреле из осадного орудия турели подавят ПРО врагов в радиусе 215 м на 2 с. Держите их у линии огня.']
]
const registry=new Map(links.map(a=>[a[0],a]))
export function ready(s,id){
 const a=registry.get(id)
 return !!(a&&s.armed&&s.mods[a[1]]?.length&&s.mods[a[2]]?.length)
}
export const linked=(s,id)=> (s.training?.link===id||perk(s,'rearm')&&s.training?.secondary===id)&&ready(s,id)
export function connect(s,id){
 if(!ready(s,id)||linked(s,id)||retoolReason(s)||s.wingEnd>s.t||s.counterShot)return false
 const t=initProgress(s)
 if(perk(s,'rearm'))t.secondary=t.link
 t.link=id;s.saveId++;return true
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const online=(s,b)=>b.hp>0&&!(b.mutedUntil>s.t)
export function trail(s,api){
 if(linked(s,'sling'))s.sling=s.t+2
 if(!(s.wakeUntil>s.t)||!linked(s,'wake'))return
 s.wakeUntil=0
 const p=s.p
 for(const j of [-1,1])s.decoys.push({id:++s.projectileId,enemy:false,x:p.x,y:p.y,z:p.z,vx:-j*191*Math.sin(p.dir),vy:j*191*Math.cos(p.dir),vz:42,born:s.t,life:1.26,trail:[]})
 api.fx(s,'decoy',p,'#ffb439',0)
 api.say(s,'Тепловой след · две ловушки',1.2)
}
export function linkHit(s,a,by,api){
 if(by==='rail'&&s.sling> s.t&&linked(s,'sling')&&!(s.suppressed>s.t)){
  s.sling=0;s.p.shield=Math.min(s.maxShield,s.p.shield+14)
  api.fx(s,'shield',s.p,'#3cf3e0',3);api.say(s,'Выстрел с разворота · щит заряжен',1.26)
 }
 if(by==='comet'&&linked(s,'spill'))a.corona=s.t+6
 if(by==='nano'&&a.corona>s.t&&linked(s,'spill')){
  a.corona=0
  const next=s.ships.filter(b=>b!==a&&b.hp>0&&!b.roost&&!b.caught&&!b.port&&dist(b,a)<250&&api.visible(s,a,b)&&!api.shelf(s,a,b)&&!api.occluded(s,a,b)).sort((u,v)=>dist(u,a)-dist(v,a)).slice(0,3)
  for(const b of next){
   s.links.push({x:a.x,y:a.y,z:a.z,x2:b.x,y2:b.y,z2:b.z,life:.32,col:'#fbd688'})
   api.damage(s,b,39,'arc',a)
  }
  if(next.length)api.say(s,'Солнечный ветер · разряд по группе',1.55)
 }
 if(by==='nano'&&linked(s,'net')&&!(a.netSpent>s.t))a.hound=s.t+5
 if(by==='rocket'&&a.hound>s.t&&linked(s,'net')){
  a.hound=0;a.netSpent=s.t+6
  for(const b of s.ships)if(!b.port&&!b.insulated&&b.hp>0&&dist(b,a)<245&&api.visible(s,a,b)){
   b.jammed=Math.max(b.jammed||0,s.t+2.68);b.flareAt=Math.max(b.flareAt||0,s.t+2.68)
  }
  api.fx(s,'pulse',a,'#ffb964',6);api.say(s,'Гончие · ПРО в группе подавлена',1.7)
 }
 if(by==='rail'&&linked(s,'breach'))a.droneMark=s.t+6
 if(by==='nano'&&a.droneMark>s.t&&linked(s,'breach')&&!a.insulated){
  a.droneMark=0;a.cracked=true;a.jammed=s.t+4
  api.fx(s,'pulse',a,'#56e7cd',4);api.say(s,'Рой вскрыл броню · ПРО отключена',1.4)
 }
 if(by!=='rail'||s.forkAt>s.t||!linked(s,'fork'))return
 for(const pod of s.pods){
  if(!online(s,pod)||dist(a,pod)>320||api.occluded(s,a,pod)||api.shelf(s,a,pod))continue
  let next,best=320
  for(const other of s.ships){
   if(other===a||other.hp<=0||other.roost||other.port||other.caught||other.retired)continue
   const d=dist(other,pod)
   if(d<best&&!api.occluded(s,pod,other)&&!api.shelf(s,pod,other)){best=d;next=other}
  }
  if(!next)continue
  s.forkAt=s.t+2
  for(const b of [a,next])s.links.push({x:pod.x,y:pod.y,z:pod.z,x2:b.x,y2:b.y,z2:b.z,life:.27,col:'#9bffef'})
  api.damage(s,next,27,'relay',pod)
  return
 }
}
