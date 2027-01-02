import {paintRift} from './ravine.mjs'
import {light,ring,line,disk} from "./view.mjs"
import {CY,sections,goal,canyon,beacons} from './colossus.mjs';
const catalog=sections(null).concat(canyon);
const extent=b=>Math.max(b.w,b.d,b.h)*.67;
// Generated once through yard.geometry and keyed exactly like the stock assets.
// Same dimensions drive the broad phase; panels add only markings, not unseen solids.
export function buildColossus(h,type,i){
 if(type!=='col-hull')return null;
 const b=catalog[i];if(!b)return null;
 const a=extent(b),w=b.w/a,d=b.d/a,height=b.h/a;
 const panel=b.kind==='panel',iron=panel?0x926249:0x354956,cap=panel?0xd39b69:0x536d78;
 h.box(0,0,0,w,d,height,iron,0,.99)
 for(let j=0;j<3;j++)h.box(0,0,height*(.18+.26*j),w*1.04,d*1.04,.012,j===1?0x907952:0x162632)
 const n=Math.max(1,Math.ceil(Math.max(b.w,b.d)/148)),long=w>d;
 for(let j=0;j<n;j++){
  const t=(j+.5)/n-.5;
  h.box(long?t*w:0,long?0:t*d,height-.012,w*(long?.94/n:.92),d*(long?.92:.94/n),.012,cap,0,.94);
  const X=long?t*w:0,Y=long?0:t*d
  h.box(X,Y,height,w*(long?.81/n:.69),d*(long?.69:.81/n),.009,0x243542,0,.87)
  for(let k=-2;k<=2;k++){
   h.box(X+(long?k*w*.133/n:0),Y+(long?0:k*d*.133/n),height+.009,w*(long?.092/n:.48),d*(long?.48:.092/n),.005,k===0?0xc1ac81:0x546674,0,.85)
  }
  if(j%2===0||panel)h.box(long?t*w:0,long?0:t*d,height+.015,w*(long?.35/n:.10),d*(long?.10:.35/n),.002,panel?0xffbd73:0x86afa9,1);
 }
 return h.data
}
export function paint(v,s,obj,visible,point,beam){
 const c=s.colossus,g=v.sky,l=v.lens,cy=CY,p=s.p;
 g.save();g.translate(l.v*p.z*l.d/l.c,l.u*p.z*l.d/l.c);
 const t=s.t,ctx=v.c,z=l.scale
 if(c.visitId&&visible({x:0,y:cy+1800},1720))paintRift(g,cy,t,v.eco)
 for(const q of c.cuts||[]){
  if(!visible(q,360))continue
  g.save();g.translate(q.x,q.y)
  if(q.id==='pier')g.rotate(Math.PI*.5)
  for(let i=0;i<21;i++){
   const x=116*Math.sin(i*42.91),y=74*Math.cos(i*8.46)
   line(g,x,y,x+12*Math.sin(i),y+18,'#211821a9',3+i%4)
   if(t-q.t<4)light(g,x,y,45,'#ff6218',.59*(1-(t-q.t)/4))
  }
  g.restore()
 }
 for(const [i,a] of (c.debris||[]).entries()){
  if(!visible(a,240))continue
  light(g,a.x,a.y,a.r*1.6,'#0e0716',.81)
  obj('rock:'+i%5+':1',a,a.r,a.z,a.spin,a.roll,0,0,[1.34,.83,.62])
 }
 if(c.ark){
  const a=c.ark
  obj('relay',a,49,41,t*.47)
  light(ctx,...point(a,42),86,a.down?'#ff3e1a':'#5affdf',.84)
  if(!a.arrived)beam(a,a.path[a.i],'#6bffe55a',2)
  if(Math.hypot(s.p.x-a.x,s.p.y-a.y)<315)beam(a,s.p,'#77f8ff70',1.8)
 }
 for(const [x,y,key] of [[742,1680,'bypass'],[-787,832,'cache']]){
  const o={x,y:cy+y}
  if(visible(o,130)){obj('choir:3',o,46,16,t*.31);if(!c[key])light(ctx,...point(o,42),92,'#63ffeb',.85)}
 }
 for(const a of s.ships)if(a.ancient&&a.hp>0&&visible(a,640)){
  obj(a.ancient===4?'watcher:0':a.ancient===3?'iris:1':a.ancient===1?'auger:3':'borer:3',a,49,32,t*(a.stun>t?0:.42))
  const [x,y]=point(a,68)
  light(ctx,x,y,50,a.jammed>t?'#53ffe1':'#ff5513',.69)
  line(ctx,x-33,y-50,x+33,y-50,'#121820',6/z);line(ctx,x-33,y-50,x-33+66*a.hp/a.max,y-50,'#ff815e',3/z)
  if(a.barrier>t&&!(a.jammed>t))for(let k=0;k<6;k++)ring(ctx,x,y,53,'#79daff',3/z,.122,t+k*1.047)
  if(a.paint){
   const q=a.paint,[u,w]=point(q,q.z)
   beam(a,q,'#ff796699',2)
   light(ctx,u,w,q.r,'#ff3913',.51)
   ring(ctx,u,w,q.r,'#ff6043',3/z);ring(ctx,u,w,q.r*Math.max(0,(q.until-t)/1.48),'#ffc180',2/z)
  }
 }
 if(c.slide&&t-c.slide.t<4){
  const k=t-c.slide.t,b=canyon.find(a=>a.id===c.slide.id)
  for(let i=0;i<32;i++){
   const o={x:b.x+b.w*(i/32-.5)+Math.cos(i)*k*44,y:b.y+Math.sin(i*12)*k*65}
   if(visible(o,100))obj('rock:'+i%4+':1',o,37+i%6*7,131+i%5*21-104*k*k,i+k*2,k*1.41)
  }
 }

 g.drawImage(interior(),-612,cy-904,1224,1610)
 for(let j=0;j<10;j++){
  const y=cy-795+j*147
  for(const side of [-1,1]){
   const o={x:side*513,y}
   if(!visible(o,170))continue
   obj('conduit:0',o,75,7)
   light(g,o.x,y,86,'#75edff',.36+.19*Math.sin(t+j))
   obj('iris:1',{x:side*485,y},27,16,j+t*.19)
  }
 }
 g.strokeStyle='#6b9a91';g.setLineDash([12,18]);g.beginPath();g.moveTo(170,cy+306);g.lineTo(387,cy+160);g.lineTo(387,cy-137);g.lineTo(152,cy-281);g.stroke();g.setLineDash([]);
 for(const [x,y,size,id] of [[-860,-646,460,2],[870,-613,381,3],[-928,396,372,5],[1090,440,419,1]]) {
  const o={x,y:cy+y};if(visible(o,size*2))obj('rock:'+id+':3',o,size,-75,id*.79,0,0,0,[.84,.85,.77]);
 }
 for(const b of sections(s)){
  if(b.kind==='cliff'){
   const along=b.w>b.d,size=Math.max(b.w,b.d),width=Math.min(b.w,b.d)
   const n=Math.max(1,Math.round(size/Math.min(160,width*1.13))),r=Math.max(30,size/(2*n))
   const depth=Math.max(1,Math.min(10,Math.round(width/(2*r*.14))))
   const height=Math.max(1,Math.round(b.h/(r*.22)))
   for(let j=0;j<n;j++){
    const f=(j+.5)/n-.5,o={x:b.x+(along?f*b.w:0),y:b.y+(along?0:f*b.d)}
    if(!visible(o,280))continue
    const [sx,sy]=l.screen(o.x,o.y,-p.z)
    const margin=(r*1.95+b.h*l.d*1.2)*z
    if(sx< -margin||sx>l.w+margin||sy< -margin||sy>l.h+margin)continue
    light(g,o.x+33,o.y+65,r*2.35,'#070618',.89)
    const id=(depth-1+(height-1)*10)*7+(j+b.id.length)%7
    obj('scarp:'+id+':'+(v.eco||v.render.cpu?0:1),o,r,0,along?0:Math.PI*.5)
    if(!b.id.startsWith('rift'))light(ctx,...point(o,b.h*.83),35,'#ff852b',.36)
   }
   continue
  }
  const r=extent(b);if(visible(b,r*2))obj('col-hull:'+catalog.indexOf(b),b,r,0);
 }
 // Dead frames beyond the explorable walls make the hull read as part of a larger vessel.
 for(let j=0;j<7;j++){
  for(const sign of [-1,1]){
   const o={x:sign*(710+40*Math.sin(j)),y:cy-802+j*213};
   if(visible(o,220))obj(j%3?'husk:0':'winch:0',o,j%3?107:82,-11,sign*(.41+j*.14),j%3?.18:0,0,0,[.63,.88,.92]);
  }
 }
 if(c.sealOpen){
  for(const sign of [-1,1]){
   const o={x:sign*115,y:cy};if(visible(o,104))obj('shard:1',o,14,9,sign*.67);
  }
 }
 for(const [key,x,y,r,z] of [['choir:3',-170,-440,41,9],['iris:1',220,-523,45,9],['pylon:0',-26,345,24,1]]){
  const o={x,y:cy+y};if(visible(o,r*2))obj(key,o,r,z,0);
 }
 if(c.stage==='trial')for(const [i,b] of beacons.entries()){
  obj('iris:1',b,58,27,i===c.index?t:0)
  light(ctx,...point(b,38),110,i===c.index?'#ffba51':'#7bfff2',i===c.index?.95:.29)
 }
 g.restore()
}
export function mapDeck(c,s){
 c.fillStyle='#0c1920';c.fillRect(0,0,608,608);
 c.save();c.translate(304,299);c.scale(.143,.143);c.translate(0,-CY-1030);
 c.fillStyle='#27383f';c.fillRect(-612,CY-904,1224,1610);
 for(const b of sections(s)){
  c.fillStyle=b.kind==='panel'?'#ffbb7a':'#779ba6';c.fillRect(b.x-b.w/2,b.y-b.d/2,b.w,b.d);
 }
 const ark=s.colossus.ark
 if(ark&&!ark.arrived){
  c.strokeStyle='#70efda';c.lineWidth=9;c.setLineDash([25,17]);c.beginPath();c.moveTo(ark.x,ark.y)
  for(const q of ark.path.slice(ark.i))c.lineTo(q.x,q.y)
  c.stroke();c.setLineDash([])
 }
 for(const [x,y,key] of [[742,1680,'bypass'],[-787,832,'cache']])if(!s.colossus[key]){
  c.beginPath();c.arc(x,CY+y,36,0,Math.PI*2);c.fillStyle='#92fff8';c.fill()
 }
 const g=goal(s);c.beginPath();c.arc(g.x,g.y,29,0,Math.PI*2);c.fillStyle='#ffd776';c.fill();
 c.translate(s.p.x,s.p.y);c.rotate(s.p.dir);c.beginPath();c.moveTo(32,0);c.lineTo(-18,17);c.lineTo(-11,0);c.lineTo(-18,-17);c.closePath();c.fillStyle='#77f1f3';c.fill();
 c.restore()
}


