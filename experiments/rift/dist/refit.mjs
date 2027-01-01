import {school} from './specialties.mjs'
import {progress,total,tactics,specialize,refund,undo,swapReason,swap,retoolReason,initProgress} from './progress.mjs'
import {rackRange} from './salvo.mjs'
import {paths,cost,points,canBuy,buy,equip} from './delta.mjs'
import {need} from './wings.mjs'
const order=[0,7,4,5,3,1,2,6]
const visible=(s,j)=>j!==6||s.hive.gift
const keys=[0,1,2,3]
export const available=s=>s.armed?Number(total(s)>=3&&!s.training?.rank&&!retoolReason(s))+order.filter(j=>visible(s,j)&&keys.some(k=>canBuy(s,j,k))).length:0
function telemetry(s,j){
 const a=s.mods[j],has=k=>a.includes(k),extra=s.found.includes(1)?95:0
 return [
 '91 урона  ·  '+((has(0)?700:555)+extra)+' м  /  R '+(has(0)?146:106),
 'Луч  '+(has(0)?254:174)+' м  ·  '+(has(3)?154:77)+' урона/с',
 (has(0)?'2 турели':'1 турель')+'  ·  '+(s.found.includes(0)?'3,5':'7')+' с',
 'Корпус '+s.maxHp+'  ·  Щит '+s.maxShield,
 '43 урона  ·  '+(has(0)?'0,42':'0,84')+' с',
 s.siegeUnlocked?'172 урона  ·  '+((has(0)?1540:1220)+extra)+' м  /  R '+((has(1)?290:208)+(s.mods[0].includes(0)?20:0)):'Соберите опоры у жилы',
 'Рой  '+(15+(has(0)?6:0)+(has(3)?4:0))+' с  ·  Целей '+s.hive.eaten,
 (has(1)?(has(3)?5:3)+' × 67':(has(2)?9:6)+(has(3)?3:0)+' × 26')+'  ·  5,4 с'
 ][j]
}
const combos=[
 [[0,2],[7,2],'Ракета разбивает лёд. Цель оттаивает, соседи в радиусе 155 м получают 34 урона.'],
 [[3,1],[7,0],'Первая обманутая ракета в залпе возвращает 8 щита, если нет помех.'],
 [[4,1],[0,1],'Захват уцелевшей подвижной цели ускоряет заряд «Кометы» на 0,85 с раз в 4 с.']
]
export function workshop(s,panel,button,record,close,back){
 initProgress(s)
 let j=0,k=0,gear=false,scroll=0,confirm='',message=''
 const first=order.find(b=>visible(s,b)&&keys.some(n=>canBuy(s,b,n)))
 if(first!=null){j=first;k=keys.find(n=>canBuy(s,j,n))}
 function commit(text){confirm='';message=text;record();draw()}
 const elem=(root,tag,t,cl)=>{const a=document.createElement(tag);a.className=cl;a.textContent=t;root.append(a);return a}
 const label=(root,t,cl='')=>elem(root,'span',t,cl)
 const box=(root,cl)=>elem(root,'div','',cl)
 const btn=(root,t,fn,cl='')=>button(root,t,fn,cl)
 function select(b){confirm='';j=b;k=keys.find(i=>canBuy(s,j,i))??[0,1,3,3][s.mods[j].length];gear=false;draw()}
 function draw(){
  panel.replaceChildren()
  const top=box(panel,'hangarbar')
  btn(top,'Развитие',()=>{gear=false;draw()},!gear?'active':'')
  btn(top,'Оснащение',()=>{gear=true;draw()},gear===true?'active':'')
  btn(top,'Пилот'+(total(s)>=3&&!s.training.rank?' ↑':''),()=>{gear='pilot';draw()},gear==='pilot'?'active':'')
  if(s.tactical?.unlocked)btn(top,'Тактика',()=>{gear='tactics';draw()},gear==='tactics'?'active':'')
  label(top,'Сплав  '+s.ore+'    /    Очки  '+s.insight,'budget')
  btn(top,'×',close,'exit').setAttribute('aria-label','В полёт')
  if(gear==='tactics')school(s,panel,box,btn,label,commit)
  else if(gear==='pilot')pilot()
  else if(gear)equipment()
  else research()
  const foot=box(panel,'hangarfoot')
  const track=progress(s)
  label(foot,message||(gear==='tactics'?'Выберите один из двух путей. В затишье его можно сменить бесплатно.':track?track+'   ·   За каждый рубеж +1 очко':'Очки дают за аккумуляторы, руины и помощь Иве.'))
  message=''
  btn(foot,back?'К маршруту':'В полёт',back||close)
 }
 function pilot(){
  const grid=box(panel,'pilots')
  const hint=total(s)<3?'Купите три улучшения. Сейчас '+total(s)+'/3.':'Выберите один навык. В затишье его можно сменить бесплатно.'
  label(grid,hint+' За одну машину или пять крыланов вы получаете 1 ед. боевого опыта.','training')
  for(const [i,[name,desc]] of tactics.entries()){
   const active=s.training.rank===i+1,card=box(grid,'career'+(active?' live':''))
   label(card,['Защита','Огонь','Ремонт'][i],'over')
   elem(card,'b',name,'model')
   label(card,desc,'info')
   const block=total(s)<3?'Улучшения '+total(s)+'/3':retoolReason(s)
   const b=btn(card,active?'✓ Выбран':block||'Выбрать',()=>{
    if(specialize(s,i+1))commit('Навык пилота · '+name)
   },'learn')
   b.disabled=!!block||active
  }
 }
 function equipment(){
  const grid=box(panel,'slots')
  const base=box(grid,'frame')
  label(base,'Постоянные системы','over')
  elem(base,'b','Голубая комета','model')
  label(base,'Нажмите «Комета», затем укажите точку удара. В осаде радиус взрыва увеличится.')
  label(base,'Бластер  /  Резак  /  Турель','stat')
  const fits=box(grid,'fittings')
  label(fits,'Сменный узел  /  Выберите одно орудие','over')
  for(const id of [4,7]){
   const fitted=(id===7)===s.rack
   const row=box(fits,'socket'+(fitted?' mounted':''))
   const intro=box(row,'intro')
   elem(intro,'b',id===4?'Рельсовая пушка':'Ракетная кассета','model')
   label(intro,telemetry(s,id),'stat')
   label(intro,id===4?'Пробивает ряд целей на линии огня.':'Делит залп между тремя целями. Дальность '+rackRange(s)+' м.')
   const actions=box(row,'fitActions')
   const locked=s.hive.left||s.hive.stand||s.salvos.some(b=>!b.enemy)
   const fit=btn(actions,fitted?'✓ На борту':locked?'Занято':'Установить',()=>{if(equip(s,id===7)){record();draw()}},fitted?'mounted':'active')
   fit.disabled=!!(fitted||locked)
   btn(actions,'Развитие',()=>select(id))
  }
 }
 function research(){
  const grid=box(panel,'research')
  const list=box(grid,'systems')
  for(const b of order){
   if(!visible(s,b))continue
   const ready=keys.some(n=>canBuy(s,b,n))
   const a=btn(list,paths[b][0],()=>{scroll=list.scrollTop;select(b)},(b===j?'active ':'')+(ready?'possible':''))
   label(a,ready?'+':s.mods[b].length+'/3')
  }
  list.scrollTop=scroll
  const active=list.querySelector('.active')
  if(active){
   const r=active.getBoundingClientRect(),v=list.getBoundingClientRect()
   if(r.top<v.top||r.bottom>v.bottom)list.scrollTop+=r.top-v.top
  }
  const mid=box(grid,'scheme')
  const path=paths[j],own=s.mods[j]
  label(mid,telemetry(s,j),'stat')
  const board=box(mid,'schematic')
  // Only fixed path data. Each fork shows the chosen route even after a reload.
  const svg=box(board,'wires')
  svg.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">'+[1,2].map(n=>'<path vector-effect="non-scaling-stroke" fill="none" stroke-width="2" stroke="'+(own.includes(n)?'#58fbe4':'#437084')+'" d="M50 16V28L'+(n===1?25:75)+' 39V61L50 72V84"/>').join('')+'</svg>'
  const blocked=n=>[1,2].includes(n)&&own.includes(3-n)
  for(const n of keys){
   const ok=canBuy(s,j,n),done=own.includes(n)
   const el=btn(board,path[2*n+1],()=>{scroll=list.scrollTop;confirm='';k=n;draw()},'tech t'+n+(done?' learned':ok?' possible':blocked(n)?' blocked':'')+(n===k?' chosen':''))
   label(el,done?'✓ Изучено':blocked(n)?'Сменить':cost[n]+' спл.  /  '+points[n]+' очк.')
  }
  const done=own.includes(k),req=need(s,j,k)
  const details=box(grid,'details')
  label(details,['I   /   Основа','II   /   Вариант А','II   /   Вариант Б','III   /   Мастерство'][k],'over')
  elem(details,'b',path[k*2+1],'model').classList.add(done?'owned':'candidate')
  label(details,j===3&&k===3&&s.spent?'Перезапуск уже сработал. Ещё один в этом вылете недоступен.':path[k*2+2],'info')
  let reason=done?'Уже изучено':blocked(k)?'Выбрана другая ветвь':req||(!own.length&&k?'Сначала изучите «'+path[1]+'»':k===3&&own.length<2?'Нужна специализация':s.insight<points[k]?'Нужно ещё очков · '+(points[k]-s.insight):s.ore<cost[k]?'Нужно ещё сплава · '+(cost[k]-s.ore):'')
  const alt=k===2?1:2
  label(details,[1,2].includes(k)&&!done?(blocked(k)?'Вместо «'+path[alt*2+1]+'». Уровень сохранится.':'В затишье можно сменить вариант бесплатно.'):j===7&&!s.rack?'Ракеты ставятся в «Оснащении».':j===4&&s.rack?'Рельса снята с корабля.':'','caution')
  const rec=refund(s,j),last=own.at(-1),key=j+'-'+k
  if(done&&rec&&last===k){
   const b=btn(details,rec.reason||(confirm===key?'Подтвердить возврат':'Вернуть '+rec.ore+' спл. и '+rec.xp+' очк.'),()=>{
    if(confirm!==key){confirm=key;draw();return}
    if(undo(s,j))commit('Снято улучшение «'+path[2*k+1]+'»')
   },'refund')
   b.disabled=!!rec.reason
  }
  if(done&&last!==k&&rec)label(details,'Сначала снимите «'+path[last*2+1]+'».','stepHint')
  if(done&&!rec)label(details,'Получено в начале вылета или до версии 0.9.7. Возврат недоступен.','stepHint')
  if(!done){
   const replacing=blocked(k),stop=replacing?swapReason(s,j,k):reason
   const act=btn(details,stop||(replacing?'Сменить бесплатно':'Изучить за '+cost[k]+' спл. и '+points[k]+' очк.'),()=>{
    if(replacing?swap(s,j,k):buy(s,j,k)){
     scroll=list.scrollTop
     commit('Установлено · '+path[2*k+1]+(total(s)===3&&!s.training.rank?'   /   Выберите навык пилота':''))
    }
   },'learn')
   act.disabled=replacing?!!stop:!canBuy(s,j,k)
  }
  for(const [a,b,t] of combos){
   const match=([x,y])=>j===x&&k===y
   if(!match(a)&&!match(b))continue
   const [x,y]=match(a)?b:a
   const ready=own.includes(k)&&s.mods[x].includes(y)
   const link=btn(details,(ready?'✓ ':'+ ')+paths[x][0]+' · '+paths[x][y*2+1],()=>{
    scroll=0;j=x;k=y;draw()
   },'pair'+(ready?' linked':''))
   label(link,t)
  }
 }
 draw()
}
