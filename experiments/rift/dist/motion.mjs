import {shore} from './atlas.mjs'
import {disturb} from './water.mjs'
const {abs,atan2,cos,exp,hypot,sin,min,max,floor}=Math
const clip=(x,r)=>min(r,max(-r,x)),wrap=a=>atan2(sin(a),cos(a))
const inertia={gun:0,core:0,carrier:.16,walker:.56,guard:.81,interceptor:1.04,flank:1.19,jammer:.78,scout:1}
function massInv(a){return a.heavy?.28:inertia[a.type]??1}
// Resolve the normal component only. A glancing impact retains sideways motion.
export function contact(a,b,dt){
 const dx=b.x-a.x,dy=b.y-a.y,r=(a.r+b.r)*.81
 if(abs(a.z-b.z)>23||abs(dx)>r||abs(dy)>r)return 0
 const d=hypot(dx,dy),u=massInv(a),v=massInv(b)
 if(d>=r||!(u+v))return 0
 const x=d?dx/d:1,y=d?dy/d:0
 const push=min(r-d,dt*166)/(u+v)
 const approach=max(0,(a.vx-b.vx)*x+(a.vy-b.vy)*y)
 const j=1.28*approach/(u+v)
 a.x-=push*u*x;a.y-=push*u*y;b.x+=push*v*x;b.y+=push*v*y
 a.vx-=j*u*x;a.vy-=j*u*y;b.vx+=j*v*x;b.vy+=j*v*y
 return approach
}
export function bodies(s,dt,constrain,free,clearPath){
 const p=s.p,near=[]
 for(const a of s.ships){
  if(a.port||a.hp<=0||a.retired||a.roost||a.caught||abs(a.x-p.x)>1500||abs(a.y-p.y)>1500)continue
  const walker=a.type==='walker',bird=a.type==='bird',slow=a.type==='carrier'
  if(!bird){
   for(const b of near)contact(a,b,dt)
   near.push(a)
   if(free&&a.z>35&&p.dash<=0){
    // Use the physical fuselage rather than the targeting reticle.
    const hull={...p,r:17}
    if(contact(a,hull,dt)>0){
     p.x=hull.x;p.y=hull.y;p.vx=hull.vx;p.vy=hull.vy
     constrain(p,s.broken)
    }
   }
   if(massInv(a))constrain(a,s.broken)
  }
  const moving=a.stun<=s.t&&a.lastX!=null&&dt>0
  const step=moving?min(410*dt,hypot(a.x-a.lastX,a.y-a.lastY)):0
  if(step>0&&walker&&a.heavy&&clearPath)clearPath(s,a)
  a.lastX=a.x;a.lastY=a.y
  const speed=step/(dt||1)
  if(walker){
   const stride=a.heavy?65:48,last=a.stride||0
   a.stride=last+step/stride
   if(step&&shore(a.x,a.y)<0){
    const drag=exp(-1.5*dt)
    a.vx*=drag;a.vy*=drag
    if(floor(a.stride*2)!==floor(last*2)){
     const side=floor(a.stride*2)%2?12:-12
     disturb(s,a.x+side*sin(a.dir),a.y-side*cos(a.dir),a.heavy?1.62:1.05,'step')
    }
   }
  }
  if(!walker&&!bird&&a.z<64&&speed>98&&!(a.wash>s.t)&&shore(a.x,a.y)<-9){
   disturb(s,a.x,a.y,.43+speed*.0013,'wash');a.wash=s.t+.31
  }
  if(a.type==='core'||a.type==='gun')continue
  const old=a.heading??a.dir,rate=walker?(a.heavy?2.36:3.58):slow?1.8:bird?8:5.7
  const delta=clip(wrap(a.dir-old),rate*dt)
  a.heading=old+delta
  const accel=((a.vy-(a.prevY??a.vy))*cos(old)-(a.vx-(a.prevX??a.vx))*sin(old))/(dt||1)
  const lean=clip(.06*delta/(dt||1)+.00031*accel,slow?.17:walker?.09:bird?.78:.57)
  const f=1-exp(-dt*(slow?3:8))
  a.bank=(a.bank||0)+f*(lean-(a.bank||0))
  a.thrust=(a.thrust||0)+f*(min(1,speed/235)-(a.thrust||0))
  a.prevX=a.vx;a.prevY=a.vy
  if(bird)a.beat=((a.beat??a.id%8)+dt*(10+14*a.thrust+6*abs(a.bank)))%8
 }
}
