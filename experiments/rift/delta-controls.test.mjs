// Run bridge, both pointer handlers and 60 Hz simulation. Substitute only platform services.
import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {cache,context,dock} from './dist/delta.mjs'
const html=readFileSync(new URL('./dist/index.html',import.meta.url),'utf8')
const events={},nodes=new Map(),storage=new Map([['survivor.rift.v1.skyline','old']])
let nextFrame,orientation
const noop=()=>{}
function fake(){
 return {hidden:false,style:{},firstElementChild:{style:{}},classList:{toggle:noop},children:[],
 setPointerCapture:noop,setAttribute:noop,getContext:noop,scrollTop:0,
 getBoundingClientRect:()=>({left:731,top:279,width:80,height:80}),
 append(...args){this.children.push(...args)},replaceChildren(){this.children=[]}}
}
for(const [,k] of html.matchAll(/\bid="([^"]+)"/g)){assert.ok(!nodes.has(k));nodes.set(k,fake())}
const id=k=>{assert.ok(nodes.has(k),k);return nodes.get(k)}
Object.assign(globalThis,{
 localStorage:{getItem:key=>storage.get(key),setItem:(k,v)=>storage.set(k,v)},
 document:{addEventListener:noop,getElementById:id,createElement:fake},
 screen:{orientation:{lock:async dir=>{orientation=dir}}},
 window:globalThis,innerWidth:844,innerHeight:390,matchMedia:()=>({matches:true}),
 requestAnimationFrame:cb=>{nextFrame=cb},addEventListener:(k,fn)=>{events[k]=fn}
})
const hook=registerHooks({load(url,ctx,next){
 if(url.endsWith('/dist/delta-view.mjs'))return {format:'module',shortCircuit:true,source:`
  import {Lens} from './lens.mjs'
  export const loaded=Promise.resolve(true),chart=()=>{}
  export class DeltaView{
   constructor(){this.lens=new Lens();this.render={cpu:false}}
   reset(){} resize(){} add(){}
   draw(s,dt){globalThis.current=s;this.lens.update(s,844,390,dt);globalThis.direction=this.aim}
  }`}
 if(url.endsWith('/dist/soundscape.mjs'))return {format:'module',shortCircuit:true,source:'export const startSound=()=>{},event=startSound,mix=startSound,hush=startSound'}
 return next(url,ctx)
}})
await import('./dist/bridge.mjs');hook.deregister()
let now
function tick(n=1){for(let j=0;j<n;j++)nextFrame(now+=17)}
function press(k,pointerId,clientX=771,clientY=283){
 const a=id(k);a.onpointerdown({currentTarget:a,pointerType:'touch',pointerId,clientX,clientY,preventDefault:noop})
}
test('Landscape, two independent fingers, quick tap, cutter, pause and orientation changes',async()=>{
 await id('go').onclick();now=performance.now()
 assert.equal(orientation,'landscape');const s=globalThis.current
 press('joy',1);press('fire',2,45,343)
 events.pointermove({pointerId:2,clientX:104,clientY:343})
 tick(12);assert.ok(s.p.vy<-20);assert.equal(s.manual,1);assert.equal(globalThis.direction,0)
 events.pointerup({pointerId:2});tick(6)
 assert.equal(globalThis.direction,undefined);assert.ok(s.p.vy<-30)
 s.fixed=true;s.rocks=[{x:s.p.x,y:s.p.y-48,cut:0}];assert.equal(context(s).key,'mine')
 press('use',3);tick(5);assert.ok(s.drill);assert.ok(s.p.vy<-35)
 events.pointercancel({type:'pointercancel',pointerId:3});tick(2);assert.ok(!s.drill)
 events.pointerup({pointerId:1})
 id('pause').onclick();const at=s.t;tick(8);assert.equal(s.t,at)
 events.keydown({code:'Escape'})
 globalThis.innerWidth=390;globalThis.innerHeight=844;events.resize();tick(9)
 assert.equal(id('rotate').hidden,false);assert.equal(s.t,at)
 globalThis.innerWidth=844;globalThis.innerHeight=390;events.resize()
 assert.equal(id('rotate').hidden,true)
})
test('Repair, route selection and workshop stop the simulation and preserve the original save',async()=>{
 const s=globalThis.current;s.fixed=false;s.ships=[];Object.assign(s.p,{x:dock.x,y:dock.y,vx:0,vy:0})
 now=performance.now();press('use',4);events.pointerup({pointerId:4});tick(155)
 assert.ok(s.fixed);Object.assign(s.p,{x:cache.x,y:cache.y})
 press('use',5);events.pointerup({pointerId:5});tick(60)
 assert.ok(s.armed);assert.ok(!id('shade').hidden)
 const at=s.t;tick(20);assert.equal(at,s.t)
 const button=(o,name)=>o.textContent===name?o:o.children?.map(e=>button(e,name)).find(Boolean)
 button(id('panel'),'Грот').onclick();assert.equal(s.way,1)
 const hangar=id('panel').children.find(e=>e.className==='route').children[1].children.find(a=>a.textContent?.startsWith('Ангар'))
 hangar.onclick()
 const explore=()=>button(id('panel'),'Изучить за 4 спл. и 1 очк.')
 assert.ok(explore());assert.equal(s.ore,4)
 explore().onclick()
 assert.equal(s.ore,0);assert.equal(s.insight,1);assert.deepEqual(s.mods[0],[0])
 button(id('panel'),'Оснащение').onclick()
 button(id('panel'),'Установить').onclick();assert.ok(s.rack)
 button(id('panel'),'Установить').onclick();assert.ok(!s.rack)
 assert.equal(storage.get('survivor.rift.v1.skyline'),'old')
 assert.equal(JSON.parse(storage.get('survivor.rift.v1.delta05')).way,1)
})

