import assert from 'node:assert/strict'
import * as d from './dist/delta.mjs'
import {links,connect,linked} from './dist/doctrine.mjs'
import {TacticalPlan,maneuver} from './dist/nanotactics.mjs'
import {breakFace,scatter} from './dist/fault.mjs'
import {practiceShip} from './dist/voyage.mjs'
import {CY,sections,capsuleRoute,occluded} from './dist/colossus.mjs'
import {gardens,perch,bomb} from './dist/wings.mjs'
import {comet} from './dist/salvo.mjs'
const repeat=(a,n)=>{for(let i=0;i<n;i++)d.step(a)}
function game(id){
 const a=d.exercise(true)
 a.brief=null;a.ships=[];a.rack=false;a.weapon='rail';a.nextAuto=1000
 a.tactical={version:1,upgrades:[],unlocked:true,receipt:'colossus.nav-core.v1'}
 a.tacticalLab={version:1,reserve:8}
 if(id)assert(connect(a,id))
 return a
}
const pod=a=>a.pods[0]={x:a.p.x+180,y:a.p.y+156,z:26,r:24,hp:143,fire:1000,dir:0,born:a.t}
function plan(a,b,...actions){
 const p=new TacticalPlan();p.bind(a);assert(p.start(a,500));assert(p.choose(a,b.id))
 for(const k of actions)assert(p.add(a,k),k)
 assert(p.commit(a,1100))
 while(p.executing){
  const cmd=p.take(a);d.step(a,{tactical:cmd});p.afterStep(a,cmd)
  assert.match(p.last,/выполнено/)
 }
}
for(const [id,k] of links){
 const s=game(id),b=d.restore(d.snapshot(s));assert(linked(b,id))
 b.mods[k]=[];assert(!linked(b,id));assert(!connect(b,id))
 s.lastHit=s.t;assert(!connect(s,id==='fork'?'wake':'fork'))
}
{
 const a=game('fork'),p=a.p
 pod(a)
 const b=d.unit(a,'gun',p.x+309,p.y),c=d.unit(a,'guard',p.x+184,p.y+238)
 d.step(a,{fire:true,aim:0})
 assert(b.hp<b.max);assert.equal(c.hp,c.max-27)
 d.damage(a,b,1,'rail');assert.equal(c.hp,c.max-27)
}
{
 const a=game('wake'),p=a.p,b=d.unit(a,'guard',p.x+507,p.y)
 p.flareAt=a.t+7;a.pulseAt=a.t+4
 a.missiles.push({kind:'dart',src:b.id,id:300,serial:9,trail:[],age:.19,x:p.x+260,y:p.y,z:p.z,vx:-740,vy:0,dir:Math.PI,side:1,j:0,enemy:true})
 d.step(a,{pulse:true});d.step(a,{dash:true,x:1})
 assert.equal(a.decoys.filter(b=>!b.enemy).length,2);assert.equal(a.wakeUntil,0)
}
for(const muted of [false,true]){
 const a=game('cross'),p=a.p,b=pod(a)
 if(muted)b.mutedUntil=100
 a.rack=true;d.unit(a,'gun',p.x+478,p.y)
 d.step(a,{fire:true})
 for(let j=0;j<20&&!a.missiles.some(m=>m.j===1);j++)d.step(a)
 const m=a.missiles.find(m=>m.j===1);assert(m)
 assert.equal(d.dist(m,b)<90,!muted)
}
{
 const a=game('breach'),b=d.unit(a,'guard',a.p.x+190,a.p.y,{heavy:true})
 d.damage(a,b,34,'rail');d.damage(a,b,1,'nano')
 assert(b.cracked&&b.jammed>a.t&&!b.droneMark)
}
{
 const a=game('siege'),p=pod(a),b=d.unit(a,'guard',p.x,p.y+90)
 Object.assign(a.hive,{rig:true,stand:1,volley:0})
 comet(a,b,{fx(){},occluded,beginWave(){},shelf(){}})
 assert(b.jammed>a.t)
}
{
 const a=d.estuary();a.ships=[];a.mods[0]=[0];a.mods[1]=[0]
 assert(connect(a,'glass'))
 const r=a.rocks[0];Object.assign(a.p,{x:r.x-83,y:r.y,shield:0})
 d.step(a,{point:r});repeat(a,32);assert(r.glassUntil>a.t)
 d.step(a,{use:true});assert(!a.rocks.includes(r));assert(a.p.shield>=28)
}
{
 const a=game(),b=d.unit(a,'gun',a.p.x+445,a.p.y,{hp:520,max:520,heavy:true,dir:Math.PI})
 a.tactical.upgrades=['lead','pierce']
 plan(a,b,'comet','rail');assert.equal(a.manual,1);assert(a.counterShot)
 const s=d.restore(d.snapshot(a));repeat(s,55)
 assert.equal(s.manual,2);assert(!s.counterShot);assert(s.ships.find(o=>o.id===b.id).cracked)
}
{
 const a=game(),b=d.unit(a,'gun',a.p.x+417,a.p.y)
 plan(a,b,'comet','rail')
 assert(a.counterShot);d.step(a,{switch:true})
 assert(a.rack&&!a.counterShot);repeat(a,60)
 assert.equal(a.manual,1);assert(!a.missiles.some(m=>!m.enemy))
}
for(const lost of [true,false]){
 const a=game(),b=d.unit(a,'gun',a.p.x+152,a.p.y,{dir:Math.PI})
 a.tactical.upgrades=['dodge','slide']
 const u=maneuver(a,b);b.dir=Math.PI/2;assert.notEqual(maneuver(a,b).dir,u.dir)
 plan(a,b,'dodge');if(lost)a.ships=[]
 repeat(a,25);assert.equal(a.manual,lost?0:1);assert(!a.counterShot)
}
{
 const s=practiceShip(),p=s.p
 const size=()=>sections(s).filter(a=>a.id==='basalt').reduce((n,a)=>n+a.w,0)
 const path=capsuleRoute(s),before=size()
 p.x=0;p.y=CY+2190
 breakFace(s,sections(s).find(a=>a.id==='basalt'))
 assert.equal(before-size(),274)
 assert(occluded(s,{x:-291,y:CY+2190},{x:-291,y:CY+1900}))
 assert(!occluded(s,p,{x:0,y:CY+1900}))
 p.y=CY+1440;breakFace(s,sections(s).find(a=>a.id==='dyke'))
 const through=capsuleRoute(d.restore(d.snapshot(s)))
 assert(through.length<path.length)
 console.log('Capsule legs',path.length,through.length)
 const a={x:0,y:0,z:100,vx:50,vy:0,vz:0,r:10},b={...a,x:19,vx:-10,r:20}
 scatter([a,b]);assert(a.vx<0);assert(Math.abs(a.vx+8*b.vx+30)<.001)
}
{
 const a=d.estuary(),h=a.hive
 Object.assign(h,{stage:'lesson',siegeKills:30,echoes:{saved:[],broken:[],carry:null},route:[]})
 for(const i of [0,1]){
  const o=gardens[i];Object.assign(a.p,{x:o.x,y:o.y,z:o.z});a.lift=i;a.high=!!i;d.step(a)
  assert.equal(h.echoes.carry,i);Object.assign(a.p,{x:perch.x,y:perch.y});d.step(a)
 }
 d.step(a);assert.deepEqual(h.voices,[0,1]);d.step(a,{skip:true})
 h.next=a.t;d.step(a);assert(h.nest)
 h.nest.need=1;bomb(a,{...h.nest,r:1},{fx(){},say(){},blast(){},damage(){},demolish(){}})
 assert(h.fly.some(b=>b.frost>a.t));assert(h.fly.some(b=>b.scatterUntil>a.t))
}
{
 const a=practiceShip()
 Object.assign(a.p,{x:10,y:CY+2219});a.ships=[];a.colossus.deployed=true
 const b=d.unit(a,'gun',10,CY+1938,{fire:900})
 const tower=pod(a);Object.assign(tower,{x:10,y:a.p.y,fire:0})
 d.step(a);assert.equal(b.hp,b.max)
 breakFace(a,sections(a).find(o=>o.id==='basalt'))
 d.step(a);assert(b.hp<b.max)
}
console.log('Ten links, locked branches, tactical execution, cover, momentum, voices OK')
