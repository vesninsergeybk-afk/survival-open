import {ripple} from './water.mjs'
import {gate,pads,bank,constrain,ridgeAt} from './valley.mjs'
const {sin,cos,hypot,atan2,min,max,PI}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>atan2(b.y-a.y,b.x-a.x)
const cyan='#79eeff',gold='#ffd279',lilac='#f996ff',mint='#84ffca'
function fx(s,type,a,col,count=10,label=''){s.events.push({x:a.x,y:a.y,type,col,count,label})}
const note=(s,str,c=cyan)=>fx(s,'note',s.p,c,1,str)
const live=s=>s.ships.filter(a=>a.hp>0&&!(a.type==='boss'&&s.shielded))
const nearest=(o,list,range)=>list.filter(a=>dist(a,o)<range).sort((a,b)=>dist(o,a)-dist(o,b))[0]
export const branches=[
 ['Резак','Дальнобойный луч · Дальность добычи +115 м. Захват снимается вдвое быстрее.','Регенерация · Жила и срезанное щупальце чинят 12 ед. корпуса.','Разряд · При добыче и освобождении молния бьёт до трёх врагов.'],
 ['Голубая комета','Иней · Взрыв останавливает малые корабли на секунду.','Близнецы · Вторая комета ищет другую цель или бьёт по первой.','Цепная реакция · Разбитые кометой корабли взрываются повторно.'],
 ['Гнездо','Сеть · Можно поставить вторую турель.','Купол · Турели сбивают подлетающие снаряды.','Сшивка · Луч между двумя турелями режет корабли и щупальца.']
]
export const launchData=data=>({...data,campaign:true,stage:-1,ranks:[0,0,0],xp:0})
export const available=s=>Math.max(0,7-s.ranks.reduce((a,n)=>a+n,0))
export const exclusive=(s,i)=>s.ranks[i]===2&&s.ranks.includes(3)
export function learn(s,i){
 if(!s.campaign||!Number.isInteger(i)||i<0||i>2||s.ranks[i]>=3||exclusive(s,i)||!s.xp||!s.seedPod||i===1&&!s.comet)return false
 s.ranks[i]++;s.xp--;return true
}
export function initFront(s,{spawn}){
 s.land=s.stage===-1;s.ranks=[...s.ranks];s.high=false;s.lift=0
 s.beast=null;s.pods=[];s.orbs=[];s.falls=[];s.towerCd=0;s.nextRock=6.5;s.salvo=1
 s.beastAt=s.stage===0?10:s.stage===1?19:Infinity
 s.paidMine=false;s.scars=[];s.trees=[];s.rain=0
 if(!s.land)return
 s.waves=[];s.nextWake=0
 s.flocks=[[-205,542],[-531,584],[-78,276],[765,109],[-610,-338],[195,-138]].map(([x,y],j)=>({x,y,homeX:x,homeY:y,dir:.67*j-2,panic:0}))
 s.p.y=575;s.home={x:gate[0],y:gate[1]};s.bases=pads.map(([x,y])=>({x,y,r:42,capture:0,cd:0,dir:0}))
 s.rocks=[[137,509],[-611,315],[35,242],[702,-196],[-416,-351],[62,-771],[512,431],[-787,168]].map(([x,y],i)=>({x,y,r:34,idx:i,a:i,spin:0,gold:true,vein:true,deposit:true}))
 for(let [x,y,t] of [[-497,123,'gun'],[701,10,'gun'],[-147,-402,'gun'],[168,-588,'gun'],[224,105,'dart'],[-345,-151,'dart'],[444,-100,'ram']]){
  let a=spawn(s,t,x,y)
  if(t==='gun'){a.flak=true;a.speed=0;a.hp=a.max=101}
  else {a.guard=true;a.wait=1.6}
 }
 // Ore haulers siphon deposits to keep the nearest flak battery alive.
 for(const i of [1,3]){
  const o=s.rocks[i],a=spawn(s,'gun',o.x+63,o.y-29)
  a.harvest=o;a.type='hauler';a.speed=43;a.hp=a.max=85;a.wait=3.5
 }
 if(s.river){s.ships=[];s.beacons=[];s.p.x=-345;s.p.y=655;s.p.dir=-2.03;s.skyMode=0;s.lastRain=0}
 let k=7364,rand=()=>((k=(1664525*k+1013904223)>>>0)/4294967296)
 for(let i=0;i<154;i++){
  const u=(rand()-.5)*2500,v=(rand()-.5)*2160
  for(let j=0;j<10;j++){
   let x=u+(rand()-.5)*184,y=v+(rand()-.5)*160
   if(bank(x,y)<10||ridgeAt(x,y,false,0)||[s.home,...s.bases,...s.rocks].some(a=>dist(a,{x,y})<92))continue
   s.trees.push({x,y,r:11+rand()**1.6*24,a:rand()*6.28})
  }
 }
}
export function frontGoals(s){
 if(s.cyst&&!s.cyst.dead)return [{...s.cyst,label:'Нарост',color:lilac}]
 if(!s.seedPod)return [nearest(s.p,s.rocks,Infinity)].filter(Boolean).map(r=>({...r,label:'Жила',color:gold}))
 if(!s.comet)return s.bases.map((o,i)=>({...o,color:mint,label:i?'Восток':'Запад'}))
 return [{...s.home,r:70,label:s.exit?'Прыжок':'Врата',color:s.exit?mint:cyan}]
}
export function briefing(s){
 if(s.grab)return 'Захват! Резак · '+max(0,s.beast.hold).toFixed(1)+' с'
 if(s.cyst&&!s.cyst.dead)return 'Резаком срежьте нарост на вратах'
 if(!s.seedPod)return 'Вскройте золотую жилу резаком'
 if(!s.comet){
  const n=nearest(s.p,s.bases,105)
  return n?(s.high?'Снизьтесь у батареи':'Захват батареи · '+Math.floor(n.capture*100)+'%'):'Займите любую батарею'
 }
 if(s.exit)return 'Войдите в светящееся кольцо'
 if(s.siege===undefined)return 'Летите к северным вратам'
 return (dist(s.p,s.home)>305?'Вернитесь к вратам':'Оборона · '+(s.siege<10?'I':'II'))+' · '+Math.ceil(21-s.siege)+' с'
}
export function prism(s,api){
 if(s.ranks[0]>=2)s.p.hp=min(s.maxHp||100,s.p.hp+12)
 if(s.ranks[0]===3)for(const o of live(s).filter(a=>dist(s.p,a)<415).slice(0,3)){
  s.events.push({type:'arc',x:s.p.x,y:s.p.y,x2:o.x,y2:o.y,col:cyan})
  api.hit(s,o,110)
 }
}
function deploy(s){
 if(!s.seedPod||s.towerCd>0||s.grab)return
 if(s.land&&(bank(s.p.x,s.p.y)<8||ridgeAt(s.p.x,s.p.y))){note(s,'Выберите ровный берег',gold);return}
 let t={x:s.p.x,y:s.p.y,r:16,dir:s.p.dir,cd:.23,guard:0}
 if(s.pods.length>=(s.ranks[2]?2:1))s.pods.shift()
 s.pods.push(t);s.towerCd=6;fx(s,'drop',t,mint)
}
export function before(s,input,dt,api){
 const p=s.p
 s.towerCd=max(0,s.towerCd-dt)
 if(!s.grab&&(input.height||s.high&&input.mine)){
  if(s.high&&s.land&&ridgeAt(p.x,p.y)){if(input.height)note(s,'Уйдите с гребня перед снижением',gold)}
  else {s.high=!s.high;note(s,s.high?(s.land?'Высоко · Выше зенитного огня':'Верхний слой · Над потоком'):(s.land?'Низко · Доступна добыча':'Нижний слой · Доступна добыча'))}
 }
 s.lift+=((s.high?1:0)-s.lift)*min(1,dt*6)
 if(input.turret)deploy(s)
 if(s.grab){
  if(input.mine)s.beast.cutting=true
  p.vx=p.vy=p.dash=0;s.scope=null;s.volts=0;s.cutter=null
  return true
 }
 return false
}
function lineDistance(o,a,b){
 const x=b.x-a.x,y=b.y-a.y,k=min(1,max(0,((o.x-a.x)*x+(o.y-a.y)*y)/(x*x+y*y||1)))
 return hypot(o.x-a.x-k*x,o.y-a.y-k*y)
}
function batteries(s,dt,api){
 const b=s.beast,targets=live(s)
 if(b)targets.push(b)
 for(const t of [...s.pods,...(s.bases||[]).filter(o=>o.capture===1)]){
  t.cd-=dt
  const a=nearest(t,targets,t.capture?818:s.land?376:453)
  if(a){
   t.dir=angle(t,a)
   if(t.cd<=0){
    t.cd=t.capture?1.32:.58
    if(t.capture){
     s.events.push({type:'arc',x:t.x,y:t.y,x2:a.x,y2:a.y,col:mint})
     harm(s,a,34,api)
    }else api.shoot(s,t,t.dir,643,s.transfer?.turret?19:17,true,490,'ally')
   }
  }
  if(s.ranks[2]>1&&!t.capture){
   t.guard-=dt
   let shot=s.shots.find(a=>!a.friendly&&a.life>0&&dist(a,t)<99)
   if(shot&&t.guard<=0){shot.life=0;t.guard=.38;fx(s,'parry',shot,mint,4)}
  }
 }
 if(s.ranks[2]===3&&s.pods.length===2){
  for(const a of targets)if(lineDistance(a,...s.pods)<a.r+5)harm(s,a,dt*105,api)
  if(b?.prey&&lineDistance(b.prey,...s.pods)<30)sever(s)
 }
 if(!s.comet)return
 s.salvo-=dt
 if(s.salvo<=0){
  const list=targets.filter(a=>dist(s.p,a)<470).sort((x,y)=>dist(x,s.p)-dist(y,s.p))
  if(list.length&&!s.grab&&!s.hive?.left){
   s.salvo=4.2
   for(let i=0;i<(s.ranks[1]>1?2:1);i++){
    const a=list[i]||list[0],dir=angle(s.p,a)+(i?.93:-.93)
    s.orbs.push({x:s.p.x,y:s.p.y,dir,target:a,life:1.75,trail:[]})
   }
  }
 }
 for(const o of s.orbs){
  o.life-=dt;o.trail.unshift({x:o.x,y:o.y});o.trail.length=min(o.trail.length,15)
  const d=angle(o,o.target)-o.dir;o.dir+=atan2(sin(d),cos(d))*min(1,dt*9)
  o.x+=dt*480*cos(o.dir);o.y+=dt*480*sin(o.dir)
  if(dist(o,o.target)<o.target.r+10||o.life<=0){
   o.life=0;fx(s,'nova',o,cyan,17)
   for(const a of targets)if(dist(a,o)<115+a.r&&a.hp>0){
    harm(s,a,s.transfer?.comet?68:62,api)
    if(a!==b&&s.ranks[1]&&a.type!=='boss')a.stun=1.1
    if(s.ranks[1]===3&&a.hp<=0){
     fx(s,'nova',a,gold,15)
     for(const other of targets)if(other!==a&&dist(a,other)<192)harm(s,other,87,api)
    }
   }
  }
 }
 s.orbs=s.orbs.filter(o=>o.life>0)
}
export function leviathan(s,x,y){
 s.beast={x,y,r:52,hp:985,max:985,arms:8,rest:.68,prey:null,hold:0,cut:0,dir:0,flash:0}
 fx(s,'drop',s.beast,lilac,28);note(s,'Пожиратель! Он охотится на все корабли',lilac)
}
function release(s){
 const b=s.beast
 if(s.grab){s.p.inv=1.35;s.drill=null}
 s.grab=false;b.prey=null;b.hold=b.cut=0;b.rest=3.4;b.cutting=false
}
function sever(s){
 let b=s.beast
 if(!b?.prey)return
 fx(s,'rupture',b.prey,lilac,18);b.arms--;b.hp-=155;release(s)
 note(s,'Щупальце отсечено',mint)
}
function harm(s,a,n,api){
 if(a!==s.beast){if(a.type)api.hit(s,a,n);return}
 a.hp-=n*(s.grab?.12:.72);a.flash=.08
}
export function strike(s,shot){
 const b=s.beast
 if(!b||shot.life<=0)return false
 if(b.prey&&b.hold>0&&!s.grab&&lineDistance(shot,b,b.prey)<11&&dist(shot,b)>48){
  b.cut+=shot.damage/46;if(b.cut>=1)sever(s)
 }else if(dist(shot,b)<b.r){b.hp-=shot.damage*(s.grab?.12:.68);b.flash=.08}
 else return false
 fx(s,'spark',shot,lilac,3);shot.life=0;return true
}
export function intercept(s,a,dt,api){
 const b=s.beast
 if(a.hp<=0||b?.prey===a&&b.hold>0)return true
 if(a.harvest){
  if(!a.harvest.dead&&a.harvest.cut>0){a.harvest=null;a.type='gun';a.speed=93;a.wait=.5;note(s,'Рудовоз бросил бур и идёт в атаку',gold);return false}
  if(a.harvest.dead){a.harvest=null;a.type='gun';return false}
  a.stun-=dt;a.flash=max(0,a.flash-dt)
  if(a.stun>0)return true
  a.dir=angle(a,a.harvest);a.wait-=dt
  if(a.wait<=0){
    a.wait=4.2
    const o=nearest(a,s.ships.filter(o=>o.flak&&o.hp>0),690)
    if(o){
     o.hp=min(o.max,o.hp+35);o.wait=min(o.wait,.21)
     s.events.push({type:'arc',x:a.x,y:a.y,x2:o.x,y2:o.y,col:gold})
    }
  }
  return true
 }
 if(a.guard&&dist(a,s.p)>424&&!b)return true
 if(!b||!a.speed||a.type==='boss'||a.stun>0||dist(b,a)>min(408,dist(s.p,a)))return false
 a.dir=angle(a,b);a.wait-=dt;a.flash=max(0,a.flash-dt)
 if(a.wait<=0){api.shoot(s,a,a.dir,348,13,false,475);a.wait=1.32}
 return true
}
function hunt(s,dt,api){
 if(!s.beast&&s.t>=s.beastAt&&!s.exit){
  s.beastAt=Infinity
  leviathan(s,max(-936,min(936,s.p.x+318)),s.p.y-140)
 }
 const b=s.beast
 if(!b)return
 if(b.hp<=0||b.arms<=0){
  release(s);s.beast=null;fx(s,'boom',b,lilac,39);s.points+=650;s.kills++;api.pay(s,3)
  const gain=s.xp<available(s)
  if(gain)s.xp++
  note(s,gain?'Образец ткани · Улучшение':'Пожиратель уничтожен',mint);return
 }
 b.flash=max(0,b.flash-dt);b.rest-=dt
 if(b.prey&&b.prey!==s.p&&(!s.ships.includes(b.prey)||!b.prey.hp))release(s)
 if(!b.prey){
  const target=nearest(b,[...(s.hive?.left>0?[]:[s.p]),...live(s).filter(a=>a.speed&&a.type!=='boss')],Infinity)
  if(!target)return
  const d=dist(b,target);b.dir=angle(b,target)
  if(d>145){b.x+=cos(b.dir)*dt*118;b.y+=sin(b.dir)*dt*118}
  if(b.rest<=0&&d<299){
   b.prey=target;b.wind=1.22
   if(target===s.p){b.layer=s.high;note(s,'Щупальце! Смените высоту или сделайте рывок',lilac)}
  }
  return
 }
 const a=b.prey
 b.dir=angle(b,a)
 if(!b.hold){
  if(dist(a,b)>345||a===s.p&&(s.high!==b.layer||a.dash||a.inv>0)){release(s);return}
  b.wind-=dt
  if(b.wind<=0){b.hold=a===s.p?4:1.86;s.grab=a===s.p}
  return
 }
 b.hold-=dt
 let d=dist(a,b),pull=min(max(0,d-53),dt*95)
 a.x-=cos(b.dir)*pull;a.y-=sin(b.dir)*pull
 if(s.grab&&b.cutting){
  b.cut+=dt*(s.ranks[0]?2.1:1.05)
  s.drill={rock:b,dir:b.dir+PI,x:a.x-46*cos(b.dir),y:a.y-46*sin(b.dir)}
  if(b.cut>=1){sever(s);prism(s,api);return}
 }
 if(b.hold<=0){
  if(a===s.p){
   a.hp=max(0,a.hp-65);s.hitReason='Захват Пожирателя';fx(s,'hurt',a,lilac,21)
  }else{a.hp=0;fx(s,'boom',a,lilac,18);b.hp=min(b.max,b.hp+95);note(s,'Пожиратель восстановил ткани',lilac)}
  release(s)
 }
}
function storm(s,dt,api){
 if(s.t>=s.nextRock&&!s.exit){
  s.nextRock=s.t+14
  const center=nearest(s.p,live(s),430)||s.p
  for(let i=0;i<7;i++){
   const j=i-3
   s.falls.push({x:center.x+101*j,y:center.y+67*j+sin(i*4.2)*64,life:2.3+i*.205,ore:i===3})
  }
  note(s,'Метеоры · Покиньте круги или поднимитесь выше',gold)
 }
 for(const o of s.falls){
  o.life-=dt
  if(o.life>0)continue
  fx(s,'boom',o,'#ff9348',26)
  if(dist(s.p,o)<93&&!s.high)api.wound(s,29,'Метеоритный дождь')
  for(const a of live(s))if(dist(a,o)<99+a.r)api.hit(s,a,145)
  if(o.ore&&s.rocks.length<39&&dist(o,s.home)>130&&dist(o,s.p)>68)
    s.rocks.push({x:o.x,y:o.y,r:27,gold:true,a:s.t,idx:4,spin:.3})
 }
 s.falls=s.falls.filter(o=>o.life>0)
}
export function riverFlight(data){
 return {...launchData(data),roam:true,river:true}
}
// Flocks steer as a group and climb away from nearby engines and impacts.
function flock(s,dt){
 for(const [j,a] of s.flocks.entries()){
  const d=dist(s.p,a),danger=s.waves.find(o=>o.power>1.3&&s.t-o.t<.15&&dist(o,a)<192)
  if(d<(s.high?78:184)||danger){
   a.dir=angle(danger||s.p,a)+.41*sin(j)
   a.panic=2.8
  }
  a.panic=max(0,a.panic-dt)
  const home=atan2(a.homeY-a.y,a.homeX-a.x)
  const turn=a.panic?.17*cos(s.t+j):Math.sin(home-a.dir-.7)*2.1
  a.dir+=dt*turn
  const speed=a.panic?83:29
  a.x+=cos(a.dir)*speed*dt;a.y+=sin(a.dir)*speed*dt
 }
}
function ground(s,dt,api){
 flock(s,dt)
 const phase=s.t%42
 const band=max(0,min(1,(phase-2.2)/5.8,(33-phase)/6))
 s.rain=band*(.86+.14*cos(s.t*.64+.7))
 if(s.river&&s.skyMode){
  const wanted=s.skyMode===1?1:0
  s.rain=s.lastRain+(wanted-s.lastRain)*min(1,dt*2.7)
 }
 s.lastRain=s.rain
 if(s.lastPhase<11.2&&phase>=11.2&&s.rain>.48)fx(s,'thunder',s.p,cyan,0)
 s.lastPhase=phase
 for(const o of [s.p,...s.ships])constrain(o,o===s.p&&s.high)
 if(s.river||!s.seedPod)return
 for(const [i,t] of s.bases.entries()){
  if(t.capture===1||dist(t,s.p)>105||s.high||s.grab)continue
  t.capture=min(1,t.capture+dt/1.7)
  if(t.capture===1){
   fx(s,'gate',t,mint,26);s.p.shield=s.maxShield||45
   if(!s.comet){s.comet=true;s.xp++;note(s,'«Голубая комета» · Самонаведение включено',cyan)}
   else {s.xp++;note(s,'Обе батареи прикрывают врата',mint)}
   api.spawn(s,'dart',i?217:-335,-580)
  }
 }
 if(!s.comet||s.exit)return
 const d=dist(s.p,s.home)
 if(s.siege===undefined){
  if(d>=177)return
  s.siege=0;note(s,'Врата заряжаются. Удерживайте периметр')
  for(const i of [-1,1]){api.spawn(s,'dart',444*i,-712);api.spawn(s,'ram',402*i,-308)}
 }
 if(d<=305&&(!s.cyst||s.cyst.dead))s.siege+=dt
 if(s.siege>=6&&!s.invasion){
  s.invasion=true;leviathan(s,242,-646);api.spawn(s,'dart',304,-717)
 }
 if(s.siege>=10&&!s.wave){
  s.wave=true
  s.cyst={x:s.home.x+76,y:s.home.y+12,r:39,idx:1,a:2,spin:.3,gold:true,deposit:true,parasite:true}
  s.rocks.push(s.cyst)
  fx(s,'drop',s.cyst,lilac,23);note(s,'Споры забили привод! Срежьте нарост',lilac)
  for(const i of [-1,1]){api.spawn(s,'gun',444*i,-729);api.spawn(s,'dart',312*i,-316)}
  if(s.hard)api.spawn(s,'ram',-62,-880)
 }
 if(s.siege>=15&&!s.raiders){
  s.raiders=true
  for(const d of [-1,1]){
   const a=api.spawn(s,'ram',s.home.x+425*d,s.home.y+88*d)
   a.wait=.6;fx(s,'drop',a,gold)
  }
  api.spawn(s,'dart',-112,-288)
 }
 if(s.siege>=21){s.exit={...s.home};fx(s,'gate',s.home,mint,28);note(s,'Врата открыты. На орбиту!',mint)}
}
export function after(s,dt,api,start){
 if(!s.river&&s.mined>(s.entryOre||0)&&!s.paidMine){
  s.paidMine=true;const gain=s.xp<available(s);if(gain)s.xp++
  if(s.land){s.seedPod=true;note(s,'Получено яйцо турели · Установите на суше',mint)}
  else if(gain)note(s,'Добыча · Доступно улучшение',mint)
 }
 if(s.land)ground(s,dt,api)
 else storm(s,dt,api)
 batteries(s,dt,api);hunt(s,dt,api)
 s.shots=s.shots.filter(o=>o.life>0)
 if(!s.land)return
 ripple(s,dt,start)
 if(s.beast)constrain(s.beast,true)
 for(let i=start;i<s.events.length;i++){
  let e=s.events[i];if(!['boom','rupture','nova'].includes(e.type)||bank(e.x,e.y)<0)continue
  s.scars.push({x:e.x,y:e.y,r:e.type==='nova'?91:58,t:s.t})
  if(s.scars.length>70)s.scars.shift()
  for(let a of s.trees)if(!a.down&&dist(e,a)<82){a.down=s.t;a.a=angle(e,a)}
 }
 if(s.exit&&dist(s.p,s.home)<78&&!s.grab&&s.p.hp>0){s.mode='ascent';s.points+=500}
}
