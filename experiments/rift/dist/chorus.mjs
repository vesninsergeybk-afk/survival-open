import {iva,flip,rings,perch,busy,nano,scene,anchor} from './wings.mjs'
import {light,ring,disk,line,art} from './view.mjs'
import {geometry} from './yard.mjs'
const {cos,sin,PI,abs,max,min,hypot,floor,atan2,pow}=Math,T=2*PI
const cold='#5deaff',mint='#55ffca',ivory='#fff4c2',gold='#ffd77d',red='#ff3728'
const sat=v=>min(1,max(0,v)),mix=(x,y,k)=>x+(y-x)*k,fract=v=>v-floor(v)
const seed=i=>fract(sin(i*12.971+.481)*5471.393)
function poly(c,p,col,width){
 c.strokeStyle=col;c.lineWidth=width;c.beginPath();for(const a of p)c.lineTo(...a);c.stroke()
}
function aurora(v,s){
 const c=v.sky,w=v.w,H=v.h,l=v.lens,t=s.t
 c.save();c.setTransform(v.dpr,0,0,v.dpr,0,0)
 const grad=c.createLinearGradient(0,0,0,H)
 grad.addColorStop(0,'#1a1239');grad.addColorStop(.36,'#102847');grad.addColorStop(.74,'#06212f');grad.addColorStop(1,'#060b1e')
 c.fillStyle=grad;c.fillRect(0,0,w,H)
 c.globalCompositeOperation='screen';c.globalAlpha=.27
 c.drawImage(art.sky,-w*.22-l.x*.022,-H*.2-l.y*.041,w*1.5,H*1.47)
 c.globalAlpha=1
 const a=t*.22
 for(let j=0;j<68;j++){
  const u=j/67,y=H*(.07+.45*u),mx=w*.5,am=H*(.04+sin(.5+a)*.027)
  let pts=[]
  for(let m=-2;m<=48;m++){
   let x=w*m/46,b=x/mx+u*.44+.00043*l.x
   pts.push([x,y+am*sin(5*b-1.6*a)+H*.085*cos(b*3+a+u*2)-l.y*.043])
  }
  poly(c,pts,j%13===1?'#98fff142':j<30?'#8754fb13':'#25eecc16',j%13===1?1.1:3.1)
 }
 for(let j=1;j<420;j++){
  let b=.025+.2*seed(j)*seed(j),x=w*fract(j*.61803-l.x*b/w),y=H*fract(seed(j+9)-(l.y+46*t)*b/H)
  disk(c,x,y,j%19?b*6+.28:2,j%19?'#b9efffa5':'#ffce98')
  if(j%19===0)light(c,x,y,14,mint,.61)
 }
 // A translucent animal larger than the navigable plane swims underneath.
 const cx=w*.5+(iva.x-l.x)*.22,cy=H*.49+(iva.y-l.y)*.094
 c.translate(cx,cy);c.rotate(-.16+.1*sin(a));c.scale(w/1040,H/560)
 for(let j=-56;j<=56;j++){
  const u=j/56,m=abs(u),pts=[]
  for(let n=0;n<27;n++){
   const k=n/26
   const x=430*u*(1-.41*k)+49*k*sin(a*3+2*k)
   const y=-141+244*m**1.48+251*k*(1-m)**.62+72*sin(m*3.1-a*4)*m-18*sin(k*PI)
   pts.push([x,y])
   if((n+j)%4===0)disk(c,x,y,1.34+.73*cos(t*3+k*8),j%9?'#69fadaaa':'#fffacd')
  }
  poly(c,pts,j%5?'#71fff73d':'#eafff6af',j%5?.84:1.26)
 }
 light(c,0,-66,208,mint,.61)
 for(let j=-4;j<=4;j++){
  const pts=[]
  for(let m=0;m<35;m++)pts.push([31*sin(a*5-m*.17)+j*(10+sin(m*.21+a)*6),92+m*7.4])
  poly(c,pts,'#60ffd1a6',1.25)
 }
 c.restore()
}
export function otherSide(v,s,obj,point,beam){
 const h=s.hive,t=s.t,p=s.p,c=v.c,z=v.lens.scale
 aurora(v,s)
 const low='#77fbde',high='#ffbb6c'
 for(let i=0;i<16;i++){
  const a=i*2.39,b={x:iva.x+cos(a)*(810+seed(i)*501),y:iva.y+sin(a)*1610}
  const up=-103+114*sin(i*1.4+t*.7)
  obj('bud',b,50+seed(i)*89,up,t*.36+i,.1*sin(t+i),i%2?.15:PI)
  light(c,...point(b,up),88,mint,.25)
 }
 if(h.stage==='flight'){
  const q=flip(p)
  for(const path of [h.route,h.route.map(flip)]){
   if(path.length>1){
    const pts=path.map(o=>point(o))
    poly(c,pts,'#86FFF52b',17);poly(c,pts,'#8effffb5',1.9/z)
   }
  }
  obj('hero:-1:1:azure',q,.74,q.z,PI*1.5-p.dir,.35*sin(t),0,.19,[1.6,.64,1.6])
  beam(p,q,'#e1faff42',1.5)
  light(c,...point(q),69,'#ab78ff',.68)
  for(const [j,g] of rings.entries())for(const b of [g,flip(g)]){
   const active=h.rings===j,r=active?97:67
   if(h.rings>j)continue
   c.save();if(!active)c.globalAlpha=.28
   for(const y of g.z?[b.z]:[43,134]){
    const [x0,y0]=point(b,y),col=y===43?low:high
    ring(c,x0,y0,r,col,3/z)
    ring(c,x0,y0,r-10,col,1.5/z,.63,t*1.4)
    for(let k=0;k<8;k++){
     const a=k*PI/4+t*.56,X=x0+r*cos(a),Y=y0+r*sin(a)
     disk(c,X,Y,4.7,col);light(c,X,Y,23,col,.75)
    }
   }
   c.restore()
  }
 }else{
  obj('ivory:7',perch,171,-62,t*.1)
  ring(c,...point(perch,19),164,ivory,3/z,.9,t*.55)
  light(c,...point(perch,38),157,gold,.5)
 }
}
export function guardian(v,s,obj,point,beam){
 const h=s.hive,t=s.t,c=v.c,z=v.lens.scale,g=v.sky,age=t-h.since,ritual=scene(h)
 const d=hypot(s.p.x-iva.x,s.p.y-iva.y)
 if(d>2050||s.ending)return
 const giving=h.stage==='gift',gone=h.gift,off=gone?1:giving?sat((age-2.2)/3.3):0
 const open=ritual?sat(age*.62):sat((490-d)/402)*.45
 if(ritual){
  g.save();g.setTransform(v.dpr,0,0,v.dpr,0,0)
  g.fillStyle='rgba(0,16,30,'+(.39+.25*open)+')';g.fillRect(0,0,v.w,v.h);g.restore()
 }
 if(!ritual&&!gone){
  for(let j=0;j<3;j++){
   const a=[1.49,-1.13,3.52][j]
   for(let n=0;n<41;n++){
    const r=164+fract(n*.618-t*.12)*794
    const u=a+.19*sin(r*.009-j)+.046*sin(n*3)
    const b={x:iva.x+r*cos(u),y:iva.y+r*sin(u),z:41+38*sin(n+t*2)}
    const [x,y]=point(b)
    disk(c,x,y,2.4+sin(n+t*3),ivory);if(n%3===0)light(c,x,y,24,mint,.43)
   }
  }
 }
 if(!gone){
  const k=1-off
  const glow=50+17*sin(t*3.7)
  const rise=off*227
  if(k>.01)obj('ivory:'+floor(open*7),iva,132*k,rise,t*.13,0,0,off*.93)
  const u=point(iva,rise+76*k)
  light(c,...u,glow+64*open,mint,.86*k);light(c,...u,31,ivory,k)
  for(let j=0;j<3;j++){
   const f=fract(t*.26+j/3)
   ring(c,...point(iva,7),77+f*165+off*281,'rgba(87,255,201,'+(1-f)*.61*k+')',2.4/z,.89,t*.6+2*j)
  }
  for(let j=0;j<7;j++){
   const a=T*j/7
   const b={x:iva.x+163*cos(a),y:iva.y+163*sin(a),z:18+44*open}
   if(k>.45)obj('bud',b,31+open*18,0,a,.13*sin(t+j))
   const b2={...iva,z:rise+96*k}
   if(k>.05)beam(b,b2,'#9bffe071',2)
  }
  if(ritual)for(let j=0;j<11;j++){
   const a=j*2.4+t*.35,pts=[]
   for(let n=0;n<23;n++){
    const f=n/22,r=164*cos(f*1.57),u=a+f*1.3
    pts.push(point({x:iva.x+r*cos(u),y:iva.y+r*sin(u)},(f*196+12)*k))
   }
   poly(c,pts,'#47ffce67',1.29)
  }
  if(giving){
   for(let j=0;j<361;j++){
    const f=sat((age-1.23-seed(j)*2.8)/2.2),a=j*2.399+t*(1+f*5),r=seed(j+170)*110*(1-f)+f*31
    const b={x:mix(iva.x,s.p.x,f)+r*cos(a),y:mix(iva.y,s.p.y,f)+r*sin(a)}
    const pos=point(b,58+248*sin(PI*f)+23*sin(t+j))
    disk(c,...pos,1+seed(j)*2,j%3?ivory:mint)
    if(j%11===0)light(c,...pos,26,cold,.59)
   }
  }
 }
 if(gone||off>.8){
  const u=h.won?mint:red
  const [x,y]=point(iva,3);disk(g,x,y,91,'#101019');light(c,x,y,151,u,.57)
  for(let j=1;j<=6;j++)ring(c,x,y,13*j+sin(t*3+j)*3,u,1.7,.61,j+t)
  if(h.nest)beam({...iva,z:9},h.nest,'#ff432988',3)
 }
}
function cloudPaint(v,s,point,dt){
 const c=v.c,h=s.hive,p=s.p,t=s.t,z=v.lens.scale
 const live=nano(h),ramp=live?sat((t-h.born)/.78):1-sat((t-h.fold)/.69)
 if(!live&&!(ramp>0)){v.cloud=null;return}
 const k=ramp*ramp*(3-2*ramp),f=h.feast,scope=h.squeeze?.65:1
 const n=floor((v.eco?186:414)+(v.eco?4.6:10.1)*h.mass),size=(64+h.mass*.99)*scope
 const verts=geometry('hero:-1:1:azure'),rot=p.dir+PI/2
 const particles=v.cloud??=[],C=cos(rot),S=sin(rot)
 const colors=['#164163','#1aabbf','#63fff2','#edfff8','#ffd993']
 const [X,Y]=point(p)
 light(c,X,Y,size*2,cold,.47);light(c,X,Y,size*.82,ivory,.43)
 // Stable points sampled from the actual hull blossom into a ribbon of
 // independent craft. Each follows a delayed sample of the pilot's course.
 const ds=min(.07,max(.005,dt))
 const veil=[[],[]]
 for(let j=0;j<21;j++){
  const u=j/20,at=h.trace[max(0,h.trace.length-1-floor(23*u*u))]||p
  for(let m=0;m<2;m++){
   const phase=t*3.62-u*5.2,ac=(m?1:-1)*size*(.35+.82*sin(u*PI))*(.62+.31*cos(phase))*k,al=size*(.81-1.62*u)
   veil[m].push(point({x:at.x+al*cos(p.dir)-ac*sin(p.dir),y:at.y+al*sin(p.dir)+ac*cos(p.dir)},p.z+size*.53*sin(phase)))
  }
 }
 if(!f&&k>.6)for(const path of veil){
  poly(c,path,'#00132444',.46*size);poly(c,path,'#65ffe52c',.28*size);poly(c,path,'#97fffaa1',1.22/z)
 }
 for(let j=0;j<n;j++){
  const u=seed(j),b=seed(j+311),a=2.399963*j+t*(3.92+u),l=j%4
  const m=floor(verts.length/10*b)*10,px=verts[m]*.81,py=verts[m+1]*.81
  const x0=p.x+px*C-py*S,y0=p.y+px*S+py*C,z0=p.z+verts[m+2]*.81
  const q=particles[j]??={x:x0,y:y0,z:z0,vx:0,vy:0,vz:0}
  const history=h.trace[max(0,h.trace.length-1-floor(23*u*u))]||p
  const wing=j%2?1:-1,phase=t*3.62-u*5.2+b*.37
  const along=size*(.81-1.62*u+.24*cos(a))
  const across=wing*size*(.35+.82*sin(u*PI))*(.62+.31*cos(phase))+.23*size*sin(a)
  let tx=history.x+along*cos(p.dir)-across*sin(p.dir)
  let ty=history.y+along*sin(p.dir)+across*cos(p.dir)
  let tz=p.z+size*(.53*sin(phase)+.23*cos(a)+.11*sin(t*4.4+b*9))
  if(f&&j%6!==0){
   const w=(f.r+9+size*.28)*(.45+.77*b),r=t*(5.2+u)+j*2.4
   tx=f.x+cos(r)*w;ty=f.y+sin(r)*w;tz=f.z+sin(r*2+u*6)*w*.73
  }
  const link=particles[j>=8?j-8:j]
  const drag=1-Math.exp(-ds*17),track=min(1,ds*14)
  for(const axis of ['x','y','z']){
   const target=axis==='x'?tx:axis==='y'?ty:tz,vel='v'+axis
   const align=link!==q?(link[vel]-q[vel])*.057:0
   q[vel]+=((target-q[axis])*11-q[vel]+align)*drag
   q[axis]+=q[vel]*ds
  }
  const [x,y]=point({x:mix(x0,q.x,k),y:mix(y0,q.y,k)},mix(z0,q.z,k))
  let color=colors[(j+floor(t*2))%5],r=(1+1.26*b)/max(.67,z*.65)
  if(j%3===0)line(c,x,y,x-.033*q.vx,y-.033*q.vy,color,r*.94)
  const theta=atan2(q.vy,q.vx),dx=cos(theta)*r,dy=sin(theta)*r
  c.beginPath();c.moveTo(x+dx*2,y+dy*2);c.lineTo(x-dx-dy*1.07,y-dy+dx*1.07);c.lineTo(x-dx+dy,y-dy-dx);c.closePath()
  c.fillStyle=color;c.fill()
  if(j%3===0){c.lineWidth=.73/z;c.strokeStyle='#022839b0';c.stroke();disk(c,x+dx*1.5,y+dy*1.5,.9/z,ivory)}
  if(j%23===0)light(c,x,y,16,mint,.87)
 }
 ring(c,X,Y,22/z,ivory,2.2/z,h.left/h.duration)
 if(h.screen&&live){
  for(let j=0;j<6;j++)ring(c,...point(p,p.z+j*16),size*1.53*cos(j*.22),'#80faff91',2/z,.79,t*2+j)
 }
}


