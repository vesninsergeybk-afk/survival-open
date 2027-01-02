import {surge} from './watershed.mjs'
import {disturb} from './water.mjs'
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
function exposure(s,a,r,hurt,damage,water=false){
 if(s.p.z<62&&dist(a,s.p)<r&&!(s.heatAt>s.t)&&(!water||shore(s.p.x,s.p.y)<0&&waterPath(a,s.p))){
  s.heatAt=s.t+1;hurt(s,3,{cause:'fire'})
 }
 for(const b of s.ships.slice()){
  if(b.z>=51||b.hp<=0||b.type==='core'||b.heatAt>s.t||dist(a,b)>r||water&&(shore(b.x,b.y)>=0||!waterPath(a,b)))continue
  b.heatAt=s.t+1;damage(s,b,5,'fire',a)
 }
}
// The coastal field is not a signed distance. Walk the normal to the
// first beach and refine the crossing, even on a steep or scalloped bank.
function firstBank(q,nx,ny,r){
 const at=k=>shore(q.x+nx*k,q.y+ny*k)
 for(let hi=2;hi<=r+2;hi+=2){
  if(at(hi)<0)continue
  let lo=hi-2
  for(let i=0;i<6;i++){
   const k=(hi+lo)/2
   if(at(k)>=0)hi=k
   else lo=k
  }
  return hi
 }
 return null
}
export function waterPath(a,b){
 const n=Math.ceil(dist(a,b)/4)
 for(let i=1;i<n;i++)if(shore(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n)>=0)return false
 return true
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
  // The film is a family of advected parcels. Every parcel can strand
  // independently; flow tangential to a bank remains after contact.
  a.patches??=Array.from({length:19},(_,i)=>{
   const u=i*2.39996,rr=Math.sqrt(i/19)
   return {x:a.x,y:a.y,dx:cos(u)*rr,dy:sin(u)*rr,load:1}
  })
  let sumX=0,sumY=0,mass=0
  for(const [j,q] of a.patches.entries()){
   const eddy=sin(.037*q.y+.29*s.t)+cos(.02*q.x-.54*s.t)
   const [waveX,waveY]=s.splashes?.length?surge(s,q.x,q.y):[0,0]
   const flowX=a.vx+eddy*2.3+waveX,flowY=a.vy+3*cos(.031*q.x+.46*s.t)+waveY
   // Surface tension spreads thick pools. Rain and opposing currents
   // shear the thin edge into separate fingers.
   let pressureX=0,pressureY=0
   for(const v of a.patches){
    if(q===v)continue
    const px=q.x-v.x,py=q.y-v.y,len=hypot(px,py)
    if(len<.1||len>a.r*.69)continue
    const pressure=(.317-len/a.r)*v.load*(len<a.r*.317?38:4)/len
    pressureX+=px*pressure;pressureY+=py*pressure
   }
   const expand=Math.max(0,a.limit-a.r)*.57
   let dx=dt*(flowX+q.dx*expand+pressureX),dy=dt*(flowY+q.dy*expand+pressureY)
   const radius=a.r*(.265+.086*cos(14*j)),d=shore(q.x,q.y)
   if(d>-radius*1.12){
    const U=shore(q.x+2,q.y)-shore(q.x-2,q.y),V=shore(q.x,q.y+2)-shore(q.x,q.y-2)
    const length=hypot(U,V)||1,nx=U/length,ny=V/length
    const press=max(0,dx*nx+dy*ny)
    const tide=sin(.012*q.x+.023*q.y+s.t*1.85)
    const slide=(cos(j*4.77)*5+tide*6)*dt
    dx-=nx*dt*(1+tide)*1.5;dy-=ny*dt*(1+tide)*1.5
    dx-=nx*press+ny*slide;dy+=nx*slide-ny*press
    if(q.load>.14&&d>-.96*radius&&!(q.deposit>s.t)){
     q.deposit=s.t+.44
     const reach=firstBank(q,nx,ny,radius)
     if(reach!==null){
      const x=q.x+nx*reach,y=q.y+ny*reach
      const bank=s.tar??=[]
      let p=bank.find(b=>hypot(b.x-x,b.y-y)<14&&b.u*(-ny)+b.v*nx>.4)
      if(!p){
       if(bank.length>=62)bank.shift()
       bank.push(p={x,y,u:-ny,v:nx,oil:0})
      }
      const transfer=min(q.load-.06,.04+.024*press,1-p.oil)
      p.oil+=transfer;q.load-=transfer;p.t=s.t
      if(a.fire>1)p.burn=max(p.burn||0,5*p.oil+1.6)
      const inland={x:x+nx*6,y:y+ny*6}
      // A film stranded on bare wet rock can burn without lighting
      // the grass. On dry ground the first contact preheats the bank.
      if(a.fire>1&&p.oil>.13&&!(p.ignition>s.t)&&shore(inland.x,inland.y)>1.5){
       p.ignition=s.t+1.4
       if(!s.scars.some(b=>dist(inland,b)<22&&b.burn)){
        if(s.scars.length>=105)s.scars.shift()
        s.scars.push({...inland,r:25,t:s.t,burn:1,heat:1,bank:true,depth:0})
        disturb(s,q.x,q.y,.78,'wake')
       }
      }
     }
    }
    q.load=max(.08,q.load-dt*(a.fire>0?.079:.022))
   }
   if(shore(q.x+dx,q.y+dy)<-.5&&waterPath(q,{x:q.x+dx,y:q.y+dy})){q.x+=dx;q.y+=dy}
   sumX+=q.x*q.load;sumY+=q.y*q.load;mass+=q.load
   if(a.fire>1&&q.load>.22)exposure(s,q,radius,hurt,damage,true)
  }
  if(mass&&shore(sumX/mass,sumY/mass)<0){a.x=sumX/mass;a.y=sumY/mass}
  a.oil=mass/19
  if(a.fire>1){
   if(a.oil<.16)a.fire=max(0,a.fire-dt*3)
   for(const b of s.slicks)if(b!==a&&b.life>10&&b.fire===0&&!b.relit&&dist(a,b)<(a.r+b.r)*.81&&waterPath(a,b)){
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
 if(s.tar?.length){
  s.tar=s.tar.filter(p=>s.t-p.t<36)
  for(const p of s.tar){
   if(!(p.burn>0))continue
   p.burn=max(0,p.burn-dt*(1+s.rain*1.89));p.oil=max(.03,p.oil-dt*.077)
   if(p.oil>.1)exposure(s,p,18,hurt,damage)
  }
 }
 if(!s.scars.length&&!s.grass?.length)return
 const grass=s.grass=(s.grass||[]).filter(a=>s.t-a.t<39)
 const wind=atan2(s.windY,s.windX),wet=s.wet,dry=1-.78*wet-.55*s.rain
 let cap=7
 function ignite(a,angle,d,depth){
  if(cap<=0||grass.length>=148||depth>15||dry<.28)return false
  const x=a.x+cos(angle)*d,y=a.y+sin(angle)*d
  if(!path(a,x,y)||grass.some(b=>hypot(x-b.x,y-b.y)<17))return false
  grass.push({x,y,px:a.x,py:a.y,angle,t:s.t,travel:d/((19+9*cos(angle-wind))*max(.44,dry)),r:16+3*sin(x+y),depth,heat:1,fuel:.73+.19*cos(x*.021-y*.018)})
  cap--;return true
 }
 for(const a of s.scars){
  if(!a.burn||a.seeded||s.t-a.t<.51||a.heat<.4||cap<=0||dry<.33)continue
  a.seeded=true
  const d=min(34,a.r*.59)
  for(const u of a.tree?[0]:[-1.28,.25,1.64,3.05])ignite(a,wind+u,d,a.fuelDepth??a.depth??0)
 }
 for(const a of grass.slice()){
  if(a.heat<=0)continue
  const age=s.t-a.t
  const near=grass.filter(o=>o!==a&&o.heat>.4&&hypot(o.x-a.x,o.y-a.y)<33).length
  a.heat=max(0,a.heat-dt*(.125/(a.fuel||1)+.26*wet+.71*s.rain)/(1+.09*near))
  a.intensity=min(1,age*3)*min(1,a.heat*1.45)*(a.fuel||1)
  if(a.heat<.05){a.heat=0;continue}
  const travel=a.travel??.57
  const f=min(1,age/travel)
  const front={x:a.px+(a.x-a.px)*f,y:a.py+(a.y-a.py)*f}
  if(age<.1)continue
  if(a.heat>.29)exposure(s,front,a.r*.93,hurt,damage)
  if(age>travel*.45&&!a.lit&&dry>.28){
   a.lit=age>travel+1.68
   localTrees(trees,a.x,a.y,38,(b,id)=>{
    if(s.charred?.[id]!=null||dist(a,b)>a.r+b.r*.41||!path(a,b.x,b.y))return
    // Trees warm for several ticks before crown ignition. Several fronts
    // converging on the same trunk supply heat together.
    const tree=(s.warming??={})[id]??={t:s.t,hot:0}
    tree.hot=max(0,tree.hot-(s.t-tree.t)*(.11+.53*wet+.9*s.rain))+dt*a.heat*max(0,1.3-dist(front,b)/32)
    tree.t=s.t
    if(tree.hot<.48+.38*wet)return
    ;(s.charred??={})[id]=s.t
    if(!s.felled?.[id])fall(s,id,b,wind+.48*sin(id),s.t+2.55,.9)
    if(s.scars.length>=105||s.scars.some(o=>o.burn&&o.tree&&dist(o,b)<23))return
    s.scars.push({x:b.x,y:b.y,t:s.t,r:b.r*.6+24,burn:1,tree:true,depth:3,fuelDepth:a.depth+1})
   })
  }
  if(age<travel/max(.59,dry)||a.sent||a.heat<.32||cap<=0)continue
  a.sent=true
  const u=a.angle+.5*sin(wind-a.angle)+.42*cos(a.x*.3+a.y)
  const d=19+1.8*cos(a.x)
  if(!ignite(a,u,d,a.depth+1)||a.depth%3===1)ignite(a,u+(a.depth%2?1:-1)*1.21,d+1,a.depth+1)
 }
}
