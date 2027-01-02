import {has as pro} from './advanced.mjs'
import {hasPerk as perk} from './mastery.mjs'
import {linked,online} from './doctrine.mjs'
// Delta ordnance. All distances and heat weights are fictional game parameters.
// The save contains IDs and world coordinates, never actor references.
const {atan2,cos,sin,hypot,min,max,abs,PI}=Math
const D=(a,b)=>hypot(a.x-b.x,a.y-b.y),A=(a,b)=>atan2(b.y-a.y,b.x-a.x)
const turn=u=>atan2(sin(u),cos(u)),clip=(v,r)=>max(-r,min(r,v))
const has=(s,b,n)=>s.mods[b]?.includes(n)
export function initOrdnance(s){
 for(const k of ['missiles','plumes','decoys','comets','salvos','barrages'])s[k]??=[]
 s.fronts??=[];s.intercepts??=0;s.returns??=0;s.lures??=0
 s.projectileId??=0;s.nextComet??=0;s.nextRack??=0;s.rack??=false
 s.siegeUnlocked??=s.armed;s.insight??=s.armed?2:0
 s.weapon=s.rack?'missile':'rail'
}
export function purge(s){
 s.bursts=[];s.catchId=null;s.fronts=[];s.missiles=[];s.salvos=[];s.decoys=[];s.comets=[];s.plumes=[];s.barrages=[]
 for(const a of s.ships)a.sacrifice=0
}
export function profile(s,q){
 const rig=s.hive.rig,p=s.p,d=D(p,q),base=has(s,0,0)
 const r=rig?(has(s,5,1)?290:208)+(base?20:0):(base?146:106)
 const range=(rig?(has(s,5,0)?1540:1220):base?700:555)+(s.found.includes(1)?95:0)
 const time=rig?.33+d/2320:.21+d/1270
 return {x:q.x,y:q.y,z:43,second:has(s,0,1),r,range,time,rig,inRange:d<=range,ready:rig?s.hive.stand===1&&s.t>=s.hive.volley:s.t>=s.nextComet}
}
export function aimPoint(s,l,x,y){
 const q=l.world(x,y),shift=(43-s.p.z)*l.d/l.c
 return {x:q.x+l.v*shift,y:q.y+l.u*shift}
}
export function comet(s,q,api){
 if(!q||!s.armed||s.grip||s.hive.left>0)return
 const p=s.p,h=s.hive,t=s.t,b=profile(s,q)
 if(!b.inRange||!b.ready)return
 const u=A(p,b),z=p.z+(b.rig?38:9)
 for(let j=0;j<=(has(s,0,1)?1:0);j++){
  const back=j*b.r*.96
  const offset=b.rig?min(D(p,b),has(s,5,0)?48:40):0,sx=p.x+cos(u)*offset,sy=p.y+sin(u)*offset
  s.comets.push({x:sx,y:sy,z,sx,sy,sz:z,tx:b.x-cos(u)*back,ty:b.y-sin(u)*back,tz:b.z,
   r:b.r,rig:b.rig,second:j,dir:u,age:0,duration:b.time+j*.19,trail:[]})
 }
 if(b.rig){
  if(linked(s,'siege'))for(const pod of s.pods)if(online(s,pod)){
   api.fx(s,'pulse',pod,'#92fff3',0)
   for(const a of s.ships)if(!a.port&&!a.insulated&&a.hp>0&&D(a,pod)<215&&!api.occluded(s,pod,a)&&!api.shelf(s,pod,a))a.jammed=max(a.jammed||0,t+2)
  }
  h.angle=u;h.kick=t;h.volley=t+(has(s,5,2)?1.25:2.1)
  if(t>=h.pursuit&&s.ships.some(a=>a.hp>0&&['gun','core','carrier'].includes(a.type)&&D(a,q)<b.r+a.r)){
   api.beginWave(s,p,5,7);h.pursuit=t+14;h.warning=t+5
  }
 }else s.nextComet=t+1.85
 api.fx(s,b.rig?'siege':'comet',p);s.manual++;s.lastShot=t
}
function arc(s,b,dt,api){
 b.age+=dt
 const k=min(1,b.age/b.duration)
 b.x=b.sx+(b.tx-b.sx)*k;b.y=b.sy+(b.ty-b.sy)*k
 b.z=b.sz+(b.tz-b.sz)*k+sin(PI*k)*(b.rig?145:83)
 trace(s,b)
 if(!b.sounded&&b.age>=b.duration-.32){b.sounded=true;if(!b.second)api.fx(s,'cometfall',{x:b.tx,y:b.ty,z:b.tz})}
 if(k<1)return true
 // The blast lingers just long enough to cut through the middle of a volley.
 // It cannot stop a siege shell or guard the entire route indefinitely.
 s.fronts.push({x:b.tx,y:b.ty,z:b.tz,r:b.r,born:s.t,until:s.t+.38})
 if(!b.rig&&linked(s,'glass'))for(const a of s.rocks)if(D(a,b)<b.r+a.r){
  a.glassUntil=s.t+9;api.fx(s,'shield',a,'#68fff5',2);api.say(s,'Раскалённая жила · включите резак',2)
 }
 if(b.rig)api.bomb(s,b,api)
 else api.detonate(s,b,b.r,b.second?54:91,'comet')
 return false
}
// Each family trades arcing launch, lateral agility, fuel and blast size.
export const series={
 lance:{n:6,step:.122,speed:1040,bend:5.7,life:1.75,hit:26,r:66},
 rebound:{n:1,step:0,speed:1150,bend:8,life:1.55,hit:39,r:64},
 dart:{n:4,step:.134,speed:935,bend:6.7,life:1.65,hit:12,r:50},
 spire:{n:6,step:.128,speed:1080,bend:7.6,life:1.82,hit:11,r:66},
 hive:{n:5,step:.14,speed:872,bend:6.1,life:1.97,hit:12,r:59},
 hammer:{n:1,step:.1,speed:587,bend:1.25,life:2.1,hit:32,r:108}
}
export function salvo(s,source,kind,target){
 const enemy=source!==s.p,f=series[kind],serial=++s.projectileId
 const n=enemy?f.n:(kind==='hammer'?3:has(s,7,2)?9:6)+(has(s,7,3)?(kind==='hammer'?2:3):0)
 let goals=[target]
 if(!enemy&&!(target.jammed>s.t)&&!(pro(s,7,2)&&target.hp>=target.max)){
  const pool=s.ships.concat(s.hive.fly).filter(a=>a!==target&&!a.caught&&!a.roost&&a.hp>0&&D(source,a)<=rackRange(s)&&D(a,target)<320)
  goals.push(...pool.sort((a,b)=>D(a,target)-D(b,target)).slice(0,pro(s,7,1)?4:2))
 }
 const duration=D(source,target)/f.speed+.13
 for(let j=0;j<n;j++){
  const a=goals[j%goals.length],side=j%2?1:-1
  const mark=enemy&&kind==='hammer'
  const x=a.x+(mark?(a.vx||0)*duration*.73:0),y=a.y+(mark?(a.vy||0)*duration*.73:0)
  const at=s.t+j*(kind==='hammer'?.216:f.step)+(has(s,7,3)&&!enemy&&j>=n*.6?.25:0)
  s.salvos.push({at,serial,enemy,kind,side,j,src:source.id,to:a.id,fly:a.safe!=null,x,y,z:a.z,mark})
  if(mark)s.barrages.push({x,y,z:a.z,at:at+duration,r:f.r})
 }
}
export const rackRange=s=>824+(s.found.includes(1)?95:0)
export function rackTarget(s,i={}){
 const pool=s.ships.concat(s.hive.fly).filter(a=>a.hp>0&&!a.roost&&!a.caught&&(!a.port||['rocket','gun'].includes(a.method))&&D(a,s.p)<=rackRange(s)&&(!['core','carrier'].includes(a.type)||a.exposed))
 const rank=a=>D(a,s.p)-(a.port?420:a.jammed>s.t?(a.courier?790:330):a.relay?175:0)+(i.aim==null?0:abs(turn(A(s.p,a)-i.aim))*382)
 return pool.sort((a,b)=>rank(a)-rank(b))[0]
}
export function fireRack(s,i,api){
 if(!s.rack||!s.armed||s.nextRack>s.t)return
 const target=rackTarget(s,i)
 if(!target){if(!(s.noLock>s.t)){api.say(s,'Нет цели в радиусе '+rackRange(s)+' м',1);s.noLock=s.t+1.2}return}
 commitRack(s,target)
}
function commitRack(s,target){
 salvo(s,s.p,has(s,7,1)?'hammer':'lance',target)
 s.nextRack=s.t+(s.hullFault===2&&!pro(s,3,2)?7.2:5.4);s.lastShot=s.t;s.manual++
}
// Explicit primary target for the opt-in tactical lab. The ordinary salvo's
// secondary targets and post-launch flight remain exactly the same.
export function fireRackAt(s,id,api){
 if(!s.rack||!s.armed||s.nextRack>s.t)return false
 const target=s.ships.find(a=>a.id===id&&a.hp>0&&!a.roost&&!a.caught&&!a.retired&&(!a.port||['rocket','gun'].includes(a.method))&&D(a,s.p)<=rackRange(s)&&(!['core','carrier'].includes(a.type)||a.exposed))
 if(!target)return false
 commitRack(s,target);return true
}
function seek(s,b){
 if(b.mark||b.miss)return null
 if(b.bait)return s.decoys.find(a=>a.id===b.bait)
 if(b.enemy)return s.hive.left>0?null:s.p
 return (b.fly?s.hive.fly:s.ships).find(a=>a.id===b.to&&a.hp>0&&!a.caught)
}
function launch(s,b,api){
 let a=b.enemy?s.ships.find(a=>a.id===b.src&&a.hp>0&&!a.caught&&a.stun<=s.t):s.p
 if(!a||!b.enemy&&(s.hive.left>0||s.hive.stand||!s.rack||s.grip))return
 const target=seek(s,b)||b
 if(!b.enemy&&b.j%2&&linked(s,'cross')){
  const pod=s.pods.find(p=>online(s,p)&&D(p,target)<=620&&D(p,s.p)>70&&!api.occluded(s,p,target)&&!api.shelf(s,p,target))
  if(pod){a=pod;a.exposedUntil=s.t+2.6;api.fx(s,'cannon',pod,'#91ffdb',1)}
 }
 const u=A(a,target),lateral=b.enemy?(a.heavy?24:14):18
 const x=a.x-sin(u)*b.side*lateral,y=a.y+cos(u)*b.side*lateral
 const dir=u+b.side*(b.mark?.05:min(.83,D(a,target)*.0015)*(.72+(b.j%3)*.14))
 const m={...b,id:++s.projectileId,tx:target.x,ty:target.y,tz:target.z,x,y,z:a.z+6,dir,age:0,vx:0,vy:0,vz:0,trail:[]}
 s.missiles.push(m)
 if(!b.enemy)s.launchAt=s.t
 else a.recoil=s.t
 if(!b.j)api.fx(s,'cannon',m,'#ffc075',0)
 api.fx(s,'ripple',m,'#ffc075',0)
}
function trace(s,b){
 const trail=b.trail
 if(!trail.length||s.t-trail.at(-1).t>=.024)trail.push({x:b.x,y:b.y,z:b.z,t:s.t})
 while(trail.length&&s.t-trail[0].t>1.65)trail.shift()
}
function counter(s,a,m,api){
 const u=A(m,a),d=D(a,m),player=m.enemy
 if(d>500||d<39||m.mark||m.bait||m.miss)return
 if(player?!s.fixed||s.hive.stand||s.grip||s.catchId!=null:!['guard','interceptor','flank','scout','jammer'].includes(a.type))return
 if(!player&&(a.stun>s.t||a.jammed>s.t||a.caught))return
 if(!player&&a.evaded!==m.serial&&!(a.evadeReady>s.t)&&d>105){
  // Break across the line of fire. A second attack before recovery catches the pilot.
  const side=sin(a.dir-u)<0?-1:1
  a.evade=s.t+.58;a.evaded=m.serial;a.evadeReady=s.t+3.45
  a.away=u+side*(d<230?1.32:.58)
  a.breakTurn=side;a.breakStart=s.t
 }
 if(a.flareAt>s.t||player&&(cos(a.dir-u)<.65||hypot(a.vx,a.vy)<55)||!player&&d<105)return
 const basic=player&&!has(s,7,0)
 if(player)s.flareBurst={x:a.x,y:a.y,z:a.z,dir:a.dir,t:s.t}
 a.flareAt=s.t+(player?(basic?11:6.6):8.8)
 const limit=player?(basic?.5:2):1
 for(let j=-limit;j<=limit;j++){
  const v=(player?a.dir:u)+PI+j*.39
  s.decoys.push({id:++s.projectileId,enemy:!player,x:a.x-17*cos(a.dir),y:a.y-17*sin(a.dir),z:a.z,
   vx:234*cos(v)+a.vx*.12,vy:234*sin(v)+a.vy*.12,vz:64-42*abs(j),born:s.t,life:1.07,trail:[]})
 }
 api.fx(s,'decoy',a,'#ffb439',0)
}
function divert(s,m,a){
 if(m.mark||m.bait||m.miss||D(m,a)>514||!m.enemy&&a.magnetic>s.t)return
 const facing=max(0,cos(a.dir-A(m,a)))||0
 let heat=(.58+facing*.7+(a.dash?1.9:0))/(1+D(a,m)/330),choice
 for(const b of s.decoys){
  if(b.drawn||b.enemy===m.enemy||D(b,m)>525||abs(b.z-m.z)>92)continue
  const angle=cos(A(m,b)-m.dir)
  if(angle<.76)continue
  const signal=2.65*b.life*angle**5/(1+D(b,m)/306)
  if(signal>heat){choice=b;heat=signal}
 }
 if(choice){
  m.bait=choice.id;choice.drawn=true;choice.catchAt=s.t
  if(m.enemy){
   s.luredAt=s.t;s.lures++
   if(has(s,3,1)&&s.capacitor!==m.serial&&!(s.suppressed>s.t)){
    s.capacitor=m.serial
    const n=min(8,s.maxShield-s.p.shield)
    s.p.shield+=n
    if(n>0)s.capacitorAt=s.t
   }
  }
 }
}
// Only one sentinel at a time rushes each missile. Its death burns out
// the incoming warhead before the area pulse can reach the rest of the flock.
function screen(s,m,target,api,dt){
 if(m.enemy||m.miss||!target||!m.fly)return false
 const list=m.fly?s.hive.fly:s.ships
 const close=a=>a.hp>0&&!a.roost&&(m.fly||a.type==='bird'&&a.flock===target.flock)
 let a=list.find(o=>o.sacrifice===m.id&&close(o))
 if(!a&&D(m,target)<538){
  const group=list.filter(o=>close(o)&&!o.sacrifice&&D(o,target)<209)
  if(group.length<4||group.some(o=>o.screened===m.serial))return false
  a=group.filter(o=>o!==target).sort((a,b)=>D(a,m)-D(b,m))[0]
  a.sacrifice=m.id;a.hotAt=s.t;a.screened=m.serial
  for(const other of group)if(other!==a){
   const u=A(m,other)+Math.sign(sin(A(m,other)-m.dir)||1)*.92
   other.vx+=cos(u)*164;other.vy+=sin(u)*164
   other.screened=m.serial;other.scatterUntil=s.t+.31
  }
 }
 if(!a)return false
 const u=A(a,m),k=min(1,dt*16)
 a.vx+=(cos(u)*417-a.vx)*k;a.vy+=(sin(u)*417-a.vy)*k
 a.z+=clip(m.z-a.z,dt*260)
 if(D(a,m)>53||abs(a.z-m.z)>47)return false
 if(m.fly)api.fall(s,a,false,api)
 else api.damage(s,a,a.hp,'screen',m)
 api.fx(s,'parry',a);return true
}
function impact(s,m,f,api){
 api.blast(s,{...m,r:f.r*.26},m.kind==='hammer')
 if(m.enemy){
  for(const a of [s.p,...s.pods]){
   const d=hypot(D(m,a),m.z-a.z)
   if(d>=f.r+a.r)continue
   const n=Math.ceil(f.hit*min(1,1.42-d/(f.r+a.r)))
   if(a===s.p)api.hurt(s,n,m)
   else a.hp-=n
  }
 }else{
  for(const a of s.ships){
   if(a.hp<=0||a.roost)continue
   const d=hypot(D(m,a),m.z-a.z)
   if(d<f.r+a.r)api.damage(s,a,Math.round((m.kind==='hammer'?67:f.hit)*min(1,1.38-d/(f.r+a.r))),'rocket',m)
  }
  for(const a of s.hive.fly)if(a.hp>0&&hypot(D(m,a),m.z-a.z)<f.r)api.fall(s,a,false,api)
 }
 for(const a of s.blocks)if(a.hp>0&&D(m,a)<f.r&&m.z<79)api.demolish(s,a)
}
// An early tap arms the emitter. The actual rebound still requires a live
// launcher, an approaching guided missile and a close pass in three dimensions.
export function returnTarget(s,only){
 if(s.hive.left>0||s.grip)return
 let best,range=385
 for(const m of s.missiles){
  if(only!=null&&only!==m.src||!m.enemy||m.mark||m.miss||m.bait)continue
  if(m.age>.02&&m.vx*(s.p.x-m.x)+m.vy*(s.p.y-m.y)<=0)continue
  const d=hypot(D(m,s.p),m.z-s.p.z)
  if(d>range)continue
  const source=s.ships.find(a=>a.id===m.src&&a.hp>0&&!a.caught)
  if(source){best={m,source};range=d}
 }
 return best
}
// A spent flare bank can power exactly one single-target return.
// It never grants the radial blast, stun or strike cancellation.
export function spareReturn(s){
 return s.fixed&&s.p.flareAt>s.t&&s.spareUsed!==s.p.flareAt&&s.pulseAt>s.t&&!(s.pulseUntil>s.t)&&!s.hive.stand&&!s.grip&&!s.hive.left
}
export function approachWarning(s,only){
 if(!s.fixed||s.hive.left>0||s.grip||s.t<s.pulseAt&&!spareReturn(s))return
 const near=returnTarget(s,only)
 if(near)return {id:near.source.id,time:0}
 let best
 const push=(id,time)=>{
  if((only==null||only===id)&&(!best||time<best.time))best={id,time}
 }
 for(const m of s.missiles){
  if(m.enemy&&!m.mark&&!m.miss&&!m.bait&&s.ships.some(a=>a.id===m.src&&a.hp>0&&!a.caught))
   push(m.src,D(s.p,m)/series[m.kind].speed)
 }
 for(const q of s.salvos)if(q.enemy&&!q.mark&&q.kind!=='hammer'&&s.ships.some(a=>a.id===q.src&&a.hp>0&&a.stun<=s.t))push(q.src,q.at-s.t+.35)
 for(const a of s.ships)if(a.hp>0&&!a.caught&&a.lock?.rocket&&a.lock.rocket!=='hammer'&&a.stun<=s.t)
  push(a.id,a.lock.end-s.t+D(s.p,a)/series[a.lock.rocket].speed)
 return best
}
export function pulseInput(s,tap){
 if(s.catchId!=null){
  if(s.t>s.catchUntil||!approachWarning(s,s.catchId)){
   s.catchId=null
  }else if(tap||returnTarget(s,s.catchId)||returnTarget(s)){
   s.catchId=null;return true
  }else return false
 }
 if(!tap)return false
 const warn=approachWarning(s)
 if(!warn||returnTarget(s)||s.t>=s.pulseAt&&s.strike&&s.strike.until-s.t<1.1)return true
 s.catchId=warn.id;s.catchUntil=s.t+2.85
 return false
}
export function reverseOne(s,api,chosen){
 const q=chosen?{m:chosen,source:s.ships.find(a=>a.id===chosen.src&&a.hp>0)}:returnTarget(s)
 if(!q?.source)return
 if(!q)return
 const {m,source}=q
 if(m.trail.length>1)s.plumes.push({kind:m.kind,enemy:true,trail:m.trail})
 const dir=A(m,source)
 Object.assign(m,{kind:'rebound',enemy:false,fly:false,to:source.id,age:0,trail:[],
  dir,tx:source.x,ty:source.y,tz:source.z,vx:0,vy:0,vz:0})
 if(perk(s,'back')&&!(s.suppressed>s.t))s.p.shield=min(s.maxShield,s.p.shield+14)
 if(perk(s,'safe'))s.p.hp=min(s.maxHp,s.p.hp+12)
 if(perk(s,'echo')&&!source.insulated)source.jammed=max(source.jammed||0,s.t+3)
 if(perk(s,'relay')&&s.pods.some(p=>p.hp>0&&D(s.p,p)<240)){
  for(const b of s.missiles.filter(b=>b.enemy&&!b.mark&&!b.miss&&D(s.p,b)<340).slice(0,2)){b.miss=true;api.fx(s,'parry',b)}
 }
 if(linked(s,'wake')){s.wakeUntil=s.t+4;api.say(s,'Рывок в течение 4 с выпустит ловушки',2)}
 s.returns++;s.intercepts++;s.returnAt=s.t
 s.links.push({x:s.p.x,y:s.p.y,z:s.p.z,x2:m.x,y2:m.y,z2:m.z,life:.17,col:'#a4fff3'})
 api.fx(s,'parry',m);api.fx(s,'rebound',m,'#86fff0',0)
}

