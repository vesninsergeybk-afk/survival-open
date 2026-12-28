import {TAU,clamp,distance,objectives,color} from './flight.mjs'
const art={}
const sources={hero:'ship_04',hero2:'ship_07',boss:'boss-capital-dreadnought',base:'station-atlas',rock:'asteroid-realistic',gold:'asteroid-ore',sky:'sky',fleet:'fleet',a:'nebula-a',b:'nebula-b'}
const loading=Promise.all(Object.entries(sources).map(async([key,name])=>{
 const i=new Image();i.src='art/'+name+'.webp';await i.decode();art[key]=i
}))
// Handle an early decoder error even when the pilot is still in the menu.
export const ready=loading.then(()=>true,()=>false)
const tile=(w,h=w)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a}
const glowCache={}
function light(c,x,y,r,tint,alpha=.5){
 if(!glowCache[tint]){
   const b=tile(128),ctx=b.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,tint);g.addColorStop(.33,tint+'77');g.addColorStop(1,tint+'00')
   ctx.fillStyle=g;ctx.fillRect(0,0,128,128);glowCache[tint]=b
 }
 c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='lighter';c.drawImage(glowCache[tint],x-r,y-r,r*2,r*2);c.restore()
}
const glowSprite=(i,col)=>{const a=tile(700,350),c=a.getContext('2d');c.drawImage(i,0,0,700,350);c.globalCompositeOperation='source-in';c.fillStyle=col;c.fillRect(0,0,700,350);return a}
const rects={dart:[4,8,389,351],ram:[4,8,389,351],gun:[408,4,383,355],ark:[4,362,394,435],gate:[400,363,400,434]}
const {ice,fire,mint,gold,violet}=color
export class View{
 constructor(canvas){
  this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false})
  this.stars=Array.from({length:220},(_,j)=>[Math.random(),Math.random(),.06+(j%5)*.064,Math.random()*1.25])
  this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  this.resize();this.reset()
 }
 reset(){this.fx=[];this.shake=0;this.red=0;this.tip=null;this.last=null;this.trail=[];this.bakeId=-1}
 resize(){
   this.w=innerWidth;this.h=innerHeight;this.dpr=Math.min(devicePixelRatio||1,1.65,Math.sqrt((this.eco?710000:2450000)/(this.w*this.h)))
   this.canvas.width=Math.round(this.w*this.dpr);this.canvas.height=Math.round(this.h*this.dpr)
   this.z=clamp(Math.min(this.h/735,this.w/(this.w<600?660:940)),.49,1.45)
   this.bakeId=-1
 }
 project(x,y){return {x:this.cx+(x-this.w/2)/this.z,y:this.cy+(y-this.h/2)/this.z}}
 bake(s){
   this.bakeId=s.stage;const w=this.canvas.width,h=this.canvas.height
   let sky=tile(w,h),c=sky.getContext('2d'),k=Math.max(w/1672,h/941)
   c.drawImage(art.sky,(w-1672*k)/2,(h-941*k)/2,1672*k,941*k)
   c.fillStyle=['#090e2042',s.route==='jam'?'#500e222e':'#06526531','#32134440'][s.stage];c.fillRect(0,0,w,h)
   c.globalCompositeOperation='screen';c.globalAlpha=.35
   const smoke=glowSprite(s.stage===1?art.b:art.a,['#6861df',s.route==='jam'?'#e26f43':'#2299c7','#c9619b'][s.stage])
   c.save();c.translate(w*.57,h*.41);c.rotate(-.43);c.drawImage(smoke,-w*.75,-h*.5,w*1.53,h*1.01);c.restore()
   this.bg=sky
 }
 line(x,y,b,d,col,w=1){
   let c=this.c;c.beginPath();c.moveTo(x,y);c.lineTo(b,d);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 ring(x,y,r,col,w=1,v=1,ofs=-Math.PI/2){
   let c=this.c;c.beginPath();c.arc(x,y,r,ofs,ofs+TAU*v);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 disk(x,y,r,col){const c=this.c;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 label(x,y,t,col='#fff',size=13){
   const c=this.c;c.save();c.textAlign='center';c.shadowColor='#03040b';c.shadowBlur=5;c.fillStyle=col
   c.font='700 '+size+'px Inter, sans-serif';c.fillText(t,x,y);c.restore()
 }
 fleet(type,x,y,side,a=0){
   const c=this.c,box=rects[type];c.save();c.translate(x,y);c.rotate(a)
   c.drawImage(art.fleet,...box,-side/2,-side/2,side,side);c.restore()
 }
 add(e){
   if(['note','shot','warn','beam'].includes(e.type))return
   if(e.type==='hurt')this.red=.3
   if(['hurt','boom','pulse'].includes(e.type))this.shake=e.count>35?10:4
   if(['pulse','boom','gate','heal','dash','hurt'].includes(e.type)){
     this.fx.push({...e,r:e.type==='pulse'?292:e.type==='gate'?166:e.count>35?174:e.type==='heal'?41:63,life:1,wave:true})
   }
   for(let j=0;j<(this.reduce?1:e.count)&&this.fx.length<235;j++){
     let a=Math.random()*TAU,v=(.25+Math.random())*(e.type==='boom'?205:95)
     this.fx.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,col:e.col,life:.2+Math.random()*.77})
   }
 }
 gate(s){
   const c=this.c,t=s.t,x=s.home.x,y=s.home.y,open=!!s.exit,r=s.stage===2?160:110,col=open?mint:gold
   light(c,x,y,r*1.65,col,open?.52:.16)
   this.disk(x,y,r*.54,open?'#153b4d':'#060d20af')
   if(open){
     light(c,x,y,r*.67,ice,.87)
     for(let i=0;i<7;i++)this.ring(x,y,r*(.53-i*.068),i%2?'#b8fffb':'#77eeff99',2,.57,t*2+i*1.7)
   }
   this.fleet('gate',x,y,r*2,t*.055)
   for(let j=0;j<4;j++){let a=t*.055+j*TAU/4
     light(c,x+Math.cos(a)*r*.85,y+Math.sin(a)*r*.85,34,col,.76)
   }
   if(!open)this.label(x,y+5,'БЛОКАДА','#ffd5a1',13/this.z)
 }
 enemy(a,s){
   let c=this.c,boss=a.type==='boss',body=a.type==='relay'||a.type==='node',r=a.r
   c.save();c.translate(a.x,a.y)
   light(c,0,0,r*2.35,a.stun>0?ice:fire,.25)
   if(a.lock>0||a.beam>0){
     let len=boss?990:326
     c.save();c.rotate(a.dir)
     if(a.beam>0){
       this.line(0,0,len,0,'#ff314558',52);this.line(0,0,len,0,'#ff304b',25);this.line(0,0,len,0,'#fff5cd',11)
     }else{
       c.fillStyle='#ff41582c';c.fillRect(0,-14,len,28)
       c.setLineDash([11,7]);this.line(0,0,len,0,'#ff8b89',2);c.setLineDash([])
       for(let i of [-1,1])this.line(0,i*14,len,i*14,'#ff5e65a8',1.3)
     }
     c.restore()
   }
   if(body){
     const u=r*2.9
     c.save();c.rotate(s.t*.2)
     c.drawImage(art.base,a.type==='node'?160:320,0,160,160,-u/2,-u/2,u,u)
     c.restore()
     this.ring(0,0,r*.45,fire,4);this.disk(0,0,r*.27,'#fff2e4');light(c,0,0,39,fire,.8)
   }else if(boss){
     c.save();c.rotate(a.dir+Math.PI/2)
     c.drawImage(art.boss,-72,-108,144,216)
     light(c,0,-12,30,fire,.85);light(c,0,82,45,fire,.62);c.restore()
     if(s.shielded){this.disk(0,0,106,'#a995ff1d');this.ring(0,0,106,'#c7abff',2.5)}
   }else{
     const width=Math.max(r*2.6,26/this.z)
     this.fleet(a.type,0,0,width,a.dir+Math.PI/2)
     if(!a.anchor){
       const tx=-Math.cos(a.dir)*width*.36,ty=-Math.sin(a.dir)*width*.36
       light(c,tx,ty,13/this.z,fire,.84)
       this.disk(tx,ty,2/this.z,'#ffb497')
     }
     if(a.type==='ram')this.ring(0,0,r*1.3,'#ff8531',2,.55,s.t*3)
     if(a.anchor)this.ring(0,0,r*1.3,violet,2.4)
   }
   if(a.flash>0)light(c,0,0,1.82*r,'#fff1c1',.88)
   if(a.stun>0)this.ring(0,0,r*1.5,ice,2,.75,s.t*6)
   if((a.hp<a.max||body||a.anchor)&&!boss){
     let w=Math.max(26,1.55*r)
     c.fillStyle='#331222';c.fillRect(-w/2,r+12,w,4);c.fillStyle=fire;c.fillRect(-w/2,r+12,w*a.hp/a.max,4)
   }
   c.restore()
 }
 player(s,dt){
   const c=this.c,p=s.p,spd=Math.min(1,Math.hypot(p.vx,p.vy)/235)
   if(p.dash)this.trail.push({x:p.x,y:p.y,dir:p.dir,life:.32})
   for(const a of this.trail){
     a.life-=dt;c.save();c.globalAlpha=Math.max(0,a.life*1.65);light(c,a.x,a.y,35,ice,.85);c.restore()
   }
   this.trail=this.trail.filter(a=>a.life>0)
   c.save();c.translate(p.x,p.y);c.rotate(p.dir+Math.PI/2)
   let h=58
   const beam=20+spd*29+(p.dash?66:0)
   const g=c.createLinearGradient(0,13,0,beam+17);g.addColorStop(0,'#ffffff');g.addColorStop(.29,'#80edff');g.addColorStop(1,'#30a3ff00')
   c.fillStyle=g;c.beginPath();c.moveTo(-7,15);c.lineTo(0,beam+18);c.lineTo(7,15);c.fill()
   light(c,0,25,26,ice,.65)
   c.drawImage(s.kit===0?art.hero2:art.hero,-h*(s.kit===0?.85:.78),-h/2,h*512/298,h)
   c.restore()
   if(p.shield>0){this.ring(p.x,p.y,36,'#77e7ff59',1.25);this.ring(p.x,p.y,36,ice,2.2,.46*p.shield/45,Math.PI*.27)}
   if(p.inv>0){this.disk(p.x,p.y,37,'#89e9ff25');this.ring(p.x,p.y,38,ice,2.5)}
   for(let a of s.friends){
     c.save();c.translate(a.x,a.y);c.rotate(a.dir+Math.PI/2)
     c.drawImage(art.hero,-16,-11,36,22);c.restore();light(c,a.x,a.y,16,mint,.45)
   }
 }
 marker(s,o){
   let c=this.c,w=this.w,h=this.h,dx=(o.x-this.cx)*this.z,dy=(o.y-this.cy)*this.z
   const upper=Math.min(h*.33,h<520?82:w<=650?163:115),lower=Math.min(h*.31,h<500?87:125)
   const scale=Math.min(1,(w*.5-71)/(Math.abs(dx)||1),(h*.5-(dy<0?upper:lower))/(Math.abs(dy)||1))
   let x=w/2+dx*scale,y=h/2+dy*scale,ang=Math.atan2(dy,dx)
   c.save();c.translate(x,y)
   if(scale<1){
     c.save();c.rotate(ang);c.fillStyle=o.color;c.beginPath();c.moveTo(15,0);c.lineTo(-5,-8);c.lineTo(0,0);c.lineTo(-5,8);c.fill();c.restore()
     this.label(0,24,o.label+' '+Math.round(distance(s.p,o)),o.color,12)
   }else{
     let r=(s.exit?111:o.type==='boss'?112:(o.r||42)+19)*this.z
     let yoff=-r-12
     if(y+yoff<upper-30)yoff=r+29
     this.label(0,yoff,o.label.toUpperCase(),o.color,12)
     for(let j=0;j<4;j++)this.ring(0,0,r,o.color,2,.046,j*TAU/4-.143)
   }
   c.restore()
 }
 draw(s,dt){
   if(!this.eco&&dt>0){
     this.slowFrames=dt>.044?(this.slowFrames||0)+1:Math.max(0,(this.slowFrames||0)-1)
     if(this.slowFrames>=15){this.eco=true;this.resize()}
   }
   let c=this.c,p=s.p,z=this.z,w=this.w,h=this.h
   if(this.bakeId!==s.stage)this.bake(s)
   const shift=this.reduce?0:this.shake
   const mx=clamp(p.vx*.12,-43,43),my=clamp(p.vy*.12,-43,43)
   this.cx=(this.last===s?this.cx+(p.x+mx-this.cx)*Math.min(1,dt*8):p.x)+shift*(Math.random()-.5)
   this.cy=(this.last===s?this.cy+(p.y+my-this.cy)*Math.min(1,dt*8):p.y)+shift*(Math.random()-.5)
   this.last=s;this.shake=Math.max(0,this.shake-dt*27);this.red=Math.max(0,this.red-dt)
   c.setTransform(1,0,0,1,0,0);c.drawImage(this.bg,0,0)
   c.setTransform(this.dpr,0,0,this.dpr,0,0)
   c.fillStyle='#e2efffac'
   for(let [x,y,v,r] of this.stars){
     c.fillRect(((x*w-this.cx*v)%w+w)%w,((y*h-this.cy*v)%h+h)%h,r+.4,r+.4)
   }
   c.save();c.translate(w/2-this.cx*z,h/2-this.cy*z);c.scale(z,z)
   const visible=(o,extra=120)=>Math.abs(o.x-this.cx)<w/(2*z)+extra&&Math.abs(o.y-this.cy)<h/(2*z)+extra
   c.setLineDash([6,14]);c.strokeStyle='#ffac6377';c.lineWidth=2;c.strokeRect(-s.wx-20,-s.wy-20,s.wx*2+40,s.wy*2+40);c.setLineDash([])
   if(visible(s.home,240))this.gate(s)
   if(!s.exit&&s.stage!==2){
     for(let a of objectives(s))if(!s.ark){
       c.setLineDash([6,13]);this.line(s.home.x,s.home.y,a.x,a.y,'#ff88614a',1.6);c.setLineDash([])
     }
   }
   for(const o of s.rocks)if(visible(o)){
     let r=o.r*1.22
     c.save();c.translate(o.x,o.y);c.rotate(o.a+s.t*o.spin)
     if(o.gold)light(c,0,0,r*1.48,gold,.3)
     c.drawImage(o.gold?art.gold:art.rock,o.idx%6*85,Math.floor(o.idx/6)*100,85,100,-r,-r,r*2,r*2)
     c.restore()
   }
   if(s.ark){
     let a=s.ark
     this.disk(a.x,a.y,182,'#34efbe10');this.ring(a.x,a.y,182,'#86ffd293',2)
     this.ring(a.x,a.y,182,mint,5,a.repair)
     if(distance(a,p)<182)this.line(p.x,p.y,a.x,a.y,'#8effd599',3)
     this.fleet('ark',a.x,a.y,100)
   }
   if(s.ally){let a=s.ally;this.fleet('ark',a.x,a.y,66,(a.dir||0)+Math.PI/2);this.ring(a.x,a.y,37,'#83ffca6e',1.7)
     if(a.heal>5.6)this.line(p.x,p.y,a.x,a.y,mint,2)}
   for(let o of s.drops){
     light(c,o.x,o.y,24,gold,.55);c.save();c.translate(o.x,o.y);c.rotate(s.t*2);c.fillStyle=gold;c.fillRect(-5,-5,10,10);c.restore()
   }
   if(s.shielded){
     let b=s.ships.find(a=>a.type==='boss')
     for(let a of s.ships)if(a.anchor)this.line(b.x,b.y,a.x,a.y,'#bd93ffab',3.3)
   }
   for(let a of s.ships)if(visible(a,a.lock||a.beam?1000:145))this.enemy(a,s)
   for(let o of s.shots)if(visible(o)){
     let col=o.friendly?(o.kind==='ally'?mint:ice):fire,len=o.friendly?24:12
     const x=o.x-Math.cos(o.dir)*len,y=o.y-Math.sin(o.dir)*len
     this.line(x,y,o.x,o.y,col,o.friendly?4:6);if(!this.eco)light(c,o.x,o.y,17,col,.8)
     this.line(x,y,o.x,o.y,'#fff7dd',2)
     if(!o.friendly)this.disk(o.x,o.y,4,'#ffdfb4')
   }
   this.player(s,dt)
   for(let e of this.fx){
     c.globalAlpha=e.life
     if(e.wave){
       this.ring(e.x,e.y,e.r*(1-e.life**3),e.col,e.life*5)
       light(c,e.x,e.y,e.r*.86,e.col,.6)
       e.life-=dt*1.9
     }else{
       e.x+=e.vx*dt;e.y+=e.vy*dt;e.life-=dt*1.48
       this.line(e.x,e.y,e.x-e.vx*.046,e.y-e.vy*.046,e.col,2.7)
     }
   }
   this.fx=this.fx.filter(o=>o.life>0);c.globalAlpha=1;c.restore()
   if(this.red>.03){c.strokeStyle='rgba(255,60,67,'+this.red+')';c.lineWidth=18;c.strokeRect(0,0,w,h)}
   for(const o of objectives(s))this.marker(s,o)
   if(this.tip){
     let t=this.tip;this.ring(w/2+(t.x-this.cx)*z,h/2+(t.y-this.cy)*z,10,ice,1.4)
   }
 }
}
