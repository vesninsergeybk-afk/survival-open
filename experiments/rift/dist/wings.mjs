import {has as pro,area} from './advanced.mjs'
import {impulse} from './geology.mjs'
import {linked as coupled} from './doctrine.mjs'
import {peaks as slopes} from './atlas.mjs'
import {hasPerk as perk} from './mastery.mjs'
import {startForm,enterForm,closeForm,feed,field,reformBonus} from './swarm.mjs'
import {earn} from './progress.mjs'
// The mind in the estuary. Flight, siege, swarming and the three breaches.
// No live references to ships in the save. Targets are resolved by ID each step.
import {initOrdnance,purge,comet,profile} from './salvo.mjs'
import {shore} from './atlas.mjs'
const {cos,sin,atan2,hypot,min,max,abs,PI,floor}=Math
const TAU=2*PI,sat=x=>min(1,max(0,x)),D=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const angle=(a,b)=>atan2(b.y-a.y,b.x-a.x)
export const iva={x:2410,y:-870,z:45,label:'Ива',r:97}
export const flip=o=>({...o,x:2*iva.x-o.x,z:177-o.z})
export const rings=[
 [-205,548,43],[-479,85,134],[-325,-412,43],[-132,-784,0]
].map(([x,y,z],i)=>({x:x+iva.x,y:y+iva.y,z,r:77,label:i===3?'Выберите высоту':z===43?'Нижняя нота':'Верхняя нота'}))
export function gate(s,j){
 const g=rings[j]
 if(j!==1&&j!==2)return g
 const phase=(s.t-s.hive.since)*.88+j*2
 return {...g,x:g.x+sin(phase)*143,y:g.y+cos(phase)*63}
}
export const gardens=[
 {x:1490,y:-2490,z:43,label:'Сад корней'},
 {x:3340,y:-2120,z:134,label:'Ледяной свод'},
 {x:1890,y:-446,z:134,label:'Певчая отмель'},
 {x:3310,y:145,z:43,label:'Тихая заводь'}
]
const voices=['Корни удержат стаю у разлома','Свод заморозит верхний эшелон','Отмель выманит охотников на ложную цель','Заводь отразит первый налёт']
const remembers=(h,n)=>h.voices?.includes(n)
export const secret={x:1200,y:302,z:43,label:'Потерянный голос'}
export const perch={x:2410,y:-1900,z:30,r:96,label:'Чаша'}
const extra=[
 ['Осада','Длинный ствол','Дальность 1540 м вместо 1220 м.','Шрапнель','Радиус удара 290 м вместо 208 м.','Затвор','Следующий залп через 1,25 с вместо 2,1 с.','Прорыв','При снятии с опор ударная волна отбрасывает врагов.'],
 ['Рой','Долгая память','Время в Рое растёт с 15 до 21 секунды.','Сфера','Поглощённый металл разворачивает поле перехвата.','Хищник','Цель примагничивается. Разбор ускоряется на 55%.','Возвращение','Ещё 4 секунды. При сборке лишняя масса чинит корпус и бьёт по кругу.'],
 ['Ракеты','Ловушки','5 ловушек вместо 2. Перезарядка 6,6 с вместо 11 с. Для сброса летите от ракет.','Кувалда','3 тяжёлые ракеты по 67 ед. Радиус 108 м. Хуже доворачивают.','Каскад','9 быстрых ракет по 26 ед. вместо 6. Против подвижных групп.','Второй ряд','Залп в две очереди. Ещё 2 тяжёлые ракеты или 3 лёгкие.']
]
export const branches=extra
export const busy=h=>['flight','lesson','gift'].includes(h?.stage)
export const scene=h=>['meet','gift'].includes(h?.stage)
export const nano=h=>h?.left>0
export const anchor=h=>h?.rig||h?.stand>0
export const need=(s,j,k)=>j===3&&k===3&&s.spent?'Перезапуск уже использован':j===5&&!s.siegeUnlocked?'Найдите опоры у жилы':j===6&&k===3&&!s.hive?.won?'Запечатайте три разлома':j===6&&k>0&&!s.hive?.eaten?'Поглотите цель':j===6&&!s.hive?.gift?'Закрыто':''
export function addWings(s){
 initOrdnance(s)
 while(s.mods.length<8)s.mods.push([])
 s.hive??={stage:'quiet',found:false,since:0,turn:0,marked:false,stand:0,rig:false,angle:0,rounds:[],volley:0,fly:[],mass:0,left:0,cool:0,eaten:0,trace:[],seals:0,rings:0,sparks:[],pursuit:0,serial:0,siegeKills:0}
 return s.hive
}
export function sideTarget(s){
 const h=s.hive
 if(!h)return
 if(h.stage==='lesson'&&h.echoes){
  const q=h.echoes
  if(q.carry!=null)return perch
  return gardens.filter((o,i)=>!q.saved.includes(i)&&!q.broken.includes(i)).sort((a,b)=>D(a,s.p)-D(b,s.p))[0]||perch
 }
 if(h.stage==='flight'){let g=gate(s,h.rings);return {...g,z:g.z||s.p.z}}
 if(h.stage==='lesson'){
  if(!h.rig)return perch
  if(h.fly.length){
   const f=h.fly.reduce((a,b)=>D(a,s.p)<D(b,s.p)?a:b)
   return {...f,label:'Стая'}
  }
  return h.mark?{...h.mark,label:'Скопление'}:perch
 }
 if(h.stage==='battle'&&h.marked&&h.nest){
  const n=h.nest
  if(n.open&&n.fed<n.need&&h.fly.length){
   const f=h.fly.reduce((a,b)=>D(a,s.p)<D(b,s.p)?a:b)
   return {...f,r:21,label:'Искры'}
  }
  return {...n,label:n.open?'Поглотить':'Пробить осадой'}
 }
 if(h.marked&&!h.won)return iva
}
export function sideGoal(s){
 const h=s.hive
 if(!h)return
 if(h.stage==='meet')return 'Память дельты'
 if(h.stage==='gift')return 'Последняя волна'
 if(h.stage==='flight'){
  const g=gate(s,h.rings)
  if(!g.z)return 'Низко — укрытие · Высоко — охота'
  return 'Пройдите кольцо на '+g.z+' м · '+(h.rings+1)+'/4'
 }
 if(h.stage==='lesson'&&h.echoes){
  const q=h.echoes,a=sideTarget(s)
  if(q.carry!=null)return 'Отнесите голос к чаше · '+(q.saved.length+1)+'/2'
  return a.label+' · '+a.z+' м · '+(q.saved.length+q.broken.length)+'/2'
 }
 if(h.stage==='lesson')return D(s.p,perch)>163&&!h.rig?'Летите к чаше':!h.rig?'Разверните орудие · Осада':'Разбейте стаю · '+min(h.siegeKills,30)+'/30'
 if(h.stage==='battle'&&h.marked&&D(s.p,iva)>1250)return 'Вернитесь в залив'
 if(h.stage==='battle'&&h.marked&&h.nest?.open&&h.nest.fed<h.nest.need&&!nano(h))return h.cool>0?'Бейте осадой, чтобы зарядить Рой':'Включите Рой рядом со стаей'
 if(h.stage==='battle'&&h.marked&&h.nest?.open&&h.nest.fed<h.nest.need)return 'Поглотите Роем искры · '+h.nest.fed+'/'+h.nest.need
 if(h.stage==='battle'&&h.marked&&h.nest&&!h.nest.open&&nano(h))return 'Соберите корабль · Включите осаду'
 if(h.stage==='battle'&&h.marked)return !h.nest?'Затишье · Восстановите щит':h.nest.open?
  nano(h)?'Окружите ядро Роем':h.cool>0?'Разбирайте стаю осадой':'Включите Рой у ядра':'Осадный залп по ядру · '+(h.seals+1)+'/3'
 if(h.marked&&!h.won)return 'Найдите источник сигнала'
}
export function omen(s){
 const h=s.hive
 if(!h||s.ending||s.entryScene)return ''
 if(h.stage==='flight'&&h.rings===3)return 'Низко — питание щита · Высоко — быстрый рост стаи'
 if(h.stage==='flight')return 'Справа — сплав за проход на другой высоте'
 if(h.stage==='lesson'&&h.echoes){
  const q=h.echoes
  if(h.rig)return 'Разбитый кристалл не поможет в битве за разломы'
  if(q.carry!=null)return q.grace>s.t?voices[q.carry]:'Алые нити крадут голос. Меняйте высоту.'
  return voices[gardens.indexOf(sideTarget(s))]||'Выберите голос'
 }
 if(h.stage==='lesson')return h.rig?'Нажмите «Залп», затем укажите точку':'Опоры раскроются на чаше'
 if(h.ghost&&h.ghost.age<1.6)return nano(h)?'Перехватите двойника на красной линии':'Двойник повторяет ваш полёт · Уходите с линии'
 if(h.stage==='battle'&&h.marked&&h.nest&&h.nest.open){
  if(nano(h)&&h.nest.fed<h.nest.need)return 'Отпустите огонь, чтобы расширить стаю'
  if(nano(h))return 'Подлетите вплотную · Огонь сжимает стаю'
  return h.cool>0?'Каждое попадание ускоряет заряд':'Орудие сложится само'
 }
 if(h.rig&&h.warning>s.t)return 'Запеленгованы · Перехватчики идут на орудие'
 if(h.rig)return 'Залп по точке · Для отхода дайте тягу'
 if(h.found&&!h.won&&h.stage==='quiet'&&D(s.p,iva)<370)return s.carrying>=0?'Сначала доставьте груз':!s.armed?'Нужна «Комета» из арсенала':'Над заливом слышен пульс'
 return ''
}
export function whisper(s,i,api){
 const h=s.hive
 if(h.stage!=='quiet')return
 if(!h.found&&D(s.p,iva)<468){
  h.found=true;api.fx(s,'radio',s.p);api.say(s,'Что-то в заливе повторяет ритм двигателя.',5)
  s.saveId++
 }
}
export function approach(s){
 const h=s.hive
 return h?.stage==='quiet'&&s.armed&&s.carrying<0&&D(s.p,iva)<203
}
function halt(s){
 purge(s)
 const h=s.hive
 h.rig=false;h.primed=false;h.stand=0;h.rounds=[];h.mark=null;h.trace=[]
 s.p.vx=s.p.vy=s.p.dash=0;s.progress=0;s.latch=false;s.operation=null;s.drill=null
 s.shots=[];s.strike=null;s.echo=null;s.links=[];s.grip=0
}
function stage(s,name){
 const h=s.hive
 h.stage=name;h.since=s.t
}
export function meet(s){
 halt(s);stage(s,'meet');s.hive.found=true
}
export function decide(s,action){
 const h=s.hive
 if(h.stage!=='meet')return
 h.manualRoute=false;h.marked=action==='enter'
 if(!h.marked){stage(s,'quiet');s.p.inv=3;return}
 h.back={x:s.p.x,y:s.p.y,dir:s.p.dir}
 h.echoes=null;h.echoRing=null;h.rings=0;h.siegeKills=0;h.route=[];h.fly=[];h.spawn=0
 Object.assign(s.p,{x:2410,y:-50,dir:-1.95,z:43,inv:1})
 s.lift=0;s.high=false
 stage(s,'flight');s.saveId++
}
export function withdraw(s){
 const h=s.hive
 if(!['flight','lesson'].includes(h.stage))return
 Object.assign(s.p,h.back,{z:43,inv:4});s.lift=0;s.high=false;halt(s)
 h.marked=false;h.fly=[];h.route=[];stage(s,'quiet');s.saveId++
}
export function sceneText(s){
 const h=s.hive,t=s.t-h.since
 if(h.stage==='meet')return t<6?'Я помню твоё падение. Я была травой под твоим кораблём.':'Всё, что ты видишь, — моя память. Помоги мне вспомнить, как летать.'
 if(h.stage==='gift'&&t>=3&&t<6.4&&h.voices?.length)return h.voices.map(i=>voices[i]).join('. ')+'.'
 if(h.stage==='gift')return t<5.8?'Теперь ты слышишь нас. Удержи тех, кто идёт из глубины.':'Поле исчезло. Под ним что-то движется.'
 return ''
}
export function sequence(s,i,dt,api){
 const h=s.hive,p=s.p,age=s.t-h.since
 if(h.stage==='meet'){
  if(i.decision)decide(s,i.decision)
  return true
 }
 if(h.stage==='gift'){
  if(age>8.5||i.skip){
   stage(s,'battle');h.gift=true;h.marked=true
   s.ore+=4;earn(s,2,'Ива');p.hp=s.maxHp;p.shield=s.maxShield;p.inv=4
   h.next=s.t+1+(h.remembered||0)*2;api.fx(s,'alert',p);api.say(s,'Осада вскроет оболочку. Рой поглотит ядро.',5);s.saveId++
  }
  return true
 }
 if(h.stage==='flight'){
  const g=gate(s,h.rings)
  // A moving current crosses the wings near the gate. The pilot still chooses altitude.
  const goal=D(p,g)<D(p,flip(g))?g:flip(g)
  const flow=sat((425-D(p,goal))/321)*sat(hypot(p.vx,p.vy)/140)
  const f=flow*dt*(g.z&&abs(p.z-goal.z)>40?124:69)
  p.vx+=f*sin(age*2.15+h.rings);p.vy+=f*.63*cos(age*1.4)
  if(!h.route.length||D(h.route.at(-1),p)>19){
   h.route.push({x:p.x,y:p.y,z:p.z});if(h.route.length>230)h.route.shift()
  }
  if((D(p,g)<101||D(p,flip(g))<101)&&(!g.z||D(p,g)<101&&abs(g.z-p.z)<26||D(p,flip(g))<101&&abs(flip(g).z-p.z)<26)){
   if(D(p,g)>=101&&g.z&&!((h.mirrorPaid||0)&(1<<h.rings))){h.mirrorPaid=(h.mirrorPaid||0)|(1<<h.rings);s.ore++;api.say(s,'Зеркальный проход · Сплав +1',2)}
   const passed=D(p,g)<101?g:flip(g)
   h.echoRing={x:passed.x,y:passed.y,z:p.z,t:s.t}
   api.fx(s,'shield',p);h.rings++
   if(h.rings===4){
    h.memory=p.z>88?'hunt':'shelter'
    s.siegeUnlocked=true;stage(s,'lesson');h.next=s.t+1;h.spawn=0;s.saveId++
    api.say(s,h.memory==='hunt'?'Охота · Рой быстрее растёт.':'Укрытие · Рой питает щит.',4)
   }
  }
 }
 return false
}
function hatch(s,origin,n,radius,slow,api){
 const h=s.hive
 for(let j=0;j<n;j++){
  const k=++h.serial,u=k*2.39996,r=radius*(.21+.79*Math.sqrt(j/n))
  h.fly.push({id:k,x:origin.x+r*cos(u),y:origin.y+r*sin(u),z:38+14*sin(k),vx:65*cos(u),vy:65*sin(u),hp:slow?22:38,kind:k%3,safe:s.t+.7,hit:0,slow})
 }
 api.fx(s,'lift',origin)
}
function makeNest(s,api){
 const h=s.hive,[x,y]=[[-625,-223],[323,-275],[-40,536]][h.seals]
 h.nest={x:iva.x+x,y:iva.y+y,z:52,r:64,hp:224+60*h.seals,open:false,fed:0,need:[0,8,16][h.seals]}
 if(remembers(h,3))h.nest.ward=true
 if(remembers(h,2)){
  h.decoy={x:h.nest.x-238*cos(s.p.dir),y:h.nest.y-238*sin(s.p.dir),z:73,until:s.t+6}
  api.fx(s,'lift',h.decoy)
 }
 if(h.seals===2)h.shadowAt=s.t+.6
 hatch(s,h.nest,36+h.seals*9,155,false,api)
 h.spawn=s.t+8;h.next=0;api.fx(s,'cannon',h.nest)
}
export function fall(s,a,ate,api){
 const h=s.hive
 a.hp=0;h.sparks.push({x:a.x,y:a.y,z:a.z,t:s.t,ate})
 if(ate){if(!(h.chew>s.t)){api.fx(s,'digest',a,'#57ffed',0,{angle:angle(a,s.p)});h.chew=s.t+.17}
  feed(s,1);if(h.nest?.open)h.nest.fed=min(h.nest.need,h.nest.fed+1)}
 else h.siegeKills++
 if(h.sparks.length>48)h.sparks.shift()
}
export function currents(t){
 return Array.from({length:6},(_,j)=>({x:2410+Math.cos(t*.56+j*1.047)*(415+56*Math.sin(t)),y:-1900+Math.sin(t*.56+j*1.047)*506,z:j%2?134:43}))
}
function waves(s,dt,api){
 const h=s.hive,p=s.p,t=s.t
 if(h.stage==='lesson'){
  if(h.siegeKills>=30){
   if(!h.echoes){
    halt(s);h.fly=[];h.echoes={saved:[],broken:[],carry:null}
    api.say(s,'Ива · В саду четыре голоса. Два из них откроют путь.',5);s.saveId++
   }
   const q=h.echoes
   if(q.saved.length+q.broken.length<2){
    if(!h.secretFound&&D(p,secret)<111&&p.z<75){h.secretFound=true;earn(s,1,'Потерянный голос');api.say(s,'Ива · Я вспомнила твоё имя. +1 очко',4);s.saveId++}
    if(q.carry==null){
     const idx=gardens.findIndex((a,i)=>!q.saved.includes(i)&&!q.broken.includes(i)&&D(a,p)<114&&abs(p.z-a.z)<31)
     if(idx!==-1){q.carry=idx;q.grace=t+1.6;api.fx(s,'shield',p);s.saveId++}
    }else if(D(p,perch)<148){
     q.saved.push(q.carry)
     const key=1<<q.carry
     if(!(h.voicePaid&key)){s.ore+=3;h.voicePaid=(h.voicePaid||0)|key}
     api.say(s,voices[q.carry],2.7);q.carry=null;api.fx(s,'dock',p);s.saveId++
    }else if(t>q.grace){
     for(const a of currents(t))if(D(a,p)<83&&abs(a.z-p.z)<37&&!p.dash){
      q.carry=null;api.fx(s,'nova',p);api.say(s,'Голос вернулся в сад. Пройдите над нитью или рывком.',3);break
     }
    }
    return
   }
   h.voices=q.saved.slice();h.remembered=q.saved.length;h.echoes=null;h.cool=0
   halt(s);h.fly=[];s.high=false;s.lift=0
   Object.assign(p,{x:iva.x-176,y:iva.y+108,z:43,dir:-.46})
   stage(s,'gift');api.fx(s,'dock',p);return
  }
  if(t>h.next&&h.fly.length<18){
   const q=h.spawn++%2?-1:1
   hatch(s,{x:perch.x+q*686,y:perch.y-(q>0?350:185)},21,157,true,api);h.next=t+3.1
  }
 }else if(h.stage==='battle'){
  if(D(p,iva)>1630){if(!h.returning)h.marked=false;h.ghost=null;return}
  h.returning=false
  if(!h.nest&&t>=h.next&&D(p,iva)<1250)makeNest(s,api)
  if(h.nest&&h.seals===2&&h.route.length){
   if(t>h.shadowAt){
    // Their charge is the path the pilot gave Iva, now aimed back at the pilot.
    const middle=h.route[floor(h.route.length/2)]
    h.ghost={age:0,path:h.route.filter((_,j)=>!(j%2)).map(o=>({x:p.x+(o.x-middle.x)*.71,y:p.y+(o.y-middle.y)*.71,z:65}))}
    h.shadowAt=t+4.35;api.fx(s,'alert',p)
   }
   if(h.ghost){
    const g=h.ghost
    g.age+=dt
    if(g.age>1.6){
     const idx=floor((g.age-1.6)*g.path.length/1.53)
     const q=g.path[idx]
     if(!q)h.ghost=null
     else{
      g.point=q
      if(D(q,p)<93&&!g.struck){
       g.struck=true
       if(nano(h)){feed(s,6);api.fx(s,'parry',p)}
       else{api.hurt(s,35,{cause:'nest'});api.fx(s,'nova',q)}
      }
     }
    }
   }
  }
  if(h.nest&&t>h.spawn&&h.fly.length<18){
   hatch(s,h.nest,22,90,false,api);h.spawn=t+9
  }
 }else return
 // Three streams coordinate around a moving lead point. The rear ranks bank
 // sideways, then overtake the leading arc. Repulsion prevents a single dot.
 const list=h.fly,lesson=h.stage==='lesson'
 for(let j=0;j<list.length;j++){
  let a=list[j];if(!a.hp)continue
  if(a.frost>t){a.z+=(131-a.z)*dt*3;continue}
  if(a.sacrifice||a.scatterUntil>t){a.x+=a.vx*dt;a.y+=a.vy*dt;continue}
  const d=D(a,p),u=a.kind*TAU/3+.88*t,swoop=sin(t*1.72+a.kind*2.09)>.16
  const r=lesson?max(244,d*.47):swoop?0:136
  const focus=!lesson&&a.kind===2&&h.decoy?.until>t?h.decoy:p
  const x=focus.x+(focus.vx||0)*.26+cos(u)*r,y=focus.y+(focus.vy||0)*.26+sin(u)*r
  let vx=x-a.x,vy=y-a.y,mag=hypot(vx,vy)||1
  // Skimmers stay low. A second squad guards the high approach.
  // Only the pursuit squad commits to the altitude it saw at the last dive.
  if(a.kind===2&&(a.diveAt??0)<=t){a.ceiling=s.high?132:43;a.diveAt=t+2.35}
  const ceiling=lesson?39:a.kind===0?43:a.kind===1?132:a.ceiling
  const speed=lesson?104:ceiling>90?202:162
  vx*=speed/mag;vy*=speed/mag
  for(let k=1;k<min(10,list.length);k++){
   const b=list[(j+k)%list.length],dx=a.x-b.x,dy=a.y-b.y,l=dx*dx+dy*dy
   if(abs(a.z-b.z)>42)continue
   if(l<1156){vx+=dx*1550/(l+14);vy+=dy*1550/(l+14)}
   else if(a.kind===b.kind&&l<180*180){vx+=(b.vx-a.vx)*.049-dx*.09;vy+=(b.vy-a.vy)*.049-dy*.09}
  }
  const lean=(a.vx*vy-a.vy*vx)/24000
  a.bank=(a.bank||0)+dt*5*(min(.88,max(-.88,lean))-(a.bank||0))
  const gust=lesson?0:.14+.08*(a.z/134)
  a.vx+=(vx+gust*(s.windX||0)-a.vx)*dt*3.1;a.vy+=(vy+gust*(s.windY||0)-a.vy)*dt*3.1
  a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=(ceiling+16*sin(a.id+t*5)-a.z)*dt*2
  if(!lesson&&d<39&&abs(p.z-a.z)<52&&!nano(h)&&a.safe<t){
   if(h.nest?.ward){
    h.nest.ward=false
    for(const o of list)if(D(p,o)<238){
     const u=angle(p,o);o.vx=185*cos(u);o.vy=185*sin(u);o.scatterUntil=t+1.12;o.safe=t+1.38
    }
    api.fx(s,'pulse',p,'#5bfce2',4);api.say(s,'Заводь отбросила стаю',1.8);continue
   }
   api.hurt(s,h.rig?12:8,{cause:'nanite'});a.safe=t+1.6;a.vx*=-2;a.vy*=-2
  }
 }
 h.fly=list.filter(a=>a.hp>0)
}
export function bomb(s,b,api){
 const h=s.hive
 api.fx(s,'nova',b,'#97fff5',15);api.fx(s,'cannon',b)
 if(h.echoes&&!b.second){
  const q=h.echoes
  const i=gardens.findIndex((a,j)=>j!==q.carry&&!q.saved.includes(j)&&!q.broken.includes(j)&&D(a,b)<b.r)
  if(i>=0){q.broken.push(i);s.saveId++;api.say(s,'Кристалл разрушен · голос погас',1.8)}
 }
 let hits=0
 for(const a of h.fly)if(a.hp>0&&D(a,b)<b.r){fall(s,a,false,api);hits++}
 if(h.nest&&!h.nest.open&&D(h.nest,b)<b.r){
  h.nest.open=true;h.nest.openAt=s.t;h.cool=0
  if(h.nest.need){
   const n=h.nest
   for(const sign of [-1,1])hatch(s,{x:n.x+240*sign,y:n.y-90*sign},17,102,false,api)
  }
  for(const a of h.fly)if(a.hp>0){
   if(remembers(h,0)&&a.kind===0&&D(h.nest,a)<450){
    const u=angle(a,h.nest);a.vx=74*cos(u);a.vy=74*sin(u);a.scatterUntil=s.t+2.35
   }
   if(remembers(h,1)&&a.kind===1){a.frost=s.t+3.1;api.fx(s,'spark',a,'#99ccef',2)}
  }
  api.say(s,'Броня раскололась. Теперь включите Рой!',4)
  api.fx(s,'shield',h.nest)
 }
 h.cool=max(0,h.cool-min(4,hits*.25))
 if(busy(h))return
 const kills=s.kills
 const charged=!s.mission&&coupled(s,'quench')&&Object.keys(s.terrain||{}).some(j=>{
  const a=s.terrain[j],[x,y,r]=slopes[j]
  return !a.gone&&a.fuse>s.t&&Math.hypot(x-b.x,y-b.y)<r+b.r*.86
 })
 if(!s.mission?.orbit&&(pro(s,5)||charged))impulse(s,{...b,z:2},b.r,pro(s,5)?1.56:.76,charged)
 if(pro(s,5,1))s.jam=max(s.jam||0,s.t+5)
 if(pro(s,5,2)&&!b.second)area(s,b,b.r,'cover',2,api)
 for(const a of s.ships.slice())if(a.hp>0&&!a.roost&&D(a,b)<b.r+a.r)api.damage(s,a,b.second?86:172,'comet',b)
 if(s.kills>kills&&pro(s,5,3))area(s,b,b.r,'nest',24,api)
 for(const a of s.blocks)if(a.hp>0&&D(a,b)<b.r)api.demolish(s,a)
 api.blast(s,b,true)
}
function deploy(s,i,dt,api){
 const p=s.p,h=s.hive,t=s.t
 if(i.siege&&!s.siegeUnlocked){api.say(s,'Добудьте руду у золотой жилы, чтобы собрать опоры.');return}
 if(i.siege&&!s.grip&&s.armed&&!nano(h)&&h.stage!=='flight'){
  if(h.rig)h.rig=false
  else if(s.carrying>=0)api.say(s,'Сначала доставьте аккумулятор')
  else if(h.stage==='lesson'&&!h.echoes&&D(p,perch)>163)api.say(s,'Развернитесь внутри золотого круга')
  else if(!busy(h)&&(shore(p.x,p.y)<6||api.rockAt(p.x,p.y,43,s.broken,s)))api.say(s,'Для опор нужна ровная суша.')
  else{
   api.fx(s,'servo',p);h.rig=true;h.primed=false;p.dash=0;h.angle=p.dir;h.at=t;s.latch=false;s.high=false
   p.vx=p.vy=0;api.fx(s,'lift',p);h.release=hypot(i.x||0,i.y||0)>.19
  }
 }
 if(h.rig){
  const move=hypot(i.x||0,i.y||0)
  if(move<.17)h.release=false
  if(i.dash||i.height||i.use||s.grip||!h.release&&move>.37&&t>h.at+.35)h.rig=false
 }
 const was=h.stand
 h.stand=sat(was+(h.rig?1:-1)*dt*(h.rig?1.12:2.9))
 if(h.stand===0&&was>0){
  api.fx(s,'lift',p)
  if(s.mods[5].includes(3)){
   api.fx(s,'pulse',p)
   for(const a of s.ships)if(!busy(h)&&D(a,p)<300){a.stun=t+1.7;a.vx+=(a.x-p.x)*3;a.vy+=(a.y-p.y)*3}
   for(const a of h.fly)if(D(a,p)<240){a.vx+=(a.x-p.x)*5;a.vy+=(a.y-p.y)*5}
  }
 }
 if(h.rig){
  i.x=i.y=0;i.tower=i.switch=false
  const q=i.point||i.preview||h.primed
  if(q&&Number.isFinite(q.x))h.angle=angle(p,q)
  if(i.point&&profile(s,i.point).inRange&&t>=h.volley)h.primed={x:i.point.x,y:i.point.y}
  if(h.primed&&h.stand===1){
   comet(s,h.primed,api);h.primed=false
  }
 }else{
  h.primed=false;h.mark=null
 }
 // Finish legacy shells that were in flight at an older checkpoint.
 for(const b of h.rounds)if(!b.hit&&t-b.t>=b.life){b.hit=true;bomb(s,b,api)}
 h.rounds=h.rounds.filter(b=>t-b.t<1.17)
}


