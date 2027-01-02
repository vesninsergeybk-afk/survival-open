import {peaks} from './atlas.mjs'
import {salvo} from './salvo.mjs'
import {earn} from './progress.mjs'
const {min,max,cos,sin,hypot}=Math
const D=(a,b)=>hypot(a.x-b.x,a.y-b.y)
export const bases=['Кузня','Глушитель','Шторм','Засада','Дозор','Верфь пролива','Батарея'].map((name,k)=>{
 const [x,y,r]=peaks[76+k]
 return {x:x+r+56,y:y+36,z:26,r:53,name,k,id:76+k,face:{x,y,r,z:40,label:'Опора · '+name}}
})
export function eastCount(s){
 return Number(!!s.forts?.[4]?.down)+Number(!!s.forts?.[5]?.down)+Number(!!s.forts?.[6]?.down)
}
export function raid(s){
 const b=bases[s.raid]
 return s.armed&&b&&s.carrying<0&&!s.entryScene&&!s.ending&&!s.hive.left&&!s.grip?(s.forts?.[b.k]?.down?{...b,repair:true,face:{...b,label:'Ремонт · '+b.name}}:b):null
}
export function hint(s,b){
 if(b.repair)return D(b,s.p)>178?'Ремонт · '+b.name+' · Подлетите к руинам':s.p.z>=87?'Снизьтесь над руинами':s.t-s.lastHit<=4?'Выйдите из-под огня на 4 с':s.p.hp>=s.maxHp?'Корпус цел · Выберите цель на карте':'Идёт ремонт · Держитесь у руин'
 const n=s.terrain?.[b.id]?.n||0
 if(n===4)return 'Обвал! Уходите со склона'
 return D(b,s.p)>800?'Налёт · '+b.name+' · Подойдите со стороны скалы':n?'Скала треснула · '+n+'/4 · Продолжайте резать':'Срежьте склон или уничтожьте башню'
}
function arm(s,b,w,api){
 w.next=s.t+3
 const big=b.k===2
 const core=api.unit(s,'gun',b.x,b.y,{fort:b.k+1,aa:true,sentry:true,fire:s.t+2.35,hp:410,max:410,r:51,z:34})
 w.id=core.id
 const group=[['guard','walker','walker','scout'],['jammer','interceptor','guard'],['flank','interceptor','scout'],['walker','flank','flank','guard'],['scout','jammer','flank'],['guard','interceptor','walker','walker'],['walker','guard','jammer']][b.k]
 for(let i=0;i<group.length;i++){
  const side=i%2?1:-1
  const a=api.unit(s,group[i],b.x+90-90*i,b.y+side*(205+i*59),{garrison:b.k+1,post:i,fire:s.t+2.5+i*.35})
  if(b.k>=4)Object.assign(a,{duty:['spot','wing','spear','spear'][i],side:i%2?1:-1})
  if(b.k===4&&i===0)a.special='eye'
  if(b.k===5&&i===0)a.special='tug'
  if(b.k===6&&i===1)a.special='warden'
  if(i===0&&!big){a.hp=a.max=142;a.r+=4}
 }
 if(b.k===3)w.trap=true
 w.greeting=['Кузня ремонтирует машины. Обрушьте склон.','В зоне помех щит не заряжается.','Батарея бьёт залпами. Скала прикроет вас.','Сигнал пропал. Проверьте фланги.','Дозор передаёт координаты Батарее. Уйдите за гребень.','Верфь поднимает перехватчики. Выведите её из строя.','Батарея стреляет с упреждением. Меняйте курс.'][b.k]
}
function collapse(s,b,w,api){
 const core=s.ships.find(a=>a.id===w.id)
 if(!w.fall){
  w.fall=s.t
  if(core)core.stun=s.t+3
  const rubble=s.slides??=[]
  for(let i=0;i<27;i++){
   const k=i/27
   rubble.push({j:b.id,x:b.face.x+40*k,y:b.face.y+87*sin(i*7.7),z:95+k*85,vx:133+b.face.r*.48+62*cos(i*8),vy:56*sin(17*i),vz:28*k,r:14+14*k,spin:k,tilt:i,born:s.t})
  }
  api.fx(s,'dust',b.face,'#c79878',17);api.say(s,'Склон рушится! Отходите от башни.',1.4)
 }
 const f=min(1,(s.t-w.fall)/1.24)
 const head={x:b.face.x+(b.x-b.face.x+104)*f*f,y:b.y,z:5}
 if((w.edge||0)<f){
  w.edge=f+.085
  api.fx(s,'boom',head,'#bc956c',7,{ground:true,r:33})
 }
 if(f<1){
  for(const a of s.ships)if(a.garrison===b.k+1&&a.z<86&&a.hp>0&&D(a,head)<67+72*f)api.damage(s,a,500,'rock')
  if(s.p.z<82&&!w.struck&&D(s.p,head)<65+73*f){w.struck=true;api.hurt(s,19,{cause:'rock'})}
  return
 }
 if(core){core.hp=0;api.blast(s,core,true)}
 finish(s,b,w,api,true)
}
function finish(s,b,w,api,buried){
 w.down=buried?'slide':'assault';w.at=s.t
 if(s.raid===b.k){
  s.raid=null
  // Only the standalone sortie advances automatically. An unmarked
  // objective or a new course plotted on the map always takes priority.
  if(b.k>=4&&s.strait)s.raid=bases.find(q=>q.k>=4&&!s.forts[q.k]?.down&&!s.forts[q.k]?.fall)?.k??null
 }
 for(const a of s.ships)if(a.garrison===b.k+1){a.stun=s.t+5;a.lock=null;a.routed=true}
 const clear=b.k>=4&&eastCount(s)===3
 s.ore+=9;earn(s,clear?5:2,clear?'Пролив свободен':b.name);s.saveId++
 api.say(s,clear?'Пролив свободен · +9 сплава, +5 очков. У руин можно чиниться.':b.name+' · +9 сплава, +2 очка. У руин можно чиниться.',3.8)
}
export function posts(s,dt,api){
 if(!s.armed||s.mission||s.ending||s.entryScene)return
 const group=s.forts??={}
 for(const b of bases){
  const k=b.k,d=D(s.p,b)
  if(d>max(1390,(s.viewRange||0)+410)&&!group[k])continue
  const w=group[k]??={}
  if(w.down){
   if(d<178&&s.t-s.lastHit>4&&s.p.z<87)s.p.hp=min(s.maxHp,s.p.hp+dt*13)
   continue
  }
  if(s.terrain?.[b.id]?.gone){collapse(s,b,w,api);continue}
  if(!w.id)arm(s,b,w,api)
  const core=s.ships.find(a=>a.id===w.id&&a.hp>0)
  if(!core){finish(s,b,w,api,false);continue}
  if(w.greeting&&d<1050){api.say(s,w.greeting,2.7);w.greeting=null}
  if(d>1010||core.stun>s.t||core.jammed>s.t){w.fix=0;continue}
  if(k>=4)network(s,b,w,core,api)
  if(k===2){
   const guard=s.ships.find(a=>a.garrison===3&&a.type==='interceptor'&&a.hp>0&&!(a.stun>s.t)&&!(a.jammed>s.t)&&D(a,b)<515)
   if(guard){core.screened=s.t+.15;w.repair=guard.id;w.arc=core.screened}
  }
  if(k===1&&d<466)s.suppressed=max(s.suppressed||0,s.t+.32)
  if(k===3&&w.trap&&d<513){
   w.trap=false
   for(const a of s.ships)if(a.garrison===4){a.fire=s.t+.9;a.dir=Math.atan2(s.p.y-a.y,s.p.x-a.x)}
   api.say(s,'Засада! Отойдите за гребень.',2)
  }
  if(w.next>s.t)continue
  if(k===0){
   const friend=s.ships.filter(a=>a.garrison===1&&a.hp>0&&a.hp<a.max&&D(a,b)<500).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]
   if(friend){w.repair=friend.id;w.arc=s.t+1.15;friend.hp=min(friend.max,friend.hp+36);api.fx(s,'shield',friend,'#50ffd6',7);w.next=s.t+2.8;continue}
  }
  if(d<829&&!w.trap&&api.visible(s,core,s.p)&&!api.occluded(s,core,s.p)&&!api.shelf(s,core,s.p)){
   salvo(s,core,k===2?'spire':'dart',s.p);w.next=s.t+(k===2?5.8:9.6)
  }else w.next=s.t+.35
 }
}
export function returnFlight(s,a,dt){
 const b=bases[a.garrison-1],w=s.forts?.[b.k]
 if(w?.trap)return true
 if(a.transfer&&!a.routed){
  if(D(a,b)<556||D(a,s.p)<622)a.transfer=false
  else{
   const h=Math.atan2(b.y-a.y,b.x-a.x)
   if(!(a.stun>s.t)){
    a.dir=h;a.vx=cos(h)*259;a.vy=sin(h)*259;a.x+=a.vx*dt;a.y+=a.vy*dt
   }
   return true
  }
 }
 if(!a.routed&&D(s.p,b)<1170&&D(a,b)<994)return false
 const x=a.homeX-a.x,y=a.homeY-a.y,d=hypot(x,y)
 if(d>5){a.dir=Math.atan2(y,x);a.x+=x/d*dt*144;a.y+=y/d*dt*144}
 a.vx=a.vy=0;a.lock=null
 if(a.routed&&D(s.p,a)>710)a.hp=0
 return true
}

