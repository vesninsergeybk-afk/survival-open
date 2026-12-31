// Directional key and bounce share the same world frame as shadows, reflections
// and atmospheric streaks. No drawing or particle code samples the combat RNG.
import {shore} from './atlas.mjs'
import {randomFor} from './flight.mjs'
import {geometry} from './yard.mjs'
import {light} from './view.mjs'
import {intensity} from './biosphere.mjs'
import {descent} from './delta.mjs'
const {cos,sin,abs,min,max,floor,hypot,sqrt,exp,PI}=Math
const TAU=2*PI,sat=u=>max(0,min(1,u)),fract=x=>x-floor(x)
const rand=x=>fract(sin(53.29*x+77.8)*29843.89)
export function daylight(v,s){
 const l=v.lens,t=s.t,rain=s.rain,alt=s.p.z,T=t%42-10.6
 const flash=v.reduce?0:.67*(s.flash||0)
 const x=-.52*l.u+.66*l.v,y=-.52*l.v-.66*l.u
 const sun=[x,l.c*y-l.d*.57,l.d*y+l.c*.57]
 const reflect=!v.eco&&!v.render.cpu&&l.scale>.51
 const heat=[]
 // Cull first against the footprint on the plane, not the airborne hull.
 const near=(x,y,z,r)=>{
  const d=z*l.d/l.c
  return shore(x+l.v*d,y+l.u*d)<28+r/l.c
 }
 // Reserve up to three light sources for active motors, including the
 // light cast onto nearby meshes and the rippled water shader.
 for(const a of s.missiles||[]){
  if(heat.length>=3)break
  if(a.z>166||a.miss||abs(a.x-l.x)>s.viewRange||abs(a.y-l.y)>s.viewRange)continue
  const k=.48+.72*sat(1-a.age/.22)
  heat.push({x:a.x-14*cos(a.dir),y:a.y-14*sin(a.dir),r:92,col:a.enemy?[1.85,.49,.09]:[.08,.72,1.56],power:k})
 }
 for(let j=s.scars.length-1;j>=0&&heat.length<10;j--){
  const a=s.scars[j],life=a.burn===2?17:9,age=t-a.t
  if(!a.burn||age>=life||abs(a.x-l.x)>s.viewRange+240||abs(a.y-l.y)>s.viewRange+240)continue
  const k=intensity(a,t)*(.89+.08*sin(17*t+a.x)+.05*sin(21*t+a.y))
  heat.push({x:a.x,y:a.y,r:a.r*1.52,col:[1.58,.51,.092],power:k*1.42})
 }
 for(const a of s.comets||[])if(a.z<120)heat.push({x:a.x,y:a.y,r:113,col:[.073,.64,1],power:.95})
 l.day={sun,rain,flash,alt,heat,near,reflect}
}
// Top-down silhouettes projected from the actual mesh along the world sun.
// Eight canopy variants and four rotations. This cache is independent of zoom.
const stamps=new Map()
function projection(name,quarter){
 const id=name+'/'+quarter
 if(stamps.has(id))return stamps.get(id)
 const b=canvas(128),c=b.getContext('2d'),m=geometry(name)
 const w=quarter*PI/2,u=cos(w),v=sin(w)
 c.fillStyle='#061522';c.beginPath()
 for(let i=0;i<m.length;i+=30){
  const px=k=>36+46*(u*m[k]-v*m[k+1]+.83*m[k+2])
  const py=k=>33+46*(v*m[k]+u*m[k+1]+1.06*m[k+2])
  const x=px(i),y=py(i),a=px(i+10),h=py(i+10),p=px(i+20),q=py(i+20)
  if((a-x)*(q-y)-(h-y)*(p-x)<.08)continue
  c.moveTo(x,y);c.lineTo(a,h);c.lineTo(p,q);c.closePath()
 }
 c.fill();stamps.set(id,b);return b
}
export function shadows(v){
 if(v.cast||v.render.cpu)return
 v.cast=(key,o,r,yaw,rain,fall)=>{
  if(v.eco||fall>.84||r*v.lens.scale<15)return
  const g=v.sky,k=r/46
  g.save();g.globalAlpha=(.44-.23*rain)*(1-fall)
  g.drawImage(projection(key,Math.round(yaw*2/PI)%4),o.x-36*k,o.y-33*k,128*k,128*k)
  g.restore()
 }
}
export function localLights(v){
 const l=v.lens
 for(const a of l.day.heat)v.render.light(a.x,a.y,a.r,a.col,a.power)
}
function canvas(n){
 const b=document.createElement('canvas');b.width=b.height=n;return b
}
// A wrapping relief map. The same small cracks and pebble shadows stay
// registered to the soil while the camera arcs around the ship.
let detail
function regolith(){
 const N=384,b=canvas(N),g=b.getContext('2d'),rng=randomFor(9427)
 const img=g.createImageData(N,N),d=img.data,a=new Float32Array(N*N)
 const table=Float32Array.from({length:65536},()=>rng()-.5)
 function field(x,y,n){
  const u=x*n/N,v=y*n/N,i=floor(u),j=floor(v)
  const f=u-i,h=v-j,l=(i+1)%n,m=(j+1)%n
  return ((1-f)*table[j*256+i]+f*table[j*256+l])*(1-h)+(table[m*256+i]*(1-f)+f*table[m*256+l])*h
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const h=field(x,y,11)+field(x,y,29)*.65+field(x,y,87)*.3+field(x,y,192)*.15
  a[y*N+x]=abs(h+.12)*.76+h*.57+.11*(rng()-.5)
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const j=x+y*N,h=a[j],slope=2*h-a[(x+N-1)%N+y*N]-a[(y+N-1)%N*N+x]
  const q=119+49*h+235*slope+37*(rng()-.5)
  d[4*j]=q+6;d[4*j+1]=q+3;d[4*j+2]=q-8;d[4*j+3]=255
 }
 g.putImageData(img,0,0)
 for(let i=0;i<1250;i++){
  const x=rng()*N,y=rng()*N,r=.32+rng()**4*2.88
  if(a[floor(x)+floor(y)*N]<.14)continue
  g.fillStyle='#19253488';g.beginPath();g.ellipse(x+r*.27,y+r*.49,r*1.34,r*.84,.44,0,TAU);g.fill()
  g.fillStyle=i%2?'#d9d4b8ac':'#aaa992ab';g.beginPath();g.ellipse(x,y,r,.55*r,-.6,0,TAU);g.fill()
 }
 return b
}
export function strata(v,s){
 const l=v.lens,g=v.sky,z=l.scale
 const X=(abs(l.u)*l.w+abs(l.v)*l.h/l.c)*.5/z,Y=(abs(l.v)*l.w+abs(l.u)*l.h/l.c)*.5/z
 const x=l.x-l.v*s.p.z*l.d/l.c,y=l.y-l.u*s.p.z*l.d/l.c
 g.save()
 if(z>.47){
  detail??=regolith()
  g.globalCompositeOperation='overlay'
  const tile=(w,opacity)=>{
   g.globalAlpha=opacity
   for(let i=floor((x-X)/w);i*w<x+X;i++)for(let j=floor((y-Y)/w);j*w<y+Y;j++){
    g.drawImage(detail,w*i,w*j,w+.21,w+.21)
   }
  }
  tile(354,.42*sat((z-.47)*2))
  if(!v.eco&&z>1.17)tile(141,.51*sat((z-1.17)*.78))
 }
 // Warm breaks in the cloud deck. Rotation is independent of camera yaw.
 g.globalCompositeOperation='overlay'
 const sun=g.createLinearGradient(x-X,y-Y,x+X,y+Y)
 sun.addColorStop(0,'#ffcb71');sun.addColorStop(.51,'#f3d288');sun.addColorStop(1,'#243768')
 g.globalAlpha=.22*(1-s.rain*.65);g.fillStyle=sun;g.fillRect(x-X,y-Y,X*2,Y*2)
 g.globalAlpha=1
 if(l.day.flash>0){
  g.fillStyle='rgba(179,212,255,'+.59*l.day.flash+')'
  g.fillRect(x-X,y-Y,X*2,Y*2)
 }
 g.restore()
}
export function shafts(v,s){
 const {c,lens:l,w,h}=v,{sun,rain}=l.day
 const k=(1-rain*.94)*sat(l.scale*1.8)
 if(k<.1||v.reduce)return
 const d=hypot(sun[0],sun[1])
 if(d<.28)return
 const x=-sun[0]/d,y=-sun[1]/d,span=hypot(w,h)
 c.save();c.translate(w*.5,h*.5);c.rotate(Math.atan2(y,x))
 const dawn=c.createRadialGradient(-span*.52,0,12,-span*.52,0,span*.7)
 dawn.addColorStop(0,'#ffdf95');dawn.addColorStop(.41,'#ffc07955');dawn.addColorStop(1,'#ffbf6500')
 c.globalCompositeOperation='screen';c.globalAlpha=.38*k
 c.fillStyle=dawn;c.fillRect(-span*.6,-span*.6,span*1.2,span*1.2)
 const ray=c.createLinearGradient(-span*.57,0,span*.34,0)
 ray.addColorStop(0,'#fff2bd');ray.addColorStop(.61,'#ffe2a073');ray.addColorStop(1,'#ffc06700')
 c.fillStyle=ray
 const drift=-.00043*(.66*l.x-.52*l.y)+s.t*.012
 for(let i=0;i<(v.eco?6:15);i++){
  const q=fract(rand(i)+drift),u=(q-.5)*span*1.42
  const w1=(.002+.041*rand(71+i))*span
  c.globalAlpha=k*(.026+.069*rand(199+i))*sat(5*q)*sat(5-5*q)
  c.beginPath();c.moveTo(-span*.63,u);c.lineTo(span*.46,u*1.5)
  c.lineTo(span*.46,u*1.5+2*w1);c.lineTo(-span*.63,u+w1);c.fill()
 }
 c.restore()
}
export function wreckage(v,s,obj,point){
 const c=v.c,l=v.lens
 for(const a of s.wrecks||[]){
  const p=descent(a,s.t),dt=s.t-a.t,k=a.big?1.52:1
  const q=point(p)
  const u=dt/a.life
  const heading=a.dir+(a.spin||1)*u*.6
  const key=a.big?'ark':'corsair:'+(a.type==='interceptor'?1:a.type==='jammer'?2:a.type==='guard'?3:a.type==='flank'?4:0)
  obj(key,p,a.big?1.31:.78,p.z,heading+PI/2,(a.spin||1)*(.2+u*2.84),u*.71,0,[.72,.47,.35])
  const [sx,sy]=point(p,0)
  c.save();c.globalAlpha=.12+.34*u;c.fillStyle='#09141e';c.beginPath()
  c.ellipse(sx,sy,33*k,19*k,heading,0,TAU);c.fill();c.restore()
  for(let i=1;i<=(v.eco?5:12);i++){
   const h=i*.037
   if(h>dt)break
   const o=descent(a,s.t-h),[x,y]=point({...o,x:o.x+h*(s.windX||0),y:o.y+h*(s.windY||0)},o.z+36*h)
   c.globalAlpha=(1-h*2)*.61
   c.fillStyle=i<3?'#ff8b23':'#202329';c.beginPath()
   c.arc(x+4*sin(i*7+s.t),y,k*(4+24*h),0,TAU);c.fill()
  }
  c.globalAlpha=1
  light(c,...q,k*36,'#ff6012',.75)
  for(let i=0;i<3;i++){
   const u=a.dir+dt*(i+3)
   obj('shard:'+i%2,{x:p.x+cos(i*2.09)*dt*13,y:p.y+sin(i*2.09)*dt*13},k*(12-3*i),p.z,u,dt*7,i,0,[.84,.5,.38])
  }
 }
}
// A blast flushes a flight of small white marsh birds. They are silhouettes
// rather than combat contacts, and never enter the lock-on or radar lists.
export function flush(v,s,point){
 if(v.reduce)return
 const c=v.c,z=v.lens.scale
 if(z<.51)return
 let budget=v.eco?1:3
 for(let j=s.scars.length-1;j>=0&&budget>0;j--){
  const a=s.scars[j],age=s.t-a.t
  if(age>6.8||age<.23||!a.burn||shore(a.x,a.y)>201||abs(a.x-v.lens.x)>s.viewRange+500)continue
  if(s.scars.some((b,i)=>i<j&&a.t-b.t<6.8&&(a.x-b.x)**2+(a.y-b.y)**2<400**2))continue
  budget--
  const dir=rand(a.x)*TAU
  c.save()
  for(let i=0;i<11;i++){
   const h=age-rand(i+3)*.65
   if(h<0)continue
   const u=dir+.16*sin(h*.92)+.24*sin(i*1.2),r=43+h*(88+21*rand(i))
   const x=a.x+r*cos(u)+23*sin(i*2),y=a.y+r*sin(u)+33*cos(i*4)
   const p={x,y,z:13+52*sat(h/1.94)+i*2+9*cos(h*3+i)}
   const b=point(p)
   const flap=sin(h*15+4*i)*1.76
   c.save();c.translate(...b);c.rotate(u)
   c.globalAlpha=.95*sat(h*3)*sat(6.7-h)
   c.beginPath();c.moveTo(flap-1,-4);c.quadraticCurveTo(2,-2,0,0);c.quadraticCurveTo(2,2,flap-1,4)
   c.strokeStyle='#213131';c.lineWidth=2;c.stroke()
   c.strokeStyle='#ffeab8';c.lineWidth=1.13;c.stroke();c.restore()
  }
  c.restore()
 }
}

