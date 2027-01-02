import {cutList,breakFace,rockfall,route as findPath} from './fault.mjs'
import {salvo} from './salvo.mjs'
// The campaign stores the voyage and its return point in a single snapshot.
export const RECEIPT='colossus.nav-core.v1',CY=-17000;
const pos=(x,y,label='')=>({x,y:CY+y,z:43,label});
const ENTRY=pos(0,310,'Причальная ниша'), PANEL=pos(0,28,'Разборный шов'), CORE=pos(-170,-440,'Зал памяти'), ARRAY=pos(220,-523,'Резонатор');
const R=16, phases=['approach','archive','trial','extract','complete'];
// Shared dimensions in engine units; each solid is a prism, not an illustrative obstacle.
const C=(id,x,y,w,d,h,kind='rib')=>Object.freeze({id,x,y:CY+y,w,d,h,kind});
const hull=Object.freeze([
 C('port',-584,-100,56,1560,183),C('starboard',584,-100,56,1560,183),
 C('aft',0,678,1224,52,183),C('bow',0,-878,1224,52,183),
 C('spine-port',-335,0,468,68,181),C('spine-center',210,0,218,68,181),
 C('spine-outer',515,0,112,68,181),C('panel',0,0,202,68,181,'panel'),
 C('keel',-398,-460,58,380,177),C('archive-sill',60,-724,480,38,172)
]);
const outer=[
 C('aft-a',-389,678,444,52,183),C('aft-b',389,678,444,52,183),
 C('rift-west',-960,1810,146,2380,280,'cliff'),C('rift-east',960,1810,146,2380,272,'cliff'),
 C('rift-edge',0,2980,1980,116,232,'cliff'),
 C('basalt',-135,2070,1100,152,195,'cliff'),C('dyke',244,1320,1280,126,180,'cliff'),
 C('pier',-610,940,140,430,210,'cliff'),C('strut',128,1630,65,363,212)]
export const canyon=outer
const intake=pos(0,2620,'Ущелье'),gap=pos(-138,791,'Разлом обшивки')
const cache=pos(-787,832,'Летописец'),switchBox=pos(742,1680,'Шина защиты')
export const beacons=[pos(-244,-185,'Западный узел'),pos(407,-638,'Восточный узел'),ARRAY]
const closed=hull,open=Object.freeze(hull.filter(x=>x.id!=='panel'));
export const sections=s=>s?.colossus?.visitId?cutList(s.colossus,hull,outer):s?.colossus?.sealOpen===true?open:closed
export const capsuleRoute=(s,start=ENTRY)=>findPath(sections(s),start,intake,hit)
const before=(s)=>s?.mission?.chapter==='colossus-v1'&&s?.colossus?.v===1&&phases.includes(s.colossus.stage);
export const active=before;
export const trialAllowed=s=>active(s)&&['trial','extract'].includes(s.colossus.stage);
export function goal(s){const c=s.colossus
 if(c.ark)return c.ark.arrived?intake:near(s.p,c.ark,315)&&!c.ark.down?c.ark.path[c.ark.i]:c.ark
 if(c.visitId&&c.stage==='approach'&&s.p.y>CY+701)return gap
 if(c.stage==='trial'&&c.visitId)return beacons[c.index||0]
 return c.stage==='complete'||c.stage==='extract'?ENTRY:c.stage==='trial'?ARRAY:CORE}