let deck
function interior(){
 if(deck)return deck
 const cv=deck=document.createElement('canvas');cv.width=1584;cv.height=2080
 const g=cv.getContext('2d');g.scale(1584/1224,2080/1610)
 g.fillStyle='#09141e';g.fillRect(0,0,1224,1610)
 for(let j=0;j<15;j++)for(let i=0;i<10;i++){
  const x=i*122+3,y=j*108+1
  const p=g.createLinearGradient(x,y,x+41,y+108)
  p.addColorStop(0,'#465760');p.addColorStop(.14,'#293943');p.addColorStop(.94,'#172a33');p.addColorStop(1,'#0c1824')
  g.fillStyle=p;g.fillRect(x,y,120,106)
  g.strokeStyle='#71898c47';g.lineWidth=1.5;g.strokeRect(x+4,y+4,112,97)
  g.fillStyle='#060e15a0'
  for(let z=0;z<7;z++)g.fillRect(x+11+z*6,y+11,4,10)
  g.fillRect(x+12,y+88,94,5)
  if((i*3+j)%7===0)light(g,x+21,y+96,99,'#050d18',.87)
 }
 for(let x of [141,610,1079])for(let sign of [-1,1]){
  const X=x+sign*16
  line(g,X,0,X,1610,'#0c1823',18)
  line(g,X,0,X,1610,'#56676b',9)
  line(g,X,0,X,1610,'#0d2430',6)
  for(let y=10;y<1600;y+=68){
   line(g,X,y,X,y+40,'#8ad6cb',2)
   light(g,X,y+20,48,'#38d3ec',.29)
  }
 }
 for(const [x,y,r] of [[442,464,212],[832,381,159],[612,1214,199],[368,719,101],[1019,266,77]]){
  light(g,x,y,r*1.21,'#041020',.98)
  disk(g,x,y,r*.79,'#06101bcc')
  for(let j=0;j<28;j++){
   const u=j*Math.PI/14
   ring(g,x,y,r*.81,j%4?'#597781':'#c3a265',14,.029,u)
   ring(g,x,y,r*.71,j%2?'#68cec0':'#6c838d',3,.023,u)
   line(g,x+r*.66*Math.cos(u),y+r*.66*Math.sin(u),x+r*.75*Math.cos(u),y+r*.75*Math.sin(u),'#917958',4)
  }
  light(g,x,y,r*.84,'#29afb4',.43)
 }
 for(let i=0;i<14000;i++){
  const x=612*(1+Math.sin(i*1.974)),y=805*(1+Math.sin(i*.687331))
  g.fillStyle=i%3?'#09121338':'#dbc89b1f';g.fillRect(x,y,1+i%5,1.3)
 }
 return deck
}