function flight(s,m,dt,api){
 const f=series[m.kind],p=s.p
 m.age+=dt
 if(m.enemy&&!m.miss&&!m.bait){
  const pulse=s.pulseUntil>s.t&&D(p,m)<312
  const screenOn=s.hive.screen&&s.hive.left>0&&D(p,m)<119
  // A finite point-defence cycle leaves gaps in a dense salvo.
  const pod=!pulse&&!screenOn&&!m.mark&&has(s,2,1)&&s.pods.find(a=>a.hp>0&&!(a.mutedUntil>s.t)&&!(a.interceptAt>s.t)&&D(a,m)<205)
  const front=!pod&&!screenOn&&!pulse&&!m.mark&&s.fronts.find(b=>hypot(D(b,m),b.z-m.z)<b.r)
  if(pulse||screenOn||pod||front){
   if(pod)pod.interceptAt=s.t+.32
   const from=front||pod||p
   s.links.push({x:from.x,y:from.y,z:from.z+8,x2:m.x,y2:m.y,z2:m.z,life:.115,col:'#71ffea'})
   s.intercepts++;s.stoppedAt=s.t;s.stoppedBy=front?'Комета':pod?'ПВО':screenOn?'Рой':'Импульс'
   api.fx(s,'parry',m);return false
  }
 }
 if(m.enemy&&s.hive.left>0&&!m.mark&&!m.bait)m.miss=true
 let a=seek(s,m)
 if(a&&!m.bait&&!m.enemy&&!m.fly&&!m.miss&&m.kind!=='rebound'&&(a.heavy||a.sentry||a.type==='interceptor'||a.type==='jammer')&&!(a.jammed>s.t)&&!(a.stun>s.t)&&!(a.pdAt>s.t)&&D(a,m)<211){
  a.pdAt=s.t+(a.heavy||a.sentry?.225:.39)
  s.links.push({x:a.x,y:a.y,z:a.z,x2:m.x,y2:m.y,z2:m.z,col:'#ff9c54',life:.18})
  api.fx(s,'parry',m);s.pdKills=(s.pdKills||0)+1
  if(!(s.pdHint>s.t)){api.say(s,'ПРО сбивает ракеты · подавите цель',1.4);s.pdHint=s.t+6}
  return false
 }
 if(a&&!m.bait){
  counter(s,a,m,api);divert(s,m,a)
  if(m.bait)a=seek(s,m)
  else if(screen(s,m,a,api,dt))return false
 }
 if(a?.type==='bird'&&abs(a.z-m.z)>64&&D(a,m)<91&&m.age>.15)m.miss=true
 if(a){m.tx=a.x;m.ty=a.y;m.tz=a.z}
 const goal={x:m.tx,y:m.ty,z:m.tz},d=D(m,goal),err=turn(A(m,goal)-m.dir)
 if(m.age>.14&&abs(err)>1.65&&d>36)m.miss=true
 // Give each pair its own exit lane. Seek a short way ahead, then converge.
 const guided=m.enemy&&!m.mark&&!m.bait&&a===p
 const dtLead=guided?min(.23,d/f.speed*.68):0
 const bearing=guided?atan2(p.y+p.vy*dtLead-m.y,p.x+p.vx*dtLead-m.x):A(m,goal)
 const fan=m.mark||m.bait?0:m.side*.39*max(0,1-m.age/.21)*min(1,d/245)
 if(!m.miss)m.dir+=clip(turn(bearing+fan-m.dir),f.bend*dt)
 const speed=f.speed*min(1,.32+3.55*m.age)
 m.vx=speed*cos(m.dir);m.vy=speed*sin(m.dir)
 m.vz=clip((m.tz-m.z)*speed/max(24,d),406)+(m.age<.14?(m.kind==='spire'?308:m.kind==='rebound'?215:m.kind==='lance'||m.kind==='hive'?156+(m.j%3)*57:118):0)
 const ox=m.x,oy=m.y,oz=m.z
 m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt
 trace(s,m)
 if(s.mission){
  const before={x:ox,y:oy,z:oz}
  const wall=api.shelf?.(s,before,m)
  if(wall||api.occluded?.(s,before,m)){
   if(wall)api.fracture(s,m,Math.min(96,f.r),'hit')
   api.fx(s,'nova',m,'#ef9261',4);return false
  }
 }
 if(api.rockAt(m.x,m.y,m.z,s.broken,s)){api.blast(s,m);return false}
 if(m.z<65&&s.blocks.some(b=>b.hp>0&&D(b,m)<b.r+4)){
  impact(s,m,f,api);return false
 }
 if(m.age>f.life){api.fx(s,'spark',m);return false}
 // The closest point on the frame segment prevents high-speed tunnelling.
 const dx=m.x-ox,dy=m.y-oy,dz=m.z-oz
 const k=max(0,min(1,((goal.x-ox)*dx+(goal.y-oy)*dy+(goal.z-oz)*dz)/(dx*dx+dy*dy+dz*dz||1)))
 if(!m.miss&&hypot(ox+dx*k-goal.x,oy+dy*k-goal.y,oz+dz*k-goal.z)<(m.bait?21:(a?.r||14)+9)){
  m.x=ox+dx*k;m.y=oy+dy*k;m.z=oz+dz*k
  impact(s,m,f,api);return false
 }
 return true
}
export function advance(s,dt,api){
 s.fronts=s.fronts.filter(b=>b.until>s.t)
 s.comets=s.comets.filter(b=>arc(s,b,dt,api))
 s.barrages=s.barrages.filter(b=>b.at>s.t-.05)
 s.salvos=s.salvos.filter(b=>{if(b.at>s.t)return true;launch(s,b,api);return false})
 s.decoys=s.decoys.filter(b=>{
  b.life-=dt;b.vx*=1-dt*1.72;b.vy*=1-dt*1.72;b.vz-=dt*103
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.z=max(2,b.z+b.vz*dt);trace(s,b);return b.life>0
 })
 s.missiles=s.missiles.filter(m=>{
  if(flight(s,m,dt,api))return true
  if(m.trail.length>1)s.plumes.push({kind:m.kind,enemy:m.enemy,trail:m.trail})
  for(const a of s.ships)if(a.sacrifice===m.id)a.sacrifice=0
  for(const a of s.hive.fly)if(a.sacrifice===m.id)a.sacrifice=0
  return false
 })
 s.plumes=s.plumes.filter(o=>o.trail.at(-1).t>s.t-1.65).slice(-32)
}
