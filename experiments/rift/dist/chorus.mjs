import {remains} from './wildland-art.mjs'
import {landing} from './bastion-art.mjs'
import {gardens,currents,secret,iva,flip,rings,gate,perch,busy,nano,scene,anchor} from './wings.mjs'
import {light,ring,disk,line,art} from './view.mjs'
import {murmuration,host} from './murmuration.mjs'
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
 // Distant spires pass behind the shoal at three distinct depths.
 for(let plane=0;plane<3;plane++){
  const depth=.031+.046*plane
  for(let j=0;j<13;j++){
   const k=plane*16+j,f=seed(k+133)
   const x=(w+160)*fract(seed(k+79)-l.x*depth/(w+160))-80
   const y=(H+240)*fract(seed(k+18)-l.y*depth/(H+240)+.005*sin(t*.4+j))-120
   const r=(.7+plane*.53)*(.38+f)*H*.065
   c.save();c.translate(x,y);c.rotate(.27+.23*cos(j*22+t*.12))
   const glow=c.createLinearGradient(0,-r*1.7,0,r)
   glow.addColorStop(0,plane===2?'#94ffdf94':'#9582ff90')
   glow.addColorStop(.38,'#3873a862');glow.addColorStop(1,'#17214708')
   c.fillStyle=glow;c.beginPath();c.moveTo(0,-1.7*r);c.lineTo(.38*r,-.4*r);c.lineTo(.29*r,.4*r);c.lineTo(0,1.3*r);c.lineTo(-.45*r,0);c.fill()
   poly(c,[[0,-r*1.7],[.09*r,0],[-.45*r,0],[.09*r,0],[0,r]],'#8cf9fd49',.91)
   if(plane===2)light(c,0,-1.59*r,.7*r,'#68f3de',.45)
   c.restore()
  }
 }
 for(let j=0;j<68;j+=v.eco?4:2){
  const u=j/67,y=H*(.07+.45*u),mx=w*.5,am=H*(.04+sin(.5+a)*.027)
  let pts=[]
  for(let m=-2;m<=48;m++){
   let x=w*m/46,b=x/mx+u*.44+.00043*l.x
   pts.push([x,y+am*sin(5*b-1.6*a)+H*.085*cos(b*3+a+u*2)-l.y*.043])
  }
  poly(c,pts,j%13===1?'#98fff12f':j<30?'#8754fb0d':'#25eecc0e',j%13===1?1.1:3.1)
 }
 for(let j=1;j<420;j++){
  let b=.025+.2*seed(j)*seed(j),x=w*fract(j*.61803-l.x*b/w),y=H*fract(seed(j+9)-(l.y+46*t)*b/H)
  disk(c,x,y,j%19?b*6+.28:2,j%19?'#b9efffa5':'#ffce98')
  if(j%19===0)light(c,x,y,14,mint,.61)
 }
 // A translucent animal larger than the navigable plane swims underneath.
 const echo=s.hive.echoRing,shock=echo?Math.exp(-2.2*(t-echo.t)):0
 const cx=w*.5+(iva.x-l.x)*.18,cy=H*.49+(iva.y-l.y)*.081
 c.translate(cx,cy);c.rotate(-.16+.1*sin(a));c.scale(w/1040,H/560)
 const beat=t*1.31+sin(a)*.24
 // Surface coordinates of a swimming ray. The wave travels from the spine
 // out to the tips, and lags on the trailing edge of the membrane.
 function skin(u,f){
  const m=abs(u),lift=sin(beat-3.74*m-2.9*f)
  const depth=(66+44*shock)*m*lift-43*(1-m)*sin(PI*f)
  const bank=1+depth*.0012
  return [(445*u*(1-.23*f)+44*f*f*sin(beat-2*f))*bank,
   -132+148*m**1.5+f*(254*(1-m)**.79+7)+depth+19*m*sin(beat-3*m)]
 }
 const N=v.eco?33:61
 let prev
 for(let j=-N;j<=N;j++){
  const u=j/N,m=abs(u),pts=[]
  for(let n=0;n<=19;n++)pts.push(skin(u,n/19))
  if(prev){
   const g=c.createLinearGradient(...pts[0],...pts[19])
   g.addColorStop(0,'#83ecfba2');g.addColorStop(.1,'#249ca9a0');g.addColorStop(.47,'#28658493')
   g.addColorStop(.93,'#44399d55');g.addColorStop(1,'#9b93ec66')
   c.fillStyle=g;c.beginPath();for(const p of prev)c.lineTo(...p)
   for(let n=19;n>=0;n--)c.lineTo(...pts[n])
   c.fill()
  }
  prev=pts
  poly(c,pts,j%6?'#69cdd43d':'#89ead68c',j%6?.81:1.55)
  for(let n=0;n<10;n++){
   const f=fract(seed(n*417+j)+t*.13),q=skin(u,f)
   const r=.59+1.32*seed(n+j*33)+.67*shock
   disk(c,...q,r,n%4?'#72fce5b5':'#fff3baaf')
  }
 }
 for(const side of [-1,1]){
  const edge=[]
  for(let j=0;j<=60;j++)edge.push(skin(j*side/60,0))
  poly(c,edge,'#c5fff3d4',2.1)
  for(let j=0;j<8;j++){
   const pts=[]
   for(let n=0;n<=20;n++)pts.push(skin(side*(.018+n*.009),.12+j*.077+.19*(n/20)**1.68))
   poly(c,pts,'#042343aa',6.3);poly(c,pts,j%2?'#ffe9a8b3':'#9ef3eb91',1.64)
  }
  const eye=skin(.105*side,.091)
  light(c,...eye,39,gold,.78);disk(c,...eye,4,ivory)
  const fin=[]
  for(let j=0;j<40;j++)fin.push(skin(side*(.055+.064*sin(j*.052)),.12-j*.0074))
  poly(c,fin,'#abffe1b3',3)
 }
 light(c,0,-36,125,mint,.28+.26*shock)
 for(let j=-6;j<=6;j++){
  const pts=[],b=skin(j*.013,1)
  for(let m=0;m<35;m++)pts.push([b[0]+34*(sin(beat-m*.17)-sin(beat))+j*m*.31,b[1]+m*7.4])
  poly(c,pts,j%3?'#60ffcf77':'#f1f0c2ae',j%3?1.14:1.85)
 }
 c.restore()
}
export function otherSide(v,s,obj,point,beam){
 const h=s.hive,t=s.t,p=s.p,c=v.c,z=v.lens.scale
 aurora(v,s)
 const low='#77fbde',high='#ffbb6c'
 const echo=h.echoRing
 if(echo&&t-echo.t<1.6){
  const f=(t-echo.t)/1.6
  c.save();c.globalAlpha=(1-f)**2
  for(const a of [echo,flip(echo)]){
   const center=point(a),col=a.z>88?high:low
   ring(c,...center,97+364*f,col,4/z)
   for(let j=0;j<36;j++){
    const u=j*2.4,r=97+f*(167+seed(j)*214)
    disk(c,center[0]+cos(u)*r,center[1]+sin(u)*r,3.8*(1-f),col)
   }
  }
  c.restore()
 }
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
  for(const j of rings.keys())for(const b of [gate(s,j),flip(gate(s,j))]){
   const g=rings[j]
   const active=h.rings===j,r=active?97:67
   if(h.rings>j)continue
   c.save();if(!active)c.globalAlpha=.28
   for(const y of g.z?[b.z]:[43,134]){
    const [x0,y0]=point(b,y),col=y===43?low:high
    if(active){
     // Fine strands connect each suspended gate to its shadow plane.
     for(let n=0;n<29;n++){
      const a=n*T/29+t*.27,f=fract(seed(n)+t*.49),d=r*(1+.16*sin(f*PI))
      const q=point({x:b.x+d*cos(a),y:b.y+d*sin(a)},y-(1-f)*(y+52))
      const end=point({x:b.x+d*cos(a),y:b.y+d*sin(a)},y-(1-f)*(y+52)-16)
      line(c,...q,...end,col+'63',1.25/z)
      disk(c,...q,1.6/z,col+'ad')
     }
     for(let k=1;k<=4;k++){
      const radius=r+5*k+4*sin(t*3-k)
      ring(c,x0,y0,radius,col,1/z,.17,t*.7+k*1.25)
     }
    }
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
  if(h.echoes){
   const q=h.echoes
   for(const [j,a] of gardens.entries()){
    if(q.saved.includes(j)||q.broken.includes(j)||q.carry===j)continue
    const tone=a.z===43?low:high
    for(let i=0;i<9;i++){
     const u=i*T/9+t*.17,b={x:a.x+132*cos(u),y:a.y+132*sin(u)}
     obj('bud',b,44+21*cos(t+j+i),a.z-98,t*.16+i,.47)
     beam(b,a,tone+'66',1.3)
    }
    obj('choir:3',a,75,a.z,t*.51)
    light(c,...point(a),135,tone,.74)
   }
   if(!h.secretFound){obj('iris:1',secret,54,24,-t);light(c,...point(secret),105,'#c7aeff',.66)}
   if(q.carry!=null){
    const src={x:p.x-78*cos(p.dir),y:p.y-78*sin(p.dir),z:p.z}
    obj('choir:3',src,33,p.z,t);beam(src,p,ivory,2);light(c,...point(src),61,low,.82)
    for(const a of currents(t)){
     light(c,...point(a),108,'#ff3159',abs(p.z-a.z)<37?.93:.34)
     for(let k=0;k<8;k++){
      const u=T*k/8+t*1.6,b={x:a.x+67*cos(u),y:a.y+67*sin(u),z:a.z}
      beam(b,a,'#ff8297',1.6)
     }
    }
   }
  }
  obj('ivory:24',perch,171,-62,t*.1)
  ring(c,...point(perch,19),164,ivory,3/z,.9,t*.55)
  light(c,...point(perch,38),157,gold,.5)
 }
}
export function guardian(v,s,obj,point,beam){
 const h=s.hive,t=s.t,c=v.c,z=v.lens.scale,g=v.sky,age=t-h.since,ritual=scene(h)
 const d=hypot(s.p.x-iva.x,s.p.y-iva.y)
 if(d>2050||s.ending)return
 const giving=h.stage==='gift',gone=h.gift,off=gone?1:giving?sat((age-2.2)/3.3):0
 const open=ritual?.39+.61*sat(age*.52):sat((490-d)/402)*.45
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
  const pulse=.5+.5*cos(t*2.7),azimuth=.12*sin(t*.71)+off*t*.26
  if(k>.01)obj('ivory:'+Math.round(open*24),iva,(134+2.6*pulse)*k,rise,azimuth,.021*sin(t*1.6),.024*cos(t*1.17),off*.93)
  if(k>.04&&d<1110){
   // Energy follows the opening crown, then leaves through its upper tips.
   for(let j=0;j<6;j++){
    const angle=T*j/6+.18+azimuth
    const base=point(iva,rise+(96+22*open)*k)
    const col=j%2?'#8fffe9':'#ffce87'
    const pts=[]
    for(let n=0;n<21;n++){
     const f=n/20,r=(20+f*(67+92*open))*k,a=angle+.44*sin(PI*f+t*.82)+f*.37
     const z=rise+(107+21*open+sin(f*PI)*(49+24*pulse)-f*f*87)*k
     pts.push(point({x:iva.x+r*cos(a),y:iva.y+r*sin(a)},z))
    }
    poly(c,pts,col+'6b',1.25)
    const q=pts[floor(fract(t*.61+j*.38)*21)]
    light(c,...q,17,col,.61*k);disk(c,...q,2.4*k,ivory)
    if(j===0)light(c,...base,37+13*pulse,ivory,.52*k)
   }
  }
  const u=point(iva,rise+76*k)
  light(c,...u,glow+64*open,mint,.86*k);light(c,...u,31,ivory,k)
  for(let j=0;j<3;j++){
   const f=fract(t*.26+j/3)
   ring(c,...point(iva,7),77+f*165+off*281,'rgba(87,255,201,'+(1-f)*.61*k+')',2.4/z,.89,t*.6+2*j)
  }
  for(let j=0;j<7;j++){
   const a=T*j/7+open*.12*sin(.57*t)
   const r=164+open*21+open*7*sin(j+t)
   const lift=open*(26+13*cos(1.91*t+j))
   const b={x:iva.x+r*cos(a),y:iva.y+r*sin(a),z:lift+24+24*open}
   if(k>.45)obj('bud',b,31+open*14,lift,a,.13*sin(t+j))
   light(c,...point(b),16+10*open,mint,.45*k)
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
  const [x,y]=point(iva,3)
  light(c,x,y,151,u,.47)
  for(let j=0;j<19;j++){
   const a=j*2.399+.04*t,r=32+45*seed(j+1)
   const o={x:iva.x+cos(a)*r,y:iva.y+sin(a)*r}
   obj('shard:'+j%3,o,13+seed(j)*16,5+8*cos(t*2+j),a,t*.24,a*.7,0,h.won?[.36,1.5,1.3]:[1.32,.36,.33])
   line(c,x,y,...point(o,12),u+'89',1.56)
  }
  if(h.nest)beam({...iva,z:9},h.nest,'#ff522960',1.66)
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
  if(h.decoy?.until>t){
   const b=h.decoy
   obj('hero:-1:1:damaged',b,1.1,b.z,t*.5,0,0,.17,[.2,1.58,1.95])
   light(c,...point(b),74,'#6aecff',.64)
  }
  if(a.ward)for(let j of [-1,1]){
   const b={x:p.x+36*cos(t+j*1.57),y:p.y+36*sin(t+j*1.57),z:p.z}
   obj('shard:2',b,9,p.z,t);light(c,...point(b),31,'#70fff4',.67)
  }
  for(const b of h.fly)if(b.frost>t)light(c,...point(b),29,'#80cbff',.66)
  else if(b.kind===0&&b.scatterUntil>t&&h.voices?.includes(0))beam(a,b,'#92ffb569',1.4)

  const fold=sat((t-(a.openAt??(a.open?t-1:t)))*1.44),k=fold*fold*(3-2*fold)
  const pulse=.5+.5*sin(t*4.8)
  for(let j=0;j<9;j++){
   const yaw=j*T/9+.24*t,spread=39+37*k+3*pulse
   const o={x:a.x+cos(yaw)*spread,y:a.y+sin(yaw)*spread}
   obj('iris:'+(a.open?1:0),o,48,a.z+8+13*sin(PI*fold)+4*sin(t*3+j),yaw+PI/2+.24+.31*k,.15,-.88+1.31*k)
  }
  obj('choir',a,25+22*k,a.z+3,t*1.14,.28*sin(t*4),t*.24,a.open?.09:0)
  light(c,...u,49+22*pulse,col,.38+.13*pulse)
  ring(c,...u,106,col,2/z,a.hp/(224+60*h.seals),-PI/2)
  if(!a.open)for(let i=0;i<3;i++)ring(c,...point(a,63),95,'#ff815dc9',2.4/z,.18,t*1.4+i*T/3)
 }
 host(v,s,obj,point)
 for(const a of h.sparks){
  const m=sat((t-a.t)/.8)
  const [x,y]=point({x:mix(a.x,p.x,a.ate?m:0),y:mix(a.y,p.y,a.ate?m:0)},a.z+44*sin(PI*m))
  light(c,x,y,39*(1-m)+1,a.ate?mint:gold,.96-m*.91)
 }
 if(h.carcass)remains(v,s,obj,point)
 landing(v,s,obj,point,beam)
 murmuration(v,s,obj,point,dt)
}
