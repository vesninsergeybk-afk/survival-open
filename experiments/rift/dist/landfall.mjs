import {peaks,shore} from './atlas.mjs'
import {thermal} from './geology.mjs'
import {earn} from './progress.mjs'
const {cos,sin,hypot}=Math
export const centre={x:-2400,y:-2020,z:68,label:'Спящий колосс'}
export const angle=.238
export const deckPoint=(d,w=0)=>({x:centre.x+d*cos(angle)-w*sin(angle),y:centre.y+d*sin(angle)+w*cos(angle)})
export const hullSpace=(x,y)=>{x-=centre.x;y-=centre.y;return [x*cos(angle)+y*sin(angle),y*cos(angle)-x*sin(angle)]}
const range=(p,b)=>hypot(p.x-b.x,p.y-b.y)
export const synapse={...deckPoint(451,-82),z:43,r:83,label:'Вычислитель'}
const tail={...deckPoint(-834,163),z:43,label:'Кормовой реактор'}
const forward={...deckPoint(911,26),z:43,label:'Носовой излучатель'}
const targets=[forward,tail]
const saddle=peaks.findIndex(([x,y])=>x===-2555&&y===-1915)
const openPass=s=>!!s.terrain?.[saddle]?.gone
const [sx,sy]=peaks[saddle]
export const plug={x:sx,y:sy,z:112,r:135,label:'Разлом'}

