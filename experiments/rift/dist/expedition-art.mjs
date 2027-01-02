import {pit,engines,rim} from './expedition.mjs'
import {disk,ring,light,line,art} from './view.mjs'
const {cos,sin,max,min,PI,floor,hypot}=Math,T=2*PI,sat=x=>max(0,min(1,x))
const hash=i=>{const a=sin(i*112.23+19)*9841.78;return a-floor(a)}
import {active as colActive} from './colossus.mjs'
import {paint as colPaint,mapDeck} from './colossus-art.mjs'
import {renderGround,floorZ} from './bedrock.mjs'
export {primeRock as preparePit} from './bedrock.mjs'
export function planet(g,x,y,r,id=0){
 g.save();g.translate(x,y)
 const rim=g.createRadialGradient(0,0,r*.988,0,0,r*1.055)
 rim.addColorStop(0,'#cfffff');rim.addColorStop(.21,'#73d3ffcd');rim.addColorStop(.33,'#3899ff68');rim.addColorStop(1,'#1c77dd00')
 disk(g,0,0,r*1.056,rim)
 g.beginPath();g.arc(0,0,r,0,T);g.clip()
 g.drawImage(art['world'+id],-r*1.079,-r*1.079,r*2.158,r*2.158)
 const terminator=g.createRadialGradient(-r*.64,-r*.87,.07*r,-r*.64,-r*.87,1.58*r)
 terminator.addColorStop(0,'#ffee9d0d');terminator.addColorStop(.38,'#093a6222');terminator.addColorStop(.68,'#071533ba');terminator.addColorStop(.88,'#050818f6')
 g.fillStyle=terminator;g.fillRect(-r,-r,r*2,r*2)
 const air=g.createRadialGradient(0,0,r*.94,0,0,r)
 air.addColorStop(0,'#58bdff00');air.addColorStop(.9,'#52beff50');air.addColorStop(1,'#dbfeffde')
 disk(g,0,0,r,air);g.restore()
}
function space(v,s){
 const l=v.lens,g=v.sky,w=v.w,h=v.h,m=s.mission,k=m.sector
 g.save();g.setTransform(v.dpr,0,0,v.dpr,0,0)
 const x=l.x*l.u-(l.y-m.cy)*l.v,y=(l.y-m.cy)*l.u+l.x*l.v
 const r=max(w,h*1.92)
 g.drawImage(art.sky,-r*.16-x*.007,h/2-r*.38-y*.007,r*1.32,r*.76)
 g.globalAlpha=.31;g.drawImage(art[k%2?'nebula-a':'nebula-b'],-r*.21-x*.017,h/2-r*.39-y*.017,r*1.42,r*.78)
 g.globalAlpha=1
 const a=[.67,.21,.34,.15,.45][k]*r
 planet(g,w*(k%2?.13:.86)-x*.059,h*.62+a*.54-y*.055,a,k%3)
 for(let i=0;i<(v.eco?74:184);i++){
  const d=.025+(i%5)*.045,u=hash(i*7)-x*d/w,f=hash(i*7+1)-y*d/h
  g.fillStyle=i%3?'#acdcff9a':'#ffe6c1a8'
  g.fillRect((u-floor(u))*w,(f-floor(f))*h,d*6+.53,d*6+.53)
 }
 g.restore()
}
function smoke(v,o,e,point){
 const c=v.c
 for(let j=0;j<(v.eco?3:6);j++){
  const age=(e-j*.25)/5.8
  if(age<0||age>1)continue
  const i=floor(7+age*22),r=o.r*(.58+age*.98)
  const [x,y]=point(o,(o.h??0)+42+age*320)
  c.save();c.translate(x+age*140+cos(4*j)*r*.41,y+sin(4*j)*r*.44)
  c.globalAlpha=.34*(1-age);c.rotate(o.a+j+age*.64)
  c.drawImage(art.plume,i%6*180,floor(i/6)*180,180,180,-r,-r,2*r,2*r)
  c.restore()
 }
}
function dome(v,s,a,point){
 const c=v.c,l=v.lens
 for(let j=0;j<4;j++){
  const z=j*67+14,r=Math.sqrt(383**2-z**2*.76),[x,y]=point(a,z)
  for(let i=0;i<32;i++){
   const u=(i+(j%2)*.5)*T/32+s.t*.16
   const x0=x+r*cos(u),y0=y+r*sin(u),b=.084
   const h=21*l.d/l.c
   c.beginPath()
   for(let k=0;k<6;k++){
    const w=PI*k/3
    c.lineTo(x0-r*b*sin(u)*cos(w)+l.v*h*sin(w),y0+r*b*cos(u)*cos(w)+l.u*h*sin(w))
   }
   c.closePath()
   c.fillStyle='rgba(31,197,245,'+(.055+.11*max(0,sin(u*5-s.t*3+j)))+')';c.fill()
   c.strokeStyle='#6be9ff6b';c.lineWidth=1.6/l.scale;c.stroke()
  }
 }
}
export function expeditionArt(v,s,obj,point,beam,visible){
 const m=s.mission,t=s.t,g=v.sky,c=v.c,l=v.lens,z=l.scale,b=m.boss,e=t-m.since
 if(colActive(s)){space(v,s);colPaint(v,s,obj,visible,point,beam);return}
 const lod=v.eco||v.render.cpu||z<.48?':0':':1'
 if(m.phase==='trip'){
  const power=e<2?e/2:max(0,1-(e-2)*.74)
  for(let i=0;i<12;i++){
   const u=T*i/12
   const x=cos(u)*127,y=300+sin(u)*127
   light(g,x,y,93,e>2?'#ff3e10':'#66f8ff',power*.93)
   if(e>1.8&&i<6)smoke(v,{x,y,r:80,a:u},e-1.8,point)
  }
  return
 }
 if(!m.orbit&&l.y>-2300)return
 if(m.orbit)space(v,s)
 g.save();g.translate(l.v*s.p.z*l.d/l.c,l.u*s.p.z*l.d/l.c)
 if(!m.orbit&&l.y< -2200){
  if(l.y< -5330){g.fillStyle='#353632';g.fillRect(-8800,-12500,17600,12300)}
  renderGround(v,s,[...m.stone,...engines,...(m.rubble||[])])
  if(l.y> -5050)for(let i=0;i<228;i++){
   const x=i*36-4100,y=pit.y+1841+137*sin(x*.008)+86*cos(i*91)+108*sin(i*1.15)
   const a={x,y}
   if(visible(a,77))obj('rock:'+i%5+':2',a,11+19*(1+sin(i*8.01)),2,i*.746,.32)
  }
  obj('mast',rim,115)
  if(m.phase==='ferry'||m.phase==='railway'){
   for(let j=0;j<=60;j++){
    const f=j/60,x=-2050+3930*f,y=-5110-1040*sin(f*PI)+225*sin(f*PI*3)
    if(j%6===0&&visible({x,y}))obj('relay',{x,y},29,23)
    light(c,...point({x,y},29),23,'#70fffa',.75)
   }
  }
  if(m.phase==='regulator'){
   let last
   for(let j=0;j<=96;j++){
    const a={x:1370*cos(j*T/96),y:pit.y+905*sin(j*T/96),z:0}
    if(last&&visible(a,140)){beam(last,a,'#15141c',10);beam(last,a,'#dbad6c',2)}
    last=a
   }
   const u=(t-m.since)*.197
   obj('winch:0',m.goal,92,18,Math.atan2(1370*sin(u),905*cos(u)))
   for(let j=1;j<=6;j++)light(c,...point({x:1370*cos(u+.022*j),y:pit.y+905*sin(u+.022*j)},23),23,'#79ffff',.97-j*.11)
  }
  engines.forEach((a,i)=>{
   const u=2.3*i+t*.19,k=i===0?215:i===1?257:232
   const alive=i>=m.n
   const floor=floorZ(s,a.x,a.y)
   const theta=Math.atan2(a.y-pit.y,a.x)-PI/2,L=hypot(a.x,a.y-pit.y)
   for(let n=0;n<12;n++){
    const f=(n+.5)/12,o={x:a.x*f,y:pit.y+(a.y-pit.y)*f}
    if(!visible(o,148))continue
    const h=floorZ(s,o.x,o.y)
    obj('conduit:'+Number(alive),o,L/23,h+12,theta)
    if(alive)light(c,...point(o,h+24),33,'#ff912a',.51+.45*sin(5*t+n*1.6))
   }
   if(!visible(a,540))return
   if(!alive){
    const d=m.fallen?.[i],age=d?t-d.t:10,q=sat(age*age*.52),w=(d?.angle||0)+q*.29
    obj('wreck',a,177,floor)
    obj('winch:'+i+lod,{x:a.x-sin(w)*80*q,y:a.y+cos(w)*80*q},k*1.4,87+(floor-80)*q,w,q*.38,-.24*sin(q*PI),0,[.4,.33,.31])
    if(age<6)smoke(v,{...a,r:143,a:w,h:floor},age,point)
    return
   }
   obj('excavator:'+i+lod,a,k,floor)
   for(let j=0;j<5;j++){
    const w=j*1.257+u*.44,o={x:a.x+k*.82*cos(w),y:a.y+k*.82*sin(w)}
    obj('foot:'+i+lod,o,k*.37,floor+31,w-PI/2)
    if(j%2===0)obj('nozzle:0'+lod,o,k*.18,floor+63,-t*.81)
   }
   obj('winch:'+i+lod,a,k*1.4,87,u)
   if(m.phase!=='machine'||m.n!==i||m.contact===0)obj('auger:'+i+lod,{x:a.x-1.51*k*sin(u),y:a.y+1.51*k*cos(u)},k*.47,77,-t*1.22,u*.14,i===2?.14:.88)
   if(i===2)obj('auger:2',a,125,133,t*.73)
   if(i===1)obj('mast',a,154,91)
   if(m.field&&m.n===i)dome(v,s,a,point)
  })
 }
 for(const a of m.stone)if(!a.down&&visible(a)){
  const q=a.crack?sat((t-a.crack)/.32):0
  const level=v.eco||v.render.cpu?a.r*z<38?1:2:a.r*z>90?4:a.r*z>35?3:2
  obj('rock:'+floor(a.r%5)+':'+level,a,a.r,m.orbit?32:floorZ(s,a.x,a.y)+a.r*(.53-q*q*.36),a.x+(m.orbit?t*.07:q),m.orbit?t*.04:q*.8)
 }
 let budget=v.eco||v.render.cpu?4:9
 for(let j=m.holes.length-1;j>=0&&budget;j--){
  const o=m.holes[j]
  if(t-o.t>=7.2||!visible(o,530))continue
  budget--
  const age=t-o.t
  if(!m.orbit&&age<1)light(c,...point(o,floorZ(s,o.x,o.y)+12),o.r*1.4,'#ff5410',.69*(1-age))
  smoke(v,o,age,point)
 }
 for(const pile of [m.fragments,m.rubble])if(pile)for(const a of pile){
  if(!visible(a,90)||a.r*z<(v.eco?3:1.3))continue
  obj(a.type?'scrap:'+a.type:'rock:3:1',a,a.r,a.z??floorZ(s,a.x,a.y)+a.r*.4,a.rot,a.tilt)
 }
 for(const o of m.dust||[])if(t-o.t<1.6&&visible(o,105)){
  const age=(t-o.t)/1.6,r=o.r*(.5+age)
  c.save();c.translate(...point(o,o.z+age*83));c.rotate(o.a)
  c.globalAlpha=.46*(1-age);c.drawImage(art.plume,0,540,180,180,-r,-r,2*r,2*r);c.restore()
 }
 if(b&&visible(b,820)){
  const f=m.phase==='rise'?sat((e-1.6)/7.6):m.phase==='sink'?sat(1-e/5.7):1
  const rise=f*f*(3-2*f),h=38-(1-rise)*455,u=b.dir??0,id=m.orbit?3:0
  if(!m.orbit){
   light(g,b.x,b.y,497,'#100d17',.96)
   if(f<1)for(let k=0;k<8;k++){
    const a=2.4*k,r=149+k*23,z={x:b.x+r*cos(a),y:b.y+r*sin(a),h:0,r:157,a}
    smoke(v,z,e-.61*k,point)
   }
  }
  if(m.orbit||rise>.05){
   if(!m.orbit)for(let j=0;j<6;j++){
    const w=u+j*PI/3,step=m.foot?.foot===j?sin(PI*sat((t-m.foot.start)/.8)):0
    const l=334+step*44,off=cos(t*3+j)*8
    const foot={x:b.x+l*cos(w),y:b.y+l*sin(w)}
    const arm={x:b.x+224*cos(w),y:b.y+224*sin(w)}
    const base=28+step*106+off-(1-rise)*388
    light(g,foot.x+36,foot.y+37,149,'#0e1114',.89)
    obj('foot:'+j+lod,foot,112,base,w-PI/2,step*.23,-.19)
    obj('winch:'+j%3+lod,arm,146,h+56,w-PI/2,0,-.29+step*.42)
    obj('nozzle:0'+lod,arm,56,h+105,w+t*.61)
    if(rise>.9)light(c,...point(foot,base+49),46,'#ff630d',.54)
   }
   obj('borer:'+id+lod,b,255,h,u,0,m.phase==='sink'?e*.16:0)
   obj('auger:'+id+lod,b,83,h+121,-t*.86)
   for(let j=0;j<3;j++){
    const w=u+j*T/3+PI/2
    const a={x:b.x-sin(w)*246,y:b.y+cos(w)*246}
    obj('auger:'+id+lod,a,61,h+45,w+t*1.6,.41)
   }
  }
 }
 const o=m.goal
 if(visible(o,450)&&!m.actor&&!['boss','rise','sink','return','convoy','rim','trip'].includes(m.phase)){
  if(m.phase==='ferry'||m.phase==='railway'){
   const f=m.travel||0
   obj('ark',o,2.1,108,PI/2+Math.atan2(-1040*PI*cos(f*PI)+675*PI*cos(f*PI*3),3930),.09*sin(t),0,0,[.44,1.56,1.6])
   light(c,...point(o),105,'#52ffff',.48)
  }else if(m.phase==='repair'||m.phase==='cross'){
   obj('ark',o,2.4,61,.64)
   if(m.phase==='repair')ring(g,o.x,o.y,310,'#55eeff91',4/z)
  }else if(m.phase==='gate')obj('gate',o,151,27,t*.08,.42)
  else if(['socket','take'].includes(m.phase))obj('cell',o,55,47,t)
  else if(m.phase==='scan')obj('wreck',o,116,43,1.75)
  else obj('mast',o,106)
  light(c,...point(o),88,'#ffba3c',.67)
 }
 if(m.cargo){beam(s.p,m.cargo,'#ffe175',2);obj('cell',m.cargo,46,34,t*.59)}
 if(m.train){
  for(let j=0;j<max(1,m.train.hp);j++){
   const a={x:m.train.x-j*125,y:m.train.y+124*j,z:61}
   obj('ark',a,1.9,61,.82,.075*sin(t+j),0,0,[.48,1.48,1.7])
   light(c,...point(a),67,'#64ffff',.34)
  }
  for(const a of m.mines)if(!a.off&&visible(a)&&hypot(a.x-s.p.x,a.y-s.p.y)<(m.device==='lens'?1120:690)){
   obj('node',a,34,41,t)
   light(c,...point(a,41),69,'#ff3e1a',.6+.34*sin(t*12))
   if(a.arm)ring(g,a.x,a.y,244,'#ff583e',4/z,sat((a.arm-t)/2.7))
  }
 }
 for(const a of s.ships)if(a.port&&a.hp>0&&visible(a)){
  const lock=a.unlock>t,tint=lock?'#88c2ff':a.method==='nano'?'#38ffd9':'#ffb42c'
  const [x,y]=point(a,a.weak?120:86)
  if(m.phase==='batteries')obj('excavator:0',a,121)
  if(a.weak&&b)beam({...b,z:120},{...a,z:120},tint+'a0',2)
  obj('relay',a,a.r,a.weak?138:65,t*.26,0,0,0,lock?[.3,.7,1.5]:undefined)
  light(c,x,y,a.r*1.55,tint,.6)
  const r=a.r+12
  for(let j=0;j<4;j++)ring(c,x,y,r,tint,3/z,.094,j*PI*.5+t*.34)
  if(a.weak&&!lock)light(c,x,y,r*.89,tint,.67)
  line(c,x-r,y-r-15,x+r,y-r-15,'#151921',8/z);line(c,x-r,y-r-15,x-r+2*r*sat(a.hp/a.max),y-r-15,tint,4/z)
 }
 for(const a of m.warn){
  const k=sat(1-(a.at-t)/2)
  if(a.beam!=null){
   const [x,y]=point(a,s.p.z)
   c.save();c.translate(x,y);c.rotate(a.beam)
   c.fillStyle='rgba(255,66,21,'+(a.done?.63:.08+k*.22)+')';c.fillRect(0,-a.r,1500,2*a.r)
   for(let j of [-1,1])line(c,0,j*a.r,1500,j*a.r,'#ff7041',2/z)
   line(c,0,0,1500,0,a.done?'#fffbd9':'#ff995cab',a.done?37:3/z);c.restore()
  }else{
   const danger=s.p.z<104
   const color=danger?'#ff6029':'#86f5ff'
   const [X,Y]=point(a,0)
   light(c,X,Y,a.r*1.35,color,.35+.29*k)
   for(let j=0;j<6;j++){
    const u=j*PI/3
    ring(c,X,Y,a.r,color,3/z,.102,u)
    const r=a.r*(1-k)
    line(c,X+cos(u)*r,Y+sin(u)*r,X+cos(u)*(r+14),Y+sin(u)*(r+14),color,2/z)
   }
  }
 }
 if(m.ring){
  const w=m.ring
  ring(c,w.x,w.y,max(18,w.r),w.safe?'#5effd7':'#ce86ff',10/z)
 }
 g.restore()
}
export function drawChart(c,s){
 if(colActive(s))return mapDeck(c,s)
 const m=s.mission,space=m.orbit,cy=space?m.cy:-3560,k=space?.062:.061
 c.fillStyle='#051625';c.fillRect(0,0,608,608)
 c.save();c.translate(304,304);c.scale(k,k);c.translate(0,-cy)
 for(let x=-4800;x<4900;x+=600){
  line(c,x,cy-4900,x,cy+4900,'#153346',11);line(c,-4900,cy+x,4900,cy+x,'#153346',11)
 }
 if(!space){
  for(let i=1;i<=6;i++)ring(c,pit.x,pit.y,i*320,'#7c6651',46)
  engines.forEach((o,j)=>disk(c,o.x,o.y,129,j<m.n?'#605254':'#fb9554'))
  disk(c,0,300,120,'#76aebc');disk(c,rim.x,rim.y,89,'#76aebc')
 }
 for(const a of m.stone)if(!a.down)disk(c,a.x,a.y,a.r,'#738ba8')
 for(const a of s.ships)if(a.hp>0)disk(c,a.x,a.y,65,'#fe645a')
 const p=s.p,o=m.goal
 c.setLineDash([76,56]);line(c,p.x,p.y,o.x,o.y,'#ffcf76',22);c.setLineDash([])
 ring(c,o.x,o.y,168,'#ffd164',48)
 c.translate(p.x,p.y);c.rotate(p.dir);c.fillStyle='#6efcfa'
 c.beginPath();c.moveTo(206,0);c.lineTo(-121,106);c.lineTo(-65,0);c.lineTo(-121,-106);c.fill();c.restore()
}
