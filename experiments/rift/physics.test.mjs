import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {create,wildfire,estuary,step,woodland,restore,snapshot,unit,damage,descent} from './dist/delta.mjs'
import {sweep,firefront,weatherStep} from './dist/biosphere.mjs'
import {contact} from './dist/motion.mjs'
import {ripple} from './dist/water.mjs'
import {shore} from './dist/atlas.mjs'
import {meet,decide,gate} from './dist/wings.mjs'

const run=(s,n)=>{for(let j=0;j<n;j++){step(s);s.events.length=0}}
const s=wildfire()
assert.equal(woodland(s).length,15813)
// The original 13,779 trees keep their v11 order, height and position.
assert.equal(createHash('sha256').update(JSON.stringify(woodland(s).slice(0,13779))).digest('hex'),'c215c7875b6e7516f15ebc2d418b70dbf89fe83db82c25f5b82014b6260e33cd')
assert(woodland(s).slice(13779,14353).every(a=>a.y>=3645))
assert.equal(woodland(s),woodland(create()))
assert(woodland(s).slice(4431).every(a=>shore(a.x,a.y)>12))
const start=s.wrecks[0]
assert.equal(descent(start,start.t+start.life).z<1e-6,true)
run(s,63)
const copy=restore(snapshot(s))
let peak=0,splashes=0,beforeRain=false
for(let j=0;j<850;j++){
 run(s,1);run(copy,1)
 if(s.waves.some(a=>a.kind==='wreck'&&a.t===s.t))splashes++
 if(s.t<6&&s.scars.some(a=>a.tree))beforeRain=true
 peak=Math.max(peak,s.scars.filter(a=>a.burn).length)
}
for(const k of ['felled','charred','scars','skids','wrecks','wet','waves'])assert.deepEqual(s[k],copy[k],k)
assert(beforeRain&&peak>=4)
assert(s.scars.every(a=>a.burn===0&&shore(a.x,a.y)>0))
assert(s.scars.some(a=>a.hulk));assert(s.scars.some(a=>a.steam))
assert(Object.keys(s.felled).length>4);assert.equal(splashes,1)
console.log({peak,felled:Object.keys(s.felled).length,charred:Object.keys(s.charred).length,splashes})
// The game, outside the demonstration, must use the same path.
const w=create()
Object.assign(w.p,{x:1870,y:559,z:43})
w.nextAuto=100
const enemy=unit(w,'scout',w.p.x,w.p.y,{vx:0,vy:0})
damage(w,enemy,1000,'auto',w.p)
assert.equal(w.wrecks.length,1)
ripple(w,.016,0)
assert(!w.waves.some(a=>a.kind==='impact'))
run(w,86);assert(w.waves.some(a=>a.kind==='wreck'))
const forest=[{x:100,y:0,r:23},{x:130,y:60,r:30}],state={t:5}
for(const z of [99,14,14]){
 const n=sweep(state,forest,{x:0,y:0,z},{x:200,y:0,z},15,1)
 assert.equal(n,z===99||state.once?0:1)
 if(z===14)state.once=true
}
assert.equal(state.felled[1],undefined)
function burn(bank,rain,trees){
 const s={scars:[{x:0,y:0,r:109,t:0,burn:2}],p:{z:134},rain,t:2}
 const tick=()=>firefront(s,bank,()=>assert.fail(),trees)
 tick();for(let j=0;j<30;j++){s.t+=.21;tick()}
 return s.scars
}
assert.equal(burn(x=>x>29&&x<70?-30:20,0,forest).length,1)
assert(burn(()=>20,0,forest).length>1)
assert.equal(burn(()=>20,0,[]).length,1)
assert(burn(()=>20,1,forest).every(a=>!a.burn))
for(const hz of [30,60,120]){
 const v={t:0}
 for(let i=0;i<24*hz;i++){v.t+=1/hz;weatherStep(v,1/hz)}
 assert(v.wet>.91&&v.rain>.7)
}
const a={type:'scout',x:0,y:0,z:43,r:20,vx:110,vy:20},b={...a,x:24,z:134,vx:-110,vy:-5,type:'carrier'}
assert.equal(contact(a,b,1/60),0)
b.z=43;assert.equal(contact(a,b,1/60),220)
assert.equal(a.vy,20);assert.equal(b.vy,-5)
assert(Math.abs(a.vx-110)>Math.abs(b.vx+110))
assert(a.vx<b.vx)
const h=estuary()
meet(h);decide(h,'enter')
for(let i=0;i<1200&&h.hive.stage==='flight';i++){
 const g=gate(h,h.hive.rings),dx=g.x-h.p.x,dy=g.y-h.p.y,d=Math.hypot(dx,dy)||1
 step(h,{x:dx/d,y:dy/d,height:!!g.z&&((g.z>88)!==h.high)})
}
assert.equal(h.hive.stage,'lesson');assert.equal(h.hive.rings,4);assert(h.hive.echoRing)
console.log('Physics, save, rain, contacts and Iva route OK')
