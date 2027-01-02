import {plunge} from './watershed.mjs'
import {sweep} from './biosphere.mjs'
import {ground} from './strata.mjs'
export {cutHeight} from './strata.mjs'
import {peaks,shore} from './atlas.mjs'
import {scatter} from './fault.mjs'
const {abs,min,max,sqrt,hypot,sin,cos,atan2,PI}=Math
export function thermal(s,o,r){
 const list=s.boil??=[]
 const found=list.find(a=>hypot(a.x-o.x,a.y-o.y)<r*.68)
 if(found){found.heat=min(2.4,found.heat+.47);found.r=min(240,found.r+r*.16);return}
 list.push({x:o.x,y:o.y,t:s.t,r,heat:min(2.1,r/99),phase:s.t*12})
 if(list.length>10)list.shift()
}
export function impulse(s,b,r,force,primed=false){
 if(s.mission?.orbit||s.ending||!Number.isFinite(b.x+b.y)||b.z>90)return
 const d=shore(b.x,b.y)
 if(d<3&&r>40)thermal(s,b,min(224,r*1.11))
 if(d< -r||r<52)return
 for(let j=1;j<peaks.length;j++){
  const [x,y,size,H]=peaks[j],dist=hypot(b.x-x,b.y-y)
  if(dist>size+r*.86)continue
  const list=s.terrain??={},old=list[j]
  if(old?.gone||s.t-(old?.t??-4)<.18)continue
  const angle=(Math.round(atan2(b.y-y,b.x-x)*6/PI)+12)%12
  const n=primed&&old?.fuse>s.t?4:min(4,(old?.n||0)+(force>1.3?2:1))
  const state=list[j]={n,previous:old?.code||0,t:s.t,code:n*12+angle,gone:n===4}
  // The strike location is saved, never the derived triangle mesh.
  const scale=min(.72,size?dist/size:0),push=scale/max(1,dist)
  state.cuts=[...(old?.cuts||[]),{x:(b.x-x)*push,y:(b.y-y)*push,w:min(.88,.31+.53*r/size),depth:n-(old?.n||0)}]
  if(old&&!old.cuts)state.legacy=old.code
  if(old?.legacy)state.legacy=old.legacy
  s.saveId++
  const dir=angle*PI/6,fr=s.slides??=[]
  if(s.talus?.length)s.talus=s.talus.filter(a=>{
   if(a.j!==j)return true
   fr.push({...a,born:s.t,vx:7*cos(dir),vy:7*sin(dir),vz:0})
   return false
  })
  for(let i=0;i<19;i++){
   const u=dir+1.65*sin(i*7.13),radius=size*(.35+.37*cos(i*32))
   const speed=53+87*abs(cos(i*2.7)),r=size*(.041+.099*abs(sin(i*11)))
   fr.push({j,x:x+cos(u)*radius,y:y+sin(u)*radius,z:H*(.32+.54*abs(cos(i*13.7))),vx:cos(u)*speed,vy:sin(u)*speed,vz:48+57*cos(i*7),r,spin:u,tilt:i,born:s.t})
  }
  if(fr.length>82)fr.splice(0,fr.length-82)
  s.events.push({type:'sound',audioOnly:true,audioKey:'rock-cut',x,y,z:22})
 }
}
export function weathering(s,dt,api){
 if(s.boil?.length){
  for(const a of s.boil)a.heat-=dt*(.168+.17*(s.rain||0))
  s.boil=s.boil.filter(a=>a.heat>0)
 }
 if(!s.slides?.length||s.mission?.orbit)return
 const fr=s.slides
 scatter(fr)
 let top=0
 for(const a of fr){
  const age=s.t-a.born
  if(age>18)continue
  if(!a.rest){
   const last={x:a.x,y:a.y,z:a.z}
   a.vz-=253*dt;a.z+=a.vz*dt;a.x+=a.vx*dt;a.y+=a.vy*dt
   a.tilt+=dt*a.vx*.028;a.spin+=dt*a.vy*.039
   const [x,y,r,H]=peaks[a.j],dx=(a.x-x)/r,dy=(a.y-y)/r
   const surface=(u,v)=>ground(a.j,s.terrain[a.j],dx+u/r,dy+v/r,s.t)
   const pad=a.r*.47,floor=surface(0,0)+pad
   const speed=hypot(a.vx,a.vy,a.vz)
   if(speed>32&&a.r>7&&a.z<58&&api.woodland&&shore(a.x,a.y)>0){
    const hits=sweep(s,api.woodland(s),last,a,a.r*.68,min(1.86,.75+speed*a.r/2150))
    if(hits){a.vx*=.81;a.vy*=.81;api.fx(s,'dust',a,'#78674a',3)}
   }
   if(a.z<floor){
    if(shore(a.x,a.y)<0&&floor<=pad+.15){
     plunge(s,a.x,a.y,a.r,a.vx,a.vy,a.vz)
     continue
    }
    a.z=floor
    // Resolve the impulse along the actual local slope. The normal is
    // sampled over the contact patch so small facets do not launch slabs.
    const d=max(3,a.r*.43),gx=(surface(d,0)-surface(-d,0))/(2*d),gy=(surface(0,d)-surface(0,-d))/(2*d)
    const len=hypot(gx,gy,1),nx=-gx/len,ny=-gy/len,nz=1/len
    const impact=max(0,-(a.vx*nx+a.vy*ny+a.vz*nz))
    const bounce=impact>30?.27:0
    const k=impact*(1+bounce)
    a.vx+=k*nx;a.vy+=k*ny;a.vz+=k*nz
    const drag=max(0,1-(.34+(.1-.17*(s.wet||0))*nz)*impact/max(12,hypot(a.vx,a.vy,a.vz)))
    a.vx*=drag;a.vy*=drag;a.vz*=drag
    if(impact>42&&a.r>8&&!(a.dust>s.t)){
     api.fx(s,'dust',a,'#c79878',3);a.dust=s.t+.44
    }
    if(hypot(a.vx,a.vy,a.vz)<7&&nz>.79||age>5.8){
     a.rest=true
     if(a.r>11){
      const fan=s.talus??=[]
      if(fan.length>=112)fan.shift()
      fan.push({j:a.j,x:a.x,y:a.y,r:a.r,spin:a.spin,tilt:a.tilt,t:s.t,z:a.z})
      continue
     }
    }
   }
   if(a.vz<-66&&a.r>12&&hypot(a.x-s.p.x,a.y-s.p.y,a.z-s.p.z)<a.r+15&&!(s.rockHurt>s.t)){
    s.rockHurt=s.t+.88;api.hurt(s,6,{cause:'rock'})
   }
  }
  fr[top++]=a
 }
 fr.length=top
}

