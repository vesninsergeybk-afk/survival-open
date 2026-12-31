import {shore} from './atlas.mjs'
const {min,max,sin,cos,hypot,PI}=Math,tau=PI*2
function noise(i){const v=sin(i*77.63+83.82)*39533.07;return v-Math.floor(v)}
const sat=x=>min(1,max(0,x))
function blob(c,x,y,w,h,angle,col){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()
}
function ribbon(c,x,y,w,h,t,dx,col){
 c.beginPath();c.moveTo(x-w,y)
 c.bezierCurveTo(x-w*1.6,y-h*.39,x+dx+w*.73*sin(t),y-h*.53,x+dx+w*sin(t*.71),y-h)
 c.bezierCurveTo(x+dx+.45*w,y-h*.38,x+1.7*w,y-h*.35,x+w,y)
 c.quadraticCurveTo(x,y+w*.56,x-w,y);c.fillStyle=col;c.fill()
}
function flame(v,s,q,r,seed,n){
 const c=v.c,l=v.lens,t=s.t
 c.save();c.translate(...q);c.rotate(-l.yaw);c.scale(1,1/l.c)
 const glow=c.createRadialGradient(0,-.32*r,.05*r,0,-.32*r,1.35*r)
 glow.addColorStop(0,'#ffb619e3');glow.addColorStop(.4,'#ff60068c');glow.addColorStop(1,'#ff410000')
 c.fillStyle=glow;c.fillRect(-1.4*r,-1.7*r,2.8*r,2.8*r)
 const drift=((s.windX||0)*l.u-(s.windY||0)*l.v)*.013
 for(let j=0;j<n;j++){
  const m=seed*5.31+j*19.42,u=t*(9.6+sin(m)*3)+m
  const x=r*((j+.5)/n-.5+.13*cos(m)),y=r*(.26*sin(m*1.94)+.04*cos(u))
  const h=r*(.71+.28*sin(u)+.19*cos(1.73*u)+.18*cos(m)),w=r*(.22+.06*sin(m*.6))
  ribbon(c,x,y,w,h,u,drift*h+.23*h*sin(u),'#fc4807ea')
  ribbon(c,x,y,w*.73,h*.72,u,drift*h*.62,'#ffae14')
  ribbon(c,x,y,w*.54,h*.42,u,drift*h*.4,'#fff6a5')
  if(!v.reduce){
   const f=(t*1.51+j*.39+seed)%1
   c.fillStyle='#ffda65';c.fillRect(x+r*(drift*f+.24*sin(u*.42)),y-r*(.79+f*1.15),1.6,2.4)
  }
 }
 c.restore()
}
export function charcoal(g,s,inView){
 for(const a of s.grass||[]){
  if(!inView(a,57))continue
  const k=sat((s.t-a.t)*2),r=a.r*k
  g.save();g.globalAlpha=.68*sat((39-s.t+a.t)/6)
  g.lineCap='round';g.lineWidth=max(1,r*1.48);g.strokeStyle='#241915ad'
  g.beginPath();g.moveTo(a.px,a.py);g.lineTo(a.x,a.y);g.stroke()
  for(let i=0;i<6;i++)blob(g,a.x+cos(i*2.4)*r*.58,a.y+sin(i*2.4)*r*.58,r*.61,r*.51,i,i%2?'#160e0a96':'#422922af')
  g.restore()
 }
}
function film(v,s,a,point){
 const c=v.c,r=a.r,t=s.t,q=point(a,0),age=t-a.t
 const power=sat(a.fire*.54)*sat(age*2)
 c.save();c.translate(...q);c.globalAlpha=sat(a.life*.2)
 c.beginPath()
 for(let j=0;j<52;j++){
  const u=tau*j/52,x=cos(u),y=1.09*sin(u)
  let d=r*(.92+.094*cos(3*u+t*.66)+.095*sin(7*u+t*.33)+.025*cos(19*u-t))
  while(d>1&&shore(a.x+x*d,a.y+y*d)>-1)d-=4
  c.lineTo(max(0,d)*x,max(0,d)*y)
 }
 c.closePath();c.fillStyle='#100d1cda';c.fill()
 c.lineWidth=1.7;c.strokeStyle='#b5956da8';c.stroke();c.clip()
 for(let j=0;j<20;j++){
  const u=j*2.4+t*.074,k=(j%5+1)*.177
  const x=r*k*cos(u),y=r*k*sin(u)
  blob(c,x,y,r*.54,r*.24,u,'#0506115a')
  c.beginPath();c.ellipse(x,y,r*.48,r*.21,u,.9,4.1)
  c.strokeStyle=['#7b66c692','#36b5ae93','#cc647681','#d8bc668f'][j%4]
  c.lineWidth=1+j%3;c.stroke()
 }
 if(power>0)for(let j=0;j<29;j++){
  const y=sin(j*3.2)*r,x=cos(j*1.62)*r*.72+4*sin(11*t+j)
  blob(c,x,y,6+absWave(j)*9,1.6,0,'rgba(255,136,35,'+power*.69+')')
 }
 c.restore()
 if(power<=0)return
 for(let j=0;j<(v.eco?7:12);j++){
  const u=j*2.4+age*.21,d=r*(.13+.057*j),o={x:a.x+cos(u)*d,y:a.y+sin(u)*d}
  if(shore(o.x,o.y)>-4)continue
  flame(v,s,point(o,2),power*(18+11*absWave(j)),j+23,3)
 }
 if(!v.reduce)for(let j=0;j<15;j++){
  const f=(age*.48+j/15)%1,k=(.09+.22*f)*r
  const q=point({x:a.x+f*s.windX*2.8+cos(j*2.4)*r*.32,y:a.y+f*s.windY*2.8+sin(j*2.4)*r*.35},19+f*139)
  blob(c,...q,k,k*1.26,j,'rgba(32,27,34,'+.37*power*(1-f)+')')
 }
}
const absWave=j=>.5+.5*cos(j*2.36)
export function fieldArt(v,s,point,inView){
 for(const a of s.slicks||[])if(inView(a,136))film(v,s,a,point)
 let budget=v.eco?45:92
 for(const a of s.grass||[]){
  if(a.heat<=.045||!inView(a,38))continue
  const f=sat((s.t-a.t)*2.65),o={x:a.px+(a.x-a.px)*f,y:a.py+(a.y-a.py)*f}
  flame(v,s,point(o,3),17*a.heat+2,a.t,v.eco?2:4)
  if(!--budget)break
 }
 for(const a of s.scars){
  if(!a.burn||!a.tree||!inView(a,75))continue
  const age=s.t-a.t,r=(a.heat??1)*sat(age*3)*sat((9-age)/2)
  if(r<.04)continue
  flame(v,s,point(a,5+26*sat(2.5-age)*sat(age*1.35)),(25+10*sin(a.x))*r,a.t,4)
 }
}
// Pieces travel on individual parabolas before settling into the stain.
export function remains(v,s,obj,point){
 const b=s.hive.carcass,c=v.c,age=s.t-b.t
 if(hypot(b.x-s.p.x,b.y-s.p.y)>s.viewRange+320)return
 const wet=shore(b.x,b.y)<0,f=sat((45-age)/9),k=sat(age*1.81)
 const q=point(b,1)
 c.save();c.translate(...q);c.globalAlpha=f
 const radius=(wet?111:84)*k*(1+.18*sat(age/7))
 for(let i=0;i<40;i++){
  const u=noise(i)*tau,d=radius*(.32+.53*noise(i+801))
  blob(c,cos(u)*d,sin(u)*d,radius*(.22+.32*absWave(i+2)),radius*.21,u,wet?'#6c081c52':'#520313dc')
 }
 blob(c,0,0,radius*.79,radius*.72,.26,'#2d0511ce')
 c.lineCap='round'
 for(let i=0;i<8;i++){
  const a=noise(i+404)*tau,d=radius*(.55+.86*noise(i+651))
  const dx=radius*(noise(i+51)-.5),dy=radius*(noise(i+757)-.5),bend=2*noise(i+881)-1
  c.save();c.translate(dx,dy);c.rotate(a);c.scale(1,.49+.74*noise(i+77))
  for(const [w,col] of [[17,'#260811'],[12,'#840f24'],[2.2,'#d84d4d']]){
   const y=-18*k-(17-w)*.29
   c.lineWidth=w*k+.1;c.strokeStyle=col;c.beginPath();c.moveTo(15*k,y)
   c.bezierCurveTo(.39*d,y+93*k*bend,.79*d,y-72*k*bend,d,y);c.stroke()
  }
  blob(c,d,-18*k,7*k,9*k,0,'#ed8271')
  blob(c,d,-18*k,4*k,6*k,0,'#5d0511')
  c.restore()
 }
 c.restore()
 for(let j=0;j<(v.eco?56:101);j++){
  const u=noise(j+480),a=noise(j+21)*tau,r=(14+noise(j+172)**1.98*205),vy=110+139*noise(j+100)
  const end=(vy+hypot(vy,264))/632,m=sat(age/end),spin=min(age,end)
  const o={x:b.x+cos(a)*r*m,y:b.y+sin(a)*r*m}
  const h=max(1,55+spin*(vy-spin*316)),size=(j%4===0?5+u*9:1+u*4)*f
  const [x,y]=point(o,h)
  if(m===1){
   c.save();c.translate(x,y);c.rotate(a)
   const W=size*1.12
   for(let i=0;i<8;i++){
    const dx=W*(noise(j*5+i)-.68)*2.1,dy=W*(noise(j+i*31)-.5)
    blob(c,dx,dy,W*(.23+noise(i+j)*.58),W*.5,i,i<6?'#520712de':'#860415b0')
   }
   for(let i=0;i<4;i++)blob(c,W*noise(i+j)*2.7,W*(noise(i+812+j)-.5)*2.8,W*.21,W*.14,i,'#7f0419c2')
   c.restore()
  }else{
   const [X,Y]=point({x:o.x-cos(a)*r*.13,y:o.y-sin(a)*r*.13},h+spin*25)
   c.strokeStyle='#a0072ccd';c.lineWidth=size*.8;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
  }
  if(j%4===0&&m===1){
   blob(c,x,y,size*.93,size*.67,a,'#440916')
   blob(c,x-1,y-size*.16,size*.78,size*.51,a,'#921123')
   blob(c,x-2,y-size*.29,size*.53,size*.16,a,'#d25256')
  }
  if(j%4===0)obj('husk',o,size,h,a+spin*9,spin*11+a,spin*7,0,[1.34,.38,.43])
  else blob(c,x,y,size*1.41,size,a,j%6?'#ad091f':'#ffc5a4')
 }
}
