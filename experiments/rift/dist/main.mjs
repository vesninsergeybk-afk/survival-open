import {start,scene,step,checkpoint,objectiveText,STAGES,KIT,clamp} from './flight.mjs'
import {View,ready} from './view.mjs'
import {sfx,audio,unlock} from './sfx.mjs'
const $=id=>document.getElementById(id)
const paths={
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 loud:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q6 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 pause:'M6 4h4v16H6z M15 4h4v16h-4z',
 stick:'M7 6h10q3 0 4 5l1 6q0 4-4 1l-3-3H9l-3 3q-4 3-4-1l1-6q1-5 4-5z M6 11h4m-2-2v4m7-2v.2m3-2v.2',
 award:'M6 4h12v5a6 6 0 0 1-12 0z M6 6H2q0 6 5 6m11-6h4q0 6-5 6M12 15v5m-4 1h8',
 shield:'M12 2l9 4v5q0 6-9 11Q3 17 3 11V6Z',
 heart:'M3 13h5l3-9 3 16 3-9 2 2h3',
 ore:'M12 2 3 10l9 12 9-12z M3 10h18m-9-8L9 10l3 12 3-12z',
 bolt:'M4 19 11 12 4 5m8 14 7-7-7-7',
 pulse:'M9 9a4 4 0 1 0 6 6 4 4 0 1 0-6-6M6 5a9 9 0 0 0 0 14M18 5a9 9 0 0 1 0 14',
 jam:'M12 13v8M6 21h12M7 3a8 8 0 0 0 0 12m10-12a8 8 0 0 1 0 12M10 7a3 3 0 1 0 4 4 3 3 0 1 0-4-4',
 rescue:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
 wing:'M11 12 2 6l3 10 6 3z M13 12l9-6-3 10-6 3z',
 gun:'M12 18V2m-5 14L3 5m14 11 4-11M8 21h8',
 speed:'M3 18a10 10 0 1 1 18 0M12 15l6-8 M6 13h1m1-5 1 1m3-3v1',
 cross:'M4 4l16 16M20 4 4 20'
}
const icon=n=>'<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon))
const id='survivor.rift.v1.',get=(k,def=null)=>{try{return JSON.parse(localStorage.getItem(id+k))??def}catch{return def}}
function put(k,d){try{if(d===null)localStorage.removeItem(id+k);else localStorage.setItem(id+k,JSON.stringify(d))}catch{}}
let hard=get('hard',false),sound=get('sound',true),save=get('launch'),log=get('log',[]),s=null,overlay='',locked=false
let view=new View($('space')),keys=new Set(),joystick=null,mouse=null,boost=false,pulse=false,lastT=0,lag=0,flashEnd=0
let touch=matchMedia('(pointer:coarse)').matches
const phase=i=>['Внешний пояс',i?.route==='jam'?'Радиотень':'Сигнал бедствия','Кольцо'][i.stage]
const routeName=r=>r==='jam'?'Диверсия':r==='rescue'?'Спасение':'Внешний пояс'
const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
function header(){
 $('sound').innerHTML=icon(sound?'loud':'mute');$('sound').title=sound?'Выключить звук':'Включить звук'
 $('sound').setAttribute('aria-label',$('sound').title);audio(sound)
 $('mode').innerHTML=icon('speed')+(hard?'Ветеран':'Пилот')
 $('mode').title='Сложность';$('mode').setAttribute('aria-label','Сложность. '+(hard?'Ветеран':'Пилот'))
 $('launchText').textContent=save?'Продолжить':'Начать вылет'
 $('fresh').hidden=!save
 $('mode').hidden=!!save
 if(!document.fullscreenEnabled)$('full').hidden=true
}
header()
$('sound').onclick=()=>{unlock();sound=!sound;put('sound',sound);header();sfx('start')}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{$('full').hidden=true}}
function resetInput(){
 keys.clear();boost=false;pulse=false;joystick=null;mouse=null;view.tip=null
 $('stick').style.display='none'
}
function close(){
 overlay='';$('shade').hidden=true;$('dialog').replaceChildren()
 $('stage').querySelectorAll('section#menu,#hud,.tools').forEach(e=>e.inert=false)
 lastT=performance.now();lag=0;resetInput()
}
function menu(){
 close();s=null;view.reset();$('menu').hidden=false;$('hud').hidden=true;$('pause').hidden=true;header()
}
function dialog(kind,tag,title,body,buttons=[],opts=[]){
 resetInput();overlay=kind;$('shade').hidden=false
 $('stage').querySelectorAll('section#menu,#hud,.tools').forEach(e=>e.inert=true)
 const panel=$('dialog')
 panel.innerHTML='<div class="micro">'+tag+'</div><h2 id="heading">'+title+'</h2>'+body
 if(opts.length){
   const group=document.createElement('div');group.className='group';panel.append(group)
   for(let [n,text,desc,fn,active] of opts){
     let b=document.createElement('button');b.className='option'+(active?' active':'')
     b.innerHTML=icon(n)+'<strong>'+text+'</strong><small>'+desc+'</small>'
     b.onclick=()=>{sfx('start');fn()};group.append(b)
   }
 }
 if(buttons.length){
   let row=document.createElement('div');row.className='row'
   for(let [text,fn,main] of buttons){let b=document.createElement('button');b.className=main?'prime':'flat';b.textContent=text;b.onclick=fn;row.append(b)}
   panel.append(row)
 }
 $('shade').scrollTop=0;panel.querySelector('button')?.focus({preventScroll:true})
}
const details=items=>'<div class="details">'+items.map(([a,b])=>'<div><b>'+a+'</b><span>'+b+'</span></div>').join('')+'</div>'
function help(){
 dialog('help','Лётная школа','Управление',details([
 [touch?'Палец':'WASD / стрелки',touch?'Ведите пальцем по полю, как джойстиком.':'Задайте курс клавишами или щелчком по точке. Для непрерывного полёта удерживайте кнопку мыши.'],
 ['Автоогонь','Пушки стреляют по ближайшему врагу. Если цель далеко, подлетите ближе.'],
 [touch?'Рывок':'Пробел','Пройдите сквозь врага, чтобы повредить его и отразить снаряды. Рывок разбивает золотые астероиды.'],
 [touch?'Импульс':'Q','Волна уничтожает снаряды, бьёт по врагам и оглушает малые корабли.'],
 ['Сплав','Собирайте золотые осколки для щита и импульса. При 8 единицах растёт урон, при 18 — скорострельность.'],
 ['Врата','После выполнения цели войдите в зелёное кольцо. Перед прыжком вы восстановите щит и до 35 ед. прочности корпуса.']
 ])+'<div class="hint">Прогресс сохраняется в начале каждого сектора на этом устройстве.</div>',[['Назад',s?pause:close,true]])
}
$('help').onclick=help
$('mode').onclick=()=>dialog('difficulty','Новый вылет','Сложность','',[['Назад',close]],[
 ['wing','Пилот','Обычный бой. Начните здесь, чтобы освоить рывок и импульс.',()=>difficulty(false),!hard],
 ['bolt','Ветеран','Более прочные противники, мощные залпы и дополнительные патрули.',()=>difficulty(true),hard]
])
function difficulty(h){hard=h;put('hard',h);header();close()}
function journal(){
 const rows=log.slice(0,6).map(r=>[r.won?'Прорыв':('Сектор '+(r.stage+1)),routeName(r.route)+' · '+(r.hard?'Ветеран':'Пилот')+' · '+r.pts+' очк. · '+clock(r.time)])
 dialog('log','Бортовой журнал','Вылеты',rows.length?details(rows):'<p>Здесь появятся итоги вылетов и выбранные маршруты.</p>',[['Закрыть',close,true],['Об игре',credits]])
}
function credits(){
 dialog('credits','Выживший · Разлом','Об игре','<p>Экспериментальный эпизод. Версия 0.1.0</p><p>Корабли и астероиды из «Выжившего», модули станции Wenrexa. Облака туманностей — Zuujis, CC0. Новые иллюстрации и спрайты созданы с помощью ИИ.</p><div class="hint"><a target="_blank" rel="noopener" href="license/survivor.txt">Survivor</a> · <a target="_blank" rel="noopener" href="license/zuujis.txt">Zuujis</a> · <a target="_blank" rel="noopener" href="license/inter-OFL.txt">Inter</a> · <a target="_blank" rel="noopener" href="license/oswald-OFL.txt">Oswald</a></div>',[['Назад',journal,true]])
}
$('log').onclick=journal
function pause(){
 if(!s||s.mode!=='play')return
 dialog('pause',phase(s),'Пауза','<p>'+objectiveText(s)+'</p><div class="hint">'+(s.hard?'Ветеран':'Пилот')+' · '+(s.kit>=0?KIT[s.kit][0]:'Плазма')+' · '+s.points+' очк. · '+clock(s.time)+'</div>',[['Продолжить',close,true],['Управление',help],['Начать сектор заново',()=>confirmReset(false)],['В меню',()=>confirmReset(true)]])
}
function confirmReset(exit){
 dialog('reset','Контрольная точка',exit?'Вернуться в меню?':'Повторить сектор?','<p>Прогресс с начала этого сектора будет потерян. Пройденные сектора сохранятся.</p>',[['Остаться',pause,true],[exit?'В меню':'Заново',()=>exit?menu():begin({...save,retries:save.retries+1})]])
}
$('pause').onclick=pause
function flash(t,col,seconds=2){
 $('flash').textContent=t;$('flash').style.color=col;flashEnd=s.t+seconds
}
function begin(data){
 close();save=data;put('launch',data);s=scene(data);view.reset();document.querySelector('.shipmark img').src=s.kit===0?'art/ship_07.webp':'art/ship_04.webp'
 $('hud').hidden=false;$('menu').hidden=true;$('pause').hidden=false
 $('phase').textContent='0'+(s.stage+1)+' / 03  ·  '+phase(s)
 $('flash').textContent='';flashEnd=0;hud();view.draw(s,0);sfx('start')
}
function fresh(){begin(start(Math.floor(Math.random()*2147483646)+1,hard))}
async function launch(){
 if(locked)return
 unlock();locked=true;$('launch').disabled=true
 const delay=setTimeout(()=>$('launchText').textContent='Загрузка…',180)
 try{if(!await ready)throw new Error('art');save?begin(save):fresh()}
 catch(err){dialog('error','Загрузка','Связь прервана','<p>Не все изображения загрузились. Обновите страницу для повторного запуска.</p>',[['Обновить',()=>location.reload(),true]])}
 finally{clearTimeout(delay);locked=false;$('launch').disabled=false}
}
$('launch').onclick=launch
$('fresh').onclick=()=>dialog('fresh','Новый вылет','Начать заново?','<p>Текущая контрольная точка «'+phase(save)+'» будет сброшена. Журнал останется на месте.</p>',[['Отмена',close,true],['Сбросить',()=>{save=null;put('launch',null);menu()}]])
function route(){
 dialog('route','01 / 03   ·   Пояс пройден','Два сигнала','<p>У транспорта «Искра» отказал двигатель. В соседнем секторе перехвачен сигнал «Стража». Энергии хватит на один маршрут.</p>',[],[
 ['rescue','Спасти «Искру»','Прикройте ремонт под огнём. Экипаж поможет чинить ваш корабль в финальном бою.',()=>begin(checkpoint(s,'rescue'))],
 ['jam','Оборвать связь','Разрушьте ретрансляторы. «Страж» потеряет часть брони и не сможет вызвать подкрепление.',()=>begin(checkpoint(s,'jam'))]
 ])
}
function kit(){
 dialog('kit',s.route==='jam'?'Связь оборвана':'«Искра» снова в строю','Выберите модуль','<p>Впереди крейсер «Страж». Перед прыжком можно изменить оснащение.</p>',[],KIT.map(([t,d],i)=>[['gun','wing','bolt'][i],t,d,()=>begin(checkpoint(s,s.route,i))]))
}
function finish(){
 const won=s.mode==='won'
 const record={won,stage:s.stage,route:s.route,hard:s.hard,pts:s.points,time:s.time}
 log=[record,...log].slice(0,12);put('log',log)
 if(won){put('launch',null);save=null}
 const hint=s.hitReason.includes('Луч')?'Как только появится красная полоса, летите поперёк неё.':s.ark?'Двигайтесь по кругу рядом с транспортом. Ремонт не сбрасывается, если вы отлетите.':s.kit===2?'Тараньте цель рывком, чтобы восстановить щит.':'Заходите сбоку. Рывок отражает огонь, а импульс расчищает путь.'
 const msg=won?(s.route==='rescue'?'«Искра» вышла из разлома вслед за вами. Весь экипаж спасён.':'Путь домой свободен. Последний сигнал «Искры» затих за кольцом.'):'Последний удар — '+s.hitReason.toLowerCase()+'. '+hint
 dialog('result',won?'Эпизод завершён':phase(s),won?'Прорыв удался':'Связь потеряна','<p>'+msg+'</p>'+details([['Время',clock(s.time)],['Уничтожено',s.kills],['Счёт',s.points+' очк.'],['Повторы',s.retries]]),
 [won?['Новый вылет',fresh,true]:['Повторить сектор',()=>begin({...save,retries:save.retries+1}),true],['В меню',menu]])
}
function hud(){
 const p=s.p
 const val=(id,t)=>{let a=$(id);if(a.textContent!==String(t))a.textContent=t}
 val('sv',Math.ceil(p.shield));val('hp',Math.ceil(p.hp));val('task',objectiveText(s))
 val('ore',s.ore);val('reward',s.ore<8?'/ 8 · урон':s.ore<18?'/ 18 · темп':'· максимум')
 $('hull').style.transform='scaleX('+p.hp/100+')';$('shield').style.transform='scaleX('+p.shield/45+')'
 const b=s.ships.find(a=>a.type==='boss')
 $('meter').hidden=!(s.ark||b)
 if(b||s.ark){
   $('meter').style.color=b?(s.shielded?'#c596ff':'#ff5164'):'#72ffb6'
   $('progress').style.transform='scaleX('+(b?b.hp/b.max:s.ark.repair)+')'
 }
 for(let [id,v,label,time] of [['boost',1-p.cd/s.dashMax,'Рывок',p.cd.toFixed(1)+' с'],['pulse',p.charge/100,'Импульс',Math.floor(p.charge)+'%']]){
   const btn=$(id);btn.classList.toggle('idle',v<.99999)
   btn.querySelector('i').style.transform='scaleX('+v+')'
   const cap=btn.querySelector('.aname'),t=v>=.99999?label:time
   if(cap.textContent!==t)cap.textContent=t
 }
 let tip=''
 if(s.exit)tip='Врата открыты. Влетите в центр кольца'
 else if(s.stage===0){
   if(s.t<6)tip=touch?'Ведите пальцем для полёта. Огонь автоматический':'WASD или щелчок мышью · Стрельба автоматическая'
   else if(s.t<11)tip=touch?'Рывок отражает огонь и таранит врагов':'Пробел — рывок сквозь врагов и снаряды'
   else if(s.t<16)tip=touch?'Импульс сбивает снаряды вокруг вас':'Q — импульс сбивает снаряды вокруг вас'
   else if(s.t<21)tip='Собирайте сплав для щита и улучшений'
 }else if(s.t<6)tip=s.stage===2?'Уходите с красной линии до выстрела':s.ark?'Оставайтесь внутри зелёного круга':'Сбейте обе антенны, чтобы ослабить крейсер'
 if(s.shielded)tip='Летите вдоль фиолетовых лучей к излучателям'
 val('tip',tip)
 if(s.t>=flashEnd)val('flash','')
}
function escape(){
 if(!overlay){if(s)pause();return}
 if(overlay==='credits')journal()
 else if(['reset','help'].includes(overlay)&&s)pause()
 else if(['pause','help','log','difficulty','fresh'].includes(overlay))close()
}
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)escape();return}
 if(!s||overlay)return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 keys.add(e.code)
 if(!e.repeat){
   if(['Space','ShiftLeft','ShiftRight'].includes(e.code))boost=true
   if(e.code==='KeyQ')pulse=true
   if(/^(Arrow|Key[WASD])/.test(e.code)){mouse=null;view.tip=null}
 }
})
window.addEventListener('keyup',e=>keys.delete(e.code))
for(const id of ['boost','pulse'])$(id).onpointerdown=e=>{
 e.preventDefault();if(id==='boost')boost=true;else pulse=true
}
const pad=$('space')
pad.oncontextmenu=e=>e.preventDefault()
pad.onpointerdown=e=>{
 if(!s||overlay||joystick)return
 if(e.button===2){boost=true;return}
 pad.setPointerCapture(e.pointerId)
 if(e.pointerType==='touch'||e.pointerType==='pen'){
   touch=true;joystick={id:e.pointerId,x:e.clientX,y:e.clientY,a:0,b:0}
   const stick=$('stick');stick.style.display='grid';stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px';stick.firstElementChild.style.transform='none'
 }else{mouse=view.project(e.clientX,e.clientY);view.tip=mouse}
}
pad.onpointermove=e=>{
 if(joystick?.id===e.pointerId){
   let x=e.clientX-joystick.x,y=e.clientY-joystick.y,k=Math.max(40,Math.hypot(x,y))
   joystick.a=x/k;joystick.b=y/k
   $('stick').firstElementChild.style.transform='translate('+x/k*37+'px,'+y/k*37+'px)'
 }else if(e.pointerType==='mouse'&&e.buttons===1&&pad.hasPointerCapture(e.pointerId)){
   mouse=view.project(e.clientX,e.clientY);view.tip=mouse
 }
}
pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{
 if(joystick?.id===e.pointerId){joystick=null;$('stick').style.display='none'}
}
function readInput(){
 const held=(a,b)=>Number(keys.has(a)||keys.has(b))
 let x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),y=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')
 if(joystick){x=joystick.a;y=joystick.b}
 else if(mouse){
   let dx=mouse.x-s.p.x,dy=mouse.y-s.p.y
   const d=Math.hypot(dx,dy)
   if(d<14){mouse=null;view.tip=null}
   else{x=dx/Math.max(77,d);y=dy/Math.max(77,d)}
 }
 let i={x,y,boost,pulse};boost=pulse=false;return i
}
function update(now){
 requestAnimationFrame(update)
 let dt=clamp((now-lastT)/1000,0,.085);lastT=now
 if(!s||overlay)return
 lag+=dt
 while(lag>=1/60&&s.mode==='play'){step(s,readInput());lag-=1/60}
 for(let e of s.events){
   view.add(e);sfx(e.type)
   if(e.type==='note')flash(e.label,e.col)
 }
 s.events.length=0
 view.draw(s,dt);hud()
 if(s.mode!=='play'){
   if(s.mode==='route')route()
   else if(s.mode==='kit')kit()
   else finish()
 }
}
requestAnimationFrame(update)
function hide(){if(s&&!overlay)pause()}
addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()})
addEventListener('resize',()=>{view.resize();if(s)view.draw(s,0)})

