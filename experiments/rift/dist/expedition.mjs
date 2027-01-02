import {floorZ,fracture,detach,shear,rubbleStep,inPit} from './bedrock.mjs'
import {active as colActive,line as colLine,affordance as colAction,use as colUse,patrolDeck} from './colossus.mjs'
// Both chapters run in the Delta fixed step. Mission state contains data
// only. Part IDs, destroyed shelves and moving escorts survive JSON saves.
import {feed} from './swarm.mjs'
import {earn} from './progress.mjs'
const {cos,sin,hypot,min,max,PI,atan2}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const pt=(x,y,label='',r=56,z=30)=>({x,y,label,r,z})
export const pit=pt(0,-5700,'Северный карьер',1950)
export const rim=pt(90,-3660,'Станция связи')
export const engines=[pt(-1380,-4850,'Дробилка'),pt(1430,-5350,'Элеватор'),pt(-345,-7260,'Бур')]
const equipment=['Рой','Рельса','Ракеты','Комета']
const methods=['nano','rail','rocket','comet']
const channels=['Запад','Восток','Север']
export const names=['Внешний пояс','Разорванная связь','Тёмная верфь','Караван обломков','Кольцо']
const cutSealTip='Опуститесь к замку и включите резак.'
const cutSealBrief='Подлетите к приводу в нижнем ярусе и включите резак. Держитесь рядом, пока он режет замок. Если придётся уйти рывком, вернитесь и закончите работу. За створкой вас ждёт «Страж». Лучше не задерживаться на линии его луча.'
const home=pt(0,300,'Стартовый стол')
const at=(s,x,y,label,r,z)=>pt(x,s.mission.cy+y,label,r,z)
const act=(s,id)=>s.ships.find(a=>a.id===id&&a.hp>0)
const part=(s)=>act(s,s.mission.actor)
const orbitalLock=m=>m?.orbit&&m.sector===4&&(m.phase==='seal'||m.phase==='boss'&&m.part===2)
const gateMethod=s=>s.hive.gift?'nano':'cut'
// Only repair a contradictory live lock from a saved orbit. A recorded gift is never revoked.
export function restoreOrbitLock(s){
 if(s.hive.gift||!orbitalLock(s.mission))return
 const a=part(s)
 if(a?.port&&a.method==='nano'){
  a.method='cut'
  const m=s.mission,tip=m.phase==='seal'?cutSealTip:'Резак · '+a.label.toLowerCase()
  if(s.notice===m.tip)s.notice=tip
  m.tip=tip
  if(m.phase==='seal'&&s.brief?.title==='V · Кольцо')s.brief.body=cutSealBrief
 }
}
const notice=(s,text,sec=5)=>{s.notice=text;s.until=s.t+sec}
const swarm=s=>s.hive.left>0
const wing=(s,a,api,n=2)=>{
 const living=s.ships.filter(o=>o.response&&o.hp>0).length
 for(let j=0;j<min(6-living,n);j++){
  const u=j*2.39+s.t
  let x=a.x+cos(u)*670,y=a.y+sin(u)*650
  if(hypot(s.p.x-x,s.p.y-y)<530){x=a.x-cos(u)*750;y=a.y-sin(u)*750}
  api.unit(s,['guard','flank','interceptor','scout'][j%4],x,y,{response:true,fire:s.t+2.4+j*.44})
 }
}
function checkpoint(s,phase,goal,msg,heal=0){
 const m=s.mission
 m.phase=phase;m.tip=msg||'';m.since=s.t;m.goal=goal;m.hold=0;m.actor=null;m.fired=0
 s.latch=false;s.progress=0;s.operation=null;s.saveId++
 if(heal){
  s.p.hp=min(s.maxHp,s.p.hp+heal);s.p.shield=min(s.maxShield,s.p.shield+24);s.p.inv=max(s.p.inv,2)
  s.ore+=3
 }
 if(msg)notice(s,msg,6)
}
function brief(s,title,body){
 s.brief={title,body}
 s.saveId++
}
function node(s,api,o,method,hp,title,extra={}){
 const m=s.mission
 const a=api.unit(s,'gun',o.x,o.y,{port:true,method,hp,max:hp,label:title,r:o.r||51,z:o.z??43,fire:1e12,...extra})
 m.goal={...o,label:title,z:a.z,r:a.r};m.actor=a.id
 if(method==='comet')s.nextComet=min(s.nextComet,s.t+.65)
 if(method==='rocket')s.nextRack=min(s.nextRack,s.t+.8)
 if(method==='nano')s.hive.cool=min(s.hive.cool,2.4)
 return a
}
function breakGround(s,o,api,r){
 const m=s.mission
 if(!m.orbit&&inPit(o.x,o.y)){
  fracture(s,o,r)
  api.fx(s,'cannon',o);api.fx(s,'boom',o,'#ffb24c',24)
  return
 }
 const hole={x:o.x,y:o.y,r,t:s.t,a:m.holes.length*1.89}
 m.holes.push(hole)
 if(m.holes.length>35)m.holes.shift()
 for(const a of m.stone)if(!a.down&&dist(a,hole)<r+a.r*.78)a.down=s.t
 api.fx(s,'cannon',o);api.fx(s,'boom',o,'#ffb24c',24)
}
export function strikePart(s,a,n,by,api){
 if(!a.port)return false
 if(a.hp<=0||!s.mission)return true
 if(a.weak&&s.t<a.unlock)return true
 if(a.method!==by&&!(a.method==='gun'&&['rail','rocket','comet','siege','rebound'].includes(by))){
  if(['rail','rocket','nano','comet'].includes(by)&&!(a.hint>s.t)){
   notice(s,'Уязвимость · '+(a.method==='cut'?'Резак':equipment[methods.indexOf(a.method)]||'Ручное оружие'),2.1);a.hint=s.t+2.8
   api.fx(s,'deflect',a,'#ffa365',0,{angle:s.p.dir})
  }
  return true
 }
 if(by==='nano'&&a.compressed&&!s.hive.squeeze&&!(s.mission.cascade&&dist(s.p,a)<139))return true
 // A chain explosion and the second comet must not count as a second salvo.
 if(by==='comet'&&a.last>s.t-1.6)return true
 if(by==='rocket'&&a.volley!==undefined&&s.t-a.volley<2&&a.burst>=155)return true
 if(by==='rocket'&&(!(a.volley>s.t-2))){a.volley=s.t;a.burst=0}
 if(by==='rocket'){n=min(n,155-a.burst);a.burst+=n}
 if(by==='nano')n=min(n,a.compressed?3.5:2.55)
 a.hp=max(0,a.hp-n);a.last=s.t;a.flash=s.t+.09
 if(a.hp>0)return true
 if(!s.mission.orbit)shear(s,a,a.weak?104:a.r)
 s.kills++;api.fx(s,'nova',a,'#ffae43',14);api.fx(s,'cannon',a)
 if(by==='nano')feed(s,5)
 return true
}
function clear(s,api){
 api.purge(s);s.shots=[];s.strike=s.orbital=null;s.pods=[];s.echo=null
 s.hive.stand=0;s.hive.rig=false;s.hive.rounds=[];s.hive.left=0;s.hive.feast=null;s.hive.cool=0
 s.hive.fly=[];s.hive.marked=false;s.hive.trace=[];s.hive.stage='done';s.hive.nest=null
 s.nextWave=s.t+3600;s.ambush=s.patrol=false;s.grip=0;s.beast=null;s.silence=s.t+10;s.acid=null;s.coat=0
 s.net={};s.links=[];s.waves=[];s.wrecks=[];s.falls=[]
}
export function failLaunch(s,api){
 clear(s,api)
 s.mission={cascade:true,phase:'trip',cy:pit.y,n:0,holes:[],stone:[],warn:[],since:s.t,goal:rim,orbit:false}
 const m=s.mission
 for(let i=0;i<75;i++){
  const u=i*2.39996,r=445+(i*743%1300)
  const o=pt(cos(u)*r,pit.y+sin(u)*r,'',41+19*(i%4))
  if(engines.every(a=>dist(a,o)>370))m.stone.push(o)
 }
 s.p.x=home.x;s.p.y=home.y;s.p.vx=s.p.vy=0;s.p.inv=6;s.p.shield=s.maxShield
 s.ships=s.ships.filter(o=>!o.response&&!o.raid&&dist(o,s.p)>850)
 s.wy=8160;s.saveId++
 api.fx(s,'lift',s.p)
 notice(s,'Пуск · набор тяги',2.4)
}
function rescueLane(f){
 return pt(-2050+3930*f,-5110-1040*sin(f*PI)+225*sin(f*PI*3),'Шахтёрский челнок',77,108)
}
function batteries(s,api){
 const m=s.mission,o=m.towers?pt(1860,-6870,'Восточная батарея'):pt(-1830,-6350,'Западная батарея')
 checkpoint(s,'batteries',o,'Выведите из строя батарею. Заходите ниже луча.',12)
 node(s,api,o,m.towers?'rocket':'rail',m.towers?265:363,o.label)
 for(let j of [-1,1])api.unit(s,'gun',o.x+j*235,o.y+190,{aa:true,response:true,hp:135,max:135})
 wing(s,o,api,2)
}
function interlude(s,dt,api){
 const m=s.mission,p=s.p,t=s.t,d=dist(p,m.goal)
 if(m.phase==='batteries'&&!part(s)){
  breakGround(s,m.goal,api,170)
  s.ships=s.ships.filter(a=>!a.aa||dist(a,m.goal)>380)
  if(++m.towers===2){
   m.blackout=true;if(m.cascade){rupture(s,api);return}startPlant(s,api)
   notice(s,'Радиолокационная сеть отключена. Теперь высота за вами.')
  }else batteries(s,api)
 }else if(m.phase==='railway'){
  if(d<485)m.travel=min(1,m.travel+dt/(m.cascade?23:36))
  const a=m.goal=rescueLane(m.travel)
  if(m.travel>m.next){
   wing(s,a,api,2);m.next+=.31;s.saveId++
  }
  if(m.travel>=1){
   m.crew=true;earn(s,1,'Спасение');if(m.cascade){rupture(s,api);return}startPlant(s,api)
   notice(s,'Шахтёры вышли на связь. Ремонтные дроны помогут в бою.')
  }
 }else if(m.phase==='regulator'){
  const a=part(s)
  if(a){
   const u=(t-m.since)*.197
   a.x=cos(u)*1370;a.y=pit.y+sin(u)*905;a.homeX=a.x;a.homeY=a.y
   m.goal.x=a.x;m.goal.y=a.y
  }else{
   breakGround(s,m.goal,api,169);startPlant(s,api)
   notice(s,'Защита бура держится на двух мачтах. Отключите обе импульсом.')
  }
 }
 if(['railway','batteries','regulator'].includes(m.phase)&&d<970&&t>m.barrage){
  m.barrage=t+4.9
  for(let j=-1;j<2;j++)m.warn.push({...pt(p.x+p.vx*.57+j*134,p.y+p.vy*.57+50*sin(t+j),'',119),at:t+2.25+.15*j,high:false})
  api.fx(s,'alert',p)
 }
 if(m.crew&&m.phase==='boss'&&t>=(m.fixAt||0)&&p.hp<s.maxHp){
  p.hp=min(s.maxHp,p.hp+12);m.fixAt=t+12;notice(s,'Бригада на связи · ремонт +12')
 }
 if(p.z<101&&m.phase==='boss'&&!swarm(s)){
  for(let j=m.holes.length-1;j>=0;j--){
   const a=m.holes[j],age=t-a.t
    if(age>4)break
    if(a.harmless)continue
   const gap=dist(p,a)
   if(gap<a.r&&gap>0){
    const f=(1-gap/a.r)*(1-age/4)*dt*680
    p.vx+=(p.x-a.x)/gap*f;p.vy+=(p.y-a.y)/gap*f
    if(age>.62&&!(m.ventAt>t)){api.hurt(s,8,{cause:'vent'});m.ventAt=t+1.6;notice(s,'Выброс из недр · наберите высоту')}
    break
   }
  }
 }
}
function startPlant(s,api){
 const m=s.mission,i=m.n,a=engines[i]
 const q=[pt(-810,-4400,'Распределитель'),pt(1040,-4640,'Затвор'),pt(-995,-6710,'Синхронизатор')][i]
 checkpoint(s,['shunt','valve','sync'][i],q,['Сбейте распределитель. За полем Рой распадается.','Ниже у затвора. Подключите резак к контуру.','Сорвите синхронизацию импульсом у двух мачт.'][i],12)
 m.field=true;m.timer=0;m.sync=0
 if(i===0)node(s,api,q,'gun',265,'Распределитель')
 for(let j=0;j<3;j++){
  const u=j*PI*2/3+.9
  if(m.blackout&&j!==1)continue
  api.unit(s,'gun',a.x+cos(u)*470,a.y+sin(u)*470,{aa:j!==1,response:true,hp:112,max:112})
 }
 wing(s,q,api,2)
}
function openContact(s,api){
 const m=s.mission,b=engines[m.n],j=m.contact
 const outer=j<m.n,angle=2.3*m.n+s.t*.19+(j?PI:0)
 const arm=outer?([215,257,232][m.n])*(j?.81:1.51):0
 const o={x:b.x-arm*sin(angle),y:b.y+arm*cos(angle),r:outer?72:94,z:outer?85:55}
 node(s,api,o,'nano',outer?485:780+135*m.n,outer?(j?'Противовес':'Ротор'):b.label,{compressed:true,arm})
 m.tip=outer?'Держитесь у подсвеченного узла и удерживайте «Сжать». После ротора откроется следующий контакт.':'Войдите Роем в центр привода и удерживайте «Сжать».'
 if(j>0){s.saveId++;s.hive.left=max(s.hive.left,swarm(s)?5.8:0)}
}
function breach(s,api){
 const m=s.mission,a=engines[m.n]
 m.field=false
 checkpoint(s,'machine',a,'Поле снято. Войдите в привод Роем и удерживайте «Сжать».',10)
 m.contact=0;openContact(s,api)
 api.fx(s,'flux',a)
}
function rupture(s,api){
 const m=s.mission
 checkpoint(s,'fault',{...pit,label:'Дно котловины'},m.crew?'Бригада замкнула цепь. Уходите от элеватора!':'Радары погасли. Вся энергия идёт в недра!',24)
 s.hive.cool=0;m.warn=[];m.field=false;m.chain=1
}
function appear(s,api){
 const m=s.mission
 checkpoint(s,'rise',pit,'Под дном карьера есть ещё один потребитель…',50)
 m.boss=pt(0,pit.y,'Землерой',240,60);m.part=0
 s.hive.left=0;s.hive.cool=0;s.p.inv=12;m.warn=[]
 m.stone=m.stone.filter(o=>!o.down)
 s.ships=s.ships.filter(a=>!a.response)
 s.shots=[];api.purge(s);s.strike=null
}
function weak(s,api){
 const m=s.mission,i=m.part,b=m.boss
 m.fromX=b.x;m.fromY=b.y;m.prevDir=b.dir
 const p=m.orbit?[2,1,0,3]:[1,2,0,3]
 const j=p[i]
 const titles=m.orbit?['Блок наведения','Бронезамок','Сердце щита','Реактор']:['Шарнир','Пусковая шахта','Нервный узел','Сердце машины']
 const method=m.orbit&&j===0?gateMethod(s):methods[j]
 const task=(method==='cut'?'Резак':equipment[j])+' · '+titles[i].toLowerCase()
 checkpoint(s,'boss',b,task,15)
 m.volleyAt=s.t+.5;m.volleyN=m.orbit?0:i%2
 node(s,api,{...b,r:j===0?78:60,z:49},method,[1100,430,330,244][j],titles[i],{weak:true,unlock:s.t+4.3})
 if(i===0)brief(s,m.orbit?'Страж Кольца':'Под карьером',m.orbit?'Сначала сбейте наведение ракетами. Фиолетовую волну можно пройти рывком. Когда он приблизится, нажмите «Рывок».':'Машина поворачивает уцелевший борт. Следите за меткой уязвимости. Орудие меняется в ангаре бесплатно. Уходите рывком поперёк красной полосы. Над свежими провалами поднимайтесь выше.')
}
const portWeapon=(a)=>a.method==='cut'?'Резак':equipment[methods.indexOf(a.method)]||'Орудие'
function boss(s,dt,api){
 const m=s.mission,b=m.boss,t=s.t,p=s.p,a=part(s)
 if(!a){
  if(++m.part<4){earn(s,1,'Броня');weak(s,api);return}
  m.warn=[];m.ring=null
  api.fx(s,'boom',b,'#ffad52',52);api.fx(s,'nova',b)
  checkpoint(s,'sink',b,m.orbit?'Крейсер разламывается. Держитесь за обломками.':'Контур погас. Склоны обрушатся следом!',35)
  s.p.inv=8;s.hive.left=0
  return
 }
 const u=(t-m.since)*.21+m.part*1.68
 if(!m.orbit&&t>=(m.stampAt||0)){
  const foot=(m.stepNo=(m.stepNo??-1)+1)%6
  m.stampAt=t+1.54
  const w=u+foot*PI/3
  const o={x:b.x+cos(w)*354,y:b.y+sin(w)*354,at:t+.8,r:116,foot}
  m.warn.push(o);m.foot={...o,start:t}
 }
 b.x=sin(t*.19)*185;b.y=m.cy+cos(t*.16)*160;b.dir=u;b.hp=a.hp/a.max
 if(!m.orbit){
  const q=min(1,(t-m.since)*.68)
  b.x=(m.fromX||0)*(1-q)+b.x*q;b.y=(m.fromY||m.cy)*(1-q)+b.y*q
  b.dir=(m.prevDir||0)*(1-q)+u*q
 }
 a.x=b.x+cos(u)*176;a.y=b.y+sin(u)*176;a.homeX=a.x;a.homeY=a.y
 m.goal.x=a.x;m.goal.y=a.y
 const d=dist(b,p)
 if(t>m.volleyAt&&d<1360){
  const ang=atan2(p.y-b.y,p.x-b.x),k=m.volleyN++
  m.volleyAt=t+(s.hive.left>0?5.8:4.7)-m.part*.23
  if(m.orbit&&k%3===0){
   m.ring={x:b.x,y:b.y,at:t+1.6,r:0}
   api.fx(s,'alert',b)
  }else if(k%2===0){
   for(let j=0;j<4;j++)m.warn.push({...pt(p.x+sin(j*2.3)*j*101+p.vx*.48,p.y+cos(j*2.3)*j*101+p.vy*.48,'',128),at:t+2.1+j*.28,high:false})
   api.fx(s,'alert',b)
  }else{
   const v=ang+max(-.4,min(.4,(cos(ang)*p.vy-sin(ang)*p.vx)*.0019))
   m.warn.push({...b,beam:v,at:t+1.85,r:76});api.fx(s,'alert',b)
  }
  if(k===1||k%4===3)wing(s,b,api,m.blackout||m.route==='jam'||m.route==='ghost'?1:2)
 }
 if(m.ring){
  const r=m.ring
  r.r=max(0,(t-r.at)*waveSpeed)
  const d=dist(r,p)
  // The colour is transient, never a saved entitlement to a later dodge.
  r.safe=t>=r.at&&p.dash>0&&d<r.r+waveEdge+(waveSpeed+boostSpeed)*cueLead
  if(t>=r.at&&d<r.r+waveEdge){
   if(p.dash>0){p.shield=min(s.maxShield,p.shield+19);if(s.training?.rank===1)s.dashAt=t;notice(s,'Волна пройдена · Щит +19')}
   else api.hurt(s,27,{cause:'wave'})
   m.ring=null
  }else if(r.r>1490)m.ring=null
 }
}
function hazards(s,api){
 const m=s.mission,p=s.p
 for(const a of m.warn){
  if(a.at>s.t||a.done)continue
  a.done=true
  if(a.beam!=null){
   const u=cos(a.beam),v=sin(a.beam),dx=p.x-a.x,dy=p.y-a.y
   if(dx*u+dy*v>0&&dx*u+dy*v<1500&&Math.abs(dx*v-dy*u)<a.r)api.hurt(s,31,{cause:'beam'})
   for(let r=220;r<1450;r+=180)breakGround(s,{x:a.x+u*r,y:a.y+v*r},api,104)
  }else{
   if(dist(a,p)<a.r&&(a.high||p.z<104))api.hurt(s,22,{cause:'strike'})
   breakGround(s,a,api,a.r)
  }
 }
 m.warn=m.warn.filter(a=>s.t<a.at+.52)
 // Falling shelves and asteroids are actual obstacles in the lower layer.
 if(p.z<92&&!swarm(s))for(const o of m.stone){
  if(o.down||Math.abs(o.x-p.x)>o.r+19)continue
  const d=dist(o,p)
  if(d>=o.r+12||o.crack)continue
  const headroom=m.orbit?0:p.z-(floorZ(s,o.x,o.y)+o.r*.53)
  if(headroom>o.r*.81)continue
  const radius=headroom<0?o.r:o.r*Math.sqrt(1-(headroom/(o.r*.81))**2)
  if(d>=radius+12)continue
  if(p.dash){breakGround(s,o,api,o.r+24);continue}
  const angle=atan2(p.y-o.y,p.x-o.x),u=cos(angle),v=sin(angle)
  p.x=o.x+(radius+14)*u;p.y=o.y+(radius+14)*v
  const vn=min(0,p.vx*u+p.vy*v)
  p.vx-=1.17*vn*u;p.vy-=1.17*vn*v
 }
}
// Match the fixed-step boost (793 units/s, active for .205 s). This lead
// leaves about .09 s of the boost in reserve when flying into the front.
const waveSpeed=374,waveEdge=11,boostSpeed=793,cueLead=.115
export function waveDashCue(s){
 const r=s.mission?.ring,p=s.p
 if(!r||s.mode!=='play'||!s.fixed||p.dash>0||s.t<s.dashAt)return false
 const d=dist(r,p),delay=r.at-s.t
 const contact=max(delay,(d+waveSpeed*delay-waveEdge)/(boostSpeed+waveSpeed))
 if(contact<0||contact>cueLead)return false
 if(delay<=0)return true
 // The front does not exist until emission. Near the emitter an inward
 // boost can cross the centre between two game ticks and miss the front.
 // Sample the same 60 Hz clock as step(), including the first input tick.
 const tick=1/60
 let time=s.t,along=d
 for(let k=0;k<Math.ceil(cueLead/tick);k++){
  time+=tick;along-=boostSpeed*tick
  if(time>=r.at&&Math.abs(along)<waveSpeed*(time-r.at)+waveEdge)return true
 }
 return false
}
export function missionTarget(s){return s.mission.goal}
export function missionTask(s){
 if(colActive(s))return colLine(s)
 const m=s.mission,q=m.phase,a=part(s)
 if(q==='fault')return 'Цепная реакция · к центру котловины'
 if(q==='trip'&&s.t-m.since<2.1)return 'Запуск · набор тяги'
 if(m.ring)return waveDashCue(s)?'Рывок навстречу волне':'Следите за ударной волной'
 if(m.warn.some(a=>a.beam!=null&&!a.done))return 'Уйдите с линии луча'
 if(q==='railway')return (dist(m.goal,s.p)<485?'Прикрывайте челнок':'Догоните челнок')+' · '+Math.floor(m.travel*100)+'%'
 if(q==='split')return 'Выберите маршрут на карте'
 if(q==='ferry')return 'Сопроводите шахтёров'
 if(q==='regulator')return '«Комета» · бейте перед вагонеткой'
 if(q==='batteries'&&a)return portWeapon(a)+' · '+a.label+' '+Math.ceil(a.hp*100/a.max)+'%'
 if(q==='boss'&&a&&a.unlock>s.t)return a.label+' · защита '+Math.ceil(a.unlock-s.t)+' с'
 if(q==='boss'&&a)return portWeapon(a)+' · '+a.label+' '+Math.ceil(a.hp*100/a.max)+'%'
 if(q==='machine'&&a)return (swarm(s)?'Сжать':'Рой → Сжать')+' · '+a.label+' '+Math.ceil(a.hp*100/a.max)+'%'
 if(q==='seal'&&a?.method==='cut')return 'Срежьте замок · '+Math.ceil(a.hp*100/a.max)+'%'
 if(q==='scan')return 'Считайте код · '+m.index+'/2'
 if(q==='convoy')return (dist(s.p,m.train)>564?'Вернитесь к каравану':m.train.hp?'Транспорты '+m.train.hp+'/3':'Уцелел только буксир')+' · '+Math.floor(m.distance/54)+'%'
 if(q==='repair')return 'Держитесь у «Искры» · '+Math.floor(m.hold*100/(m.route==='ghost'?9:18))+'%'
 if(q==='lift')return 'Проведите груз за собой'
 return ({trip:'Пуск прерван · питание падает',rim:'Свяжитесь с Ивой на севере',shunt:'Сбейте распределитель',valve:'Срежьте блокировку затвора',sync:'Импульс у мачты · '+m.sync+'/2',rise:'Возвращайтесь к центру карьера',sink:'Отойдите от остова',return:'Верните питание на стартовый стол',route:'Выберите путь на карте',breach:'Разбейте антенны · '+m.index+'/2',yard:'Разомкните замки рельсой · '+m.index+'/2',socket:'Подключите тягач',fork:'Запитайте систему на карте',cross:'Подготовьте караван',gate:'Пройдите через Кольцо',finish:'Путь открыт',seal:'Разберите замок Роем',take:'Снимите груз',dock:'Закрепите груз на верфи'})[q]||m.goal.label
}
export function missionPhase(s){
 if(colActive(s))return 'Спящий колосс · разлом корпуса'
 const m=s.mission
 if(m.orbit)return (m.sector+1)+'/5 · '+names[m.sector]
 if(m.cascade&&m.n<3)return m.n?'Карьер · перегрузка':'Карьер · главная линия'
 if(m.phase==='boss')return 'Землерой · '+(m.part+1)+'/4'
 return m.n<3?'Карьер · приводы '+m.n+'/3':'Северный карьер'
}
export function missionAction(s){
 if(colActive(s))return colAction(s)
 const m=s.mission,d=dist(m.goal,s.p)
 if(m.phase==='return')return
 const a=part(s)
 if(a?.method==='cut'&&orbitalLock(m)&&!(a.unlock>s.t)&&!s.p.dash&&dist(a,s.p)<155)return {key:'mission',label:'Резак',o:a}
 if(a&&(a.method==='rail'&&s.rack||a.method==='rocket'&&!s.rack))return {key:'mount',label:'Взять · '+portWeapon(a),o:s.p}
 if(d<155&&['ferry','rim','valve','scan','socket','cross','dock','take','gate'].includes(m.phase))return {key:'mission',label:({ferry:'Сигнал',rim:'Связь',valve:'Резак',scan:'Считать',socket:'Захват',cross:'Пуск',dock:'Стыковка',take:'Забрать',gate:'Прыжок'})[m.phase],o:m.goal}
}

