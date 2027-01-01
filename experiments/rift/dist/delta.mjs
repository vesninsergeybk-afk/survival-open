import {inPit,fracture,shelf} from './bedrock.mjs'
import {occluded,active as colActive,belongs as colBelongs,validate as colValid,sweep as colSweep,crossed as colCross} from './colossus.mjs'
import {missionAction,missionTarget,missionTask,missionUse,failLaunch,enterOrbit,choose,advanceMission,strikePart,restoreOrbitLock} from './expedition.mjs'
import {isLab,executeTactical,wingStep} from './nanotactics.mjs'
import {cost,points,initProgress,practice,earn,recover,kitHit,trained} from './progress.mjs'
import {approach as attackRun,lead,burst,fireBursts,evadeFlock} from './flight-ai.mjs'
import {bodies} from './motion.mjs'
import {localTrees,thicken,weatherStep,fall as fellTree,sweep} from './biosphere.mjs'
import {corrosion,designate,firefront} from './pilot.mjs'
import {salvo,comet,fireRack,purge,advance,reverseOne,pulseInput,spareReturn} from './salvo.mjs'
import {bomb,fall,iva as ivaPoint,branches,need,addWings,anchor,nano,approach,busy,scene,meet,sideTarget,sideGoal,wings,sequence} from './wings.mjs'
import {peaks,shore} from './atlas.mjs'
import {microRadioPublish as send,microRadioAdvance as receive} from './network.mjs'
import {randomFor} from './flight.mjs'
import {advanceFire,spill,flashover} from './wildland.mjs'
import {disturb,ripple} from './water.mjs'
const {cos,sin,PI,hypot,min,max,abs,atan2}=Math
const TAU=2*PI,clamp=(x,l=0,h=1)=>max(l,min(h,x))
export const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const dir=(a,b)=>atan2(b.y-a.y,b.x-a.x),turn=a=>atan2(sin(a),cos(a))
const at=(x,y,label)=>({x,y,label})
export const dock=at(-780,2250,'Ремонтный док'),cache=at(-380,1600,'Арсенал'),pad=at(0,300,'Стартовый стол')
export const zones=[at(-2940,-360,'Бастион'),at(2890,500,'Грот'),at(470,-2570,'Радар')]
export const ruins=[at(-3020,2280,'Верфь'),at(3230,-2090,'Обсерватория'),at(-2020,-2550,'Бункер'),at(2460,2450,'Питомник')]
export const names=['Бастион','Грот','Конвой']
export const powers=[
 'Импульс возвращает снаряды противнику.',
 'После рывка враги три секунды охотятся за двойником.',
 'Импульс перенаправляет залп на передатчик дозора.'
]
export const paths=[
 ['Комета','Дальний пуск','Дальность 555 → 700 м. Радиус 106 → 146 м. В осаде ещё +20 м.','Близнецы','Второй взрыв через 0,19 с накрывает ближний край зоны. Урон 54, в осаде 86.','Криоядро','Взрыв примораживает на 2,6 с.','Каскад','Гибель цели вызывает ещё один взрыв.'],
 ['Резак','Фокус','Дальность 254 м. Время добычи 1,54 → 0,94 с. Режет щупальце вдвое быстрее.','Перелив','Срез щупальца или добыча чинит 22 корпуса.','Разряд','Луч бьёт до трёх соседних целей.','Бур','Двойной урон Пожирателю. Жилы дают ещё 2 сплава.'],
 ['Турели','Пара','Две установки вместо одной. Каждая даёт очередь из трёх выстрелов, затем остывает 2,15 с.','Перехват','Снаряды до 145 м. Управляемые ракеты до 205 м, по одной каждые 0,32 с. Осадный удар проходит.','Перекрёсток','Между турелями возникает режущий луч.','Сервис','В радиусе 181 м одна турель чинит 7 ед. корпуса в секунду, две — 10.'],
 ['Корпус','Броня','+35 прочности и ремонт на 35.','Заслон','Щит держит ещё 35 урона.','Сброс','Рывок снимает захват ракет и оглушает врагов.','Второй шанс','Один аварийный перезапуск с 60 ед. корпуса.'],
 ['Рельса','Стабилизатор','Вдвое короче перезарядка.','Гарпун','Останавливает подвижную цель на 1,4 с. По той же цели срабатывает раз в 3 с.','Шунт','Первое попадание за выстрел возвращает 4 ед. щита.','Гром','Рельса вызывает взрыв в точке попадания.']
,...branches]
export {cost,points}
export function equip(s,rack){
 if(!s.armed||s.hive.left||s.hive.stand||s.salvos.some(b=>!b.enemy))return false
 s.rack=!!rack;s.weapon=rack?'missile':'rail';checkpoint(s);return true
}
export function canBuy(s,i,k){
 const a=s.mods[i]
 return !!a&&Number.isInteger(i)&&Number.isInteger(k)&&k>=0&&k<=3&&s.mode==='play'&&!s.ending&&!need(s,i,k)&&s.armed&&!a.includes(k)&&s.ore>=cost[k]&&s.insight>=points[k]&&
 (k===0||k===3&&a.length===2||k>0&&k<3&&a.length===1)
}
export function buy(s,i,k){
 if(!canBuy(s,i,k))return false
 initProgress(s).paid[i+'-'+k]={ore:cost[k],xp:points[k]}
 s.mods[i].push(k);s.ore-=cost[k];s.insight-=points[k]
 if(i===3&&k===0){s.maxHp+=35;s.p.hp+=35}
 if(i===3&&k===1){s.maxShield+=35;s.p.shield+=35}
 checkpoint(s);return true
}
const has=(s,i,k=0)=>s.mods[i].includes(k)
const near=(p,list,maxD=Infinity)=>{let b=null;for(const a of list){let d=dist(p,a);if(d<maxD){b=a;maxD=d}}return b}
function rand(s){return (s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296}
const cyan='#79f4ff',gold='#ffd46f',red='#ff7153',pink='#ff79c8'
function fx(s,type,o,col=cyan,count=6,more={}){
 s.events.push({x:o.x,y:o.y,z:o.z??(o===s.beast?54:s.p.z),type,col,count,...more})
}
function say(s,text,time=4){s.notice=text;s.until=s.t+time}
function radio(s,text){
 if(s.t<s.radioAt)return
 s.radioAt=s.t+2.7;s.radio=text;s.transmit=s.t+3.4;fx(s,'radio',s.p)
}
function checkpoint(s){s.saveId++}
export function retry(data){
 const s=restore(data)
 // Do not change the stored state. Give the player time to disengage
 // before resolving the incoming shots from a dangerous checkpoint.
 s.p.inv=max(s.p.inv,2.8)
 s.p.dash=0;s.dashAt=s.t;s.latch=false
 if(s.grip){s.grip=0;s.cut=0;if(s.beast)s.beast.cool=s.t+2.8}
 say(s,s.fixed?'Повтор · 2,8 с защиты. Рывок готов.':'Повтор · 2,8 с защиты.',2.7)
 return s
}
export function snapshot(s){
 const {net,events,drill,...rest}=s
 // Older clients know how to fly a lance, but cannot resolve a rebound.
 const missiles=s.missiles.map(m=>m.kind==='rebound'?{...m,kind:'lance',returning:true}:m)
 return JSON.stringify({...rest,missiles,events:[],drill:null})
}
export function restore(data){
 const s=JSON.parse(data)
 if(colBelongs(s)&&!colValid(s))throw Error('colossus save')
 if(s.rev!==5||!s.p||!s.mods||!Array.isArray(s.ships))throw Error('save')
 // Before the tether fix, a detached battery was also saved as still towed.
 // The pickup in goal is authoritative; keep it and clear only the stale tether.
 if(s.mission?.orbit&&s.mission.phase==='take'&&s.mission.cargo)s.mission.cargo=null
 if(!s.felled&&s.scars?.length){
  s.felled={}
  for(const a of s.scars)topple(s,a)
 }
 addWings(s);initProgress(s);restoreOrbitLock(s)
 for(const m of s.missiles)if(m.returning){m.kind='rebound';delete m.returning}
 s.net={};for(const a of s.ships)delete a._microSeenPackets
 s.latch=false
 // The original drill has four known starting positions. Only recover
 // living participants, never recreate defeated enemies from an old save.
 if(s.intercept&&!s.crossing){
  const indices=new Set(['guard:2220:409','flank:2330:588','gun:2390:660','walker:1250:560'])
  const alive=s.ships.filter(a=>a.hp>0&&indices.has([a.type,a.homeX,a.homeY].join(':')))
  for(const a of alive)a.river=true
  s.crossing={since:17,kills:4-alive.length,cleared:alive.length?0:1}
 }
 // Old checkpoints keep damage and destroyed units. Refit surviving outpost sentries once.
 if(!s.ballistics91){
  for(const a of s.ships)if(a.type==='walker'&&!a.heavy&&a.hp>0&&
   (ruins.some(o=>a.homeX===o.x-150&&a.homeY===o.y+105)||a.homeY===zones[2].y+70&&abs(a.homeX-zones[2].x)===260)){
   const hp=Math.ceil(164*a.hp/a.max);Object.assign(a,armour(),{hp})
  }
  s.ballistics91=true
 }
 if(typeof s.hive.primed!=='object')s.hive.primed=false
 return s
}
const specs={walker:[62,23,14],scout:[59,19,43],flank:[85,22,43],interceptor:[84,25,134],gun:[226,32,21],core:[446,69,34],bird:[38,18,43],carrier:[540,38,134],jammer:[125,26,43],guard:[111,24,43]}
export function unit(s,type,x,y,extra={}){
 let [hp,r,z]=specs[type],id=++s.serial
 const a={type,id,serial:id,x,y,hp,max:hp,r,z,dir:PI/2,vx:0,vy:0,homeX:x,homeY:y,fire:s.t+.8+rand(s),stun:0,next:0,...extra}
 s.ships.push(a);return a
}
const armour=()=>({heavy:true,max:164,hp:164,r:33})
export function create(seed=731){
 const p={x:0,y:3000,vx:0,vy:0,r:16,dir:-2.3,z:43,hp:38,shield:0,inv:2,dash:0,charge:100}
 const s={rev:5,ballistics91:true,delta:true,seed,t:0,mode:'play',p,maxHp:100,maxShield:30,land:true,wx:4100,wy:3400,kit:-1,net:{},events:[],ships:[],serial:0,
 waves:[],nextWake:0,scars:[],falls:[],pods:[],friends:[],rocks:[],blocks:[],shots:[],links:[],trails:[],trees:[],drops:[],flocks:[],rain:0,high:false,lift:0,
 fixed:false,armed:false,ore:0,kills:0,way:0,carrying:-1,delivered:[false,false,false],cells:zones.map((o,i)=>({...o,i,free:false})),found:[],mods:paths.map(()=>[]),weapon:'rail',
 saveId:0,radioAt:0,transmit:0,lastHit:-20,nextFire:0,nextAuto:0,nextWave:0,nextCut:0,nextSmoke:0,dashAt:0,pulseAt:0,towerAt:0,routeTime:0,entry:0,cut:0,grip:0,spent:false,
 conv:false,scan:false,signal:0,convStopped:0,alarm:0,opened:false,stolen:false,patrol:0,birdKills:0,manual:0,kicks:0,served:0}
 for(const [x,y] of [[-292,2988],[-650,2760],[-924,2566],[-178,2440],[455,2900],[-1170,2120],[325,1600]])unit(s,'walker',x,y)
 for(const [i,o] of zones.entries()){
  if(i===0){
   unit(s,'core',o.x,o.y)
   for(let j=0;j<2;j++)unit(s,'gun',o.x+(j?1:-1)*396,o.y+(j?1:-1)*142,{relay:true,hp:248,max:248})
   for(let j=0;j<4;j++){
    const a=PI*.25+j*PI/2
    unit(s,'gun',o.x+cos(a)*252,o.y+sin(a)*252,{aa:j%2===0})
   }
   for(let j=0;j<3;j++)unit(s,'guard',o.x+sin(2*j)*402,o.y+cos(2*j)*402,{sector:0})
  }
  if(i===1)for(let j=0;j<54;j++){
   const a=j*2.39996,r=165+rand(s)*318
   unit(s,'bird',o.x+r*cos(a),o.y+r*sin(a),{dir:a+1.57,sector:1,z:j%5?43:134,phase:a,flock:j%3,roost:true})
  }
  if(i===2){
   for(let j=0;j<2;j++)unit(s,'walker',o.x+260*(j?1:-1),o.y+70,armour())
   unit(s,'carrier',o.x-850,o.y-285)
   for(let j=0;j<5;j++)unit(s,j===0?'jammer':j%2?'interceptor':'flank',o.x-850+j*69,o.y-202,{escort:j+1})
  }
 }
 for(const [j,o] of ruins.entries()){
  for(let k=0;k<j%3+1;k++)unit(s,'walker',o.x-150+150*k,o.y+105,k===0?armour():{})
 }
 for(const [x,y] of [[-1305,1640],[40,1290],[915,826],[1600,352],[-2250,85],[-2220,-1120],[680,-1610],[2390,980],[-515,1040],[1010,2620],[-2390,2140],[2670,-2310],[-2190,-2200],[-1030,-1880],[1030,-2250],[2640,1520],[1560,-630]]){
  if(shore(x,y)>30&&!rockAt(x,y,0))s.rocks.push({x,y,r:34,idx:s.rocks.length%8,gold:true,cut:0})
 }
 for(const o of [dock,...ruins,...zones]){
  for(let j=0;j<9;j++){
   let x=o.x+cos(j*.48+.9)*324,y=o.y+sin(j*.48+.9)*288
   if(shore(x,y)>0&&!rockAt(x,y,0))s.blocks.push({x,y,r:26,hp:43,powder:j%3===0})
  }
 }
 addWings(s);initProgress(s);return s
}
// Isolated playtest entrance. The ordinary campaign keeps the cove unmarked.
export function estuary(){
 const s=create()
 s.fixed=s.armed=true;s.ore=8;s.insight=3;s.siegeUnlocked=true;s.t=17
 Object.assign(s.p,{x:2110,y:-484,dir:-.92,hp:s.maxHp,shield:s.maxShield})
 s.hive.marked=true
 return s
}
// A playable fork for comparing the encounter without replaying the cove.
// With two batteries installed, the Bastion and the usual finale remain live.
export function radar(){
 const s=estuary()
 Object.assign(s,{way:2,seen:true,t:42,delivered:[true,true,false],birdKills:40,weapon:'missile',rack:true,ore:16,insight:4})
 Object.assign(s.p,{x:168,y:-134,hp:97,shield:30,dir:-1.45})
 s.hive.marked=false;s.mods[7]=[0];s.mods[2]=[0,1]
 s.cells[0].free=s.cells[1].free=true
 s.ships=s.ships.filter(a=>a.type!=='core'&&!a.relay&&a.sector!==0&&a.type!=='bird')
 weatherStep(s,0)
 return s
}
export function grotto(){
 const s=estuary()
 Object.assign(s,{way:1,weapon:'missile',rack:true,t:49,ore:13,insight:3})
 Object.assign(s.p,{x:2280,y:595,dir:-.16})
 s.mods[7]=[0];s.mods[2]=[0,1];s.hive.marked=false
 weatherStep(s,0)
 return s
}
export function rangeFlight(){
 const s=estuary()
 Object.assign(s.p,{x:1770,y:500,dir:-.15,inv:0})
 Object.assign(s,{way:1,rangeFlight:true,ore:9,insight:2,weapon:'missile',rack:true})
 s.mods[7].push(0);s.hive.marked=false
 unit(s,'guard',2220,409,{fire:s.t+3,river:true})
 unit(s,'flank',2330,588,{fire:s.t+3.75,river:true})
 unit(s,'gun',2390,660,{fire:s.t+5.25,river:true})
 say(s,'Дайте залп. Затем летите от ракет, чтобы сбросить ловушки.',5)
 return s
}
// A separate save for entering the river fight as the storm passes.
export function intercept(){
 const s=rangeFlight()
 s.silence=s.t+10
 s.intercept=true
 s.mods[2]=[0,1]
 const guard=s.ships.find(a=>a.type==='guard'&&a.x===2220)
 guard.fire=s.t+1.35
 unit(s,'walker',1250,560,{...armour(),fire:s.t+4,river:true})
 s.crossing={since:s.t,kills:0}
 unit(s,'gun',2010,10,{aa:true,fire:s.t+2})
 say(s,'Слева шагоход. Ударьте «Кометой» перед ним.',2.4)
 return s
}
export function wildfire(){
 const s=rangeFlight()
 // Start before the squall so a first pass shows impact, spread, then cooling.
 s.t=2;s.nextAuto=19;s.wildfire=true;s.fireDemo=1;s.silence=22;weatherStep(s,0)
 unit(s,'walker',1205,615,{...armour(),river:true})
 s.crossing={since:17,kills:0}
 for(const a of s.ships){
  a.fire=23+(a.id%4)
  if(a.river&&a.type!=='gun'){a.stun=17;if(a.type!=='walker')a.x+=235}
 }
 Object.assign(s.p,{x:1870,y:559,dir:-1.9})
 const wreck={type:'guard',x:1470,y:307,z:134,dir:.37,vx:171,vy:78,r:24}
 crash(s,wreck,false)
 say(s,'Дозор падает на левый берег. Держитесь выше огня.',5)
 return s
}
export function breach(){
 const s=estuary()
 Object.assign(s.p,{x:91,y:240,dir:-.56})
 Object.assign(s,{t:34.5,delivered:[false,true,true],scan:true,breach:true,entryScene:.001,ore:12})
 Object.assign(s.hive,{stage:'done',won:true,found:true,gift:true,marked:false,memory:'hunt',eaten:36,seals:3})
 s.ships=s.ships.filter(a=>a.type!=='bird'&&a.type!=='carrier'&&!a.escort)
 for(let j=1;j<=2;j++)s.cells[j].free=true
 unit(s,'walker',-218,176,{dir:.22})
 unit(s,'walker',-142,449,{dir:-.71})
 unit(s,'guard',496,-234,{dir:2.33})
 unit(s,'scout',687,152,{dir:2.92})
 s.patrol=0
 return s
}
export function rockAt(x,y,z,broken=false){
 return peaks.find(([u,v,r,h],j)=>(j||!broken)&&h>z+7&&(x-u)**2+(y-v)**2<(.88*r+12)**2)
}
function constrain(o,broken){
 const b=rockAt(o.x,o.y,o.z,broken)
 if(!b)return
 const [x,y,r]=b,d=atan2(o.y-y,o.x-x)
 o.x=x+cos(d)*(.88*r+13);o.y=y+sin(d)*(.88*r+13)
}
function visible(a,b){
 const dx=b.x-a.x,dy=b.y-a.y
 for(const [x,y,r,h] of peaks){
  if(h<=min(a.z,b.z)||x<min(a.x,b.x)-r||x>max(a.x,b.x)+r||y<min(a.y,b.y)-r||y>max(a.y,b.y)+r)continue
  const k=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1))
  if(h>a.z+(b.z-a.z)*k&&(a.x+dx*k-x)**2+(a.y+dy*k-y)**2<(.74*r)**2)return false
 }
 return true
}
export function count(s){return s.delivered.filter(Boolean).length}
export function atRiver(s){
 return !!s.crossing&&!s.crossing.cleared&&!s.ending&&!s.entryScene&&!s.grip&&
  s.way===1&&s.carrying<0&&s.hive.stage!=='battle'&&hypot(s.p.x-1770,s.p.y-500)<1040
}
export function target(s){
 if(s.mission)return missionTarget(s)
 if(atRiver(s)){
  const a=near(s.p,s.ships.filter(a=>a.river&&a.hp>0))
  if(a)return {...a,label:a.heavy?'Шагоход':a.type==='gun'?'Батарея':'Дозор'}
 }
 if(s.breach&&s.beast&&!s.entryScene&&!s.ending&&s.carrying<0&&dist(s.beast,s.p)<986)return {...s.beast,z:54,r:85,label:'Пожиратель'}
 const q=!s.ending&&!s.entryScene&&s.carrying<0&&sideTarget(s)
 if(q)return q
 if(!s.fixed)return dock
 if(!s.armed)return cache
 if(s.seekKit&&!s.siegeUnlocked&&s.carrying<0&&s.rocks.length)return {...near(s.p,s.rocks),label:'Опоры'}
 if(s.carrying>=0||count(s)===3)return pad
 if(s.way>=3)return ruins[s.way-3]
 if(!s.way&&relays(s))return {...near(s.p,s.ships.filter(o=>o.relay&&o.hp>0)),label:'Узел щита'}
 if(s.way===2&&!s.cells[2].free&&s.scan)return {...(s.ships.find(a=>a.type==='carrier')||s.cells[2]),label:'Конвой'}
 return s.cells[s.way]
}
export function task(s,touch=true){
 if(s.mission)return missionTask(s)
 if(s.fireDemo&&s.t<17&&atRiver(s))return s.t<5.5?'Следите за левым берегом':s.t<8?'Второй корабль падает в реку':s.scars.some(a=>a.burn)?'Держитесь выше огня':'Приготовьтесь к атаке дозора'
 if(atRiver(s))return 'Очистите переправу · '+s.crossing.kills+'/4'
 if(s.entryScene)return s.rescued?'Связь установлена · Дозор 07':s.entryScene<6.4?'Пожиратель схватил разведчика':'Сигнал потерян'
 if(s.evac&&s.ending<22)return s.evac.safe?'Борт 0'+s.evac.n+' ушёл от удара':s.evac.lost?'Борт 0'+s.evac.n+' потерян':'Прикройте эвакуацию · Борт 0'+s.evac.n
 if(s.ending)return s.ending<6?'Пусковой цикл':s.ending<11?'Обнаружено сканирование':s.ending<23?'Орбитальный удар':'Уход с поверхности'
 if(s.grip)return s.hive.gift&&!s.hive.cool&&s.carrying<0?'Захват! Включите Рой или резак':'Захват! Удерживайте резак'
 if(s.breach&&s.beast&&s.carrying<0&&dist(s.beast,s.p)<986)return s.hive.left?(dist(s.beast,s.p)<146+min(s.hive.mass*1.35,69)+(has(s,6,2)?42:0)?(touch?'Удерживайте «Сжать»':'Удерживайте пробел'):'Ведите Рой к Пожирателю'):s.hive.cool>0?'Рой заряжается · Уходите на высоту':'Пожиратель · Включите Рой'
 if(s.carrying<0&&sideGoal(s))return sideGoal(s)
 if(!s.fixed)return 'Доберитесь до ремонтного дока'
 if(!s.armed)return 'Заберите «Комету» и турель'
 if(s.seekKit&&!s.siegeUnlocked&&s.carrying<0&&s.rocks.length)return 'Добывайте руду, чтобы собрать опоры'
 if(s.carrying>=0)return 'Доставьте аккумулятор на стол'
 if(count(s)===3)return 'Запустите стартовый стол'
 if(s.way>=3)return 'Осмотрите руины'
 if(s.cells[s.way].free)return 'Подберите аккумулятор внизу'
 if(s.way===0)return relays(s)?'Разбейте узлы щита · '+(2-relays(s))+'/2':'Пробейте реактор «Кометой»'
 if(s.way===1)return 'Отгоните стаю от грота · '+min(40,s.birdKills)+'/40'
 return s.scan?'Остановите конвой «Кометой»':'Перехватите сигнал радара'
}
function selectNext(s){
 const i=s.delivered.findIndex(x=>!x)
 s.way=i<0?0:i
}
export function context(s){
 const p=s.p,d=o=>dist(p,o)
 if(s.ending||s.mode!=='play'||busy(s.hive)||scene(s.hive)||nano(s.hive))return null
 if(s.mission&&s.mission.phase!=='return')return missionAction(s)
 if(!s.grip&&!s.mission&&approach(s))return {key:'iva',o:ivaPoint,label:'Слушать'}
 if(s.beast&&d(s.beast)<(has(s,1)?254:174)&&(!s.high||s.grip))return {key:'cut',label:s.grip?'Освободиться':'Щупальце',o:s.beast}
 if(d(dock)<148&&(!s.fixed||s.p.hp<s.maxHp&&s.t>=s.served))return {key:'dock',o:dock,label:s.fixed?'Ремонт':'Запуск'}
 if(s.fixed){
  if(!s.armed&&d(cache)<115)return {key:'cache',o:cache,label:'Забрать'}
  if(d(pad)<165&&(s.carrying>=0||count(s)===3))return {key:'pad',o:pad,label:s.carrying>=0?'Вставить':'Взлёт'}
  if(s.armed){
   if(s.carrying<0)for(const o of s.cells)if(o.free&&!s.delivered[o.i]&&d(o)<144)return {key:'cell',o,label:'Взять'}
   if(!s.scan&&!s.cells[2].free&&d(zones[2])<158)return {key:'scan',o:zones[2],label:'Взлом'}
   for(const [i,o] of ruins.entries())if(!s.found.includes(i)&&d(o)<124)return {key:'find',i,o,label:'Искать'}
  }
  const r=near(p,s.rocks,has(s,1)?254:163)
  if(r)return {key:'mine',o:r,label:'Добыча'}
 }
 return null
}
function repair(s,n){s.p.hp=min(s.maxHp,s.p.hp+n)}
function reward(s,n){s.ore+=n;s.gain={t:s.t,n};fx(s,'collect',s.p,gold)}
function use(s,a){
 const {key,o,i}=a
 // The generic gate wave remains visual. These Colossus actions own a
 // separate sound that is emitted only after the actual operation succeeds.
 const ownCue=key==='mission'&&colActive(s)&&['basalt','dyke','pier','breach','wake'].includes(a.action)
 fx(s,'gate',o,cyan,6,ownCue?{audioKey:'silent'}:{})
 switch(key){
  case 'mission':missionUse(s,wingAPI);return
  case 'mount':equip(s,!s.rack);return
  case 'iva':meet(s);return
  case 'dock':
   if(!s.fixed){s.fixed=true;s.patrol=s.t+1.6;s.entry=s.t;reward(s,1);say(s,'Связь восстановлена. Арсенал за перевалом.')}
   else say(s,'Ремонт завершён')
   s.p.hp=s.maxHp;s.p.shield=s.maxShield;s.served=s.t+16;fx(s,'dock',o);break
  case 'cache':
   s.armed=true;earn(s,2,'Арсенал');reward(s,5);s.seekKit=!s.siegeUnlocked
   say(s,'«Комета» → точка на карте. Ракетная кассета ждёт в ангаре.',6);break
  case 'cell':
   s.carrying=o.i;s.way=o.i;reward(s,1);repair(s,15);s.p.shield=min(s.maxShield,s.p.shield+12);s.p.inv=max(s.p.inv,1.3);s.nextWave=s.t+2;s.ambush=true
   say(s,'Груз закреплён. Скорость снижена. Возвращайтесь к столу.');break
  case 'pad':
   if(s.carrying<0){if(!s.quarryDone){failLaunch(s,wingAPI);return} s.mission=null;s.strike=null;s.orbital=null;s.ending=.001;purge(s);s.shots=[];s.beast=null;s.p.x=pad.x;s.p.y=pad.y;s.p.vx=s.p.vy=0;fx(s,'lift',pad);return}
   s.newPower=s.carrying;s.delivered[s.carrying]=true;s.carrying=-1;s.ambush=false;repair(s,27);s.p.shield=s.maxShield;earn(s,2,'Доставка');s.siegeUnlocked=true
   reward(s,2);selectNext(s);say(s,count(s)<3?powers[s.newPower]:'Стол заряжен. Можно взлетать или продолжить разведку.',6)
   if(count(s)===2&&!s.seen){s.entryScene=.001;purge(s);s.strike=null;s.shots=[]}
   break
  case 'scan':
   s.scan=true;s.way=2;s.convStopped=s.t+20;s.jam=s.t+20;reward(s,1)
   say(s,'Передан ложный приказ. Конвой встал на 20 секунд.',6);break
  case 'find':
   s.found.push(i);reward(s,4);earn(s,1,o.label);repair(s,29);selectNext(s)
   say(s,['Верфь · Турели перезаряжаются вдвое быстрее','Обсерватория · Дальше захват цели','Бункер · Щит восстанавливается вдвое быстрее','Питомник · Приручён крылан'][i])
   if(i===3)s.friends.push({x:o.x,y:o.y,dir:0,z:s.p.z,bird:true})
   break
 }
 checkpoint(s)
}
function hurt(s,n,src){
 const p=s.p
 if(p.inv>0||p.dash>0||s.ending||s.entryScene)return
 if(p.shield>0)fx(s,'deflect',p,cyan,0,{angle:src?.vx!=null?atan2(-src.vy,-src.vx):p.dir,broken:p.shield<=n})
 const shield=min(p.shield,n);p.shield-=shield;p.hp-=n-shield;p.inv=src?.kind ? .085 : .19;s.lastHit=s.t
 const recent=s.hitLog?.at>s.t-.32?s.hitLog:null
 s.hitLog={n:Math.round(n)+(recent?.n||0),shield:Math.round(shield)+(recent?.shield||0),at:s.t,kind:src?.kind||src?.cause||'hit'}
 fx(s,'hurt',p,red,4)
 if(p.hp<=0){
  s.finalHit=Math.ceil(n-shield)
  if(has(s,3,3)&&!s.spent){p.hp=60;p.inv=4;s.spent=true;say(s,'Аварийный перезапуск')}
  else{s.mode='lost';fx(s,'boom',p,red,43)}
 }
}
// Forest layout is seeded independently of combat. Store the affected tree
// indices, so clearing transient debris never resurrects a fallen trunk.
const maps=new WeakMap()
let recentKey,recentForest
export function woodland(s){
 if(!maps.has(s)){
  // The layout is immutable. A reload or a second sortie can reuse the index.
  const key=s.blocks.map(b=>[b.x,b.y,b.r].join(',')).join('|')
  if(key!==recentKey){recentForest=forest(s.blocks);recentKey=key}
  maps.set(s,recentForest)
 }
 return maps.get(s)
}
function forest(blocks){
 const rng=randomFor(389),forest=[]
 for(let j=0;j<485;j++){
  const cx=rng()*8500-4250,cy=rng()*5980-2300
  for(let i=0;i<13;i++){
   let x=cx+330*(rng()-.5),y=cy+340*(rng()-.5)
   if(shore(x,y)<10||rockAt(x,y,0)||[dock,cache,pad,...zones,...ruins].some(o=>hypot(x-o.x,y-o.y)<170))continue
   forest.push({x,y,r:15+rng()*23,a:rng()*6})
  }
 }
 const old=forest.filter(a=>!blocks.some(b=>hypot(a.x-b.x,a.y-b.y)<b.r+16))
 const clear=[dock,cache,pad,...zones,...ruins,ivaPoint,{x:0,y:3000}]
 return thicken(old,randomFor(7133),(x,y)=>shore(x,y)>12&&!rockAt(x,y,0)&&
  !clear.some(a=>(a.x-x)**2+(a.y-y)**2<154**2)&&!blocks.some(a=>(a.x-x)**2+(a.y-y)**2<(a.r+18)**2))
}

