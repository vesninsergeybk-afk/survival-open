import {exercise,toOrbit,decision,resumeLaunch} from './delta.mjs'
import {missionPhase,options,waveDashCue} from './expedition.mjs'
import {drawChart,preparePit,pitPrepared,cancelPitPreparation} from './expedition-art.mjs'
import {profileSlot,chapterSlot,chapterSlotV2,validOrbitSave} from './orbit-profile.mjs'
import {uplink,axes,tilt,steer,repairCost,patchHull} from './pilot.mjs'
import {workshop,available} from './refit.mjs'
import {flightTime,alertState,cause,defences} from './combat-ui.mjs'
import {aimPoint,profile} from './salvo.mjs'
import {retry,create,radar,grotto,estuary,breach,rangeFlight,intercept,atRiver,wildfire,step,context,task,target,dist,count,names,powers,ruins,snapshot,restore} from './delta.mjs'
import {busy as inMemory,scene,nano,anchor,omen,sceneText,withdraw,iva} from './wings.mjs'
import {DeltaView,loaded,chart} from './delta-view.mjs'
import {orbitSave,unifiedOrbitSave,chapterOrbitSave,equipmentNote} from './ascent.mjs'
import {startSound,event,mix,hush} from './soundscape.mjs'
import {FrameProbe} from './frame-probe.mjs'
import {TacticalPlan,canPlan,isLab,newLab,labLedger,recoverLab,labConfig} from './nanotactics.mjs'
import {TacticalUI} from './tactical-ui.mjs'
import {begin as beginCol,belongs as colBelongs,active as colActive,validate as colValid} from './colossus.mjs'
const $=id=>document.getElementById(id)
const store=(k,v)=>{try{localStorage.setItem('survivor.rift.v1.'+k,v);return true}catch{return false}}
const get=k=>{try{return localStorage.getItem('survivor.rift.v1.'+k)}catch{return null}}
const flight=new URLSearchParams(globalThis.location?.search||'').get('flight')
const labMode=flight==='nanotactical'?'nanotactical':flight==='colossus'?'colossus':null
const tacticalTest=labMode==='nanotactical',colTest=labMode==='colossus'
const radarTest=flight==='radar',grottoTest=flight==='grotto'
const drill=flight==='intercept',storm=flight==='wildfire',range=flight==='salvo'||drill,clash=flight==='breach',trial=flight==='estuary'
const orbitSlot=tacticalTest?'nanotacticalLabOrbit':colTest?'colossusLabOrbit':radarTest?'radarOrbit':grottoTest?'grottoOrbit':drill?'interceptOrbit':storm?'stormOrbit':range?'salvoOrbit':clash?'breachOrbit':trial?'estuaryOrbit':'deltaOrbit'
const pitTest=flight==='pit',spaceTest=flight==='cosmos'
const slot=tacticalTest?'nanotacticalLabV1':colTest?'colossusLab098':pitTest?'pit098':spaceTest?'cosmos098':radarTest?'radar096':grottoTest?'grotto096':drill?'intercept091':storm?'storm095':range?'salvo08':clash?'breach07':trial?'estuary06':'delta05',touch=matchMedia('(pointer:coarse)').matches
const v=new DeltaView($('flight')),keys=new Set(),holds=new Map(),captured=new Map(),one={},panel=$('panel')
let s=null,opened='',busy=false,saved=get(slot),lastId=0,clock=0,lag=0,placing=null,joy=null,aim=null,pinch=null
let frameProbe=null,frameReportView=null,pitPending=null,pitError=null,pitResize=false,pitInputFrozen=false
// An opt-in marker must belong to this address. An ordinary earned tactical
// profile or a saved campaign visit ticket is not a lab marker.
function acceptsMode(data){
 const nano=data?.tacticalLab!=null,col=data?.colossus!=null||colBelongs(data)
 return tacticalTest?nano&&isLab(data)&&!col:colTest?col&&colActive(data)&&colValid(data)&&!nano:!nano&&!col
}
function startLab(){
 if(tacticalTest)return newLab(intercept())
 if(colTest){const data=toOrbit(estuary());if(!beginCol(data))throw Error('colossus start');return data}
 throw Error('lab choice')
}
const tactical=tacticalTest?new TacticalPlan():null,tacticalKey=slot+'.budget'
const tacticalUI=tactical?new TacticalUI($('deck'),tactical,{toggle:toggleTactical,cycle:()=>{tactical.cycle(s);hud()},add:kind=>{tactical.add(s,kind);hud()},commit:commitTactical,cancel:()=>{reset();hud()}}):null
// Optimistic same-origin guard for the Nano lab only. localStorage is not
// an atomic compare-and-swap; this prevents sequential stale writes, and
// invalidates a displaced session, without pretending to lock two processes.
const tacticalStorageKey='survivor.rift.v1.'+tacticalKey
const staleTacticalMessage='Испытание изменилось в другой вкладке. Обновите страницу или вернитесь в меню.'
let ledgerSeen,ledgerStale=false,ledgerSerial=0
function rawTacticalLedger(){try{return localStorage.getItem(tacticalStorageKey)}catch{return undefined}}
function parseTacticalLedger(raw){try{return raw==null?null:JSON.parse(raw)}catch{return {}}}
function readTacticalLedger(){return parseTacticalLedger(rawTacticalLedger())}
function captureTacticalLedger(){ledgerSeen=rawTacticalLedger();ledgerStale=false}
function invalidateTacticalLedger(){
 if(ledgerStale)return
 ledgerStale=true
 if(tactical?.busy){tactical.cancel(s,performance.now(),staleTacticalMessage);releaseInputPointers()}
 if(s&&isLab(s))tell(staleTacticalMessage)
}
function tacticalLedgerCurrent(){
 if(ledgerStale||ledgerSeen===undefined)return false
 const raw=rawTacticalLedger()
 if(raw===undefined)return false
 if(raw!==ledgerSeen){invalidateTacticalLedger();return false}
 return true
}
function ledgerStamp(){
 try{return Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('')}
 catch{return Date.now().toString(36)+'-'+Math.random().toString(36)+'-'+(++ledgerSerial)}
}
function writeTacticalLedger(data=s,pending=false,force=false){
 const q=labLedger(data,pending)
 if(!q||!tacticalLedgerCurrent())return false
 const old=parseTacticalLedger(ledgerSeen)
 // A passive close with an unchanged budget must not displace another tab.
 if(!force&&old?.version===q.version&&old.reserve===q.reserve&&old.pending===q.pending)return true
 const raw=JSON.stringify({...q,stamp:ledgerStamp()})
 if(!store(tacticalKey,raw))return false
 if(rawTacticalLedger()!==raw){invalidateTacticalLedger();return false}
 ledgerSeen=raw;return true
}
if(tactical)addEventListener('storage',e=>{
 if(ledgerSeen!==undefined&&(e.key===tacticalStorageKey||e.key===null)&&!tacticalLedgerCurrent()&&ledgerStale&&s&&!opened)hud()
})
function stopTactical(reason='План отменён'){
 if(!tactical?.busy)return false
 const done=tactical.cancel(s,performance.now(),reason)
 if(done)writeTacticalLedger()
 return done
}
function toggleTactical(){
 if(!tactical||!s||opened||pitBlocked()||document.hidden||!$('rotate').hidden)return
 if(tactical.busy){reset();hud();return}
 if(!canPlan(s)||tactical.charge(s)<=labConfig.entry)return
 // Do not admit a plan if its interrupted-use debit cannot survive reload.
 if(!writeTacticalLedger(s,true)){tell(ledgerStale?staleTacticalMessage:'Не удалось сохранить запас испытания');return}
 reset();releaseInputPointers();axis=[0,0];sampleAt=-Infinity
 if(!tactical.start(s,performance.now()))writeTacticalLedger()
 hud()
}
function commitTactical(){
 if(!tactical?.planning||!s||opened||pitBlocked())return
 if(!tacticalLedgerCurrent()){tactical.cancel(s,performance.now(),ledgerStale?staleTacticalMessage:'Не удалось сохранить запас испытания');hud();return}
 tactical.commit(s,performance.now())
 if(!tactical.busy)writeTacticalLedger()
 hud()
}
let music=get('deltaMusic')!=='0',sound=get('sound')!=='false',swap=get('leftTools')==='false'
// Keep defence on the thumb that can release the gun, in either layout.
if(touch){
 $('arms').append($('pulse'),$('boost'))
 $('move').append($('tower'),$('rig'))
 $('deck').classList.toggle('thumbs',true)
}
const text=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t}
function pitBlocked(data=s){return !!(data?.mission&&!data.mission.orbit&&data.mission.phase!=='trip'&&!pitPrepared())}
function warmPit(){
 if(!s?.mission||s.mission.orbit||pitPrepared()||pitPending||pitError)return
 const job=preparePit();pitPending=job
 job.then(()=>{if(pitPending===job)pitPending=null},error=>{
  if(pitPending===job){pitPending=null;if(error?.name!=='AbortError')pitError=error}
 })
}
function abandonPit(){
 pitPending=null;pitError=null;pitInputFrozen=false
 cancelPitPreparation()
}
function capturePointer(element,id){element.setPointerCapture(id);captured.set(id,element)}
function releaseInputPointers(){
 const owners=[...captured];captured.clear()
 for(const [id,element] of owners)try{if(element.hasPointerCapture(id))element.releasePointerCapture(id)}catch{}
}
addEventListener('lostpointercapture',e=>{if(captured.get(e.pointerId)===e.target)captured.delete(e.pointerId)})
function resizeView(){
 if(pitBlocked()){pitResize=true;return false}
 pitResize=false;v.resize();return true
}
function waitPit(){
 warmPit()
 if(!pitBlocked()||s.mode!=='play'){pitInputFrozen=false;return false}
 if(!pitInputFrozen){
  // Loading is a real pause in simulation, not an input buffer. Preserve
  // account/settings/calibration, but require a new gesture when ready.
  pitInputFrozen=true;reset();releaseInputPointers();axis=[0,0];sampleAt=-Infinity
 }
 lag=0;if(frameProbe){syncFrameProbe();frameProbe.cut()}
 if(pitError&&!opened){
  const el=dialog('lost','Карта карьера','Подготовка прервана')
  el('p','Не удалось подготовить карту. Повторите попытку.')
  button(row(),'Повторить',()=>{pitError=null;resume();warmPit()},'main')
  button(row(),'В меню',()=>location.replace('index.html'))
 }else if(!opened)text('goal','Подготовка карьера…')
 return true
}
const quality=['Авто','Высокая','Экономная']
function setQuality(q){
 const eco=q===2||q===0&&!!v.render.cpu
 v.quality=q;v.slowFrames=0;v.detail=null;v.drawMs=0
 if(!!v.eco!==eco){v.eco=eco;resizeView()}
}
setQuality(Math.max(0,quality.indexOf(get('surfaceQuality'))))
function header(){
 $('deck').classList.toggle('swap',swap)
 $('new').hidden=!saved
 if(radarTest||grottoTest){
  const key=radarTest?'radarLink':'grottoLink'
  $(key).href='index.html';text(key,'В кампанию')
  text('story',radarTest?'Два аккумулятора на месте. Летите на север к радару. Этот вылет сохраняется отдельно.':'У грота три стаи. Птицы расходятся при пуске ракет. Подловите их на пикировании. Вылет сохраняется отдельно.')
  text('go',radarTest?'К радару':'К гроту')
 }
 if(storm){
  $('stormLink').href='./';text('stormLink','В кампанию')
  text('story','Слева падает подбитый корабль. Проследите за ним с реки. До атаки дозора у вас есть несколько секунд.')
  text('go','К переправе')
 }
 if(range){
  const link=$('trialLink');link.href='./';text('trialLink','В кампанию')
  text('story','Перед гротом вас ждёт дозор. «Ракеты» дают залп. Для удара по площади нажмите «Комета», затем укажите точку. Опоры и ловушки уже на борту.')
  text('go','Испытать оружие')
 }
 if(drill){
  text('story','У переправы четыре цели. При захвате нажмите «Отразить». Импульс сработает при сближении.')
  text('go','В бой')
 }
 if(trial){
  $('ivaLink').href='./';text('ivaLink','В кампанию')
  text('story','На восточном берегу пульсирует странный свет. Летите к нему и нажмите «Слушать». У этого вылета своё сохранение.')
  text('go','Лететь в залив')
 }
 if(clash){
  $('beastLink').href='index.html';text('beastLink','В кампанию')
  text('story','Пожиратель схватил разведчика. Решите, спасать ли его. Затем включите «Рой» и ведите стаю прямо на чудовище. У вылета своё сохранение.')
  text('go','На перехват')
 }
 if(pitTest||spaceTest){
  const id=pitTest?'pitLink':'spaceLink'
  $(id).href='index.html';text(id,'В кампанию')
  text('go',pitTest?'Прерванный пуск':'Во Внешний пояс')
  text('story',(pitTest?'На севере заработали древние машины. Выясните, куда уходит энергия стартового стола.':'Пять секторов за Дельтой. Сохраните караван и пробейте оборону Кольца.')+' У этого вылета своё сохранение.')
 }
 if(tacticalTest){
  $('trialLink').href='index.html';text('trialLink','В кампанию')
  text('story','Испытательный вылет у переправы. Нанотактика: замедлите бой, выберите цель, добавьте импульс и ракетный залп или «Комету». Это отдельное испытание; кампания и её развитие не меняются.')
  text('go','В бой · нанотактика')
 }
 if(colTest){$('spaceLink').href='index.html';text('spaceLink','В кампанию');text('story','Внутри древнего крейсера уцелели два прохода. Найдите зал памяти через боковую галерею или разберите шов резаком. Этот вылет сохраняется отдельно.');text('go','Войти в корпус')}
 if(saved){
  try{
   const a=restore(saved)
   if(!acceptsMode(a))throw Error('flight save')
   text('go',a.mode==='won'?(a.quarryDone?'На орбиту':'Выбрать главу'):'Продолжить')
   text('story',a.mode==='victory'?'Кольцо пройдено':a.mission?missionPhase(a)+' · '+task(a):clash&&a.entryScene?'Перехват · У вас уже есть Рой и «Комета».':a.mode==='won'?(a.quarryDone?'Старт состоялся. Впереди Внешний пояс.':'Вы прошли Дельту. Ваш корабль готов к вылету в карьер или на орбиту.'):task(a)+' · Аккумуляторы '+count(a)+'/3')
  }catch{saved=null;$('new').hidden=true}
 }
}
header()
function record(){
 if(s.mode==='lost'||s.ending&&s.mode!=='won')return
 // A displaced Nano tab must not overwrite the snapshot either: an old
 // smaller snapshot could otherwise discard a legitimate newer budget.
 if(tactical&&(tactical.busy?!tacticalLedgerCurrent():!writeTacticalLedger())){lastId=s.saveId;return}
 if(saved&&!drill&&!get(slot+'.pre091')){
  try{if(!JSON.parse(saved).ballistics91&&!store(slot+'.pre091',saved)){lastId=s.saveId;tell('Освободите место для копии вылета. Прежнее сохранение осталось на месте.');return}}catch{}
 }
 if(saved&&slot!=='salvo08'&&!storm&&!get(slot+'.pre08')){
  try{if(JSON.parse(saved).insight==null&&!store(slot+'.pre08',saved)){lastId=s.saveId;tell('Не удалось сохранить копию. Освободите место для новой версии.');return}}catch{}
 }
 saved=snapshot(s);lastId=s.saveId
 if(!store(slot,saved))tell('Нет доступа к памяти. Прогресс хранится до закрытия страницы.')
}
function tell(t){s.notice=t;s.until=s.t+3.4}
function reset(){
 if(stopTactical())releaseInputPointers()
 cancelPoint();keys.clear();holds.clear();joy=aim=pinch=null
 $('joy').style.transform='';$('joy').firstElementChild.style.transform=''
 if(s)s.latch=false
 for(const k of Object.keys(one))delete one[k]
 v.aim=null;lag=0
}
function orientation(){
 const need=!!s&&innerHeight>innerWidth&&(touch||innerWidth<740)
 $('rotate').hidden=!need
 if(need){if(frameProbe)frameProbe.cut();reset();hush()}
}
async function landscape(){
 if(!touch)return
 try{if(!document.fullscreenElement)await $('deck').requestFullscreen()}catch{}
 try{await screen.orientation.lock('landscape')}catch{}
}
function resume(){
 if(frameProbe){if(s)frameProbe.configure(s,v);frameProbe.cut()}
 frameReportView=null
 opened='';$('shade').hidden=true;$('hud').inert=false;reset();clock=performance.now()
 if(s)startSound(sound,music)
}
const regularCampaign=()=>orbitSlot==='deltaOrbit'
function openUnified(data,chapter=false){
 const fail=t=>{
  if(s&&opened!=='won'){tell(t);return}
  let note=panel.querySelector('[data-orbit-error]')
  if(!note){
   note=document.createElement('p');note.dataset.orbitError='';note.setAttribute('role','alert')
   const first=panel.querySelector('.row');if(first)first.after(note);else panel.append(note)
  }
  if(note.textContent!==t)note.textContent=t
  note.scrollIntoView({block:'nearest'})
 }
 // Never replace a different or more advanced experimental sortie automatically.
 const version=chapter==='v1'?1:chapter?2:null
 const slot=version===2?chapterSlotV2:version===1?chapterSlot:profileSlot,hash=version===2?'#chapterOrbitV2':version===1?'#chapterOrbit':'#unifiedOrbit'
 const existing=get(slot)
 if(existing){
  try{const save=JSON.parse(existing);if(validOrbitSave(save)&&(save.chapter?.version??null)===version){location.href='classic.html'+hash;return}}catch{}
  fail('Сохранение нового вылета повреждено. Классическая Орбита доступна.');return
 }
 if(version===1){fail('Прежний сюжетный вылет не найден.');return}
 try{
  if(store(slot,JSON.stringify(chapter?chapterOrbitSave(data):unifiedOrbitSave(data))))location.href='classic.html'+hash
  else fail('Не удалось записать новый вылет. Классическая Орбита доступна.')
 }catch(err){console.error(err);fail('Не удалось сохранить профиль. Классическая Орбита доступна.')}
}
function orbit(){location.href='classic.html#'+(radarTest||grottoTest||storm||range||clash||trial?orbitSlot:'orbit')}
function enter(data,freshLab=false){
 if(!acceptsMode(data))throw Error('flight save')
 if(frameProbe)frameProbe.reset()
 if(tactical){
  stopTactical()
  if(!isLab(data))throw Error('tactical save')
  if(!tacticalLedgerCurrent()&&ledgerStale){
   if(s&&opened){if(!panel.querySelector('[data-ledger-stale]')){const note=document.createElement('p');note.dataset.ledgerStale='';note.textContent=staleTacticalMessage;panel.append(note)}return}
   throw Error('tactical ledger changed')
  }
  if(!freshLab&&!recoverLab(data,parseTacticalLedger(ledgerSeen)))throw Error('tactical save')
  if(!freshLab&&s&&isLab(s)&&s.mode==='lost')data.tacticalLab.reserve=Math.min(data.tacticalLab.reserve,s.tacticalLab.reserve)
  tactical.bind(data)
 }
 s=data;pitError=null;pitInputFrozen=false;warmPit();lastId=s.saveId;$('menu').hidden=true;$('hud').hidden=false
 v.reset();v.zoom=storm?1.31:1.09;v.lens.state=null
 if(pitResize&&!pitBlocked())resizeView()
 resume();orientation();v.draw(s,0);hud()
}
function nextChapter(data,north=false){
 if(!store(slot+'.launch098',snapshot(data))){
  const hint=document.createElement('p');hint.textContent='Не хватает места для копии вылета. Освободите место и повторите переход.';panel.append(hint);return
 }
 enter(north?resumeLaunch(data):toOrbit(data));record()
}
async function launch(fresh=false){
 if(busy)return
 busy=true;void landscape();startSound(sound,music)
 const btn=$('go');btn.disabled=true;text('go','Загрузка…')
 try{
  if(!await loaded)throw Error('art')
  // Continue is a new, explicit read of the shared Nano slot; a tab left
  // on the menu must not assume its cached absence means a new trial.
  let freshNano=false
  if(tactical){
   captureTacticalLedger()
   if(!fresh){saved=get(slot);if(saved)try{if(!acceptsMode(restore(saved)))throw Error('flight save')}catch{saved=null}}
   freshNano=fresh||(!saved&&ledgerSeen==null)
  }
  const data=!fresh&&saved?restore(saved):labMode?startLab():pitTest||spaceTest?exercise(spaceTest):radarTest?radar():grottoTest?grotto():drill?intercept():storm?wildfire():range?rangeFlight():clash?breach():trial?estuary():create()
  if(!acceptsMode(data))throw Error('flight save')
  if(tacticalTest){
   if(!isLab(data))throw Error('tactical save')
   if(freshNano)writeTacticalLedger(data,false,true)
   else if(parseTacticalLedger(ledgerSeen)?.pending===true){
    // As before, interrupted plans never resume or restore charge. Settle
    // the recovered zero explicitly; another live tab is displaced, not
    // silently allowed to write its old pending transaction later.
    recoverLab(data,parseTacticalLedger(ledgerSeen));writeTacticalLedger(data,false,true)
   }
  }
  if(pitBlocked(data))await preparePit()
  if(data.mode==='victory'){s=data;finish();return}
  if(labMode&&['won','victory'].includes(data.mode)){s=data;finish();return}
  if(data.mode==='won'){
   if(regularCampaign()||pitTest||spaceTest){
    const el=dialog('won','Орбита','Дельта пройдена')
    el('p',data.hive.gift?'На орбите вы сохраните корабль, вооружение, Рой и ангар. Старые вылеты доступны отдельно.':'На орбиту вы отправитесь на своём корабле со всеми установленными модулями. Старые вылеты доступны отдельно.')
    const g=row()
    if(!data.quarryDone)button(g,'В карьер · мой корабль',()=>nextChapter(data,true),'main')
    button(g,'На орбиту · мой корабль',()=>nextChapter(data),'main')
    if(get(chapterSlotV2))button(g,'Архив · расширенная глава',()=>openUnified(data,true))
    if(get(chapterSlot))button(g,'Продолжить прежний сюжет',()=>openUnified(data,'v1'))
    button(g,get(profileSlot)?'Продолжить вылет с Роем':'Внешний пояс с Роем',()=>openUnified(data))
    button(g,'Классическая Орбита',orbit)
    button(g,'В меню',()=>location.reload())
   }else orbit()
   return
  }
  if(!data.mission||data.mission.orbit)abandonPit()
  enter(data,freshNano)
  if(fresh||!saved)record()
 }catch(err){
  console.error(err);text('story','Не удалось открыть вылет. Обновите страницу или начните сначала.');text('go','Повторить')
 }finally{busy=false;btn.disabled=false}
}
$('go').onclick=()=>launch()
function dialog(kind,title,sub,wide=false){
 if(frameProbe){if(s)frameProbe.configure(s,v);frameProbe.cut()}
 frameReportView=null
 reset();hush();opened=kind;$('shade').hidden=false;$('hud').inert=true;panel.classList.toggle('wide',wide);panel.classList.toggle('hangar',false);panel.setAttribute('aria-label',title)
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
 const el=dialog('fresh','Начать заново?',colTest?'Спящий колосс':'Дельта')
 el('p',colTest?'Начнётся новый вылет к крейсеру. Основная кампания сохранится.':tacticalTest?'Заново начнётся только испытание нанотактики. Основная кампания останется на месте.':pitTest||spaceTest?'Заново начнётся только выбранный вылет. Сохранение основной кампании останется на месте.':storm?'Повторить вылет у переправы? Сохранения основной кампании останутся на месте.':range?'Начать заново только этот боевой вылет?':clash?'Начать перехват заново? Сохранения основной кампании и залива останутся на месте.':trial?'Заново начнётся только вылет в залив. Основная кампания сохранится.':'Новый вылет заменит контрольную точку Дельты. Прежняя кампания останется в отдельном слоте.')
 const g=row();button(g,'Начать',()=>{resume();launch(true)},'main');button(g,'Отмена',resume)
}
function guide(){
 const el=dialog('guide','Управление','Бортовой справочник')
 if(tacticalTest)el('p','Нанотактика или Z: выберите цель на поле либо кнопкой выбора, добавьте одно или два действия и нажмите «Исполнить». Запас расходуется в реальном времени; при его исчерпании план отменяется. Импульс на короткое время останавливает обычную цель. Ракеты и «Комета» сохраняют прежние свойства. Escape или «Отмена» отменяют план.')
 el('p','Увидели «Отразить» — нажмите один раз. Защита дождётся ракеты и вернёт её противнику. Повторным нажатием можно выпустить импульс сразу. Если враг отменил пуск, заряд сохранится.')
 el('p',touch?'Ведите пальцем по полю, чтобы лететь. Другим пальцем удерживайте кнопку оружия. Потяните её в сторону цели, чтобы выбрать направление. Без отклонения орудие само наводится.':'WASD или стрелки — полёт. Удерживайте левую кнопку мыши или пробел для стрельбы. Курсор задаёт направление. Клавиша F включает прицел «Кометы». Рывок — Shift, импульс — Q, турель — T.')
 el('p','У дока нажмите «Запуск», над рудой — «Добыча». Обе команды выполняет E. Автоматика подведёт корабль к причалу. Если вас схватили, удерживайте резак.')
 el('p','После трёх улучшений в ангаре откройте «Пилот» и выберите навык. Очки развития дают за бои, добычу, аккумуляторы, руины и помощь Иве. В затишье можно сменить специализацию или снять последнее купленное улучшение в каждой ветке.')
 el('p','После ремонта летите к арсеналу. На карте выберите маршрут. Стрелка у ангара означает, что хватает ресурсов на улучшение. В ангаре установите рельсу или ракеты. Улучшения требуют очков развития и сплава. Красный круг предупреждает о залпе. Можно уйти из круга, сменить высоту или сбить наводку импульсом.')
 el('p','На высоте можно пройти над перевалами и уйти от наземных пушек. Следите за розовыми метками перехватчиков. Для стыковки и добычи нужно снизиться.')
 el('p','Нажмите «Комета» или F, затем коснитесь поля. Удерживайте палец, чтобы поправить прицел, отпустите для выстрела. Пунктир показывает, где может оказаться противник. Повторное нажатие кнопки отменяет прицел. Можно сразу провести пальцем от кнопки на поле и отпустить над целью.')
 el('p','При выборе точки время замедляется на 1,1 секунды. Полный запас восстанавливается за 4,4 секунды без прицела. Взрыв «Кометы» сбивает пролетающие через него управляемые ракеты.')
 el('p','Когда кнопка импульса подсветится бирюзовым, нажмите её, чтобы вернуть ближайшую ракету тому, кто её выпустил. Если нажать раньше, импульс просто собьёт ракеты в зоне действия.')
 el('p','Добудьте руду для опор. Над сушей нажмите «Осада» или G. Выберите «Залп», затем точку. Чтобы взлететь, снова нажмите кнопку посадки или отклоните джойстик. После удара по базе ждите перехватчиков.')
 el('p','После ремонта система сбрасывает по две ловушки, с улучшением — по пять. На месте сброс невозможен. Летите от ракет, чтобы сбросить их. Во время захвата нажмите «Отразить» или проведите пальцем с кнопки огня на «Отразить». Пока противник целится, жёлтая дуга показывает его направление. Красная указывает на летящую ракету. ПВО турели перехватывает управляемые ракеты. Из круга обстрела и сектора клешней уходите рывком. У шагохода крепкая лобовая броня. «Комета» пробивает её с любой стороны.')
 if(s?.hive?.gift)el('p','«Рой» или V — рассыпаться на части. Ведите стаю прямо на цель, держите огонь для плотной атаки. Ещё одно нажатие собирает корабль. Собранная масса усиливает Рой до конца превращения.')
 el('p','В паузе выберите «Кабина». Влево и вправо — поворот на месте или в движении. Вперёд и назад — тяга. На телефоне выберите «Кабина с наклоном» и держите экран под удобным углом. Наклоните верхний край от себя для разгона. Джойстик имеет приоритет.')
 el('p','Через 6 секунд без урона откройте паузу для полевого ремонта. Единица сплава восстанавливает до 10 единиц корпуса. За раз можно потратить до трёх. В доке ремонт бесплатный.')
 el('p','Найдите обсерваторию. В паузе выберите «Орбитальный удар» и укажите точку в пределах 1100 м. После выбора цели расходуются 4 единицы сплава. За 2,6 секунды выйдите из голубого круга или наберите высоту. Повторный удар доступен через 55 секунд.')
 el('p','Над горящими обломками поднимитесь выше. В сухую погоду огонь может перекинуться на соседний участок. Ливень гасит пожар.')
 el('p','Зелёный круг у гнезда предупреждает о кислоте. Поднимитесь выше или покиньте круг. Если кислота попала на корпус, пролетите низко над водой.')
 el('p','Камера за кормой поворачивает вслед за носом. Вперёд — тяга, в стороны — поворот. C меняет вид, R — высоту. Карта — M, ангар — U.')
 button(row(),'Понятно',resume,'main')
}
$('guide').onclick=guide
const localReport='Отчёт остаётся здесь. Игра его никуда не отправляет.'
function syncFrameProbe(){
 const probe=frameProbe,view=frameReportView
 if(!probe||!s||!probe.configure(s,v))return
 if(view?.probe===probe&&view.d.isConnected){view.a.value=probe.report();view.note.textContent=localReport}
}
function frameReport(el){
 const probe=frameProbe
 if(!probe)return
 const d=el('details','');d.className='frame-report'
 const h=document.createElement('summary');h.textContent='Результаты диагностики кадров';d.append(h)
 d.addEventListener('toggle',()=>{
  if(!d.open||!d.isConnected||frameProbe!==probe)return
  syncFrameProbe()
  if(d.children.length>1)return
  const a=document.createElement('textarea')
  a.readOnly=true;a.setAttribute('aria-label','Отчёт диагностики кадров')
  a.value=probe.report();d.append(a)
  button(d,'Копировать отчёт',async()=>{
   syncFrameProbe();const value=a.value
   try{if(!navigator.clipboard)throw Error();await navigator.clipboard.writeText(value);if(a.value===value)note.textContent='Скопировано.'}
   catch{syncFrameProbe();a.focus();a.select();note.textContent='Текст выделен. Скопируйте его из меню телефона или Ctrl+C.'}
  })
  const note=document.createElement('small');note.textContent=localReport;d.append(note)
  frameReportView={probe,d,a,note}
 })
}
function pause(focusDiagnostic=false){
 if(!s||s.mode!=='play')return
 const el=dialog('pause','Пауза',s.mission?missionPhase(s):'Дельта  /  '+count(s)+' из 3')
 if(s.fixed)el('p',defences(s))
 el('p',task(s,touch)+'. Цель — '+target(s).label+' · '+Math.round(dist(s.p,target(s)))+' м.')
 const g=row()
 if(uplink(s))button(g,'Орбитальный удар · 4 сплава',()=>{resume();choosePoint();if(placing){placing.orbital=true;preview()}})
 const cost=repairCost(s)
 if(cost)button(g,'Ремонт +'+Math.min(10*cost,Math.ceil(s.maxHp-s.p.hp))+' · сплав −'+cost,()=>{if(patchHull(s)){record();resume();tell('Корпус отремонтирован')}})
 if(!anchor(s.hive)&&!inMemory(s.hive)){
  button(g,v.cockpit?'Вид сверху':'Кабина',()=>{view(v.cockpit?0:2);resume()})
  if(touch){
   button(g,sensor?'Отключить наклон':'Кабина с наклоном',sensors)
   if(sensor)button(g,'Задать нейтральное положение',()=>{view(2);resume()})
  }
 }
 if(colTest)button(g,'В кампанию',()=>location.assign('index.html'))
 if(storm||range)button(g,'Повторить испытание',()=>$('new').onclick())
 if(clash)button(g,'Повторить перехват',()=>$('new').onclick())
 button(g,'Продолжить',resume,'main');button(g,'Управление',guide)
 if(['flight','lesson'].includes(s.hive.stage))button(g,'Вернуться в Дельту',()=>{withdraw(s);record();resume()})
 button(g,swap?'Оружие справа':'Оружие слева',()=>{swap=!swap;store('leftTools',String(!swap));header();pause()})
 button(g,sound?'Звук включён':'Звук выключен',()=>{sound=!sound;store('sound',String(sound));startSound(sound,music);pause()})
 button(g,music?'Музыка включена':'Музыка выключена',()=>{music=!music;store('deltaMusic',music?'1':'0');pause()})
 button(g,'Графика · '+quality[v.quality],()=>{
  setQuality((v.quality+1)%3);store('surfaceQuality',quality[v.quality])
  v.draw(s,0);pause()
 })
 const diag=button(g,'Диагностика кадров · '+(frameProbe?'вкл.':'выкл.'),()=>{
  frameProbe=frameProbe?null:new FrameProbe(flight,$('menu').querySelector('nav span')?.textContent?.trim());pause(true)
 })
 diag.setAttribute('aria-pressed',String(!!frameProbe))
 frameReport(el)
 button(g,'В меню',()=>{if(!s.entryScene&&!scene(s.hive))record();s=null;abandonPit();resume();releaseInputPointers();if(pitResize)resizeView();$('menu').hidden=false;$('hud').hidden=true;header()})
 if(v.render.cpu)el('p','Браузер включил программную графику. Объёмные модели сохранены, отражения упрощены.')
 else if(v.quality===0&&v.eco)el('p','Графика упрощена для плавного полёта. Нажмите «Графика», чтобы вернуть высокую детализацию.')
 el('p','Игра запоминает ремонт, получение снаряжения, покупки и выполнение задач. При выходе в меню во время полёта игра сохраняет текущую позицию.')
 if(focusDiagnostic===true)diag.focus()
}
$('pause').onclick=pause
function map(){
 if(!s||s.ending||s.entryScene||scene(s.hive)||inMemory(s.hive))return
 if(s.mission){
  const el=dialog('map',missionPhase(s),task(s),true)
  const opts=options(s)
  if(opts.length){
   for(const [key,title,desc] of opts){
    const b=button(row(),title+' · '+desc,()=>{if(decision(s,key)){record();resume()}})
    if(key==='ghost'&&s.ore<5)b.disabled=true
   }
  }else{
   const group=el('div','');group.className='track'
   const c=document.createElement('canvas');c.width=c.height=608;group.append(c);drawChart(c.getContext('2d'),s)
   const t=document.createElement('p');group.append(t)
   t.textContent=s.mission.goal.label+' · '+Math.round(dist(s.p,s.mission.goal))+' м. '+(s.mission.tip||'')+'\nЗолотой маяк указывает цель. Бирюзовый треугольник — ваш корабль.'
  }
  button(row(),'В полёт',resume,'main')
  return
 }
 const planner=s.armed&&s.carrying<0&&count(s)<3
 const el=dialog('map',planner?'Выберите маршрут':'Карта Дельты','Дельта  /  '+count(s)+' из 3',true)
 const grid=el('div','');grid.className='route'
 const c=document.createElement('canvas');c.width=c.height=608;grid.append(c);chart(c.getContext('2d'),s)
 const a=document.createElement('aside');grid.append(a)
 const info=document.createElement('span');a.append(info)
 const msg=['Сбейте два узла на флангах. Первый удар по реактору нанесите «Кометой».','Крыланы атакуют группами. Маневрируйте и бейте по стае в момент сближения.','У радара включите резак. Ложная команда ненадолго остановит колонну.','Быстрая установка турелей','Увеличенная дальность наведения','Ускоренное восстановление щита','Крылан-спутник']
 const free=planner
 info.textContent=free&&!s.seekKit?msg[s.way]:task(s)
 if(free&&s.way<3&&!s.seekKit){
  const perk=document.createElement('span');perk.className='perk'
  perk.textContent='После доставки '+powers[s.way][0].toLowerCase()+powers[s.way].slice(1);a.append(perk)
 }
 if(free)for(let [i,name] of [...names,...ruins.map(a=>a.label)].entries()){
  const done=i<3?s.delivered[i]:s.found.includes(i-3)
  const b=button(a,(done?'✓ ':'')+name,()=>{s.way=i;s.seekKit=false;s.hive.marked=false;s.hive.manualRoute=true;s.hive.returning=false;record();map()},s.way===i&&!s.seekKit?'pick':'')
  b.disabled=done
 }
 if(s.armed&&s.hive.found&&!s.hive.won&&s.carrying<0)button(a,s.hive.stage==='battle'?'Разломы':'Сигнал Ивы',()=>{s.hive.marked=true;s.hive.manualRoute=false;s.hive.returning=true;record();resume()},'pick')
 if(free&&!s.siegeUnlocked&&s.rocks.length)button(a,'Опоры',()=>{s.seekKit=true;s.hive.marked=false;record();map()},s.seekKit?'pick':'')
 if(s.armed)button(a,available(s)?'Ангар ↑':'Ангар',upgrade)
 button(a,'В полёт',resume,'main')
 for(let j=0;j<3;j++)if(s.delivered[j]){
  const p=document.createElement('span');p.textContent='✓ '+powers[j];a.append(p)
 }
}
$('map').onclick=map
function upgrade(){
 if(!s||s.mode!=='play'||s.ending||s.entryScene||scene(s.hive))return
 if(!s.armed){tell('Ангар откроется после арсенала');return}
 const back=opened==='map'?map:null
 dialog('tree','Ангар','Развитие корабля',true)
 panel.classList.toggle('hangar',true)
 panel.setAttribute('aria-label','Ангар')
 workshop(s,panel,button,record,resume,back)
}
$('tree').onclick=upgrade
function finish(){
 hush()
 if(s.mode==='lost'){
  const el=dialog('lost','Корабль потерян','Дельта  /  '+count(s)+' из 3')
  const [weapon,hint]=cause(s)
  el('p',weapon+' · Последний удар по корпусу −'+(s.finalHit||Math.max(0,(s.hitLog?.n||0)-(s.hitLog?.shield||0))))
  el('p',hint)
  if(s.fixed)el('p',defences(s))
  el('p','После повтора у вас будет 2,8 с защиты'+(s.fixed?' и готовый рывок.':'.'))
  const g=row();button(g,'От контрольной точки',()=>enter(retry(saved)),'main')
  button(g,'В меню',()=>location.reload());frameReport(el)
  return
 }
 record()
 if(labMode){
  const el=dialog('won','Испытание завершено',colTest?'Спящий колосс':'Нанотактика');el('p','Этот вылет сохранялся отдельно. Прогресс основной кампании не менялся.');button(row(),'В меню',()=>location.reload(),'main');frameReport(el);return
 }
 const done=s.mode==='victory'
 const el=dialog('won',done?'Кольцо открыто':'Курс на орбиту',done?'Караван прошёл через Кольцо':'Дельта · эвакуация')
 if(done){
  const m=s.mission
  el('p','За Кольцо вышло транспортов — '+(m.saved||0)+' из 3.')
  if(get(slot+'.launch098'))button(row(),'Снова на орбиту',()=>{const a=restore(get(slot+'.launch098'));enter(toOrbit(a));record()},'main')
  el('p',(m.route==='rescue'?'«Искра» добралась до Кольца. ':m.route==='jam'?'Погоня потеряла след. ':'Подмена кода удалась. ')+'Сбито целей за вылет — '+s.kills+'.')
 }else{
  el('p','На связь вышла «Искра». Впереди пять секторов. Все улучшения, дар Ивы и управление кораблём остаются с вами.')
  button(row(),'Во Внешний пояс',()=>nextChapter(s),'main')
 }
 button(row(),'В меню',()=>location.replace('index.html'));frameReport(el)
}
function dispatch(){
 if(s.brief){
  const b=s.brief;delete s.brief
  const el=dialog('brief',b.title,missionPhase(s))
  el('p',b.body)
  button(row(),'В полёт',resume,'main');record()
 }else if(s.decide){s.decide=false;map()}
}
function cancelPoint(){
 placing=null;v.bombSight=null;delete one.point
}
function choosePoint(){
 if(pitBlocked()||tactical?.busy)return
 if(placing){cancelPoint();return}
 if(!s.armed||s.grip||s.ending||s.entryScene||scene(s.hive)||nano(s.hive)||s.hive.stage==='flight')return
 if(s.hive.stage==='lesson'&&!s.hive.rig){tell('Сначала поставьте орудие на чашу');return}
 aim=null;one.fire=false
 placing={rig:s.hive.rig}
 preview()
}
function preview(){
 if(!placing)return
 const p=s.p,h=s.hive
 if(placing.rig!==h.rig||s.grip||s.entryScene||s.ending||scene(h)||nano(h)){cancelPoint();return}
 const u=h.rig?h.angle:p.dir,d=h.rig?442:225
 const world=placing.x==null?{x:p.x+d*Math.cos(u),y:p.y+d*Math.sin(u)}:aimPoint(s,v.lens,placing.x,placing.y)
 v.bombSight={...profile(s,world),locked:placing.id!=null}
 if(placing.orbital)Object.assign(v.bombSight,{r:188,range:1100,time:2.6,ready:uplink(s),inRange:dist(p,world)<=1100,second:false})
}
function setPoint(e){
 if(Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)){
  placing.x=e.clientX;placing.y=e.clientY
 }
 preview()
}
function sendPoint(e){
 if(e.type==='pointercancel'){cancelPoint();return}
 setPoint(e)
 const b=v.bombSight
 if(!b)return
 if(!b.inRange||!b.ready&&!(b.rig&&s.hive.stand<1&&s.t>=s.hive.volley)){
  placing.id=null;return
 }
 const slot=placing.orbital?'orbital':'point'
 cancelPoint();one[slot]={x:b.x,y:b.y}
}
$('flight').oncontextmenu=e=>e.preventDefault()
const cmd={KeyG:'siege',KeyV:'swarm',KeyE:'use',KeyQ:'pulse',KeyR:'height',KeyT:'tower',ShiftLeft:'dash',ShiftRight:'dash'}
const panelKey={KeyM:map,KeyU:upgrade,KeyC:()=>camera(),Escape:pause,Equal:()=>zoom(1.2),Minus:()=>zoom(1/1.2)}
function toggleUse(){if(s&&!pitBlocked()){s.latch=!s.latch;if(!context(s))s.latch=false}}
let sensor=false,zero=null,axis=[0,0],sampleAt=-Infinity,rotation
function sample(e){
 if(pitBlocked()||tactical?.busy||!sensor||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return
 const angle=screen.orientation?.angle??window.orientation??0
 const q=axes(e.beta,e.gamma,angle)
 if(!zero||angle!==rotation){zero=q;rotation=angle;axis=[0,0]}
 const a=tilt(q,zero)
 axis=axis.map((x,j)=>x*.68+a[j]*.32);sampleAt=performance.now()
}
function view(mode){
 v.cockpit=mode===2;v.chase=mode!==0;zero=null;sampleAt=-Infinity
 text('camera',['За кормой','Кабина','Сверху'][mode]);reset()
}
function camera(){
 view(v.cockpit?0:v.chase?2:1)
 tell(v.cockpit?'Кабина · Вперёд и назад — тяга, в стороны — поворот':v.chase?'Вперёд — тяга. В стороны — поворот.':'Свободный курс')
}
async function sensors(){
 if(sensor){sensor=false;removeEventListener('deviceorientation',sample);pause();return}
 try{
  const D=window.DeviceOrientationEvent
  if(!D||D.requestPermission&&await D.requestPermission()!=='granted')throw Error()
  if(opened!=='pause')return
  sensor=true;view(2);addEventListener('deviceorientation',sample);resume()
  tell('Держите телефон удобно. Это нейтральное положение.')
  setTimeout(()=>{if(sensor&&performance.now()-sampleAt>800&&!opened)tell('Нет данных датчика. Используйте джойстик.')},1800)
 }catch{if(opened==='pause')panel.append('Датчик недоступен. Джойстик работает.') }
}
function zoom(k){v.zoom=Math.max(.65,Math.min(3.55,v.zoom*k))}
$('camera').onclick=()=>{if(s&&!opened&&!pitBlocked()&&!tactical?.busy)camera()};$('plus').onclick=()=>{if(s&&!opened&&!pitBlocked()&&!tactical?.busy)zoom(1.22)};$('minus').onclick=()=>{if(s&&!opened&&!pitBlocked()&&!tactical?.busy)zoom(1/1.22)}
addEventListener('keydown',e=>{
 if(e.code==='Escape'&&opened&&!['lost','won'].includes(opened)){resume();return}
 if(!s||opened||!$('rotate').hidden)return
 if(e.repeat)return
 if(pitBlocked()&&e.code!=='Escape'){
  if(e.code==='KeyM'||e.code==='KeyU'){e.preventDefault();panelKey[e.code]()}
  else if(cmd[e.code]||panelKey[e.code]||['KeyF','Space','Enter','KeyX','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  return
 }
 if(tactical){
  // Preserve native button activation; these key events are not flight/fire.
  const native=e.target?.tagName==='BUTTON'&&['Enter','Space'].includes(e.code)
  if(e.code==='KeyZ'){e.preventDefault();toggleTactical();return}
  if(tactical.busy){
   if(e.code==='Escape'){e.preventDefault();reset();hud();return}
   if(native||e.code==='Tab')return
   const k={Digit1:'pulse',Digit2:'comet',Digit3:'rack'}[e.code]
   if(k){e.preventDefault();tactical.add(s,k);hud();return}
   if(e.code==='Enter'){e.preventDefault();commitTactical();return}
   e.preventDefault();return
  }
  if(native&&e.target===tacticalUI.mode)return
 }
 if(scene(s.hive)&&e.code!=='Escape'){
  if(e.code==='KeyE'||e.code==='Enter'){one.decision='enter';one.skip=true}
  if(e.code==='KeyX')one.decision='leave'
  return
 }
 if(e.code==='Escape'&&placing){cancelPoint();return}
 if(e.code==='KeyF'||e.code==='Space'&&s.hive.rig){e.preventDefault();choosePoint();return}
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
  if(!s||opened||pitBlocked()||tactical?.busy)return
  e.preventDefault();capturePointer(b,e.pointerId)
  holds.set(e.pointerId,name);fn(e)
 }
}
function armPoint(e){
 choosePoint()
 if(placing&&e.pointerType==='touch')placing.start={x:e.clientX,y:e.clientY,id:e.pointerId}
}
hold('fire',e=>{if(s.hive.rig){armPoint(e);return}
 cancelPoint();one.fire=true;aim={x:e.clientX,y:e.clientY,id:e.pointerId}})
hold('rescue',()=>{if(s.ending)one.cover=true;else one.rescue=true})
hold('use',toggleUse)
hold('switch',armPoint)
hold('rig',()=>{cancelPoint();one.siege=true})
hold('cloud',()=>one.swarm=true)
$('enter').onclick=()=>{if(s&&!opened&&!pitBlocked())one.decision='enter'}
$('leave').onclick=()=>{if(s&&!opened&&!pitBlocked())one.decision='leave'}
$('skip').onclick=()=>{if(s&&!opened&&!pitBlocked())one.skip=true}
for(let id of ['boost','pulse','height','tower'])hold(id,()=>one[id==='boost'?'dash':id]=true)
function motion(e){
 if(!joy||joy.id!==e.pointerId)return
 const dx=e.clientX-joy.x,dy=e.clientY-joy.y,r=Math.hypot(dx,dy),k=1/Math.max(r,34)
 joy.dx=dx*k;joy.dy=dy*k
 $('joy').firstElementChild.style.transform='translate('+joy.dx*23+'px,'+joy.dy*23+'px)'
}
function stick(e){
 if(joy||!s||opened||pitBlocked()||tactical?.busy)return
 e.preventDefault();capturePointer(e.currentTarget,e.pointerId)
 const j=$('joy').getBoundingClientRect()
 joy={x:e.clientX,y:e.clientY,dx:0,dy:0,id:e.pointerId}
 if(e.currentTarget===$('joy')){joy.x=j.left+j.width/2;joy.y=j.top+j.height/2;motion(e)}
 else $('joy').style.transform='translate('+(e.clientX-j.left-j.width/2)+'px,'+(e.clientY-j.top-j.height/2)+'px)'
}
$('joy').onpointerdown=stick
$('flight').onpointerdown=e=>{
 if(!s||opened||pitBlocked())return
 if(tactical?.busy){e.preventDefault();if(tactical.planning&&e.button===0){tacticalUI.pick(s,v,e.clientX,e.clientY);hud()}return}
 if(placing){
  e.preventDefault()
  if(e.button===2){cancelPoint();return}
  if(placing.id==null){capturePointer(e.currentTarget,e.pointerId);placing.id=e.pointerId;setPoint(e)}
  return
 }
 if(e.pointerType==='mouse'){
  capturePointer(e.currentTarget,e.pointerId);aim={id:e.pointerId,world:true,x:e.clientX,y:e.clientY};one.fire=true;return
 }
 if(joy){
  capturePointer(e.currentTarget,e.pointerId)
  pinch={id:e.pointerId,d:Math.hypot(e.clientX-joy.x,e.clientY-joy.y),z:v.zoom};return
 }
 stick(e)
}
addEventListener('pointermove',e=>{
 if(pitBlocked()||tactical?.busy)return
 // Tap then aim as before, or sweep directly from the weapon onto the field.
 const a=placing?.start
 if(a&&a.id===e.pointerId&&placing.id==null&&Math.hypot(e.clientX-a.x,e.clientY-a.y)>39)placing.id=a.id
 if(placing&&(placing.id===e.pointerId||placing.id==null&&e.pointerType==='mouse'))setPoint(e)
 if(pinch&&joy&&pinch.id===e.pointerId)v.zoom=Math.max(.65,Math.min(3.55,pinch.z*Math.hypot(e.clientX-joy.x,e.clientY-joy.y)/Math.max(30,pinch.d)))
 if(aim?.id===e.pointerId){
  if(!aim.world&&e.pointerType==='touch'&&$('pulse').classList.contains('answer')){
   const r=$('pulse').getBoundingClientRect()
   if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
    aim=null;one.fire=false;one.pulse=true;holds.set(e.pointerId,'pulse');return
   }
  }
  if(aim.world){aim.x=e.clientX;aim.y=e.clientY}
  else {aim.dx=e.clientX-aim.x;aim.dy=e.clientY-aim.y}
 }
 motion(e)
})
function end(e){
 captured.delete(e.pointerId)
 if(pitBlocked()||tactical?.busy)return
 if(placing?.start?.id===e.pointerId){
  const a=placing.start
  if(e.type==='pointercancel'||(placing.id===e.pointerId&&Math.hypot(e.clientX-a.x,e.clientY-a.y)<32))cancelPoint()
  else delete placing.start
 }
 if(placing?.id===e.pointerId)sendPoint(e)
 holds.delete(e.pointerId)
 if(joy?.id===e.pointerId){joy=pinch=null;$('joy').style.transform='';$('joy').firstElementChild.style.transform=''}
 if(aim?.id===e.pointerId){
  if(e.type==='pointercancel')one.fire=false
  else if(one.fire)one.releaseAngle=aimAngle()
  aim=null
 }
}
addEventListener('pointerup',end);addEventListener('pointercancel',e=>{if(s&&!pitBlocked()&&holds.get(e.pointerId)==='use')s.latch=false;end(e)})
addEventListener('wheel',e=>{if(s&&!opened&&!pitBlocked()&&!tactical?.busy)zoom(e.deltaY<0?1.13:1/1.13)})
function aimAngle(){
 if(!aim)return
 if(aim.world){const o=v.lens.world(aim.x,aim.y);return Math.atan2(o.y-s.p.y,o.x-s.p.x)}
 const {dx,dy}=aim
 if(Math.hypot(dx,dy)>13){const q=v.lens.input(dx,dy);return Math.atan2(q[1],q[0])}
}
function input(){
 if(pitBlocked())return {x:0,y:0,use:false,fire:false}
 if(tactical?.busy){
  // Recheck the shared revision before each actual command, not on every
  // neutral simulation tick. A queued command from a displaced tab dies.
  if(tactical.executing&&!tacticalLedgerCurrent()){
   tactical.cancel(s,performance.now(),ledgerStale?staleTacticalMessage:'Не удалось сохранить запас испытания');return {x:0,y:0,use:false,fire:false}
  }
  const cmd=tactical.take(s);return {x:0,y:0,use:false,fire:false,...(cmd?{tactical:cmd}:{})}
 }
 const down=(...k)=>Number(k.some(a=>keys.has(a)))
 let x=joy?.dx??down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
 let y=joy?.dy??down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
 const chase=v.chase&&!anchor(s.hive)&&!inMemory(s.hive)
 const sim=chase&&v.cockpit&&!nano(s.hive)
 if(sim&&sensor&&!joy&&!x&&!y&&performance.now()-sampleAt<500)[x,y]=axis
 const controls=sim?steer(s.p,x,y):null
 const reverse=sim?controls.reverse:chase&&y>.48
 if(sim){x=controls.x;y=controls.y}
 else if(chase){
  const u=s.p.dir+x*.313,k=Math.min(1,Math.hypot(x,y))*(y>.48?-1:1)
  if(y>.48){x=k*Math.cos(s.p.dir);y=k*Math.sin(s.p.dir)}
  else{x=k*Math.cos(u);y=k*Math.sin(u)}
 }
 const angle=aimAngle()??one.releaseAngle??(sim?s.p.dir:undefined)
 v.aim=angle
 preview()
 const i={x,y,turn:controls?.turn,reverse,preview:v.bombSight,...one,fire:!placing&&!!(aim||one.fire||down('Space')),aim:angle,use:!!(down('KeyE')||[...holds.values()].includes('use'))}
 for(const k of Object.keys(one))delete one[k]
 return i
}
function hud(){
 const h=s.hive,film=scene(h),other=h.stage==='flight'||h.stage==='lesson',swarm=nano(h)
 const p=s.p,t=s.t,ctx=context(s),cinema=s.entryScene||s.ending||film||s.mission?.phase==='trip'
 $('voice').hidden=!film
 $('mission').hidden=film
 if(film){
  text('words',sceneText(s));text('speaker',h.stage==='gift'&&t-h.since>=5.8?'Бортовой журнал':'Ива')
  $('enter').hidden=$('leave').hidden=h.stage!=='meet'
  $('skip').hidden=h.stage!=='gift'
 }
 $('rig').hidden=!s.armed||!s.siegeUnlocked||h.stage==='flight'||swarm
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
 const cleared=s.crossing?.cleared>t-3.2
 text('goal',cleared?'Переправа свободна · 4/4':task(s,touch))
 if(h.rig&&h.stand===1&&!placing&&h.stage!=='lesson'&&h.stage!=='battle')text('goal','«Залп» → точка на местности')
 $('boost').classList.toggle('wave',waveDashCue(s))
 text('phase',s.mission?missionPhase(s):s.fireDemo&&s.t<17?'Крушение':cleared?'Прорыв · '+Math.round(s.crossing.cleared-s.crossing.since)+' с':atRiver(s)?'Ракетный бой':other?'Память Ивы':h.stage==='battle'&&h.marked?'Прорыв · '+h.seals+'/3':s.entryScene?'Перехват':s.ending?'Дельта · Эвакуация':!s.fixed?'Авария · Двигатель':!s.armed?'Док в сети':'Аккумуляторы · '+count(s)+'/3')
 text('hp',Math.ceil(Math.max(0,p.hp))+' / '+s.maxHp+'  ◇ '+Math.ceil(p.shield))
 $('power').classList.toggle('critical',p.hp<=s.maxHp*.32)
 $('power').classList.toggle('hit',s.hitLog?.at>t-.28)
 text('level',h.rig?'Опоры':v.cockpit&&!other?Math.round(p.z)+' м':s.high?'134 м':'43 м')
 $('hpBar').style.width=100*Math.max(0,p.hp)/s.maxHp+'%';$('shBar').style.width=100*p.shield/s.maxShield+'%'
 const countReady=available(s),wait=s.rack?s.nextRack:s.nextFire
 text('tree',countReady?'Ангар ↑':'Ангар')
 $('tree').classList.toggle('available',countReady>0)
 text('switch',placing?'Отмена':s.nextComet>t?'Комета '+Math.ceil(s.nextComet-t):'Комета')
 $('switch').classList.toggle('on',!!placing)
 text('fire',swarm?'Сжать':h.rig?placing?'Отмена':h.primed?'Заряд':'Залп':s.rack?wait>t?'Ещё '+Math.ceil(wait-t)+' с':'Ракеты':'Рельса')
 $('fire').classList.toggle('on',!!aim||keys.has('Space')||!!placing&&h.rig)
 $('fire').style.backgroundImage='conic-gradient(#020d24a8 '+Math.max(0,(h.rig?h.volley:wait)-t)/(h.rig?s.mods[5].includes(2)?1.25:2.1:s.rack?5.4:s.mods[4].includes(0)?.42:.84)*360+'deg,transparent 0)'
 text('height',s.high?'↓ Ниже':'↑ Выше')
 text('use',ctx?.label||'Резак');$('use').classList.toggle('ready',!!ctx)
 for(const [id,title,at] of [['boost','Рывок',s.dashAt],['pulse','Импульс',s.pulseAt],['tower','Турель',s.towerAt]])text(id,t<at?Math.ceil(at-t)+' с':title)
 $('rescue').hidden=!s.evac?.open&&!(s.entryScene>1.3&&s.entryScene<6.4&&!s.rescued)
 if(!$('rescue').hidden)text('rescue',s.ending?((touch?'':'Пробел · ')+'«Комета» · Прикрыть  '+(3.42-s.evac.age).toFixed(1)+' с'):(touch?'':'E · ')+'Спасти пилота · отдать щит на 17 с')
 const cool=(p.flareAt||0)-t
 text('flares',!s.fixed||swarm||other||film?'':h.rig?'Ловушки отключены':cool>0?'Ловушки · '+Math.ceil(cool)+' с':'Ловушки × '+(s.mods[7].includes(0)?5:2)+(v.cockpit?' · '+Math.round(Math.hypot(p.vx,p.vy))+' м/с':' за сброс'))
 $('flares').classList.toggle('wait',cool>0||!!h.rig)
 const {cue,feedback,reverse,queued,urgent}=alertState(s)
 $('pulse').classList.toggle('answer',reverse)
 $('cast').classList.toggle('urgent',urgent)
 $('pulse').classList.toggle('armed',queued)
 if(reverse||queued)text('pulse',queued?'Взведён':'Отразить')
 const guideShot=cue||(s.orbital?'Орбитальный удар · '+Math.max(0,s.orbital.until-t).toFixed(1)+' с':'')||(s.coat>0?'Кислота · Низко над водой!':s.acid&&t<s.acid.land?'Кислота · Уйдите из круга':'')||(!s.strike&&s.capacitorAt>t-1?'Ловушки подзарядили щит':'')
 text('cast',film?'':s.evac?(s.evac.help?'07 · Этот на мне!':'Спасено транспортов · '+(s.survivors||0)+'/3'):s.entryScene?(s.rescued?'07 · Я прикрою!':s.entryScene<6.4?'07 · Кто-нибудь, снимите эту тварь!':''):urgent&&cue?cue:s.strike?'Залп через '+Math.max(0,s.strike.until-t).toFixed(1)+' с · '+(s.delivered[2]&&s.pulseAt<=t?'Импульс вернёт удар':'Смените высоту или курс'):guideShot?guideShot:s.capacitorAt>t-1?'Ловушки подзарядили щит':s.luredAt>t-1?'Ловушки увели ракету':omen(s)||(s.transmit>t?s.radio:s.suppressed>t?'Помехи · Щит не заряжается':''))
 const b=v.bombSight,log=s.hitLog
 const focus=b?.ready&&s.focus>0&&!inMemory(h)
 $('focus').hidden=!focus
 if(focus)$('focusBar').style.width=(s.focus/1.1*100)+'%'
 const signal=b?(!b.inRange?'Вне дальности · '+b.range+' м':!b.ready&&(!b.rig||h.stand===1)?'Идёт перезарядка':(b.locked?'Отпустите для удара':'Укажите точку')+' · '+b.time.toFixed(1)+' с · R '+b.r+' м'):''
 const loss=log&&t-log.at<1.1?['Удар −'+log.n,log.shield?'Щит −'+log.shield:'',log.n>log.shield?'Корпус −'+(log.n-log.shield):''].filter(Boolean).join(' · '):''
 const change=s.gain&&s.gain.t>t-2.8?'Сплав +'+s.gain.n+' · В запасе '+s.ore+(countReady?' · Доступно улучшение':''):''
 const rank=s.promotion?.at>t-3.1?s.promotion.reason+' · Очки развития +'+s.promotion.n:''
 text('toast',film||s.entryScene||s.evac?'':signal||loss||feedback?signal||loss||feedback:s.operation&&s.progress?'Выполняется · '+Math.floor(100*s.progress)+'%':s.grip?(s.hive.gift&&!s.hive.cool&&s.carrying<0?'Рой или резак · ':'Резак · ')+s.grip.toFixed(1)+' с':ctx&&!s.ending&&!s.entryScene?('Нажмите '+(touch?'«'+ctx.label+'»':'E · '+ctx.label)):s.until>t?s.notice:rank||change|| (t<7?(touch?(swap?'Курс слева · Огонь справа':'Курс справа · Огонь слева'):'WASD · курс    Пробел · огонь    E · действие'):''))
 if(tacticalUI){
  tacticalUI.update(s,v)
  if(ledgerStale){tacticalUI.mode.disabled=true;tacticalUI.mode.title=staleTacticalMessage;if(tacticalUI.modeNote.textContent!=='Другая вкладка · обновите')tacticalUI.modeNote.textContent='Другая вкладка · обновите'}
  else tacticalUI.mode.title='Нанотактика · Z'
 }
}
function loop(now){
 requestAnimationFrame(loop)
 let dt=Math.min(.13,(now-clock)/1000);clock=now
 if(opened||!s||!$('rotate').hidden||dt<0){if(frameProbe){if(frameReportView?.d.open)syncFrameProbe();frameProbe.cut()}return}
 if(waitPit())return
 if(pitResize)resizeView()
 const probe=frameProbe
 if(probe)probe.begin(now,s,v)
 const t0=probe?performance.now():0
 const dilation=v.bombSight?.ready&&!inMemory(s.hive)&&!s.entryScene&&!s.ending
 const reaction=touch&&!dilation&&$('pulse').classList.contains('answer')
 if(tactical){
  const before=tactical.busy,elapsed=tactical.frame(s,dt,now,dilation,reaction)
  if(before&&!tactical.busy){writeTacticalLedger();reset();releaseInputPointers()}
  lag+=elapsed
 }else lag+=flightTime(s,dilation,dt*(reaction?.76:1))
 while(lag>=1/60&&s.mode==='play'){
  const planner=!s.armed,wasFilm=scene(s.hive)
  const command=input();step(s,command);lag-=1/60
  if(tactical&&command.tactical){
   tactical.afterStep(s,command.tactical)
   if(!tactical.busy)writeTacticalLedger()
  }
  if(wasFilm!==scene(s.hive))reset()
  if(s.saveId!==lastId&&s.mode==='play')record()
  if(s.mode==='play'&&s.mission&&(s.brief||s.decide)){dispatch();break}
  if(planner&&s.armed&&s.mode==='play'){map();break}
  if(pitBlocked()){lag=0;break}
 }
 if(waitPit())return
 const t1=probe?performance.now():0
 for(const e of s.events){if(e.type==='tacticalResult')continue;event(e,s,v.lens);if(!['thunder','servo','ripple','decoy','cometfall','siege','radio','comet','cough','lift','dock','alert','cannon','shield','enemy','rebound'].includes(e.type))v.add(e)}
 s.events.length=0;if(!opened)mix(s)
 const t2=probe?performance.now():0
 v.draw(s,dt)
 const t3=probe?performance.now():0
 hud()
 if(probe){if(opened||s.mode!=='play')probe.cut();else probe.add(s,v,t0,t1,t2,t3,performance.now())}
 if(s.mode!=='play')finish()
}
addEventListener('resize',()=>{if(frameProbe)frameProbe.cut();if(tactical?.busy)reset();orientation();const resized=resizeView();if(s){if(resized)v.draw(s,0);if(frameProbe)syncFrameProbe()}})
addEventListener('pagehide',()=>{if(frameProbe)frameProbe.cut();if(tactical){reset();writeTacticalLedger()}abandonPit()})
addEventListener('blur',()=>{if(s&&!opened)pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&s&&!opened)pause()})
requestAnimationFrame(loop)
