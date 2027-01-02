import {limit,skill} from './specialties.mjs'
import {advice,actionLabels,canPlan,targetFor,targetLabel,targets} from './nanotactics.mjs'
const {min,max,hypot,cos,sin,atan2}=Math
const tag=(parent,kind,css,text)=>{
 const n=document.createElement(kind);n.className=css||'';parent.append(n)
 if(text)n.textContent=text
 return n
}
const txt=(n,text)=>{if(n.textContent!==text)n.textContent=text}
const css=`
#tacticalMode{position:relative;min-width:110px;min-height:51px;touch-action:none;color:#b4ffed;border:1px solid #6affdc;background:linear-gradient(115deg,#103e4b var(--s),#0b1729 var(--s));padding:5px 10px}
#tacticalMode b{display:block;font-size:15px}
#tacticalMode small{display:block;font-size:10px;line-height:1.26;letter-spacing:.03em}
#deck.tactical-planning :is(#power,#mission,#toast,#top,#controls,#meter,#focus,#cast,#zoom,#rescue,#responses){visibility:hidden}
#tacticalPanel{position:absolute;inset:0;pointer-events:none;z-index:6;display:flex;flex-direction:column;justify-content:end;align-items:center;padding:0 6px max(6px,env(safe-area-inset-bottom));max-height:none;overflow:visible}
#tacticalPanel[hidden],#tacticalPanel [hidden],#tacticalMarker[hidden]{display:none!important}
#tacticalPanel button{pointer-events:auto;font:700 14px Inter,sans-serif;min-height:47px;min-width:57px;padding:6px 13px;color:#edffff;border-radius:12px;background:#061925f7;border:1px solid #52758a;touch-action:manipulation}
#tacticalPanel .readout{position:absolute;top:8px;display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:center;padding:8px 17px 11px 12px;max-width:92vw;color:#f5fcff;box-shadow:0 2px 16px #04101975;background:#061622ed;overflow:hidden;border-radius:11px;text-align:left}
#tacticalPanel .readout strong{grid-row:1/3;font-size:21px;color:#8effdf;min-width:54px;font-variant-numeric:tabular-nums;padding-right:10px;text-align:center;border-right:1px solid #8cc4cd66}
#tacticalPanel .readout span{font-size:12px;color:#b1d6de}
#tacticalPanel .readout b{font-size:14px}
#tacticalPanel .readout i{position:absolute;height:3px;bottom:0;background:#60fbe2}
#tacticalPanel .row13{display:flex;justify-content:center;max-width:98vw;align-items:center;gap:6px;margin-top:5px}
#tacticalPanel .tacGo{background:linear-gradient(120deg,#abffce,#6fe7e7);color:#001d25;min-width:min(32vw,204px);max-width:40vw;border:0;line-height:1.16}
#tacticalPanel .tacGo small{display:block;font-size:11px;color:#134859;margin-top:2px}
#tacticalPanel .ops{overflow:auto;pointer-events:auto;justify-content:start;padding:2px;max-width:96vw}
#tacticalPanel .ops button{flex:none}
#tacticalPanel .ops button:enabled{color:#ffdc96;border-color:#e4b457}
#tacticalPanel button:disabled{opacity:.55}
#tacticalPanel .orders13{background:#041523ed;color:#ffe1a1;font-size:13px;font-weight:bold;padding:5px 10px;border-radius:8px}
#tacticalMarker{position:absolute;pointer-events:none;transform:translate(-50%,-50%);border:none;box-shadow:none;background:none;width:50px;height:50px}
@media(max-height:350px),(max-width:720px){
 #tacticalPanel .readout{padding:5px 10px 8px;top:4px;gap:2px 7px}
 #tacticalPanel .readout b{font-size:13px}
 #tacticalPanel .readout strong{font-size:17px}
 #tacticalPanel button{font-size:12px;padding:4px 8px;min-height:42px}
 #tacticalPanel .row13{gap:4px;margin-top:3px}
 #tacticalMode{min-width:93px;min-height:43px;padding:4px 7px}
 #tacticalMode b{font-size:13px}
}
`
export class TacticalUI{
 constructor(deck,plan,cb){
  this.deck=deck;this.plan=plan;this.cb=cb
  tag(document.head,'style','',css)
  const hud=document.getElementById('hud')
  const btn=(p,t,f,cl)=>{const a=tag(p,'button',cl,t);a.type='button';a.onclick=f;return a}
  this.mode=btn(document.getElementById('middle'),' ',e=>{if(!e.detail)cb.toggle()})
  this.mode.id='tacticalMode';this.modeText=tag(this.mode,'b');this.note=tag(this.mode,'small')
  this.layer=tag(hud,'canvas');this.layer.style='position:absolute;inset:0;pointer-events:none;z-index:3'
  this.panel=tag(hud,'section');this.panel.id='tacticalPanel'
  this.marker=tag(hud,'div');this.marker.id='tacticalMarker'
  const r=tag(this.panel,'div','readout')
  this.clock=tag(r,'strong');this.title=tag(r,'b');this.info=tag(r,'span');this.time=tag(r,'i')
  this.queue=tag(this.panel,'div','orders13')
  this.ops=tag(this.panel,'div','row13 ops');this.tools={}
  for(const [k,n] of Object.entries(actionLabels))this.tools[k]=btn(this.ops,n,()=>cb.add(k))
  const bar=tag(this.panel,'div','row13')
  this.cancel=btn(bar,'Отмена',cb.cancel)
  this.manual=btn(bar,'Серия',()=>{this.edit=!this.edit;plan.orders.length=0;plan.last='';this.update(plan.bound,this.view)})
  this.undo=btn(bar,'Назад',cb.undo)
  this.go=btn(bar,'',()=>this.edit?cb.commit():cb.quick(),'tacGo')
  this.goTitle=tag(this.go,'b');this.goDesc=tag(this.go,'small')
  this.next=btn(bar,'Цель ›',()=>{plan.last='';cb.cycle()})
  this.mode.addEventListener('pointerdown',e=>this.begin(e,true))
  addEventListener('click',e=>{
   const g=this.guard
   if(g&&performance.now()-g.t<510&&hypot(g.x-e.clientX,g.y-e.clientY)<14){e.preventDefault();e.stopImmediatePropagation();this.guard=null}
  },true)
  addEventListener('pointerdown',()=>this.guard=null,true)
  addEventListener('pointermove',e=>this.move(e),true)
  addEventListener('pointerup',e=>this.end(e),true)
  addEventListener('pointercancel',e=>{if(this.drag?.id===e.pointerId){this.drag=null;this.view.frameLock=false;if(plan.planning)cb.cancel()}},true)
  this.hide()
 }
 begin(e,start=false){
  if(e.button===2){if(this.plan.planning)this.cb.cancel();return}
  if(this.drag||e.button>0)return
  e.stopPropagation();e.preventDefault()
  const x=e.clientX,y=e.clientY
  if(start&&!this.plan.planning)this.cb.toggle()
  if(!this.plan.planning)return
  this.view.frameLock=true
  this.drag={id:e.pointerId,x,y,start,stroke:[],initial:this.plan.selected}
  if(!start)this.move(e)
 }
 move(e){
  const d=this.drag,p=this.plan,s=p.bound,v=this.view
  if(!d||e.pointerId!==d.id||!p.planning)return
  e.preventDefault();e.stopPropagation()
  const x=e.clientX,y=e.clientY,dx=x-d.x,dy=y-d.y,l=v.lens
  const distance=hypot(dx,dy)
  if(d.start&&distance<14){
   d.back=d.moved;d.hit=null;d.point=null
   if(d.back)p.choose(s,d.initial)
   return
  }
  d.moved=true;d.back=false
  const all=targets(s),project=a=>l.screen(a.x,a.y,(a.z??s.p.z)-s.p.z)
  let hit,dd=Infinity
  for(const a of all){
   const [u,w]=project(a),gap=hypot(x-u,y-w)
   if(gap<dd&&gap<max(39,min(69,(a.r||12)*l.scale+15))){dd=gap;hit=a}
  }
  if(d.start&&!hit&&all.length&&!s.hive.left){
   // A thumb can scroll the target list without crossing the screen.
   const i=max(0,all.findIndex(a=>a.id===d.initial))
   const step=Math.round(dx/49)
   hit=all[(i+step%all.length+all.length)%all.length]
  }
  if(hit){
   p.choose(s,hit.id);p.last=''
   if(!d.start&&this.edit&&!d.stroke.includes(hit.id)&&d.stroke.length<limit(s)){
    d.stroke.push(hit.id)
    if(d.stroke.length>1)p.paint(s,d.stroke)
   }
  }
  d.cursor=[x,y];d.point=hit||l.world(x,y);d.hit=hit
 }
 end(e){
  const d=this.drag
  if(!d||d.id!==e.pointerId)return
  this.move(e);this.drag=null;this.view.frameLock=false
  this.guard={x:e.clientX,y:e.clientY,t:performance.now()}
  if(!this.plan.planning||!d.moved)return
  if(d.back){this.cb.cancel();return}
  if(this.plan.bound.hive.left>0){this.cb.quick(d.point);return}
  if(this.edit)return
  if(!d.hit){this.plan.last='Коснитесь врага или нажмите «Атаковать»';return}
  this.cb.quick()
 }
 update(s,v){
  this.view=v
  const p=this.plan,active=p.planning,rush=s?.hive?.left>0
  if(active&&!this.wasActive){this.edit=false;this.drag=null}
  this.wasActive=active
  this.mode.hidden=!canPlan(s)&&!active
  const wait=max(0,(s.planAfter||0)-s.t),reserve=p.charge(s)
  this.mode.disabled=!!(p.executing||wait||reserve<(rush?1.05:.9))
  txt(this.modeText,rush?'Бросок':'Замедлить')
  txt(this.note,wait?'через '+wait.toFixed(1)+' с':reserve<(rush?1.05:.9)?'зарядка':rush?'Проведи путь':'Выбрать цель')
  this.mode.style.setProperty('--s',reserve*12.5+'%')
  this.panel.hidden=this.marker.hidden=this.layer.hidden=!active
  this.deck.classList.toggle('tactical-planning',active)
  if(!active){this.drag=null;v.frameLock=false;return}
  const all=targets(s)
  let a=targetFor(s,p.selected)
  if(!a&&all.length){a=all[0];p.choose(s,a.id)}
  const d=this.drag?.moved?this.drag:null
  this.manual.hidden=rush;this.undo.hidden=this.ops.hidden=this.queue.hidden=!this.edit
  this.next.hidden=rush||all.length<2
  txt(this.manual,this.edit?'Авто':'Серия')
  const keys=this.edit?[]:p.quickKeys(s,a)
  const free=max(0,reserve-.45*(this.edit?p.orders.length:keys.length))
  const seconds=free+(p.grace||0)
  txt(this.clock,seconds.toFixed(1).replace('.',','))
  this.clock.style.color=seconds<1.6?'#ff966b':'#8effdf'
  this.time.style.width=min(100,seconds*10.36)+'%'
  const title=this.edit?'Проведите по врагам или выберите оружие':rush?'Укажите точку за строем противника':d?.back?'Отпустите для отмены':d?.hit?'Отпустите для атаки':'Коснитесь врага или нажмите «Атаковать»'
  txt(this.title,title)
  txt(this.info,p.last||(rush?'Рой пройдёт сквозь все цели на пути':a?targetLabel(a)+' · '+Math.round(hypot(a.x-s.p.x,a.y-s.p.y))+' м  /  '+advice(s,a):'Целей поблизости нет · отмените замедление'))
  const ready=!!a&&(rush||keys.length>0)
  this.go.disabled=this.edit?!p.orders.length||reserve+.000001<.45*p.orders.length:!ready
  txt(this.goTitle,this.edit?'Исполнить':rush?'Бросок Роя':a?.threat?'Отразить':!a?'Нет цели':!ready?(a.port?({nano:'Нужен Рой',cut:'Нужен резак'}[a.method]||'Смените оружие'):'Нет выстрела'):'Атаковать')
  this.goDesc.hidden=this.edit||rush||!keys.length||!!a?.threat
  txt(this.goDesc,keys.map(k=>actionLabels[k]).join(' → '))
  if(this.edit){
   this.undo.disabled=!p.orders.length
   txt(this.queue,p.orders.length?p.orders.map((o,i)=>(i+1)+' · '+actionLabels[o.kind]).join('   →   '):'Мест в серии · '+limit(s))
   for(const [k,b] of Object.entries(this.tools)){
    b.hidden=k==='swarm'?!skill(s,'flight'):['catch','dodge'].includes(k)?!skill(s,k):k==='rail'?s.rack||!!a?.relayKey:k==='rack'&&!s.rack
    b.disabled=!p.canAdd(s,k)
   }
  }
  this.draw(s,v,a,all,d,rush)
 }
 draw(s,v,a,all,drag,rush){
  const cv=this.layer,p=this.plan,l=v.lens,w=v.w,h=v.h
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const c=cv.getContext('2d')
  const xy=o=>l.screen(o.x,o.y,(o.z??s.p.z)-s.p.z)
  const [x0,y0]=xy(s.p),target=rush&&drag?drag.point:a
  c.clearRect(0,0,w,h)
  const shade=c.createRadialGradient(x0,y0,24,x0,y0,w*.63)
  shade.addColorStop(0,'#05172819');shade.addColorStop(1,'#020917a6')
  c.fillStyle=shade;c.fillRect(0,0,w,h)
  const line=(x,y,u,z,col,size)=>{c.strokeStyle=col;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(u,z);c.stroke()}
  const route=(o,end,color)=>{
   const [x,y]=xy(o),[u,z]=xy(end),dx=u-x,dy=z-y,n=hypot(dx,dy)||1
   const head=atan2(dy,dx)
   c.save();c.translate(x,y);c.rotate(head)
   if(rush){
    c.fillStyle='#57ffdb35';c.fillRect(0,-21,n,42)
    for(const j of [-21,21])line(0,j,n,j,'#6cffdd88',1)
   }
   for(let j=25+(performance.now()*.037)%34;j<n-23;j+=34){
    line(j-5,-4,j,0,color,1.8);line(j-5,4,j,0,color,1.8)
   }
   c.restore()
  }
  if(target){
   const [u,y]=xy(target)
   this.marker.style.left=u+'px';this.marker.style.top=y+'px'
   if(!p.orders.length)route(s.p,target,'#a1fff1')
  }else this.marker.hidden=true
  for(const o of p.orders){
   const b=targetFor(s,o.targetId);if(b)route(s.p,b,'#ffd174')
  }
  const visible=all.slice(0,16)
  if(a&&!visible.some(o=>o.id===a.id))visible.push(a)
  for(const b of visible){
   const [x,y]=xy(b),on=b.id===a?.id,r=on?max(21,min(45,(b.r||0)*l.scale+6)):12
   const paint=b.threat?'#ff906c':on?'#ffe191':'#7efcff'
   if(b.threat){
    c.setLineDash([6,5]);line(x,y,x0,y0,'#ff856f',1.8);c.setLineDash([])
   }
   if((on||b.threat)&&hypot(b.vx||0,b.vy||0)>12){
    const [u,z]=xy({...b,x:b.x+b.vx*.48,y:b.y+b.vy*.48})
    c.setLineDash([4,4]);line(x,y,u,z,paint,1.6);c.setLineDash([])
    c.fillStyle=paint;c.fillRect(u-2,z-2,4,4)
   }
   if(x<8||x>w-8||y<8||y>h-8){
    if(on){const u=max(16,min(w-16,x)),z=max(73,min(h-72,y));c.save();c.translate(u,z);c.rotate(atan2(y-y0,x-x0));c.fillStyle=paint;c.beginPath();c.moveTo(11,0);c.lineTo(-8,-7);c.lineTo(-8,7);c.fill();c.restore()}
    continue
   }
   for(let j=0;j<4;j++){
    const dx=j%2?1:-1,dy=j>1?1:-1
    line(x+dx*r,y+dy*r,x+dx*r*.46,y+dy*r,paint,on?2.7:1.45)
    line(x+dx*r,y+dy*r,x+dx*r,y+dy*r*.46,paint,on?2.7:1.45)
   }
   const marks=p.orders.flatMap((o,i)=>o.targetId===b.id?[i+1]:[])
   if(on||marks.length){
    const tag=marks.length?marks.join(' · '):targetLabel(b)
    c.font='bold 12px sans-serif';c.textAlign='center'
    const len=c.measureText(tag).width+18,xx=max(len/2,min(w-len/2,x)),yy=y-r<83?y+r+15:y-r-15
    c.fillStyle=paint;c.beginPath();c.roundRect(xx-len/2,yy-11,len,21,6);c.fill()
    c.fillStyle='#071825';c.fillText(tag,xx,yy+4)
   }
  }
 }
 hide(){this.wasActive=false;this.drag=null;this.mode.hidden=this.marker.hidden=this.panel.hidden=this.layer.hidden=true;this.deck.classList.remove('tactical-planning')}
}
