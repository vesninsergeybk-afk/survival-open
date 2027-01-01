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
 const layer=factor>1?1:0,depth=layer?233:88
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
// Drops move with wind in the world frame. Different heights have different
// apparent velocities, exposure lengths and parallax relative to the camera.
function sheet(v,s,layer,scale,wind,opacity){
 const c=v.c,l=v.lens,w=v.w,h=v.h,t=s.t
 const wx=s.windX??wind*120,wy=s.windY??20
 const u=(wx*l.u-wy*l.v)/120,f=.93+(wx*l.v+wy*l.u)*l.c/120
 // Integrate projected wind and translation. Rotating the camera must not
 // retroactively rotate the accumulated drift of a minute's worth of rain.
 const sheets=v.sheets??=[]
 let a=sheets[layer]
 if(!a||a.state!==s)a=sheets[layer]={state:s,time:t,x:l.x,y:l.y,wx:0,wy:0,cx:0,cy:0}
 const dt=max(0,min(.1,t-a.time))
 const px=dt>0?(l.x-a.x)/dt:0,py=dt>0?(l.y-a.y)/dt:0
 const relX=min(.65,max(-.65,(px*l.u-py*l.v)*l.scale/590))
 const relY=min(.51,max(-.51,(px*l.v+py*l.u)*l.c*l.scale/590))
 a.wx+=u*dt;a.wy+=f*dt
 a.cx-=((l.x-a.x)*l.u-(l.y-a.y)*l.v)*l.scale*scale
 a.cy-=((l.y-a.y)*l.u+(l.x-a.x)*l.v)*l.scale*scale*l.c
 a.x=l.x;a.y=l.y;a.time=t
 const count=Math.floor(min(1800,w*h*.0016)*(layer===0?.81:layer===1?.44:.102)*(v.eco?.53:1)*s.rain)
 const length=(layer===0?7:layer===1?15:31)*min(1.55,h/510+.31)
 c.save();c.lineCap='round'
 for(let group=0;group<3;group++){
  c.beginPath()
  const speed=(.91+group*.16)*scale*590
  const x0=a.cx+a.wx*speed,y0=a.cy+a.wy*speed,k=length*(1.17-.16*group)
  for(let i=group;i<count;i+=3){
   const q=i+727*layer,seed=fract(q*.7548776662),vec=fract(q*.5698402963)
   const x=wrap((w+104)*seed+x0+21*sin(q*134.34),w+104)-52
   const y=wrap((h+120)*vec+y0+36*cos(q*93.1),h+120)-60
   // Alternating curtains of rain rather than a uniform screen filter.
   if(sin((x-y*u)*.014+t*1.63+layer*.42)+sin((x+y*.22)*.006+t*.93)<-.32&&i%4)continue
   c.moveTo(x,y);c.lineTo(x+k*(u-relX),y+k*(f-relY))
  }
  c.lineWidth=(layer===0?.62:layer===1?.97:1.75)/(1+.18*group)
  c.strokeStyle='rgba(205,235,255,'+opacity*(1-.18*group)+')'
  c.stroke()
 }
 c.restore()
}
export function spray(v,s){
 const bank=s.delta?shore:river
 const c=v.c,l=v.lens,z=l.scale,t=s.t,alt=s.delta?s.p.z:43+91*s.lift
 c.save();const shift=alt*l.d/l.c
 c.translate(shift*l.v,shift*l.u)
 if(!v.reduce&&s.rain>0){
  const n=(v.eco?230:570)*s.rain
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
    c.beginPath();c.moveTo(x-sec*dx,y-sec*dy);c.lineTo(x-(sec+.026)*dx,y-(sec+.026)*dy)
    c.lineWidth=.92/z;c.strokeStyle='#c2edff86';c.stroke();continue
   }
   if(s.delta)q=(q-.36)/.53
   if(!river){
    if(s.delta&&q<.32){
     const u=q/.32,d=u*2.6,f=9*u*(1-u)*l.d/l.c
     c.fillStyle='#cef7ff86'
     for(const side of [-1,1])c.fillRect(x+side*d-l.v*f,y-l.u*f,1/z,1.3/z)
    }
    continue
   }
   const r=.55+q*(2.85+hash(3301+j)*4.1)
   c.beginPath();c.arc(x,y,r,0,PI*2)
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
  haze(v,s,914,1.16,.13*k,'screen')
  if(!v.reduce){
   sheet(v,s,0,.52,-.454,.39)
   sheet(v,s,1,.95,-.391,.55)
   sheet(v,s,2,1.82,-.354,.35)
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
