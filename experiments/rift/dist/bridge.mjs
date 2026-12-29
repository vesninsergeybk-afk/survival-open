import {create,estuary,breach,step,context,task,target,dist,count,names,powers,ruins,paths,cost,canBuy,buy,snapshot,restore} from './delta.mjs'
import {busy as inMemory,scene,nano,anchor,omen,sceneText,need,withdraw,iva} from './wings.mjs'
import {DeltaView,loaded,chart} from './delta-view.mjs'
import {start,checkpoint} from './flight.mjs'
import {startSound,event,mix,hush} from './soundscape.mjs'
const $=id=>document.getElementById(id)
const store=(k,v)=>{try{localStorage.setItem('survivor.rift.v1.'+k,v);return true}catch{return false}}
const get=k=>{try{return localStorage.getItem('survivor.rift.v1.'+k)}catch{return null}}
const flight=new URLSearchParams(globalThis.location?.search||'').get('flight')
const clash=flight==='breach',trial=flight==='estuary'
const orbitSlot=clash?'breachOrbit':trial?'estuaryOrbit':'deltaOrbit'
const slot=clash?'breach07':trial?'estuary06':'delta05',touch=matchMedia('(pointer:coarse)').matches
const v=new DeltaView($('flight')),keys=new Set(),holds=new Map(),one={},panel=$('panel')
let s=null,opened='',busy=false,saved=get(slot),lastId=0,clock=0,lag=0,branch=0,joy=null,aim=null,pinch=null
let music=get('deltaMusic')!=='0',sound=get('sound')!=='false',swap=get('leftTools')==='false'
const text=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t}
function header(){
 $('deck').classList.toggle('swap',swap)
 $('new').hidden=!saved
 if(trial){
  text('story','На восточном берегу пульсирует странный свет. Летите к нему и нажмите «Слушать». У этого вылета своё сохранение.')
  text('go','Лететь в залив')
 }
 if(clash){
  text('story','Пожиратель схватил разведчика. Решите, спасать ли его. Затем включите «Рой» и ведите стаю прямо на чудовище. У вылета своё сохранение.')
  text('go','На перехват')
 }
 if(saved){
  try{
   const a=restore(saved)
   text('go',a.mode==='won'?'На орбиту':'Продолжить')
   text('story',clash&&a.entryScene?'Перехват · У вас уже есть Рой и «Комета».':a.mode==='won'?'Старт состоялся. Впереди Внешний пояс.':task(a)+' · Аккумуляторы '+count(a)+'/3')
  }catch{saved=null;$('new').hidden=true}
 }
}
header()
function record(){
 if(s.mode==='lost'||s.ending&&s.mode!=='won')return
 saved=snapshot(s);lastId=s.saveId
 if(!store(slot,saved))tell('Нет доступа к памяти. Прогресс хранится до закрытия страницы.')
}
function tell(t){s.notice=t;s.until=s.t+3.4}
function reset(){
 keys.clear();holds.clear();joy=aim=pinch=null
 $('joy').style.transform='';$('joy').firstElementChild.style.transform=''
 if(s)s.latch=false
 for(const k of Object.keys(one))delete one[k]
 v.aim=null;lag=0
}
function orientation(){
 const need=!!s&&innerHeight>innerWidth&&(touch||innerWidth<740)
 $('rotate').hidden=!need
 if(need){reset();hush()}
}
async function landscape(){
 if(!touch)return
 try{if(!document.fullscreenElement)await $('deck').requestFullscreen()}catch{}
 try{await screen.orientation.lock('landscape')}catch{}
}
function resume(){
 opened='';$('shade').hidden=true;$('hud').inert=false;reset();clock=performance.now()
 if(s)startSound(sound,music)
}
function orbit(){location.href='classic.html#'+(clash||trial?orbitSlot:'orbit')}
function enter(data){
 s=data;lastId=s.saveId;$('menu').hidden=true;$('hud').hidden=false
 v.reset();v.zoom=1.09;v.lens.state=null
 resume();orientation();v.draw(s,0);hud()
}
async function launch(fresh=false){
 if(busy)return
 busy=true;void landscape();startSound(sound,music)
 const btn=$('go');btn.disabled=true;text('go','Загрузка…')
 try{
  if(!await loaded)throw Error('art')
  const data=!fresh&&saved?restore(saved):clash?breach():trial?estuary():create()
  if(data.mode==='won'){orbit();return}
  enter(data)
  if(fresh||!saved)record()
 }catch(err){
  console.error(err);text('story','Не удалось открыть вылет. Обновите страницу или начните сначала.');text('go','Повторить')
 }finally{busy=false;btn.disabled=false}
}
$('go').onclick=()=>launch()
function dialog(kind,title,sub,wide=false){
 reset();hush();opened=kind;$('shade').hidden=false;$('hud').inert=true;panel.classList.toggle('wide',wide)
 panel.replaceChildren()
 const el=(tag,t)=>{const a=document.createElement(tag);a.textContent=t;panel.append(a);return a}
 el('small',sub);el('h2',title)
 if(!['lost','won'].includes(kind))button(panel,'×',resume,'x').setAttribute('aria-label','Закрыть')
 panel.scrollTop=0
 return el
}
function button(root,t,fn,cls=''){
 const a=document.createElement('button');a.textContent=t;a.className=cls;a.onclick=fn;root.append(a);return a
}
function row(){const a=document.createElement('div');a.className='row';panel.append(a);return a}
$('new').onclick=()=>{
 const el=dialog('fresh','Начать заново?','Дельта')
 el('p',clash?'Начать перехват заново? Сохранения основной кампании и залива останутся на месте.':trial?'Заново начнётся только вылет в залив. Основная кампания сохранится.':'Новый вылет заменит контрольную точку Дельты. Прежняя кампания останется в отдельном слоте.')
 const g=row();button(g,'Начать',()=>{resume();launch(true)},'main');button(g,'Отмена',resume)
}
function guide(){
 const el=dialog('guide','Управление','Бортовой справочник')
 el('p',touch?'Ведите пальцем по полю, чтобы лететь. Другим пальцем удерживайте кнопку оружия. Потяните её в сторону цели, чтобы выбрать направление. Без отклонения орудие само наводится.':'WASD или стрелки — полёт. Удерживайте левую кнопку мыши или пробел для стрельбы. Курсор задаёт направление. Клавиша F меняет оружие. Рывок — Shift, импульс — Q, турель — T.')
 el('p','У дока нажмите «Запуск», над рудой — «Добыча». Обе команды выполняет E. Автоматика подведёт корабль к причалу. Если вас схватили, удерживайте резак.')
 el('p','После ремонта летите к арсеналу. На карте выберите маршрут. Кнопка «Сплав» открывает мастерскую. Красный круг предупреждает о залпе. Можно уйти из круга, сменить высоту или сбить наводку импульсом.')
 el('p','На высоте можно пройти над перевалами и уйти от наземных пушек. Следите за розовыми метками перехватчиков. Для стыковки и добычи нужно снизиться.')
 el('p','После арсенала нажмите «Осада» или G над сушей. Держите огонь. Чтобы сняться с опор, снова нажмите кнопку или отпустите и отклоните джойстик. После залпа по базе ждите перехватчиков.')
 if(s?.hive?.gift)el('p','«Рой» или V — рассыпаться на части. Ведите стаю прямо на цель, держите огонь для плотной атаки. Ещё одно нажатие собирает корабль. Собранная масса усиливает Рой до конца превращения.')
 el('p','Камера за кормой поворачивает вслед за носом. Вперёд — тяга, в стороны — поворот. C меняет вид, R — высоту. Карта — M, мастерская — U.')
 button(row(),'Понятно',resume,'main')
}
$('guide').onclick=guide
function pause(){
 if(!s||s.mode!=='play')return
 const el=dialog('pause','Пауза','Дельта  /  '+count(s)+' из 3')
 el('p',task(s,touch)+'. Цель — '+target(s).label+' · '+Math.round(dist(s.p,target(s)))+' м.')
 const g=row()
 if(clash)button(g,'Повторить перехват',()=>$('new').onclick())
 button(g,'Продолжить',resume,'main');button(g,'Управление',guide)
 if(['flight','lesson'].includes(s.hive.stage))button(g,'Вернуться в Дельту',()=>{withdraw(s);record();resume()})
 button(g,swap?'Оружие справа':'Оружие слева',()=>{swap=!swap;store('leftTools',String(!swap));header();pause()})
 button(g,sound?'Звук включён':'Звук выключен',()=>{sound=!sound;store('sound',String(sound));startSound(sound,music);pause()})
 button(g,music?'Музыка включена':'Музыка выключена',()=>{music=!music;store('deltaMusic',music?'1':'0');pause()})
 button(g,'В меню',()=>{s=null;resume();$('menu').hidden=false;$('hud').hidden=true;header()})
 el('p','Игра запоминает ремонт, получение снаряжения, покупки и выполнение задач. В меню сохраняется последняя контрольная точка.')
}
$('pause').onclick=pause
function map(){
 if(!s||s.ending||s.entryScene||scene(s.hive)||inMemory(s.hive))return
 const planner=s.armed&&s.carrying<0&&count(s)<3
 const el=dialog('map',planner?'Выберите маршрут':'Карта Дельты','Дельта  /  '+count(s)+' из 3',true)
 const grid=el('div','');grid.className='route'
 const c=document.createElement('canvas');c.width=c.height=608;grid.append(c);chart(c.getContext('2d'),s)
 const a=document.createElement('aside');grid.append(a)
 const info=document.createElement('span');a.append(info)
 const msg=['Сбейте два узла на флангах. Первый удар по реактору нанесите «Кометой».','Крыланы атакуют группами. Маневрируйте и бейте по стае в момент сближения.','У радара включите резак. Ложная команда ненадолго остановит колонну.','Быстрая установка турелей','Увеличенная дальность наведения','Ускоренное восстановление щита','Крылан-спутник']
 const free=planner
 info.textContent=free?msg[s.way]:task(s)
 if(free&&s.way<3){
  const perk=document.createElement('span');perk.className='perk'
  perk.textContent='После доставки '+powers[s.way][0].toLowerCase()+powers[s.way].slice(1);a.append(perk)
 }
 if(free)for(let [i,name] of [...names,...ruins.map(a=>a.label)].entries()){
  const done=i<3?s.delivered[i]:s.found.includes(i-3)
  const b=button(a,(done?'✓ ':'')+name,()=>{s.way=i;s.hive.marked=false;s.hive.manualRoute=true;s.hive.returning=false;map()},s.way===i?'pick':'')
  b.disabled=done
 }
 if(s.armed&&s.hive.found&&!s.hive.won&&s.carrying<0)button(a,s.hive.stage==='battle'?'Разломы':'Сигнал Ивы',()=>{s.hive.marked=true;s.hive.manualRoute=false;s.hive.returning=true;resume()},'pick')
 if(free)button(a,'Мастерская · '+s.ore,upgrade)
 button(a,'В полёт',resume,'main')
 for(let j=0;j<3;j++)if(s.delivered[j]){
  const p=document.createElement('span');p.textContent='✓ '+powers[j];a.append(p)
 }
}
$('map').onclick=map
function upgrade(){
 if(!s||s.ending||s.entryScene||scene(s.hive))return
 if(branch===6&&!s.hive.gift)branch=0
 if(!s.armed){tell('Мастерская откроется в арсенале');return}
 const el=dialog('tree','Мастерская','Сплав  /  '+s.ore+'     ·     Выберите одну из двух специализаций',true)
 const tabs=el('div','');tabs.className='grid'
 paths.slice(0,s.hive.gift?7:6).forEach(([name],i)=>button(tabs,name,()=>{branch=i;upgrade()},i===branch?'pick':''))
 if(branch===6)el('p',(s.hive.memory==='hunt'?'Охота · масса растёт быстрее':'Укрытие · поглощение питает щит')+' · Поглощено '+s.hive.eaten+' · Разломы '+s.hive.seals+'/3')
 const grid=el('div','');grid.className='node'
 for(let k=0;k<4;k++){
  const path=paths[branch],own=s.mods[branch],done=own.includes(k),blocked=(k===1||k===2)&&own.includes(3-k)
  const ready=canBuy(s,branch,k)
  const b=button(grid,'',()=>{if(buy(s,branch,k)){record();upgrade()}},done?'done':ready?'open':'')
  b.disabled=!ready
  const head=document.createElement('strong');head.textContent=path[k*2+1]
  const line=document.createElement('small');line.textContent=done?'✓ Установлено':blocked?'Другая ветвь':need(s,branch,k)||('Сплав · '+cost[k]+(ready?' · установить':''))
  const desc=document.createElement('span');desc.textContent=path[k*2+2]
  b.append(head,line,desc)
 }
}
$('tree').onclick=upgrade
function finish(){
 hush()
 if(s.mode==='lost'){
  const el=dialog('lost','Корабль потерян','Дельта  /  '+count(s)+' из 3')
  el('p',!s.fixed?'Держите курс к доку. Рельса сама подхватит ближайшего шагохода.':'Розовые снаряды летят в верхнем слое. Уходите вниз или меняйте курс, пока противник целится.')
  const g=row();button(g,'От контрольной точки',()=>enter(restore(saved)),'main')
  button(g,'В меню',()=>location.reload())
  return
 }
 const a={...start(731),land:true,campaign:true,stage:-1,p:s.p,kills:s.kills,points:s.kills*40,ore:Math.min(16,s.ore),mined:0,time:s.t,seams:0,mod:-1,seedPod:true,comet:true,ranks:[1,0,2].map(j=>Math.min(2,s.mods[j].length)),xp:0}
 store(orbitSlot,JSON.stringify(checkpoint(a)));record()
 const el=dialog('won','Орбита','Сигнал Дельты потерян')
 el('p','Вы успели. Корабль вышел из атмосферы за '+Math.floor(s.t/60)+' мин '+Math.floor(s.t%60)+' с. Исследовано руин — '+s.found.length+' из 4. Следом доступен прежний Внешний пояс.')
 el('p','Спасено транспортных кораблей — '+(s.survivors||0)+' из 3.')
 if(s.rescued)el('p','07 · Я шёл за тобой от самого дока. Спасибо, что вытащил.')
 button(row(),'Во Внешний пояс',orbit,'main');button(row(),'В меню',()=>location.reload())
}
const cmd={KeyG:'siege',KeyV:'swarm',KeyE:'use',KeyQ:'pulse',KeyR:'height',KeyF:'switch',KeyT:'tower',ShiftLeft:'dash',ShiftRight:'dash'}
const panelKey={KeyM:map,KeyU:upgrade,KeyC:()=>camera(),Escape:pause,Equal:()=>zoom(1.2),Minus:()=>zoom(1/1.2)}
function toggleUse(){if(s){s.latch=!s.latch;if(!context(s))s.latch=false}}
function camera(){v.chase=!v.chase;text('camera',v.chase?'Сверху':'За кормой');reset();tell(v.chase?'Вперёд — тяга. В стороны — поворот.':'Свободный курс')}
function zoom(k){v.zoom=Math.max(.65,Math.min(2.15,v.zoom*k))}
$('camera').onclick=camera;$('plus').onclick=()=>zoom(1.22);$('minus').onclick=()=>zoom(1/1.22)
addEventListener('keydown',e=>{
 if(e.code==='Escape'&&opened&&!['lost','won'].includes(opened)){resume();return}
 if(!s||opened||!$('rotate').hidden)return
 if(e.repeat)return
 if(scene(s.hive)&&e.code!=='Escape'){
  if(e.code==='KeyE'||e.code==='Enter'){one.decision='enter';one.skip=true}
  if(e.code==='KeyX')one.decision='leave'
  return
 }
 if(panelKey[e.code]){e.preventDefault();panelKey[e.code]();return}
 if(cmd[e.code]||e.code==='Space')e.preventDefault()
 if(s.ending&&(e.code==='KeyE'||e.code==='Space')){one.cover=true;return}
 if(e.code==='KeyE'&&s.entryScene){one.rescue=true;return}
 keys.add(e.code);if(e.code==='KeyE')toggleUse();else if(cmd[e.code])one[cmd[e.code]]=true
})
addEventListener('keyup',e=>keys.delete(e.code))
function hold(name,fn){
 const b=$(name)
 b.onpointerdown=e=>{
  if(!s||opened)return
  e.preventDefault();b.setPointerCapture(e.pointerId)
  holds.set(e.pointerId,name);fn(e)
 }
}
hold('fire',e=>{one.fire=true;aim={x:e.clientX,y:e.clientY,id:e.pointerId}})
hold('rescue',()=>{if(s.ending)one.cover=true;else one.rescue=true})
hold('use',toggleUse)
hold('rig',()=>one.siege=true)
hold('cloud',()=>one.swarm=true)
$('enter').onclick=()=>one.decision='enter'
$('leave').onclick=()=>one.decision='leave'
$('skip').onclick=()=>one.skip=true
for(let id of ['boost','pulse','height','tower','switch'])hold(id,()=>one[id==='boost'?'dash':id]=true)
function motion(e){
 if(!joy||joy.id!==e.pointerId)return
 const dx=e.clientX-joy.x,dy=e.clientY-joy.y,r=Math.hypot(dx,dy),k=1/Math.max(r,34)
 joy.dx=dx*k;joy.dy=dy*k
 $('joy').firstElementChild.style.transform='translate('+joy.dx*23+'px,'+joy.dy*23+'px)'
}
function stick(e){
 if(joy||!s||opened)return
 e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId)
 const j=$('joy').getBoundingClientRect()
 joy={x:e.clientX,y:e.clientY,dx:0,dy:0,id:e.pointerId}
 if(e.currentTarget===$('joy')){joy.x=j.left+j.width/2;joy.y=j.top+j.height/2;motion(e)}
 else $('joy').style.transform='translate('+(e.clientX-j.left-j.width/2)+'px,'+(e.clientY-j.top-j.height/2)+'px)'
}
$('joy').onpointerdown=stick
$('flight').onpointerdown=e=>{
 if(!s||opened)return
 if(e.pointerType==='mouse'){
  e.currentTarget.setPointerCapture(e.pointerId);aim={id:e.pointerId,world:true,x:e.clientX,y:e.clientY};one.fire=true;return
 }
 if(joy){
  e.currentTarget.setPointerCapture(e.pointerId)
  pinch={id:e.pointerId,d:Math.hypot(e.clientX-joy.x,e.clientY-joy.y),z:v.zoom};return
 }
 stick(e)
}
addEventListener('pointermove',e=>{
 if(pinch&&joy&&pinch.id===e.pointerId)v.zoom=Math.max(.65,Math.min(2.15,pinch.z*Math.hypot(e.clientX-joy.x,e.clientY-joy.y)/Math.max(30,pinch.d)))
 if(aim?.id===e.pointerId){
  if(aim.world){aim.x=e.clientX;aim.y=e.clientY}
  else {aim.dx=e.clientX-aim.x;aim.dy=e.clientY-aim.y}
 }
 motion(e)
})
function end(e){
 holds.delete(e.pointerId)
 if(joy?.id===e.pointerId){joy=pinch=null;$('joy').style.transform='';$('joy').firstElementChild.style.transform=''}
 if(aim?.id===e.pointerId){
  if(e.type==='pointercancel')one.fire=false
  else if(one.fire)one.releaseAngle=aimAngle()
  aim=null
 }
}
addEventListener('pointerup',end);addEventListener('pointercancel',e=>{if(holds.get(e.pointerId)==='use')s.latch=false;end(e)})
addEventListener('wheel',e=>{if(s&&!opened)zoom(e.deltaY<0?1.13:1/1.13)})
function aimAngle(){
 if(!aim)return
 if(aim.world){const o=v.lens.world(aim.x,aim.y);return Math.atan2(o.y-s.p.y,o.x-s.p.x)}
 const {dx,dy}=aim
 if(Math.hypot(dx,dy)>13){const q=v.lens.input(dx,dy);return Math.atan2(q[1],q[0])}
}
function input(){
 const down=(...k)=>Number(k.some(a=>keys.has(a)))
 let x=joy?.dx??down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
 let y=joy?.dy??down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
 const chase=v.chase&&!anchor(s.hive)&&!inMemory(s.hive)
 const reverse=chase&&y>.48
 if(chase){
  const u=s.p.dir+x*.313,k=Math.min(1,Math.hypot(x,y))*(y>.48?-1:1)
  if(y>.48){x=k*Math.cos(s.p.dir);y=k*Math.sin(s.p.dir)}
  else{x=k*Math.cos(u);y=k*Math.sin(u)}
 }
 const angle=aimAngle()??one.releaseAngle
 v.aim=angle
 const i={x,y,reverse,...one,fire:!!(aim||one.fire||down('Space')),aim:angle,use:!!(down('KeyE')||[...holds.values()].includes('use'))}
 for(const k of Object.keys(one))delete one[k]
 return i
}
function hud(){
 const h=s.hive,film=scene(h),other=h.stage==='flight'||h.stage==='lesson',swarm=nano(h)
 const p=s.p,t=s.t,ctx=context(s),cinema=s.entryScene||s.ending||film
 $('voice').hidden=!film
 $('mission').hidden=film
 if(film){
  text('words',sceneText(s));text('speaker',h.stage==='gift'&&t-h.since>=5.8?'Бортовой журнал':'Ива')
  $('enter').hidden=$('leave').hidden=h.stage!=='meet'
  $('skip').hidden=h.stage!=='gift'
 }
 $('rig').hidden=!s.armed||h.stage==='flight'||swarm
 $('rig').classList.toggle('on',!!h.rig)
 text('rig',h.rig?'Взлететь':'Осада')
 $('cloud').hidden=!h.gift;$('cloud').classList.toggle('on',swarm)
 text('cloud',swarm?'Сборка':h.cool>0?'Рой '+Math.ceil(h.cool):'Рой')
 $('meter').hidden=!swarm
 if(swarm){
  text('nanoLabel','Рой · '+h.left.toFixed(1)+' с  ×'+(1+h.mass*.036).toFixed(1))
  $('nanoBar').style.width=100*h.left/h.duration+'%'
 }
 $('use').hidden=other||swarm
 $('fire').hidden=h.stage==='flight'
 $('camera').hidden=other||!!h.rig
 $('zoom').hidden=film
 $('controls').hidden=$('power').hidden=!!cinema
 $('tree').hidden=!s.armed||!!cinema;$('map').hidden=!!cinema||other
 $('tower').hidden=$('switch').hidden=!s.armed||other||swarm||h.rig
 $('boost').hidden=$('height').hidden=!s.fixed
 $('pulse').hidden=other||!s.fixed
 text('goal',task(s,touch))
 text('phase',other?'Память Ивы':h.stage==='battle'&&h.marked?'Прорыв · '+h.seals+'/3':s.entryScene?'Перехват':s.ending?'Дельта · Эвакуация':!s.fixed?'Авария · Двигатель':!s.armed?'Док в сети':'Аккумуляторы · '+count(s)+'/3')
 text('hp',Math.ceil(Math.max(0,p.hp))+' / '+s.maxHp)
 text('level',h.rig?'Опоры':s.high?'134 м':'43 м')
 $('hpBar').style.width=100*Math.max(0,p.hp)/s.maxHp+'%';$('shBar').style.width=100*p.shield/s.maxShield+'%'
 text('tree','Сплав '+s.ore)
 $('tree').classList.toggle('available',paths.some((_,j)=>[0,1,2,3].some(k=>canBuy(s,j,k))))
 text('fire',swarm?'Сжать':h.rig?h.primed?'Наводка':'Залп':s.weapon==='comet'?'Комета':'Рельса');$('fire').classList.toggle('on',!!aim||keys.has('Space'))
 $('fire').style.backgroundImage='conic-gradient(#020d24a8 '+Math.max(0,(h.rig?h.volley:s.nextFire)-t)/(h.rig?s.mods[5].includes(2)?1.25:2.1:s.weapon==='comet'?1.42:.74)*360+'deg,transparent 0)'
 text('height',s.high?'↓ Ниже':'↑ Выше')
 text('use',ctx?.label||'Резак');$('use').classList.toggle('ready',!!ctx)
 for(const [id,title,at] of [['boost','Рывок',s.dashAt],['pulse','Импульс',s.pulseAt],['tower','Турель',s.towerAt]])text(id,t<at?Math.ceil(at-t)+' с':title)
 $('rescue').hidden=!s.evac?.open&&!(s.entryScene>1.3&&s.entryScene<6.4&&!s.rescued)
 if(!$('rescue').hidden)text('rescue',s.ending?((touch?'':'Пробел · ')+'«Комета» · Прикрыть  '+(3.42-s.evac.age).toFixed(1)+' с'):(touch?'':'E · ')+'Спасти пилота · отдать щит на 17 с')
 text('cast',film?'':s.evac?(s.evac.help?'07 · Этот на мне!':'Спасено транспортов · '+(s.survivors||0)+'/3'):s.entryScene?(s.rescued?'07 · Я прикрою!':s.entryScene<6.4?'07 · Кто-нибудь, снимите эту тварь!':''):s.strike?'Залп через '+Math.max(0,s.strike.until-t).toFixed(1)+' с · '+(s.delivered[2]&&s.pulseAt<=t?'Импульс вернёт удар':'Смените высоту или курс'):omen(s)||(s.transmit>t?s.radio:s.suppressed>t?'Помехи · Щит не заряжается':''))
 text('toast',film||s.entryScene||s.evac?'':s.operation&&s.progress?'Выполняется · '+Math.floor(100*s.progress)+'%':s.grip?(s.hive.gift&&!s.hive.cool&&s.carrying<0?'Рой или резак · ':'Резак · ')+s.grip.toFixed(1)+' с':ctx&&!s.ending&&!s.entryScene?('Нажмите '+(touch?'«'+ctx.label+'»':'E · '+ctx.label)):s.until>t?s.notice:t<7?(touch?(swap?'Курс слева · Огонь справа':'Курс справа · Огонь слева'):'WASD · курс    Пробел · огонь    E · действие'):'')
}
function loop(now){
 requestAnimationFrame(loop)
 let dt=Math.min(.13,(now-clock)/1000);clock=now
 if(opened||!s||!$('rotate').hidden||dt<0)return
 lag+=dt
 while(lag>=1/60&&s.mode==='play'){
  const planner=!s.armed,wasFilm=scene(s.hive)
  step(s,input());lag-=1/60
  if(wasFilm!==scene(s.hive))reset()
  if(s.saveId!==lastId&&s.mode==='play')record()
  if(planner&&s.armed&&s.mode==='play'){map();break}
 }
 for(const e of s.events){event(e,s,v.lens);if(!['radio','comet','cough','lift','dock','alert','cannon','shield','enemy'].includes(e.type))v.add(e)}
 s.events.length=0;if(!opened)mix(s);v.draw(s,dt);hud()
 if(s.mode!=='play')finish()
}
addEventListener('resize',()=>{orientation();v.resize();if(s)v.draw(s,0)})
addEventListener('blur',()=>{if(s&&!opened)pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&s&&!opened)pause()})
requestAnimationFrame(loop)
