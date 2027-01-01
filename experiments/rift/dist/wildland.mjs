import {localTrees,fall} from './biosphere.mjs'
import {shore} from './atlas.mjs'
const {min,max,cos,sin,atan2,hypot}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
export function spill(s,o,big){
 const list=s.slicks??=[]
 if(list.length>=6)list.shift()
 list.push({x:o.x,y:o.y,t:s.t,r:16,limit:big?113:76,fire:big?30:21,life:big?54:43})
}
export function flashover(s,o,r){
 for(const a of s.slicks||[]){
  if(dist(o,a)<r+a.r&&a.life>7)a.fire=max(a.fire,min(12,a.life-2))
 }
}
function exposure(s,a,r,hurt,damage){
 if(s.p.z<62&&dist(a,s.p)<r&&!(s.heatAt>s.t)){
  s.heatAt=s.t+1;hurt(s,3,{cause:'fire'})
 }
 for(const b of s.ships.slice()){
  if(b.z>=51||b.hp<=0||b.type==='core'||b.heatAt>s.t||dist(a,b)>r)continue
  b.heatAt=s.t+1;damage(s,b,5,'fire',a)
 }
}
function floating(s,dt,hurt,damage){
 if(!s.slicks?.length)return
 for(const a of s.slicks.slice()){
  a.life-=dt;a.fire=max(0,a.fire-dt*(1+.64*s.rain))
  a.r+=(a.limit-a.r)*(1-Math.exp(-.59*dt))
  const age=s.t-a.t,wx=s.windX||0,wy=s.windY||0
  const flow=2.8+1.6*sin(.0057*a.x+.33*age)+1.4*cos(a.y*.012)
  const drag=1-Math.exp(-.84*dt)
  a.vx=(a.vx||0)*(1-drag)+drag*(wx*.147+2.6*sin(a.y*.013+.69*age))
  a.vy=(a.vy||0)*(1-drag)+drag*(flow+.146*wy)
  a.stretch=min(.48,hypot(a.vx,a.vy)*.053)
  const y=a.y+dt*a.vy,x=a.x+dt*a.vx
  if(shore(x,y)<-2){a.x=x;a.y=y}
  else if(shore(a.x,y)<-1)a.y=y
  if(a.fire>1){
   exposure(s,a,a.r*.79,hurt,damage)
   for(const b of s.slicks)if(b!==a&&b.life>10&&b.fire===0&&!b.relit&&dist(a,b)<(a.r+b.r)*.81){
    b.relit=true;b.fire=min(11,b.life-3)
   }
  }
 }
 s.slicks=s.slicks.filter(a=>a.life>0)
}
function path(a,x,y){
 for(let f=.2;f<1.01;f+=.2)if(shore(a.x+(x-a.x)*f,a.y+(y-a.y)*f)<4)return false
 return true
}
// Burning ground is independent of the number of nearby trees. One front
// crosses a patch of standing grass and then leaves an incombustible swath.
export function advanceFire(s,trees,hurt,damage){
 if((s.fuelAt||0)>s.t)return
 const dt=min(.5,s.t-(s.fuelTime??s.t-.17))
 s.fuelAt=s.t+.16;s.fuelTime=s.t
 floating(s,dt,hurt,damage)
 if(!s.scars.length&&!s.grass?.length)return
 const grass=s.grass=(s.grass||[]).filter(a=>s.t-a.t<39)
 const wind=atan2(s.windY,s.windX),wet=s.wet,dry=1-.78*wet-.55*s.rain
 let cap=5
 function ignite(a,angle,d,depth){
  if(cap<=0||grass.length>=78||depth>10||dry<.28)return false
  const x=a.x+cos(angle)*d,y=a.y+sin(angle)*d
  if(!path(a,x,y)||grass.some(b=>hypot(x-b.x,y-b.y)<29))return false
  grass.push({x,y,px:a.x,py:a.y,angle,t:s.t,r:23+4*sin(x+y),depth,heat:1})
  cap--;return true
 }
 for(const a of s.scars){
  if(!a.burn||a.seeded||s.t-a.t<.51||a.heat<.4||cap<=0||dry<.33)continue
  a.seeded=true
  const d=min(54,a.r*.73)
  for(const u of a.tree?[0]:[-1.28,.25,1.64,3.05])ignite(a,wind+u,d,a.fuelDepth??a.depth??0)
 }
 for(const a of grass.slice()){
  if(a.heat<=0)continue
  const age=s.t-a.t
  a.heat=max(0,a.heat-dt*(.172+.23*wet+.75*s.rain))
  if(a.heat<.05){a.heat=0;continue}
  if(age<.39)continue
  if(a.heat>.29)exposure(s,a,a.r*.93,hurt,damage)
  if(age>.42&&!a.lit&&dry>.28){
   a.lit=true
   localTrees(trees,a.x,a.y,38,(b,id)=>{
    if(s.charred?.[id]!=null||dist(a,b)>a.r+b.r*.41||!path(a,b.x,b.y))return
    ;(s.charred??={})[id]=s.t
    if(!s.felled?.[id])fall(s,id,b,wind+.48*sin(id),s.t+2.55,.9)
    if(s.scars.length>=105||s.scars.some(o=>o.burn&&dist(o,b)<34))return
    s.scars.push({x:b.x,y:b.y,t:s.t,r:b.r*.6+24,burn:1,tree:true,depth:3,fuelDepth:a.depth+1})
   })
  }
  if(age<.62/max(.45,dry)||a.sent||a.heat<.32||cap<=0)continue
  a.sent=true
  const u=a.angle+.5*sin(wind-a.angle)+.42*cos(a.x*.3+a.y)
  const d=35+6*cos(a.x)
  if(!ignite(a,u,d,a.depth+1)||a.depth%3===1)ignite(a,u+.94,d+3,a.depth+1)
 }
}
