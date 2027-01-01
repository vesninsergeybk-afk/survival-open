import {tongue,soot} from './combustion.mjs'
import {light} from './view.mjs'
import {shore} from './atlas.mjs'
const {min,max,sin,cos,hypot,PI}=Math,tau=PI*2
function noise(i){const v=sin(i*77.63+83.82)*39533.07;return v-Math.floor(v)}
const sat=x=>min(1,max(0,x))
function blob(c,x,y,w,h,angle,col){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()
}
function flame(v,s,q,r,seed,n){
 const c=v.c,l=v.lens,t=s.t
 c.save();c.translate(...q);c.rotate(-l.yaw);c.scale(1,1/l.c)
 const wx=((s.windX||0)*l.u-(s.windY||0)*l.v)*.018
 light(c,0,-r*.23,r*1.52,'#ff630c',.48)
 for(let j=0;j<n;j++){
  const m=seed*5.31+j*19.42,u=t*(6+sin(m)*2)+m
  const h=r*(1.72+.29*sin(u)+.14*cos(1.73*u)+.36*cos(m))
  const x=r*((j+.5)/n-.5+.13*cos(m)),y=r*(.26*sin(m*1.94)+.04*cos(u))
  tongue(c,t,m,x,y,r*(.81+.29*noise(m)),h,(wx+.09*sin(u*.53))*h,.91)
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
 if(shore(a.x,a.y)>0)return
 const c=v.c,l=v.lens,r=a.r,t=s.t,q=point(a,0),age=t-a.t
 const power=sat(a.fire*.42)*sat(age*1.3)*(1-.24*s.rain),stretch=a.stretch||0
 const angle=Math.atan2(a.vy||0,a.vx||0),u=cos(angle),w=sin(angle)
 const pos=(b,k)=>{
  const X=(1+stretch)*cos(b),Y=sin(b)/(1+.81*stretch)
  const d=k*r*(.88+.102*cos(b*3+.4*t)+.126*sin(b*5-.52*t)+.05*cos(b*13+t)+.031*sin(23*b-t*1.44))
  return [(X*u-Y*w)*d,(Y*u+X*w)*d]
 }
 c.save();c.translate(...q);c.globalAlpha=sat(a.life*.18)
 // Thin film deepens in eddies and leaves windows of moving water.
 c.beginPath()
 for(let j=0;j<90;j++){
  const [x,y]=pos(j*tau/90,1.08)
  let f=1
  while(f>0&&shore(a.x+x*f,a.y+y*f)>-1)f-=.06
  c.lineTo(x*max(0,f),y*max(0,f))
 }
 c.closePath();c.clip()
 for(let j=0;j<14;j++){
  const b=j*2.4+.12*t,[x,y]=pos(b,(.21+.047*j))
  const d=r*(.36+.3*noise(j+3))
  const col=c.createRadialGradient(x,y,d*.12,x,y,d)
  col.addColorStop(0,'#0d101cdb');col.addColorStop(.64,'#11111f99');col.addColorStop(.82,j%2?'#752f554e':'#24797e63');col.addColorStop(1,'#335c8700')
  c.fillStyle=col;c.fillRect(x-d,y-d,2*d,2*d)
 }
 for(let j=0;j<(v.eco?34:87);j++){
  const b=j*2.4+.065*t,[x,y]=pos(b,noise(j+7)**.55)
  const k=sin(j*3.1+t*3+y*.23)
  blob(c,x+k*2,y+sin(t*2+j)*1.6,r*(.025+noise(j)*.123),.53+noise(j*4),.15*sin(b),power>.05&&k>.08?'rgba(255,144,36,'+power*.69*k+')':j%3?'#5ea5ac48':'#e3a9d652')
 }
 c.restore()
 if(power<=0)return
 const n=v.eco?10:21
 for(let j=0;j<n;j++){
  const b=j*2.4+age*.089,d=.114+.77*noise(j*4)**.65
  const [x,y]=pos(b,d),o={x:a.x+x,y:a.y+y}
  if(shore(o.x,o.y)>-3)continue
  const f=.64+.29*sin(t*2.9+j)+.11*sin(t*6+j*2)
  const size=power*(.24+.22*noise(j+36))*min(r,88)*f
  flame(v,s,point(o,2),size,j+23,2)
  if(!v.reduce&&j%3===0){
   const f=(t*1.23+j*.42)%1
   const [X,Y]=point({x:o.x+f*s.windX*.65+4*sin(t*7+j),y:o.y+f*s.windY*.65},size*(.6+f*2.6))
   blob(c,X,Y,1.4,.85,j,'#ffb126')
  }
 }
 if(!v.reduce)for(let j=0;j<(v.eco?6:15);j++){
  const f=(age*.35+j*.618)%1,k=(.47+.96*f)*r
  const q=point({x:a.x+f*s.windX*3.6+cos(j*2.4)*r*.47,y:a.y+f*s.windY*3.6+sin(j*2.4)*r*.42},26+f*174)
  soot(c,s.rain>.7&&j%3===0?5:j%4,...q,k,.54*power*(1-f)*sat(7*f))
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
