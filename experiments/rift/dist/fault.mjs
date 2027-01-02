// The pilot, ray tests and the capsule use these same prisms.
const {min,max,cos,sin,hypot}=Math
const bounded=(x,r)=>max(-r,min(r,x))
const cache=new WeakMap()
export function cutList(c,hull,outer){
 const saved=cache.get(c)
 if(saved&&saved.open===c.sealOpen&&saved.count===c.broken.length&&saved.n===(c.cuts?.length||0))return saved.parts
 const parts=hull.filter(b=>b.id!=='aft'&&(!c.sealOpen||b.id!=='panel'))
 for(const b of outer){
  if(c.broken.includes(b.id))continue
  let slabs=[b]
  for(const q of c.cuts||[]){
   if(q.id!==b.id)continue
   const x=b.w>b.d?'x':'y',size=x==='x'?'w':'d'
   const next=[]
   for(const a of slabs){
    const l=a[x]-a[size]/2,r=a[x]+a[size]/2
    for(const [u,v] of [[l,min(r,q.at-q.span)],[max(l,q.at+q.span),r]]){
     if(v-u>15)next.push({...a,[size]:v-u,[x]:(u+v)/2})
    }
   }
   slabs=next
  }
  parts.push(...slabs)
 }
 cache.set(c,{parts,open:c.sealOpen,count:c.broken.length,n:c.cuts?.length||0})
 return parts
}
export function breakFace(s,b){
 const c=s.colossus,p=s.p,along=b.id!=='pier'
 const x=b.x+bounded(p.x-b.x,b.w/2),y=b.y+bounded(p.y-b.y,b.d/2)
 const span=137
 const q={id:b.id,at:along?x:y,span,x,y,t:s.t}
 ;(c.cuts??=[]).push(q)
 const list=c.debris??=[]
 const dir=Math.atan2(y-p.y,x-p.x)
 for(let i=0;i<26;i++){
  const u=i*2.39996+dir,r=6+14*(.5+.5*sin(i*1.39)),d=sin(i*4.12)*105
  list.push({x:x+(along?d:0),y:y+(along?0:d),z:38+119*(i%7)/6,r,
   vx:cos(dir)*68+cos(u)*109,vy:sin(dir)*68+sin(u)*109,vz:39+3*i,spin:u,roll:0})
 }
 if(list.length>72)list.splice(0,list.length-72)
 return q
}
export function rockfall(s,dt,walls,api){
 const c=s.colossus,p=s.p
 if(!c.debris)return
 scatter(c.debris)
 for(const a of c.debris){
  if(a.rest)continue
  a.vz-=241*dt;a.z+=a.vz*dt
  const dx=a.vx*dt,dy=a.vy*dt
  a.x+=dx;a.y+=dy;a.spin+=a.vz*dt*.042;a.roll+=dt*4.5
  for(const b of walls){
   if(b.h<a.z-a.r||Math.abs(a.x-b.x)>b.w*.5+a.r||Math.abs(a.y-b.y)>b.d*.5+a.r)continue
   if(Math.abs(a.x-dx-b.x)>=b.w*.5+a.r){a.x-=dx;a.vx*=-.45}
   else if(Math.abs(a.y-dy-b.y)>=b.d*.5+a.r){a.y-=dy;a.vy*=-.45}
  }
  if(a.r>13&&a.vz<-52&&!(c.shock>s.t)&&hypot(p.x-a.x,p.y-a.y,p.z-a.z)<a.r+15){
   p.vx+=a.vx*.48;p.vy+=a.vy*.48;api.hurt(s,6,{cause:'rock'});c.shock=s.t+.9
  }
  if(a.z<a.r*.55){
   a.z=a.r*.55
   if(a.vz<-98)api.fx(s,'spark',a,'#db9574',2)
   a.vz*=-.29;a.vx*=.54;a.vy*=.54
   if(a.vz<12)a.rest=true
  }
 }
}
// A short visibility graph is rebuilt only on launch or when a new gap opens.
export function route(walls,from,to,hit){
 const nodes=[from,to]
 const barrier=walls.filter(b=>b.y+b.d/2>from.y-180)
 for(const a of barrier){
  for(const sign of [-1,1])for(const side of [-1,1]){
   const x=a.x+sign*(a.w/2+57),y=a.y+side*(a.d/2+57)
   if(Math.abs(x)<843&&y>=from.y&&y<to.y)nodes.push({x,y})
  }
 }
 const dist=nodes.map(()=>Infinity),done=new Set(),parent=[]
 dist[0]=0
 for(;;){
  let j=-1
  for(let i=0;i<nodes.length;i++)if(!done.has(i)&&dist[i]<(j===-1?Infinity:dist[j]))j=i
  if(j<0)return null
  if(j===1)break
  done.add(j)
  const a=nodes[j]
  for(let k=1;k<nodes.length;k++){
   if(done.has(k))continue
   const b=nodes[k],dx=b.x-a.x,dy=b.y-a.y,d=dist[j]+hypot(dx,dy)
   if(d>=dist[k]||barrier.some(o=>Math.abs(b.x-o.x)<o.w/2+39&&Math.abs(b.y-o.y)<o.d/2+39||hit(a.x,a.y,dx,dy,o,39)))continue
   dist[k]=d;parent[k]=j
  }
 }
 const path=[]
 for(let j=1;j;j=parent[j])path.unshift({...nodes[j],z:43,label:'Путь ядра'})
 return path
}

// Inelastic contacts. Use the inscribed core, leaving clearance for jagged edges.
export function scatter(list){
 for(let i=0;i<list.length;i++){
  const a=list[i]
  if(a.rest)continue
  for(let j=0;j<i;j++){
   const b=list[j],r=.76*(a.r+b.r),x=a.x-b.x
   if(b.rest||Math.abs(x)>=r)continue
   const y=a.y-b.y,z=a.z-b.z,d2=x*x+y*y+z*z
   if(d2>=r*r||d2<.001)continue
   const d=Math.sqrt(d2),dot=(a.vx-b.vx)*x+(a.vy-b.vy)*y+(a.vz-b.vz)*z
   const kick=-1.21*min(0,dot)/d2,shift=.37*(r-d)/d
   const f=b.r**3/(b.r**3+a.r**3),g=1-f
   a.vx+=x*kick*f;a.vy+=y*kick*f;a.vz+=z*kick*f
   b.vx-=x*kick*g;b.vy-=y*kick*g;b.vz-=z*kick*g
   a.x+=x*shift*f;a.y+=y*shift*f;a.z+=z*shift*f
   b.x-=x*shift*g;b.y-=y*shift*g;b.z-=z*shift*g
  }
 }
}