function ringBlast(s,api,r,force){
 api.fx(s,'pulse',s.p)
 for(const a of s.ships.slice())if(a.hp>0&&D(s.p,a)<r)api.damage(s,a,force,'nano')
 s.shots=s.shots.filter(a=>!a.hurt||D(s.p,a)>r)
}
function fold(s,api){
 const h=s.hive
 api.fx(s,'reform',s.p,'#52ffed',0);closeForm(h,s.p,s.t)
 if(s.mods[6].includes(3)){
  s.p.hp=min(s.maxHp,s.p.hp+h.mass)
  const bonus=reformBonus(s);ringBlast(s,api,bonus.radius,bonus.damage)
 }
 api.fx(s,'shield',s.p)
}
function cloud(s,i,dt,api){
 const h=s.hive,p=s.p,t=s.t,mods=s.mods[6]
 h.cool=max(0,h.cool-dt)
 if(i.swarm&&h.gift){
  if(nano(h)){fold(s,api);return}
  if(h.cool>0)api.say(s,'Рой собирается · '+Math.ceil(h.cool)+' с')
  else if(s.carrying>=0)api.say(s,'Сначала доставьте груз.')
  else{
   s.tacticalLab??={version:1,reserve:8}
   startForm(h,t,mods)
   api.fx(s,'flux',p,'#52ffed',0);enterForm(h,t)
   s.grip=0;s.cut=0;s.latch=false;s.progress=0;s.operation=null;s.drill=null
   p.inv=.84;api.fx(s,'shield',p);api.fx(s,'pulse',p)
  }
 }
 if(!nano(h))return
 h.left-=dt
 if(h.left<=0){fold(s,api);return}
 const drive=h.surge
 if(drive&&t>=drive.until){
  h.surge=null;api.fx(s,'pulse',p,'#72fff5',6)
  if(perk(s,'chain')&&drive.kills>=2)s.planAfter=t
  if(perk(s,'fuel')&&drive.kills>=3&&h.refuelled!==h.born&&s.tacticalLab){
   h.refuelled=h.born;s.tacticalLab.reserve=min(8,s.tacticalLab.reserve+2)
  }
  if(perk(s,'spiral'))for(const a of s.ships){
   if(a.hp<=0||a.heavy||a.caught||a.roost||!['bird','scout','flank','guard','interceptor'].includes(a.type)||D(a,p)>235)continue
   const u=angle(a,p);a.vx=cos(u)*156;a.vy=sin(u)*156;a.recover=t+.55;a.lock=null
  }
  if(perk(s,'veil'))for(const m of s.missiles.filter(b=>b.enemy&&!b.mark&&D(p,b)<190).slice(0,2)){
   s.missiles.splice(s.missiles.indexOf(m),1);s.intercepts++;api.fx(s,'parry',m)
   if(perk(s,'clean'))p.shield=min(s.maxShield,p.shield+9)
  }
  if(drive.kills>1)api.say(s,'Рой · уничтожено за бросок '+drive.kills,1.8)
 }
 const {range,bite}=field(s,i,dt,mods)
 let width=h.surge?7:i.fire?1:3
 for(const o of s.ships.slice()){
  if(width<=0)break
  if(o.hp<=0||o.caught||o.port||o.roost||['core','carrier'].includes(o.type)||D(p,o)>range||api.occluded(s,p,o)||api.shelf(s,p,o))continue
  if(h.surge&&!drive.hit.includes(o.id)){
   drive.hit.push(o.id)
   if(o.bastion){o.jammed=t+3.4;o.windup=null}
   const heavy=o.heavy||o.sentry
   if(o.heavy&&perk(s,'bite'))o.cracked=true
   api.damage(s,o,heavy?38:81,'nano')
   api.fx(s,'digest',o,'#5afff5',2,{angle:angle(o,p)})
   if(o.hp<=0){drive.kills++;feed(s,3);h.left=min(h.duration,h.left+.29)}
   width--
  }else if(!i.fire&&!o.bastion&&D(p,o)>42){
   const u=angle(o,p)
   if(!o.heavy&&o.type!=='gun'){o.vx+=cos(u)*dt*525;o.vy+=sin(u)*dt*525}
   api.damage(s,o,bite*.46,'nano')
   if(o.hp<=0)feed(s,3)
   width--
  }
 }


 if(h.screen)s.shots=s.shots.filter(a=>{
  if(!a.hurt||D(p,a)>range||abs(a.z-p.z)>61)return true
  api.fx(s,'parry',a);return false
 })
 let d=range,a=null
 for(const o of s.ships){
  if(o.port&&o.method!=='nano'||o.roost||o.caught||o.hp<=0||abs(o.z-p.z)>105||['core','carrier'].includes(o.type)&&!o.exposed)continue
  if(api.occluded(s,p,o)||api.shelf(s,p,o))continue
  if(D(p,o)<d||o.port&&D(p,o)<range){d=D(p,o);a=o;if(o.port)break}
 }
 if(h.nest?.open&&h.nest.fed>=h.nest.need&&D(p,h.nest)<range+44)a=h.nest
 if(s.beast&&D(p,s.beast)<range+49)a=s.beast
 if(a){
  h.feast={x:a.x,y:a.y,z:a.z??52,r:a.r||83}
  if(a===s.beast){
   if(!(a.hitAt>t-.164)){
    a.hitAt=t;a.wound=angle(a,p);const spot=a.wound+Math.sin(22*t)*1.34
    api.fx(s,'digest',{x:a.x+cos(spot)*54,y:a.y+sin(spot)*54,z:69},'#52ffed',0,{angle:spot})
    const torn=min(6,Math.floor((281-a.hp)/40))
    if(torn>(a.lost||0)){a.lost=torn;a.severAt=t}
   }
   a.hp-=bite;a.wind=0;a.cool=t+.63;a.flash=t+.05
   if(a.hp<=0){
    h.carcass={x:a.x,y:a.y,t};s.beast=null;feed(s,14);s.ore+=8;s.kills++;earn(s,1,'Пожиратель');api.checkpoint(s)
    api.fx(s,'dissolve',a,'#c22240',0);api.fx(s,'parry',p);api.say(s,'Пожиратель распался · +8 сплава')
   }
  }else if(a===h.nest){
   a.hp-=bite
   if(a.hp<=0){
    feed(s,9);h.seals++;h.nest=null;h.feast=null;h.next=t+5.3
    h.fly=[];s.ore+=5;earn(s,2,'Разлом '+h.seals+'/3');p.hp=min(s.maxHp,p.hp+35);p.shield=s.maxShield
    api.fx(s,'nova',a);h.ghost=null
    if(h.seals===3){
     if(!s.tactical?.unlocked)s.relic={stage:0,active:true}
     h.won=true;stage(s,'done');h.marked=false
     api.say(s,'Ива · На западе проснулся крейсер. Я слышу его сквозь скалы.',6)
    }else api.say(s,'Разлом закрыт. Нажмите «Сборка» для нового залпа.',4)
    s.saveId++;return
   }
  }else{
   if(mods.includes(2)){a.stun=t+.22;a.vx*=.85;a.vy*=.85}
   api.damage(s,a,bite,'nano')
   if(a.hp<=0)feed(s,4)
  }
 }
 for(const o of h.fly)if(o.hp>0&&D(p,o)<range){
  o.hp-=bite*1.36
  if(o.hp<=0){if(h.surge)h.surge.kills++;fall(s,o,true,api)}
  else if(!a)h.feast={x:o.x,y:o.y,z:o.z,r:29}
 }
}
export function wings(s,input,dt,api){
 const h=s.hive,i={...input},p=s.p
 h.sparks=h.sparks.filter(a=>s.t-a.t<.8)
 if(h.carcass&&s.t-h.carcass.t>45)h.carcass=null
 whisper(s,i,api)
 if(h.stage==='battle'&&D(p,iva)<1020&&!h.manualRoute)h.marked=true
 if(busy(h)){
  i.tower=i.pulse=i.use=false;s.latch=false
  if(h.stage==='flight'){i.siege=i.fire=false}
  else if(i.fire&&!h.rig)api.say(s,'Стая гасит выстрелы. Поставьте орудие на чашу.',2)
 }
 cloud(s,i,dt,api)
 deploy(s,i,dt,api)
 waves(s,dt,api)
 return i
}
