import {shore,peaks} from './atlas.mjs'
import {bank,ridges} from './valley.mjs'
const {cos,sin,abs,max,min,hypot,sqrt,floor,ceil,exp}=Math
const clip=x=>max(0,min(1,x))
const tileSize=96
// Only Basin may certify its fresh, never subsequently written index arrays.
// The mapping is weak: superseded topology tokens are not retained here.
const waterTopologies=new WeakMap()
function registerTopology(index){
 const token=Object.freeze({index})
 waterTopologies.set(token,index)
 return token
}
export function stableWaterTopology(token,index){
 const known=waterTopologies.get(token)
 return known!==undefined&&known===index
}
// Impact sources live in world coordinates and are stepped with the simulation.
// A trail is a succession of expanding rings. Its envelope forms the bow wave.
export function disturb(s,x,y,power,kind='impact'){
 if(!s.land||(s.delta?shore:bank)(x,y)>12)return
 const surface=s.waves
 if(surface.length>=42)surface.shift()
 surface.push({x,y,power,t:s.t,kind,heading:Math.atan2(s.p.vy,s.p.vx),speed:hypot(s.p.vx,s.p.vy)})
}
export function ripple(s,dt,start){
 const p=s.p
 s.waves=s.waves.filter(a=>s.t-a.t<(a.kind==='wake'?1.48:2.28))
 const speed=min(1,hypot(p.vx,p.vy)/260)
 if(!s.high&&s.t>=s.nextWake&&(s.delta?shore:bank)(p.x,p.y)<12){
  const u=cos(p.dir),v=sin(p.dir),q=speed>.12?13:0
  disturb(s,p.x-u*q,p.y-v*q,p.dash?1.69:.38+speed*.51,'wake')
  s.nextWake=s.t+(p.dash?.018:speed>.3?.032:.48)
 }
 for(let i=start;i<s.events.length;i++){
  const e=s.events[i]
  if(e.type==='boom'&&e.unit&&e.ground===false)continue
  if(e.type==='ripple'&&!e.wetImpact)disturb(s,e.x,e.y,1.8)
  if(e.type==='rail')disturb(s,e.x2,e.y2,2.1)
  if(['boom','nova','rupture','pulse','parry','dash','hurt'].includes(e.type)){
   disturb(s,e.x,e.y,e.type==='pulse'?4:e.type==='boom'?3.2:1.75)
  }
 }
}
// Cached shoreline samples include a strip on dry land. Signed distance in
// the last vertex channel clips the triangles on both graphics back ends.
function buildTile(x,y,step,bank){
 const n=tileSize/step,N=n+1,xy=new Float32Array(N*N*3),faces=[]
 let i=0
 for(let j=0;j<=n;j++)for(let k=0;k<=n;k++){
  const X=x+k*step,Y=y+j*step
  xy[i++]=X;xy[i++]=Y;xy[i++]=-bank(X,Y)
 }
 for(let j=0;j<n;j++)for(let k=0;k<n;k++){
  let a=j*N+k,b=a+1,c=a+N,d=c+1
  if(max(xy[a*3+2],xy[b*3+2],xy[c*3+2],xy[d*3+2])<=0)continue
  faces.push(a,b,c,c,b,d)
 }
 if(!faces.length)return null
 if(faces.length===n*n*6)return {xy,faces:new Uint16Array(faces),x,y,gridCount:N*N}
 // Dry vertices not referenced by any triangle need no wave, normal or colour.
 // Use the original grid weight for the LOD cap so no scene gains detail by accident.
 const map=new Uint16Array(N*N)
 for(const i of faces)map[i]=1
 let count=0
 for(let i=0;i<map.length;i++)if(map[i])map[i]=++count
 const points=new Float32Array(count*3)
 for(let i=0;i<map.length;i++)if(map[i]){
  const j=(map[i]-1)*3;points[j]=xy[i*3];points[j+1]=xy[i*3+1];points[j+2]=xy[i*3+2]
 }
 const index=new Uint16Array(faces.length)
 for(let i=0;i<index.length;i++)index[i]=map[faces[i]]-1
 return {xy:points,faces:index,x,y,gridCount:N*N}
}
export class Basin{
 constructor(){
  this.cache=new Map()
  this.bytes=0
  this.vertices=new Float32Array(65535*10)
  this.topologyTiles=[]
  this.topology=registerTopology(new Uint16Array(0))
 }
 // Grid spacing follows the projected pixel footprint; the contour and phases
 // stay fixed in world coordinates across changes of detail and camera roll.
 tiles(l,alt,step,delta){
  let cells=0,tiles=[],rad=tileSize*.79*l.scale
  const offset=l.d*alt/l.c
  const dx=(abs(l.u)*l.w+abs(l.v)*l.h/l.c)*.5/l.scale,dy=(abs(l.v)*l.w+abs(l.u)*l.h/l.c)*.5/l.scale
  const cx=l.x-offset*l.v,cy=l.y-offset*l.u
  let i0=max(delta?-48:-13,floor((cx-dx)/tileSize)),i1=min(delta?90:14,ceil((cx+dx)/tileSize))
  let j0=max(delta?-48:-18,floor((cy-dy)/tileSize)),j1=min(delta?48:18,ceil((cy+dy)/tileSize))
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
   const x=i*tileSize,y=j*tileSize
   if(!delta&&((x>120&&x<480)||x<-864||x>=480&&Math.abs(y+48-56)>240))continue
   const [u,v]=l.screen(x+48,y+48,-alt)
   if(u<-rad||v<-rad||u>l.w+rad||v>l.h+rad)continue
   const key=step*65536+(delta?32768:0)+(j+48)*192+(i+48)
   if(!this.cache.has(key)){
    const tile=buildTile(x,y,step,delta?shore:bank)
    // Keep fine shoreline tiles bounded even after repeated inspection flights.
    this.bytes+=tile?tile.xy.byteLength+tile.faces.byteLength:0
    while(this.bytes>12582912||this.cache.size>=1200){
     const key0=this.cache.keys().next().value,old=this.cache.get(key0)
     if(old)this.bytes-=old.xy.byteLength+old.faces.byteLength
     this.cache.delete(key0)
    }
    this.cache.set(key,tile)
   }
   const tile=this.cache.get(key)
   if(tile){
    cells+=tile.gridCount
    if(cells>65000)return this.tiles(l,alt,min(96,step*2),delta)
    tiles.push(tile)
   }
  }
  return tiles
 }
 // Only an identical, ordered set of immutable cached tiles may reuse indices.
 // A different LOD, shoreline, order, or evicted/rebuilt tile is a miss.
 topologyFor(tiles){
  if(tiles.length===this.topologyTiles.length&&tiles.every((tile,i)=>tile===this.topologyTiles[i]))return this.topology
  let length=0
  for(const tile of tiles)length+=tile.faces.length
  const index=new Uint16Array(length)
  let used=0,ni=0
  for(const tile of tiles){
   const {xy,faces}=tile
   for(let j=0;j<faces.length;j++)index[ni++]=faces[j]+used
   used+=xy.length/3
  }
  this.topologyTiles=tiles.slice()
  // Published indices have their own storage and are never written again.
  return this.topology=registerTopology(index)
 }
 mesh(s,l,eco=false){
  const alt=s.delta?s.p.z:43+91*s.lift,z=l.scale,water=s.delta?shore:bank
  const step=z>3.75?2:z>2.1?3:z>1.05?4:z>.65?6:z>.33?8:12
  const tiles=this.tiles(l,alt,eco?min(16,step*2):step,s.delta)
  const out=this.vertices,topology=this.topologyFor(tiles)
  const u=l.u,v=l.v,q=l.d/l.c,t=s.t,k=s.rain,force=.54+.73*k
  const wind=hypot(s.windX||0,s.windY||0)||1,wx=(s.windX||0)/wind,wy=(s.windY||0)/wind
  const A=(.62*k+.09)*abs(wx),B=(.62*k+.09)*abs(wy),st=sin(t),ct=cos(t)
  const src=s.waves.map(o=>{
   const dt=t-o.t,trail=o.kind==='wake',r=dt*(trail?58:86)
   return {x:o.x,y:o.y,r,trail,outer:(r+21)**2,inner:max(0,r-37)**2,amp:o.power*max(0,1-dt/(trail?1.48:2.28))}
  })
  let used=0
  // Project nearby silhouettes onto the horizontal reflector. Mirrored images
  // shift with object altitude, view inclination, wind and ring displacement.
  const mirrors=[],full=l.day?.reflect
  if(!full)for(const a of [s.p,...s.ships]){
   if(a.flak||a.roost||a.hp<=0)continue
   const h=s.delta?(a.z??alt):alt
   const x=a.x+v*h*q,y=a.y+u*h*q
   if(water(x,y)>46)continue
   mirrors.push({x,y,cs:cos(a.dir),sn:sin(a.dir),scale:a===s.p?l.hull:a.r/34})
  }
  const heat=l.day?.heat||[]
  const banks=[]
  for(const [x,y,r,h] of (s.delta?peaks:ridges)){
   if(!full&&!(s.delta&&s.broken&&x===peaks[0][0]&&y===peaks[0][1])&&water(x,y)<r+h*q)banks.push({x,y,r,h})
  }
  for(const tile of tiles){
   const {xy,x:X,y:Y}=tile,count=xy.length/3
   const near=src.filter(o=>{
    const dx=abs(o.x-X-48),dy=abs(o.y-Y-48)
    return max(0,dx-48)**2+max(0,dy-48)**2<o.outer&&(dx+48)**2+(dy+48)**2>o.inner
   })
   const hot=s.boil?.filter(o=>abs(o.x-X-48)<o.r+64&&abs(o.y-Y-48)<o.r+64)
   const fires=heat.filter(o=>abs(o.x-X-48)<o.r+64&&abs(o.y-Y-48)<o.r+64)
   const m=mirrors.filter(o=>abs(o.x-X-48)<88&&abs(o.y-Y-48)<88)
   const shade=banks.filter(o=>abs(o.x-X-48)<52+o.r+o.h*q&&abs(o.y-Y-48)<52+o.r+o.h*q)
   for(let j=0;j<count;j++){
    const x=xy[j*3],y=xy[j*3+1],depth=xy[j*3+2],n=(used++)*10
    const a=x*.031+y*.127-t*2.35+sin(x*.037+y*.021+t*.42)*1.3,b=x*-.079+y*.063-t*1.67+cos(x*.028-t*.72),c=x*.057+y*.247+t*3.1+sin(y*.071+x*.05-t)
    const sa=sin(a),sb=sin(b),bc=cos(b),ca=cos(a),cb=.49*bc,cc=.21*cos(c)
    let h=force*(sa+.49*sb+.21*sin(c))
    let gx=force*(.045*ca-.107*cb+.087*cc),gy=force*(.131*ca+.063*cb+.255*cc),foam=0
    if(s.delta){
     // Stationary wave vectors. Turning wind changes amplitude, never world position.
     const a0=x*.196-y*.048+t*3.9+.54*sin(.066*y),b0=y*.204+x*.058-t*3.41
     h+=A*sin(a0)+B*sin(b0);gx+=.196*A*cos(a0)+.058*B*cos(b0);gy+=.204*B*cos(b0)-.048*A*cos(a0)
     if(!eco&&k>.12){
      const ripple=sin(x*.413+t*13)*cos(y*.319-t*11)*k*.055
      gx+=ripple;gy-=ripple*.63
     }
    }
    for(const o of near){
     const dx=x-o.x,dy=y-o.y,d2=dx*dx+dy*dy
     if(d2>o.outer||d2<o.inner)continue
     const {trail,amp}=o,d=sqrt(d2+.01),f=d-o.r
     const envelope=amp*exp(-f*f/(trail?130:285))
     const phi=f*(trail?.32:.245),wave=cos(phi)*envelope
     h+=wave*(trail?.93:1.55)
     const deriv=-sin(phi)*envelope*.47/d
     gx+=dx*deriv;gy+=dy*deriv;foam+=max(0,wave)*(trail?.33:.47)
    }
    if(hot?.length)for(const a of hot){
     const u=(x-a.x)/a.r,v=(y-a.y)/a.r
     const cloud=sin(x*.039-y*.018+t*1.1)*cos(y*.044+x*.024+t*.33)
     const power=max(0,1-u*u-v*v+.18*cloud)*min(1.7,a.heat)
     if(power<=0)continue
     const phase=x*.069+y*.082+t*7+a.phase+cloud
     const cross=x*.094-y*.061-t*5.2
     const bubble=sin(phase)*cos(cross)
     const radial=sqrt(u*u+v*v+.003),surge=8*radial-t*4.4
     h+=power*(4+2.9*bubble+3.1*sin(surge)+2*cloud)
     const dx=cos(phase)*cos(cross),dy=sin(phase)*sin(cross),rim=24*cos(surge)/(radial*a.r)
     gx+=power*(.2*dx-.27*dy+rim*u)
     gy+=power*(.24*dx+.177*dy+rim*v)
     foam+=power*(.8+.51*bubble+.31*cloud)
    }
    const edge=clip(depth*.21),bankFoam=depth>7.5||depth< -2.5?0:clip(1-abs(depth-2.55-(sa*ct-ca*st)*1.27)*.29)
    const drift=cos(.149*y+.031*x-t*.65)*2.34+sin(.179*x+.067*y+t*.8)*1.76
    const fx=sin(.159*x+.29*y+t*3.3+drift)*.061,fy=sin(y*.37-.071*x-t*2.7+drift)*.064
    gx+=fx;gy+=fy
    // Reflection vector and a sun streak in screen space.
    const nx=-u*gx+v*gy,ny=-v*gx-u*gy
    const up=1/sqrt(1+gx*gx+gy*gy)
    const facing=clip((l.c+ny*l.d)*up),fresnel=(1-facing)**3
    const sunPath=max(0,1-abs((x+385)*u-(y-590)*v+45+sin(y*.057)*18)/122)
    const shine=max(0,1-7*((nx+.084)**2+(ny-.181)**2)),sq=shine*shine
    const glint=(sq*sq)*(sq*shine)*(.05+sunPath*sunPath*.95)
    const shallow=1/(1+max(0,depth)*.051)
    const surf=clip(foam*.6+(bankFoam?bankFoam*(.16+.14*k+sin(b*3+t)*.1):0))
    const scattering=glint*(l.day?.reflect ? .08 : .44-.31*k)+surf*(s.delta?.43:.79)
    let r=.023+.104*shallow+.21*fresnel,g=.139+.485*shallow+.38*fresnel,bv=.246+.32*shallow+.57*fresnel
    if(s.delta){
     const foamLine=clip(1-abs(depth+drift)*.1)
     g*=1-.24*shallow;bv*=1-.21*shallow
     r+=foamLine*.052;g+=.036*edge
    }
    let light=1+.7*ny+.34*nx+.054*h+.09*sin(x*.047+y*.018+t*.56)
    const xx=x+gx*16,yy=y+gy*14
    for(const hill of shade){
     const dx=xx-hill.x,dy=yy-hill.y,d=abs(u*dx-v*dy)/hill.r,along=(v*dx+u*dy)/(hill.h*q)
     if(d<1&&along>0&&along<1.08-d)light*=.58
    }
    for(const a of m){
     const dx=x-a.x+gx*6,dy=y-a.y+gy*8
     const front=(dx*a.cs+dy*a.sn)/a.scale,wing=abs(dx*a.sn-dy*a.cs)/a.scale
     if(front<37&&front>-25&&wing<(front>8?6:32-.88*(front+19))){
      light*=.6
      if(front<-13&&wing<16){g+=.27;bv+=.54}
     }
    }
    for(const o of fires){
     const dx=x-o.x+gx*48,dy=y-o.y+gy*36
     const d=1-((dx*u-dy*v)**2*2+(dx*v+dy*u)**2)/(o.r*o.r)
     if(d>0){
      const e=d*d*o.power*(.49+.4*ca+.29*cb)
      r+=e*o.col[0];g+=e*o.col[1];bv+=e*o.col[2]
     }
    }
    out[n]=x;out[n+1]=y;out[n+2]=h*edge
    out[n+3]=-gx*up;out[n+4]=-gy*up;out[n+5]=up
    out[n+6]=max(0,r*light+scattering);out[n+7]=max(0,g*light+scattering*.98);out[n+8]=max(0,bv*light+scattering*.92)
    out[n+9]=4+max(-.43,min(.43,depth/38))
   }
  }
  return {data:out.subarray(0,used*10),index:topology.index,topology,alt,time:t,banks:tiles}
 }
}