export function phenomenon(v,s,obj,point,beam,dt){
 const h=s.hive,c=v.c,t=s.t,z=v.lens.scale,p=s.p
 if(h.ghost&&h.stage==='battle'){
  const q=h.ghost,pts=q.path.map(o=>point(o))
  poly(c,pts,'#ff401d49',72);poly(c,pts,'#ff7445e3',3)
  if(q.point){
   const b=q.point
   obj('hero:-1:1:damaged',b,1.3,65,PI,0,0,.25,[2,.35,.1])
   light(c,...point(b),97,red,.88)
  }
 }
 if(h.stage==='battle'&&h.nest){
  const a=h.nest,u=point(a),col=a.open?gold:red
  obj('choir',a,68,a.z,t*1.14,.28*sin(t*4),t*.24,a.open?.14:0)
  light(c,...u,122,col,.63)
  ring(c,...u,85,col,3/z,a.hp/(224+60*h.seals),-PI/2)
  if(!a.open)for(let i=0;i<5;i++)ring(c,...point(a,18+i*19),83+16*sin(i*.88),'#ff3e4477',1.8/z,.74,t*1.4+i)
 }
 for(const a of h.fly)if(a.hp>0){
  const [x,y]=point(a),r=5.28+sin(a.id+t*13)
  line(c,x,y,x-a.vx*.149,y-a.vy*.149,'#ff3344a6',3.3)
  disk(c,x,y,r*1.22,'#1a0920');light(c,x,y,r*5,red,.69);disk(c,x,y,r*.54,'#ffed97')
  for(let n=0;n<3;n++)line(c,x,y,x+r*1.66*cos(t*7+a.id+n*2.094),y+r*1.66*sin(t*7+a.id+n*2.094),'#f75c48',2)
 }
 for(const a of h.sparks){
  const m=sat((t-a.t)/.8)
  const [x,y]=point({x:mix(a.x,p.x,a.ate?m:0),y:mix(a.y,p.y,a.ate?m:0)},a.z+44*sin(PI*m))
  light(c,x,y,39*(1-m)+1,a.ate?mint:gold,.96-m*.91)
 }
 if(h.carcass){
  const b=h.carcass,age=t-b.t,m=min(1,age*.92)
  for(let j=0;j<123;j++){
   const u=seed(j),a=j*2.399,r=(54+u*192)*m
   const o={x:b.x+cos(a)*r,y:b.y+sin(a)*r}
   const [x,y]=point(o,max(0,55+age*(245*u-age*316)))
   disk(c,x,y,(1+u*11)*sat(4.5-age),j%4?'#6c132cdc':'#d52947')
   if(j%9===0&&age<1.6)obj('arm:'+(j%4),o,28*(1-age/1.6),45+age*(123-age*82),a+age*7,age*9)
  }
 }
 if(anchor(h)){
  const k=h.stand
  for(let j=0;j<4;j++)obj('foot:'+floor(7*k),p,88,43,PI/4+j*PI/2)
  const kick=sat(1-(t-(h.kick??-1))*3.6)
  obj('lance',p,64*k,51,h.angle+PI/2,0,kick*.25,kick*.3)
  ring(c,p.x,p.y,83*k,'#76eaff95',2/z,.7,t*.7)
  if(h.mark){
   const u=point(h.mark)
   c.setLineDash([9/z,9/z]);line(c,p.x,p.y,...u,'#f1ffe5a7',1.4/z);c.setLineDash([])
   ring(c,...u,s.mods[5].includes(1)?290:208,'#ffcf737a',1.2/z)
   for(let j=0;j<4;j++)ring(c,...u,32/z,gold,2.6/z,.14,t+j*PI/2)
  }
 }
 for(const b of h.rounds){
  const u=sat((t-b.t)/b.life)
  if(b.hit){
   const k=sat((t-b.t-b.life)/.54)
   ring(c,...point(b),b.r*Math.sqrt(k),mint,9*(1-k)+1)
   light(c,...point(b),b.r*1.6,cold,1-k)
  }else{
   const pos=k=>({x:mix(b.sx,b.x,k),y:mix(b.sy,b.y,k),z:mix(58,b.z,k)+194*sin(PI*k)})
   const core=pos(u)
   for(let j=0;j<14;j++)beam(pos(max(0,u-j*.023)),pos(max(0,u-(j+1)*.023)),j<5?'#c5fbff':'#16ccffae',15-j)
   light(c,...point(core),87,cold);disk(c,...point(core),10,ivory)
  }
 }
 cloudPaint(v,s,point,dt)
}