function groundHit(s,o,r,burn,wreck=false){
 if(s.mission?.orbit)return false
 const {x,y}=o
 if(s.mission&&inPit(x,y)){fracture(s,o,r,'hit');return false}
 if(shore(x,y)<=0)return false
 const mark={x,y,t:s.t,r,burn,wreck}
 s.scars.push(mark)
 if(s.scars.length>105)s.scars.shift()
 topple(s,mark)
 return true
}
function topple(s,{x,y,r,t}){
 localTrees(woodland(s),x,y,r,(a,j)=>{
  const dx=a.x-x,dy=a.y-y,d=hypot(dx,dy)
  if(d<r)fellTree(s,j,a,atan2(dy,dx),t+d/380,1.66-.67*d/r)
 })
}
function clearPath(s,a){
 const from={x:a.lastX,y:a.lastY,z:6}
 if(hypot(a.x-from.x,a.y-from.y)>17)return
 const hits=sweep(s,woodland(s),from,a,12,1.08)
 if(hits){
  a.vx*=.71;a.vy*=.71
  fx(s,'spark',a,'#c7bd69',3)
 }
}
function crash(s,o,big){
 if(s.mission?.orbit)return
 const z=o.z,gravity=big?89:107,up=19
 const life=(up+Math.sqrt(up*up+2*gravity*z))/gravity
 const vx=(o.vx||0)*.89,vy=(o.vy||0)*.89
 const a={x:o.x,y:o.y,z,vx,vy,dir:o.heading??(o.dir||0),big,t:s.t,life,gravity,up,type:o.type,
  windX:s.windX||0,windY:s.windY||0,spin:sin(o.x+o.y)>0?1:-1}
 s.wrecks??=[];s.wrecks.push(a)
 if(s.wrecks.length>24)s.wrecks.shift()
}
export function descent(a,t){
 const age=clamp(t-a.t,0,a.life)
 if(!a.gravity){
  const f=age*(1-.27*age/a.life)
  return {x:a.x+a.vx*f,y:a.y+a.vy*f,z:max(0,a.z+age*(33-145*age))}
 }
 const f=(1-Math.exp(-.32*age))/.32
 return {x:a.x+a.vx*f+a.windX*(age-f),y:a.y+a.vy*f+a.windY*(age-f),z:max(0,a.z+age*(a.up-a.gravity*.5*age))}
}
function settle(s,dt){
 if(s.fireDemo===1&&s.t>=5.5){
  s.fireDemo=2
  crash(s,{type:'flank',x:2192,y:459,z:134,dir:3.05,vx:-204,vy:32},false)
 }
 if(!s.wrecks?.length&&!s.skids?.length)return
 const trees=woodland(s),old=s.wrecks||[]
 s.wrecks=[]
 const splash=(o,big)=>{
  spill(s,o,big)
  disturb(s,o.x,o.y,big?4.6:3.5,'wreck')
  fx(s,'spark',{...o,z:1},cyan,7)
  fx(s,'ripple',{...o,z:1},cyan,0,{wetImpact:true})
 }
 for(const a of old){
  const p=descent(a,s.t-dt),q=descent(a,s.t)
  if(q.z<62){
   const hits=sweep(s,trees,p,q,a.big?40:19,1.62)
   if(hits)fx(s,'spark',q,'#bccd72',min(12,hits*4))
  }
  if(s.t-a.t<a.life){s.wrecks.push(a);continue}
  if(s.mission&&inPit(q.x,q.y)){
   fracture(s,q,a.big?113:64,'hit');fx(s,'boom',q,red,16);continue
  }
  if(shore(q.x,q.y)<=0){splash(q,a.big);continue}
  const k=Math.exp(-.32*a.life)*.82,dx=k*a.vx,dy=k*a.vy
  const speed=hypot(dx,dy),radius=(a.big?72:31)+min(31,speed*.13)
  groundHit(s,q,radius,a.big?2:1,false)
  fx(s,'boom',q,red,a.big?25:11,{r:a.big?40:19,ground:true})
  const b={...q,vx:dx,vy:dy,dir:a.dir,type:a.type||'guard',big:a.big,t:s.t,spin:a.spin||1,startX:q.x,startY:q.y}
  ;(s.skids??=[]).push(b)
  if(!s.ending&&!s.entryScene&&!busy(s.hive)&&!scene(s.hive)){
   for(const u of [...s.ships])if(u.hp>0&&u.z<50&&dist(q,u)<radius+u.r)damage(s,u,a.big?97:41,'blast',q)
   for(const block of s.blocks)if(block.hp>0&&dist(q,block)<radius+block.r)demolish(s,block)
   if(s.p.z<65&&dist(q,s.p)<radius)hurt(s,a.big?29:12,{cause:'wreck'})
  }
 }
 if(!s.skids?.length)return
 s.skids=s.skids.filter(b=>{
  const q={x:b.x+b.vx*dt,y:b.y+b.vy*dt,z:0},hits=sweep(s,trees,b,q,b.big?41:19,1.31)
  if(shore(q.x,q.y)<=0){splash(q,b.big);return false}
  const speed=hypot(b.vx,b.vy),k=max(0,1-(98-43*s.wet)*dt/(speed||1)-hits*.083)
  if(!rockAt(q.x,q.y,0,s.broken)){b.x=q.x;b.y=q.y}
  else b.vx=b.vy=0
  b.vx*=k;b.vy*=k;b.dir+=b.spin*dt*min(1.7,speed*.012)
  if(speed>6&&s.t-b.t<2.6)return true
  const r=b.big?64:34
  if(groundHit(s,b,r,b.big?2:1,true)){
   const mark=s.scars.at(-1)
   mark.hulk={type:b.type,dir:b.dir,big:b.big,startX:b.startX,startY:b.startY}
  }
  return false
 })
}
function blast(s,o,big=false){
 if((o.z??0)<75&&shore(o.x,o.y)<=0){
  if(o.type&&o.type!=='bird'&&o.z<=35)spill(s,o,big)
  flashover(s,o,big?128:58)
 }
 fx(s,'boom',o,red,big?45:12,{r:o.r||0,unit:o.type,ground:!o.z||o.z<35})
 const air=o.type&&o.z>35&&o.type!=='bird'
 if(air)crash(s,o,big)
 else if(!o.z||o.z<75||big){
  const fuel=big||o.type||o.powder||o.beam&&sin(s.t*13)>.39
  if(groundHit(s,o,big?128:o.beam?68+11*sin(s.t*14):fuel?57:32,big?2:fuel?1:0,!!o.type)&&o.beam)
   s.scars[s.scars.length-1].beam=true
 }
}
export const relays=s=>s.ships.filter(a=>a.relay&&a.hp>0).length
// Both the reaction and the surface strike use the actual firing position.
function impact(s,a,n,by,source,blocked=false){
 const t=s.t,angle=dir(a,source),fixed=['core','gun','carrier'].includes(a.type)
 if(t<(a.feedback||0)&&n<4&&n<a.hp)return
 const strong=by==='rocket'||by==='rail'||by==='comet'||by==='strike'||by==='blast'
 const cracked=!blocked&&!a.cracked&&a.hp>0&&a.hp-n<=a.max*.48
 a.feedback=t+(by==='nano'?.121:.078)
 if(!blocked){
  if(strong&&['rocket','rail','comet'].includes(by)){
   s.salvageHits??=[]
   const prior=s.salvageHits.find(b=>b.id===a.id&&t-b.at<.46)
   const taken=min(n,a.hp)
   if(prior)Object.assign(prior,{n:prior.n+taken,at:t,x:a.x,y:a.y})
   else s.salvageHits.push({id:a.id,n:taken,at:t,x:a.x,y:a.y,z:a.z,method:by})
   if(s.salvageHits.length>8)s.salvageHits.shift()
  }
  a.hitAt=t;a.wound=angle;a.kick=strong?1:by==='nano'?.33:.47
  if(cracked)a.cracked=true
  if(!fixed&&by!=='nano'){
   const impulse=(a.type==='walker'?.54:1)*(strong?111:24)
   a.vx-=cos(angle)*impulse;a.vy-=sin(angle)*impulse
   if(strong&&n>=12){
    a.recover=t+(a.type==='bird'?.24:.15)
    if(a.lock&&(by==='comet'||a.stun>t||(!a.heavy&&(!a.lock.rocket||a.cracked)))){a.lock=null;a.fire=max(a.fire,t+.53)}
   }
   if(a.type==='bird'&&strong)a.breakAway=t+.69
  }
  if(cracked&&a.type==='gun'){a.lock=null;a.fire=max(a.fire,t+.97)}
 }
 const r=a.r*(blocked?1.32:.8)
 fx(s,blocked?'deflect':by==='nano'?'digest':'contact',{x:a.x+cos(angle)*r,y:a.y+sin(angle)*r,z:a.z+(a.type==='walker'?8:4)},cyan,0,
  {angle,unit:a.type,force:min(1,n/40),cracked,method:by,r:a.r})
}
const tetherReady=s=>!(s.tether>s.t)&&s.nextComet>s.t
export function damage(s,a,n,by='auto',source=s.p){
 if(!a||a.hp<=0||a.roost)return
 if(a.ancient){
  if(a.barrier>s.t&&!(a.jammed>s.t)&&by!=='comet'&&by!=='cut'){impact(s,a,n,by,source,true);return}
  if(by==='comet')a.barrier=0
 }
 if(by==='comet'&&s.tactical?.upgrades?.includes('pin'))a.jammed=s.t+4
 if(by==='comet'&&s.tactical?.upgrades?.includes('pierce'))a.markedRail=s.t+5
 if(by==='rail'&&a.markedRail>s.t){n*=1.8;a.markedRail=0;a.cracked=true}
 if(a.port&&strikePart(s,a,n,by,wingAPI))return
 if(a.type==='core'||a.type==='carrier'){
  if(a.type==='core'&&relays(s)||a.type==='carrier'&&!s.scan&&s.ships.some(o=>o.type==='jammer'&&o.escort&&o.hp>0)||by!=='comet'&&!a.exposed){
   impact(s,a,n,by,source,true);return
  }
  if(by==='comet'){a.exposed=true;a.stun=s.t+.68}
 }
 // Front plates absorb rail slugs until a breach. A flank shot or
 // the Comet bypasses the armour. The starter sentries have no plates.
 if(a.heavy&&!a.cracked&&by==='rail'&&cos(dir(a,source)-(a.heading??a.dir))>.5){
  n=Math.ceil(n*.46)
  s.plateAt=s.t
 }
 if(by==='comet'&&has(s,0,2)){a.stun=s.t+2.6;a.frozen=a.stun}
 if(by==='rocket'&&a.frozen>s.t&&has(s,7,2)){
  a.frozen=0;a.stun=s.t
  fx(s,'nova',a,cyan,14)
  for(const other of s.ships)if(other!==a&&other.hp>0&&dist(other,a)<155&&abs(other.z-a.z)<85)
   damage(s,other,34,'ice',a)
  say(s,'Ледяные осколки · Удар по соседним целям',1.45)
 }
 const snare=by==='rail'&&has(s,4,1)&&!['core','carrier','gun'].includes(a.type)&&!(a.harpoonAt>s.t)
 if(snare&&has(s,0,1)
  &&tetherReady(s)&&a.hp>n){
  s.nextComet=max(s.t,s.nextComet-.85);s.tether=s.t+4
  fx(s,'collect',s.p,cyan,3);say(s,'Гарпун ускорил заряд «Кометы»',1.4)
 }
 if(snare){a.stun=max(a.stun,s.t+1.4);a.harpoonAt=s.t+3}
 if(by==='rail'&&has(s,4,2)&&s.shuntAt!==s.t&&!(s.suppressed>s.t)){s.shuntAt=s.t;s.p.shield=min(s.maxShield,s.p.shield+4)}
 kitHit(s,by)
 impact(s,a,n,by,source)
 a.hp-=n;a.flash=s.t+.063
 if(a.hp>0)return
 if(a.relay){
  say(s,relays(s)?'Один узел подавлен. Второй на другом фланге.':'Щит снят. Выстрелите «Кометой» в реактор.')
  // A second radio report cannot summon another full patrol while the
  // first is still inbound. Give the player time to exploit the opening.
  if(!(s.bastionAlarm>s.t)){
   s.bastionAlarm=s.t+22;beginWave(s,zones[0],count(s)?3:2,3)
  }
  checkpoint(s)
 }
 const bird=a.type==='bird'
 s.kills++
 if(a.river&&s.crossing&&!s.crossing.cleared&&++s.crossing.kills===4){
  s.crossing.cleared=s.t
  fx(s,'collect',s.p)
  say(s,'Переправа свободна. Путь к гроту открыт.',3)
 }
 fx(s,'fracture',a,gold,0,{unit:a.type,dir:a.dir,angle:a.wound,vx:a.vx,vy:a.vy,r:a.r,method:by})
 if(bird){s.birdKills++;fx(s,'spark',a,gold,5)}
 else if(by!=='nano')blast(s,a,a.type==='core'||a.type==='carrier')
 if(by==='nano')fx(s,'collect',a)
 if(a.relay||a.type==='jammer'||(!bird&&s.kills%5===0)||bird&&s.birdKills%14===0)s.drops.push({x:a.x,y:a.y,ttl:36})
 if(a.type==='core')release(s,0,zones[0])
 if(a.type==='carrier')release(s,2,a)
 practice(s,'combat',bird)
 if(bird&&s.birdKills===40)release(s,1,zones[1])
 if(a.type==='jammer'){s.jam=s.t+9;s.strike=null;say(s,'Связной уничтожен. Девять секунд радиомолчания.')}
 if(by==='comet'&&has(s,0,3)){
  fx(s,'nova',a,cyan)
  for(const b of s.ships)if(b.hp>0&&dist(b,a)<143)damage(s,b,41,'chain',a)
 }
}
function release(s,i,a){
 let c=s.cells[i];if(c.free)return
 earn(s,1,names[i]);reward(s,2);checkpoint(s)
 c.free=true;c.x=a.x;c.y=a.y;c.label='Аккумулятор'
 if(rockAt(c.x,c.y,0)||shore(c.x,c.y)<0){c.x=zones[i].x;c.y=zones[i].y}
 if(s.carrying<0)s.way=i
 say(s,'Защита снята. Снизьтесь и заберите аккумулятор.');fx(s,'gate',c)
}


