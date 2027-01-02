import {initProgress,retoolReason} from './progress.mjs'
const {min,max,hypot}=Math
export const catalogue=[
 [
 ['Срыв захвата','«Комета» сбивает прицел и прерывает подготовку выстрела у поражённых машин.'],
 ['Магнитный след','В течение 5 с ракеты охотятся за отмеченной целью, игнорируя её ловушки.'],
 ['Вакуум','Взрыв на мгновение стягивает к центру лёгкие машины. Подведите Рой или откройте огонь.'],
 ['Горячее ядро','Если до взрыва у цели уже были подавлены системы, её соседи теряют связь и ПРО на 2 с.']
 ],[
 ['Шурф','При каждом надрезе скалы ударная волна сбивает прицел наземных врагов у её подножия.'],
 ['Сборщик','Резак вытягивает обломки и сплав с расстояния до 420 м во время работы.'],
 ['Накопитель','Добыча жилы или обвал сразу заряжает импульс и даёт 2 с тактического времени.'],
 ['Штольня','После обвала у подножия остаётся ремонтная площадка на 18 с. Подлетите низко, когда стихнет огонь.']
 ],[
 ['Телеметрия','Турель отмечает врага на 4 с. Попадание рельсой по метке выключает двигатель на 1,3 с.'],
 ['Эстафета','Если обе турели бьют одну цель, вторая выпускает электрический разряд по соседу.'],
 ['Ложная цель','При установке турели две ближайшие ракеты уходят за выпущенными приманками.'],
 ['Полевой цех','Отмеченная турелью цель уничтожена вручную — обе установки чинятся на 35 ед. и выходят из перезарядки.']
 ],[
 ['Перемычка','При пробитии щита высвобождается импульс. Лёгкие машины в пределах 175 м на секунду теряют управление. Раз в 9 с.'],
 ['Аварийный сброс','При серьёзном повреждении рывок выбрасывает две ловушки, даже если автомат занят.'],
 ['Дублёр','Повреждение двигателя сохраняет симметрию тяги, перегрев орудий больше не замедляет заряд.'],
 ['Запасной контур','Пока корпус повреждён, уничтожение врага вручную возвращает 9 прочности. Раз в 3 с.']
 ],[
 ['Клин','Выстрел в борт или корму вскрывает лобовую броню шагохода для следующих попаданий.'],
 ['Проводник','Попадание по подавленной цели переносит помеху на ближайшую машину в 240 м.'],
 ['Блокировка','Рельса прерывает подготовку залпа у противника. Выстрелите, когда увидите линию прицела.'],
 ['Сквозной разряд','Пробейте двоих одним выстрелом. «Комета» зарядится сразу. Раз в 8 с.']
 ],[
 ['Подкоп','Осадный снаряд на поверхности разрушает породу в зоне взрыва.'],
 ['Тишина','После осадного выстрела дозор 5 с не может передать координаты для удара.'],
 ['Заслон','В месте попадания на 2 с остаётся завеса. Она сбивает до трёх управляемых ракет.'],
 ['Плацдарм','Уничтожьте противника осадой. В точке попадания Рой получает до 4 с дополнительного времени при следующем входе в зону.']
 ],[
 ['Подрез','Первый укус сбивает захват и лишает лёгкую цель возможности уйти в манёвр на секунду.'],
 ['Поглощение','За уничтожение врага Рой возвращает 0,7 с полёта, до 4,2 с за превращение.'],
 ['Осколки','При гибели врага дроны бросаются на ближайшую видимую цель и наносят 29 урона.'],
 ['Гроздь','Три победы Роя за 5 с заряжают «Комету» и возвращают до 16 ед. щита.']
 ],[
 ['По следу','Попадание ракеты в подавленную цель срывает её манёвр и прицел.'],
 ['Разводка','Распределите залп между пятью целями. Сосредоточьте огонь направленным импульсом.'],
 ['Захват','По выбранной неповреждённой цели залп идёт плотной группой. По раненой — обычным веером.'],
 ['Рикошет','После уничтожения основной цели оставшиеся в полёте ракеты могут один раз перенавестись на видимую цель в 330 м.']
 ]]
