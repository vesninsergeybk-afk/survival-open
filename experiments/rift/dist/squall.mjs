import {shore} from './atlas.mjs'
import {bank as river} from './valley.mjs'
const {cos,sin,PI,min,max,abs,hypot,floor}=Math
const fract=x=>x-floor(x),wrap=(x,d)=>x-d*floor(x/d)
function hash(i){
 let x=Math.imul(i^0x153ed5a3,0x45d9f3b)
 x=Math.imul(x^(x>>>16),0x45d9f3b)
 return ((x^(x>>>16))>>>0)/4294967296
}
function cloud(){
 const n=256,a=document.createElement('canvas')
 a.width=a.height=n
 const c=a.getContext('2d'),img=c.createImageData(n,n),d=img.data
 let state=17
 const table=Float32Array.from({length:65536},()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296))
 const ease=a=>a*a*(3-2*a)
 function field(x,y,scale){
  let i=floor(x*scale),j=floor(y*scale),u=ease(x*scale-i),v=ease(y*scale-j)
  const k=(i+1)%scale,l=(j+1)%scale
  return ((1-u)*table[j*256+i]+u*table[j*256+k])*(1-v)+v*(table[l*256+i]*(1-u)+table[l*256+k]*u)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n
  let h=0
  for(let i=0;i<6;i++)h+=field(u,v,4<<i)*.47*.55**i
  const p=(n*y+x)*4
  d[p]=196+55*h;d[p+1]=222+32*h;d[p+2]=245
  d[p+3]=min(255,max(0,(h-.44)*730))
 }
 c.putImageData(img,0,0);return a
}
function haze(v,s,scale,factor,opacity,mode){
 const c=v.c,l=v.lens,a=v.mist??=cloud()
 const layer=factor>1?1:factor>.8?2:0,depth=layer?233:88
 const flow=v.mistDrift??=[]
 let f=flow[layer]
 if(!f||s!==f.state)f=flow[layer]={x:0,y:0,t:s.t,state:s}
 const dt=v.reduce?0:max(0,min(s.t-f.t,.16));f.t=s.t
 f.x+=dt*((s.windX||0)*factor+5);f.y+=dt*((s.windY||0)*factor+2)
 // Camera rotation and zoom are applied to the complete horizontal plane.
 const k=1+depth*.00093+s.lift*.07,z=l.scale*k
 const w=scale,h=w*.71,X=(abs(l.u)*l.w+abs(l.v)*l.h/l.c)*.63/z,Y=(abs(l.v)*l.w+abs(l.u)*l.h/l.c)*.78/z
 const dx=l.x-f.x+l.v*(depth-s.p.z)*l.d/l.c,dy=l.y-f.y+l.u*(depth-s.p.z)*l.d/l.c
 c.save();c.globalAlpha=opacity;c.globalCompositeOperation=mode
 c.translate(l.ox,l.oy);c.scale(z,z*l.c);c.rotate(l.yaw);c.translate(-dx,-dy)
 for(let u=floor((dx-X)/w)*w;u<dx+X;u+=w)for(let y=floor((dy-Y)/h)*h;y<dy+Y;y+=h)c.drawImage(a,u,y,w+.28,h+.28)
 c.restore()
}
// Small highlights on soft, hollow drops. The velocity is projected onto
// the sensor for the exposure. Closer drops blur rather than becoming rods.
const drops=[]
function droplet(layer){
 if(drops[layer])return drops[layer]
 const canvas=document.createElement('canvas');canvas.width=32;canvas.height=72
 const g=canvas.getContext('2d')
 for(const [x,y,a,b,k] of [[16,35,10,35,.29],[16,47,7,21,.63],[13,50,3,10,.89],[19,58,4,5,.79]]){
  g.save();g.translate(x,y);g.scale(a,b)
  const grad=g.createRadialGradient(0,0,0,0,0,1)
  grad.addColorStop(0,'rgba(215,246,255,'+k+')');grad.addColorStop(1,'rgba(138,208,246,0)')
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
 }
 return drops[layer]=canvas
}
function sheet(v,s,layer,scale,wind,opacity){
 const c=v.c,l=v.lens,w=v.w,h=v.h,t=s.t,z=l.scale
 const wx=s.windX??wind*120,wy=s.windY??20
 const body=droplet(layer),near=layer===2,parallax=[1,1.14,1.47][layer]
 const period=[.95,.77,.71][layer],speed=1/period
 const cap=[470,240,54][layer],n=floor(min(cap,w*h*.001*[.79,.4,.09][layer])*(v.eco?.65:1)*s.rain)
 const k=parallax*z,side=max(440,min(2350,max(w,h/l.c)*1.22/k))
 c.save();c.globalCompositeOperation='screen'
 // Sample a world-space volume. Wind gusts follow the same valleys at
 // all three depths, even while the pilot rotates the camera.
 for(let i=0;i<n;i++){
  const q=i+727*layer,life=t*speed+hash(q),f=fract(life),id=5101*floor(life)+q
  const height=(1-f)*(layer===0?122:layer===1?238:412)
  const hitX=l.x+wrap(hash(id)*side-l.x,side)-.5*side
  const hitY=l.y+wrap(hash(id+87)*side-l.y,side)-.5*side
  const cloud=sin((hitX+.31*hitY-wx*t)*.007)+.53*cos((hitY-.53*hitX-wy*t)*.016)
  const mass=.63+.24*cloud,sec=(1-f)*period
  const U=(wx*(1+.19*cloud)+10*sin(t*1.6+q*.5)),V=wy+6*cos(t*1.85+q)
  const dx=hitX-l.x-U*sec,dy=hitY-l.y-V*sec
  const x=l.ox+(dx*l.u-dy*l.v)*k,y=l.oy+((dy*l.u+dx*l.v)*l.c+(s.p.z-height)*l.d)*k
  if(x<-27||x>w+27||y<-25||y>h+25)continue
  const tilt=(U*l.u-V*l.v)*.004-.0013*(s.p.vx*l.u-s.p.vy*l.v)
  const r=(.74+hash(id+35)*.79)*(near?9.8:layer===1?4.7:2.81)
  const length=r*(near?2.36:layer===1?3.12:2.61)
  c.globalAlpha=opacity*min(1,f*7,(1-f)*6)*mass
  c.save();c.translate(x,y);c.transform(1,0,tilt,1,0,0)
  c.drawImage(body,-r,-length*.5,r*2,length);c.restore()
 }
 c.restore()
}
export function spray(v,s){
 const bank=s.delta?shore:river
 const c=v.c,l=v.lens,z=l.scale,t=s.t,alt=s.delta?s.p.z:43+91*s.lift
 c.save();const shift=alt*l.d/l.c
 c.translate(shift*l.v,shift*l.u)
 if(!v.reduce&&s.rain>0){
  const n=(v.eco?355:944)*s.rain
  const area=min(2000,v.w/z),height=min(2200,v.h/(z*l.c))
  const originX=l.x-l.v*shift,originY=l.y-l.u*shift
  for(let j=0;j<n;j++){
   let h=t*2.35+hash(j),k=floor(h),q=fract(h)
   const x=originX+wrap(hash(j+1031*k)*area-originX,area)-area*.5
   const y=originY+wrap(hash(77217+j+k*141)*height-originY,height)-height*.5
   if(q>.89)continue
   const river=bank(x,y)<-3
   // First the streak, then the splash at the very same world coordinate.
   if(s.delta&&q<.36){
    const sec=(.36-q)/2.35,dx=(s.windX||0)+l.v*328*l.d/l.c,dy=(s.windY||0)+l.u*328*l.d/l.c
    const width=4.5/z
    c.globalAlpha=.54
    c.drawImage(droplet(0),x-sec*dx-width*.5,y-sec*dy-6/z,width,7/z)
    c.globalAlpha=1;continue
   }
   if(s.delta)q=(q-.36)/.53
   if(!river&&s.delta&&s.wet>.18&&hash(j+8001)>.75){
    // Isolated highlights and little crowns on wet ground.
    const u=q*1.24
    c.fillStyle='rgba(161,217,243,'+(.35*s.wet*max(0,1-u))+')'
    c.beginPath();c.ellipse(x,y,3.8+u*7,1.3+u*2,.24,0,2*PI);c.fill()
   }
   if(!river){
    if(s.delta&&q<.32){
     const u=q/.32,d=u*2.6,f=9*u*(1-u)*l.d/l.c
     c.fillStyle='#cef7ff86'
     for(const side of [-1,1])c.fillRect(x+side*d-l.v*f,y-l.u*f,1/z,1.3/z)
    }
    continue
   }
   const r=.55+q*(2.85+hash(3301+j)*4.1)
   c.beginPath();c.arc(x,y,r,.4*q+hash(j),PI*(1.71+.28*q)+hash(j))
   if(q<.4){c.moveTo(x+r*.51,y);c.arc(x,y,r*.51,0,PI*2)}
   c.strokeStyle='rgba(197,248,255,'+(.41*(1-q)**1.43)+')';c.lineWidth=.49+.47/z;c.stroke()
   if(q<.25){c.fillStyle='#c9fdffb8';c.fillRect(x,y-4*q-1,1.3,1.3)}
  }
 }
 if(s.delta&&!v.reduce&&s.rain>.03){
  c.fillStyle='#e7fcffb5'
  for(let j=0;j<20*s.rain;j++){
   const h=t*4.2+hash(711+j),u=fract(h),b=hash(271*j+floor(h))-.5
   const height=(alt+6+22*u*(1-u))*l.d/l.c
   const r=28*b
   c.fillRect(s.p.x+r*cos(s.p.dir)-l.v*height+(s.windX-s.p.vx)*u*.046,
    s.p.y+r*sin(s.p.dir)-l.u*height+(s.windY-s.p.vy)*u*.046,1.05/z,1.37/z)
  }
 }
 for(const o of s.waves){
  const age=t-o.t,wake=o.kind==='wake',r=age*(wake?58:86),life=max(0,1-age/(wake?1.48:2.28))
  if(life<=0)continue
  const seed=o.t*84.21
  if(!v.reduce){
   const n=wake?14:49
   const speed=wake?63:101
   for(let j=0;j<n;j++){
    const u=j*2.39996+seed,b=fract(j*.38197+seed)
    const radius=age*(speed*(.31+b*.61)),height=age*(speed*o.power*(.39+b*.64)-age*289)
    if(height<=0)continue
    let x=o.x+radius*cos(u)+(s.windX||0)*age*age*.31,y=o.y+radius*sin(u)+(s.windY||0)*age*age*.31
    if(bank(x,y)>1)continue
    const lift=height*l.d/l.c
    x-=l.v*lift;y-=l.u*lift
    const size=(.44+.93*b)/max(.68,z*.77)
    c.fillStyle='rgba(217,250,255,'+(.84*life)+')';c.fillRect(x,y,size,size*(1.3+b))
   }
  }
  if(wake&&o.speed>55)continue
  const n=wake?12:24
  c.beginPath()
  for(let i=0;i<n;i++){
   let a=i*PI*2/n+seed
   if(bank(o.x+cos(a)*r,o.y+sin(a)*r)>-3||i%4===0)continue
   c.moveTo(o.x+r*cos(a),o.y+r*sin(a));c.arc(o.x,o.y,r,a,a+5.23/n)
  }
  c.strokeStyle='rgba(184,250,255,'+min(.68,.53*life*o.power)+')';c.lineWidth=.72+.59*life;c.stroke()
 }
 // The engine wash fans out along the actual curved path, not the current heading.
 if(!v.reduce){
  for(const side of [-1,1]){
   let last=null
   for(let j=s.waves.length-1;j>=0;j--){
    const o=s.waves[j]
    if(o.kind!=='wake'||o.speed<58)continue
    const age=t-o.t,d=(5+age*52)*side
    const x=o.x-sin(o.heading)*d,y=o.y+cos(o.heading)*d
    if(bank(x,y)>-3){last=null;continue}
    const alpha=max(0,1-age/.96)
    if(last&&hypot(last.x-x,last.y-y)<34&&alpha>0){
     c.beginPath();c.moveTo(last.x,last.y);c.lineTo(x,y);c.lineWidth=2+age*4
     c.strokeStyle='rgba(205,250,255,'+.52*alpha+')';c.stroke()
     for(let i=0;i<6;i++){
      const dx=hash(i+floor(o.t*438))-.5,dy=hash(floor(o.t*4250)-i)-.5
      const w=2+age*14
      c.fillStyle='rgba(222,255,255,'+.89*alpha+')'
      c.fillRect(x+dx*w,y+dy*w,1.05+dx,1.16+dy)
     }
    }
    last={x,y}
   }
  }
 }
 c.restore()
}
export function weather(v,s){
 const c=v.c,k=s.rain,w=v.w,h=v.h,t=s.t
 c.save()
 c.globalAlpha=s.delta?(v.chase?.72:.46):1
 const g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'rgba(136,194,228,'+(.26+.17*k)+')')
 g.addColorStop(.47,'rgba(46,102,136,'+(.024+.145*k)+')')
 g.addColorStop(1,'rgba(11,24,46,'+(.088+.22*k)+')')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 c.globalAlpha=1
 if(!v.eco||s.lift>.12)haze(v,s,1600,.64,.108+.14*s.lift+.055*k,'screen')
 if(k>.01){
  c.fillStyle='rgba(12,21,54,'+.16*k+')';c.fillRect(0,0,w,h)
  haze(v,s,914,1.16,.19*k,'screen')
  if(s.delta&&!v.eco)haze(v,s,560,.86,.084*k,'screen')
  if(!v.reduce){
   sheet(v,s,0,.52,-.454,.52)
   sheet(v,s,1,.95,-.391,.69)
   sheet(v,s,2,1.82,-.354,.42)
   // One distant flash per shower, with a slow fade.
   const dt=t%42-10.6
   const flash=s.delta?s.flash:dt>=0&&dt<1.6?k*Math.exp(-dt*3):0
   if(flash>.004){
    const glow=c.createRadialGradient(w*.35,0,0,w*.35,0,w*.87)
    glow.addColorStop(0,'rgba(211,238,255,'+(.51*flash)+')')
    glow.addColorStop(1,'rgba(157,178,255,0)')
    c.fillStyle=glow;c.fillRect(0,0,w,h)
   }
  }
 }
 if(!s.delta&&k<.48){
  c.globalAlpha=1-k/.48
  c.globalCompositeOperation='screen'
  const sun=c.createRadialGradient(w*.18,0,0,w*.18,0,w*.67)
  sun.addColorStop(0,'#ffcb6852');sun.addColorStop(.42,'#ffb75311');sun.addColorStop(1,'#ffbd6800')
  c.fillStyle=sun;c.fillRect(0,0,w,h)
 }
 c.restore()
}
