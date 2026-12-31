import {isShipyard,releaseBrace} from './chapter.mjs'
import {prism} from './front.mjs'
import {ridges} from './valley.mjs'
// Combat decisions in world coordinates. No browser input, rendering or audio.
const {hypot,cos,sin,abs,atan2,min,max}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const aim=(p,o)=>atan2(o.y-p.y,o.x-p.x)
const amber='#ffbc58',teal='#67ffca',blue='#89efff',alarm='#ff674d'
const note=(s,label,col=amber)=>s.events.push({type:'note',x:s.p.x,y:s.p.y,col,label})
export const BLUEPRINTS=[
 ['Индукция','Рельса быстрее заряжается. Полный разряд бьёт молнией по соседней цели.'],
 ['Тихий ход','Резак почти бесшумен. Во время добычи можно лететь на полной скорости.'],
 ['Сверхновая','Каждый вскрытый резаком астероид взрывается и бьёт по врагам в радиусе 245 м.']
]
export const secret=s=>s.seams>=2
export const sabotage=s=>s.route==='jam'||s.route==='ghost'
export const rescue=s=>s.route==='rescue'||s.route==='ghost'
export function prepare(s){
 Object.assign(s,{noise:0,alert:0,cool:0,trace:null,patrols:0,volts:0,railCd:0,scope:null,drill:null,cutter:null,reply:0,react:0,side:1})
 // Rich rocks at both ends of a sector make the optional transmission achievable even on poor seeds.
 const targets=s.roam?[[133,111],[-170,22]]:s.stage===0?[[165,447],[-319,393],[-164,-478],[675,62]]:s.stage===1?[[131,401],[-148,-311]]:[[127,403]]
 for(const [index,[x,y]] of targets.entries()){
   const rock={x,y,r:36,a:1,idx:3,spin:.19,gold:true,vein:true}
   if(s.chapter?.sector==='belt'&&index<2)rock.codeFragment=index===0?'A':'B'
   s.rocks=s.rocks.filter(r=>r.vx||dist(rock,r)>r.r+52)
   s.rocks.push(rock)
 }
}
export function mineral(s){
 const p=s.p,extra=s.ranks?.[0]?115:0
 if(s.cyst&&!s.cyst.dead&&dist(p,s.cyst)<s.cyst.r+247+extra)return s.cyst
 if(s.cutter&&!s.cutter.dead&&s.rocks.includes(s.cutter)&&dist(p,s.cutter)<s.cutter.r+278+extra)return s.cutter
 let best=Infinity,mark=null
 for(const r of s.rocks){
   if(r.dead||r.kind==='yardWreck')continue
   const d=dist(r,p)-r.r
   if(d>247+extra)continue
   const score=d-(r.gold?305:0)-(r.vein?208:0)-(r.codeFragment?110:0)
   if(score<best){best=score;mark=r}
 }
 return mark
}
export function abundance(s,r,api){
 if(isShipyard(s)&&r.kind==='shipyardBrace'){releaseBrace(s,r);s.cutter=null;return}
 r.dead=true
 if(r.parasite){
   s.cutter=null;prism(s,api);api.pay(s,3)
   s.events.push({type:'rupture',x:r.x,y:r.y,count:26,col:'#f581ff'})
   note(s,'Привод свободен · Заряд пошёл',teal)
   return
 }
 const n=r.gold?4:2
 s.mined+=n
 if(s.campaign)prism(s,api)
 if(s.chapter){
   if(s.chapter.sector==='belt'&&r.codeFragment&&!s.chapter.fragments.includes(r.codeFragment)){
    s.chapter={...s.chapter,fragments:[...s.chapter.fragments,r.codeFragment]};s.seams=s.chapter.fragments.length
   }
 }else if(r.gold)s.seams++
 api.pay(s,n)
 s.events.push({type:'rupture',x:r.x,y:r.y,col:amber,count:s.mod===2?39:19})
 if(s.mod===2){
   for(const a of s.ships.slice())if(a.hp>0&&dist(r,a)<245+a.r)api.hit(s,a,155)
   s.events.push({type:'nova',x:r.x,y:r.y,col:'#ff8741',count:14})
 }
 if(s.stage===0&&!s.roam&&(s.chapter?r.codeFragment:r.gold)&&s.seams===1)note(s,'Ника • Это код «Искры»! Вторая часть в другой жиле.',teal)
 else if(s.stage===0&&!s.roam&&(s.chapter?r.codeFragment:r.gold)&&s.seams===2)note(s,'Код собран • Во вратах доступна подмена сигнала',teal)
 else note(s,'Добыто +'+n+'  ·  Сплав '+s.ore)
 s.cutter=null
}
// Intersect a world-space ray with the front of a sphere projected on the flight plane.
function entry(p,o,c,d,r){
 const x=o.x-p.x,y=o.y-p.y,t=x*c+y*d,j=x*d-y*c
 if(t<=0||abs(j)>r)return Infinity
 return max(0,t-Math.sqrt(max(0,r*r-j*j)))
}
export function trajectory(s,input){
 const p=s.p,free=hypot(input.ax||0,input.ay||0)>.12
 let dir=free?atan2(input.ay,input.ax):p.dir,score=Infinity,lock=null
 const range=664
 for(const a of (s.beast?[...s.ships,s.beast]:s.ships)){
   if(a.hp<=0||a.type==='boss'&&s.shielded)continue
   const l=dist(p,a)
   if(l>range+a.r)continue
   const da=aim(p,a)-dir,delta=abs(atan2(sin(da),cos(da)))
   if(free&&delta>.135+a.r/max(1,l))continue
   const n=(free?delta*1300:0)+l-(a.id===s.focus?1300:0)
   if(n<score){lock=a;score=n}
 }
 if(lock)dir=aim(p,lock)
 const u=cos(dir),v=sin(dir)
 let length=range,wall=null
 if(s.land)for(const [x,y,r,h] of ridges)if(!s.high||h>96)length=min(length,entry(p,{x,y},u,v,r*.84))
 for(const r of s.high?[]:s.rocks){
   if(r.dead)continue
   const q=entry(p,r,u,v,r.r)
   if(q<length){length=q;wall=r}
 }
 return {dir,length,wall,x:p.x+u*length,y:p.y+v*length,lock:lock?.id}
}
function discharge(s,api){
 const a=s.scope,q=s.volts,p=s.p,u=cos(a.dir),v=sin(a.dir),wide=q>=.98,chain=s.mod===0&&wide
 const power=(32+q*q*92)*(s.ore>=8?1.18:1)*(1+(s.transfer?.siege||0)/100)
 let jumped=false
 const struck=new Set()
 if(s.beast&&entry(p,s.beast,u,v,s.beast.r)<a.length){s.beast.hp-=power;s.beast.flash=.1}
 for(const o of s.ships.slice()){
   if(o.hp<=0||entry(p,o,u,v,o.r+5)>=a.length)continue
   if(o.type==='boss'&&s.shielded)continue
   api.hit(s,o,power)
   struck.add(o)
   if(chain&&!jumped){
     const other=s.ships.find(b=>b.hp>0&&b!==o&&dist(o,b)<270)
     if(other){
       s.events.push({type:'arc',x:o.x,y:o.y,x2:other.x,y2:other.y,col:blue})
       api.hit(s,other,61);jumped=true
     }
   }
 }
 if(a.wall){
   const r=a.wall;r.wear=(r.wear||0)+power
   if(r.wear>=(r.gold?28:70))api.crack(s,r)
   else s.events.push({type:'spark',x:a.x,y:a.y,col:amber,count:9})
 }
 s.events.push({type:'rail',x:p.x,y:p.y,x2:a.x,y2:a.y,col:chain?'#bb9aff':blue,count:8,q,dir:a.dir})
 if(wide&&struck.size>1)note(s,'Сквозной залп ×'+struck.size,blue)
 s.railCd=wide?.41:.52;s.volts=0;s.scope=null;s.react=1.7;s.side*=-1
}
function callPatrol(s,api){
 s.alert=0;s.noise=0;s.cool=13;s.patrols++
 const t=s.trace
 for(const side of [-1,1]){
   const sign=t.y>0?-1:1
   const x=t.x+side*337,y=t.y+sign*(side<0?335:410)
   const a=api.spawn(s,side<0?'ram':'hunter',Math.max(-s.wx+25,Math.min(s.wx-25,x)),max(-s.wy+25,min(s.wy-25,y)))
   a.hunt={...t,side,until:s.t+10};a.wait=1.3
   s.events.push({type:'drop',x:a.x,y:a.y,col:alarm,count:12})
 }
 note(s,'Перехватчики идут на сигнал резака',alarm)
}
export function tickTools(s,input,dt,api){
 const p=s.p
 s.railCd=max(0,s.railCd-dt);s.cool=max(0,s.cool-dt);s.react=max(0,s.react-dt)
 s.drill=null
 if(s.alert>0){
   if(input.pulse&&p.charge>=99.99){
     s.noise=0;s.alert=0;s.trace=null;s.cool=6;note(s,'Импульс заглушил сигнал • Погоня сорвана',teal)
   }else if(!s.exit||s.stage===0){
     s.alert-=dt
     if(s.alert<=0)callPatrol(s,api)
   }else{s.alert=0;s.noise=0}
 }
 if(input.mine&&!p.dash&&!s.high){
   s.volts=0;s.scope=null
   const r=s.cutter=mineral(s)
   if(r){
     const time=r.parasite?(s.ranks[0]?.63:1.32):r.gold?1.22:.81
     r.cut=min(1,(r.cut||0)+dt*(s.transfer?.cut?1.2:1)/time)
     const dir=aim(p,r)
     s.drill={rock:r,dir,x:r.x-cos(dir)*r.r*.84,y:r.y-sin(dir)*r.r*.84}
     if(!s.roam&&(!s.exit||s.stage===0)&&!s.cool&&!s.alert){
       s.noise=min(100,s.noise+dt*(s.mod===1?11:53))
       if(s.noise>=100){
         s.alert=3.5;s.trace={x:r.x,y:r.y}
         s.events.push({type:'warn',x:r.x,y:r.y})
         note(s,'Нас засекли! Импульс заглушит сигнал',alarm)
       }
     }
     if(r.cut>=1)abundance(s,r,api)
   }
 }else{
   s.cutter=null
   if(!s.alert)s.noise=max(0,s.noise-6*dt)
   if(p.dash){s.volts=0;s.scope=null}
   else if(input.fire){
     s.scope=trajectory(s,input)
     if(!s.railCd){
       s.volts=min(1,s.volts+dt*(1+(s.transfer?.rail||0)/100)/(s.mod===0?.51:.79))
       if(s.volts>=1||input.tap)discharge(s,api)
     }
   }else if(s.volts&&s.scope)discharge(s,api)
   else s.scope=null
 }
}
export function tactics(s,a,d,dt){
 // A patrol investigates the last transmission, not the current coordinates of a hidden player.
 if(a.hunt){
   const h=a.hunt
   if(s.t>=h.until||dist(a,h)<92||d<330)a.hunt=null
   else{
     const u=aim(a,h)
     a.x+=cos(u)*dt*183;a.y+=sin(u)*dt*183;a.dir=u
     return true
   }
 }
 if(!a.speed||a.type==='boss'||d>690)return false
 const p=s.p
 if(s.scope&&s.volts>.24&&a.type==='dart'){
   const u=cos(s.scope.dir),v=sin(s.scope.dir)
   const delta=(a.y-p.y)*u-(a.x-p.x)*v
   if(abs(delta)<63&&(a.x-p.x)*u+(a.y-p.y)*v>0){
     const k=dt*127*(delta<0?-1:1)
     a.x-=v*k;a.y+=u*k;a.evade=s.t+.32
   }
 }
 // While the cutter is on, one ship screens the rock and its wingman cuts off the escape.
 if(s.drill||s.react>0){
   const u=aim(a,p),k=dt*a.speed*(a.id%2===0?1:-1)*s.side
   if(a.type==='dart'){a.x-=sin(u)*k;a.y+=cos(u)*k}
   if(a.type==='hunter'&&d<345){a.x-=cos(u)*dt*92;a.y-=sin(u)*dt*92}
   if(a.type==='ram'&&s.drill&&a.lock<=0)a.wait-=dt*.42
 }
 return false
}
export function epilogue(s){
 if(s.route==='ghost')return '«Искра» прошла под позывным крейсера. Ника выходит на связь. «На борту сорок два человека. Слышим вас все». В эфире впервые слышен смех.'
 if(s.route==='rescue')return '«Искра» вышла из разлома вслед за вами. Весь экипаж спасён.'
 return 'Кольцо закрывается. На частоте «Искры» остался только ваш собственный голос.'
}
