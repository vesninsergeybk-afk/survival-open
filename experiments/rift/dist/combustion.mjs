import {thermalSheet,plumeReady} from './convection.mjs'
import {texture} from './textures.mjs'
// Field fires. Time comes from the simulation, so pausing or reloading never
// advances a plume. The burn mark and the actual light sources live in delta.
const {min,max,sin,cos,floor,hypot}=Math
const clip=x=>max(0,min(1,x))
const ramp=x=>{x=clip(x);return x*x*(3-2*x)}
const fract=x=>x-floor(x)
const rand=x=>fract(sin(321.7*x)*43758.5453)
const atlas=typeof Image==='function'?new Image():null
let ready=false
export const fireReady=atlas?Promise.all([texture(atlas,'art/combustion.webp'),plumeReady]).then(()=>ready=true,()=>false):Promise.resolve(false)
const W=112,H=160,smokeRow=4*H

export function tongue(c,age,seed,x,y,width,height,lean,opacity){
 if(!ready||height<.1)return
 const f=floor(age*(20+5*rand(seed))+32*rand(seed+1))&31
 c.save();c.translate(x,y);c.transform(rand(seed+3)>.5?-1:1,0,-lean/height,1,0,0)
 c.globalAlpha*=clip(opacity)
 if(!thermalSheet(c,age*(33+5*rand(seed))+47*rand(seed+1),width,height))c.drawImage(atlas,(f%8)*W+1,(f>>3)*H+1,W-2,H-2,-width*.5,-height*.866,width,height)
 c.restore()
}
export function soot(c,n,x,y,r,opacity){
 if(!ready)return
 c.save();tile(c,n,x,y,r,r,opacity);c.restore()
}
function tile(c,i,x,y,w,h,opacity){
 if(opacity<.004)return
 c.globalAlpha=opacity
 c.drawImage(atlas,i*W+1,smokeRow+1,W-2,W-2,x-w*.5,y-h*.5,w,h)
}