test('Landscape touch controls: listen, accept, deploy with a held stick, fire, steer and compress the swarm',()=>{
 events.keydown({code:'Escape'})
 const s=globalThis.current
 Object.assign(s.p,{x:2320,y:-870,vx:0,vy:0})
 press('use',6);events.pointerup({pointerId:6});tick(65)
 assert.ok(!id('voice').hidden);assert.equal(s.hive.stage,'meet')
 id('enter').onclick();tick(2)
 assert.equal(s.hive.stage,'flight');assert.ok(id('fire').hidden)
 id('pause').onclick()
 const button=(o,name)=>o.textContent===name?o:o.children?.map(e=>button(e,name)).find(Boolean)
 button(id('panel'),'Вернуться в Дельту').onclick()
 Object.assign(s.p,{x:0,y:3000,vx:0,vy:0})
 s.rocks=[{x:0,y:3000,r:34,cut:0}];press('use',6);events.pointerup({pointerId:6});tick(98)
 assert.ok(s.siegeUnlocked)
 press('joy',7);press('rig',8);events.pointerup({pointerId:8});tick(3)
 press('fire',9);events.pointerup({pointerId:9});tick(4);assert.equal(s.comets.length,0)
 press('flight',29,562,188);events.pointerup({pointerId:29});tick(55)
 assert.equal(s.hive.stand,1);assert.equal(s.comets.length,1)
 events.pointerup({pointerId:7});tick(3)
 Object.assign(s.hive,{gift:true,won:true,stage:'done'});tick(1);assert.ok(!id('cloud').hidden)
 press('cloud',10);events.pointerup({pointerId:10});tick(2)
 assert.ok(s.hive.left>0);assert.ok(!s.hive.rig)
 press('joy',11);press('fire',12);tick(10);assert.ok(s.p.vy<-20&&s.hive.squeeze)
 events.pointerup({pointerId:12});tick(4);assert.ok(!s.hive.squeeze&&s.p.vy<-20)
 events.pointerup({pointerId:11});press('cloud',13);events.pointerup({pointerId:13});tick(2)
 assert.equal(s.hive.left,0);assert.ok(id('meter').hidden)
})

test('The interception link accepts rescue and two-finger flight and leaves both story saves alone',async()=>{
 const stem='survivor.rift.v1.',original=storage.get(stem+'delta05')
 storage.set(stem+'estuary06','other')
 globalThis.location={search:'?flight=breach'}
 await import('./dist/bridge.mjs?intercept')
 assert.equal(id('go').textContent,'На перехват')
 await id('go').onclick();now=performance.now()
 tick(98);assert.ok(!id('rescue').hidden)
 press('rescue',23);events.pointerup({pointerId:23});tick(224)
 const s=globalThis.current
 assert.ok(s.rescued&&s.beast&&!s.entryScene)
 press('cloud',24);events.pointerup({pointerId:24});tick(3)
 press('joy',25,795,300);press('fire',26,55,334);tick(10)
 assert.ok(s.p.vx>0&&s.p.vy<0&&s.hive.squeeze)
 assert.equal(id('fire').textContent,'Сжать')
 assert.equal(storage.get(stem+'delta05'),original);assert.equal(storage.get(stem+'estuary06'),'other')
 assert.ok(JSON.parse(storage.get(stem+'breach07')).breach)
 // Pilot towards the victim using the same two held pointers. Check what
 // the bridge persisted automatically, not a manually constructed snapshot.
 const ore=s.ore
 for(let j=0;j<175&&s.beast;j++){
  const x=s.beast.x-s.p.x,y=s.beast.y-s.p.y,d=Math.max(68,Math.hypot(x,y))
  events.pointermove({pointerId:25,clientX:771+34*x/d,clientY:319+34*y/d})
  tick()
 }
 events.pointerup({pointerId:25});events.pointerup({pointerId:26})
 const saved=JSON.parse(storage.get(stem+'breach07'))
 assert.ok(!s.beast&&s.ore>=ore+8)
 assert.equal(saved.beast,null,'Reloading must not resurrect the predator')
 assert.ok(saved.ore>=ore+8&&saved.rescued&&saved.hive.carcass)
 assert.equal(storage.get(stem+'delta05'),original);assert.equal(storage.get(stem+'estuary06'),'other')
})