export function line(s){
 const c=s.colossus;
 if(c.ark){
  const a=c.ark
  return a.arrived?'Стыкуйтесь у выхода из разлома':a.down?'Почините капсулу внизу':!near(s.p,a,315)?'Вернитесь к капсуле':'Прикройте ядро · корпус '+Math.ceil(a.hp)+'%'
 }
 if(c.visitId){
  if(c.stage==='approach'&&s.p.y>CY+701)return 'В ущелье · облетите уступы или срежьте их внизу'
  if(c.stage==='trial')return ['Запад · импульс по узлу','Восток · укажите узел для Кометы','Резонатор · импульс → Комета'][c.index||0]
  if(c.stage==='approach')return c.sealOpen?'Через проём в зал памяти':'Срежьте шов или облетите справа'
 }
 return ({approach:c.sealOpen?'Шов разобран. За проёмом находится зал памяти.':'За швом находится зал памяти. Можно разобрать шов или облететь его справа.',
 archive:'В зале памяти откликнулся вычислитель. Подлетите к нему.',
 trial:'Подлетите к резонатору и исполните план.',
 extract:'Ядро запомнило ваш план. Вернитесь в причальную нишу.',
 complete:'Память восстановлена. Вылет завершён.'})[c.stage]
}
function sync(s){s.mission.goal={...goal(s)};s.mission.phase='colossus';s.mission.since=s.t}
function mark(s){s.saveId++;s.operation=null;s.progress=0;s.latch=false;sync(s)}
export function begin(s){
 if(active(s)||s.tactical?.receipt===RECEIPT||s.mission?.chapter||!s.mission?.orbit||s.mode!=='play')return false;
 // Called on a COPY of the orbit save. The host retains its unmodified point of return.
 s.colossus={v:1,stage:'approach',sealOpen:false,route:null,planSeen:false,receipt:null,visitId:null};
 Object.assign(s.mission,{chapter:'colossus-v1',sector:0,cy:CY,phase:'colossus',tip:'',warn:[],stone:[],holes:[],actor:null,boss:null,ring:null,train:null,cargo:null,spawn:1e12});
 s.ships=[];s.blocks=[];s.rocks=[];s.pods=[];s.shots=[];s.missiles=[];s.trails=[];s.brief=null;s.decide=false;s.high=false;s.lift=0;
 // A new physical section starts in flight; only the copied sortie loses deployed supports.
 s.hive.stand=0;s.hive.rig=false;
 Object.assign(s.p,ENTRY,{label:undefined,vx:0,vy:0,dir:-Math.PI/2});mark(s);return true
}
export function belongs(s){return s?.mission?.chapter==='colossus-v1'}
export function validate(s){
 if(!belongs(s))return true;
 const c=s.colossus,p=s.p,lift=s.lift,stand=s.hive?.stand;
 // Delta.hands updates height with continuous lift and siege support.
 // A saved z must describe that same physical state, not clear a ceiling
 // the ship cannot actually fly over. high is a direction, not a height band.
 if(typeof s.high!=='boolean'||!Number.isFinite(lift)||lift<0||lift>1||
    !Number.isFinite(stand)||stand<0||stand>1)return false;
 const height=43+91*lift-26*stand;
 if(c?.visitId&&(!Array.isArray(c.broken)||c.cuts&&(!Array.isArray(c.cuts)||c.cuts.length>42||c.cuts.some(q=>!q||!['basalt','dyke','pier'].includes(q.id)||![q.at,q.x,q.y,q.t].every(Number.isFinite)||q.span!==137))))return false
 if(c?.debris&&(!Array.isArray(c.debris)||c.debris.length>72||c.debris.some(a=>!a||![a.x,a.y,a.z,a.vx,a.vy,a.vz,a.r,a.spin,a.roll].every(Number.isFinite))))return false
 if(!p||![p.x,p.y,p.z,p.vx,p.vy,p.r].every(Number.isFinite)||p.r!==R||Math.abs(p.z-height)>1e-6||
    Math.abs(p.x)>(c?.visitId&&p.y>CY+652?887:557)-R||p.y<CY-852+R||p.y>CY+(c?.visitId?2922:652)-R||
    sections(s).some(b=>height-R<b.h&&Math.abs(p.x-b.x)<b.w/2+R-.01&&Math.abs(p.y-b.y)<b.d/2+R-.01))return false;
 if(c?.visitId&&(!Array.isArray(c.broken)||!Number.isInteger(c.index)||c.index<0||c.index>2))return false
 if(c?.visitId&&c.ark){
  const a=c.ark
  if(!['extract','complete'].includes(c.stage)||!Array.isArray(a.path)||!a.path.length||!Number.isInteger(a.i)||a.i<0||a.i>a.path.length||!!a.arrived!==(a.i===a.path.length)||![a.x,a.y,a.hp].every(Number.isFinite))return false
 }
 if(!active(s)||(c.stage==='approach'&&p.y<CY-.01)||s.mission.phase!=='colossus'||!s.mission.orbit||s.mission.cy!==CY||
    !(c.visitId==null||goodId(c.visitId))||typeof c.sealOpen!=='boolean'||typeof c.planSeen!=='boolean'||
    ![null,'service','seam'].includes(c.route)||c.route==='seam'&&!c.sealOpen||
    ((c.stage==='approach')!==(c.route===null))||
    (c.planSeen!==['extract','complete'].includes(c.stage))||
    c.receipt!==(c.stage==='complete'?RECEIPT:null))return false;
 return true
}
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<=r;
export function affordance(s){
 if(!active(s))return;
 const c=s.colossus;
 if(c.visitId){
  if(!c.cache&&near(s.p,cache,109))return {key:'mission',label:'Прочесть',o:cache,action:'cache'}
  if(!c.bypass&&near(s.p,switchBox,115))return {key:'mission',label:'Обесточить',o:switchBox,action:'bypass'}
  if(c.ark?.down&&near(s.p,c.ark,145))return {key:'mission',label:'Починить',o:c.ark,action:'patch'}
  for(const a of sections(s))if(['basalt','dyke','pier'].includes(a.id)&&Math.hypot(Math.max(0,Math.abs(s.p.x-a.x)-a.w/2),Math.max(0,Math.abs(s.p.y-a.y)-a.d/2))<109)
   return {key:'mission',label:'Срезать склон',o:{x:s.p.x,y:s.p.y,z:43},action:a.id,face:a}
 }
 if(!c.sealOpen&&near(s.p,PANEL,145)&&['approach','archive','trial','extract'].includes(c.stage))
  return {key:'mission',label:s.high||s.lift>=.18?'Снизиться к шву':'Разобрать шов',o:PANEL,action:'breach'};
 if(c.stage==='archive'&&near(s.p,CORE,112))return {key:'mission',label:'Пробудить',o:CORE,action:'wake'};
 if(c.ark){
  if(c.ark.down&&near(s.p,c.ark,145))return {key:'mission',label:'Починить',o:c.ark,action:'patch'}
  if(c.ark.arrived&&near(s.p,intake,115))return {key:'mission',label:'Стыковка',o:intake,action:'leave'}
  return
 }
 if(c.visitId&&c.stage==='extract'&&near(s.p,ENTRY,115))return {key:'mission',label:'Вывести ядро',o:ENTRY,action:'escort'}
 if(c.stage==='extract'&&near(s.p,ENTRY,115))return {key:'mission',label:'Вернуться',o:ENTRY,action:'leave'};
}
export function use(s,api){
 const a=affordance(s);if(!a||s.high||s.lift>=.18)return false;
 const c=s.colossus;
 if(a.action==='cache'||a.action==='bypass'){
  c[a.action]=true
  s.notice=a.action==='cache'?'Архив сохранён · ещё 2 очка по возвращении':'Излучатели и защита стражей отключены'
  s.until=s.t+4
 }else if(['basalt','dyke','pier'].includes(a.action)){
  breakFace(s,a.face)
  if(c.ark&&!c.ark.arrived){
   const path=capsuleRoute(s,c.ark)
   if(path){c.ark.path=path;c.ark.i=0}
  }
  s.events.push({type:'gate',x:s.p.x,y:s.p.y,z:43,count:10,col:'#fba862',audioKey:'rock-cut'})
 }else if(a.action==='breach'){c.sealOpen=true;s.events.push({type:'gate',x:PANEL.x,y:PANEL.y,z:43,count:5,col:'#70d5de',audioKey:'seam'});}
 else if(a.action==='wake'){
  c.stage='trial'
  s.events?.push({type:'sound',audioOnly:true,audioKey:'wake',x:CORE.x,y:CORE.y,z:43})
  if(c.visitId){
   c.index=0;s.tacticalLab={version:1,reserve:8}
   s.brief={title:'Память Колосса',body:'Ива узнала в сигнале ваш собственный голос, на несколько секунд опережающий речь. Подлетите к западному узлу. Нажмите «Тактика» или Z, выберите узел, добавьте «Импульс» и исполните план. Следующий узел подскажет другую команду.'}
  }
 }
 else if(a.action==='patch'){c.ark.hp=66;c.ark.down=false;c.ark.grace=s.t+5}
 else if(a.action==='escort'){
  const path=capsuleRoute(s)
  if(!path)return false
  c.ark={...ENTRY,hp:100,down:false,i:0,label:'Капсула',path}
  s.brief={title:'Второй голос',body:'Ядро нужно доставить к выходу. Капсула следует за вашим маяком в пределах 315 м. Уничтожайте стражей, глушите их или преградите разряду путь своим кораблём. Если капсула остановится, снизитесь для ремонта.'}
  for(const [x,y] of [[-194,964],[368,1130],[-270,1775],[445,2297],[-181,2520]]){
   const hp=x>0?147:105
   api.unit(s,'gun',x,CY+y,{hp,max:hp,r:29,z:49,ancient:4,sentry:true,fire:s.t+2.6,rocket:s.t+4.4})
  }
 }
 else if(a.action==='leave'){c.stage='complete';c.receipt=RECEIPT}
 mark(s);return true
}
// Caller must supply a successful execution from the actual tactical core, never a button-press.
export function planExecuted(s,event){
 if(!active(s)||s.colossus.stage!=='trial'||s.colossus.visitId&&s.colossus.index!==2||!near(s.p,ARRAY,142)||
 event?.type!=='plan.executed'||event.source!=='player'||event.applied!==true||event.target!=='colossus.resonator')return false;
 s.colossus.planSeen=true;s.colossus.stage='extract'
 s.events?.push({type:'sound',audioOnly:true,audioKey:'resonator',x:ARRAY.x,y:ARRAY.y,z:43})
 mark(s);return true
}
// Continuous segment vs Minkowski-expanded rectangle. Tangential motion survives contact.
function hit(x,y,dx,dy,b,r){
 const ax=b.x-b.w/2-r,bx=b.x+b.w/2+r,ay=b.y-b.d/2-r,by=b.y+b.d/2+r;
 let lo=-Infinity,hi=Infinity,nx=0,ny=0;
 for(const [a,d,min,max,i] of [[x,dx,ax,bx,0],[y,dy,ay,by,1]]){
  if(Math.abs(d)<1e-10){if(a<=min||a>=max)return;continue}
  const p=(min-a)/d,q=(max-a)/d,l=Math.min(p,q),h=Math.max(p,q);
  if(l>lo){lo=l;nx=i===0?-Math.sign(d):0;ny=i===1?-Math.sign(d):0}hi=Math.min(hi,h)
 }
 if(lo>=-1e-9&&lo<=1&&lo<=hi&&hi>0)return {f:Math.max(0,lo),nx,ny}
}
export function sweep(s,body,previous,r=R){
 if(!active(s))return;
 let x=previous.x,y=previous.y,dx=body.x-x,dy=body.y-y;
 for(let pass=0;pass<4&&(Math.abs(dx)+Math.abs(dy)>1e-8);pass++){
  let first;
  for(const b of sections(s)){
   if(Math.min(previous.z??body.z,body.z)-r>=b.h)continue;
   const h=hit(x,y,dx,dy,b,r);if(h&&(!first||h.f<first.f))first=h
  }
  if(!first){x+=dx;y+=dy;break}
  const {f,nx,ny}=first;
  x+=dx*f+nx*.001;y+=dy*f+ny*.001;
  dx=nx?0:dx*(1-f);dy=ny?0:dy*(1-f);
  if(nx&&body.vx*nx<0)body.vx=0;if(ny&&body.vy*ny<0)body.vy=0
 }
 body.x=x;body.y=y
}
export function crossed(s,previous){
 if(!active(s)||s.colossus.stage!=='approach'||previous.y<CY||s.p.y>=CY)return;
 const t=(CY-previous.y)/(s.p.y-previous.y),x=previous.x+(s.p.x-previous.x)*t;
 let route;
 if(s.colossus.sealOpen&&Math.abs(x)<=101-R+1e-8)route='seam';
 if(x>=319+R-1e-8&&x<=459-R+1e-8)route='service';
 if(route){s.colossus.route=route;s.colossus.stage='archive';mark(s)}
}
// Campaign and sortie are distinct objects; the caller persists the returned bundle atomically.
// A single opaque instance ID isolates branches of the same playthrough; this is game state, not an access token.
// The host MUST generate a new globally unique visit ID per attempt (e.g. crypto.randomUUID)
// and persist the paired anchor and sortie atomically. Legacy rev-5 saves have no
// unique campaign identity; reusing an ID on two anchors defeats this linkage.
const goodId=id=>typeof id==='string'&&/^[a-zA-Z0-9._-]{12,96}$/.test(id);
export function prepareVisit(campaign,id,snapshot,restore){
 if(!goodId(id)||!campaign||campaign.colossusVisit||campaign.tactical?.receipt===RECEIPT||
  campaign.mode!=='play'||campaign.mission?.chapter||!campaign.mission?.orbit||campaign.mission.sector!==2||
  campaign.mission.phase!=='fork'||!campaign.decide)return null;
 const anchor=restore(snapshot(campaign)),sortie=restore(snapshot(campaign));
 if(!begin(sortie))return null;
 anchor.colossusVisit={v:1,id};Object.assign(sortie.colossus,{visitId:id,broken:[],index:0})
 Object.assign(sortie.p,intake,{inv:4});sortie.mission.goal={...gap}
 for(const k of ['salvos','bursts','decoys','comets','fronts','plumes','barrages','links','falls','drops'])sortie[k]=[]
 sortie.notice='';sortie.until=0;sortie.hive.left=0;sortie.hive.rounds=[];sortie.hive.fly=[];sortie.strike=sortie.orbital=null
 sortie.brief={title:'Спящий колосс',body:'Впереди корма древнего крейсера. Пройдите ущелье между скалами или расчистите проход резаком на малой высоте. Справа между уступами сохранилась шина защиты. Слева у самой кормы Ива слышит запись. Красные разряды бьют в отмеченную точку. Уходите с линии удара.'}
 return {anchor,sortie}
}
function linked(campaign,sortie){
 const t=campaign?.colossusVisit;
 return !!(goodId(t?.id)&&t.v===1&&t.id===sortie?.colossus?.visitId&&campaign.mode==='play'&&
  campaign.mission?.orbit&&campaign.mission.sector===2&&campaign.mission.phase==='fork'&&campaign.decide)
}
// Abort consumes only this visit ticket; repeated/foreign closes are rejected. No delivery on abort.
export function abortVisit(campaign,sortie){
 if(!linked(campaign,sortie)||!active(sortie)||!validate(sortie))return false;
 delete campaign.colossusVisit;return true
}
// No profile write in the preparation build. Host supplies its specific grant function, or declines.
// Both receipt writes must be committed with the same campaign snapshot, not a second localStorage key.
export function applyReceipt(campaign,sortie,applyOnce){
 if(!linked(campaign,sortie)||!active(sortie)||!validate(sortie)||sortie.mode!=='play'||
 !Number.isFinite(sortie.p.hp)||sortie.p.hp<=0||sortie.high||sortie.lift>=.18||!sortie.colossus.ark?.arrived||!near(sortie.p,intake,115)||
 sortie.colossus.stage!=='complete'||sortie.colossus.receipt!==RECEIPT||
 !campaign||campaign.tactical?.receipt===RECEIPT||(campaign.tactical!=null&&campaign.tactical.version!==1)||typeof applyOnce!=='function')return false;
 // The adapter gets a private draft; false, exception, missing schema or a different receipt cannot mutate the campaign.
 const draft={tactical:campaign.tactical==null?undefined:structuredClone(campaign.tactical)};
 try{if(applyOnce(draft,RECEIPT)!==true)return false}catch{return false}
 const out=draft.tactical;if(!out||out.version!==1||out.unlocked!==true||out.receipt!==RECEIPT||!Array.isArray(out.upgrades)||!out.upgrades.every(x=>typeof x==='string')||new Set(out.upgrades).size!==out.upgrades.length)return false;
 campaign.tactical=structuredClone(out);delete campaign.colossusVisit;return true
}