// A report is an observation with a timestamp. It cannot track a player
// behind the crest or survive the destruction of the reporting station.
function network(s,b,w,core,api){
 const t=s.t,p=s.p,online=k=>{
  const w=s.forts[k]
  if(w?.down||w?.fall)return false
  if(!w?.id)return true
  const gun=s.ships.find(a=>a.id===w.id)
  return gun?.hp>0&&!(gun.stun>t||gun.jammed>t)
 }
 if(!online(b.k)||s.jam>t){w.fix=0;return}
 const wing=s.ships.filter(a=>a.garrison===b.k+1&&!a.transfer&&a.hp>0&&!(a.stun>t||a.jammed>t||a.muted>t))
 // The tender has a finite magazine. It must break formation and
 // physically reach a damaged craft. The battery escort projects ECM.
 const specialist=wing.find(a=>a.special)
 if(specialist?.special==='tug'&&!(specialist.service>t)&&(specialist.charges??3)>0){
  const patient=[core,...wing].filter(q=>q!==specialist&&q.hp<q.max*.74&&D(q,b)<680).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]
  if(patient){
   specialist.assist={x:patient.x+31,y:patient.y,until:t+.42}
   if(D(patient,specialist)<187&&api.visible(s,patient,specialist)){
    specialist.service=t+4.3;specialist.charges=(specialist.charges??3)-1
    patient.hp=min(patient.max,patient.hp+48)
    specialist.toPatient=patient.id;specialist.weld=t+.83
    api.fx(s,'shield',patient,'#57ffd2',5)
   }
  }
 }
 if(specialist?.special==='warden'&&D(specialist,core)<364&&api.visible(s,specialist,core)){
  core.escortShield=t+.14;core.warden=specialist.id
  specialist.assist={x:core.x+136*cos(t*.85),y:core.y+163*sin(t*.85),until:t+.4}
 }
 const scout=[...wing.filter(a=>a.special==='eye'),core,...wing.filter(a=>a.special!=='eye')].find(a=>D(a,p)<(a.type==='scout'?790:666)&&api.visible(s,a,p)&&!api.occluded(s,a,p)&&!api.shelf(s,a,p))
 if(!scout){w.fix=0;return}
 if(!(w.observed>t)){
  w.observed=t+.69
  const x=p.x+p.vx*.6,y=p.y+p.vy*.6,u=Math.atan2(y-b.y,x-b.x)
  for(const a of wing){
   if(a.hp<a.max*.29){a.order={x:b.x+72,y:b.y+82*a.side,until:t+.86};continue}
   const scout=a.duty==='spot',v=u+a.side*(scout?1.16:2.31)
   const R=scout?431:a.duty==='wing'?295:184
   a.order={x:x+R*cos(v),y:y+R*sin(v),until:t+.9}
   a.microIntel={x:p.x,y:p.y,z:p.z,vx:p.vx,vy:p.vy,at:t}
  }
 }
 if(online(4)&&online(6)&&!s.strike&&!(s.networkStrike>t)){
  if(!w.fix||w.spotter!==scout.id){
   w.fix=t+(scout.special==='eye'?1.91:2.55)
   w.spotter=scout.id
  }
  scout.paintUntil=t+.08
  if(t>=w.fix){
   w.fix=0;scout.paintUntil=0;s.networkStrike=t+11.5
   s.strike={x:p.x+p.vx*.98,y:p.y+p.vy*.98,z:p.z,until:t+2.06,sender:scout.id,network:true}
   api.fx(s,'alert',p)
  }
 }else w.fix=0
 if(s.dispatch!=='isolated'&&b.k!==5&&online(5)&&!w.relief){
  w.call??=t+6.5
  if(t>w.call&&wing.length<3){
   w.relief=true
   const shipyard=bases[5]
   for(let j of [-1,1]){
    const x=shipyard.x+85,y=shipyard.y+j*95
    api.unit(s,j<0?'interceptor':'flank',x,y,{homeX:b.x,homeY:b.y,side:j,post:5,garrison:b.k+1,duty:'spear',transfer:true,launch:t+(j+1)*.52,fire:t+2.55})
   }
   api.say(s,'С Верфи идёт пара на перехват',2)
  }
 }
}
