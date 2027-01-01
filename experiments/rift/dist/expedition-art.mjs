import {active as colActive} from './colossus.mjs'
import {paint as colPaint,mapDeck} from './colossus-art.mjs'
import {pit,engines,rim} from './expedition.mjs'
import {disk,ring,light,line,art} from './view.mjs'
const {cos,sin,max,min,PI,floor,hypot}=Math,T=2*PI,sat=x=>max(0,min(1,x))
const hash=i=>{const a=sin(i*112.23+19)*9841.78;return a-floor(a)}
function edge(c,x,y,r,n=128,a=0,w=.03){
 c.beginPath()
 for(let i=0;i<n;i++){
  const u=T*i/n,k=r*(1+w*(cos(3*u+a)+sin(7*u-2*a)+.52*cos(19*u+a)+.43*hash(i+3*a)))
  c.lineTo(x+k*cos(u)*1.074,y+k*sin(u))
 }
 c.closePath()
}
let rockTile
function* stoneSurface(){
 const a=document.createElement('canvas'),n=512
 a.width=a.height=n
 const c=a.getContext('2d'),img=c.createImageData(n,n),d=img.data
 const noise=new Float32Array(65536)
 for(let i=0;i<noise.length;i++){noise[i]=hash(i);if((i&2047)===2047)yield}
 function val(x,y,k){
  const u=x*k/n,v=y*k/n,i=floor(u),j=floor(v)
  const X=(i+1)%k,Y=((j+1)%k)*256,z=j*256
  const p=u-i,q=v-j
  return ((1-p)*noise[i+z]+p*noise[X+z])*(1-q)+((1-p)*noise[i+Y]+p*noise[X+Y])*q
 }
 for(let y=0;y<n;y++){
 for(let x=0;x<n;x++){
  const i=4*(y*n+x)
  const f=val(x,y,8)*.26+val(x,y,16)*.2+val(x,y,32)*.15+val(x,y,64)*.16+val(x,y,128)*.13+val(x,y,256)*.1
  const z=127+(f-.5)*530+hash(i)*69-32
  d[i]=z*1.04;d[i+1]=z;d[i+2]=z*.91;d[i+3]=255
 }
 if((y&3)===3)yield
 }
 c.putImageData(img,0,0);return a
}
function* quarry(){
 const tile=document.createElement('canvas');tile.width=tile.height=1536
 const c=tile.getContext('2d')
 c.scale(.32,.32);c.translate(2400,2400)
for(let j=0;j<12;j++){
  const r=2020-154*j,x=sin(j*.8)*83,y=138-j*12
  for(let k=0;k<8;k++){
   edge(c,x,y+33-k*7,r-k*9,372,j*.1+k*.013,.034)
   const wall=c.createLinearGradient(-r*.76,-r*.55,r*.7,r*.65)
   wall.addColorStop(0,['#1d1919','#232020','#291f1d','#231e1f','#3a2a27','#473832','#9c7d5e','#6b5b4e'][k])
   wall.addColorStop(1,['#211a1b','#583b32','#745944','#6e5346','#966c54','#ac805f','#cb9f6b','#64534b'][k])
   c.fillStyle=wall;c.fill();yield
  }
  for(let i=0;i<2200;i++){
   const u=hash(i+1)*T,d=r-160*hash(i+194),h=1+hash(i+76)*15
   c.fillStyle=i%2?'#e1ba7635':'#130f1044'
   disk(c,x+cos(u)*d*1.075,y+sin(u)*d,h*.7,c.fillStyle)
   if((i&63)===63)yield
  }
  for(let i=0;i<104;i++){
   const u=T*i/104
   if((i+j*2)%17===0)disk(c,x+cos(u)*r*1.067,y+sin(u)*r,5,'#ffb95a')
  }
  yield
 }
 for(const [w,col] of [[85,'#211b1a'],[69,'#92755b'],[48,'#493f39'],[6,'#d7a765']]){
  c.beginPath()
  for(let i=0;i<800;i++){
   const u=i*.023+1.54,r=2110-i*2.35
   c.lineTo(r*cos(u),r*sin(u))
  }
  c.strokeStyle=col;c.lineWidth=w;c.stroke();yield
 }
 const q=c.createRadialGradient(0,0,45,0,0,2080)
 for(const [r,a] of [[0,'#0e1114'],[.46,'#12172196'],[.8,'#25131e38'],[1,'#e1a17524']])q.addColorStop(r,a)
 c.fillStyle=q;c.fillRect(-2400,-2400,4800,4800);yield
 const mask=c.createRadialGradient(0,0,1900,0,0,2320)
 mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0')
 c.globalCompositeOperation='destination-in';c.fillStyle=mask;c.fillRect(-2400,-2400,4800,4800)
 return tile
}
let pitTexture,pitJob
export function pitPrepared(){return !!(pitTexture&&rockTile)}
// Work on private canvases in small tasks. Publish both textures only after
// the complete, originally ordered drawing sequence succeeds.
function* pitParts(){const a=yield* quarry(),b=yield* stoneSurface();return [a,b]}
export function preparePit(){
 if(pitPrepared())return Promise.resolve(true)
 if(pitJob)return pitJob.promise
 const job={parts:pitParts(),channel:null,timer:null,promise:null,resolve:null,reject:null,dispose:null}
 pitJob=job
 job.dispose=()=>{
  if(job.channel){job.channel.port1.close();job.channel.port2.close()}
  if(job.timer!==null)clearTimeout(job.timer)
 }
 job.promise=new Promise((resolve,reject)=>{job.resolve=resolve;job.reject=reject})
 function fail(error){pitJob=null;job.dispose();job.reject(error)}
 function schedule(){
  try{
   if(job.channel)job.channel.port2.postMessage(0)
   else job.timer=setTimeout(run,0)
  }catch(error){fail(error)}
 }
 function run(){
  if(pitJob!==job)return
  job.timer=null
  try{
   const until=performance.now()+4
   let step
   do{step=job.parts.next()}while(!step.done&&performance.now()<until)
   if(step.done){
    ;[pitTexture,rockTile]=step.value
    pitJob=null;job.dispose();job.resolve(true)
   }else schedule()
  }catch(error){fail(error)}
 }
 if(typeof MessageChannel==='function'){
  try{job.channel=new MessageChannel();job.channel.port1.onmessage=run}
  catch(error){job.channel=null}
 }
 schedule();return job.promise
}
export function cancelPitPreparation(){
 const job=pitJob
 if(!job)return false
 pitJob=null;job.dispose();job.parts.return()
 job.reject(new DOMException('Preparation cancelled','AbortError'));return true
}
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
  const i=floor(7+age*22),r=o.r*(.64+age*1.18)
  const [x,y]=point(o,42+age*320)
  c.save();c.translate(x+age*140+cos(4*j)*r*.41,y+sin(4*j)*r*.44)
  c.globalAlpha=.63*(1-age);c.rotate(o.a+j+age*.64)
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
 if(colActive(s)){space(v,s);colPaint(v,s,obj,visible);return}
 const m=s.mission,t=s.t,g=v.sky,c=v.c,l=v.lens,z=l.scale,b=m.boss,e=t-m.since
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
  if(l.y< -4200){g.fillStyle='#353632';g.fillRect(-8800,-12500,17600,12300)}
  g.drawImage(pitTexture,-2400,pit.y-2400,4800,4800)
  obj('mast',rim,115)
  if(m.phase==='ferry'||m.phase==='railway'){
   for(let j=0;j<=60;j++){
    const f=j/60,x=-2050+3930*f,y=-5110-1040*sin(f*PI)+225*sin(f*PI*3)
    if(j%6===0&&visible({x,y}))obj('relay',{x,y},29,23)
    light(g,x,y,23,'#70fffa',.75)
   }
  }
  if(m.phase==='regulator'){
   g.save();g.translate(0,pit.y);g.scale(1,.66)
   ring(g,0,0,1370,'#1e181a',36)
   for(let r of [1364,1376])ring(g,0,0,r,'#f4af62',3.3)
   g.restore()
   const u=(t-m.since)*.197
   obj('winch:0',m.goal,92,18,Math.atan2(1370*sin(u),905*cos(u)))
   for(let j=1;j<=6;j++)light(g,1370*cos(u+.022*j),pit.y+905*sin(u+.022*j),23,'#79ffff',.97-j*.11)
  }
  engines.forEach((a,i)=>{
   const u=2.3*i+t*.19,k=i===0?215:i===1?257:232
   const alive=i>=m.n
   if(alive){
    for(let n of [-1,0,1])line(g,a.x+n*12,a.y,pit.x+n*12,pit.y,n?'#211d1c':'#d78336',n?11:8)
    for(let n=0;n<12;n++){
     const f=(t*.33+n/12)%1
     light(g,a.x*f,pit.y*(1-f)+a.y*f,32,'#ff922d',.87)
    }
   }
   if(!visible(a,540))return
   if(!alive){obj('wreck',a,177);return}
   obj('excavator:'+i,a,k)
   obj('winch:'+i,a,k*1.4,87,u)
   if(m.phase!=='machine'||m.n!==i||m.contact===0)obj('auger:'+i,{x:a.x-1.51*k*sin(u),y:a.y+1.51*k*cos(u)},k*.47,77,-t*1.22,u*.14,i===2?.14:.88)
   if(i===2)obj('auger:2',a,125,133,t*.73)
   if(i===1)obj('mast',a,154,91)
   if(m.field&&m.n===i)dome(v,s,a,point)
  })
 }
 for(const a of m.stone)if(!a.down&&visible(a)){
  if(!m.orbit)disk(g,a.x+9,a.y+18,a.r,'#100d10a6')
  obj('rock:'+floor(a.r%5)+((v.eco||v.render.cpu)&&a.r*z<38?':1':':2'),a,a.r,m.orbit?32:1,a.x+(m.orbit?t*.07:0),m.orbit?t*.04:0)
 }
 for(const o of m.holes)if(visible(o,530)){
  const age=t-o.t,r=o.r*min(1,.24+age*1.87)
  if(!m.orbit){
   for(const [k,col] of [[1.14,'#291c19b0'],[1,'#8e5434'],[.91,'#352623'],[.75,'#160f13'],[.59,'#080a0f']]){
    edge(g,o.x,o.y,r*k,31,o.a,.086);g.fillStyle=col;g.fill()
   }
   if(age<7)light(g,o.x,o.y,r*1.81,'#ff5612',.8*sat(1-age/7))
  }
  if(age<7.2)smoke(v,o,age,point)
 }
 if(!m.orbit&&l.y<-3000){
  g.save();g.globalCompositeOperation='overlay'
  const tile=rockTile,w=v.eco?768:530
  const rr=s.viewRange+180
  g.globalAlpha=.87
  for(let x=floor((l.x-rr)/w)*w;x<l.x+rr;x+=w)
   for(let y=floor((l.y-rr)/w)*w;y<min(-3380,l.y+rr);y+=w)g.drawImage(tile,x,y,w+.31,w+.31)
  g.restore()
 }
 if(b&&visible(b,610)){
  const rise=m.phase==='rise'?sat((e-2)/8):m.phase==='sink'?sat(1-e/6):1
  const h=rise*92-54,u=b.dir||e*.25
  const id=m.orbit?3:0
  if(!m.orbit)disk(g,b.x,b.y,max(35,300*rise),'#120e0f9f')
  if(rise>0){
   obj('borer:'+id,b,255*rise,h,u,0,m.phase==='sink'?e*.16:0)
   obj('auger:'+id,b,83*rise,h+121*rise,-t*.86)
   for(let j=0;j<3;j++){
    const w=u+j*T/3+PI/2
    const a={x:b.x-sin(w)*246*rise,y:b.y+cos(w)*246*rise}
    obj('auger:'+id,a,61*rise,h+45,w+t*1.6,.41)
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
   light(g,a.x,a.y,a.r*1.35,color,.35+.29*k)
   for(let j=0;j<6;j++){
    const u=j*PI/3
    ring(g,a.x,a.y,a.r,color,3/z,.102,u)
    const r=a.r*(1-k)
    line(g,a.x+cos(u)*r,a.y+sin(u)*r,a.x+cos(u)*(r+14),a.y+sin(u)*(r+14),color,2/z)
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
