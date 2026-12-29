// Input contract tests in an isolated Node process. Real simulation, no browser or GPU.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
const elements=new Map(),events={},frames=[]
const nothing=()=>{}
function fake(){
 return {hidden:false,textContent:'',style:{},firstElementChild:{style:{}},classList:{add:nothing,toggle:nothing,remove:nothing},addEventListener:nothing,querySelectorAll:()=>[],querySelector:fake,replaceChildren:nothing,append:nothing,focus:nothing,removeAttribute:nothing,setAttribute:nothing,setPointerCapture:nothing}
}
function id(k){if(!elements.has(k))elements.set(k,fake());return elements.get(k)}
let lock=''
Object.assign(globalThis,{
 document:{addEventListener:nothing,fullscreenEnabled:false,getElementById:id,querySelectorAll:()=>[],createElement:fake},
 screen:{orientation:{lock:async dir=>{lock=dir}}},
 window:globalThis,innerWidth:844,innerHeight:390,matchMedia:()=>({matches:true}),
 requestAnimationFrame:cb=>{frames[0]=cb},addEventListener:(k,fn)=>{events[k]=fn}
})
const hook=registerHooks({load(url,context,next){
 if(url.endsWith('/dist/view.mjs'))return {format:'module',shortCircuit:true,source:`
  import {Lens} from './lens.mjs'
  export const ready=Promise.resolve(true)
  export class View{
    constructor(){this.lens=new Lens()}
    resize(){} reset(){} add(){} pick(){return null}
    draw(s,dt){globalThis.flight=s;this.lens.update(s,innerWidth,innerHeight,dt)}
  }
 `}
 return next(url,context)
}})
await import('./dist/main.mjs')
hook.deregister()
function input(target,action,pointerId,clientX=0,clientY=0){
 const type='pointer'+action
 id(target)['on'+type]({pointerId,clientX,clientY,pointerType:'touch',type,button:0,preventDefault:nothing})
}
let clock=performance.now()
function run(n){for(let i=0;i<n;i++)frames[0](clock+=17)}
test('pitch and yaw gestures remain distinct from thrust and gun aim',async()=>{
 await id('launch').onclick();clock=performance.now()
 assert.equal(lock,'landscape');assert.equal(id('rotate').hidden,true)
 const startY=globalThis.flight.p.y
 assert.equal(globalThis.flight.land,true)
 input('space','down',1,63,322);input('space','move',1,63,265)
 input('rail','down',2,778,317);input('rail','move',2,826,317)
 run(12)
 const s=globalThis.flight
 assert.ok(s.p.y<startY-16&&s.volts>.1&&s.scope.x>s.p.x)
 assert.equal(id('zoom').textContent,'1,0×')
 input('rail','up',2);run(2);assert.ok(s.railCd>0)
 const y=s.p.y;run(3);assert.ok(s.p.y<y)
 input('space','up',1)
 input('space','down',4,241,140);input('space','down',5,355,140);input('space','move',5,490,140)
 run(1);assert.notEqual(id('zoom').textContent,'1,0×')
 input('space','up',4);input('space','up',5)
})
test('right thumb can mine independently, portrait freezes time and clears held inputs',async()=>{
 await id('roam').onclick();clock=performance.now()
 input('mine','down',7,650,325);input('space','down',8,60,321);input('space','move',8,92,321)
 run(8);const s=globalThis.flight;assert.ok(s.drill&&s.p.x>0)
 const prev=s.t
 globalThis.innerWidth=390;globalThis.innerHeight=844;events.resize()
 run(20);assert.equal(s.t,prev);assert.equal(id('rotate').hidden,false)
 globalThis.innerWidth=844;globalThis.innerHeight=390;events.resize()
 run(3);assert.ok(s.t>prev);assert.equal(s.drill,null);assert.equal(id('rotate').hidden,true)
})
test('a brief tap fires once, a cancelled contact never queues a shot',async()=>{
 await id('roam').onclick();clock=performance.now()
 input('rail','down',3);input('rail','cancel',3);run(2)
 assert.equal(globalThis.flight.railCd,0)
 input('rail','down',7);input('rail','up',7);run(2)
 assert.ok(globalThis.flight.railCd>0);run(40);assert.equal(globalThis.flight.railCd,0)
})
test('tap the left cutter while steering on the right, stop automatically at the first rock',async()=>{
 await id('roam').onclick();clock=performance.now()
 assert.equal(id('handTitle').textContent,'Оружие слева')
 input('space','down',31,779,316);input('space','move',31,795,317)
 input('mine','down',32,159,338);input('mine','up',32,159,338)
 run(12);const s=globalThis.flight
 assert.ok(s.drill&&s.p.x>0)
 run(70);assert.ok(s.mined>=2);assert.equal(s.drill,null);assert.ok(s.p.vx>0)
 input('space','up',31)
})
test('swap hands and cancel a latched cut without releasing the other thumb',async()=>{
 await id('roam').onclick();clock=performance.now()
 id('hand').onclick();assert.equal(id('handTitle').textContent,'Оружие справа')
 input('space','down',8,60,318);input('space','move',8,60,303)
 input('mine','down',9);input('mine','up',9);run(6)
 const s=globalThis.flight;assert.ok(s.drill);const y=s.p.y
 input('mine','down',10);input('mine','up',10);run(6)
 assert.equal(s.drill,null);assert.ok(s.p.y<y)
 input('space','up',8);id('hand').onclick()
})
test('on the surface the thumb on the flight stick keeps control across mining, deployment and altitude change',async()=>{
 await id('launch').onclick();clock=performance.now()
 const s=globalThis.flight
 input('space','down',71,760,318);input('space','move',71,772,318)
 input('mine','down',72);input('mine','up',72);run(81)
 assert.ok(s.land&&s.seedPod&&s.p.vx>0)
 id('pod').onclick();run(2);assert.equal(s.pods.length,1)
 id('altitude').onclick();run(7);assert.ok(s.high&&s.p.vx>0)
 input('space','up',71)
 id('tree').onclick();let time=s.t;run(6);assert.equal(s.t,time)
 events.keydown({code:'Escape'});run(5);assert.ok(s.t>time)
})
test('The river button leaves checkpoints intact. Switching rain does not cancel steering',async()=>{
 const writes=[]
 globalThis.localStorage={getItem:()=>null,setItem:(key,val)=>writes.push(key),removeItem:key=>writes.push(key)}
 try{
  await id('river').onclick();clock=performance.now();run(2)
  const s=globalThis.flight
  assert.ok(s.river&&s.land)
  input('space','down',85,750,317);input('space','move',85,779,317)
  id('skyMode').onclick();run(70)
  assert.ok(s.rain>.9&&s.p.vx>0)
  input('space','up',85)
  id('skyMode').onclick();run(90);assert.ok(s.rain<.05)
  id('skyMode').onclick();run(2);assert.equal(s.skyMode,0)
  assert.ok(!writes.some(k=>k.endsWith('skyline')||k.endsWith('launch')))
 }finally{delete globalThis.localStorage}
})
test('Every explicitly addressed game control is present once in the published HTML',async()=>{
 const {readFile}=await import('node:fs/promises')
 const [html,js]=await Promise.all(['classic.html','main.mjs'].map(p=>readFile(new URL('./dist/'+p,import.meta.url),'utf8')))
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
 assert.equal(ids.length,new Set(ids).size)
 for(const [,key] of js.matchAll(/(?:\$|\bval)\('([\w-]+)'/g))assert.ok(ids.includes(key),key)
})
