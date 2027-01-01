// Stage numbers are compatibility inputs to the old flight engine, not chapter IDs.
// Version 1 (already saved shipyard preview) remains playable without guessing a device choice.
const oldMap={belt:{stage:0,skin:0,index:1,exit:'route'},signal:{stage:1,skin:1,index:2,exit:'shipyardTransit'},shipyard:{stage:1,skin:1,index:3,exit:'kit'},ring:{stage:2,skin:2,index:4,exit:'won'}}
const map={...oldMap,shipyard:{stage:1,skin:1,index:3,exit:'caravanTransit'},caravan:{stage:1,skin:2,index:4,exit:'kit'},ring:{stage:2,skin:2,index:5,exit:'won'}}
const table=c=>c?.version===2?map:oldMap
export const chapterStart=()=>({version:2,sector:'belt',skin:0,entry:null,access:null,repair:false,fragments:[],device:null,beacon:false,crossing:null})
export const sector=s=>s.chapter&&table(s.chapter)[s.chapter.sector]
export const isShipyard=s=>s.chapter?.sector==='shipyard'
export const isCaravan=s=>s.chapter?.version===2&&s.chapter.sector==='caravan'
export const routeExit=s=>sector(s)?.exit
export const chapterIndex=s=>sector(s)?.index
export function validChapter(s){
 if(s.chapter===undefined)return true
 const c=s.chapter,q=c&&table(c)[c.sector]
 if(!q||![1,2].includes(c.version)||q.stage!==s.stage||!Number.isInteger(c.skin)||c.skin!==q.skin||typeof c.repair!=='boolean'||
    !Array.isArray(c.fragments)||c.fragments.length>2||new Set(c.fragments).size!==c.fragments.length||
    !c.fragments.every(k=>k==='A'||k==='B')||s.seams!==c.fragments.length)return false
 if(c.version===2){
  if(typeof c.beacon!=='boolean')return false
  if(['caravan','ring'].includes(c.sector)){if(!['crane','lens'].includes(c.device))return false}
  else if(c.device!==null)return false
  if(c.sector==='ring'){if(!c.beacon||!['upper','lower'].includes(c.crossing))return false}
  else if(c.beacon||c.crossing!==null)return false
 }
 if(c.sector==='belt')return s.route===''&&c.entry===null&&c.access===null&&!c.repair
 if(!['rescue','jam','ghost'].includes(s.route)||s.route==='ghost'&&s.seams<2||c.entry!=={rescue:'tow',jam:'brace',ghost:'service'}[s.route])return false
 if(!['ring','caravan'].includes(c.sector))return c.access===null&&!c.repair
 return c.access===c.entry&&(c.entry==='tow'||!c.repair)
}
export function nextChapter(s,route){
 if(!sector(s))return {}
 if(s.mode!==routeExit(s))throw Error('sector not completed')
 if(s.chapter.sector!=='belt'&&route!==s.route)throw Error('route cannot change')
 const c=s.chapter,next={belt:'signal',signal:'shipyard',shipyard:c.version===2?'caravan':'ring',caravan:'ring'}[c.sector]
 if(!next)throw Error('no following sector')
 const n={...c,fragments:[...c.fragments],sector:next,skin:table(c)[next].skin}
 if(next==='signal'){
  if(!['rescue','jam','ghost'].includes(route)||route==='ghost'&&(s.seams<2||s.chapter.fragments.length!==2))throw Error('route unavailable')
  n.entry={rescue:'tow',jam:'brace',ghost:'service'}[route]
 }
 if(c.sector==='shipyard'){
  if(!s.yard?.open)throw Error('dock not open')
  n.access=c.entry;n.repair=!!s.yard.repair
  if(c.version===2){
   if(s.yard.phase!=='complete'||!['crane','lens'].includes(s.yard.device))throw Error('shipyard not completed')
   n.device=s.yard.device
  }
 }
 if(c.sector==='caravan'){
  if(!s.caravan?.fixed||!s.caravan.crossing)throw Error('beacon not returned')
  n.beacon=true;n.crossing=s.caravan.crossing
 }
 return {chapter:n,stage:table(c)[next].stage}
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function serviceGap(s){
 return {x:180*Math.sin(s.t*.88),y:-270,r:65,label:'Окно шлюза'}
}
export function setupShipyard(s){
 const entry=s.chapter.entry
 s.wx=950;s.wy=s.chapter.version===2?1200:820;s.p.x=0;s.p.y=430;s.home={x:0,y:-550};s.rocks=[];s.ships=[]
 s.nextRock=Infinity;s.beastAt=Infinity;s.timer=Infinity
 s.yard={entry,progress:0,open:false,repair:false,lastY:s.p.y,tow:{x:-440,y:-35,r:70},brace:{x:425,y:-85,r:29,kind:'shipyardBrace',deposit:true,gold:false,idx:2,a:1,spin:0},lock:{x:0,y:-270}}
 if(entry==='brace')s.rocks.push(s.yard.brace)
 if(s.chapter.version===2)Object.assign(s.yard,{phase:'entry',device:null,choice:null,power:0,trial:0,
  sockets:{crane:{x:-245,y:-720,r:75,label:'Кран',color:'#83ffbd'},lens:{x:245,y:-720,r:75,label:'Линза',color:'#74efff'}},
  workshop:{x:0,y:-1080,r:110,label:'Мастерская',color:'#83ffbd'}})
}
// A cutter may release the brace; weapons cannot accidentally lock the route.
export function releaseBrace(s,r){
 if(!isShipyard(s)||s.yard.entry!=='brace'||r!==s.yard.brace||r.dead)return false
 r.dead=true;s.yard.progress=1;return true
}
export function trialGap(s){return {x:180*Math.sin(s.t*.82),y:-940,r:80,label:'Окно потока',color:'#74efff'}}
export function shipyardTargets(s){
 const y=s.yard
 if(y.phase==='power')return [y.sockets.crane,y.sockets.lens]
 if(y.phase==='trial')return [y.device==='lens'&&y.trial<1?trialGap(s):y.workshop]
 return [shipyardTarget(s)]
}
export function shipyardTarget(s){
 const y=s.yard
 if(y.open)return {...s.home,r:110,label:'Док',color:'#83ffbd'}
 if(y.entry==='tow')return {...y.tow,label:'«Искра» · трос',color:'#83ffbd'}
 if(y.entry==='brace')return {...y.brace,label:'Распорка',color:'#ffbc58'}
 return {...serviceGap(s),color:'#74efff'}
}
export function shipyardTask(s){
 const y=s.yard
 if(y.phase==='power')return y.choice?'Питание: '+(y.choice==='crane'?'кран':'линза')+' · '+Math.round(y.power*100)+'%':'Выберите шину питания · кран или линза'
 if(y.phase==='trial')return y.device==='crane'?(y.trial<1?'Кран отводит остов · летите к мастерской':'Нижний проход открыт · к мастерской'):(y.trial<1?'Линза показывает окно · удержите курс':'Поток пройден · к мастерской')
 if(y.open)return 'Войдите в открытый док'
 if(y.entry==='tow')return s.hive?.left?'Соберите корабль для буксировочного троса':'Подойдите к «Искре» и сбросьте ход · '+Math.round(y.progress*100)+'%'
 if(y.entry==='brace')return 'Освободите распорку бокового входа резаком'
 return 'Держитесь в светящемся промежутке · '+Math.round(y.progress*100)+'%'
}
export function tickShipyard(s,dt,api){
 const y=s.yard,p=s.p
 if(!y.open){
  if(y.entry==='tow'&&distance(p,y.tow)<115&&Math.hypot(p.vx,p.vy)<90&&!s.high&&!s.hive?.left){
   y.progress=Math.min(1,y.progress+dt/.95)
  }else if(y.entry==='service'){
   const q=serviceGap(s),crossed=(y.lastY-q.y)*(p.y-q.y)<=0
   if((crossed||Math.abs(p.y-q.y)<17)&&Math.abs(p.x)<350&&Math.abs(p.x-q.x)>q.r-16){
    p.y=q.y+(y.lastY>=q.y?18:-18);p.vy=0
   }
   if(distance(p,q)<q.r-14&&!s.high)y.progress=Math.min(1,y.progress+dt/.38)
  }
  if(y.progress>=1){
   y.open=true;s.exit={...s.home}
   if(y.entry==='tow'){
    const old=p.hp;p.hp=Math.min(s.maxHp,p.hp+35);y.repair=p.hp>old
    api.effect(s,'heal',p,'#83ffbd',8)
   }
   api.effect(s,'gate',s.home,'#83ffbd',24)
   api.effect(s,'note',p,'#83ffbd',1,y.entry==='tow'?'«Искра» подтянула ворота':y.entry==='brace'?'Распорка отсоединена':'Позывной принят · створки разошлись')
  }
 }else if(s.chapter.version===2){
  if(y.phase==='entry'&&distance(p,s.exit)<80){y.phase='power';s.exit=null;api.effect(s,'note',p,'#83ffbd',1,'Цела одна шина · испытайте кран или линзу')}
  else if(y.phase==='power'){
   if(!s.high&&!s.hive?.left){
    const select=Object.entries(y.sockets).find(([_,o])=>distance(p,o)<85&&Math.hypot(p.vx,p.vy)<120)
    if(select){
     if(y.choice!==select[0]){y.choice=select[0];y.power=0}
     y.power=Math.min(1,y.power+dt/.7)
     if(y.power>=1){
      y.device=y.choice;y.phase='trial';y.trial=0
      if(y.device==='crane'){y.wreck={x:0,y:-950,r:92,kind:'yardWreck',deposit:true,gold:false,idx:2,a:.8,spin:0};s.rocks.push(y.wreck)}
      api.effect(s,'note',p,'#83ffbd',1,y.device==='crane'?'Кран включён · освобождаем проход':'Линза включена · наблюдайте за окном')
     }
    }
   }
  }else if(y.phase==='trial'){
   if(y.device==='crane'){
    y.trial=Math.min(1,y.trial+dt/.9);y.wreck.x=y.trial*470
   }else if(y.trial<1){
    const q=trialGap(s),crossed=(y.lastY-q.y)*(p.y-q.y)<=0
    if((crossed||Math.abs(p.y-q.y)<17)&&Math.abs(p.x)<480&&Math.abs(p.x-q.x)>q.r-16){p.y=q.y+(y.lastY>=q.y?18:-18);p.vy=0}
    if(distance(p,q)<64&&!s.high)y.trial=Math.min(1,y.trial+dt/.45)
   }
   if(y.trial>=1){s.exit={...y.workshop};if(distance(p,s.exit)<85){y.phase='complete';s.mode=routeExit(s);api.effect(s,'gate',s.exit,'#83ffbd',20)}}
  }
 }else if(distance(p,s.exit)<80){
  s.mode=routeExit(s);api.effect(s,'gate',s.exit,'#83ffbd',20)
 }
 y.lastY=p.y
}

// Moving debris and a retrievable course beacon. State belongs to this sector,
// while the device, approach and restored-beacon result persist in chapter.
export function setupCaravan(s){
 s.wx=1450;s.wy=1450;s.p.x=0;s.p.y=940;s.home={x:0,y:-1250};s.ships=[];s.rocks=[];s.nextRock=Infinity;s.beastAt=Infinity;s.timer=Infinity
 for(let i=0;i<9;i++){
  const sign=i%2?1:-1,x=(i-4)*255
  s.rocks.push({x,y:260+x*.32+(i%3)*130,lane:260+(i%3)*130,vx:sign*(105+i*9),r:38+(i%3)*13,a:i,spin:.2,idx:i%7,gold:false})
 }
 s.caravan={phase:'cross',crossing:null,exposed:false,highDistance:0,highTime:0,lastX:s.p.x,lastY:s.p.y,frameFixed:null,beacon:{x:-780,y:-330,r:27,vx:190,vy:0},passes:0,caught:false,fixed:false,seal:0}
}
export function frameSocket(s){
 return s.caravan?.frameFixed||{x:s.chapter.device==='crane'?170*Math.sin(s.t*.72):0,y:-945,r:90,label:s.chapter.device==='crane'?'Захват крана':'Створ линзы',color:'#83ffbd'}
}
export function caravanTarget(s){
 const c=s.caravan
 if(c.fixed)return {...s.home,r:110,label:'Кольцо',color:'#83ffbd'}
 if(c.phase==='cross')return {x:0,y:-160,r:120,label:'За потоком',color:'#74efff'}
 if(c.phase==='intercept')return {...c.beacon,label:'Курсовой маяк',color:'#ffbc58'}
 const target=frameSocket(s)
 if(s.chapter.device==='lens')return {...target,y:target.y+(c.beacon.y<target.y-20?165:-160),label:c.beacon.y<target.y-20?'Верните маяк к входу':'Проведите сквозь створ'}
 return target
}
export function caravanTask(s){
 const c=s.caravan
 if(c.fixed)return 'Маяк на месте · к выходным вратам'
 if(c.phase==='cross')return 'Пройдите поток: под прикрытием обломков или верхним слоем'
 if(c.phase==='intercept')return s.hive?.left?'Соберите корабль для захвата маяка':'Перехватите движущийся маяк'
 if(s.chapter.device==='crane')return 'Удержите маяк в захвате крана · '+Math.round(c.seal*100)+'%'
 return c.beacon.y<frameSocket(s).y-20?'Верните маяк к входу створа':'Проведите маяк сквозь створ · не останавливайтесь'
}
export function tickCaravan(s,dt,api){
 const c=s.caravan,p=s.p,b=c.beacon
 if(c.phase==='cross'&&s.high&&p.y<850&&p.y>-130){
  c.highDistance+=Math.hypot(p.x-c.lastX,p.y-c.lastY);c.highTime+=dt
  if(!c.exposed&&(c.highTime>=.35||c.highDistance>=80)){
   c.exposed=true;api.spawn(s,'dart',-400,-450);api.spawn(s,'dart',440,-650)
   api.effect(s,'note',p,'#ffbc58',1,'Радар заметил корабль над потоком · два перехватчика')
  }
 }
 c.lastX=p.x;c.lastY=p.y
 if(c.phase==='cross'&&p.y<-130){
  c.crossing=c.exposed?'upper':'lower';c.phase='intercept'
  if(c.crossing==='lower')api.effect(s,'note',p,'#83ffbd',1,'Нижний проход · патруль не заметил корабль')
 }
 if(c.phase==='cross'||c.phase==='intercept'){
  b.x+=b.vx*dt;b.y=-330-115*Math.sin((b.x+780)/390)
  if(b.x>880||b.x<-920){c.passes++;b.x=Math.max(-920,Math.min(880,b.x));b.vx=-b.vx;b.y=-330-115*Math.sin((b.x+780)/390)}
  if(c.phase==='intercept'&&distance(p,b)<88&&!s.high&&!s.hive?.left){
   c.caught=true;c.phase='tow';c.towDir=Math.hypot(p.vx,p.vy)>12?Math.atan2(p.vy,p.vx):p.dir;api.effect(s,'note',p,'#83ffbd',1,'Маяк захвачен · доставьте к створу')
  }
 }else if(c.phase==='tow'){
  if(Math.hypot(p.vx,p.vy)>12)c.towDir=Math.atan2(p.vy,p.vx)
  const heading=c.towDir??p.dir,tx=p.x-Math.cos(heading)*48,ty=p.y-Math.sin(heading)*48
  const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy),k=Math.min(1,270*dt/Math.max(1,d))
  const previous={x:b.x,y:b.y};b.x+=dx*k;b.y+=dy*k
  const socket=frameSocket(s),speed=Math.hypot(b.x-previous.x,b.y-previous.y)/dt
  if(!s.high&&!s.hive?.left){
   if(s.chapter.device==='crane'){
    if(distance(b,socket)<66&&speed<180)c.seal=Math.min(1,c.seal+dt/.65)
   }else if(previous.y>socket.y&&b.y<=socket.y){
    const u=(previous.y-socket.y)/(previous.y-b.y||1),x=previous.x+(b.x-previous.x)*u
    if(Math.abs(x-socket.x)<64&&speed>=40&&speed<=260&&p.vy<-40)c.seal=1
    else api.effect(s,'note',p,'#ffbc58',1,'Маяк не совпал со створом · зайдите снова')
   }
  }
  if(c.seal>=1){c.fixed=true;c.caught=false;c.phase='fixed';c.frameFixed={...socket};b.x=socket.x;b.y=socket.y;s.exit={...s.home};api.effect(s,'gate',s.home,'#83ffbd',20);api.effect(s,'note',p,'#83ffbd',1,'Маяк восстановлен · окно Кольца найдено')}
 }else if(c.fixed&&distance(p,s.exit)<80){
  s.mode=routeExit(s);api.effect(s,'gate',s.exit,'#83ffbd',20)
 }
}

// Existing boss AI begins a beam on its third firing cycle, or when the
// shielded tracker reaches its far range. The lens predicts only that imminent
// event, and disappears when the red beam lock is authoritative.
export function lensPreview(s){
 if(s.chapter?.version!==2||s.chapter.sector!=='ring'||s.chapter.device!=='lens')return null
 const a=s.ships.find(a=>a.type==='boss'&&a.hp>0)
 if(!a||a.stun>0||a.lock>0||a.beam>0||a.wait<=0||a.wait>.60)return null
 const d=distance(a,s.p)
 if(!(d<580&&(a.cycle+1)%3===0||s.transfer&&s.shielded&&d>=580&&d<870))return null
 return {x:a.x,y:a.y,dir:Math.atan2(s.p.y-a.y,s.p.x-a.x)}
}
