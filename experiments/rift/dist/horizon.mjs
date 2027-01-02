import {Basin} from './water.mjs'
import {bank,ridges,size} from './valley.mjs'
const {cos,sin,PI,min,max,hypot,atan2}=Math
function oval(c,x,y,w,h,ang,col){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,ang,0,PI*2);c.fill()
}
export function landscape(v,s,art,visible,line,light){
 const c=v.sky,l=v.lens,R=v.render,z=l.scale,t=s.t,p=s.p
 const alt=43+91*s.lift,shift=alt*l.d/l.c
 c.save();c.translate(l.v*shift,l.u*shift)
 // Reflect the outer terrain at the margins in a wide tactical view.
 const count=Math.ceil((hypot(v.w,v.h)/z/l.c*.5+max(Math.abs(l.x),Math.abs(l.y))+shift-size)/(2*size))
 for(let i=-count;i<=count;i++)for(let j=-count;j<=count;j++){
  c.save();c.translate(2*i*size,2*j*size);c.scale(i%2?-1:1,j%2?-1:1)
  c.drawImage(art.valley,-size,-size,size*2,size*2);c.restore()
 }
 v.basin??=new Basin()
 R.water(v.basin.mesh(s,l,v.eco))
 for(const a of s.scars)if(visible(a,234)){
  const g=c.createRadialGradient(a.x,a.y,1,a.x,a.y,a.r)
  g.addColorStop(0,'#160d08');g.addColorStop(.64,'#201514de');g.addColorStop(1,'#48260b00')
  oval(c,a.x,a.y,a.r,a.r,0,g)
  if(t-a.t<5)for(let j=0;j<14;j++){
    const x=a.x+sin(11*j)*.6*a.r,y=a.y+cos(j*3)*.65*a.r
    light(c,x,y,10,'#ff6308',max(0,(1-(t-a.t)/5)*(.8+.24*sin(j+t*8))))
  }
 }
 for(const [i,[x,y,r,h]] of ridges.entries()){
  if(!visible({x,y},420))continue
  c.save();c.translate(x,y);c.rotate(.77)
  const shadow=c.createLinearGradient(0,0,h+r*.64,0)
  shadow.addColorStop(0,'#000914bf');shadow.addColorStop(.82,'#00152562');shadow.addColorStop(1,'#02152600')
  c.fillStyle=shadow;c.beginPath();c.moveTo(-.22*r,-.84*r)
  for(let j=0;j<=12;j++){
   const k=j/6-1
   c.lineTo((1-Math.abs(k)*.78)*(h+r*.53)+sin(j*3.58)*.127*r,k*r*.77)
  }
  c.lineTo(-.22*r,.77*r);c.fill();c.restore()
  R.object('ridge:'+i,x,y,r,0,0,0,-alt)
 }
 for(const [i,a] of s.trees.entries()){
  if(!visible(a,193))continue
  const k=a.down?min(1,(t-a.down)*2):0
  oval(c,a.x+a.r*.32,a.y+a.r*.28,a.r*.67,a.r*.21,.65,'#03120866')
  if(z>.24||i%3===0)R.object('pine:'+((z>.72&&!v.eco?2:0)+i%2),a.x,a.y,a.r,a.a,k*1.52,sin(t*2+a.a)*(.02+.067*s.rain),-alt,0,a.down?[.47,.37,.31]:[1,1,1])
 }
 for(const a of [p,...s.ships,...s.rocks,...s.bases,...s.pods]){
  if(!visible(a,195))continue
  if(bank(a.x,a.y)<0&&!a.deposit)continue
  if(a===p||a.speed){
   const zoom=a===p?l.hull:a.r/30
   c.save();c.translate(a.x+alt*.42,a.y+alt*.55);c.rotate(a.dir+PI/2);c.scale(zoom,zoom)
   c.fillStyle='#06101b89';c.beginPath()
   for(const [x,y] of [[0,-29],[9,-1],[28,14],[19,12],[13,21],[0,17],[-13,21],[-19,12],[-28,14],[-9,-1]])c.lineTo(x,y)
   c.fill();c.restore()
  }else{
   let k=6
   oval(c,a.x+k,a.y+k*.76,a.r*1.32,a.r*.81,(a.dir||0)+.4,'#0411217a')
  }
 }
 if(!v.reduce&&z>.25)for(const flock of s.flocks){
  if(!visible(flock,210))continue
  const u=cos(flock.dir),w=sin(flock.dir)
  for(let i=0;i<8;i++){
   const k=i%2?1:-1,d=i*5.7
   const x=flock.x-u*d-w*k*d*.64+3*cos(i*24+t*.94)
   const y=flock.y-w*d+u*k*d*.64+4*sin(i*10+t*1.3)
   const h=12+6*sin(t*1.4+i*4)+(flock.panic>0?24*sin(PI*flock.panic/2.8):0)
   const flap=sin(14*t+i*1.71)
   oval(c,x+h*.5,y+h*.32,3.8,1,flock.dir+PI/2,'#101c223d')
   const [px,py]=l.screen(x,y,h-alt)
   const cx=v.c
   cx.save();cx.setTransform(v.dpr,0,0,v.dpr,px*v.dpr,py*v.dpr)
   cx.rotate(flock.dir+l.yaw);cx.scale(z,z)
   cx.strokeStyle=i%3?'#17232d':'#e0e3c2';cx.lineWidth=1.27
   cx.beginPath();cx.moveTo(-2,-4+flap);cx.quadraticCurveTo(2,-2,.2,0);cx.quadraticCurveTo(2,2,-2,4-flap);cx.stroke()
   cx.restore()
  }
 }
 c.restore()
}
export function combat(v,s,visible,line,ring,light){
 const R=v.render,c=v.c,t=s.t,z=v.lens.scale,alt=s.land?43+91*s.lift:0
 if(s.land){
  for(let o of s.bases){
   let u=o.capture===1
   R.object('emplacement:'+(u?1:0),o.x,o.y,38,o.dir+PI/2,0,0,22-alt)
   if(alt>55)line(v.sky,o.x,o.y,o.x+v.lens.v*alt*v.lens.d/v.lens.c,o.y+v.lens.u*alt*v.lens.d/v.lens.c,'#a4faff73',2/z)
   ring(c,o.x,o.y,105,u?'#65ffc780':'#ffce808f',1.5/z)
   if(o.capture)ring(c,o.x,o.y,95,'#65ffc7',3/z,o.capture)
  }
  if(s.siege!==undefined&&!s.exit){
   ring(c,s.home.x,s.home.y,305,'#bfffff88',2/z)
   ring(c,s.home.x,s.home.y,129,'#79fee8',5/z,s.siege/21)
  }
 }
 for(let o of s.pods){
  R.object('emplacement:1',o.x,o.y,23,o.dir+PI/2,0,0,s.land?15-alt:-12)
  ring(c,o.x,o.y,30,'#73ffca',1.7/z,.72,t*2)
  if(s.ranks[2]>1)ring(c,o.x,o.y,99,'#73ffca5f',1.2/z)
 }
 if(s.ranks[2]===3&&s.pods.length===2){
  let [a,b]=s.pods
  for(let j of [9,2])line(c,a.x,a.y,b.x,b.y,j===9?'#40ff9677':'#ceffea',j)
 }
 for(const o of s.orbs){
  let a=o
  for(let [i,b] of o.trail.entries()){
   line(c,a.x,a.y,b.x,b.y,'#286dff86',17-i)
   line(c,a.x,a.y,b.x,b.y,'#a8feff',max(1,(16-i)*.37));a=b
  }
  light(c,o.x,o.y,55,'#36caff',1.3);R.object('shard:2',o.x,o.y,11,t*6,-t,t*2,9,.53,[.55,1.8,2])
 }
 for(let o of s.falls){
  const u=min(o.life,1.2),x=o.x-u*242,y=o.y-u*78,h=u*294
  ring(c,o.x,o.y,93,'#ff6835',2/z,.81,t*3)
  ring(c,o.x,o.y,12+u*66,'#ffb559b0',3/z)
  if(o.life>1.2)continue
  const {d,v:sn,u:cs,c:cc}=v.lens
  const X=x-sn*h*d/cc,Y=y-cs*h*d/cc
  R.object('rock:3:1',x,y,29,t*5,t*4,1,h,.24,[1.6,.68,.39])
  for(let i=0;i<10;i++)light(c,X-i*(9+sn*11*d/cc),Y-i*(3+cs*11*d/cc),59-i*4,'#ff5d13',.9-i*.08)
 }
 const b=s.beast
 if(!b||!visible(b,419))return
 const vivid='#ff75ce'
 light(v.sky,b.x,b.y,210,'#ff37ac',.59)
 const grab=b.prey&&b.hold>0
 if(s.land){
   const q=(43+91*s.lift)*v.lens.d/v.lens.c
   oval(v.sky,b.x+18+v.lens.v*q,b.y+11+v.lens.u*q,61,49,b.dir,'#09051b77')
 }
 if(b.prey&&!grab){
   c.setLineDash([9,7]);line(c,b.x,b.y,b.prey.x,b.prey.y,vivid,4/z);c.setLineDash([])
   ring(c,b.prey.x,b.prey.y,36+24*b.wind,vivid,2/z)
 }
 for(let j=0;j<b.arms;j++){
   let x=b.x,y=b.y,h=-6,k=j*PI*2/b.arms+b.dir
   const locked=!j&&grab
   const n=locked?max(6,Math.ceil(hypot(b.x-b.prey.x,b.y-b.prey.y)/19)):10
   for(let i=1;i<=n;i++){
    const u=i/n,amp=sin(t*3+j+u*4),r=19*(1.15-.54*u),a=k+amp*u*1.34+.48*u
    let X=x+cos(a)*r,Y=y+sin(a)*r,H=sin(u*6+j+t*3)*21
    if(locked){
     X=b.x+(b.prey.x-b.x)*u-sin(k)*sin(u*PI)*amp*8
     Y=b.y+(b.prey.y-b.y)*u+cos(k)*sin(u*PI)*amp*8;H=sin(u*PI)*7
    }
    const length=hypot(X-x,Y-y),pitch=atan2(H-h,length)
    R.object('arm:'+Math.floor(u*3.88),(x+X)/2,(y+Y)/2,hypot(length,H-h)*.97,atan2(Y-y,X-x)-PI/2,0,pitch,(h+H)*.5,b.flash>0?.3:0)
    x=X;y=Y;h=H
   }
 }
 R.object('maw',b.x,b.y,59+sin(t*3)*2,b.dir+PI/2,.15*sin(t*2),.15,10,b.flash>0?.23:0)
 ring(c,b.x,b.y,66,vivid,2.5/z,max(.001,b.hp/b.max),-PI/2)
 if(s.grab)ring(c,s.p.x,s.p.y,45,'#ff755c',4/z,max(.01,b.hold/4),-PI/2)
}