export function relay(s){
 const c=s.colossus
 if(!c?.visitId||c.stage!=='trial')return
 const b=beacons[c.index]
 if(near(s.p,b,142))return {...b,id:'key'+c.index,r:38,relayKey:true}
}
export function tune(s,kind,serial){
 const c=s.colossus
 if(!relay(s))return false
 if(c.index===2){
  if(kind==='pulse'){c.primed=serial;c.until=s.t+.42;return true}
  if(kind!=='comet'||!(c.until>s.t)||c.primed+1!==serial)return false
  c.primed=0
  return planExecuted(s,{type:'plan.executed',source:'player',target:'colossus.resonator',applied:true})
 }
 if(kind!==['pulse','comet'][c.index])return false
 c.index++;s.tacticalLab.reserve=8;mark(s);return true
}
export function patrolDeck(s,dt,api){
 const c=s.colossus,p=s.p,t=s.t
 if(!c.visitId||c.stage==='complete')return
 s.mission.goal={...goal(s)}
 rockfall(s,dt,sections(s),api)
 if(!c.deployed){
  c.deployed=true
  for(const [x,y,role] of [[612,2310,1],[-522,1650,2],[389,825,1],[-305,283,3],[245,-283,2],[-245,-634,3]]){
   const hp=role===2?139:93
   api.unit(s,'gun',x,CY+y,{hp,max:hp,r:31,z:49,ancient:role,sentry:true,insulated:role===2,fire:t+2.6,barrier:role===2?t+300:0})
  }
 }
 const pod=c.ark
 if(pod&&!pod.down&&!pod.arrived&&near(p,pod,315)){
  const a=pod.path[pod.i],dist=Math.hypot(a.x-pod.x,a.y-pod.y),k=Math.min(1,dt*67/Math.max(.001,dist))
  pod.x+=(a.x-pod.x)*k;pod.y+=(a.y-pod.y)*k
  if(k===1){pod.i++;pod.arrived=pod.i===pod.path.length;mark(s)}
 }
 for(const a of s.ships){
  if(!a.ancient||a.hp<=0)continue
  if(c.bypass){a.barrier=0;if(a.ancient===1)continue}
  if(a.stun>t){a.paint=null;continue}
  a.dir=Math.atan2(p.y-a.y,p.x-a.x)
  if(a.ancient===3){
   a.x=a.homeX+119*Math.cos(t*1.04+a.id);a.y=a.homeY+51*Math.sin(t*1.75)
  }
  const target=a.ancient===4&&pod&&!pod.down?pod:p
  if(target===pod&&t>a.rocket&&near(a,p,533)&&!occluded(s,a,p)){
   salvo(s,a,'dart',p);a.rocket=t+(c.bypass?14:8.8)
  }
  if(a.paint){
   const q=a.paint
   if(t>=q.until){
    if(occluded(s,a,q)){a.paint=null;a.fire=t+1;continue}
    api.fx(s,'nova',q,'#ff815e',9)
    if(near(p,q,q.r)&&Math.abs(p.z-q.z)<58){
     api.hurt(s,15,{cause:'ancient'})
     if(a.ancient===3)s.nextRack=Math.max(s.nextRack,t+2.3)
    }
    if(q.pod&&!pod.down&&!pod.arrived&&!(pod.grace>t)&&near(pod,q,q.r)&&!near(p,q,64)){
     pod.hp=Math.max(0,pod.hp-23);if(!pod.hp)pod.down=true
    }
    a.paint=null;a.fire=t+2.7
   }
  }else if(t>a.fire&&near(target,a,494)&&!occluded(s,a,target)){
   a.paint={pod:target===pod,x:target.x+(target.vx||0)*.27,y:target.y+(target.vy||0)*.27,z:p.z,r:s.hive.left>0?172:106,until:t+1.48}
  }
 }
}
export function occluded(s,a,b){
 if(!active(s))return false
 return sections(s).some(o=>hit(a.x,a.y,b.x-a.x,b.y-a.y,o,0))
}