export const prices=[4,6,6,8]
export const installed=(s,j)=>s.training?.advanced?.[j]||[]
export const has=(s,j,n=0)=>!!s.mods?.[j]?.includes(3)&&installed(s,j).includes(n)
export function reason(s,j,n,removing=false){
 if(!s.armed||s.mode!=='play'||!catalogue[j]?.[n])return 'Недоступно'
 if(!s.mods[j]?.includes(3))return 'Сначала пройдите I–III'
 const a=installed(s,j)
 if(removing)return a.at(-1)!==n?'Сначала снимите верхнюю ступень':retoolReason(s)
 if(a.includes(n))return 'Изучено'
 if((n===1||n===2)&&a.includes(3-n))return retoolReason(s)
 if(n&&a.length===0)return 'Сначала ступень IV'
 if(n===3&&a.length<2)return 'Выберите вариант V'
 return s.insight<1?'Нужно 1 очко':s.ore<prices[n]?'Нужно ещё сплава · '+(prices[n]-s.ore):''
}
export function install(s,j,n,remove=false){
 if(reason(s,j,n,remove))return false
 const a=((initProgress(s).advanced??={})[j]??=[])
 if(remove){a.pop();s.ore+=prices[n];s.insight++}
 else if(n===1&&a.includes(2)||n===2&&a.includes(1))a[1]=n
 else{a.push(n);s.ore-=prices[n];s.insight--}
 s.saveId++
 return true
}
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
function interrupt(a,t,span=1){
 if(a.insulated||a.port||a.type==='core'||a.type==='carrier')return
 a.lock=null;a.fire=max(a.fire||0,t+span);a.evade=0
}
function nearest(s,o,r,api,eligible=()=>true){
 let b=null
 for(const a of s.ships){
  if(a===o||a.hp<=0||a.roost||a.caught||a.retired||a.port||!eligible(a))continue
  const d=dist(o,a)
  if(d<r&&api.visible(s,o,a)&&!api.occluded(s,o,a)&&!api.shelf(s,o,a)){b=a;r=d}
 }
 return b
}
export function masteryHit(s,a,by,src,api){
 const t=s.t
 if(!s.training?.advanced)return
 if(by==='comet'&&has(s,0)){
  interrupt(a,t)
  if(has(s,0,1))a.magnetic=t+5
  if(has(s,0,2)&&!a.heavy&&['scout','flank','guard','bird','jammer'].includes(a.type)){
   const k=395/max(58,dist(a,src))
   a.vx=(src.x-a.x)*k;a.vy=(src.y-a.y)*k;a.recover=t+.34
  }
  if(has(s,0,3)&&a.jammed>t&&!a.insulated){
   for(const b of s.ships)if(!b.insulated&&!b.port&&b!==a&&b.hp>0&&dist(b,a)<183&&api.visible(s,a,b))b.jammed=max(b.jammed||0,t+2)
   api.fx(s,'pulse',a,'#75e4ff',4)
  }
 }
 if(by==='turret'&&has(s,2)){
  if(a.telemetry>t&&a.station!==src.born&&has(s,2,1)&&!(s.relayTime>t)){
   const b=nearest(s,a,213,api)
   if(b){api.damage(s,b,24,'arc',a);s.relayTime=t+1.63;api.fx(s,'pulse',b,'#72ffc7',2)}
  }
  a.station=src.born;a.telemetry=t+4
 }
 if(by==='rail'){
  if(a.telemetry>t&&has(s,2)&&!a.insulated){a.stun=max(a.stun||0,t+1.3);a.telemetry=t+.06}
  if(!has(s,4))return
  if(a.heavy&&Math.cos(Math.atan2(src.y-a.y,src.x-a.x)-(a.heading??a.dir))<=.5)a.cracked=true
  if(has(s,4,1)&&a.jammed>t){
   const b=nearest(s,a,240,api,o=>!o.insulated&&!(o.jammed>t))
   if(b){b.jammed=t+2.7;api.fx(s,'pulse',b,'#74fff0',2)}
  }
  if(has(s,4,2)&&a.lock)interrupt(a,t,1.52)
  if(has(s,4,3)){
   if(s.railTick===t&&s.railEnemy!==a.id&&!(s.railAgain>t)){
    s.nextComet=t;s.railAgain=t+8;api.say(s,'Сквозной разряд · «Комета» готова',1.4)
   }
   s.railTick=t;s.railEnemy=a.id
  }
 }
 if(by==='nano'&&has(s,6)&&!(a.bitLock>t)){
  interrupt(a,t);a.evadeReady=max(a.evadeReady||0,t+1);a.bitLock=t+4
 }
 if(by==='rocket'&&has(s,7)&&a.jammed>t)interrupt(a,t,1.26)
}
export function masteryKill(s,a,by,api){
 if(!s.training?.advanced)return
 const t=s.t,h=s.hive
 if(['rail','rocket','comet','nano'].includes(by)){
  if(has(s,2,3)&&a.telemetry>t)for(const p of s.pods)if(p.hp>0){p.hp=min(143,p.hp+35);p.fire=t}
  if(has(s,3,3)&&s.hullFault&&!(s.spliceAt>t)){s.p.hp=min(s.maxHp,s.p.hp+9);s.spliceAt=t+3;api.fx(s,'shield',s.p,'#81ffc3',4)}
 }
 if(by==='rocket'&&has(s,7,3)){
  const b=nearest(s,a,330,api)
  if(b)for(const m of s.missiles)if(!m.enemy&&!m.bait&&!m.fly&&!m.miss&&m.to===a.id&&!m.retargeted&&m.age>=0){
   m.retargeted=true;m.to=b.id;m.fly=false
  }
 }
 if(by!=='nano'||!has(s,6))return
 if(has(s,6,1)&&h.left>0){
  if(h.feedStart!==h.born){h.feedStart=h.born;h.fed=0}
  const k=min(.7,max(0,4.2-(h.fed||0)));h.left+=k;h.fed=(h.fed||0)+k
 }
 if(has(s,6,2)){
  const b=nearest(s,a,219,api)
  if(b){api.damage(s,b,29,'shard',a);api.fx(s,'digest',b,'#7bf3ff',5)}
 }
 if(has(s,6,3)){
  const kills=s.nanoKills=(s.nanoKills||[]).filter(q=>t-q<=5)
  kills.push(t)
  if(kills.length>=3){
   s.nanoKills=[];s.nextComet=t
   if(!(s.suppressed>t))s.p.shield=min(s.maxShield,s.p.shield+16)
   api.say(s,'Гроздь · «Комета» готова',1.65)
  }
 }
}
export function area(s,o,r,type,duration,api){
 const a=s.zonesFX??=[]
 a.push({x:o.x,y:o.y,r,type,end:s.t+duration,charge:3})
 if(a.length>9)a.shift()
 api.fx(s,'pulse',o,'#72ffc7',4)
}
export function zoneStep(s,dt,api){
 if(!s.zonesFX?.length)return
 const p=s.p,t=s.t
 let healed=false
 s.zonesFX=s.zonesFX.filter(a=>{
  if(t>a.end)return false
  if(a.type==='repair'&&has(s,1,3)&&!healed&&p.z<84&&t-s.lastHit>2&&dist(p,a)<a.r){
   healed=true;p.hp=min(s.maxHp,p.hp+11*dt)
  }
  if(a.type==='cover'&&has(s,5,2)){
   for(const m of s.missiles)if(m.enemy&&!m.miss&&!m.mark&&dist(m,a)<a.r){
    m.miss=true;api.fx(s,'parry',m)
    if(!--a.charge)return false
   }
  }
  if(a.type==='nest'&&has(s,5,3)&&s.hive.left>0&&dist(p,a)<a.r){
   s.hive.left+=4;api.say(s,'Плацдарм · Рой +4 с',1.6);return false
  }
  return true
 })
}