function demolish(s,b){
 if(b.hp<=0)return
 b.hp=0;blast(s,b,b.powder)
 if(b.powder){
  for(const a of s.ships)if(dist(a,b)<208)damage(s,a,109,'blast',b)
  if(dist(s.p,b)<95)hurt(s,14,{cause:'powder'})
 }
}
function beginWave(s,o,n,kind){
 // New craft always enter outside the current projected viewport. The rally
 // point belongs to the alarm, not the current, potentially hidden, player.
 const angle=rand(s)*TAU
 let x,y
 for(let i=0;i<32;i++){
  const a=angle+i*2.39,d=(i<16?1260:2480)
  x=o.x+cos(a)*d;y=o.y+sin(a)*d
  if(abs(x)<3900&&abs(y)<3250&&hypot(x-s.p.x,y-s.p.y)>max(1050,s.viewRange||0)+315)break
 }
 if(hypot(x-s.p.x,y-s.p.y)<=max(1050,s.viewRange||0)+315){x=s.p.x>0?-4500:4500;y=o.y}
 for(let i=0;i<n;i++)unit(s,i===0?'scout':i===1?'jammer':i===2?'interceptor':'flank',x+i*41,y+(i%2)*103,{raid:kind,breacher:kind===7,z:kind===7?43:i===2?134:43,rally:{x:o.x,y:o.y},born:s.t,side:i%2?1:-1})
 radio(s,kind===7?'Кордон · Засекли орудие. Атакуем с малой высоты.':kind===1?'Дозор · Док включился. Проверить след.':'Кордон · Два борта в обход. Встречаем груз.')
}
function steer(a,x,y,v,dt,r=4){
 const dx=x-a.x,dy=y-a.y,k=min(1,dt*r),d=hypot(dx,dy)||1
 a.vx+=(v*dx/d-a.vx)*k;a.vy+=(v*dy/d-a.vy)*k
 a.x+=a.vx*dt;a.y+=a.vy*dt
 a.dir+=turn(atan2(a.vy,a.vx)-a.dir)*min(1,dt*7)
}
function flock(s,a,birds,dt){
 const o=zones[1],p=s.echo?.until>s.t?s.echo:s.p,t=s.t,d=dist(p,a)
 const flee=s.birdKills>=40||a.breakAway>t
 const attack=!flee&&dist(p,o)<805&&p.hp>0&&s.flockAt!=null&&t-s.flockAt>=a.flock*6.4
 if(dist(p,o)>1250&&!flee)return
 let vx=0,vy=0,x=0,y=0,n=0,rx=0,ry=0
 for(const b of birds){
  if(b===a||b.hp<=0||b.roost||b.flock!==a.flock)continue
  let dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy
  if(d>176*176)continue
  n++;x+=dx;y+=dy;vx+=b.vx;vy+=b.vy
  if(d<93*93&&abs(a.z-b.z)<49){rx-=dx*2.2/(d+12);ry-=dy*2.2/(d+12)}
 }
 if(!flee&&evadeFlock(s,a,dt))return
 const wave=sin(t*1.67+a.id*2.39),swoop=attack&&wave>.54
 const ceiling=swoop?p.z:(a.id%3===1?138:49)+13*sin(t*2+a.phase)
 a.z+=clamp(ceiling-a.z,-191*dt,191*dt)
 const ang=t*.81*(a.flock===1?-1:1)+a.id*2.4,r=attack?223+51*(a.id%5):185+a.flock*112
 let tx=attack?p.x:o.x,ty=attack?p.y:o.y
 if(swoop){tx+=(p.vx||0)*.26;ty+=(p.vy||0)*.26}
 if(!swoop){tx+=cos(ang)*r;ty+=sin(ang)*r}
 if(flee){tx=2*a.x-o.x;ty=2*a.y-o.y}
 let m=hypot(tx-a.x,ty-a.y)||1
 let X=(tx-a.x)*219/m+rx*2760,Y=(ty-a.y)*219/m+ry*2760
 if(n){X+=(vx*.49+x*.81)/n;Y+=(vy*.49+y*.81)/n}
 steer(a,a.x+X,a.y+Y,flee?283:swoop?324:177,dt,4)
 if(attack&&p===s.p&&d<44&&abs(a.z-p.z)<36&&a.fire<t){
  hurt(s,9,{cause:'bird'});a.fire=t+1.6;a.vx*=-1.2;a.vy*=-1.2
 }
}
function hostiles(s,dt){
 if(s.echo?.until<=s.t)s.echo=null
 const p=s.echo||s.p,t=s.t,net=s.net,carrier=s.ships.find(a=>a.type==='carrier'&&a.hp>0)
 if(!s.cells[1].free&&dist(s.p,zones[1])<805&&s.flockAt==null){s.flockAt=t;say(s,'Стая разойдётся при пуске. Бейте по птицам, когда они пикируют.')}
 if(s.flockAt!=null){
  // The broods fly out of three galleries. The player can watch them form.
  for(const a of s.ships)if(a.roost&&t-s.flockAt>=a.flock*6.4+(a.id%9)*.22){
   // Each brood breaks out along three ridges, at different elevations.
   const lane=(a.id%9/3|0)-1,angle=lane*1.74+.44*a.flock+.28*sin(a.phase)
   a.roost=false;a.x=zones[1].x+(a.flock-1)*68+111*cos(angle)
   a.y=zones[1].y+136*sin(angle);a.z=lane===0?132:49+16*sin(a.phase)
   a.vx=cos(angle)*275;a.vy=sin(angle)*250
   if(a.id%9<3)fx(s,'spark',a,pink)
  }
 }
 if(dist(s.p,zones[1])>1200)s.flockAt=null
 const birds=s.ships.filter(a=>a.type==='bird')
 net.members=s.ships.filter(a=>!a.port&&!['bird','walker','core'].includes(a.type))
 for(const a of net.members)if(s.jam>t)a.muted=s.jam
 receive(net,t)
 for(const ev of net.radioEvents)if(!ev.shown){
  ev.shown=true
  // Only an actual delivered report can call a strike. It snapshots a point
  // and a flight layer. The pilot can use the impact against its operators.
  const m=ev.to.microIntel
  if(m&&s.fixed&&!s.strike&&t>=(s.silence||0)&&!(s.jam>t)&&
     t-m.at<1.6&&dist(m,p)<650&&dist(p,dock)>310&&dist(p,pad)>295){
   const lead=clamp(hypot(m.vx,m.vy)/200)*1.24
   s.strike={x:m.x+m.vx*lead,y:m.y+m.vy*lead,z:m.z||43,until:t+2.18,sender:ev.to.id}
   s.silence=t+8.8
   fx(s,'alert',p)
  }
  if(dist(ev.to,p)<1000)radio(s,ev.to.type==='flank'?'Второй · Координаты принял. Захожу сбоку.':'Дозор · Контакт принят. Замыкайте кольцо.')
 }
 s.routeTime+=t<s.convStopped?0:dt
 for(const a of s.ships){
  if(a.stun>t&&a.lock){a.lock=null;a.fire=max(a.fire,a.stun+.24)}
  if(a.hp<=0||a.ancient||a.port||a.stun>t||a.caught||a.roost)continue
  if(a.recover>t){
   a.x+=a.vx*dt;a.y+=a.vy*dt;a.vx*=1-dt*4;a.vy*=1-dt*4;constrain(a);continue
  }
  const d=dist(a,p),type=a.type,walker=type==='walker',gun=type==='gun',aa=type==='interceptor'&&!a.breacher||gun&&a.aa
  if(a.evade>t){
   const u=a.away+(a.breakTurn||0)*min(.98,max(0,t-(a.breakStart??t)-.13)*2.65)
   steer(a,a.x+310*cos(u),a.y+310*sin(u),318,dt,10);constrain(a);a.lock=null;continue
  }
  if(type==='core')continue
  if(type==='bird'&&(a.sacrifice||a.scatterUntil>t)){
   a.dir=atan2(a.vy,a.vx);a.x+=a.vx*dt;a.y+=a.vy*dt;continue
  }
  if(type==='bird'){flock(s,a,birds,dt);continue}
  if(type==='carrier'){
   if(t>=s.convStopped)steer(a,470-880*cos(s.routeTime*.19),-2610+335*sin(s.routeTime*.19),178,dt)
   else a.vx=a.vy=0
   if(d<625&&a.fire<t&&visible(a,p)&&s.fixed&&!nano(s.hive)){
    if(!a.lock)a.lock={...lead(a,p,.65),end:t+.65}
    else if(t>=a.lock.end){burst(s,a,a.lock,fx);a.lock=null}
   }else a.lock=null
   continue
  }
  if(!a.raid&&!a.escort&&d>1110)continue
  const high=p.z>95
  const heavy=walker&&a.heavy&&s.fixed
  const sees=d<(a.breacher&&s.hive.rig?1430:heavy?690:walker?454:gun?730:type==='scout'?660:high?744:648)&&(!walker||!high)&&visible(a,p)&&!shelf(s,a,p)
  if(sees){
   a.microIntel={x:p.x,y:p.y,z:p.z,vx:p.vx,vy:p.vy,at:t}
   if(!walker&&t>a.next&&!(a.muted>t)){
    const cold=!a.called||t-a.called>7
    send(net,a,'contact',{...a.microIntel},t);a.next=t+1.1;a.called=t
    if(cold&&net.radioPending.some(m=>m.from===a))radio(s,'Разведка · Неопознанный борт. Передаю координаты.')
   }
  }
  const memory=a.microIntel&&t-a.microIntel.at<(a.type==='scout'?8:4.5)?a.microIntel:null
  const pod=near(a,s.pods.filter(b=>b.hp>0&&visible(a,b)),410)
  let aim=pod&&(!sees||type==='jammer'||dist(a,pod)<d*.72)?pod:sees?p:null
  if(type==='flank'&&pod&&pod.exposedUntil>t&&dist(a,pod)<355&&!high&&!a.lock){
   // The flanker can only spot an active emplacement in line of sight.
   aim=pod
  }
  if(!gun&&!(heavy&&a.lock)){
   let target=aim||memory,speed=walker?86:151,offset=0
   if(!target&&a.raid){
    // Evidence expires. A patrol can follow exhaust but never a live reference.
    const clue=s.trails.findLast(b=>t-b.t<10&&dist(b,a)<395)
    if(clue)a.rally={x:clue.x,y:clue.y}
    const q=a.rally
    target=dist(a,q)>170?q:{x:q.x+245*cos(t*.62+a.id),y:q.y+245*sin(t*.62+a.id)}
    speed=type==='scout'?242:198
    if(t-a.born>39&&!clue){target={x:a.homeX,y:a.homeY};if(dist(a,target)<90)a.retired=true}
   }
   if(!target&&a.escort&&carrier)target={x:carrier.x+175*cos(a.id),y:carrier.y+175*sin(a.id)}
   target??=at(a.homeX,a.homeY)
   let x=target.x,y=target.y
   if(aim||memory){
    if(!walker){
     const path=attackRun(s,a,target,dist(a,target))
     x=path.x;y=path.y;speed=path.speed
    }
    if(walker)speed=heavy?71:92
   }
   if(!walker||aim||memory){
    // Pilots hear their own strike call. Stun or redirect the strike to trap them.
    const impact=s.strike
    if(!walker&&impact&&!impact.back&&impact.until-t<1.6&&abs(impact.z-a.z)<60&&dist(a,impact)<259){
     const out=dir(impact,a)+(a.side||1)*.34
     x=impact.x+345*cos(out);y=impact.y+345*sin(out);speed=268
    }
    const an=atan2(y-a.y,x-a.x)
    if(rockAt(a.x+72*cos(an),a.y+72*sin(an),a.z)||shelf(s,a,{x:a.x+99*cos(an),y:a.y+99*sin(an),z:a.z})){
     x=a.x+101*cos(an+1.3);y=a.y+101*sin(an+1.3)
    }
    steer(a,x,y,min(speed,hypot(x-a.x,y-a.y)*2.1),dt)
    constrain(a)
   }
  }
  if(a.breacher&&!s.hive.rig)aim=null
  if(aim&&!a.lock?.claw)a.dir=dir(a,aim)
  if(aim===p&&((walker||gun&&!aa)&&high||gun&&aa&&!high))aim=null
  if(aim&&type==='jammer'&&d<325)s.suppressed=max(s.suppressed||0,t+.8)
  if(heavy){
   if(aim===s.p&&d<125&&!a.lock&&!(a.jawAt>t)&&!nano(s.hive)){
    a.lock={claw:true,x:p.x,y:p.y,z:p.z,end:t+.53}
    a.jawAt=t+3.4;fx(s,'servo',a)
   }
   if(a.lock){a.vx=0;a.vy=0}
  }
  if(a.lock){
   // A tracking battery paints the projected point. It must commit before
   // firing. A walker instead plants its feet and never shifts the mark.
   if(gun&&a.lock.fixedPoint&&a.lock.end-t>.34&&sees){
    const lead=min(1.48,d/587+.36)*.86
    a.lock.x=p.x+p.vx*lead;a.lock.y=p.y+p.vy*lead
   }
   if(a.lock.rocket&&a.lock.rocket!=='hammer'){
    if(p!==s.p||!visible(a,p)||d>=850||(aa?!high:(walker||gun)&&high)||nano(s.hive)){
     a.lock=null;a.fire=t+1.25;continue
    }
    Object.assign(a.lock,{x:p.x,y:p.y,z:p.z})
   }
   if(a.lock.volley&&a.lock.end-t>.18&&aim)Object.assign(a.lock,lead(a,aim,a.lock.end-t))
   if(t<a.lock.end)continue
   const b=a.lock;a.lock=null;a.recoil=t
   if(b.suppress!=null){
    const pod=s.pods.find(q=>q.born===b.suppress&&q.hp>0)
    if(pod&&dist(a,pod)<510&&visible(a,pod)){
     ray(s,a,pod,'#ff815e');pod.mutedUntil=t+2.8;pod.hp-=29
     fx(s,'deflect',pod,red,0,{angle:dir(pod,a)})
     say(s,'Помехи · Турель отключена на 2,8 с',1.8)
    }
    a.fire=t+2.3;continue
   }
   if(b.claw){
    a.snapAt=t;fx(s,'cannon',a)
    if(aim===s.p&&d<146&&abs(turn(dir(a,p)-a.dir))<.84&&!nano(s.hive))
     hurt(s,42,{kind:'claw',vx:cos(a.dir),vy:sin(a.dir)})
    a.fire=t+1.15;continue
   }
   if(b.rocket){
    const tracks=p===s.p&&d<850&&visible(a,p)&&(aa?high:!(walker||gun)||!high)
    if(tracks&&(!nano(s.hive)||b.rocket==='hammer'))salvo(s,a,b.rocket,b.fixedPoint?{...b,vx:0,vy:0}:s.p)
    a.fire=t+(gun||walker?2.54:1.02)+rand(s)*.37;a.firedRack=t;continue
   }
   if(b.volley){burst(s,a,b,fx);continue}
   const u=dir(a,b),v=a.breacher?451:gun?412:walker?229:333
   s.shots.push({x:a.x,y:a.y,z:b.z,vx:v*cos(u),vy:v*sin(u),life:2.5,hurt:a.breacher?31:gun?26:walker?12:18,aa,src:a.id,cause:aa?'aa':walker?'walker':gun?'gun':'pilot'})
   a.fire=t+(walker?1.95:gun?1.42:1.55)+rand(s)*.58
   if(d<715)fx(s,'enemy',a)
  }else if(aim&&t>a.fire&&dist(a,aim)<(a.breacher?660:gun?700:heavy?650:walker?230:aa?710:600)){
   const offsetTime=walker?.61:gun?1.27:1.04
   const siege=heavy&&s.still>1.3&&d>142
   const rocket=aim===s.p&&s.fixed&&(!nano(s.hive)||gun&&!aa)&&!(s.nextLock>t)&&!(a.firedRack>t-(heavy?5.8:7))&&
    (aa?(high?'spire':null):gun||siege?'hammer':heavy?'hive':type==='guard'||type==='flank'||a.breacher?'dart':null)
   if(rocket)s.nextLock=t+(count(s)===0?2.65:2.18)
   if(heavy&&!rocket&&d>320){a.fire=t+.2;continue}
   if(rocket&&!(s.warningAt>t)){s.warningAt=t+1.6;s.threat=rocket;fx(s,'alert',p)}
   if(type==='flank'&&aim===pod&&pod.exposedUntil>t){
    a.lock={x:pod.x,y:pod.y,z:pod.z,end:t+.81,suppress:pod.born}
    continue
   }
   if(!rocket&&!gun&&!walker&&!a.breacher){
    if(aim===s.p&&s.pilotShot>t){a.fire=s.pilotShot+(.04*(a.id%4));continue}
    if(aim===s.p)s.pilotShot=t+(count(s)===0?.34:.24)
    const delay=.41+(a.id%3)*.07
    a.lock={...lead(a,aim,delay),volley:true,end:t+delay}
    continue
   }
   const drift=rocket==='hammer'?(siege?0:min(1.05,d/587)*.72):rocket?0:offsetTime
   a.lock={rocket,fixedPoint:rocket==='hammer',x:aim.x+(aim.vx||0)*drift,y:aim.y+(aim.vy||0)*drift,z:aim.z,end:t+(rocket?(siege?1.18:rocket==='hammer'?.98:1.32):walker?.74:gun?.72:.50)}
  }
 }
}
function canTarget(s,a,manual){
 if(occluded(s,s.p,a)||a.hp<=0||a.caught||a.roost||a.port&&(!manual||!['rail','gun'].includes(a.method)))return false
 if(a.type==='core'&&relays(s))return false
 if(!manual&&(a.type==='core'||a.type==='carrier')&&!a.exposed)return false
 return (manual||abs(a.z-s.p.z)<57)&&visible(s.p,a)
}
export function lock(s,i,manual=true){
 const p=s.p,range=(manual?s.rack?824:612:s.fixed?318:197)+(s.found.includes(1)?95:0)
 let pick=null,value=Infinity
 for(const a of s.ships){
  const d=dist(p,a)
  if(d>range||!canTarget(s,a,manual))continue
  const theta=i.aim==null?0:abs(turn(dir(p,a)-i.aim))
  const score=d+theta*274-(a.port?450:a.relay?117:0)
  if(score<value){value=score;pick=a}
 }
 return pick
}
function shoot(s,i){
 if(s.rack){fireRack(s,i,wingAPI);return}
 const p=s.p,t=s.t,a=lock(s,i),theta=a?dir(p,a):i.aim??p.dir
 s.manual++;s.nextFire=t+(has(s,4)?.42:.84);s.lastShot=t
 const d=a?dist(p,a)+56:600
 const end={x:p.x+d*cos(theta),y:p.y+d*sin(theta)}
 for(const b of s.ships){
  const dx=b.x-p.x,dy=b.y-p.y,k=dx*cos(theta)+dy*sin(theta)
  if(k>=0&&k<=d&&abs(dx*sin(theta)-dy*cos(theta))<b.r+12&&visible(p,b)&&!occluded(s,p,b))damage(s,b,s.fixed?43:14,'rail')
 }
 for(const b of s.blocks)if(b.hp>0&&dist(b,p)<d&&abs(turn(dir(p,b)-theta))*dist(b,p)<31)demolish(s,b)
 if(a&&has(s,4,3))detonate(s,a,99,49,'blast')
 fx(s,'rail',p,cyan,8,{q:s.fixed?.85:.22,dir:theta,x2:end.x,y2:end.y})
}
function detonate(s,o,r,n,by){
 if((o.z??0)<85)flashover(s,o,r)
 fx(s,'nova',o,cyan,14)
 if(by==='comet'&&(o.z??0)<85)groundHit(s,o,min(91,r*.64),has(s,0,2)?0:1)
 for(const a of s.ships){
  if(a.hp<=0||a.roost)continue
  const d=dist(a,o),dz=abs(a.z-o.z)
  if(d>=r+a.r||dz>=115)continue
  if(a.type==='bird'&&by==='comet'){
   const f=hypot(d,dz*1.51)/(r+a.r)
   if(f<1)damage(s,a,Math.ceil(n*min(1,(1-f)*1.14)),by,o)
  }else damage(s,a,n,by,o)
 }
 for(const a of s.blocks)if(a.hp>0&&dist(o,a)<r+16)demolish(s,a)
}
function ballistics(s,dt){
 fireBursts(s,fx)
 for(const b of s.shots){
  b.life-=dt
  if(b.life+dt<=0)continue
  if(b.comet){
   const a=s.ships.find(o=>o.id===b.id&&o.hp>0)
   if(a){
    b.angle+=clamp(turn(dir(b,a)-b.angle),-dt*7,dt*7)
    b.z+=(a.z-b.z)*min(1,dt*10)
   }
   b.vx=cos(b.angle)*550;b.vy=sin(b.angle)*550
   b.trail.unshift({x:b.x,y:b.y,z:b.z});b.trail.length=min(b.trail.length,13)
   if(b.life<=0||s.ships.some(a=>a.hp>0&&!a.roost&&dist(a,b)<a.r+16&&abs(a.z-b.z)<48)||s.blocks.some(a=>a.hp>0&&dist(a,b)<29)){
    detonate(s,b,b.reflected?76:has(s,0)?136:96,b.reflected?64:83,b.reflected?'return':'comet');fx(s,'cannon',b);b.life=0
   }
  }else if(b.hurt){
   if(b.endZ!=null)b.z+=clamp(b.endZ-b.z,-277*dt,277*dt)
   for(const a of [s.p,...s.pods]){
    if(dist(a,b)<a.r+7&&abs(a.z-b.z)<38){
     if(a===s.p)hurt(s,b.hurt,b);else a.hp-=b.hurt
     b.life=0;break
    }
   }
   for(const o of s.blocks)if(o.hp>0&&b.z<80&&dist(o,b)<o.r){o.hp-=b.hurt;if(o.hp<=0){o.hp=1;demolish(s,o)}b.life=0}
  }
  b.x+=b.vx*dt;b.y+=b.vy*dt
  if(rockAt(b.x,b.y,b.z)){b.life=0;if(b.comet)blast(s,b)}
 }
 s.shots=s.shots.filter(b=>b.life>0)
}
function turret(s,i,dt){
 const p=s.p,t=s.t
 if(i.tower&&s.armed&&t>=s.towerAt){
  if(s.high||shore(p.x,p.y)<0)say(s,'Ставьте турель низко над сушей')
  else{
   if(s.pods.length>=(has(s,2)?2:1))s.pods.shift()
   s.pods.push({x:p.x,y:p.y,z:26,r:24,hp:143,fire:t+.95,dir:p.dir,born:t})
   s.towerAt=t+(s.found.includes(0)?3.5:7);fx(s,'lift',p)
  }
 }
 let repairers=0
 for(const a of s.pods){
  if(a.hp<=0||a.mutedUntil>t)continue
  if(has(s,2,2)&&s.pods.length===2){
   const b=s.pods[1]
   if(a!==b&&!(b.mutedUntil>t))for(const e of s.ships){
    const dx=b.x-a.x,dy=b.y-a.y,k=clamp(((e.x-a.x)*dx+(e.y-a.y)*dy)/(dx*dx+dy*dy||1))
    if(hypot(e.x-a.x-dx*k,e.y-a.y-dy*k)<35&&e.z<94)damage(s,e,74*dt)
   }
  }
  if(has(s,2,3)&&dist(p,a)<181)repair(s,(repairers++?3:7)*dt)
  if(has(s,2,1))for(const b of s.shots)if(b.hurt&&dist(a,b)<145)b.life=0
  if(t<a.fire)continue
  const b=near(a,s.ships.filter(e=>e.hp>0&&!e.roost&&e.z<91&&dist(e,a)<406&&visible(a,e)&&!e.caught),406)
  if(b){
   // Three rounds then cool. The point-defence circuit remains on line.
   a.dir=dir(a,b)
   a.burst=((a.burst||0)+1)%3
   a.fire=t+(a.burst?.22:2.15)
   a.exposedUntil=t+2.6
   damage(s,b,11,'turret',a);ray(s,a,b,'#72ffc7')
  }
 }
 s.pods=s.pods.filter(o=>o.hp>0)
 if(s.ally){
  const b=s.ally
  steer(b,p.x+111*sin(t),p.y+117*cos(t),min(396,dist(b,p)*3),dt,6)
  b.z=p.z+8
  if(b.fire<t){
   const o=near(b,s.shots.filter(x=>x.hurt),335)
   if(o){o.life=0;b.fire=t+.62;ray(s,b,o,'#a4ffb0');fx(s,'parry',o)}
  }
 }
 if(s.friends.length){
  const b=s.friends[0];b.x=p.x+cos(t*3)*68;b.y=p.y+sin(t*3)*68;b.z=p.z
  const enemy=near(b,s.ships.filter(o=>o.hp>0&&!o.roost),310)
  if(enemy&&!(b.next>t)){damage(s,enemy,21,'escort',b);b.next=t+.45;ray(s,b,enemy,pink)}
 }
}
function ray(s,a,b,col){
 s.links.push({x:a.x,y:a.y,z:a.z,x2:b.x,y2:b.y,z2:b.z,life:.115,col})
}