const sound=(s,k,b)=>s.events.push({type:'sound',audioOnly:true,audioKey:k,...{x:b.x,y:b.y,z:43}})
export const complete=s=>!!(s.tactical?.unlocked||s.relic?.done)
export function track(s){
 if(s.mission||!s.armed||s.carrying>=0||s.ending||!s.hive.won||complete(s))return false
 return s.relic?.active||s.delivered.every(Boolean)
}
export function approachWreck(s){
 s.relic??={stage:0}
 s.relic.active=true;s.seekKit=false;s.saveId++
}
export function landGoal(s){
 const r=s.relic
 if(!r?.stage)return synapse
 const live=s.ships.filter(a=>a.bastion&&a.hp>0)
 const q=live.sort((a,b)=>range(a,s.p)-range(b,s.p))[0]
 if(!q)return synapse
 return {...q,label:targets[q.bastion-1].label}
}
export function directive(s){
 if(!s.relic?.stage)return range(s.p,synapse)>162?'Найдите вычислитель на крейсере':'Снизьтесь и нажмите «Связь»'
 const q=landGoal(s)
 if(q===synapse)return 'Вернитесь к вычислителю за ядром'
 if(s.relic.wave&&s.relic.down>=6&&!s.relic.harvest)return 'Поток остановлен'
 if(openPass(s))return 'Разлом обесточил щиты · '+q.label
 if(q.jammed>s.t)return 'Щит выключен · бейте по узлу'
 if(s.hive.left)return 'Бросок → коснитесь узла Роем'
 if(s.relic.wave&&range(s.p,plug)<572&&range(s.p,q)>535)return 'Разрушьте скалу или обойдите её'
 return range(s.p,q)>571?'Подлетите к узлу · '+q.label:'Замедлить → коснитесь узла'
}
export function connectWreck(s,api){
 const r=s.relic
 if(!r.stage){
  r.stage=1;s.tacticalLab={version:1,reserve:8}
  sound(s,'wake',synapse);s.p.inv=4
  for(const [j,o] of targets.entries()){
   const a=api.unit(s,'gun',o.x,o.y,{bastion:j+1,sentry:true,hp:195,max:195,r:54,z:64,fire:s.t+4})
   a.dir=angle
  }
  api.say(s,'Ива · Нажмите «Замедлить» и коснитесь излучателя. Пока щит гаснет, стреляйте.',6)
 }else if(!s.ships.some(a=>a.bastion&&a.hp>0)){
  sound(s,'resonator',synapse)
  s.tactical={version:1,unlocked:true,receipt:'colossus.nav-core.v1',upgrades:['catch','flight']}
  s.tacticalLab={version:1,reserve:8}
  r.done=true;r.active=false;earn(s,5,'Голос Колосса');s.ore+=12
  recall(s)
  api.say(s,'Ядро подключено · в ангаре открыта тактика',5)
 }
 s.saveId++
}
// The surviving emitter purges its coolant and deploys a single travelling
// screen of skimmers. A fast pilot can catch the entire arc in one pass.
function launchScreen(s,r,a,api){
 r.wave=s.t;r.down=0
 const side=a.bastion===2?1:-1
 for(let j=0;j<14;j++){
  const o=deckPoint(side*(35+j%4*107),-413+Math.floor(j/4)*51)
  api.unit(s,'scout',o.x,o.y,{guardian:true,slot:j,hp:39,max:39,r:17,z:74,fire:s.t+4})
 }
 // The bow coolant flows into the actual water channel.
 for(let j=-1;j<2;j++){
  const b={x:-1560-j*45,y:-1831+j*124,z:0}
  if(shore(b.x,b.y)<0)thermal(s,b,141)
 }
 sound(s,'wake',a);api.say(s,'Ива · Навстречу идёт стая. Включите Рой и сделайте бросок сквозь неё.',4)
 s.saveId++
}
function recall(s){
 for(const a of s.ships)if((a.escortWing||a.guardian)&&a.hp>0){
  a.lock=null;a.guardian=false;a.escortWing=true;a.figure=null;a.evade=0
  a.stun=s.t+30;a.returnDeck=true
 }
}
function screenStep(s,r,api,dt){
 for(const a of s.ships){
  if(!a.guardian||a.hp<=0||a.stun>s.t)continue
  const p=s.p,j=a.slot,t=s.t-r.wave,d=range(a,p)
  const u=j*2.4+t*.71,k=t<2.2?33:136
  const dx=p.x+k*cos(u)-a.x,dy=p.y+k*sin(u)-a.y
  const speed=Math.min(228,Math.hypot(dx,dy)*2.1)
  a.dir=Math.atan2(dy,dx)
  a.vx+=(cos(a.dir)*speed-a.vx)*dt*5;a.vy+=(sin(a.dir)*speed-a.vy)*dt*5
  a.x+=a.vx*dt;a.y+=a.vy*dt;a.z=74+28*sin(j*11+t*2)
  if(d<146&&t>3.1&&a.fire<s.t){
   a.fire=s.t+3+(j%4)*.33
   api.fx(s,'cannon',a,'#ff5532',2)
   if(!s.hive.left&&Math.abs(p.z-a.z)<52)api.hurt(s,3,{cause:'swarm'})
  }
  if(t>12){a.guardian=false;a.escortWing=true}
 }
 if(r.down>=6&&!r.harvest){
  r.harvest=true;s.p.shield=Math.min(s.maxShield,s.p.shield+32)
  earn(s,2,'Перехват стаи');s.tacticalLab.reserve=8
  api.say(s,'Стая рассеяна · щит и замедление восстановлены',2.4)
 }
}
export function fieldStep(s,api,dt){
 if(s.mission||s.ending||!s.armed||s.carrying>=0||complete(s))return
 if(!s.hive.won){
  if(s.delivered.every(Boolean)&&s.hive.stage==='quiet'){s.hive.found=true;s.hive.marked=true;s.hive.manualRoute=false}
  return
 }
 if(!s.relic&&(s.delivered.every(Boolean)||range(s.p,centre)<1390))approachWreck(s)
 const r=s.relic
 if(!r?.stage)return
 if(!s.ships.some(a=>a.bastion&&a.hp>0)){
  if(!r.dark){
   r.dark=true;recall(s)
   api.say(s,'Оба узла погасли. Охрана уходит в доки. Вернитесь за ядром.',3.8)
  }
  return
 }
 if(!r.wave){
  const nodes=s.ships.filter(a=>a.bastion&&a.hp>0)
  if(nodes.length===1)launchScreen(s,r,nodes[0],api)
 }
 if(r.wave&&s.t-r.wave<12.5)screenStep(s,r,api,dt)
 if(openPass(s)&&!r.cut){
  r.cut=true
  for(const a of s.ships)if(a.bastion){
   a.jammed=s.t+25;a.windup=null;api.fx(s,'pulse',a,'#ffe561',12)
  }
  api.say(s,'Обвал разорвал питание щитов',3)
 }
 for(const a of s.ships.slice()){
  if(!a.bastion||a.hp<=0||range(s.p,a)>765)continue
  if(!a.switched){
   a.switched=true;s.tacticalLab.reserve=8;s.planAfter=0
   const wing=++s.serial
   for(let j=0;j<5;j++){
    const side=j%2?1:-1
    const o=deckPoint((a.bastion===1?1:-1)*(755-68*j),side*103)
    api.unit(s,j%3?'guard':'flank',o.x,o.y,{hp:51,max:51,launch:s.t+j*.57,wing,side,fire:s.t+2.6+j*.57,escortWing:true})
   }
   api.fx(s,'alert',a)
  }
  if(a.jammed>s.t||a.stun>s.t){a.windup=null;continue}
  if(a.windup&&s.t>=a.windup.t){
   const b=a.windup;a.windup=null
   api.detonate(s,b,146,69,'shock')
   if(range(s.p,b)<138&&!s.hive.left)api.hurt(s,21,{cause:'gun'})
   api.blast(s,b,true)
  }else if(!a.windup&&!(a.charge>s.t)){
   a.windup={x:s.p.x+s.p.vx*.48,y:s.p.y+s.p.vy*.48,z:3,t:s.t+2.35}
   a.charge=s.t+6;api.fx(s,'alert',s.p)
  }
 }
}
export function gateDamage(s,a,by,api){
 if(!a.bastion||a.jammed>s.t||a.stun>s.t||openPass(s))return false
 if(!(s.lockNotice>s.t)){s.lockNotice=s.t+2.2;api.fx(s,'deflect',a);api.say(s,'Щит узла · нажмите «Замедлить» и коснитесь цели.',2)}
 return true
}

