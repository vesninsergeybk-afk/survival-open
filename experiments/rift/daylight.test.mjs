import test from 'node:test'
import assert from 'node:assert/strict'
import {wildfire,unit,damage,step,woodland,restore,snapshot,create,descent} from './dist/delta.mjs'
import {shore} from './dist/atlas.mjs'
import {Basin} from './dist/water.mjs'
import {Lens,Renderer} from './dist/lens.mjs'
import {geometry} from './dist/yard.mjs'
import {disturbance} from './dist/grove.mjs'
const frames=(s,n)=>{for(let j=0;j<n;j++){step(s);s.events.length=0}}
test('Airframe falls downrange, survives checkpoint mid-flight, lands in water without scorch or fire',()=>{
 const s=create();s.ships=[]
 const a=unit(s,'guard',1931,500,{vx:-60})
 damage(s,a,500,'rocket')
 assert.equal(s.scars.length,0);assert.equal(s.wrecks.length,1)
 frames(s,17)
 const copy=restore(snapshot(s)),w=copy.wrecks[0],o=descent(w,2)
 // The hit also transfers sideways momentum. Check the post-impact
 // velocity, not the heading the pilot used before being hit.
 assert.ok(Math.hypot(o.x-a.x,o.y-a.y)>10)
 assert.ok((o.x-a.x)*w.vx+(o.y-a.y)*w.vy>0)
 assert.ok(Math.abs((o.x-a.x)*w.vy-(o.y-a.y)*w.vx)<1e-7)
 assert.ok(shore(o.x,o.y)<0&&o.z<.0001)
 frames(copy,40)
 assert.equal(copy.wrecks.length,0);assert.equal(copy.scars.length,0)
 const wave=copy.waves.find(e=>e.kind==='wreck')
 assert.ok(wave);assert.equal(wave.x,o.x)
})
test('Blast fells a tree away from the origin. Vegetation remains damaged on reload and after decal expiry',()=>{
 const s=create(),trees=woodland(s)
 const j=trees.findIndex(a=>a.y>1000&&shore(a.x,a.y)>60)
 const tree=trees[j],b=unit(s,'gun',tree.x-13,tree.y+13)
 damage(s,b,500)
 const f=s.felled[j]
 assert.ok(Math.abs(f.dir+Math.PI/4)<.001);assert.ok(f.t>s.t)
 s.t+=1
 assert.equal(disturbance(s,tree.x,tree.y,true).burn,1)
 const legacy=JSON.parse(snapshot(s));delete legacy.felled
 const copy=restore(JSON.stringify(legacy));assert.deepEqual(copy.felled[j],f)
 s.scars=[];assert.deepEqual(restore(snapshot(s)).felled[j],f)
})
test('River terrain shares the altitude of a deployed ship. Shock passes and the same vertex becomes calmer',()=>{
 const s=wildfire(),l=new Lens();l.update(s,844,390,.01)
 s.p.z=17
 const basin=new Basin(),a=basin.mesh(s,l)
 assert.equal(a.alt,17);assert.ok(a.index.length>0&&a.data.every(Number.isFinite))
 const prev=a.data.slice()
 s.waves=[]
 const b=basin.mesh(s,l)
 assert.equal(b.data.length,prev.length)
 assert.ok(b.data.some((x,i)=>i%10===2&&Math.abs(x-prev[i])>.5))
})
test('Reflection mirrors model origin and axes across the water plane, including oblique cameras',()=>{
 for(const yaw of [0,.9,-1.7]){
  const l=new Lens(),s=wildfire();l.update(s,960,540,.01)
  l.yaw=yaw;l.u=Math.cos(yaw);l.v=Math.sin(yaw)
  l.day={alt:43,near:()=>true,reflect:true}
  const objects=[],draws=[],engine={mirror(l,v){draws.push(v);return true},begin(){},object(k,p,m){objects.push({p,m})},water(){draws.push('water')}}
  const r=Object.create(Renderer.prototype);r.engine=engine;r.begin(l);r.water({index:[0,1,2]})
  r.object('hero',l.x,l.y,1,.41,.13,-.27,0);r.end()
  assert.deepEqual(draws,[true,false,'water']);assert.equal(objects.length,2)
  const [a,b]=objects,mid=l.screen(l.x,l.y,-43)
  for(let i=0;i<3;i++)assert.ok(Math.abs((a.p[i]+b.p[i])/2-mid[i])<.001)
  for(let j=0;j<9;j+=3){
   assert.ok(Math.abs(-l.d*(a.m[j+1]+b.m[j+1])+l.c*(a.m[j+2]+b.m[j+2]))<.001)
   assert.ok(Math.abs(Math.hypot(...b.m.slice(j,j+3))-1)<.001)
  }
 }
})
test('Detail levels use complete, nondegenerate triangles with consistent material IDs',()=>{
 for(const key of ['hero:-1:1:azure','bluff:0','walker:7:1','raptor:3:1','corsair:3:1','wreck','vein:3',...Array.from({length:32},(_,i)=>'canopy:'+i)]){
  const a=geometry(key)
  assert.ok(a.length&&a.length%30===0&&a.every(Number.isFinite),key)
  for(let j=0;j<a.length;j+=30){
   assert.ok(a[j+9]===a[j+19]&&a[j+9]===a[j+29],key)
   const [x,y,z]=Array.from({length:3},(_,k)=>a[j+k]-a[j+k+10])
   const [p,q,r]=Array.from({length:3},(_,k)=>a[j+k]-a[j+k+20])
   assert.ok(Math.hypot(y*r-z*q,z*p-x*r,x*q-y*p)>1e-10,key+' at '+j)
  }
 }
})
