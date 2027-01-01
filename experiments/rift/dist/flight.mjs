import {isShipyard,isCaravan,setupShipyard,shipyardTargets,shipyardTask,tickShipyard,setupCaravan,caravanTarget,caravanTask,tickCaravan,routeExit,nextChapter} from './chapter.mjs'
import {initOrbitSwarm,carriedProfile,updateOrbitSwarm} from './orbit-swarm.mjs'
import {nano} from './swarm.mjs'
import {available,initFront,frontGoals,briefing,before,after,intercept,strike} from './front.mjs'
import {ridgeAt,constrain} from './valley.mjs'
import {prepare,tickTools,tactics,sabotage,rescue} from './systems.mjs'
// Rift flight model. World coordinates and time are independent of the screen and frame rate.
export const TAU = Math.PI*2, clamp=(n,a,b)=>Math.max(a,Math.min(n,b)), distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const color={ice:'#74efff',mint:'#74ffbb',gold:'#ffbc58',fire:'#ff5964',violet:'#beb0ff'}
export const STAGES=['Внешний пояс','Сигнал бедствия','Кольцо']
export const KIT=[
 ['Тройной залп','Три ствола бьют веером. Подойдите вплотную, чтобы попасть всеми сразу.'],
 ['Крыло','Два дрона атакуют с флангов. Уходите от огня, пока они прикрывают вас.'],
 ['Пробой','Рывок заряжается вдвое быстрее. Таран наносит тройной урон и возвращает щит.']
]
export const CORES=[
 ['Цепная дуга','Каждое четвёртое попадание бьёт молнией по соседним целям. Держите врагов рядом.'],
 ['Захват','Импульс подчиняет один ближайший малый корабль. Можно забрать с собой двух.'],
 ['Огненный след','После рывка остаётся мина. Заманите погоню к месту старта.'],
 ['Эхо','Через секунду импульс повторится вокруг корабля. Успейте сменить цель.']
]
export const names={hauler:'Рудовоз',hunter:'Ракетоносец',dart:'Перехватчик',gun:'Батарея',ram:'Таран',node:'Замок',boss:'Страж',relay:'Ретранслятор'}
const stats={hunter:[115,21,91],dart:[55,15,121],gun:[133,23,68],ram:[56,19,88],node:[345,39,0],boss:[2240,69,67],relay:[495,41,0]}
const point=(x,y)=>({x,y}),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
function move(o,a,v){o.x+=Math.cos(a)*v;o.y+=Math.sin(a)*v}
export function randomFor(seed){
 let x=seed>>>0
 return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
}
export function start(seed=1,hard=false){
 return {seed,hard,stage:0,core:-1,captures:0,route:'',kit:-1,kills:0,ore:0,points:0,time:0,hull:100,retries:0}
}
export function scene(save){
 const s={core:-1,captures:0,seams:0,mined:0,mod:-1,...save,volley:0,deflections:0,counter:0,mines:[],echo:0,focus:0,discoveries:0,rand:randomFor(save.seed+save.stage*4267),t:0,age:0,mode:'play',hitReason:'',events:[],ships:[],shots:[],rocks:[],drops:[],friends:[],marks:[],exit:null,timer:6.5,serial:0,
   p:{x:0,y:500,vx:0,vy:0,dir:-Math.PI/2,r:16,shield:45,hp:save.hull,dash:0,cd:0,inv:1.6,reload:0,charge:100,regen:0},wx:1060,wy:910}
 s.maxHp=s.transfer?.hull||100;s.maxShield=s.transfer?.shield||45
 s.p.shield=s.maxShield
 s.dashMax=(s.kit===2?1.2:2.4)/(s.transfer?.dash?1.15:1)
 s.home=point(0,-550)
 if(isShipyard(s)){prepare(s);initFront(s,tools);setupShipyard(s);restoreWing(s);initOrbitSwarm(s);return s}
 if(isCaravan(s)){prepare(s);initFront(s,tools);setupCaravan(s);restoreWing(s);initOrbitSwarm(s);return s}
 if(s.campaign&&s.stage===-1){prepare(s);initFront(s,tools);return s}
 if(s.roam){
   s.wx=2250;s.wy=1680;s.p.y=200;s.home={x:780,y:-680}
   s.beacons=[{x:780,y:-680,label:'Кольцо'},{x:-1350,y:-990,label:'Маяк'},{x:-980,y:1040,label:'Верфь'}]
 }else if(s.stage===0){
   s.p.y=430
   for(let i of [-1,1]){
     const a=spawn(s,'node',i*492,Math.floor(s.rand()*240)-172)
     spawn(s,'dart',a.x-i*116,a.y+180)
     spawn(s,'gun',a.x+i*128,a.y-76)
   }
   spawn(s,'dart',166,197);spawn(s,'dart',-225,122)
 }else if(s.stage===1){
   if(rescue(s)){
     if(s.route==='ghost'){
       for(const side of [-1,1]){
         let o=spawn(s,'relay',side*302,-68);o.decoder=true;o.hp=o.max=175
       }
     }
     s.ark={x:0,y:-30,r:35,repair:0}
     spawn(s,'hunter',-290,-100);spawn(s,'dart',160,48);spawn(s,'ram',308,-175)
   }else{
     for(let i of [-1,1]){
       let a=spawn(s,'relay',i*437,i*193-85)
       spawn(s,i===1?'hunter':'gun',a.x-i*87,a.y+182);spawn(s,'ram',a.x+i*100,a.y+97)
     }
     spawn(s,'dart',0,125)
   }
 }else{
   const b=spawn(s,'boss',0,-128)
   if(sabotage(s)){b.hp=b.max=Math.round(b.hp*.74)}
   if(rescue(s)){s.ally={x:-140,y:525,r:35,heal:2.5,reload:.4};spawn(s,'dart',-195,90);spawn(s,'dart',195,90)}
   s.timer=9
 }
 restoreWing(s)
 for(let i=0;i<450&&s.rocks.length<(s.roam?94:s.stage===2?14:22);i++){
   const r={x:(s.rand()-.5)*(s.roam?4450:1860),y:(s.rand()-.5)*(s.roam?3300:1550),r:23+s.rand()*33,gold:i%4===0,a:s.rand()*6,spin:(s.rand()-.5)*.8,idx:Math.floor(s.rand()*30)}
   if([s.p,s.home,...(s.beacons||[]),...s.ships,...s.rocks,...(s.ark?[s.ark]:[])].some(a=>distance(a,r)<(a.r||70)+r.r+96))continue
   if(s.stage===2&&Math.hypot(r.x,r.y)<387)continue
   s.rocks.push(r)
 }
 // Diagonal lanes cross the flight path. A rock that wraps stays in its own lane.
 const gen=randomFor(save.seed+1287)
 for(let j=0;j<(s.roam?24:s.stage===2?4:8);j++){
   const sign=j%2?1:-1
   const x=(gen()-.5)*2*s.wx, lane=sign*((s.roam?500:250)+gen()*(s.roam?465:118))
   const r={x,y:lane+x*.32,lane,vx:sign*(68+gen()*65),r:16+gen()*18,gold:j%5===3,a:gen()*6,spin:gen()-.5,idx:j}
   if(distance(s.p,r)>165)s.rocks.push(r)
 }
 prepare(s)
 if(s.campaign)initFront(s,tools)
 if(s.chapter?.version===2&&s.chapter.sector==='ring'&&s.chapter.device==='crane'){
  const cover={x:-290,y:275,vx:42,lane:368,r:65,a:1,spin:.1,idx:4,gold:false}
  s.rocks=s.rocks.filter(r=>distance(cover,r)>cover.r+r.r+30);s.rocks.push(cover)
 }
 initOrbitSwarm(s)
 return s
}
function restoreWing(s){
 for(let j=0;j<s.captures;j++)wing(s)
 if(s.kit===1)for(let i of [1,-1])s.friends.push({x:i*60,y:s.p.y,r:9,i,reload:i*.12+.3,dir:0})
}
function wing(s){
 const j=s.friends.filter(a=>a.captured).length
 s.friends.push({x:s.p.x,y:s.p.y,r:12,i:j?2:0,reload:.26,dir:0,captured:true})
}
export function roam(seed){return {...start(seed),roam:true}}
export function checkpoint(s,route,kit){
 return {...carriedProfile(s),...(s.campaign?{campaign:true,xp:Math.min(s.xp+1,available(s)),ranks:[...s.ranks],comet:s.comet,seedPod:s.seedPod,entryOre:s.mined,transfer:s.transfer}:{}),stage:s.stage+1,mined:s.mined,seams:s.land?0:s.seams,mod:s.mod,core:s.core,captures:s.captures,seed:s.seed,hard:s.hard,kit:kit??s.kit,route:route??s.route,kills:s.kills,points:s.points,ore:s.ore,hull:Math.min(s.transfer?.hull||100,s.p.hp+(isShipyard(s)?0:35)),time:s.time,retries:s.retries,...nextChapter(s,route??s.route)}
}
export function objectives(s){
 if(isShipyard(s))return shipyardTargets(s)
 if(isCaravan(s))return [caravanTarget(s)]
 if(s.river)return []
 if(s.land)return frontGoals(s)
 if(s.roam)return s.beacons.filter(o=>!o.found).map(o=>({...o,color:color.mint,r:83}))
 if(s.shielded)return s.ships.filter(a=>a.anchor&&a.hp>0).map(a=>({...a,label:'Излучатель',color:color.gold}))
 if(s.exit)return [{...s.exit,label:'Врата',color:color.mint}]
 if(s.ark&&s.route==='ghost'&&s.ships.some(a=>a.decoder&&a.hp>0))return s.ships.filter(a=>a.decoder&&a.hp>0).map(a=>({...a,label:'Глушитель',color:color.fire}))
 if(s.ark)return [{...s.ark,label:'Искра',color:color.mint}]
 return s.ships.filter(a=>a.hp>0&&['node','relay','boss'].includes(a.type)).map(a=>({...a,label:names[a.type],color:a.type==='boss'?color.fire:color.gold}))
}
export function objectiveText(s){
 if(isShipyard(s))return shipyardTask(s)
 if(isCaravan(s))return caravanTask(s)
 if(s.river)return 'Долина · '+['Смена погоды','Ливень','Ясно'][s.skyMode]
 if(s.land||s.grab)return briefing(s)
 if(s.roam)return s.discoveries<3?'Найдите маяки · '+s.discoveries+'/3':'Все маяки найдены'
 if(s.exit)return 'Пролетите через врата'
 if(s.ark&&s.route==='ghost'&&s.ships.some(a=>a.decoder&&a.hp>0))return 'Сбейте глушители · '+(2-objectives(s).length)+'/2'
 if(s.ark&&s.route==='ghost')return 'Передайте код у «Искры» · '+Math.floor(s.ark.repair*100)+'%'
 if(s.ark)return 'Держитесь рядом с «Искрой» · '+Math.floor(s.ark.repair*100)+'%'
 if(s.shielded)return 'Разбейте излучатели щита'
 if(s.stage===2)return 'Уничтожьте «Стража»'
 return (s.stage===0?'Сбейте замки врат':'Уничтожьте ретрансляторы')+'  '+(2-objectives(s).length)+'/2'
}
export function spawn(s,type,x,y){
 let [max,r,speed]=stats[type]
 max=Math.ceil(max*(s.hard?1.18:1))
 const a={type,x,y,max,hp:max,speed,r,id:++s.serial,dir:Math.PI/2,wait:.75+s.rand()*1.25,side:s.rand()<.5?1:-1,flash:0,stun:0,cycle:0,lock:0,beam:0,lunge:0}
 s.ships.push(a);return a
}
function effect(s,type,o,col,count=1,label=''){s.events.push({type,x:o.x,y:o.y,col,count,label})}
function pickup(s,o,amount=1){s.drops.push({...point(o.x,o.y),amount,life:19})}
function pay(s,n){
 const old=s.ore
 s.ore+=n;s.points+=n*30
 s.p.shield=Math.min(s.maxShield,s.p.shield+3*n)
 s.p.charge=Math.min(100,s.p.charge+7*n)
 if(old<8&&s.ore>=8)effect(s,'note',s.p,color.gold,1,'Сплав ×8 · Урон увеличен')
 if(old<18&&s.ore>=18)effect(s,'note',s.p,color.gold,1,'Сплав ×18 · Пушки стреляют быстрее')
}
function hit(s,a,damage){
 if(a.type==='boss'&&s.shielded)return
 if(a.type==='boss'&&!s.second&&a.hp-damage<=a.max*.52){
   // Even a charged shot must leave the shield phase playable.
   damage=a.hp-Math.ceil(a.max*.52)
   s.shielded=true;s.second=true
   for(let i of [-1,1]){
     let o=spawn(s,'gun',i*385,-65+i*185)
     // The first emitter tracks the pilot, the other covers the approach.
     // Destroying the tracker silences guided fire until the next fight.
     if(s.transfer&&i<0){o.backup=true;o.wait=1.2;effect(s,'warn',o,color.gold)}
     o.anchor=true;o.speed=0;o.r=31;o.hp=o.max=s.hard?350:270
     s.rocks=s.rocks.filter(r=>distance(o,r)>r.r+96)
   }
   effect(s,'note',a,color.gold,1,'«Страж» включил щит')
 }
 if(a.hp<=0)return
 a.hp-=damage;a.flash=.085
 effect(s,'spark',a,color.gold,3)
 if(a.hp<=0){
   effect(s,'boom',a,a.type==='boss'?color.gold:color.fire,a.type==='boss'?58:17)
   s.kills++;s.points+=a.type==='boss'?1500:a.speed===0?350:100
   pickup(s,a,a.r>30?3:1)
   if(s.transfer&&a.type==='relay'&&s.route==='jam'){
     const relay=s.ships.find(o=>o!==a&&o.type==='relay'&&o.hp>0)
     if(relay){
       relay.backup=true;relay.wait=.87
       effect(s,'note',relay,color.gold,1,'Второй ретранслятор наводит ракеты')
     }
   }
 }
}
function wound(s,n,reason){
 let p=s.p
 if(p.inv>0||p.hp<=0)return
 n=Math.round(n*(s.hard?1.42:1.03))
 const v=Math.min(n,p.shield)
 p.shield-=v;p.hp=Math.max(0,p.hp-(n-v));p.regen=4.2;p.inv=.27
 s.hitReason=reason
 effect(s,'hurt',p,v===n?color.ice:color.fire,10)
}
function shoot(s,from,dir,speed,damage,friendly=false,range=920,kind='normal'){
 const b={low:!!from.flak,high:!!(friendly&&s.high&&from===s.p),x:from.x,y:from.y,vx:Math.cos(dir)*speed,vy:Math.sin(dir)*speed,damage,friendly,dir,life:range/speed,kind}
 move(b,dir,from.r*.8)
 s.shots.push(b)
}
function towards(s,from,range){
 let best=range,mark=null
 for(const a of s.ships){
   if(a.hp<=0||(a.type==='boss'&&s.shielded))continue
   const d=distance(from,a)-a.r
   if(a.id===s.focus&&d<range)return a
   if(d<best){best=d;mark=a}
 }
 if(s.beast&&!s.grab&&distance(s.beast,from)-s.beast.r<best)return s.beast
 return mark
}
function pulse(s,echo=false){
 let p=s.p
 if(!echo){
  if(p.charge<99.99)return
  p.charge=0
  if(s.core===3)s.echo=1
 }
 if(s.core===1&&s.captures<2){
  const a=s.ships.filter(a=>a.hp>0&&a.speed&&a.type!=='boss'&&distance(a,p)<292+a.r).sort((a,b)=>distance(a,p)-distance(b,p))[0]
  if(a){
   s.ships.splice(s.ships.indexOf(a),1);s.captures++;wing(s)
   effect(s,'note',a,color.mint,1,'Корабль перешёл на вашу сторону')
   effect(s,'heal',a,color.mint,15)
  }
 }
 for(let b of s.shots)if(!b.friendly&&distance(p,b)<292)b.life=0
 for(let a of s.ships)if(distance(p,a)<292+a.r){
   hit(s,a,80)
   if(a.type!=='boss'){a.stun=1.6;a.lock=0;a.lunge=0}
 }
 for(const r of s.rocks)if(r.gold&&!r.dead&&r!==s.cutter&&distance(p,r)<292+r.r)crack(s,r)
 effect(s,'pulse',p,color.ice,22)
}
function crack(s,r){
 if(r.dead||r.deposit)return
 r.dead=true;if(r.gold)pickup(s,r,3);effect(s,'boom',r,r.gold?color.gold:'#afbbda',13)
}
function drift(s,dt){for(const r of s.rocks)if(r.vx){
   r.x+=r.vx*dt
   if(Math.abs(r.x)>s.wx+80)r.x=-Math.sign(r.x)*(s.wx+79)
   r.y=r.lane+r.x*.32
 }
}
const tools={pay,hit,crack,spawn,shoot,wound}
function pilot(s,dt,input){
 const p=s.p
 if(s.echo>0){s.echo-=dt;if(s.echo<=0)pulse(s,true)}
 for(const m of s.mines){
  m.life-=dt
  if(m.life<=0){
   for(const a of s.ships)if(distance(a,m)<164+a.r)hit(s,a,95)
   effect(s,'boom',m,color.gold,30)
  }
 }
 s.mines=s.mines.filter(m=>m.life>0)
 for(const key of ['inv','cd','reload','dash','regen'])p[key]=Math.max(0,p[key]-dt)
 if(!p.regen)p.shield=Math.min(s.maxShield,p.shield+dt*3.8)
 p.charge=Math.min(100,p.charge+dt*(4.6+(s.transfer?.swarm||0)))
 const x=input.x||0,y=input.y||0,mag=Math.hypot(x,y),dir=mag>.08?Math.atan2(y,x):p.dir
 if(input.boost&&!p.cd){
   p.dir=dir;p.cd=s.dashMax;p.inv=.36;p.dash=.192;p.parried=false;p.hitSet=new Set()
   if(s.core===2)s.mines.push({x:p.x,y:p.y,life:.86})
   effect(s,'dash',p,color.ice,9)
 }
 tickTools(s,input,dt,tools)
 if(p.dash){
   move(p,p.dir,dt*(s.roam?1360:915));p.vx=Math.cos(p.dir)*280;p.vy=Math.sin(p.dir)*280
   for(const a of s.ships)if(a.hp>0&&distance(a,p)<a.r+30&&!p.hitSet.has(a.id)){
     hit(s,a,s.kit===2?165:55);p.hitSet.add(a.id)
     if(s.kit===2)p.shield=Math.min(s.maxShield,p.shield+13)
   }
 }else{
   const speed=(nano(s.hive)?329:s.drill&&s.mod!==1?151:293)*(s.caravan?.caught?.79:1)
   p.vx+=(x/Math.max(1,mag)*speed-p.vx)*dt*7
   p.vy+=(y/Math.max(1,mag)*speed-p.vy)*dt*7
   p.x+=p.vx*dt;p.y+=p.vy*dt
 }
 for(const r of s.rocks){
   if(r.dead||s.high)continue
   const d=distance(r,p)
   if(d<r.r+13){
     if(p.dash&&r.gold&&!r.deposit){crack(s,r);continue}
     if(!p.dash){
      if(r.vx&&!s.roam&&!s.exit&&p.inv<=0){wound(s,7,'Астероид');r.vx*=-1}
      move(p,angle(r,p),r.r+13-d)
     }
   }
 }
 p.x=clamp(p.x,-s.wx,s.wx);p.y=clamp(p.y,-s.wy,s.wy)
 if(s.land)constrain(p,s.high)
 if(input.pulse)pulse(s)
 const mark=(input.mine||input.fire||s.railCd>.31)?null:towards(s,p,355)
 if(!p.dash&&!nano(s.hive)){
   const a=s.drill?.dir??s.scope?.dir??(mark?angle(p,mark):dir)
   p.dir+=Math.atan2(Math.sin(a-p.dir),Math.cos(a-p.dir))*Math.min(1,dt*16)
   if(mark&&!p.reload){
     const n=s.ore>=8?15:12
     if(s.kit===0){for(let z of [-.20,0,.20])shoot(s,p,a+z,742,n*.8,true,425)}
     else shoot(s,p,a,755,n,true,420)
     p.reload=(s.ore>=18?.151:.192)*(s.high?1.52:1)/(1+(s.transfer?.rack||0)/100)
     effect(s,'shot',p,color.ice)
   }
 }
 for(const f of s.friends){
   let a=s.t*1.65+f.i*Math.PI/2
   f.x=p.x+Math.cos(a)*68;f.y=p.y+Math.sin(a)*68
   const target=towards(s,f,415);f.reload-=dt
   if(target){f.dir=angle(f,target);if(f.reload<0){shoot(s,f,f.dir,690,f.captured?8:11,true,475,'ally');f.reload=f.captured?.68:.49}}
 }
 if(s.ally){
   let f=s.ally
   if(distance(f,p)>138)move(f,angle(f,p),dt*224)
   f.dir=angle(f,p);f.heal-=dt
   if(f.heal<=0&&distance(f,p)<260){f.heal=6;p.hp=Math.min(s.maxHp,p.hp+9);effect(s,'heal',p,color.mint,7)}
 }
}
function support(s,n){
 for(let i=0;i<n;i++){
   let a=s.rand()*TAU,at={x:s.p.x,y:s.p.y}
   move(at,a,552)
   if(Math.abs(at.x)>s.wx||Math.abs(at.y)>s.wy){at={x:s.p.x,y:s.p.y};move(at,a+Math.PI,530)}
   const z=s.rand()
   spawn(s,z<.46?'dart':z<.73?'ram':z<.86?'hunter':'gun',clamp(at.x,-s.wx,s.wx),clamp(at.y,-s.wy,s.wy))
 }
}
function ai(s,a,dt){
 const p=s.p,d=distance(p,a),dir=angle(a,p),boss=a.type==='boss'
 a.flash=Math.max(0,a.flash-dt);a.stun-=dt
 if(a.stun>0||a.hp<=0)return
 const rage=boss&&a.hp<a.max*.5
 if(!a.beam&&!a.lock&&!a.lunge&&tactics(s,a,d,dt))return
 if(a.beam>0){
   a.beam-=dt
   let delta=dir-a.dir
   if(d<990&&Math.cos(delta)>0&&Math.abs(Math.sin(delta)*d)<24)wound(s,23,'Луч «Стража»')
 }else if(a.lock>0){
   a.lock-=dt
   if(a.lock<=0){
     if(boss){a.beam=.39;effect(s,'beam',a,color.fire)}
     else a.lunge=.55
   }
 }else if(a.lunge>0){move(a,a.dir,dt*608);a.lunge-=dt}
 else{
   a.dir=dir
   if(d>(boss?940:725)&&!(boss&&s.shielded))return
   if(a.speed&&!(boss&&s.shielded)){
     const ideal=boss?240:a.type==='hunter'?422:a.type==='gun'?270:a.type==='ram'?140:176
     move(a,dir,clamp((d-ideal)/97,-.66,1)*dt*a.speed)
     move(a,dir+1.57,dt*a.speed*a.side*(boss?.65:.59))
   }
   a.wait-=dt
   if(boss&&s.transfer&&s.shielded&&a.wait<=0&&d>=580&&d<870){
     a.lock=1.15;a.wait=1.55;effect(s,'warn',a,color.fire)
   }else if(a.wait<=0&&d<(a.backup?710:580)){
     a.cycle++
     const lead=angle(a,{x:p.x+p.vx*Math.min(d/310,.72)*.67,y:p.y+p.vy*Math.min(d/310,.72)*.67})
     if(boss){
       if(a.cycle%3===0){a.lock=rage?.73:.97;a.wait=1.35;effect(s,'warn',a,color.fire)}
       else if(a.cycle%3===2){
         const n=rage?24:18
         for(let i=0;i<n;i++)shoot(s,a,dir+i*TAU/n,185,12)
         a.wait=.97
       }else{
         for(let i=-2;i<=2;i++)shoot(s,a,lead+.24*i,rage?318:268,14)
         a.wait=.85
       }
     }else if(a.type==='hunter'){
       shoot(s,a,dir,181,17,false,826,'missile');a.wait=2.92;effect(s,'warn',a,color.gold)
     }else if(a.type==='ram'){a.dir=lead;a.lock=.68;a.wait=1.72}
     else if(a.type==='dart'){shoot(s,a,lead,311,11);a.wait=1.36+s.rand()*.53}
     else if(a.backup){
       if(!a.volley){
         for(const side of [-1,1])shoot(s,a,dir+side*.52,190,16,false,980,'missile')
         effect(s,'warn',a,color.gold)
       }else for(const side of [-1,0,1])shoot(s,a,lead+side*.26,264,11)
       a.volley=!a.volley;a.wait=1.65
     }
     else if(a.type==='node'||a.type==='relay'){
       for(let i=0;i<13;i++)shoot(s,a,dir+TAU*i/13,175,10)
       a.wait=2.56
     }else{
       for(let i of [-1,0,1])shoot(s,a,lead+i*.29,235,12)
       a.wait=2.1
     }
   }
 }
 if(!boss&&a.speed>0){
   for(const r of s.rocks){let diff=r.r+a.r-distance(r,a);if(diff>0)move(a,angle(r,a),diff)}
   for(const o of s.ships)if(o!==a){
     let diff=o.r+a.r+7-distance(o,a)
     if(diff>0)move(a,angle(o,a),diff*.45)
   }
 }
 a.x=clamp(a.x,-s.wx,s.wx);a.y=clamp(a.y,-s.wy,s.wy)
 if(d<a.r+p.r&&!p.dash){
   if(a.speed)wound(s,a.lunge>0?22:14,names[a.type])
   move(p,dir,(a.r+p.r-d)+2)
   if(a.lunge>0){a.lunge=0;a.stun=1}
 }
}
function ballistics(s,dt){
 for(const b of s.shots){
   const tick=!b.friendly&&s.counter>0?dt*.34:dt
   b.life-=tick;if(b.life<=0)continue
   if(b.kind==='missile'&&!b.friendly){
     const delta=angle(b,s.p)-b.dir
     b.dir+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-tick*1.55,tick*1.55)
     b.vx=Math.cos(b.dir)*192;b.vy=Math.sin(b.dir)*192
   }
   b.x+=b.vx*tick;b.y+=b.vy*tick
   if(s.land&&ridgeAt(b.x,b.y,b.high,0)){b.life=0;effect(s,'spark',b,color.gold,3);continue}
   if(s.beast&&strike(s,b))continue
   let wall=b.high?null:s.rocks.find(r=>!r.dead&&distance(b,r)<r.r)
   if(wall){
     if(['shipyardBrace','yardWreck'].includes(wall.kind)){b.life=0;effect(s,'spark',b,color.gold,2);continue}
     if((wall===s.cutter&&wall.cut>0)||(wall.vein&&s.stage===0&&s.t<8)){b.life=0;effect(s,'spark',b,color.gold,2);continue}
     wall.wear=(wall.wear||0)+b.damage
     if(wall.wear>(wall.gold?28:70)) {if(wall.gold)crack(s,wall);else{wall.dead=true;effect(s,'boom',wall,'#bcaddd',10)}}
     b.life=0;effect(s,'spark',b,color.gold,2);continue
   }
   if(b.friendly){
     const a=s.ships.find(a=>a.hp>0&&!(s.shielded&&a.type==='boss')&&distance(a,b)<a.r+5)
     if(a&&!(a.type==='boss'&&s.shielded)){
       hit(s,a,b.damage);b.life=0
       if(s.core===0&&b.kind==='normal'&&++s.volley%4===0){
        const others=s.ships.filter(o=>o!==a&&o.hp>0&&distance(a,o)<295).sort((x,y)=>distance(a,x)-distance(a,y)).slice(0,2)
        for(const z of others){
         s.events.push({type:'arc',x:a.x,y:a.y,x2:z.x,y2:z.y,col:color.ice})
         hit(s,z,32)
        }
       }
     }
   }else if(!(s.high&&b.low)&&distance(s.p,b)<(s.p.dash?43:18)){
     if(s.p.dash){
       b.friendly=true;b.vx*=-2;b.vy*=-2;b.dir+=Math.PI;b.damage=34;b.life=1.2
       if(b.kind==='missile'){
         const target=towards(s,s.p,650)
         if(target){b.dir=angle(b,target);b.vx=Math.cos(b.dir)*524;b.vy=Math.sin(b.dir)*524}
         b.damage=116
       }
       s.deflections++
       if(!s.p.parried){
         s.p.parried=true;s.counter=.68;s.p.charge=Math.min(100,s.p.charge+18)
         s.p.cd*=.6;s.points+=65
         effect(s,'parry',s.p,color.ice,17)
         effect(s,'note',s.p,color.ice,1,'Отражение · Время замедлено')
       }
       effect(s,'spark',b,color.ice,5)
     }else{wound(s,b.damage,b.kind==='missile'?'Самонаводящаяся ракета':'Плазменный залп');b.life=0}
   }
 }
 s.shots=s.shots.filter(b=>b.life>0)
 for(const o of s.drops){
    const d=distance(s.p,o);o.life-=dt
    if(d<205)move(o,angle(o,s.p),dt*(550-d))
    if(d<29){pay(s,o.amount);o.life=0;effect(s,'collect',o,color.gold,4)}
 }
 s.drops=s.drops.filter(o=>o.life>0)
 s.rocks=s.rocks.filter(r=>!r.dead)
 s.ships=s.ships.filter(a=>a.hp>0)
 if(s.shielded&&!s.ships.some(a=>a.anchor)){s.shielded=false;effect(s,'note',s.p,color.mint,1,'Щит пробит. Атакуйте крейсер!')}
}
export function step(s,input={},dt=1/60){
 if(s.mode!=='play')return
 s.t+=dt;s.time+=dt;s.counter=Math.max(0,s.counter-dt);drift(s,dt)
 const base=s.events.length
 input=updateOrbitSwarm(s,input,dt,{hit,effect})
 if(!s.campaign||!before(s,input,dt,tools))pilot(s,dt,input)
 for(const a of s.ships)if(!s.campaign||!intercept(s,a,dt,tools))ai(s,a,s.counter>0?dt*.34:dt)
 ballistics(s,dt)
 if(s.campaign)after(s,dt,tools,base)
 if(s.roam){
   for(const b of s.beacons)if(!b.found&&distance(s.p,b)<99){
     b.found=true;s.discoveries++
     effect(s,'gate',b,color.mint,24)
     effect(s,'note',b,color.mint,1,s.discoveries===3?'Для боевых вылетов открыт модуль «Эхо»':b.label+' · Сигнал принят')
   }
   return
 }
 if(!s.p.hp){s.mode='lost';effect(s,'boom',s.p,color.fire,32);return}
 if(s.land)return
 if(isShipyard(s)){tickShipyard(s,dt,{effect});return}
 if(isCaravan(s)){tickCaravan(s,dt,{effect,spawn});return}
 if(s.ark){
   if(distance(s.ark,s.p)<182&&!s.ships.some(a=>a.decoder)){
     s.ark.repair=Math.min(1,s.ark.repair+dt/(s.route==='ghost'?9:17))
     if(s.ark.repair>=1){effect(s,'heal',s.ark,color.mint,17);s.ark=null;s.points+=600}
   }
 }
 if(!s.exit&&!objectives(s).length){
   s.exit={...s.home}
   effect(s,'gate',s.exit,color.mint,32)
   if(s.stage===2){
     s.ships=[];s.shots=[];s.p.inv=99
     if(s.campaign){s.beast=null;s.grab=false;s.falls=[];s.drill=null}
   }
 }
 if(s.exit){
   if(!s.grab&&distance(s.p,s.exit)<80){
     s.points+=400
     s.mode=routeExit(s)||['route','kit','won'][s.stage]
     effect(s,'gate',s.exit,color.ice,20)
   }
 }else{
   s.timer-=dt
   if(s.timer<=0){
     s.timer=s.stage===1&&s.ark?5.8:9.5
     if(s.ships.length<8&&!(s.stage===2&&sabotage(s)))support(s,s.hard?3:2)
   }
 }
}
