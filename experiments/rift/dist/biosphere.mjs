// All distances in Delta world coordinates, all clocks in simulation seconds.
// The same wind drives rain, foliage, exhaust, spray and the spread of fire.
const {hypot,sin,cos,min,max,floor,abs,atan2,exp}=Math
const clip=x=>min(1,max(0,x)),smooth=x=>clip(x)**2*(3-2*clip(x))
export function weatherStep(s,dt){
 const t=s.t
 const phase=t%75
 const storm=smooth((phase-6)/11)*smooth((40-phase)/12)
 const gust=.49+.24*sin(.72*t)+.18*cos(1.47*t)+.09*sin(2.69*t)
 const rain=storm*(.77+.22*gust)
 const u=2.76+.35*sin(t*.126)+.26*sin(t*.61)
 const speed=9+gust*11+rain*(17+gust*27)
 s.rain=rain
 s.windX=cos(u)*speed;s.windY=sin(u)*speed
 // Rain saturates the ground quickly; evaporation continues after the shower.
 s.wet=clip((s.wet||0)+dt*(rain*.265*(1-(s.wet||0))-(1-rain)*.036))
 const flash=min(abs(phase-16.5),abs(phase-26.2))
 s.flash=rain*exp(-flash*6)*(.64+.36*cos(39*flash))
}
const cells=new WeakMap(),size=144,key=(i,j)=>i*1000+j
function grid(trees){
 let g=cells.get(trees)
 if(g)return g
 g=new Map()
 for(let j=0;j<trees.length;j++){
  const a=trees[j],k=key(floor(a.x/size),floor(a.y/size))
  if(!g.has(k))g.set(k,[])
  g.get(k).push(j)
 }
 cells.set(trees,g)
 return g
}
export function appendTree(trees,a){
 const g=grid(trees),k=key(floor(a.x/size),floor(a.y/size))
 if(!g.has(k))g.set(k,[])
 g.get(k).push(trees.length)
 trees.push(a)
}
export function localTrees(trees,x,y,r,visit){
 const g=grid(trees)
 for(let i=floor((x-r)/size);i<=floor((x+r)/size);i++)
  for(let j=floor((y-r)/size);j<=floor((y+r)/size);j++){
   const list=g.get(key(i,j))
   if(list)for(const id of list)visit(trees[id],id)
  }
}
// Append only: old saves refer to the first forest by index.
export function thicken(trees,rng,valid){
 const g=grid(trees)
 function plant(x,y,r){
  if(!valid(x,y))return
  const i=floor(x/size),j=floor(y/size)
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
   const q=g.get(key(u,v))
   if(q)for(const n of q){
    const a=trees[n]
    if((a.x-x)**2+(a.y-y)**2<(.49*(r+a.r))**2)return
   }
  }
  const k=key(i,j)
  if(!g.has(k))g.set(k,[])
  g.get(k).push(trees.length)
  trees.push({x,y,r,a:rng()*6.283})
 }
 const groves=[[1620,330],[1760,520],[2210,575],[1650,545],[-380,3020],[150,2770],[-60,2690],[-765,2560],[2150,-1090],[2610,-665]]
 for(let j=0;j<585;j++){
  const [x,y]=groves[j]||[rng()*8350-4175,rng()*6840-3420]
  const u=rng()*6.28,wide=115+rng()*259,depth=65+rng()*145
  for(let i=0;i<56;i++){
   const a=rng()*6.28,d=Math.sqrt(rng()),dx=cos(a)*d*wide,dy=sin(a)*d*depth
   plant(x+dx*cos(u)-dy*sin(u),y+dx*sin(u)+dy*cos(u),16+(1-d)*13+rng()*20)
  }
 }
 return trees
}
export function fall(s,id,a,u,t,force=1){
 const fallen=s.felled??={}
 if(fallen[id]&&fallen[id].t<=t)return false
 if(!fallen[id])(s.toppling??=[]).push(id)
 fallen[id]={dir:u,t,force,duration:(.59+a.r*.008)/min(2,max(.85,force))}
 return true
}
// Sweep the entire segment. A low wing can clip a canopy before ground contact.
export function sweep(s,trees,p,q,r,force){
 const dx=q.x-p.x,dy=q.y-p.y,d2=dx*dx+dy*dy
 let hits=0
 localTrees(trees,(p.x+q.x)/2,(p.y+q.y)/2,r+Math.sqrt(d2)*.5+30,(a,j)=>{
  if(s.felled?.[j]?.t<=s.t)return
  const u=clip(((a.x-p.x)*dx+(a.y-p.y)*dy)/(d2||1))
  const z=p.z+(q.z-p.z)*u
  if(z>a.r*1.12+5)return
  const x=a.x-p.x-u*dx,y=a.y-p.y-u*dy
  if(x*x+y*y>(r+a.r*.33)**2)return
  const angle=atan2(dy,dx)+.36*Math.sign(dx*y-dy*x)+.12*sin(j)
  if(fall(s,j,a,angle,s.t,force))hits++
 })
 return hits
}
export function intensity(a,t){
 if(!a.burn)return 0
 const age=t-a.t,life=a.burn===2?17:9
 return smooth(age/.56)*smooth((life-age)/2.9)*(a.heat??1)
}
export function firefront(s,shore,hurt,trees,damage){
 if((s.fireCheck||0)>s.t)return
 const dt=min(.5,max(.01,s.t-(s.fireTime??s.t-.2)))
 s.fireCheck=s.t+.2;s.fireTime=s.t
 const wet=s.wet||0,wind=atan2(s.windY||0,s.windX??1),speed=hypot(s.windX||0,s.windY||0)
 const pending=[]
 for(const a of s.scars.slice()){
  if(!a.burn)continue
  const age=s.t-a.t,life=a.burn===2?17:9
  if(age<0)continue
  if(age>=life){a.burn=0;a.out=s.t;continue}
  // Cooling depends on accumulated exposure, local fuel and surface moisture.
  const heat=a.heat??1
  const cooling=s.rain*(.18+.34*wet+.13*s.rain)+(a.tree?.14*wet:0)
  a.heat=clip(heat+dt*((1-heat)*.16*(1-wet)*(1-s.rain)-cooling*(a.burn===2?.66:1)))
  if(a.heat<.065){a.out=s.t;a.burn=0;a.steam=s.rain>.22;continue}
  const power=intensity(a,s.t),r=a.r*(.28+.28*power)
  if(age>1&&power>.18){
   if(s.p.z<65&&hypot(s.p.x-a.x,s.p.y-a.y)<r&&s.t>=(s.heatAt||0)){
    hurt(s,Math.ceil(3*power),{cause:'fire'});s.heatAt=s.t+1
   }
   if(damage)for(const b of s.ships){
    if(b.hp<=0||b.z>35||b.type==='core'||b.heatAt>s.t||hypot(b.x-a.x,b.y-a.y)>r)continue
    b.heatAt=s.t+1;damage(s,b,Math.ceil(5*power),'fire',a)
   }
  }
  if(!trees||power<.25)continue
  // Only a tree that has actually taken heat can lose its canopy.
  const reach=a.r+45
  let next=-1,best=Infinity
  localTrees(trees,a.x,a.y,reach,(b,j)=>{
   const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)
   if(d>reach)return
   if(age>1.3&&d<r*1.24){
    const marks=s.charred??={}
    if(marks[j]==null)marks[j]=s.t
    if(s.t-marks[j]>2.5&&!s.felled?.[j])fall(s,j,b,wind+.48*sin(j),s.t,.9)
   }
   if(s.charred?.[j]!=null||d<max(25,r*.92))return
   const score=d*(1-.5*cos(atan2(dy,dx)-wind))
   if(score<best){best=score;next=j}
  })
  if(s.grass||next<0||wet>.71||s.rain>.56||age<1.13||a.nextSpread>s.t||(a.depth||0)>=3||(a.children||0)>=(a.burn===2?3:1))continue
  if(pending.length>=3)continue
  const b=trees[next]
  a.nextSpread=s.t+1.86-speed*.012
  if(shore(b.x,b.y)<8||[.25,.5,.75].some(f=>shore(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f)<=0))continue
  if(s.scars.some(o=>o.burn&&hypot(o.x-b.x,o.y-b.y)<31)||pending.some(o=>hypot(o.x-b.x,o.y-b.y)<31))continue
  a.children=(a.children||0)+1
  pending.push({x:b.x,y:b.y,t:s.t,r:32+b.r*.55,burn:1,depth:(a.depth||0)+1,tree:true})
 }
 for(const a of pending){
  if(s.scars.length>=105)s.scars.shift()
  s.scars.push(a)
 }
}