function plume(v,s,a,q,units){
 const {x,y,r,age,span,seed}=a,c=v.c,l=v.lens,d=v.dpr
 const rain=clip(s.rain||0),slow=v.reduce,coarse=v.eco||slow||r<11||q>=5
 const wind=(s.windX??12)/48,gust=(s.windY??11)/48
 const wx=wind*l.u-gust*l.v,wy=(wind*l.v+gust*l.u)*l.c
 const ignition=ramp((age-.12)/.5),burn=ignition*ramp((span-age)/3.3)
 const heat=(1-rain*.22)*burn*a.power,leak=ignition*ramp((span+4-age)/5.5)*(.21+.79*a.power)
 const clock=age*(slow?.4:1)
 // Keep combat legible: fade each cloud as it crosses a hull. Measuring in
 // screen space also handles craft that fly above a more distant fire.
 const cover=(X,Y,size)=>{
  let f=1
  for(const u of units){
   let dx=X-u.x,dy=Y-u.y,b=u.r+.62*size
   if(dx*dx+dy*dy<b*b)f=min(f,u.floor+(1-u.floor)*ramp((hypot(dx,dy)-u.r*.4)/(b-.4*u.r)))
  }
  return f
 }
 const exposure=cover(x,y-r*l.d,r*2.7)
 const detail=!coarse&&r>19&&q<3
 // Roll soot up through the column, then let it blow sideways as it cools.
 // Emission stops at burnout. The last puffs still travel their full paths.
 // Hold emission times fixed across detail levels to avoid popping on zoom.
 const count=12,stride=coarse?4:detail?1:2,life=slow?5:3.65
 const current=age*count/life+rand(seed)*count
 c.globalCompositeOperation='source-over'
 for(let i=count-1;i>=0;i--){
  const k=floor(current)-i,u=(current-k)/count,born=age-u*life
  if(k%stride||born<0||born>=span)continue
  const hash=rand(seed+k),p=rand(seed+k+98.41),steam=a.steam?1:ramp((rain*.75-p)*9)
  const fade=ramp(u*8)*ramp((1-u)*2.1)*ramp((span-born)/2.3)*ramp(born*2.5)
  const drift=u*(1.9+u*2.45),twist=hash*6.28+u*3.1
  const off=(.25+u*.44)*r
  const X=x+wx*drift*r+(l.u*cos(twist)-l.v*sin(twist))*off
  const Y=y+(wy*drift-(.52+(4.5+hash)*u)*l.d)*r+(l.v*cos(twist)+l.u*sin(twist))*off*l.c
  const size=r*(1.36+2.35*u)*(.81+.45*p)
  const opacity=fade*cover(X,Y,size)*(coarse?1.26:detail?.80:1.04)
  tile(c,floor(hash*4),X,Y,size,size,opacity*(1-steam)*.68)
  if(steam)tile(c,5+(hash>.5),X,Y,size,size,opacity*steam*.36)
 }
 if(!leak)return
 // Charred clinker projects onto the same plane as the scar. The glowing
 // spots below cool separately from the constant bed of grey ash.
 const U=cos(seed)*l.u-sin(seed)*l.v,V=sin(seed)*l.u+cos(seed)*l.v
 c.setTransform(d*U,d*l.c*V,-d*V,d*l.c*U,d*x,d*y)
 tile(c,4,0,0,r*3.45,r*(2.85+.52*rand(seed+1)),leak*exposure*(.56+.4*heat))
 c.setTransform(d,0,0,d,0,0)
 c.globalCompositeOperation='lighter'
 // The hot bed remains visible after the flame front collapses. Coals
 // remain fixed in terrain coordinates, even as the pilot turns the camera.
 const pulse=slow?1:.94+.06*sin(clock*11+seed)+.04*cos(clock*16-seed)
 tile(c,7,x,y,r*3.6,r*3.6*l.c,.69*leak*pulse*exposure)
 const pieces=detail?17:coarse?4:9
 for(let j=0;j<pieces;j++){
  const p=seed+2.39996*j,t=rand(seed+j),rr=r*(.35+t*1.22)
  const X=x+rr*(l.u*cos(p)-l.v*sin(p)),Y=y+rr*l.c*(l.v*cos(p)+l.u*sin(p))
  const glow=leak*exposure*(.6+.38*sin(p+clock*(2+t*3))),b=max(.66,r*(.012+.023*t))
  if(detail)tile(c,7,X,Y,b*7,b*6,glow*.86)
  c.fillStyle=j%3===2?'#ff3e08':'#ff7514'
  c.globalAlpha=glow
  c.beginPath()
  c.moveTo(X+b*cos(p),Y+b*sin(p))
  c.lineTo(X+b*sin(p),Y-b*cos(p)*.73)
  c.lineTo(X-1.42*b*cos(p),Y-b*sin(p)*1.24)
  c.lineTo(X-b*sin(p)*.6,Y+b*cos(p)*.4)
  c.fill()
 }
 if(!heat)return
 const rise=heat**.48
 tile(c,7,x+wx*r*.42,y-l.d*r*.83*rise,r*4,r*4,heat*pulse*exposure*.79)
 // Multiple vertical flame sheets at different ground points. Shear is
 // projected wind at the tip, not camera rotation applied to the texture.
 c.globalCompositeOperation='source-over'
 const n=coarse?(r<6?1:3):detail?7:5
 for(let j=0;j<n;j++){
  const phase=seed+2.4*j,k=rand(phase),center=j===0
  const rr=center?0:r*(.48+.55*rand(phase+2))
  const px=x+rr*(l.u*cos(phase)-l.v*sin(phase))
  const py=y+rr*(l.v*cos(phase)+l.u*sin(phase))*l.c
  const f=(floor(clock*(22+5*k)+32*k)&31)
  const scale=(center?1:.35+.44*k)*(.93+.095*sin(phase+clock*(4+2*k)))
  const w=r*scale*2.08*(.7+rise*.3)
  const h=r*scale*(2.88*l.d+.47-wy*.77)*rise
  const lean=(wx*.83+.12*sin(phase+clock*5))*r*scale*rise
  const opacity=heat*cover(px+lean*.4,py-h*.42,w)*(center?1:.91)
  c.setTransform(j%2?-d:d,0,-d*lean/h,d,px*d,py*d)
  c.globalAlpha=opacity
  if(!thermalSheet(c,clock*(32+7*k)+47*k,w,h*1.21))c.drawImage(atlas,(f%8)*W+1,(f>>3)*H+1,W-2,H-2,-w*.5,-h*.866,w,h)
 }
 c.setTransform(d,0,0,d,0,0)
 if(slow||r<5)return
 c.globalCompositeOperation='lighter'
 const sparks=detail?16:coarse?3:8
 for(let j=0;j<sparks;j++){
  const k=rand(seed+j*1.03),t=clock*(.48+.38*k)+j*.618,u=fract(t)
  const p=rand(floor(t)+seed+j)*6.283
  const b=max(.68,r*.022),m=1+3.1*k
  const sx=l.u*cos(p)-l.v*sin(p),sy=(l.v*cos(p)+l.u*sin(p))*l.c
  const dx=wx*u*(1+u*2)+sx*(.54+u)+.14*sin(9*u+p)*l.u
  const dy=wy*u*(1+u*2)+sy*(.5+u)+.14*sin(9*u+p)*l.v*l.c-l.d*(.35+m*u*(1.5-.55*u))
  const X=x+r*dx,Y=y+r*dy
  const alpha=heat*ramp((1-u)*2.8)*ramp(u*8)*(1-rain*.59)*exposure
  if(detail)tile(c,7,X,Y,b*12,b*12,alpha)
  c.globalAlpha=alpha
  c.strokeStyle=k>.4?'#ff8b23':'#ffd36d';c.lineWidth=b
  c.beginPath();c.moveTo(X,Y)
  c.lineTo(X-b*(wx*(1+4*u)+sx),Y+b*(l.d*m*(1.5-1.1*u)-wy*(1+4*u)-sy))
  c.stroke()
 }
}