// Basalt rafts over a continuous bed of magma. Two offset cooling fronts
// breathe at different rates. The broken rim persists until launch.
let crater
function basin(){
 const n=320,b=canvas(n),c=b.getContext('2d'),i=c.createImageData(n,n),d=i.data
 const rng=randomFor(45547),nodes=[]
 for(let j=0;j<93;j++)nodes.push([rng()*2-1,rng()*2-1,rng()])
 for(let j=0;j<n*n;j++){
  const u=(j%n)/160-1,v=floor(j/n)/160-1,angle=Math.atan2(v,u)
  const radius=hypot(u,v)+.046*sin(angle*11)+.038*sin(angle*7)+.018*sin(angle*24)
  if(radius>.95)continue
  const x=u+.033*sin(v*26+sin(u*14))+.008*cos(v*74)
  const y=v+.026*sin(u*31)+.009*cos(u*63+v*34)
  let a=8,b=8,h=0
  for(const [U,V,l] of nodes){
   const f=(U-x)**2+(V-y)**2
   if(f<a){b=a;a=f;h=l}else if(f<b)b=f
  }
  const gutter=sat(1-62*(b-a)),rim=sat((radius-.61)*4.7)
  const flow=.47+.31*sin(x*12+y*9)+.22*cos(14*y+sin(x*21))
  const hot=sat((.11+flow*.43+gutter*.97+.27*h+.13*rng()-.38)*(1-rim))
  const rock=17+24*rng()+10*h
  d[4*j]=rock+hot*420;d[4*j+1]=rock*.62+hot**2*174
  d[4*j+2]=rock*.57+hot**5*37;d[4*j+3]=255*sat((.95-radius)*16)
 }
 c.putImageData(i,0,0);return b
}
export function caldera(v,s,obj,x,y,r){
 const c=v.sky,t=s.t,age=s.ending-s.broken
 crater??=basin()
 c.drawImage(crater,x-r*1.27,y-r*1.15,r*2.54,r*2.3)
 light(c,x,y,1.64*r,'#ff4404',.47+.12*sin(t*4.4))
 for(let i=0;i<32;i++){
  const u=i*2.39996+.078*sin(14*i),rho=r*(.94+.14*cos(i*7)),dx=cos(u),dy=sin(u)
  const X=x+dx*rho,Y=y+dy*rho
  obj('rock:'+i%6+':1',{x:X,y:Y},8+26*rand(i),-6,u,2.52*rand(i),i*.9,0,[.61,.39,.33])
  if(i%2)light(c,x+dx*rho*.51,y+dy*rho*.51,r*.38,'#ff6012',.29+.26*sin(i+t*2.5))
  if(age<2.8){
   const h=65+age*(290+126*rand(i)-age*166)
   if(h>0)obj('rock:'+i%6+':1',{x:x+dx*(r*.54+age*153),y:y+dy*(r*.54+age*153)},14+24*rand(i),h,i+t*4,t,i+t,.45*sat(1-age),[1.13,.53,.28])
  }
 }
}

