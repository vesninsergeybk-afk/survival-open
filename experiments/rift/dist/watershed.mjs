// Surface coupling. Metres and seconds in the same fixed-step clock as flight.
import {shore,peaks} from './atlas.mjs'
import {disturb} from './water.mjs'
import {localTrees,fall} from './biosphere.mjs'
import {ground} from './strata.mjs'
const {abs,min,max,sin,cos,hypot,atan2,exp}=Math
const clip=u=>min(1,max(0,u))
const intact=peaks.map(()=>({t:-10,code:0}))
export function bed(s,x,y){
 let h=0
 for(let j=0;j<peaks.length;j++){
  const [a,b,r]=peaks[j]
  if(j===0&&s.broken||abs(x-a)>r||abs(y-b)>r)continue
  h=max(h,ground(j,s.terrain?.[j]||intact[j],(x-a)/r,(y-b)/r,s.t))
 }
 return h
}
// A stone displaces cold water. Only shock heating from a weapon can boil it.
export function plunge(s,x,y,r,vx,vy,vz,wood=false){
 if(!s.land||shore(x,y)>0)return
 const mag=min(5.2,.36+r*hypot(vz,.38*vx,.38*vy)/860)
 const list=s.splashes??=[]
 const near=list.find(o=>s.t-o.t<.065&&hypot(o.x-x,o.y-y)<22)
 if(near){near.power=min(5.8,near.power+mag*.36);return}
 if(list.length>=16)list.shift()
 list.push({x,y,vx:vx*.17,vy:vy*.17,t:s.t,power:mag,wood})
 disturb(s,x,y,mag,wood?'timber':'stone')
}
// One advancing pressure ridge pushes floating material, followed by
// weaker return flow. Respect peninsulas between a splash and a parcel.
export function surge(s,x,y){
 let u=0,v=0
 for(const a of s.splashes||[]){
  const t=s.t-a.t,dx=x-a.x,dy=y-a.y
  const d=hypot(dx,dy),front=d-86*t
  if(d<1||front>25||front< -49)continue
  let split=false
  for(let m=6;m<d;m+=6)if(shore(x-dx*m/d,y-dy*m/d)>0){split=true;break}
  if(split)continue
  const k=11*a.power*(1-t/2.28)*(exp(-front*front/249)-.34*exp(-((front+27)**2)/211))/d
  u+=dx*k;v+=dy*k
 }
 return [u,v]
}
function drift(s,a,dt){
 const [fx,fy]=surge(s,a.x,a.y),k=1-exp(-1.68*dt)
 const vx=2.7*sin(a.y*.013+.69*a.age)+(s.windX||0)*.124
 const vy=2.9+cos(.021*a.x+s.t*.6)*2.3+(s.windY||0)*.124
 a.vx+=(vx+fx-a.vx)*k;a.vy+=(vy+fy-a.vy)*k
 a.spin+=(.12*sin(a.x*.093+s.t*.62)-a.spin)*k
 const r=a.len*.44
 for(const sign of [-1,0,1]){
  const x=a.x+r*sign*cos(a.dir),y=a.y+r*sign*sin(a.dir)
  if(shore(x,y)<-4)continue
  const nx=shore(x+1,y)-shore(x-1,y),ny=shore(x,y+1)-shore(x,y-1),len=hypot(nx,ny)||1
  const u=nx/len,v=ny/len,arm=sign*(cos(a.dir)*v-sin(a.dir)*u)
  const drag=max(0,(a.vx*u+a.vy*v+a.spin*r*arm+1)/(1+arm*arm*2))
  a.vx-=u*drag;a.vy-=v*drag;a.spin-=2*arm*drag/r
 }
 a.dir+=dt*a.spin
 const px=a.x+dt*a.vx,py=a.y+dt*a.vy
 if(shore(px,py)<0){a.x=px;a.y=py}
 else{a.vx*=.6;a.vy*=.6}
 if(a.next<s.t&&hypot(a.vx,a.vy)>6){
  disturb(s,a.x,a.y,.42,'wake');a.next=s.t+.36
 }
}
function fractureTree(s,trees,id,b,a){
 const u=cos(b.dir),v=sin(b.dir),L=a.r*1.17
 const tip={x:a.x+u*L,y:a.y+v*L}
 const power=b.force||1
 const wet=shore(tip.x,tip.y)<0
 // Catch a leaning trunk against a rising rock wall before it goes flat.
 if(!wet){
  const z=bed(s,tip.x,tip.y)
  b.turn=Math.max(.31,Math.atan2(L,z+a.r*.09))
  if(z>10||power<1.09)return
  let next=-1,best=Infinity
  localTrees(trees,tip.x,tip.y,L*.62,(o,j)=>{
   if(id===j||s.felled[j]||o.r>a.r*power*.87)return
   const x=o.x-a.x,y=o.y-a.y,d=x*u+y*v
   if(d>L*1.06||d<L*.38||abs(x*v-y*u)>a.r*.21+o.r*.22||d>=best)return
   best=d;next=j
  })
  if(next>=0)fall(s,next,trees[next],b.dir+.28*sin(id),s.t+.07,power*.71)
  return
 }
 b.wet=true;b.turn=1.56
 plunge(s,tip.x,tip.y,a.r*.3,22*u,22*v,61*power,true)
 // Tear the upper trunk loose only when most of it is afloat.
 const x=a.x+L*.66*u,y=a.y+L*.66*v
 if(shore(x,y)>-2||power<1.12)return
 b.broken=true
 const logs=s.driftwood??=[]
 if(logs.length>=32)logs.shift()
 logs.push({x,y,len:L*.67,vx:power*u*26,vy:power*v*26,dir:b.dir,spin:sin(id)*.6,age:0,next:s.t+.32,seed:id%5})
}
export function watershed(s,dt,trees){
 if(s.splashes?.length)s.splashes=s.splashes.filter(a=>s.t-a.t<2.28)
 if(s.driftwood?.length){
  for(const a of s.driftwood){a.age+=dt;drift(s,a,dt)}
  s.driftwood=s.driftwood.filter(a=>a.age<65)
 }
 if(!s.toppling?.length)return
 const q=s.toppling
 s.toppling=[]
 for(const id of q){
  const a=trees[id],b=s.felled[id]
  if(!a||!b||b.landed)continue
  const f=(s.t-b.t)/b.duration
  if(f>=0&&b.turn==null){
   const u=a.x+cos(b.dir)*1.17*a.r,v=a.y+sin(b.dir)*1.17*a.r
   b.turn=shore(u,v)<0?1.56:max(.31,atan2(a.r*1.17,bed(s,u,v)+a.r*.09))
  }
  if(f<.91){s.toppling.push(id);continue}
  b.landed=true
  fractureTree(s,trees,id,b,a)
 }
}