export function fires(v,s,obj,point,dt){
 if(!ready||!s.scars?.length)return
 const {lens:l,c,w,h,dpr:d}=v,p=s.p,active=[]
 for(const mark of s.scars){
  if(!mark.burn&&mark.out==null)continue
  const age=s.t-mark.t,big=mark.burn===2||mark.r>60,span=mark.out!=null?mark.out-mark.t:mark.burn===2?17:9
  if(age<.12||age>=span+5)continue
  const seed=.037*mark.x+.073*mark.y
  const r=l.scale*(mark.bank?10:mark.tree?13:big?28+20*rand(seed):16+9*rand(seed))
  const [x,y]=l.screen(mark.x,mark.y,-p.z)
  if(x < -6*r||x>w+6*r||y < -4*r||y>h+9*r)continue
  active.push({x,y,r,age,span,seed,power:mark.burn?(mark.heat??1):0,steam:mark.steam,priority:r*ramp((span+5-age)/5)/(1+hypot(x-w/2,y-h/2)/w)})
 }
 if(!active.length)return
 active.sort((a,b)=>b.priority-a.priority)
 active.length=min(active.length,v.eco?6:12)
 const units=[]
 function hull(u,opacity){
  const [x,y]=l.screen(u.x,u.y,(u.z??0)-p.z)
  const r=max(10,l.scale*(u.r||24)*1.3)
  if(x>-r&&y>-r&&x<w+r&&y<h+r)units.push({x,y,r,floor:opacity})
 }
 hull(p,.12)
 for(const u of s.ships||[])if(!u.roost)hull(u,.43)
 c.save()
 c.setTransform(d,0,0,d,0,0)
 for(let i=active.length-1;i>=0;i--)plume(v,s,active[i],i,units)
 c.restore()
}

// A wide fan of white water collapses into low spray. Steam remains above
// the point where a hot wreck sank, even after the first ring has moved on.
export function spindrift(v,s){
 if(!ready||v.reduce)return
 const l=v.lens,c=v.c,z=l.scale
 c.save();c.setTransform(v.dpr,0,0,v.dpr,0,0)
 let n=0
 for(let j=s.waves.length-1;j>=0&&n<6;j--){
  const a=s.waves[j],age=s.t-a.t
  if(a.kind==='wake'||age<.025||a.power<1.6||age>1.85)continue
  const [x,y]=l.screen(a.x,a.y,-s.p.z),k=a.power*.33
  if(x<-150*z||x>v.w+150*z||y< -180*z||y>v.h+260*z)continue
  n++
  const cover=.18+.82*clip(hypot(a.x-s.p.x,a.y-s.p.y)/110)
  for(let i=0;i<(v.eco?7:16);i++){
   const h=i*2.39996+a.t,d=rand(h)
   const life=.45+d*.48,t=age/life
   if(t>1)continue
   const r=z*age*(25+55*rand(i))*k,H=z*l.d*4*t*(1-t)*k*(19+d*43)
   const w=(8+14*t)*k*z
   tile(c,5,x+r*cos(h),y+l.c*r*sin(h)-H,w*1.4,w+H*.88,cover*.85*(1-t))
  }
  for(let i=0;i<5;i++){
   const t=age-i*.107
   if(t<0)continue
   const w=(13+23*t)*k*z
   tile(c,5,x+w*(.57*sin(i*4)+.27*t),y-l.d*z*t*36,w*2,w*1.64,.36*cover*clip(1.34-t))
  }
 }
 c.restore()
}
