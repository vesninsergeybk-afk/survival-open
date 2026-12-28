import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scene,start,step,objectives} from './dist/flight.mjs'
import {riverFlight,launchData} from './dist/front.mjs'
import {bank} from './dist/valley.mjs'
import {disturb,Basin} from './dist/water.mjs'
import {Lens} from './dist/lens.mjs'

const flight=()=>scene(riverFlight(start(21)))
function frames(s,n,input={}){
 for(let i=0;i<n;i++){step(s,input);s.events.length=0}
}
function camera(s,zoom,yaw=0,w=844,h=390){
 const l=new Lens()
 l.update(s,w,h,0)
 l.bearing=yaw;l.setZoom(zoom)
 l.update(s,w,h,5)
 return l
}
test('A quiet river flight has no missions or combat, even for an entire weather cycle',()=>{
 const s=flight()
 assert.ok(s.land&&s.roam&&s.river&&bank(s.p.x,s.p.y)<0)
 assert.deepEqual(objectives(s),[])
 frames(s,60);assert.equal(s.rain,0)
 frames(s,450);assert.ok(s.rain>.9)
 frames(s,60*29);assert.equal(s.rain,0)
 frames(s,60*15);assert.ok(s.rain>.6)
 assert.equal(s.ships.length,0);assert.equal(s.mode,'play')
 assert.ok(!s.beast&&!s.exit&&!s.siege)
})
test('Low flight produces a persistent wake, climbing stops new waves and the wake dissipates',()=>{
 const s=flight()
 frames(s,21,{x:-.67})
 const origin=s.waves[0]
 assert.ok(origin.kind==='wake'&&origin.x-s.p.x>20)
 const n=s.waves.length
 step(s,{height:true})
 frames(s,13)
 assert.equal(s.waves.length,n);assert.ok(s.high)
 frames(s,90);assert.equal(s.waves.length,0)
 step(s,{height:true});assert.ok(s.waves.length)
})
test('Impulse over water displaces the mesh. Impacts well inland do not generate waves',()=>{
 const s=flight(),l=camera(s,2.4),b=new Basin()
 assert.ok(bank(0,500)>30);disturb(s,0,500,4);assert.equal(s.waves.length,0)
 step(s,{pulse:true});assert.ok(s.waves.some(a=>a.kind==='impact'&&a.power===4))
 const displaced=b.mesh(s,l).data.slice()
 s.waves.length=0
 const flat=b.mesh(s,l).data
 let delta=0
 for(let i=2;i<flat.length;i+=10)delta=Math.max(delta,Math.abs(flat[i]-displaced[i]))
 assert.ok(delta>3)
})
test('Wind changes vertex heights at fixed camera and the sampled shoreline stays stationary',()=>{
 const s=flight(),l=camera(s,2.8),b=new Basin()
 const a=b.mesh(s,l).data.slice();s.t+=.55
 const c=b.mesh(s,l).data
 assert.ok(a.length>0&&a.length===c.length)
 let motion=0
 for(let i=0;i<a.length;i+=10){
  if(Math.abs(a[i+2]-c[i+2])>.1)motion++
  assert.equal(a[i+9],c[i+9])
 }
 assert.ok(motion>a.length/50)
})
test('All GPU indices fit 16 bits at landscape and desktop sizes, even during rotation and ascent',()=>{
 const s=flight(),b=new Basin()
 for(const [w,h] of [[844,390],[1920,1080]])for(const [zoom,yaw,lift] of [[.18,.78,1],[1,.1,0],[1.68,-.5,.4],[7.8,1.2,0]])for(const eco of [true,false]){
  s.lift=lift
  const l=camera(s,zoom,yaw,w,h),{data,index}=b.mesh(s,l,eco)
  assert.ok(data.length<=65535*10&&data.every(Number.isFinite))
  assert.ok(index.length>0&&index.length%3===0&&index.every(i=>i<data.length/10))
 }
})
test('The map no longer inflates the player ship. Close inspection preserves shape detail',()=>{
 const s=scene(launchData(start(51)))
 const scales=[.18,.57,1,1.5,3,7.8].map(z=>camera(s,z).hull)
 assert.deepEqual(scales.slice(0,4),[.52,.52,.52,.52])
 assert.ok(scales[5]>scales[4]&&scales[4]>scales[3])
})
test('Flocks flee an approaching low ship and visible waves remain bounded',()=>{
 const s=flight(),bird=s.flocks[1]
 Object.assign(s.p,{x:bird.x+10,y:bird.y})
 frames(s,1);assert.ok(bird.panic>2)
 const x=bird.x,y=bird.y
 frames(s,30);assert.ok(Math.hypot(bird.x-x,bird.y-y)>30)
 for(let i=0;i<130;i++)disturb(s,-390,603,1)
 assert.equal(s.waves.length,42)
 frames(s,160);assert.ok(s.waves.every(w=>w.kind==='wake'))
})