// Narrow wet gravel bars. Generate only at the banks of visible water tiles.
// The seed uses map coordinates so nothing moves between levels of detail.
const banks=new Map()
export function gravel(g,tiles,l){
 if(!tiles||l.scale<.46)return
 for(const tile of tiles){
  const key=tile.x+16384*tile.y
  let beach=banks.get(key)
  if(beach===undefined){
   if(banks.size>=384)banks.delete(banks.keys().next().value)
   const {x,y}=tile
   if(abs(shore(x+48,y+48))>126){banks.set(key,null);continue}
   const seed=randomFor(key+4751)
   let b,c
   for(let j=0;j<290;j++){
    const u=96*seed(),v=96*seed(),d=shore(x+u,y+v)
    if(d>22||d< -7)continue
    if(!b){b=canvas(224);c=b.getContext('2d');c.scale(2,2);c.translate(8,8)}
    const a=seed()*PI,r=.38+seed()**4*3.1
    c.fillStyle=d<7?'#0c201f57':'#46332537'
    c.beginPath();c.ellipse(u,v,6.1,3.8,a,0,TAU);c.fill()
    if(d>8+seed()*13)continue
    c.fillStyle='#101e24ad';c.beginPath();c.ellipse(u+r*.18,v+r*.4,r*1.23,r*.76,a,0,TAU);c.fill()
    c.fillStyle=seed()<.4?'#b0a585':'#78867a';c.beginPath();c.ellipse(u,v,r,r*.62,a,0,TAU);c.fill()
    if(r>1.17){c.fillStyle='#e8deb392';c.fillRect(u-r*.33,v-r*.36,r*.59,.54)}
   }
   beach=b||null;banks.set(key,beach)
  }
  if(beach)g.drawImage(beach,tile.x-8,tile.y-8,112,112)
 }
}