function hands(s,i,dt){
 const p=s.p,t=s.t
 if(i.switch)equip(s,!s.rack)
 if(i.height&&!s.grip){
  if(!s.fixed)say(s,'Подъёмный двигатель повреждён. Найдите док.')
  else if(s.high&&!busy(s.hive)&&rockAt(p.x,p.y,43))say(s,'Сначала уйдите с гребня')
  else{s.high=!s.high;fx(s,'lift',p);say(s,s.high?'Высоко · Дозор видит дальше. Шагоходы не достанут.':'Низко · Доступны резак и стыковка',2.4)}
 }
 let a=context(s)
 if(a&&a.key!=='mount'&&(i.use||s.latch)&&s.high){
  if(!rockAt(p.x,p.y,43))s.high=false
  else say(s,'Закрыто скалой')
 }
 s.lift=clamp(s.lift+(s.high?1:-1)*dt*1.67);p.z=43+91*s.lift-26*s.hive.stand
 s.drill=null
 if((i.use||s.latch)&&a&&(s.lift<.18||a.key==='mount')){
  if(a.key==='mission')s.drill={x:a.o.x,y:a.o.y,dir:dir(p,a.o)}
  const o=a.o
  if(a.key==='mission'&&o.port&&o.method==='cut'){
   if(!i.dash&&!p.dash){
    damage(s,o,146*dt,'cut',p)
    s.operation='mission';s.progress=1-o.hp/o.max
    if(o.hp<=0){s.latch=false;s.operation=null;s.progress=0}
   }else{s.drill=null;s.operation=null;s.progress=0;s.latch=false}
  }else if(a.key==='mine'||a.key==='cut'){
   s.drill={x:o.x,y:o.y,dir:dir(p,o)}
   if(a.key==='cut'){
    if(!(o.hitAt>t-.15)){
     o.hitAt=t;o.wound=dir(o,p)
     fx(s,'ichor',{x:o.x+cos(o.wound)*45,y:o.y+sin(o.wound)*45,z:57},pink,0,{angle:o.wound})
    }
    if(s.grip){
     s.latch=false;s.cut+=dt*(has(s,1)?2:1)
     if(s.cut>=1){o.lost=min(6,(o.lost||0)+1);o.severAt=t;s.grip=0;o.cool=t+3.1;o.hp-=54;s.cut=0;fx(s,'parry',p);if(has(s,1,1))repair(s,22);say(s,'Щупальце отсечено')}
    }else o.hp-=dt*(has(s,1,3)?154:77)
    o.flash=t+.05
    if(o.hp<=0){s.hive.carcass={x:o.x,y:o.y,t};fx(s,'dissolve',o,pink,0);reward(s,8);earn(s,1,'Пожиратель');s.beast=null;s.grip=0;s.kills++;checkpoint(s);say(s,'Пожиратель уничтожен · +8 сплава')}
   }else{
    o.cut+=dt*(has(s,1)?1.07:.65)
    if(o.cut>=1){
     s.rocks=s.rocks.filter(r=>r!==o);s.latch=false
     reward(s,has(s,1,3)?7:5);if(has(s,1,1))repair(s,22)
     blast(s,o)
     practice(s,'mining');recover(s)
     if(!s.siegeUnlocked){
      s.siegeUnlocked=true;s.seekKit=false
      say(s,'Опоры собраны. «Осада» на суше → «Залп» → точка удара.',6)
     }else say(s,'Добыто сплава · +'+(has(s,1,3)?7:5))
     checkpoint(s)
     if(s.t>s.nextWave&&s.armed){s.nextWave=t+26;beginWave(s,o,3,2)}
    }
   }
   if(has(s,1,2)&&t>s.nextCut){
    s.nextCut=t+.47
    for(const b of s.ships.filter(b=>dist(o,b)<237).slice(0,3)){damage(s,b,33);ray(s,o,b,cyan)}
   }
  }else{
   if(s.operation!==a.key){s.operation=a.key;s.progress=0}
   const duration=a.key==='mission'?s.mission.phase==='valve'?4.1:2.35:a.key==='mount'?.18:a.key==='dock'?2.45:a.key==='pad'&&s.carrying<0?2:a.key==='scan'?1.9:.82
   s.progress+=dt/duration
   if(s.progress>=1){s.progress=0;s.operation=null;s.latch=false;use(s,a)}
  }
 }else{
  s.progress=0;s.operation=null
  if(!a||s.grip)s.latch=false
 }
}
function pilot(s,i,dt){
 const p=s.p,t=s.t
 p.inv=max(0,p.inv-dt);p.dash=max(0,p.dash-dt)
 if(s.fixed&&t-s.lastHit>6.5&&!(s.suppressed>t))p.shield=min(s.maxShield,p.shield+dt*(s.found.includes(2)?8.4:4.2))
 if(i.dash&&s.fixed)s.latch=false
 hands(s,i,dt)
 if(s.grip||s.ending||s.entryScene||scene(s.hive))return
 let x=i.x||0,y=i.y||0
 // Catch a moving craft on a single action tap. Cutting, mining and combat remain free.
 const mooring=(i.use||s.latch)&&!i.dash&&context(s)
 if(mooring&&!['cut','mine'].includes(mooring.key)){
  const q=mooring.o
  x=clamp((q.x-p.x)*.006,-.5,.5);y=clamp((q.y-p.y)*.006,-.5,.5)
  p.vx*=.79;p.vy*=.79
 }
 const d=hypot(x,y)
 if(i.turn!=null&&!mooring&&!p.dash&&!anchor(s.hive)&&!busy(s.hive))p.dir+=clamp(i.turn,-1,1)*3.19*dt
 else if(d>.07&&!p.dash&&!i.reverse)p.dir+=turn(atan2(y,x)-p.dir)*min(1,dt*11)
 if(i.dash&&s.fixed&&t>=s.dashAt){
  if(s.delivered[1]){
   s.echo={x:p.x,y:p.y,z:p.z,vx:0,vy:0,dir:p.dir,until:t+3}
   fx(s,'shield',p)
  }
  p.dash=.205;s.dashAt=t+2.6;fx(s,'dash',p)
  if(d>.1)p.dir=atan2(y,x)
  if(has(s,3,2)){for(const m of s.missiles)if(m.enemy&&dist(m,p)<360)m.miss=true;s.shots=s.shots.filter(b=>!b.hurt||dist(b,p)>360);for(const b of s.ships)if(dist(b,p)<320)b.stun=t+1.6}
 }
 s.sputter=!s.fixed&&(sin(t*12)+sin(t*4.4)>.72||t%3.7<.2)
 const speed=(nano(s.hive)?329:s.fixed?(s.high?301:249):s.sputter?87:155)*(s.carrying>=0?.79:1)
 if(p.dash){p.vx=cos(p.dir)*793;p.vy=sin(p.dir)*793}
 else{
  p.vx+=(x*speed/max(1,d)-p.vx)*dt*7
  p.vy+=(y*speed/max(1,d)-p.vy)*dt*7
 }
 const colPrev=colActive(s)?{x:p.x,y:p.y,z:p.z}:null
 p.x=clamp(p.x+dt*p.vx,-s.wx,s.wx);p.y=clamp(p.y+dt*p.vy,-s.wy,s.wy)
 if(!busy(s.hive))constrain(p)
 else{
  p.x=clamp(p.x,1090,3730);p.y=clamp(p.y,-2910,540)
  return
 }
 if(colPrev){colSweep(s,p,colPrev,p.r);colCross(s,colPrev)}
 if(!s.high)for(const b of s.blocks)if(b.hp>0&&dist(b,p)<b.r+14){
  if(p.dash)demolish(s,b)
  else{let u=dir(b,p);p.x=b.x+cos(u)*(b.r+14);p.y=b.y+sin(u)*(b.r+14)}
 }
 if(t>=s.nextSmoke){
  if(s.sputter)fx(s,'cough',p)
  s.nextSmoke=t+.29
  if(!s.high||s.carrying>=0||i.fire)s.trails.push({x:p.x,y:p.y,t})
  if(s.trails.length>38)s.trails.shift()
 }
 const launchPulse=pulseInput(s,i.pulse)
 if(launchPulse&&spareReturn(s)){
  reverseOne(s,wingAPI)
  if(s.returnAt===t){s.spareUsed=p.flareAt;s.singleReturn=t}
 }else if(launchPulse&&s.fixed&&t>=s.pulseAt){
  s.pulseAt=t+9;s.pulseUntil=t+.93
  reverseOne(s,wingAPI)
  if(s.returnAt===t&&trained(s,1)){s.dashAt=t;s.pulseAt-=2.5}
  fx(s,'pulse',p)
  if(s.strike&&(dist(p,s.strike)<292||s.delivered[2])){
   const a=s.delivered[2]&&s.ships.find(a=>a.id===s.strike.sender&&a.hp>0)
   if(a){
    Object.assign(s.strike,{x:a.x,y:a.y,z:a.z,until:t+.32,back:true})
    say(s,'Ложные координаты приняты. Уходите от передатчика!')
   }else{s.strike=null;say(s,'Подсветка цели сорвана')}
  }
  if(s.delivered[0])for(const q of s.shots)if(q.hurt&&dist(p,q)<292){
   const b=s.ships.find(a=>a.id===q.src&&a.hp>0)||lock(s,{})
   if(!b)continue
   const u=dir(q,b)
   Object.assign(q,{hurt:0,life:1.75,angle:u,comet:true,reflected:true,trail:[],id:b.id})
   fx(s,'parry',q)
  }
  s.shots=s.shots.filter(b=>!b.hurt||dist(p,b)>292)
  for(const a of s.ships)if(dist(a,p)<292){a.stun=t+1.15;a.muted=t+4;damage(s,a,22)}
  for(const b of s.blocks)if(b.hp>0&&dist(b,p)<177)demolish(s,b)
 }
 if(nano(s.hive)||anchor(s.hive))return
 if(i.tactical&&isLab(s))executeTactical(s,i.tactical,wingAPI)
 else if(i.point)comet(s,i.point,wingAPI)
 else if(i.fire&&t>=s.nextFire)shoot(s,i)
 if(t>s.nextAuto){
  const a=lock(s,{},false)
  if(a){damage(s,a,s.fixed?6:4);ray(s,p,a,cyan);fx(s,'shot',p);s.nextAuto=t+(s.fixed?.34:.51)}
 }
 turret(s,i,dt)
}
function predator(s,dt){
 const b=s.beast,p=s.p,t=s.t
 if(!b)return
 if(nano(s.hive)){
  // A cornered predator recoils but cannot outrun pursuing drones.
  if(b.hitAt>t-.19){
   const u=b.wound??dir(b,p),x=b.x-cos(u)*dt*30,y=b.y-sin(u)*dt*30
   if(!rockAt(x,y,55,s.broken)&&Math.abs(x)<s.wx-60&&Math.abs(y)<s.wy-60){b.x=x;b.y=y}
   b.dir=(b.dir??u)+turn(u-(b.dir??u))*min(1,dt*4.8)
  }
  return
 }
 if(s.grip){
  s.grip-=dt
  p.x+=(b.x-p.x)*dt*.59;p.y+=(b.y-p.y)*dt*.59;p.vx=p.vy=0
  if(s.grip<=0){p.shield=0;p.inv=0;hurt(s,65,{cause:'grip'});s.grip=0;b.cool=t+5;s.cut=0;say(s,'Повреждён корпус. Уходите на высоту!')}
  return
 }
 const prey=near(b,s.ships.filter(a=>a.z<80&&a.hp>0&&!a.roost&&a.type!=='core'&&a.type!=='gun'),300)
 const o=prey||p,d=dist(b,o)
 if(b.hunt!==o.id){b.hunt=o.id;b.wind=0}
 if(s.high&&!prey){b.wind=0;return}
 const face=dir(b,o)
 b.dir=(b.dir??face)+turn(face-(b.dir??face))*(1-Math.exp(-dt*5.2))
 if(b.cool>t)return
 const speed=d>176?min(124,48+(d-176)*.78):0
 b.speed=(b.speed||0)+(speed-(b.speed||0))*(1-Math.exp(-dt*5))
 if(b.speed>1){
  const u=b.dir+(rockAt(b.x+cos(b.dir)*65,b.y+sin(b.dir)*65,55,s.broken)?1.21:0)
  b.x+=cos(u)*dt*b.speed;b.y+=sin(u)*dt*b.speed
  const hit=rockAt(b.x,b.y,55,s.broken)
  if(hit){const a=atan2(b.y-hit[1],b.x-hit[0]);b.x=hit[0]+cos(a)*(.88*hit[2]+13);b.y=hit[1]+sin(a)*(.88*hit[2]+13)}
  if(shore(b.x,b.y)<0&&!(b.nextRipple>t)){
   disturb(s,b.x,b.y,.51+b.speed*.006,'swim');b.nextRipple=t+.25
  }
 }
 if(d>176){b.wind=0;return}
 b.wind+=dt
 if(b.wind>1.17+.085*(b.lost||0)){
  if(prey){prey.hp=0;blast(s,prey);b.cool=t+2}
  else {fx(s,'roar',b,pink,0);s.grip=4;s.cut=0;s.latch=false;say(s,'Удерживайте резак, чтобы освободиться!')}
  b.wind=0
 }
}
function apparition(s,dt,input){
 const t=s.entryScene
 if(!s.seen){
  fx(s,'roar',{x:355,y:30},pink,0)
  s.seen=true
  s.beast={x:355,y:30,dir:1.55,hp:281,wind:0,cool:0}
  const a=unit(s,'scout',230,692,{caught:true})
  s.victim=a.id;fx(s,'alert',pad)
 }
 const b=s.beast,a=s.ships.find(a=>a.id===s.victim)
 if(a){
  const k=clamp((t-1.6)/4.8)
  a.x=230+125*k;a.y=692-min(362,t*220)-275*k;a.dir=-1.24
  if(t>1.3&&t<6.4&&input.rescue){
   s.rescued=true;s.p.shield=0;s.suppressed=s.t+17;s.lastHit=s.t
   s.ally={x:a.x,y:a.y,z:63,vx:0,vy:0,dir:0,fire:0}
   fx(s,'pulse',a);fx(s,'shield',s.p);b.cool=s.t+6
   s.ships=s.ships.filter(q=>q!==a)
  }else if(t>6.4){a.hp=0;blast(s,a);s.ships=s.ships.filter(q=>q!==a);fx(s,'cannon',a)}
 }
 s.entryScene+=dt
 if(s.entryScene>7.5||s.rescued&&t>4.9){
  s.entryScene=0;b.cool=s.t+(s.rescued?4:.6);s.p.inv=2;s.p.vx=s.p.vy=0
  say(s,s.hive.gift&&!s.hive.cool&&s.carrying<0?
   (s.rescued?'07 · Я прикрою. Ведите Рой к пасти!':'Сигнал пропал. Подведите Рой вплотную.') :
   s.rescued?'07 · Я прикрою. Уходите наверх!':'Пожиратель · Наберите высоту или режьте щупальца вблизи.',6)
  checkpoint(s)
 }
}
// Three shuttles cross the firing zone. The pad can protect the pilot alone.
// Each new firing command can cover a transport. A saved scout can cover one miss.
function evacuation(s,t,i){
 const n=1+Math.floor((t-8.3)/4.5)
 if(n<1||n>3){s.evac=null;return}
 const age=t-8.3-(n-1)*4.5
 if(s.evac?.n!==n){
   s.evac={n,dx:n===2?-1:1,safe:false,lost:false}
   fx(s,'alert',pad)
 }
 const a=s.evac
 a.age=age;a.x=a.dx*(age-2)*164;a.y=406-70*n;a.z=111+24*age
 a.open=age>.45&&age<3.42&&!a.safe&&!a.lost
 const cover=a.open&&(i.cover||i.fire&&!s.held)
 const help=a.open&&!cover&&age>3.18&&s.rescued&&!s.covered
 if(cover||help){
  a.safe=true;a.open=false;a.parry=age
  s.survivors=(s.survivors||0)+1
  if(help){s.covered=true;a.help=true}
  fx(s,'comet',a)
 }else if(!a.safe&&!a.lost&&age>=3.42){
  a.lost=true;a.open=false;blast(s,a);fx(s,'cannon',a)
 }
 if(a.safe&&!a.burst&&age-a.parry>.31){a.burst=true;fx(s,'nova',a);fx(s,'parry',a)}
 s.held=i.fire
}
function finale(s,dt,i){
 const t=s.ending,p=s.p
 evacuation(s,t,i)
 const crosses=n=>t<n&&t+dt>=n
 if(crosses(2)||crosses(4)||crosses(6))fx(s,'lift',pad)
 if(crosses(6.5)){fx(s,'alert',pad);say(s,'Три борта просят прикрытия. Огонь по болидам!',2.1)}
 if(crosses(10)){fx(s,'shield',pad);say(s,'Защита стола включена. Идёт запуск.',4)}
 if(crosses(11))fx(s,'beam',pad)
 if(t>=9&&t<24&&!(s.nextFall>t)){
  s.nextFall=t+.43
  const n=s.kicks++,a=n*2.39,r=n%3?369+rand(s)*435:rand(s)*112
  const o={x:cos(a)*r,y:300+sin(a)*r,life:2,n,defend:n%3===0}
  if(n===10)Object.assign(o,{x:-510,y:5,mountain:true,defend:false})
  s.falls.push(o)
 }
 for(const o of s.falls){
  o.life-=dt
  if(o.defend&&o.life<(o.n%2?.68:.38)){
   o.life=-1;fx(s,o.n%2?'cannon':'parry',o);fx(s,'nova',o)
  }else if(o.life<=0){
   blast(s,o,true)
   if(o.mountain){s.broken=t;fx(s,'cannon',o);say(s,'Удар по хребту. Стол ещё держится!',3)}
  }
 }
 s.falls=s.falls.filter(o=>o.life>0)
 if(t>11&&t<16&&!(s.scorch>t)){
  s.scorch=t+.18;blast(s,{x:420+sin(t*2)*97,y:-360+255*(t-11),beam:true})
 }
 if(crosses(21)){say(s,'Крепления сброшены. Взлетаем!',3);fx(s,'alert',p)}
 if(crosses(23))fx(s,'dash',p)
 if(crosses(25.1)){blast(s,pad,true);fx(s,'cannon',pad)}
 if(t>=23){p.dir=-PI/2;p.z=43+min(600,(t-23)**2*56);p.vy=-310}
 s.ending+=dt
 if(s.ending>=33){s.mode='won';checkpoint(s)}
}
export function resumeLaunch(s){
 if(s.mode!=='won'||s.quarryDone)return s
 s.mode='play';s.ending=0;s.evac=null;s.high=false;s.lift=0;s.p.z=43
 s.p.hp=s.maxHp;s.survivors=0;s.covered=false;s.held=false;s.wx=4100
 failLaunch(s,wingAPI)
 return s
}
export function toOrbit(s){return enterOrbit(s,wingAPI)}
export function decision(s,key){return choose(s,key,wingAPI)}
export function exercise(space=false){
 const s=estuary()
 Object.assign(s,{seen:true,delivered:[true,true,true],found:[0,1,2],ore:20,insight:6,maxHp:135,maxShield:65})
 for(const a of s.cells)a.free=true
 s.mods=[[0,1],[0],[0,1],[0,1],[0,2],[0],[0,1],[0,2]]
 Object.assign(s.hive,{gift:true,won:true,stage:'done',eaten:12,marked:false})
 Object.assign(s.p,{hp:135,shield:65,x:0,y:300})
 if(space)return toOrbit(s)
 s.ships=[];failLaunch(s,wingAPI);return s
}
const wingAPI={occluded,shelf,fracture,unit,purge,detonate,bomb,fall,fx,say,damage,hurt,demolish,blast,beginWave,rockAt,checkpoint}
export function step(s,i={},dt=1/60){
 if(s.mode!=='play')return
 s.t+=dt;const start=s.events.length
 if(s.mission?.orbit){s.rain=0;s.windX=s.windY=0}else weatherStep(s,dt)
 const phase=s.t%75
 if(!scene(s.hive)&&!busy(s.hive)&&(phase>=17.37&&phase-dt<17.37||phase>=27.6&&phase-dt<27.6))fx(s,'thunder',s.p,cyan,0)
 if(!s.mission?.orbit)settle(s,dt)
 if(s.mode!=='play')return
 if(s.ending){finale(s,dt,i);ripple(s,dt,start);return}
 if(s.entryScene){apparition(s,dt,i);return}
 s.links=s.links.filter(b=>(b.life-=dt)>0)
 if(sequence(s,i,dt,wingAPI))return
 const command=wings(s,i,dt,wingAPI)
 if(scene(s.hive))return
 pilot(s,command,dt)
 wingStep(s,dt,wingAPI)
 if(!s.entryScene&&!s.ending&&s.hive.stage!=='flight'&&!scene(s.hive))advance(s,dt,wingAPI)
 if(s.entryScene||s.ending||busy(s.hive)||scene(s.hive))return
 if(s.patrol&&s.t>=s.patrol){beginWave(s,dock,4,1);s.patrol=0}
 if(s.ambush&&s.nextWave<=s.t){
  s.ambush=false;s.nextWave=s.t+31;beginWave(s,pad,4+count(s),2)
 }
 s.still=hypot(s.p.vx,s.p.vy)<55?(s.still||0)+dt:0
 if(!s.mission?.orbit&&(s.scars?.length||s.slicks?.length||s.grass?.length))advanceFire(s,woodland(s),hurt,damage)
 if(!s.mission?.orbit&&s.scars?.length)firefront(s,shore,hurt,woodland(s),damage)
 if(s.mode!=='play')return
 if(s.hive.stage==='battle'||s.acid||s.coat)corrosion(s,dt,shore,hurt,fx)
 if(s.mode!=='play')return
 if(i.orbital)designate(s,i.orbital)
 if(s.orbital&&s.t>=s.orbital.until){
  const q=s.orbital;s.orbital=null;s.lastStrike={...q,t:s.t}
  blast(s,q,true);fx(s,'cannon',q)
  for(const a of [...s.ships])if(a.hp>0&&!a.roost&&a.z<97&&dist(a,q)<188)damage(s,a,205,'strike',q)
  for(const b of s.blocks)if(b.hp>0&&dist(b,q)<188)demolish(s,b)
  if(s.p.z<97&&dist(s.p,q)<188)hurt(s,58,{cause:'orbital'})
  if(s.mode!=='play')return
 }
 if(s.mission)advanceMission(s,i,dt,wingAPI)
 if(s.mode!=='play')return
 if(!s.mission)predator(s,dt)
 hostiles(s,dt);bodies(s,dt,constrain,!s.grip&&!nano(s.hive)&&!anchor(s.hive),clearPath);ballistics(s,dt)
 if(s.strike&&s.t>=s.strike.until){
  const b=s.strike;s.strike=null;s.lastStrike={...b,t:s.t}
  blast(s,b,true);fx(s,'cannon',b)
  if(dist(s.p,b)<153&&abs(s.p.z-b.z)<48)hurt(s,49,{cause:'strike'})
  let hit=false
  for(const a of s.ships)if(!a.roost&&dist(a,b)<174&&abs(a.z-b.z)<60){damage(s,a,174,'strike',b);hit=true}
  if(hit)say(s,'Их залп накрыл собственный отряд.')
  for(const a of s.blocks)if(a.hp>0&&dist(a,b)<175)demolish(s,a)
 }
 s.ships=s.ships.filter(a=>a.hp>0&&!a.retired)
 s.drops=s.drops.filter(o=>{
  if(dist(o,s.p)<136){reward(s,1);recover(s);return false}
  return (o.ttl-=dt)>0
 })
 if(!s.mission?.orbit)ripple(s,dt,start)
}
