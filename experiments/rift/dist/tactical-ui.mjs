import {limit,skill} from "./specialties.mjs"
import {advice,actionLabels,canPlan,labConfig,targetFor,targetLabel,targets} from './nanotactics.mjs'

const css=`
#tacticalMode{pointer-events:auto;border-color:#78e3ddaa;min-height:44px;background:linear-gradient(145deg,#163d55,#031924);white-space:nowrap}
#tacticalMode[aria-pressed="true"]{background:#1d595f;color:#d8fff8}
#tacticalMode span,#tacticalMode small{display:block;color:inherit;letter-spacing:0;text-transform:none;font-size:inherit}
#tacticalMode small{font-weight:400;font-size:10px;color:#b8dcd9;margin-top:1px;max-width:170px;overflow:hidden;text-overflow:ellipsis}
#tacticalPanel{position:absolute;z-index:5;pointer-events:auto;left:var(--pad);bottom:var(--foot);width:min(250px,calc(100vw - 24px));padding:8px 10px;background:#061b29f2;border:1px solid #79e4d7a8;border-radius:10px;color:#e0fff8;text-align:center;box-shadow:0 6px 24px #0008;font-size:12px;line-height:1.3}
#tacticalPanel.right{left:auto;right:var(--pad)}
#tacticalPanel .tacActions{display:flex;align-items:center;justify-content:center;gap:5px;margin-top:4px}
#tacticalPanel .tacTarget{width:100%;margin-top:4px}
#tacticalPanel button{pointer-events:auto;min-height:44px;padding:0 7px;flex:1;white-space:nowrap}
#tacticalPanel .tacTarget{min-height:44px;color:#e1fff6;border-color:#82edcf7a;white-space:normal}
#tacticalPanel .tacQueue{min-height:16px;margin-top:4px;color:#ffdc88;overflow-wrap:anywhere}
#tacticalPanel .tacStatus{min-height:14px;color:#bdd2da;font-size:11px}
#tacticalPanel .tacGo{background:#22635d;color:#ddfff5;border-color:#89f1d0}
#tacticalMarker{position:absolute;z-index:3;pointer-events:none;transform:translate(-50%,-50%);height:32px;width:32px;border:2px solid #8ffff0;border-radius:50%;box-shadow:0 0 7px #65e9db;display:grid;place-items:center}
#tacticalMarker span{position:absolute;bottom:calc(100% + 4px);color:#e8fff9;background:#061c29d9;padding:2px 6px;border-radius:5px;white-space:nowrap;font-size:11px;font-weight:700}
#tacticalMarker.suppressed{border-color:#ffda8b;box-shadow:0 0 8px #f4ba62}
#deck.tactical-planning #arms,#deck.tactical-planning #move,#deck.tactical-planning #zoom,#deck.tactical-planning #toast{visibility:hidden}
#deck.tactical-planning #middle{display:none}
@media (max-height:380px){#tacticalPanel{padding:5px 8px}#tacticalPanel .tacActions{margin-top:3px}#tacticalPanel .tacStatus{min-height:12px}}
@media (max-width:680px) and (orientation:landscape){#tacticalMode{font-size:11px;padding:0 7px}#tacticalMode small{max-width:103px}#tacticalPanel{width:216px}#tacticalPanel button{font-size:11px;padding:0 5px}}
`
const set=(a,t)=>{if(a.textContent!==t)a.textContent=t}
const el=(tag,cls,t)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(t)set(a,t);return a}
export class TacticalUI{
 constructor(deck,plan,callbacks){
  this.deck=deck;this.plan=plan;this.cb=callbacks;this.last=null;this.noteUntil=0;this.wasActive=false;this.lastSelected=null
  const style=el('style');style.textContent=css;document.head.append(style)
  const button=(root,txt,fn,cls='')=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;root.append(b);return b}
  this.mode=button(document.getElementById('middle'),'Нанотактика',callbacks.toggle);this.mode.id='tacticalMode';this.mode.hidden=true;this.mode.title='Нанотактика · Z'
  this.mode.setAttribute('aria-controls','tacticalPanel');this.mode.setAttribute('aria-pressed','false')
  this.modeText=el('span');this.modeNote=el('small');this.mode.replaceChildren(this.modeText,this.modeNote)
  const hud=document.getElementById('hud')
  this.panel=el('section');this.panel.id='tacticalPanel';this.panel.hidden=true;this.panel.setAttribute('role','region');this.panel.setAttribute('aria-label','План действий');hud.append(this.panel)
  this.title=el('div','','Выберите цель на поле или кнопкой');this.panel.append(this.title)
  this.target=button(this.panel,'Следующая цель',callbacks.cycle,'tacTarget');this.target.setAttribute('aria-label','Выбрать следующую цель')
  const actions=el('div','tacActions');this.panel.append(actions);this.actions={}
  for(const [kind,label] of Object.entries(actionLabels))this.actions[kind]=button(actions,label,()=>callbacks.add(kind))
  this.status=el('div','tacStatus');this.status.setAttribute('role','status');this.panel.append(this.status)
  this.queue=el('div','tacQueue');this.panel.append(this.queue)
  const finish=el('div','tacActions');this.panel.append(finish)
  this.go=button(finish,'Исполнить',callbacks.commit,'tacGo');this.undo=button(finish,'↶',callbacks.undo);this.undo.title='Убрать последнюю команду';this.cancel=button(finish,'Отмена',callbacks.cancel)
  this.marker=el('div');this.marker.id='tacticalMarker';this.marker.hidden=true;this.marker.setAttribute('aria-hidden','true');this.markLabel=el('span');this.marker.append(this.markLabel);hud.append(this.marker)
 }
 pick(s,v,x,y){
  if(!this.plan.planning||!Number.isFinite(x)||!Number.isFinite(y))return false
  let best=null,dd=Infinity
  for(const a of targets(s)){
   const q=v.lens.screen(a.x,a.y,a.z-s.p.z),d=Math.hypot(q[0]-x,q[1]-y)
   if(d<dd&&d<=Math.max(28,a.r*v.lens.scale+12)){best=a;dd=d}
  }
  return best?this.plan.choose(s,best.id):false
 }
 update(s,v){
  const active=this.plan.planning,visible=canPlan(s)
  this.mode.hidden=!visible&&!this.plan.busy;this.panel.hidden=!active;this.deck.classList.toggle('tactical-planning',active)
  this.mode.setAttribute('aria-pressed',String(active));this.mode.setAttribute('aria-expanded',String(active))
  this.mode.disabled=!active&&(this.plan.executing||!visible||s.planAfter>s.t||this.plan.charge(s)<=labConfig.entry)
  set(this.modeText,(this.plan.executing?'Исполняется':'Тактика')+' · '+(s.planAfter>s.t?'…':this.plan.charge(s).toFixed(1)+' с'))
  if(this.last!==this.plan.last){this.last=this.plan.last;this.noteUntil=(s?.t||0)+2.4}
  set(this.modeNote,!active&&this.last&&(s?.t||0)<this.noteUntil?this.last:'')
  if(active){
   set(this.title,'Запас '+this.plan.charge(s).toFixed(1)+' с · Выберите цель')
   if(!this.wasActive)this.target.focus({preventScroll:true})
   const a=targetFor(s,this.plan.selected)
   if(!this.wasActive||this.lastSelected!==this.plan.selected){const x=a?v.lens.screen(a.x,a.y,a.z-s.p.z)[0]:v.w*.7;this.panel.classList.toggle('right',x<v.w/2);this.lastSelected=this.plan.selected}
   set(this.target,a?targetLabel(a)+' · '+Math.round(Math.hypot(a.x-s.p.x,a.y-s.p.y))+' м ›':'Выбрать цель ›')
   for(const [kind,b] of Object.entries(this.actions)){
    b.hidden=kind==='swarm'?!skill(s,'flight'):['catch','dodge'].includes(kind)?!skill(s,kind):kind==='rack'&&!s.rack
    b.disabled=!this.plan.canAdd(s,kind)
   }
   this.undo.disabled=!this.plan.orders.length
   set(this.queue,this.plan.orders.length?'План: '+this.plan.orders.map(o=>actionLabels[o.kind]+'').join(' → '):'Команд в плане · до '+limit(s))
   set(this.status,this.plan.last||(this.plan.orders.length&&a?.relayKey?'Подтвердите готовый план':advice(s,a)))
   this.go.disabled=!this.plan.orders.length||this.plan.charge(s)<labConfig.order*this.plan.orders.length
  }
  if(!active&&this.wasActive&&!this.mode.disabled&&!this.mode.hidden)this.mode.focus({preventScroll:true})
  this.wasActive=active
  if(this.tracks)this.tracks.hidden=!active
  if(active&&v.lens){
   const canvas=this.tracks??=document.createElement('canvas')
   if(!canvas.isConnected){canvas.style='position:absolute;inset:0;pointer-events:none;z-index:1'
   this.marker.before(canvas)}
   if(canvas.width!==v.w||canvas.height!==v.h){canvas.width=v.w;canvas.height=v.h}
   const c=canvas.getContext('2d')
   c.clearRect(0,0,v.w,v.h)
   for(const a of targets(s).slice(0,12)){
    const [x,y]=v.lens.screen(a.x,a.y,a.z-s.p.z),[u,w]=v.lens.screen(a.x+(a.vx||0)*.39,a.y+(a.vy||0)*.39,a.z-s.p.z)
    c.strokeStyle=a.threat?'#ff8b67':'#5ceadc';c.lineWidth=2;c.setLineDash([6,5]);c.beginPath();c.moveTo(x,y);c.lineTo(u,w);c.stroke()
    c.beginPath();c.arc(x,y,18,0,Math.PI*2);c.stroke()
   }
  }
  const effect=this.plan.effect
  const o=active?targetFor(s,this.plan.selected):effect&&s?.t<effect.until?s.ships.find(a=>a.id===effect.id&&a.hp>0):null
  if(!o||!v.lens){this.marker.hidden=true;return}
  const [x,y]=v.lens.screen(o.x,o.y,o.z-s.p.z)
  if(x<12||y<12||x>v.w-12||y>v.h-12){this.marker.hidden=true;return}
  this.marker.hidden=false;this.marker.style.left=x+'px';this.marker.style.top=y+'px'
  const r=Math.max(32,Math.min(86,2*o.r*v.lens.scale+10));this.marker.style.width=r+'px';this.marker.style.height=r+'px'
  const suppressed=!active&&effect&&s.t<effect.until;this.marker.classList.toggle('suppressed',!!suppressed);set(this.markLabel,suppressed?'Подавлен':targetLabel(o))
 }
 hide(){this.wasActive=false;this.mode.hidden=this.panel.hidden=this.marker.hidden=true;this.deck.classList.remove('tactical-planning')}
}
