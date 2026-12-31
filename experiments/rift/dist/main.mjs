import {isShipyard,isCaravan,chapterIndex} from './chapter.mjs'
import {profileSlot,chapterSlot,chapterSlotV2,validOrbitSave} from './orbit-profile.mjs'
import {equipmentNote} from './ascent.mjs'
import {branches,exclusive,learn,launchData,riverFlight} from './front.mjs'
import {start,scene,step,checkpoint,objectiveText,roam,CORES,KIT,clamp,names} from './flight.mjs'
import {BLUEPRINTS,secret,epilogue,mineral} from './systems.mjs'
import {View,ready} from './view.mjs'
import {sfx,audio,unlock,engine,toolsFX,rainSound} from './sfx.mjs'
const $=id=>document.getElementById(id)
const paths={
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 rotate:'M20 5v6h-6M20 11a8 8 0 1 0-1.6 6.4',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12Z M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
 planet:'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0 M4 12C-9 24 31 7 20 8',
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
function put(k,d){try{if(d===null)localStorage.removeItem(id+k);else localStorage.setItem(id+k,JSON.stringify(d));return true}catch{return false}}
const deltaOrbit=globalThis.location?.hash==='#orbit'
const chapterV2=globalThis.location?.hash==='#chapterOrbitV2'
const chapterOrbit=chapterV2||globalThis.location?.hash==='#chapterOrbit'
const unifiedOrbit=chapterOrbit||globalThis.location?.hash==='#unifiedOrbit'
const validScoped=s=>validOrbitSave(s)&&(s.chapter?.version??null)===(chapterV2?2:chapterOrbit?1:null)
const slotName=chapterV2?chapterSlotV2:chapterOrbit?chapterSlot:unifiedOrbit?profileSlot:globalThis.location?.hash==='#radarOrbit'?'radarOrbit':globalThis.location?.hash==='#grottoOrbit'?'grottoOrbit':globalThis.location?.hash==='#interceptOrbit'?'interceptOrbit':globalThis.location?.hash==='#stormOrbit'?'stormOrbit':globalThis.location?.hash==='#salvoOrbit'?'salvoOrbit':globalThis.location?.hash==='#breachOrbit'?'breachOrbit':globalThis.location?.hash==='#estuaryOrbit'?'estuaryOrbit':deltaOrbit?'deltaOrbit':'skyline'
let hard=get('hard',false),sound=get('sound',true),save=get(slotName),log=get('log',[]),s=null,overlay='',locked=false
if(unifiedOrbit&&!validScoped(save))save=null
let oldSave=get('launch')
const slot=()=>s?.campaign?(unifiedOrbit&&!s.profile?'skyline':slotName):'launch'
let view=new View($('space')),keys=new Set(),joystick=null,mouse=null,boost=false,pulse=false,lastT=0,lag=0,flashEnd=0
let pinch=null,orbit=null,fingers=new Map(),unlocked=get('echo',false)
let height=false,turret=false,cutTap=false,swarmInput=false
let trigger=null,drilling=null,tap=null,aimAt=null
let touch=matchMedia('(pointer:coarse)').matches
const phase=i=>isShipyard(i)?'Тёмная верфь':isCaravan(i)?'Караван обломков':i.roam?'Свободный полёт':i.stage===-1?'Долина':['Внешний пояс',i?.route==='ghost'?'Чужая частота':i?.route==='jam'?'Радиотень':'Сигнал бедствия','Кольцо'][i.stage]
const routeName=r=>r==='ghost'?'Подмена':r==='jam'?'Диверсия':r==='rescue'?'Спасение':'Внешний пояс'
const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
let left=get('leftTools',true),latched=null,pressAt=0
const hands=()=>left?'Справа — курс, слева — оружие и резак.':'Слева — курс, справа — оружие и резак.'
function layout(){
 $('stage').classList.toggle('leftTools',left)
 $('handTitle').textContent=left?'Оружие слева':'Оружие справа'
 $('hand').setAttribute('aria-label',left?'Перенести оружие вправо':'Перенести оружие влево')
 $('handHint').textContent=hands()
}
function swap(){left=!left;put('leftTools',left);layout();if(overlay==='pause')pause()}
$('hand').onclick=swap
layout()
let riverLink=globalThis.location?.hash==='#river'
const prologue=$('prologue').textContent
function header(){
 $('sound').innerHTML=icon(sound?'loud':'mute');$('sound').title=sound?'Выключить звук':'Включить звук'
 $('sound').setAttribute('aria-label',$('sound').title);audio(sound)
 $('mode').innerHTML=icon('speed')+(hard?'Ветеран':'Пилот')
 $('mode').title='Сложность';$('mode').setAttribute('aria-label','Сложность. '+(hard?'Ветеран':'Пилот'))
 $('launchText').textContent=save?'Продолжить':'Начать вылет'
 if(save?.transfer&&!riverLink)$('launchText').textContent='Продолжить · '+phase(save)
 $('launch').hidden=unifiedOrbit&&!validScoped(save)
 if(unifiedOrbit&&!save)$('launchText').textContent='Сначала завершите Дельту'
 if(riverLink)$('launchText').textContent='Лететь над рекой'
 $('menu').classList.toggle('overRiver',riverLink)
 $('episodeName').textContent=riverLink?'Над рекой':save?.transfer?phase(save):'Линия неба'
 $('prologue').textContent=riverLink?'Заложите вираж над водой и включите импульс. Здесь можно летать без боя.':save?.transfer?equipmentNote(save):prologue
 $('river').hidden=unifiedOrbit
 $('roam').hidden=unifiedOrbit
 $('classicOrbit').hidden=!unifiedOrbit
 $('river').textContent=riverLink?'К кампании':'Над рекой'
 $('fresh').hidden=unifiedOrbit||!save||riverLink
 $('legacy').hidden=unifiedOrbit||!oldSave
 if(unifiedOrbit&&!validScoped(save))$('prologue').textContent='Этот вылет появится после нового перехода из Дельты. Прежняя Орбита сохранена.'
 $('mode').hidden=unifiedOrbit||!!save||riverLink
 if(!document.fullscreenEnabled)$('full').hidden=true
}
header()
$('sound').onclick=()=>{unlock();sound=!sound;put('sound',sound);header();sfx('start')}
async function wide(){
 if(!touch)return
 try{
   if(document.fullscreenEnabled&&!document.fullscreenElement)await $('stage').requestFullscreen()
 }catch{}
 try{if(screen.orientation?.lock)await screen.orientation.lock('landscape')}catch{}
}
function rotate(){
 const needed=!!(s&&touch&&innerHeight>innerWidth&&innerWidth<740)
 $('rotate').hidden=!needed
 $('tryFull').hidden=!document.fullscreenEnabled||!!document.fullscreenElement
 if(needed)resetInput()
 lag=0;lastT=performance.now()
}
$('tryFull').onclick=wide
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(touch)await wide();else await $('stage').requestFullscreen()}catch{$('full').hidden=true}}
document.addEventListener('fullscreenchange',rotate)
function resetInput(){
 height=turret=cutTap=false
 trigger=drilling=tap=aimAt=latched=null
 for(const name of ['rail','mine'])$(name).removeAttribute('data-active')
 $('rail').firstElementChild.style.transform='none'
 pinch=orbit=null;fingers.clear();engine(0);toolsFX();rainSound()
 keys.clear();boost=false;pulse=false;swarmInput=false;joystick=null;mouse=null;view.tip=null
 $('stick').style.display='none'
}
function close(){
 overlay='';$('shade').hidden=true;$('dialog').replaceChildren()
 $('stage').querySelectorAll('section#menu,#hud,.tools').forEach(e=>e.inert=false)
 lastT=performance.now();lag=0;resetInput()
}
function menu(){
 close();s=null;save=get(slotName);if(unifiedOrbit&&!validScoped(save))save=null;oldSave=get('launch');rotate();view.reset();$('stage').classList.remove('scenic','roaming');$('clean').hidden=true;$('menu').hidden=false;$('hud').hidden=true;$('pause').hidden=true;header()
}
function dialog(kind,tag,title,body,buttons=[],opts=[]){
 resetInput();overlay=kind;$('shade').hidden=false
 $('stage').querySelectorAll('section#menu,#hud,.tools').forEach(e=>e.inert=true)
 const panel=$('dialog')
 panel.innerHTML='<div class="micro">'+tag+'</div><h2 id="heading">'+title+'</h2>'+body
 if(opts.length){
   const group=document.createElement('div');group.className='group';panel.append(group)
   for(let [n,text,desc,fn,active,disabled] of opts){
     let b=document.createElement('button');b.className='option'+(active?' active':'')
     b.innerHTML=icon(n)+'<strong>'+text+'</strong><small>'+desc+'</small>'
     b.disabled=!!disabled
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
 [touch?'Палец':'WASD / стрелки',touch?hands()+' Поменять руки можно на паузе.':'Летите клавишами или задайте курс сочетанием Ctrl и щелчка по точке.'],
 ['Камера',touch?'Сведите или разведите два пальца для масштаба. Поверните ими вид. Одно касание числа справа меняет масштаб.':'Колесо или + и − меняют масштаб. Клавиши Z и X поворачивают камеру. C переключает три вида.'],
 [touch?'Высота':'R','Наберите высоту, чтобы перелететь перевал или уйти от зенитного огня и метеоров. Над вершинами лететь нельзя. Для захвата батареи снизьтесь. Резак сам запрашивает снижение.'],
 [touch?'Турель':'T','Первая жила даёт яйцо турели. Ставьте её на суше или на орбите. Через 6 секунд её можно перенести.'],
 [touch?'Ветки':'U','Добыча, захват батарей и выход в новый сектор дают очки. Выбирайте, что развить. Комета сама ищет цель после захвата батареи.'],
 ['Пожиратель','Уйдите от щупальца рывком или сменой высоты. В захвате нажмите резак. Без него потеряете 65 ед. корпуса.'],
 [touch?'Рельса':'E или мышь','Удерживайте для мощного залпа. Ведите стик «Рельса» или курсор для прицеливания. Без направления работает автоприцел. Луч пробивает строй, но упирается в породу.'],
 [touch?'Резак':'F','Коснитесь один раз для добычи из одной жилы. Повторное касание отменяет её. Для непрерывной добычи удерживайте кнопку. Вскройте две жилы во Внешнем поясе, чтобы открыть третий маршрут.'],
 ['Перехват','Если шум достигнет 100%, за вами вышлют патруль. Дайте импульс до конца отсчёта или уходите с места добычи.'],
 ['Автоогонь','Отпустите резак и рельсу — пушки снова откроют огонь. Касание врага задаёт приоритет атаки.'],
 ['Астероиды','Камни с оранжевой дугой движутся. Уклоняйтесь или пройдите сквозь них рывком. За астероидами можно укрыться от ракет.'],
 [touch?'Рывок':'Пробел','Рывок пробивает врагов и золотые астероиды. Отразите снаряд, чтобы на миг замедлить противников и ускорить перезарядку.'],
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
 const rows=log.slice(0,6).map(r=>[r.won?'Прорыв':(r.stage===-1?'Долина':'Сектор '+(r.stage+(r.campaign?2:1))),routeName(r.route)+' · '+(r.hard?'Ветеран':'Пилот')+' · '+r.pts+' очк. · '+clock(r.time)])
 dialog('log','Бортовой журнал','Вылеты',rows.length?details(rows):'<p>Здесь появятся итоги вылетов и выбранные маршруты.</p>',[['Закрыть',close,true],['Об игре',credits]])
}
function credits(){
 dialog('credits','Выживший · Разлом','Об игре','<p>Экспериментальный эпизод. Версия 0.4.1 · Над рекой</p><p>Объёмные корабли, врата и планеты созданы для «Разлома». Дальний пояс астероидов из «Выжившего». Туманности — Zuujis, CC0. Обложка и звёздный фон созданы с помощью ИИ.</p><div class="hint"><a target="_blank" rel="noopener" href="license/survivor.txt">Survivor</a> · <a target="_blank" rel="noopener" href="license/zuujis.txt">Zuujis</a> · <a target="_blank" rel="noopener" href="license/inter-OFL.txt">Inter</a> · <a target="_blank" rel="noopener" href="license/oswald-OFL.txt">Oswald</a></div>',[['Назад',journal,true]])
}
$('log').onclick=journal
function pause(){
 if(!s||s.mode!=='play')return
 if(s.river){
  dialog('pause','Свободный полёт','Над рекой','<p>Поменяйте погоду, пролетите вдоль реки или дайте импульс над озером. В полёте можно скрыть приборы кнопкой с глазом.</p>',[['Продолжить',close,true],['В космос',()=>begin(roam(603))],['Управление',help],['В меню',menu]])
  return
 }
 if(s.roam){
  dialog('pause','Свободный полёт','Пауза','<p>'+objectiveText(s)+'</p><div class="hint">'+(unlocked?'Модуль «Эхо» открыт для боевых вылетов.':'Найдите все три маяка за один полёт, чтобы открыть модуль «Эхо».')+' Боевая контрольная точка сохранится.</div>',[['Продолжить',close,true],...((touch||innerHeight<=540)?[[left?'Оружие вправо':'Оружие влево',swap]]:[]),['Над рекой',()=>begin(riverFlight(start(603)))],['Управление',help],['В меню',menu]])
  return
 }
 dialog('pause',phase(s),'Пауза','<p>'+objectiveText(s)+'</p><div class="hint">'+(s.hard?'Ветеран':'Пилот')+' · '+(s.core>=0?CORES[s.core][0]+' · ':'')+(s.kit>=0?KIT[s.kit][0]:'Плазма')+' · '+s.points+' очк. · '+clock(s.time)+'</div>',[['Продолжить',close,true],...((touch||innerHeight<=540)?[[left?'Оружие вправо':'Оружие влево',swap]]:[]),...(s.campaign&&s.seedPod?[['Улучшения',tree]]:[]),['Управление',help],['Начать сектор заново',()=>confirmReset(false)],['В меню',()=>confirmReset(true)]])
}
function confirmReset(exit){
 dialog('reset','Контрольная точка',exit?'Вернуться в меню?':'Повторить сектор?','<p>Прогресс с начала этого сектора будет потерян. Пройденные сектора сохранятся.</p>',[['Остаться',pause,true],[exit?'В меню':'Заново',()=>exit?menu():begin({...save,retries:save.retries+1})]])
}
$('pause').onclick=pause
function flash(t,col,seconds=2){
 $('flash').textContent=t;$('flash').style.color=col;flashEnd=s.t+seconds
}
function begin(data){
 if(unifiedOrbit&&!validScoped(data)){save=null;menu();return}
 close();let failed=false;if(!data.roam){save=data;failed=!put(data.campaign?(data.profile&&unifiedOrbit?slotName:unifiedOrbit?'skyline':slotName):'launch',data)}
 s=scene(data);view.reset();rotate();$('stage').classList.toggle('roaming',!!s.roam);$('stage').classList.remove('scenic')
 $('clean').hidden=!s.roam
 $('clean').setAttribute('aria-label','Скрыть интерфейс')
 $('hud').hidden=false;$('menu').hidden=true;$('pause').hidden=false
 $('phase').textContent=s.chapter?'0'+chapterIndex(s)+' / 0'+(s.chapter.version===2?5:4)+' · '+phase(s):s.roam?'Свободный полёт':'0'+(s.stage+(s.campaign?2:1))+(s.campaign?' / 04  ·  ':' / 03  ·  ')+phase(s)
 $('flash').textContent='';flashEnd=0;view.draw(s,0);hud();sfx('start')
 if(chapterOrbit&&failed)dialog('saveWarning',phase(s),'Контрольная точка не записана','<p>Полет можно продолжить. Если закрыть или перезагрузить игру, откроется последняя сохранённая контрольная точка. Освободите место в памяти браузера перед следующим переходом.</p>',[['Продолжить полёт',close,true]])
}
function fresh(request=true){if(request&&touch&&!document.fullscreenElement)void wide();begin(launchData(start(Math.floor(Math.random()*2147483646)+1,hard)))}
async function launch(quiet=false){
 if(locked||unifiedOrbit&&!quiet&&!riverLink&&!validScoped(save))return
 if(touch)void wide()
 unlock();locked=true;$('launch').disabled=true
 const delay=setTimeout(()=>$('launchText').textContent='Загрузка…',180)
 try{if(!await ready)throw new Error('art');if(quiet)begin(roam(603));else if(riverLink){riverLink=false;begin(riverFlight(start(603)))}else if(save)begin(save);else fresh(false)}
 catch(err){dialog('error','Загрузка','Связь прервана','<p>Не все изображения загрузились. Обновите страницу для повторного запуска.</p>',[['Обновить',()=>location.reload(),true]])}
 finally{clearTimeout(delay);locked=false;$('launch').disabled=false}
}
$('launch').onclick=()=>launch()
$('legacy').onclick=()=>{if(!locked&&oldSave){riverLink=false;save=oldSave;return launch()}}
$('river').onclick=()=>{
 if(locked)return
 if(riverLink){riverLink=false;header();return}
 riverLink=true;return launch()
}
$('roam').onclick=()=>{if(!locked){riverLink=false;return launch(true)}}
$('clean').onclick=()=>{
 view.clean=!view.clean;$('stage').classList.toggle('scenic',view.clean)
 $('clean').setAttribute('aria-label',view.clean?'Показать интерфейс':'Скрыть интерфейс')
}
function tree(){
 if(!s?.campaign||!s.seedPod||s.mode!=='play')return
 dialog('tree','Очки · '+s.xp+'  /  Одна ветка до III уровня','Развитие корабля','<p>До третьего уровня можно развить одну ветку. Две другие — до второго.</p>'+(s.transfer?'<p>'+equipmentNote(s)+'</p>':''),[['В полёт',close,true]],
 branches.map(([name,...list],i)=>{
  const n=s.ranks[i],special=exclusive(s,i),locked=i===1&&!s.comet
  const track='<span class="rank">'+list.map((line,j)=>'<span class="'+(j<n?'on':j===n?'next':'')+'">'+(j<n?'✓ ':j+1+' ')+line.split(' · ')[0]+'</span>').join('')+'</span>'
  const txt=track+(special?'Специализация уже выбрана.':locked?'Захватите батарею, чтобы получить комету.':list[n]?.split(' · ')[1]||'Ветка освоена')
  return [['ore','bolt','shield'][i],name+' · '+n+'/3',txt,()=>{
   if(!learn(s,i))return
   if(s.xp)tree()
   else {close();flash(name+' · '+s.ranks[i]+'/3','#94ffcc')}
  },n>0,special||locked||n>=3||!s.xp]
 }))
}
$('altitude').onclick=()=>{height=true}
$('skyMode').onclick=()=>{if(s?.river)s.skyMode=(s.skyMode+1)%3}
$('pod').onclick=()=>{turret=true}
$('cloud').onclick=()=>{if(s?.hive?.gift&&!overlay)swarmInput=true}
$('tree').onclick=tree
function core(){
 dialog('core','Первый замок разрушен','Ядро корабля','<p>Выберите свойство ядра до конца вылета.</p>',[],CORES.slice(0,unlocked?4:3).map(([title,desc],i)=>[
  ['bolt','wing','gun','pulse'][i],title,desc,()=>{
   s.core=i;close()
   if(i===1||i===3)s.p.charge=100
   if(i===2)s.p.cd=0
   s.p.inv=Math.max(s.p.inv,1.3);flash(title+' · Ядро активно','#81f1ff')
  }
 ]))
}
$('fresh').onclick=()=>dialog('fresh','Новый вылет','Начать заново?','<p>Текущая контрольная точка «'+phase(save)+'» будет сброшена. Журнал останется на месте.</p>',[['Отмена',close,true],['Сбросить',()=>{save=null;put(slotName,null);menu()}]])
function workshop(){
 dialog('workshop','Резак • Добыто '+s.mined+' ед.','Мастерская',s.stage===0&&s.seams===1&&!s.roam?'<p>«Я Ника, с „Искры“. Мы спрятали код в двух буровых маяках. Второй ищите в золотой жиле». Выберите улучшение до конца вылета.</p>':'<p>Сплава хватит на одно улучшение до конца вылета.</p>',[],BLUEPRINTS.map(([title,desc],i)=>[
  ['bolt','speed','pulse'][i],title,desc,()=>{
   s.mod=i;close()
   s.p.inv=Math.max(s.p.inv,1.2)
   flash(s.stage===0&&!s.roam&&s.seams===1?'Ника • Найдите вторую жилу с кодом «Искры»':title+' · Установлено','#7affe3',3.3)
  }
 ]))
}
function route(){
 dialog('route',s.chapter?'01 / 0'+(s.chapter.version===2?5:4)+' · Пояс пройден':s.campaign?'02 / 04   ·   Пояс пройден':'01 / 03   ·   Пояс пройден',secret(s)?'Чужой позывной':'Два сигнала',secret(s)?'<p>Ника • Код подошёл. Сможете выдать «Искру» за крейсер. Сначала придётся пробиться через глушители.</p>':'<p>У «Искры» отказал двигатель. На борту 42 человека. Без обеих частей кода успеем сделать только одно.</p>',[],[
 ...(secret(s)?[['pulse','Подменить сигнал','Сбейте глушители и передайте код с борта «Искры». Получите помощь экипажа и сорвите вызов подкрепления.',()=>begin(checkpoint(s,'ghost'))]]:[]),
 ['rescue','Спасти «Искру»','Прикройте ремонт под огнём. Экипаж поможет чинить ваш корабль в финальном бою.',()=>begin(checkpoint(s,'rescue'))],
 ['jam','Оборвать связь','Разрушьте ретрансляторы. «Страж» потеряет часть брони и не сможет вызвать подкрепление.',()=>begin(checkpoint(s,'jam'))]
 ])
}
function shipyardTransit(){
 dialog('shipyardTransit','03 / 0'+(s.chapter?.version===2?5:4)+' · Тёмная верфь',s.route==='rescue'?'Ника · Впереди ремонтная станция':s.route==='jam'?'Радиоприёмник · Эфир стих':'Служебный канал · Позывной принят',s.route==='rescue'?'<p>«Искра» может подтянуть заклинившие ворота. У ремонтной стрелы сбросьте ход, мы подойдём вместе.</p>':s.route==='jam'?'<p>Передатчики молчат. Боковой проход перекрыт старой распоркой. Подойдите к ней на нижнем слое и включите резак.</p>':'<p>Позывной принят. Служебный шлюз увидит наш код, пройдите в светящийся промежуток между створками.</p>',[['К верфи',()=>begin(checkpoint(s)),true]])
}
function caravanTransit(){
 dialog('caravanTransit','04 / 05 · Караван обломков','Окно Кольца зависит от маяка',s.yard.device==='crane'?'<p>Кран исправен. Перехватите сорванный курсовой маяк и подведите его к движущемуся захвату.</p>':'<p>Линза работает. Пройдите поток, перехватите маяк и проведите его сквозь отмеченный створ.</p>',[['К Каравану',()=>begin(checkpoint(s)),true]])
}
function kit(){
 dialog('kit',s.chapter?(s.chapter.version===2?'04 / 05 · Маяк восстановлен':'03 / 04 · Док открыт'):s.route==='ghost'?'«Искра» под позывным «Стража»':s.route==='jam'?'Связь оборвана':'«Искра» снова в строю','Выберите модуль','<p>Впереди крейсер «Страж». Перед прыжком можно изменить оснащение.</p>',[],KIT.map(([t,d],i)=>[['gun','wing','bolt'][i],t,d,()=>begin(checkpoint(s,s.route,i))]))
}
function finish(){
 const won=s.mode==='won'
 const record={won,campaign:s.campaign,stage:s.stage,route:s.route,hard:s.hard,pts:s.points,time:s.time}
 log=[record,...log].slice(0,12);put('log',log)
 let wonSaveError=false
 if(won){wonSaveError=!put(slot(),null);save=null;unlocked=true;put('echo',true)}
 const hint=s.hitReason==='Захват Пожирателя'?'Нажмите резак сразу после захвата. Достаточно одного касания.':s.land?'Зенитки стреляют низко. Поднимитесь над огнём и снизьте высоту у батареи.':s.hitReason.includes('Луч')?'Как только появится красная полоса, летите поперёк неё.':s.ark?'Двигайтесь по кругу рядом с транспортом. Ремонт не сбрасывается, если вы отлетите.':s.kit===2?'Тараньте цель рывком, чтобы восстановить щит.':'Заходите сбоку. Рывок отражает огонь, а импульс расчищает путь.'
 const msg=won?epilogue(s)+(chapterOrbit&&wonSaveError?' Запись о завершении не сохранена: после перезапуска откроется последняя контрольная точка.':''):'Последний удар — '+s.hitReason.toLowerCase()+'. '+hint
 dialog('result',won?'Эпизод завершён':phase(s),won?'Прорыв удался':'Связь потеряна','<p>'+msg+'</p>'+(won?'<div class="hint">В новых вылетах доступно ядро «Эхо».</div>':'')+details([['Время',clock(s.time)],['Маршрут',routeName(s.route)],['Добыто резаком',s.mined],['Уничтожено',s.kills],['Счёт',s.points+' очк.'],['Повторы',s.retries]]),
 [won?(unifiedOrbit?['В Дельту',()=>location.href='index.html',true]:['Новый вылет',fresh,true]):['Повторить сектор',()=>begin({...save,retries:save.retries+1}),true],['В меню',menu]])
}
function hud(){
 const p=s.p
 const val=(id,t)=>{let a=$(id);if(a.textContent!==String(t))a.textContent=t}
 const h=s.hive,active=!!(h?.left>0)
 $('cloud').hidden=!h?.gift
 $('cloud').classList.toggle('earned',active)
 if(h?.gift){
  val('cloud',active?'Сборка':h.cool>0?'Рой · '+Math.ceil(h.cool):'Рой')
  // Keep the fire control/thumb exactly where it is. In form it compresses the swarm.
  $('rail').setAttribute('aria-label',active?'Сжать Рой':'Рельса')
 }
 $('skyMode').hidden=!s.river
 if(s.river)val('skyMode',['Ливень','Ясно','Авто'][s.skyMode])
 $('wingbar').hidden=!s.campaign
 if(s.campaign){
   val('altitude',s.high?'↓ Ниже':'↑ Выше')
   $('altitude').disabled=!!s.grab||active
   $('pod').hidden=$('tree').hidden=!s.seedPod
   $('pod').disabled=!!s.grab||s.towerCd>0||active
   val('pod',s.towerCd>0?'Т · '+s.towerCd.toFixed(1):'Турель')
   val('tree',s.xp?'Ветки +'+s.xp:'Ветки')
   $('tree').classList.toggle('earned',s.xp>0)
   $('mine').classList.toggle('caught',!!s.grab)
 }else $('mine').classList.remove('caught')
 val('zoom',view.lens.target.toFixed(1).replace('.',',')+'×')
 val('sv',Math.ceil(p.shield));val('hp',Math.ceil(p.hp));val('task',objectiveText(s))
 val('ore',s.ore);val('reward',s.stage===0&&!s.roam?'· Код '+Math.min(s.seams,2)+'/2':s.mod>=0?'· '+BLUEPRINTS[s.mod][0]:s.ore<8?'/ 8 · урон':s.ore<18?'/ 18 · темп':'· максимум')
 const signal=$('signal')
 signal.hidden=s.roam||s.stage!==0&&s.exit!=null||(!s.drill&&s.noise<1&&!s.alert)
 signal.classList.toggle('alert',s.alert>0)
 signal.firstElementChild.textContent=s.alert?'Перехват '+s.alert.toFixed(1)+' с':s.cool>0?'Эфир чист':'Шум '+Math.round(s.noise)+'%'
 signal.querySelector('em').style.transform='scaleX('+(s.alert?s.alert/3.5:s.noise/100)+')'
 const gauge=(id,k,name)=>{
  const btn=$(id);btn.querySelector('i').style.transform='scaleX('+k+')'
  const cap=btn.querySelector('.aname');if(cap.textContent!==name)cap.textContent=name
 }
 gauge('rail',active?1:s.railCd?1-s.railCd/.52:s.volts||1,active?'Сжать':s.volts?Math.round(s.volts*100)+'%':'Рельса')
 gauge('mine',s.drill?.rock.cut??1,s.drill?Math.round(s.drill.rock.cut*100)+'%':'Резак')
 $('mine').disabled=active;$('boost').disabled=active;$('pulse').disabled=active
 $('hull').style.transform='scaleX('+p.hp/(s.maxHp||100)+')';$('shield').style.transform='scaleX('+p.shield/(s.maxShield||45)+')'
 const b=s.ships.find(a=>a.type==='boss')
 $('meter').hidden=!(s.ark||b||active)
 if(active){$('meter').style.color='#72ffed';$('progress').style.transform='scaleX('+(h.left/h.duration)+')'}
 else if(b||s.ark){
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
 if(s.yard){
   if(s.yard.phase==='power')tip='Сбросьте ход у выбранной шины'
   else if(s.yard.phase==='trial'&&s.yard.device==='lens')tip='Следуйте за светящимся окном'
 }else if(s.caravan){
   if(s.caravan.phase==='cross')tip=s.caravan.exposed?'Радар заметил вас · перехватчики идут навстречу':(touch?'«Выше»':'R')+' — над потоком, но радар вас заметит'
   else if(s.caravan.caught)tip='Маяк следует за кораблём · буксировка замедляет ход'
 }else if(s.river){
   if(s.t<6)tip=touch?hands():'WASD · Рывок — пробел · Q — импульс'
   else if(s.t<12)tip='Кнопка с глазом скрывает приборы'
 }else if(s.land){
   if(!s.seedPod)tip=touch?'Коснитесь «Резака» · Курс '+(left?'справа':'слева'):'WASD · Удерживайте F у золотой жилы'
   else if(!s.comet)tip=s.high?'Снизьтесь в круге батареи':(touch?'«Выше»':'R')+' — над перевалами · Задержитесь в круге'
   else if(s.siege===undefined)tip=s.bases.every(o=>o.capture===1)?'Обе батареи готовы':'Вторая батарея усилит оборону'
   else if(!s.exit)tip=touch?'Поставьте турель и удерживайте круг':'T — турель · Оставайтесь в круге'
 }else if(s.roam){
   if(s.t<6)tip=touch?hands():'WASD · Удерживайте F для добычи, E для залпа'
   else if(s.t<13)tip='Нажмите на глаз, чтобы скрыть приборы'
   else if(s.t<21&&!unlocked)tip='Три маяка откроют «Эхо» для боевых вылетов'
 }else if(s.exit)tip=s.stage===0&&!secret(s)?'Врата открыты. Две жилы дадут третий путь':'Влетите в центр кольца'
 else if(s.stage===0){
   if(s.t<5&&s.mined===0)tip=touch?'Коснитесь «Резака» один раз у золотой жилы':'WASD · Удерживайте F, чтобы добыть код из жилы'
   else if(s.t<11)tip=touch?'Зажмите «Рельсу» и ведите палец к цели':'Зажмите E или левую кнопку мыши для залпа'
   else if(s.t<16)tip=touch?'Импульс сбивает снаряды вокруг вас':'Q — импульс сбивает снаряды вокруг вас'
   else if(s.t<21)tip='Рывок отражает снаряды и ракеты'
   else if(s.t<26)tip='Собирайте сплав для щита и улучшений'
 }else if(s.t<6)tip=s.stage===2?'Уходите с красной линии до выстрела':s.ark?'Оставайтесь внутри зелёного круга':'Сбейте обе антенны, чтобы ослабить крейсер'
 if(s.shots.some(b=>!b.friendly&&b.kind==='missile'&&Math.hypot(s.p.x-b.x,s.p.y-b.y)<345))tip='Ракета! Укройтесь за камнем или сделайте рывок'
 if(s.ark&&s.route==='ghost')tip=s.ships.some(a=>a.decoder)?'Ника • Сигнал глушат с двух сторон':'Держитесь у «Искры» до передачи кода'
 if(latched||drilling!==null||keys.has('KeyF'))tip=s.drill?(s.drill.rock.gold&&s.stage===0&&!s.roam&&!secret(s)?'Извлечение кода и сплава':'Извлечение сплава'):s.land?'Подлетите к жиле':'Подлетите ближе к астероиду'
 if(s.alert>0)tip=p.charge>=99.99?'Патруль! Импульс сорвёт перехват':'Уходите от места добычи!'
 if(s.shielded)tip='Летите вдоль фиолетовых лучей к излучателям'
 if(s.high&&!s.grab&&!s.yard&&!s.caravan)tip='Верхний слой · Автопушки стреляют медленнее'
 if(s.cyst&&!s.cyst.dead)tip=touch?'У нароста коснитесь «Резака»':'У нароста удерживайте F'
 if(s.campaign&&s.falls.length)tip=s.high?'Метеоры проходят ниже':'Покиньте круги или поднимитесь выше'
 if(s.beast?.prey===s.p)tip=s.grab?(s.beast.cutting?'Разрезаем щупальце…':touch?'Нажмите «Резак» сейчас!':'Нажмите F, чтобы срезать щупальце!'):'Смените высоту или сделайте рывок!'
 if(active)tip='Рой · '+h.left.toFixed(1)+' с · '+(touch?'Удерживайте «Сжать»':'Удерживайте E')+' · '+(touch?'«Сборка»':'V — сборка')
 val('tip',tip)
 if(s.t>=flashEnd)val('flash','')
}
function escape(){
 if(!overlay){if(view.clean)$('clean').click();else if(s)pause();return}
 if(overlay==='credits')journal()
 else if(['reset','help'].includes(overlay)&&s)pause()
 else if(['tree','pause','help','log','difficulty','fresh','saveWarning'].includes(overlay))close()
}
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)escape();return}
 if(!s||overlay||!$('rotate').hidden)return
 if(['Space','Equal','Minus','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 keys.add(e.code)
 if(!e.repeat){
   if(['Space','ShiftLeft','ShiftRight'].includes(e.code))boost=true
   if(e.code==='KeyQ')pulse=true
   if(e.code==='KeyV'&&s.hive?.gift)swarmInput=true
   if(e.code==='KeyR')height=true
   if(e.code==='KeyT')turret=true
   if(e.code==='KeyU')tree()
   if(e.code==='KeyF'&&s.grab)cutTap=true
   if(e.code==='Equal'||e.code==='NumpadAdd')scale(1.48)
   if(e.code==='Minus'||e.code==='NumpadSubtract')scale(1/1.48)
   if(e.code==='KeyC')cycleZoom()
   if(e.code==='KeyH'&&s.roam)$('clean').click()
   if(/^(Arrow|Key[WASD])/.test(e.code)){mouse=null;view.tip=null}
 }
})
window.addEventListener('keyup',e=>keys.delete(e.code))
for(const id of ['boost','pulse'])$(id).onpointerdown=e=>{
 e.preventDefault();if(id==='boost')boost=true;else pulse=true
}
const pad=$('space'),lens=view.lens
// The firing stick owns its pointer, so a second thumb can never start a camera pinch.
for(const id of ['mine','rail']){
 const btn=$(id)
 btn.oncontextmenu=e=>e.preventDefault()
 btn.onpointerdown=e=>{
   if(s?.grab&&!overlay&&id==='mine'){e.preventDefault();cutTap=true;return}
   if(!s||overlay||e.button!==0||trigger||drilling!==null)return
   e.preventDefault()
   if(latched){
    latched=null;$('mine').removeAttribute('data-active')
    if(id==='mine')return
   }
   pressAt=performance.now()
   btn.setPointerCapture(e.pointerId);btn.setAttribute('data-active','')
   if(id==='mine')drilling=e.pointerId
   else trigger={id:e.pointerId,x:e.clientX,y:e.clientY,u:0,v:0,seen:false}
 }
 btn.onpointermove=e=>{
   if(trigger?.id!==e.pointerId)return
   const x=e.clientX-trigger.x,y=e.clientY-trigger.y,m=Math.hypot(x,y)
   trigger.u=m>7?x/m:0;trigger.v=m>7?y/m:0
   btn.firstElementChild.style.transform='translate('+trigger.u*25+'px,'+trigger.v*25+'px)'
 }
 btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=e=>{
   if(id==='mine'&&drilling===e.pointerId){
     drilling=null
     if(e.type==='pointerup'&&performance.now()-pressAt<310&&s&&!overlay){
       latched=mineral(s)
       if(latched)return
       flash(s.land?'Подлетите к жиле':'Подлетите ближе к астероиду','#ffd27b',1.25)
     }
   }
   else if(trigger?.id===e.pointerId){
      if(!trigger.seen&&e.type==='pointerup')tap=trigger
      trigger=null;btn.firstElementChild.style.transform='none'
   }else return
   btn.removeAttribute('data-active')
 }
}

const scale=k=>lens.setZoom(lens.target*k)
function cycleZoom(){
 if(lens.target<.65){lens.setZoom(1);lens.bearing=0}
 else if(lens.target<2.4)lens.setZoom(5.4)
 else lens.setZoom(.18)
}
$('near').onclick=()=>scale(1.59)
$('far').onclick=()=>scale(1/1.59)
$('zoom').onclick=cycleZoom
$('turn').onclick=()=>{lens.bearing+=Math.PI/4}
pad.addEventListener('wheel',e=>{
 if(!s||overlay)return
 e.preventDefault();scale(Math.exp(clamp(-e.deltaY*.0025,-.55,.55)))
},{passive:false})
function focus(x,y){
 const a=view.pick(s,x,y)
 if(!a){
  for(const marker of view.markers||[]){
   if(Math.hypot(x-marker.x,y-marker.y)<34){
    mouse={x:marker.o.x,y:marker.o.y};view.tip=mouse;return true
   }
  }
  return false
 }
 if(a.type==='boss'&&s.shielded){flash('Сначала разбейте излучатели','#d1b3ff');return true}
 s.focus=s.focus===a.id?0:a.id
 flash(s.focus?'Цель · '+(a.anchor?'Излучатель':names[a.type]):'Автоматическое наведение','#89e9ff',1.25)
 return true
}
function pinchState(){
 const [a,b]=[...fingers.values()]
 return {angle:Math.atan2(b.y-a.y,b.x-a.x),dist:Math.max(14,Math.hypot(b.x-a.x,b.y-a.y))}
}
pad.oncontextmenu=e=>e.preventDefault()
pad.onpointerdown=e=>{
 if(!s||overlay)return
 if(e.button===2){boost=true;return}
 const x=e.clientX,y=e.clientY
 pad.setPointerCapture(e.pointerId)
 if(e.pointerType==='touch'||e.pointerType==='pen'){
   touch=true;mouse=null;view.tip=null;fingers.set(e.pointerId,{x,y})
   if(fingers.size>1){
    joystick=null;pinch=pinchState();$('stick').style.display='none'
    mouse=null;view.tip=null;return
   }
   joystick={id:e.pointerId,x,y,a:0,b:0,moved:false}
   const stick=$('stick');stick.style.display='grid';stick.style.left=x+'px';stick.style.top=y+'px';stick.firstElementChild.style.transform='none'
 }else if(e.button===1||e.altKey)orbit={id:e.pointerId,x}
 else if(e.button===0){
   if(e.ctrlKey){if(!focus(x,y)){mouse=view.project(x,y);view.tip=mouse}}
   else {mouse=null;view.tip=null;aimAt={id:e.pointerId,x,y,seen:false}}
 }
}
pad.onpointermove=e=>{
 const x=e.clientX,y=e.clientY
 if(fingers.has(e.pointerId))fingers.set(e.pointerId,{x,y})
 if(pinch&&fingers.size>=2){
   const next=pinchState(),delta=next.angle-pinch.angle
   scale(next.dist/pinch.dist)
   lens.bearing+=Math.atan2(Math.sin(delta),Math.cos(delta))
   pinch=next;return
 }
 if(orbit?.id===e.pointerId){
   lens.bearing+=(x-orbit.x)*.011;orbit.x=x;return
 }
 if(joystick?.id===e.pointerId){
   const dx=x-joystick.x,dy=y-joystick.y,k=Math.max(40,Math.hypot(dx,dy))
   joystick.a=dx/k;joystick.b=dy/k
   if(Math.hypot(dx,dy)>9)joystick.moved=true
   $('stick').firstElementChild.style.transform='translate('+dx/k*37+'px,'+dy/k*37+'px)'
 }else if(e.pointerType==='mouse'&&e.buttons===1&&pad.hasPointerCapture(e.pointerId)){
   if(aimAt){aimAt.x=x;aimAt.y=y}
   else if(e.ctrlKey){mouse=view.project(x,y);view.tip=mouse}
 }
}
pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{
 if(aimAt?.id===e.pointerId){
  if(e.type==='pointerup'&&!aimAt.seen){
   const o=view.project(aimAt.x,aimAt.y);tap={world:true,u:o.x-s.p.x,v:o.y-s.p.y}
  }
  aimAt=null
 }
 if(orbit?.id===e.pointerId)orbit=null
 if(joystick?.id===e.pointerId){
  if(e.type==='pointerup'&&!joystick.moved&&s&&!overlay)focus(e.clientX,e.clientY)
  joystick=null;$('stick').style.display='none'
 }
 fingers.delete(e.pointerId);pinch=fingers.size<2?null:pinchState()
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
 if(!mouse)[x,y]=view.lens.input(x,y)
 let a=trigger||tap,ax=0,ay=0
 if(a){
   if(a.world){ax=a.u;ay=a.v}
   else [ax,ay]=view.lens.input(a.u,a.v)
   a.seen=true
 }else if(aimAt){
   const o=view.project(aimAt.x,aimAt.y);ax=o.x-s.p.x;ay=o.y-s.p.y;aimAt.seen=true
 }
 if(latched&&(boost||aimAt||keys.has('KeyE')||latched.dead||!s.rocks.includes(latched)||Math.hypot(s.p.x-latched.x,s.p.y-latched.y)-latched.r>(s.ranks?.[0]?393:278))){
   latched=null;$('mine').removeAttribute('data-active')
 }
 if(latched)s.cutter=latched
 let i={x,y,boost,pulse,turret,height,swarm:swarmInput,ax,ay,fire:!!(a||aimAt||keys.has('KeyE')),tap:!!tap,mine:cutTap||!!latched||drilling!==null||keys.has('KeyF')}
 tap=null;height=turret=cutTap=boost=pulse=swarmInput=false;return i
}
function update(now){
 requestAnimationFrame(update)
 let dt=clamp((now-lastT)/1000,0,view.eco?.167:.085);lastT=now
 if(!s||overlay||!$('rotate').hidden)return
 view.lens.bearing+=dt*1.52*(Number(keys.has('KeyX'))-Number(keys.has('KeyZ')))
 lag+=dt
 while(lag>=1/60&&s.mode==='play'){
   const wasSwarm=!!s.hive?.left
   step(s,readInput());lag-=1/60
   if(!wasSwarm&&s.hive?.left){
     // Drop only the mining pointer/latch; the other thumb keeps its course.
     const mine=$('mine'),pointer=drilling
     drilling=latched=null;cutTap=false;mine.removeAttribute('data-active')
     if(pointer!==null&&mine.hasPointerCapture(pointer))mine.releasePointerCapture(pointer)
   }
 }
 for(let e of s.events){
   view.add(e);sfx(e.type)
   if(e.type==='note')flash(e.label,e.col,e.label.startsWith('Отражение')?.78:e.label.startsWith('Код')?3.5:2)
 }
 s.events.length=0
 if(s.roam&&s.discoveries===3&&!unlocked){unlocked=true;put('echo',true)}
 if(s.focus&&!s.ships.some(a=>a.id===s.focus))s.focus=0
 toolsFX(s.drill?.rock.cut,s.volts)
 rainSound(s.land?s.rain:0)
 engine(Math.min(1,Math.hypot(s.p.vx,s.p.vy)/285))
 view.draw(s,Math.min(.11,dt));hud()
 const workshopReady=s.campaign?(s.mined>=s.entryOre+4||s.stage===0&&s.t>=15&&!s.exit):s.mined>=4
 if(!s.land&&!s.grab&&!s.hive?.left&&s.mode==='play'&&s.mod<0&&workshopReady){
   if(!s.shopAt){s.shopAt=s.t+1.05;s.p.inv=Math.max(s.p.inv,1.08)}
   if(s.t>=s.shopAt){workshop();return}
 }
 if(!s.roam&&s.stage===0&&s.core<0&&!s.hive?.left&&s.mode==='play'&&s.ships.filter(a=>a.type==='node').length<2)core()
 if(s.mode!=='play'){
   if(s.mode==='ascent')dialog('ascent','01 / 04 · Долина','Выход на орбиту','<p>Ника • Нашли ваш сигнал! Во Внешнем поясе ищите два фрагмента кода в золотых жилах. Осторожно, надвигается метеоритный фронт.</p><div class="hint">Комета и турели остаются с вами. Наберите высоту над потоком, снизьте её для добычи.</div>',[['На орбиту',()=>begin(checkpoint(s)),true]])
   else if(s.mode==='route')route()
   else if(s.mode==='shipyardTransit')shipyardTransit()
   else if(s.mode==='caravanTransit')caravanTransit()
   else if(s.mode==='kit')kit()
   else finish()
 }
}
requestAnimationFrame(update)
function hide(){if(s&&!overlay)pause()}
addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()})
addEventListener('resize',()=>{rotate();view.resize();if(s)view.draw(s,0)})
