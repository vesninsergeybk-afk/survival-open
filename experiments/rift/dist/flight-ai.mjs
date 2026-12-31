// Delta pilots plan from their own sightings and the last relayed coordinates.
const {atan2,cos,sin,hypot,abs,min,max}=Math
const range=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const guns={
 scout:[514,2,8,.95],flank:[552,3,7,1.14],interceptor:[594,3,7,1.18],
 guard:[479,2,11,1.23],jammer:[460,2,7,1.39],carrier:[480,2,9,1.62]
}
export function approach(s,a,target,d){
 const t=s.t,side=a.side||(a.id%2?1:-1),kind=a.type
 const vx=target.vx||0,vy=target.vy||0
 const bearing=atan2(a.y-target.y,a.x-target.x)
 const keep=kind==='jammer'?464:kind==='interceptor'?426:kind==='guard'?373:kind==='flank'?332:311
 const wounded=a.cracked&&a.hp<a.max*.36
 const rangeGoal=keep+(wounded?118:0)+38*sin(a.id+t*.97)
 let u=bearing+side*(d<keep*.73?.17:kind==='flank'?1.09:.54)
 // A wingman crosses behind the target while the other one maintains contact.
 if(kind==='flank'&&hypot(vx,vy)>65&&d>262)u=atan2(vy,vx)+side*1.94
 let x=target.x+rangeGoal*cos(u)+vx*.38,y=target.y+rangeGoal*sin(u)+vy*.38
 for(const b of s.ships){
  if(b===a||!guns[b.type]||b.hp<=0||abs(b.z-a.z)>45)continue
  const dx=a.x-b.x,dy=a.y-b.y,r=hypot(dx,dy)
  if(r>0&&r<191){const k=(191-r)/r;x+=dx*k;y+=dy*k}
 }
 let speed=d<keep*.71?276:kind==='flank'?246:196
 // Escape the indicated impact zone instead of tracking straight through it.
 for(const c of s.comets){
  if(c.duration-c.age>.8||c.age<.12||a.stun>t)continue
  const dx=a.x-c.tx,dy=a.y-c.ty
  if(hypot(dx,dy)>c.r+101)continue
  const v=atan2(dy,dx)+side*.32
  x=a.x+cos(v)*259;y=a.y+sin(v)*259;speed=306;break
 }
 return {x,y,speed}
}
export function lead(a,p,delay){
 const speed=guns[a.type][0]
 const x=p.x-a.x+(p.vx||0)*delay,y=p.y-a.y+(p.vy||0)*delay
 const vx=p.vx||0,vy=p.vy||0,A=speed*speed-vx*vx-vy*vy,B=x*vx+y*vy
 const f=delay+(A>0?min(1.63,(B+Math.sqrt(B*B+A*(x*x+y*y)))/A):0)
 return {x:p.x+vx*f,y:p.y+vy*f,z:p.z??43}
}
export function burst(s,a,b,fx){
 const [speed,count,damage,cool]=guns[a.type]
 if(!s.bursts)s.bursts=[]
 const base=atan2(b.y-a.y,b.x-a.x)
 for(let j=0;j<count;j++){
  const u=base+(j-(count-1)*.5)*.068
  s.bursts.push({at:s.t+j*.12,id:a.id,u,speed,z:b.z,damage,first:!j})
 }
 a.fire=s.t+cool+(a.id%5)*.059
}
export function fireBursts(s,fx){
 if(!s.bursts?.length)return
 s.bursts=s.bursts.filter(o=>{
  if(o.at>s.t)return true
  const a=s.ships.find(a=>a.id===o.id)
  if(!a||a.hp<=0||a.stun>s.t||a.caught||a.evade>s.t||s.t-o.at>.35)return false
  const dx=cos(o.u),dy=sin(o.u)
  s.shots.push({x:a.x+dx*a.r*.8,y:a.y+dy*a.r*.8,z:a.z,vx:dx*o.speed,vy:dy*o.speed,
   endZ:o.z,life:1.75,hurt:o.damage,aa:false,src:a.id,cause:'pilot'})
  a.recoil=s.t
  if(o.first)fx(s,'enemy',a)
  return false
 })
}
export function evadeFlock(s,a,dt){
 const t=s.t
 if(a.scatterUntil>t||a.sacrifice||a.recover>t||a.breakAway>t)return false
 if(!(a.dodgeAt>t)){
  // A bird committed to a dive will not break immediately. Other birds split
  // along different escape vectors, with a cooldown before a second break.
  const committed=range(a,s.p)<81
  for(const b of s.comets){
   if(committed||b.age<.085+.023*(a.id%6)||b.duration-b.age>.81)continue
   const x=a.x-b.tx,y=a.y-b.ty
   if(hypot(x,y)>b.r+84||abs(a.z-b.tz)>73)continue
   a.peel=atan2(y,x)+.24*sin(a.id);a.peelUntil=t+.53
   a.climb=a.id%3===0?138:40;a.dodgeAt=t+2.42;break
  }
  if(!(a.peelUntil>t)&&!committed)for(const m of s.missiles){
   if(m.enemy||m.miss||m.bait||m.age<.095||abs(a.z-m.z)>58)continue
   const dx=a.x-m.x,dy=a.y-m.y,d=hypot(dx,dy)
   if(d>462||d<55||dx*m.vx+dy*m.vy<=0||abs(dx*sin(m.dir)-dy*cos(m.dir))>104)continue
   a.peel=m.dir+(dx*m.vy>dy*m.vx?-1:1)*1.47
   a.peelUntil=t+.48;a.dodgeAt=t+1.94;a.climb=a.id%2?137:37;break
  }
 }
 if(!(a.peelUntil>t))return false
 const k=min(1,dt*11)
 a.vx+=(cos(a.peel)*367-a.vx)*k;a.vy+=(sin(a.peel)*367-a.vy)*k
 a.z+=(a.climb-a.z)*dt*6
 a.dir=atan2(a.vy,a.vx);a.x+=a.vx*dt;a.y+=a.vy*dt
 return true
}
