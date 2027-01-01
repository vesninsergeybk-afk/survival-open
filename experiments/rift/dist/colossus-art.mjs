import {CY,sections,goal} from './colossus.mjs';
const catalog=sections(null);
const extent=b=>Math.max(b.w,b.d,b.h)*.67;
// Generated once through yard.geometry and keyed exactly like the stock assets.
// Same dimensions drive the broad phase; panels add only markings, not unseen solids.
export function buildColossus(h,type,i){
 if(type!=='col-hull')return null;
 const b=catalog[i];if(!b)return null;
 const a=extent(b),w=b.w/a,d=b.d/a,height=b.h/a;
 const panel=b.kind==='panel',iron=panel?0x926249:0x354956,cap=panel?0xd39b69:0x536d78;
 h.box(0,0,0,w,d,height,iron,0,.99);
 const n=Math.max(1,Math.ceil(Math.max(b.w,b.d)/148)),long=w>d;
 for(let j=0;j<n;j++){
  const t=(j+.5)/n-.5;
  h.box(long?t*w:0,long?0:t*d,height-.012,w*(long?.94/n:.92),d*(long?.92:.94/n),.012,cap,0,.94);
  if(j%2===0||panel)h.box(long?t*w:0,long?0:t*d,height,w*(long?.35/n:.10),d*(long?.10:.35/n),.002,panel?0xffbd73:0x86afa9,1);
 }
 return h.data
}
export function paint(v,s,obj,visible){
 const c=s.colossus,g=v.sky,l=v.lens,cy=CY,p=s.p;
 g.save();g.translate(l.v*p.z*l.d/l.c,l.u*p.z*l.d/l.c);
 // Ground is an intentionally abstract breached deck occupying only the explorable section.
 g.fillStyle='#28363c';g.fillRect(-612,cy-904,1224,1610);
 g.strokeStyle='#384b53';g.lineWidth=3;
 g.beginPath();for(let x=-520;x<=520;x+=104){g.moveTo(x,cy-850);g.lineTo(x,cy+652)}
 for(let y=-806;y<=645;y+=106){g.moveTo(-556,cy+y);g.lineTo(556,cy+y)}g.stroke();
 g.strokeStyle='#6b9a91';g.setLineDash([12,18]);g.beginPath();g.moveTo(170,cy+306);g.lineTo(387,cy+160);g.lineTo(387,cy-137);g.lineTo(152,cy-281);g.stroke();g.setLineDash([]);
 for(const [x,y,size,id] of [[-860,-646,460,2],[870,-613,381,3],[-928,396,372,5],[1090,440,419,1]]) {
  const o={x,y:cy+y};if(visible(o,size*2))obj('skerry:'+id,o,size,-75,id*.79,0,0,0,[.84,.85,.77]);
 }
 for(const b of sections(s)){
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
 g.restore()
}
export function mapDeck(c,s){
 c.fillStyle='#0c1920';c.fillRect(0,0,608,608);
 c.save();c.translate(304,299);c.scale(.34,.34);c.translate(0,-CY+98);
 c.fillStyle='#27383f';c.fillRect(-612,CY-904,1224,1610);
 for(const b of sections(s)){
  c.fillStyle=b.kind==='panel'?'#ffbb7a':'#779ba6';c.fillRect(b.x-b.w/2,b.y-b.d/2,b.w,b.d);
 }
 const g=goal(s);c.beginPath();c.arc(g.x,g.y,29,0,Math.PI*2);c.fillStyle='#ffd776';c.fill();
 c.translate(s.p.x,s.p.y);c.rotate(s.p.dir);c.beginPath();c.moveTo(32,0);c.lineTo(-18,17);c.lineTo(-11,0);c.lineTo(-18,-17);c.closePath();c.fillStyle='#77f1f3';c.fill();
 c.restore()
}