function choice(s,q){
 const m=s.mission
 checkpoint(s,q,s.p,q==='route'?'Ответьте на сигнал через карту':'Выберите систему на карте')
 m.goal={...s.p,label:'Карта'}
 s.decide=true
}
export function options(s){
 const m=s.mission
 if(m?.phase==='split')return [
  ['evacuate','Спасти шахтёров','Ведите челнок через карьер. Спасённая бригада будет чинить ваш корабль под огнём Землероя.'],
  ['silent','Лишить ПВО связи','Разбейте две батареи. Над приводами станет безопаснее, а на помощь Землерою придёт меньше истребителей.']]
 if(m?.phase==='route')return [['rescue','Помочь «Искре»','Удерживайте связь при налёте. Экипаж поможет чинить корабль.'],['jam','Заглушить погоню','Атакуйте обе антенны. У Кольца будет меньше охраны.'],...(m.code===2&&m.clean?[['ghost','Подмена кода','Потратьте 5 сплава. Антенна и короткая эвакуация дадут оба преимущества.']]:[])]
 if(m?.phase==='fork')return [['tug','Отдать ток тягачу','Быстрый проход мимо мин. Караван держит скорость.'],['lens','Включить линзу','Дальность обнаружения мин вырастет. Больше времени на манёвр.']]
 return []
}
export function choose(s,k,api){
 const m=s.mission
 if(!options(s).some(a=>a[0]===k))return false
 if(k==='ghost'&&s.ore<5)return false
 s.decide=false
 if(m.phase==='split'){
  m.rescue=k;m.barrage=s.t+4
  if(k==='evacuate'){
   checkpoint(s,'ferry',rescueLane(0),'Дайте сигнал у погрузочной платформы.',20)
   brief(s,'Последняя смена','Челнок идёт по старой канатной дороге. Держитесь рядом, чтобы вести его по маяку. Батареи наводятся на вас. Когда начнётся обстрел, поднимайтесь выше.')
  }else{
   m.towers=0;batteries(s,api)
   brief(s,'Два радара','Западная станция прикрывает восточную. Пробейте первую рельсой, затем разбейте вторую ракетами. Переключайте орудия кнопкой рядом с огнём. Внизу следите за местами падения снарядов.')
  }
 }else if(m.phase==='route'){
  if(k==='ghost')s.ore-=5
  m.route=k;sector(s,1,api)
 }else{
  m.device=k;sector(s,3,api)
 }
 return true
}
function sector(s,n,api){
 const m=s.mission
 clear(s,api)
 s.ships=[];s.blocks=[];s.rocks=[];s.drops=[];s.scars=[];s.slicks=[];s.grass=[]
 s.wx=4800;s.wy=20800;s.rain=0;s.windX=s.windY=0
 Object.assign(m,{cy:-17000,sector:n,index:0,stone:[],holes:[],warn:[],boss:null,ring:null,train:null,cargo:null,spawn:s.t+7})
 Object.assign(s.p,{x:0,y:m.cy+2900,vx:0,vy:0,inv:5,dir:-PI/2,hp:min(s.maxHp,s.p.hp+33),shield:s.maxShield})
 for(let i=0;i<110;i++){
  const o=at(s,4110*sin(i*1.72+n),3130*cos(i*2.85+.9*n),'',36+i*37%105)
  if(dist(o,s.p)>520&&Math.abs(o.x)>245)m.stone.push(o)
 }
 if(n===0){
  m.code=0;m.clean=true
  checkpoint(s,'scan',at(s,-2370,790,'Обломок «А»'),'Восстановите оба фрагмента кода.')
  brief(s,'I · Внешний пояс','Ива слышит ваш позывной с погибшего корабля. Считайте два фрагмента чёрного ящика. Хотите скрыть подход к Кольцу — сохраните обе антенны обломков и не подпускайте к ним преследователей.')
 }else if(n===1){
  if(m.route==='rescue')checkpoint(s,'repair',at(s,-1630,-510,'«Искра»',109),'Прикройте эвакуацию.')
  else antenna(s,api)
  brief(s,'II · Разорванная связь',m.route==='rescue'?'Ника просит прикрыть стыковку спасательной шлюпки. Не стойте на месте. Летайте в пределах голубого маяка. Накопленное время сохраняется.':m.route==='ghost'?'Обманите ретранслятор. Уничтожьте западную антенну, после чего подойдите к «Искре» под чужим позывным.':'Уничтожьте пару ретрансляторов на разных концах пояса. Между залпами экипаж передаёт координаты патрулям.')
 }else if(n===2){
  checkpoint(s,'yard',at(s,2120,1300,'Восточный замок'),'Линза и тягач подключены к одной шине.')
  node(s,api,m.goal,'rail',215,'Восточный замок')
  brief(s,'III · Тёмная верфь','Здесь собирали Землероя. Пробейте два замка рельсой. На нижнем ярусе захватите краном источник питания и отбуксируйте его к верфи. Энергии хватит на одно устройство.')
 }else if(n===3){
  checkpoint(s,'cross',at(s,-2500,2120,'Караван'),'Караван ожидает сигнала.')
  brief(s,'IV · Караван обломков','Держитесь рядом с транспортами, чтобы они шли за вашим маяком. Гасите мины импульсом или уничтожайте их «Кометой» до подхода колонны. За каждый уцелевший транспорт получите сплав. Можно отойти, остановить караван и расчистить путь.')
 }else{
  const method=gateMethod(s)
  checkpoint(s,'seal',at(s,0,1230,'Замок Кольца',86),method==='nano'?'Рой может пройти сквозь замок.':cutSealTip,18)
  node(s,api,m.goal,method,730,'Замок Кольца')
  brief(s,'V · Кольцо',method==='nano'?'За последней створкой стоит «Страж». Проникните в привод Роем. Используйте рывок против ударной волны и меняйте орудия по подсказке. Не оставляйте корабль на линии луча.':cutSealBrief)
 }
 if(n!==3)wing(s,m.goal,api,3)
}
export function enterOrbit(s,api){
 clear(s,api)
 s.mode='play';s.ending=0;s.entryScene=0;s.newPower=null;s.fireDemo=false;s.crossing=null;s.intercept=false;s.carried=null
 s.p.z=43;s.high=false;s.lift=0;s.breach=false;s.ore+=2*(s.survivors||0)
 s.mission={orbit:true,sector:0,route:null,cy:-17000,holes:[],warn:[],stone:[],n:3}
 sector(s,0,api)
 return s
}
function antenna(s,api){
 const m=s.mission
 checkpoint(s,'breach',m.index?at(s,2210,-1840,'Восточная антенна'):at(s,-2100,1240,'Западная антенна'),'Атакуйте ретранслятор')
 node(s,api,m.goal,'gun',390,m.goal.label)
}
function gate(s){
 checkpoint(s,'gate',at(s,0,-2830,'Врата',140),'Коридор открыт. Войдите в створ.',14)
 earn(s,1,'Сектор')
}
export function missionUse(s,api){
 if(colActive(s))return colUse(s,api)
 const m=s.mission
 switch(m.phase){
  case 'ferry':
   m.travel=0;m.next=.13;m.barrage=s.t+2
   checkpoint(s,'railway',rescueLane(0),'Челнок на линии. Если уйдёте далеко, он остановится.')
   break
  case 'rim':
   s.hive.gift=true;s.hive.found=true;s.hive.cool=0
   startPlant(s,api)
   brief(s,'Обратный ток','Ива нашла общий привод. Сбейте распределитель ракетами или рельсой. Отправьте Рой в дробилку и зажмите «Сжать». Обратный ток пройдёт по всей цепи. С высоты вас заметит ПВО.')
   break
  case 'valve':breach(s,api);break
  case 'scan':
   m.code++;s.ore+=4
   if(++m.index===1){
    checkpoint(s,'scan',at(s,2160,-1440,'Обломок «Б»'),'Код А принят. Вторая половина за поясом.',15);wing(s,m.goal,api,3)
   }else choice(s,'route')
   break
  case 'socket':
   m.cargo={...s.p}
   checkpoint(s,'lift',at(s,0,-1900,'Шина верфи'),'Тяните батарею к шине. Не бросайте её рывком.')
   wing(s,m.goal,api,2);break
  case 'take':m.cargo={...m.goal};checkpoint(s,'lift',at(s,0,-1900,'Шина верфи'),'Трос закреплён.');break
  case 'dock':m.cargo=null;choice(s,'fork');break
  case 'cross':
   m.distance=0;m.train={...m.goal,hp:3}
   checkpoint(s,'convoy',m.train,'Удерживайте курс перед головным кораблём.')
   m.mines=Array.from({length:10},(_,i)=>({...lane(m,440+i*480),r:108,off:false}))
   m.next=600;break
  case 'gate':
   if(m.sector===4){
    s.mode='victory';s.saveId++
   }else sector(s,m.sector+1,api)
 }
}
function lane(m,d){return pt(-2500+d*.91+240*sin(d*.002),m.cy+2120-d*.85+230*sin(d*.0015),'Головной транспорт',82,60)}
function convoy(s,dt,api){
 const m=s.mission,p=s.p
 if(dist(p,m.train)<564)m.distance+=dt*(m.device==='tug'?163:124)
 Object.assign(m.train,lane(m,m.distance))
 m.goal=m.train
 if(m.distance>m.next){
  wing(s,m.train,api,2);m.next+=1680;s.saveId++
 }
 for(const mine of m.mines){
  if(mine.off)continue
  if(s.fronts.some(o=>dist(o,mine)<o.r+78)){mine.off=true;api.fx(s,'nova',mine);continue}
  if(s.pulseUntil>s.t&&dist(p,mine)<490){mine.off=true;api.fx(s,'parry',mine);continue}
  if(dist(mine,m.train)<135&&!mine.arm){mine.arm=s.t+2.7;api.fx(s,'alert',mine)}
  if(mine.arm&&s.t>=mine.arm){
   mine.off=true;api.fx(s,'nova',mine);if(p.z<101&&dist(mine,p)<244)api.hurt(s,21,{cause:'mine'})
   if(dist(m.train,mine)<362)m.train.hp=max(0,m.train.hp-1)
  }
 }
 if(m.distance>=5400){
  m.saved=m.train.hp;s.ore+=m.saved*3;gate(s)
  notice(s,'Уцелело транспортов · '+m.saved+'/3. Подойдите к вратам.')
 }
}
function spaceStep(s,dt,api){
 const m=s.mission,p=s.p,t=s.t,d=dist(p,m.goal)
 p.y=min(m.cy+3550,p.y)
 if(m.route==='rescue'||m.route==='ghost'){
  if(m.sector>1&&t>=(m.healAt||0)&&p.hp>0&&p.hp<s.maxHp){p.hp=min(s.maxHp,p.hp+8);m.healAt=t+12;api.fx(s,'heal',p)}
 }
 if(['scan','repair'].includes(m.phase)&&d<1150&&t>m.spawn){
  m.spawn=t+12;wing(s,m.goal,api,2)
 }
 switch(m.phase){
  case 'scan':
   if(d<520&&s.ships.some(a=>dist(a,m.goal)<125&&a.hp>0))m.clean=false
   break
  case 'breach':
   if(!part(s)){
    ++m.index
    if(m.route==='ghost')checkpoint(s,'repair',at(s,1760,-1550,'«Искра»',115),'Глушитель молчит. Войдите в зону связи.')
    else if(m.index===1){antenna(s,api);wing(s,m.goal,api,3)}
    else gate(s)
   }break
  case 'repair':
   if(d<331)m.hold+=dt
   if(m.hold>=(m.route==='ghost'?9:18))gate(s)
   break
  case 'yard':
   if(!part(s)){
    if(++m.index===1){
     checkpoint(s,'yard',at(s,-2200,-530,'Западный замок'),'Северная лебёдка свободна.')
     node(s,api,m.goal,'rail',215,'Западный замок');wing(s,m.goal,api,2)
    }else checkpoint(s,'socket',at(s,-1380,1380,'Батарея'),'Опуститесь к крану и соедините трос.',19)
   }break
  case 'lift':{
   const a=m.cargo,u=dist(p,a)
   if(u>108){const k=min(.13,dt*2.2*(u-108)/u);a.x+=(p.x-a.x)*k;a.y+=(p.y-a.y)*k}
   if(u>270&&p.dash){checkpoint(s,'take',{...a,label:'Батарея'},'Трос оборвался. Подберите груз.');m.cargo=null}
   else if(dist(a,m.goal)<146){checkpoint(s,'dock',m.goal,'Закрепите груз на верфи.');m.cargo=null}
   break
  }
  case 'convoy':convoy(s,dt,api);break
  case 'seal':if(!part(s)){m.boss=at(s,0,0,'Страж',205);m.part=0;s.hive.left=0;weak(s,api)}break
 }
}
export function advanceMission(s,i,dt,api){
 if(colActive(s))return patrolDeck(s,dt,api)
 const m=s.mission,p=s.p,t=s.t
 if(!m||s.mode!=='play')return
 if(m.orbit)spaceStep(s,dt,api)
 if(s.mission!==m||s.mode!=='play')return
 if(!m.orbit)p.y=min(3400,p.y)
 if(!m.orbit){
  rubbleStep(s,dt,api)
  if(s.mode!=='play')return
  interlude(s,dt,api)
 }
 if(m.cascade&&m.phase==='machine'&&s.hive.left&&dist(p,engines[m.n])<134)s.hive.squeeze=true
 if(m.field&&swarm(s)&&dist(p,engines[m.n])<383){
  s.hive.left=0;s.hive.cool=4;p.inv=1.6
  const a=engines[m.n],u=atan2(p.y-a.y,p.x-a.x)
  p.x=a.x+421*cos(u);p.y=a.y+421*sin(u)
  notice(s,'Поле рассеяло Рой. Сначала отключите защиту.')
 }
 hazards(s,api)
 if(s.mode!=='play')return
 switch(m.phase){
  case 'trip':
   p.vx=p.vy=0;p.x=0;p.y=300;p.z=43+61*sin(PI*min(1,(t-m.since)/4))
   if(t-m.since>2.1&&!m.surge){
    m.surge=true;notice(s,'Перегрузка · ток уходит на север',2);api.fx(s,'cough',p);api.fx(s,'alert',p)
   }
   if(t-m.since>4){
    checkpoint(s,'rim',rim,'Пуск сорван. На север ушла вся мощность.',23)
    brief(s,'Пуск сорван','На старте погасли двигатели. Кто-то перевёл питание с трёх аккумуляторов на северные экскаваторы. На краю карьера работает ретранслятор Ивы. Идите на север.')
   }break
  case 'shunt':if(!part(s))breach(s,api);break
  case 'sync':
   if(i.pulse&&s.pulseUntil>t&&dist(p,m.goal)<255){
    if(++m.sync===2)breach(s,api)
    else{m.goal=pt(540,-6620,'Вторая мачта');s.pulseAt=t+3.6;s.saveId++;wing(s,m.goal,api,2);notice(s,'Первая мачта отключена. Теперь к восточной.')}
   }break
  case 'machine':
   if(part(s)){
    const a=part(s),b=engines[m.n],u=2.3*m.n+s.t*.19+(m.contact?PI:0)
    if(a.arm){
     a.x=b.x-a.arm*sin(u);a.y=b.y+a.arm*cos(u);a.homeX=a.x;a.homeY=a.y
     m.goal.x=a.x;m.goal.y=a.y
    }
   }else if(m.contact<m.n){
    m.contact++;openContact(s,api)
    notice(s,'Цепь разомкнулась. Ведите Рой к следующему узлу.')
   }else{
    const o=engines[m.n++];detach(s,m.n-1,o,2.3*(m.n-1)+s.t*.19);breakGround(s,o,api,301)
    s.hive.left=0;s.hive.cool=0;s.hive.screen=false;s.hive.feast=null
    s.ships=s.ships.filter(a=>!a.response||dist(a,o)>920)
    earn(s,2,'Привод');s.ore+=7;s.p.shield=s.maxShield
    if(m.n===3)appear(s,api)
    else if(m.n===1)choice(s,'split')
    else{
     m.barrage=t+4
     checkpoint(s,'regulator',pt(1370,pit.y,'Вагонетка',74,42),'Перехватите вагонетку с зарядом.',19)
     node(s,api,m.goal,'comet',135,'Вагонетка')
     wing(s,m.goal,api,2)
     brief(s,'Аварийный резерв','Бур питается от передвижного накопителя. Догоните вагонетку и ударьте «Голубой кометой» чуть впереди неё. Когда накопитель взорвётся, погасите импульсом обе мачты и ведите Рой к буру.')
    }
   }break
  case 'fault':{
   const elapsed=t-m.since
   if(m.chain<3&&elapsed>1.3+(m.chain-1)*2.1){
    const j=m.chain++,a=engines[j]
    detach(s,j,a,2.3*j+t*.19);m.n=j+1
    breakGround(s,a,api,412);api.fx(s,'nova',a)
    for(let i=1;i<=5;i++)breakGround(s,{x:a.x*(1-i/6),y:pit.y+(a.y-pit.y)*(1-i/6)},api,154)
   }
   if(m.chain===3&&dist(p,pit)<690)appear(s,api)
   break
  }
  case 'rise':{
   const e=t-m.since
   if(e>m.fired*.91&&m.fired<11){
    const j=m.fired++,r=m.orbit?1650-j*155:90+j*41
    breakGround(s,{x:r*cos(j*2.45),y:pit.y+r*sin(j*2.45)},api,m.orbit?260:j<4?329:196)
    if(!m.orbit&&j%3===0){api.fx(s,'nova',pit);s.events.push({type:'sound',audioOnly:true,audioKey:'rock-cut',x:0,y:pit.y,z:13})}
   }
   if(e>11)weak(s,api);break
  }
  case 'boss':boss(s,dt,api);break
  case 'sink':
   if(m.fired<7&&t-m.since>m.fired*.76){
    const u=m.fired++*2.4
    breakGround(s,{x:m.boss.x+cos(u)*260,y:m.boss.y+sin(u)*260},api,210)
   }
   if(t-m.since>6){
    m.boss=null
    if(m.orbit)gate(s)
    else{checkpoint(s,'return',home,'Питание возвращено. Возвращайтесь к стартовому столу.',54);s.quarryDone=true}
   }break
 }
}
