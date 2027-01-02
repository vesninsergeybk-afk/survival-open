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
 const wx=((s.windX||0)*l.u-(s.windY||0)*l.v)*.007
 light(c,0,-r*.23,r*1.52,'#ff630c',.48)
 for(let j=0;j<n;j++){
  const m=seed*5.31+j*19.42,u=t*(6+sin(m)*2)+m
  const h=r*(1.31+.29*sin(u)+.14*cos(1.73*u)+.36*cos(m))
  const x=r*((j+.5)/n-.5+.13*cos(m)),y=r*(.26*sin(m*1.94)+.04*cos(u))
  tongue(c,t,m,x,y,r*(1.22+.33*noise(m)),h,(wx+.09*sin(u*.53))*h,.91)
 }
 c.restore()
}
export function charcoal(g,s,inView){
 for(const a of s.grass||[]){
  if(!inView(a,57))continue
  const k=sat((s.t-a.t)/(a.travel||.57)),r=a.r*k
  g.save();g.globalAlpha=.68*sat((39-s.t+a.t)/6)
  g.lineCap='round';g.lineWidth=max(1,r*1.48);g.strokeStyle='#241915ad'
  g.beginPath();g.moveTo(a.px,a.py);g.lineTo(a.px+(a.x-a.px)*k,a.py+(a.y-a.py)*k);g.stroke()
  for(let i=0;i<6;i++)blob(g,a.px+(a.x-a.px)*k+cos(i*2.4)*r*.58,a.py+(a.y-a.py)*k+sin(i*2.4)*r*.58,r*.61,r*.51,i,i%2?'#160e0a96':'#422922af')
  g.restore()
 }
}
// Reconstruct one free surface from all moving parcels. Sample in world space
// so ripples travel along shore and never smear when the camera rotates.
const pools=new WeakMap()
function surface(c,a,t,l,alt,eco){
 const n=eco?80:128,phase=Math.floor(t*(eco?10:15))
 let p=pools.get(a)
 if(!p||p.b.width!==n){
  const b=document.createElement('canvas');b.width=b.height=n
  const g=b.getContext('2d')
  p={b,g,im:g.createImageData(n,n),heat:new Float32Array(n*n),phase:-1};pools.set(a,p)
 }
 if(phase!==p.phase){
  p.phase=phase
  const cells=a.patches||[{x:a.x,y:a.y,load:1}]
  const h=p.heat,pix=p.im.data
  let size=a.r*1.41
  for(const q of cells)size=max(size,hypot(q.x-a.x,q.y-a.y)+a.r*.47)
  p.side=size;p.x=a.x;p.y=a.y
  const unit=size*2/n
  h.fill(0);pix.fill(0)
  for(const [j,q] of cells.entries()){
   const r=(a.patches?.43+.07*cos(14*j):1.23)*a.r/unit
   const x=n*.5+(q.x-p.x)/unit,y=n*.5+(q.y-p.y)/unit
   for(let v=Math.floor(max(0,y-r));v<min(n,y+r+1);v++)for(let u=Math.floor(max(0,x-r));u<min(n,x+r+1);u++){
    const f=max(0,1-((u-x)**2+(v-y)**2)/(r*r))
    h[v*n+u]+=f*f*q.load
   }
  }
  for(let i=0;i<h.length;i++){
   if(h[i]<.025)continue
   const x=p.x+(i%n-n*.5)*unit,y=p.y+(Math.floor(i/n)-n*.5)*unit
   const bank=shore(x,y)
   if(bank>=0)continue
   const wave=.13*sin(x*.21+t*.9+sin(y*.19))+.07*cos(y*.36-x*.13+t)+.083*sin(y*.13+x*.067+t*.6)
   const level=h[i]*(1+wave*1.74)
   const alpha=sat((level-.045)*4.5)*sat(-bank*.49)
   const u=wave*12+sin(y*.098+x*.057+t*.42)*3+level*4
   const rim=(1-sat((level-.15)*2))*.39+.15
   const fire=sat(a.fire*.41)*sat((t-a.t)*1.3)
   const reflected=fire*sat(level*1.35)*(.44+.26*sin(y*.52+5*wave+t)+.24*sin(4*wave+1.6*y-t))
   pix[i*4]=12+rim*(54+53*cos(u))+reflected*192
   pix[i*4+1]=15+rim*(39+38*cos(u+2))+reflected*63
   pix[i*4+2]=27+rim*(52+45*cos(u+3.9))
   pix[i*4+3]=alpha*(212+26*wave)
  }
  p.g.putImageData(p.im,0,0)
 }
 c.save();c.globalAlpha=sat(a.life*.21);c.drawImage(p.b,p.x+l.v*alt*l.d/l.c-p.side,p.y+l.u*alt*l.d/l.c-p.side,p.side*2,p.side*2);c.restore()
}
function film(v,s,a,point){
 const c=v.c,l=v.lens,t=s.t,age=t-a.t,r=a.r
 const power=sat(a.fire*.42)*sat(age*1.3)*(1-.32*s.rain)
 surface(c,a,t,l,s.p.z-1,v.eco)
 const pieces=a.patches||[{x:a.x,y:a.y,load:1}],cells=[]
 for(let j=0;j<pieces.length;j++){
  const b=pieces[j],drop=shore(b.x,b.y)
  if(drop>0)continue
  const rad=r*(a.patches?.31+.07*cos(j*14):1)*(.73+.27*b.load)
  const [x,y]=point(b,1)
  if(!power)continue
  const k=.62+.17*cos(j*2.3+t*2.8)+.22*sin(j*4.1+t*1.86)
  const temp=power*b.load*(.26+.54*k),size=(.63+.62*noise(j*13))*rad*(1.21-.37*s.rain)
  cells.push({x,y,temp,size,j})
  c.save();c.globalCompositeOperation='lighter'
  for(let f=0;f<7;f+=v.eco?2:1){
   const dx=3.1*sin(6*t+f*2.63+j*7.8),length=f/6
   const xx=x+dx+l.v*rad*length,yy=y+l.u*rad*length
   if(shore(b.x+xx-x,b.y+yy-y)>0)continue
   c.globalAlpha=temp*(1-length)*.19
   blob(c,xx,yy,rad*(.1+.51*noise(f+j)),1.18,-l.yaw,'#ff630d')
  }
  c.restore()
 }
 cells.sort((a,b)=>(a.x-b.x)*l.v+(a.y-b.y)*l.u)
 for(const {x,y,temp,size,j} of cells){
  if(temp<.08)continue
  const rise=.23+.79*temp
  // Small tongues on the boundary fill gaps between hotter columns.
  const neighbor=pieces[(j+8)%pieces.length],p=pieces[j]
  if((!v.eco||j%3===1)&&neighbor&&hypot(neighbor.x-p.x,neighbor.y-p.y)<r*.7){
   const o={x:(p.x+neighbor.x)/2,y:(p.y+neighbor.y)/2}
   if(shore(o.x,o.y)<0)flame(v,s,point(o,2),size*.63*rise,j*.49,1)
  }
  flame(v,s,[x,y],size*rise,j*.76+a.t,v.eco?2:3)
  if(j%3===0)light(c,x,y,size*2.26,'#ff6511',.32*temp)
  if(!v.reduce&&j%2===0){
   const f=(age*.45+j*.618)%1,k=(.66+1.39*f)*r
   soot(c,s.rain>.7&&j%3===0?5:j%4,x+f*s.windX*3.1-l.v*(26+f*145)*l.d/l.c,y+f*s.windY*3.1-l.u*(26+f*145)*l.d/l.c,k,.76*temp*(1-f)*sat(7*f))
  }
 }
}
export function fieldArt(v,s,point,inView){
 for(const a of s.slicks||[])if(inView(a,136))film(v,s,a,point)
 for(const q of s.tar||[]){
  if(!inView(q,70))continue
  const p=point(q,1),c=v.c
  c.save();c.globalAlpha=sat((36-s.t+q.t)/6)*sat(.27+q.oil)
  for(let i=0;i<5;i++){
   const k=i*7-14
   blob(c,p[0]+q.u*k,p[1]+q.v*k,6+q.oil*7,3+q.oil*5,Math.atan2(q.v,q.u)+.2*cos(k),i%2?'#251d1ed4':'#391f16ac')
  }
  c.restore()
  if(q.burn>0)flame(v,s,p,(6+q.oil*17)*sat(q.burn*1.5),q.y,2)
  if(q.burn>0&&s.rain>.18){
   const f=(s.t*.79+noise(q.x))%1
   soot(c,5,...point({x:q.x+s.windX*f,y:q.y+s.windY*f},9+65*f),32+69*f,.47*s.rain*sin(PI*f))
  }
 }
 let budget=v.eco?96:198
 for(const a of s.grass||[]){
  if(a.heat<=.045||!inView(a,53))continue
  const age=s.t-a.t,f=sat(age/(a.travel||.57))
  const n=v.eco?2:3
  for(let j=0;j<n;j++){
   const k=f*(1-j/n),hot=(a.intensity??a.heat)*(1-j*.14)*sat(age*5)
   const o={x:a.px+(a.x-a.px)*k,y:a.py+(a.y-a.py)*k}
   flame(v,s,point(o,2),(16+5*cos(a.x+j*7))*hot,a.x*.31+a.t+j,2)
  }
  if((budget-=n)<=0)break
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
