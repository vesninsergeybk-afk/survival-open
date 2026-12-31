// Named sector contract: legacy stage is only a compatibility adapter.
// The current four-sector prototype deliberately bridges Shipyard to the old Ring;
// Caravan and the full shipyard tasks are a subsequent increment.
const map={belt:{stage:0,skin:0,index:1,exit:'route'},signal:{stage:1,skin:1,index:2,exit:'shipyardTransit'},shipyard:{stage:1,skin:1,index:3,exit:'kit'},ring:{stage:2,skin:2,index:4,exit:'won'}}
export const chapterStart=()=>({version:1,sector:'belt',skin:0,entry:null,access:null,repair:false,fragments:[]})
export const sector=s=>s.chapter&&map[s.chapter.sector]
export const isShipyard=s=>s.chapter?.sector==='shipyard'
export const routeExit=s=>sector(s)?.exit
export const chapterIndex=s=>sector(s)?.index
export function validChapter(s){
 if(s.chapter===undefined)return true
 const c=s.chapter,q=c&&map[c.sector]
 if(!q||c.version!==1||q.stage!==s.stage||!Number.isInteger(c.skin)||c.skin!==q.skin||typeof c.repair!=='boolean'||
    !Array.isArray(c.fragments)||c.fragments.length>2||new Set(c.fragments).size!==c.fragments.length||
    !c.fragments.every(k=>k==='A'||k==='B')||s.seams!==c.fragments.length)return false
 if(c.sector==='belt')return s.route===''&&c.entry===null&&c.access===null&&!c.repair
 if(!['rescue','jam','ghost'].includes(s.route)||s.route==='ghost'&&s.seams<2||c.entry!=={rescue:'tow',jam:'brace',ghost:'service'}[s.route])return false
 if(c.sector!=='ring')return c.access===null&&!c.repair
 return c.access===c.entry&&(c.entry==='tow'||!c.repair)
}
export function nextChapter(s,route){
 if(!sector(s))return {}
 if(s.mode!==routeExit(s))throw Error('sector not completed')
 if(s.chapter.sector!=='belt'&&route!==s.route)throw Error('route cannot change')
 const c=s.chapter,next={belt:'signal',signal:'shipyard',shipyard:'ring'}[c.sector]
 if(!next)throw Error('no following sector')
 const n={...c,fragments:[...c.fragments],sector:next,skin:map[next].skin}
 if(next==='signal'){
  if(!['rescue','jam','ghost'].includes(route)||route==='ghost'&&(s.seams<2||s.chapter.fragments.length!==2))throw Error('route unavailable')
  n.entry={rescue:'tow',jam:'brace',ghost:'service'}[route]
 }
 if(next==='ring'){
  if(!s.yard?.open)throw Error('dock not open')
  n.access=c.entry;n.repair=!!s.yard.repair
 }
 return {chapter:n,stage:map[next].stage}
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function serviceGap(s){
 return {x:180*Math.sin(s.t*.88),y:-270,r:65,label:'Окно шлюза'}
}
export function setupShipyard(s){
 const entry=s.chapter.entry
 s.wx=950;s.wy=820;s.p.x=0;s.p.y=430;s.home={x:0,y:-550};s.rocks=[];s.ships=[]
 s.nextRock=Infinity;s.beastAt=Infinity;s.timer=Infinity
 s.yard={entry,progress:0,open:false,repair:false,lastY:s.p.y,tow:{x:-440,y:-35,r:70},brace:{x:425,y:-85,r:29,kind:'shipyardBrace',deposit:true,gold:false,idx:2,a:1,spin:0},lock:{x:0,y:-270}}
 if(entry==='brace')s.rocks.push(s.yard.brace)
}
// A cutter may release the brace; weapons cannot accidentally lock the route.
export function releaseBrace(s,r){
 if(!isShipyard(s)||s.yard.entry!=='brace'||r!==s.yard.brace||r.dead)return false
 r.dead=true;s.yard.progress=1;return true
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
 }else if(distance(p,s.exit)<80){
  s.mode=routeExit(s);api.effect(s,'gate',s.exit,'#83ffbd',20)
 }
 y.lastY=p.y
}