test('Quick flight: the stick stays live during placement and cancelled touches cost no round',async()=>{
 globalThis.location={search:'?flight=salvo'}
 const old=storage.get('survivor.rift.v1.delta05')
 await import('./dist/bridge.mjs?salvoTouch')
 await id('go').onclick();now=performance.now()
 const s=globalThis.current
 assert.ok(s.rangeFlight&&s.rack)
 press('joy',71,771,281);press('switch',72);events.pointerup({pointerId:72});tick(4)
 press('flight',73,510,183);tick(3);events.pointercancel({type:'pointercancel',pointerId:73})
 assert.equal(s.manual,0);assert.equal(s.comets.length,0)
 press('switch',72);events.pointerup({pointerId:72});tick(4)
 press('flight',74,534,186);events.pointermove({pointerId:74,clientX:549,clientY:199})
 tick(4);assert.equal(s.manual,0)
 events.pointerup({pointerId:74,clientX:549,clientY:199});tick(3)
 assert.ok(s.p.vy<-40);assert.equal(s.manual,1);assert.equal(s.comets.length,1)
 assert.ok(s.comets[0].tx>s.p.x+100)
 assert.equal(storage.get('survivor.rift.v1.delta05'),old)
 assert.ok(storage.has('survivor.rift.v1.salvo08'))
})

test('River crossing keeps both checkpoints and the quality switch does not advance flight',async()=>{
 globalThis.location={search:'?flight=wildfire'}
 const root='survivor.rift.v1.',before=['delta05','salvo08'].map(k=>storage.get(root+k))
 await import('./dist/bridge.mjs?wildfireTouch')
 await id('go').onclick();now=performance.now()
 const s=globalThis.current
 assert.ok(s.wildfire&&s.wrecks.length===1)
 assert.equal(JSON.parse(storage.get(root+'storm09')).wildfire,true)
 id('pause').onclick()
 const at=s.t
 const find=(o,name)=>o.textContent===name?o:o.children?.map(e=>find(e,name)).find(Boolean)
 for(const [a,b] of [['Авто','Высокая'],['Высокая','Экономная'],['Экономная','Авто']]){
  find(id('panel'),'Графика · '+a).onclick();tick(9)
  assert.equal(storage.get(root+'surfaceQuality'),b);assert.equal(s.t,at)
 }
 find(id('panel'),'Продолжить').onclick()
 now=performance.now();tick(72);assert.ok(!s.wrecks.length)
 assert.deepEqual(['delta05','salvo08'].map(k=>storage.get(root+k)),before)
})

test('Missile drill on touch keeps campaign saves untouched and permits a pulse while steering',async()=>{
 globalThis.location={search:'?flight=intercept'}
 const prefix='survivor.rift.v1.',other=['delta05','salvo08','storm09']
 const before=other.map(k=>storage.get(prefix+k))
 await import('./dist/bridge.mjs?interceptTouch')
 assert.equal(id('go').textContent,'В бой')
 await id('go').onclick();now=performance.now()
 const s=globalThis.current
 assert.ok(s.intercept&&s.rack&&s.mods[2].includes(1))
 assert.match(id('flares').textContent,/× 5/)
 assert.ok(JSON.parse(storage.get(prefix+'intercept091')).intercept)
 tick(90)
 assert.match(id('cast').textContent,/Захват/)
 press('joy',81,771,281)
 press('pulse',82);events.pointerup({pointerId:82});tick(7)
 assert.ok(s.pulseUntil>s.t&&s.p.vy<0)
 events.pointerup({pointerId:81})
 assert.deepEqual(other.map(k=>storage.get(prefix+k)),before)
})
