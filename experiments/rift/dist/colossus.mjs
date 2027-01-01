// Optional Delta mission; no browser APIs, mutable geometry caches or changes to rev-5 saves without the opt-in.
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
const closed=hull,open=Object.freeze(hull.filter(x=>x.id!=='panel'));
export const sections=s=>s?.colossus?.sealOpen===true?open:closed;
const before=(s)=>s?.mission?.chapter==='colossus-v1'&&s?.colossus?.v===1&&phases.includes(s.colossus.stage);
export const active=before;
export const trialAllowed=s=>active(s)&&['trial','extract'].includes(s.colossus.stage);
export function goal(s){const c=s.colossus;return c.stage==='complete'||c.stage==='extract'?ENTRY:c.stage==='trial'?ARRAY:CORE}
export function line(s){
 const c=s.colossus;
 return ({approach:c.sealOpen?'Шов разобран. За проёмом находится зал памяти.':'За швом находится зал памяти. Можно разобрать шов или облететь его справа.',
 archive:'В зале памяти откликнулся вычислитель. Подлетите к нему.',
 trial:c.visitId?'Ядро открыло резонатор. Подтвердите задуманный план у его излучателя.':'Вычислитель пробуждён. Здесь заканчивается пробный участок; испытание резонатора появится в полной миссии.',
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
 if(!p||![p.x,p.y,p.z,p.vx,p.vy,p.r].every(Number.isFinite)||p.r!==R||Math.abs(p.z-height)>1e-6||
    Math.abs(p.x)>557-R||p.y<CY-852+R||p.y>CY+652-R||
    sections(s).some(b=>height-R<b.h&&Math.abs(p.x-b.x)<b.w/2+R-.01&&Math.abs(p.y-b.y)<b.d/2+R-.01))return false;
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
 if(!c.sealOpen&&near(s.p,PANEL,145)&&['approach','archive','trial','extract'].includes(c.stage))
  return {key:'mission',label:s.high||s.lift>=.18?'Снизиться к шву':'Разобрать шов',o:PANEL,action:'breach'};
 if(c.stage==='archive'&&near(s.p,CORE,112))return {key:'mission',label:'Пробудить',o:CORE,action:'wake'};
 if(c.stage==='extract'&&near(s.p,ENTRY,115))return {key:'mission',label:'Вернуться',o:ENTRY,action:'leave'};
}
export function use(s){
 const a=affordance(s);if(!a||s.high||s.lift>=.18)return false;
 const c=s.colossus;
 if(a.action==='breach'){c.sealOpen=true;s.events.push({type:'gate',x:PANEL.x,y:PANEL.y,z:43,count:5,col:'#70d5de'});}
 else if(a.action==='wake')c.stage='trial';
 else if(a.action==='leave'){c.stage='complete';c.receipt=RECEIPT}
 mark(s);return true
}
// Caller must supply a successful execution from the actual tactical core, never a button-press.
export function planExecuted(s,event){
 if(!active(s)||s.colossus.stage!=='trial'||!near(s.p,ARRAY,142)||
 event?.type!=='plan.executed'||event.source!=='player'||event.applied!==true||event.target!=='colossus.resonator')return false;
 s.colossus.planSeen=true;s.colossus.stage='extract';mark(s);return true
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
 anchor.colossusVisit={v:1,id};sortie.colossus.visitId=id;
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
 !Number.isFinite(sortie.p.hp)||sortie.p.hp<=0||sortie.high||sortie.lift>=.18||!near(sortie.p,ENTRY,115)||
 sortie.colossus.stage!=='complete'||sortie.colossus.receipt!==RECEIPT||
 !campaign||campaign.tactical?.receipt===RECEIPT||(campaign.tactical!=null&&campaign.tactical.version!==1)||typeof applyOnce!=='function')return false;
 // The adapter gets a private draft; false, exception, missing schema or a different receipt cannot mutate the campaign.
 const draft={tactical:campaign.tactical==null?undefined:structuredClone(campaign.tactical)};
 try{if(applyOnce(draft,RECEIPT)!==true)return false}catch{return false}
 const out=draft.tactical;if(!out||out.version!==1||out.unlocked!==true||out.receipt!==RECEIPT||!Array.isArray(out.upgrades)||!out.upgrades.every(x=>typeof x==='string')||new Set(out.upgrades).size!==out.upgrades.length)return false;
 campaign.tactical=structuredClone(out);delete campaign.colossusVisit;return true
}

