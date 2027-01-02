import {texture} from './textures.mjs'
import {isShipyard,isCaravan,serviceGap,trialGap,frameSocket,lensPreview} from './chapter.mjs'
import {murmuration} from './murmuration.mjs'
import {weather,spray} from './squall.mjs'
import {landscape,combat} from './horizon.mjs'
import {TAU,clamp,distance,objectives,color,randomFor} from './flight.mjs'
import {Impact} from './impact.mjs'
import {Lens,Renderer} from './lens.mjs'
const {cos,sin,min,max,abs,PI}=Math
const {ice,fire,mint,gold,violet}=color
export {light,line,ring,disk,label,art}
const art={}
export const ready=Promise.all(['valley','sky','plume','asteroid-realistic','world0','world1','world2','nebula-a','nebula-b'].map(async name=>{
 art[name]=await texture(new Image(),'art/'+name+'.webp')
})).then(()=>true,()=>false)
const tile=(w,h=w)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a}
const glows={}
function light(c,x,y,r,tint,alpha=.5){
 if(!glows[tint]){
   const b=tile(128),ctx=b.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,tint);g.addColorStop(.28,tint+'70');g.addColorStop(1,tint+'00')
   ctx.fillStyle=g;ctx.fillRect(0,0,128,128);glows[tint]=b
 }
 c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='lighter';c.drawImage(glows[tint],x-r,y-r,r*2,r*2);c.restore()
}
const wrap=(v,m)=>(v%m+m)%m
function line(c,x,y,b,d,col,w=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(b,d);c.lineWidth=w;c.strokeStyle=col;c.stroke()
}
function ring(c,x,y,r,col,w=1,v=1,ofs=-PI/2){
 c.beginPath();c.arc(x,y,r,ofs,ofs+TAU*v);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function disk(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()}
function label(c,x,y,t,col='#fff',size=13){
 c.save();c.textAlign='center';c.shadowColor='#03040b';c.shadowBlur=5;c.fillStyle=col
 c.font='700 '+size+'px Inter, sans-serif';c.lineWidth=2.8;c.strokeStyle='#040817b5';c.strokeText(t,x,y);c.fillText(t,x,y);c.restore()
}
function horizon(id){
 const b=tile(1500,1000),c=b.getContext('2d')
 c.translate(750,500);c.rotate(-.27)
 function belts(front){
  const rnd=randomFor(322)
  c.save();c.scale(1,.217)
  for(let i=0;i<205;i++){
   let r=453+rnd()*280
   if((r>555&&r<583)||(r>666&&r<674))continue
   c.globalAlpha=(rnd()*.45+.09)*(r<555?.54:1)
   ring(c,0,0,r,i%6===0?'#ffe9c9':['#6d8bc5','#a99279','#75b7c6'][id],rnd()*3.8,.5,front?0:PI)
  }
  c.restore()
 }
 belts(false);c.rotate(.27)
 c.drawImage(art['world'+id],-396,-396,792,792)
 c.rotate(-.27);belts(true)
 return b
}
export class View{
 constructor(canvas){
  this.canvas=canvas;this.c=canvas.getContext('2d')
  this.back=tile(1);this.back.id='cosmos';canvas.before(this.back)
  this.sky=this.back.getContext('2d',{alpha:false})
  this.render=new Renderer(canvas);this.lens=new Lens()
  canvas.dataset.graphics=this.render.cpu?'canvas3d':'webgl'
  let r=randomFor(26)
  this.stars=Array.from({length:390},(_,j)=>[r(),r(),.035+(j%8)*.04,r()*1.34+.32])
  const beltRandom=randomFor(57)
  this.belt=Array.from({length:220},(_,j)=>{
   const u=beltRandom()*2-1
   return [u,(beltRandom()+beltRandom()-1)*.16,beltRandom(),j%30]
  })
  this.debris=Array.from({length:175},(_,j)=>[r(),r(),.16+.48*r(),j%30,2+r()**3*16])
  this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  this.reset();this.resize()
 }
 reset(){
  this.impact=new Impact(light,ring,disk)
  this.fx=[];this.shake=0;this.red=0;this.tip=null;this.trail=[];this.bakeId=-1
  this.roll=0;this.last=null;this.clean=false;this.cloud=null
 }
 resize(){
   this.w=innerWidth;this.h=innerHeight;this.dpr=min(devicePixelRatio||1,1.8,Math.sqrt((this.eco?780000:2440000)/(this.w*this.h)))
   for(let c of [this.canvas,this.render.canvas,this.back]){
    c.width=Math.round(this.w*this.dpr);c.height=Math.round(this.h*this.dpr)
   }
   if(this.render.cpu&&this.eco){
     // Only lower the depth buffer resolution. The HUD stays at full density.
     const k=min(this.dpr,Math.sqrt(295000/(this.w*this.h)))
     this.render.canvas.width=Math.round(this.w*k)
     this.render.canvas.height=Math.round(this.h*k)
   }
   this.bakeId=-1
 }
 project(x,y){return this.lens.world(x,y)}
 pick(s,x,y){
  let nearest=null,best=1
  for(let a of s.ships){
   let [u,v]=this.lens.screen(a.x,a.y),d=Math.hypot(u-x,v-y)/max(22,a.r*this.lens.scale*1.35)
   if(d<best){nearest=a;best=d}
  }
  return nearest
 }
 bake(id){
   this.bakeId=id;const w=this.back.width,h=this.back.height
   const sky=tile(w,h),c=sky.getContext('2d'),k=max(w/1672,h/941)
   c.drawImage(art.sky,(w-1672*k)/2,(h-941*k)/2,1672*k,941*k)
   c.fillStyle=['#090e2021','#480e2224','#04296228'][id];c.fillRect(0,0,w,h)
   const fog=tile(850,425),f=fog.getContext('2d')
   f.drawImage(art[id===1?'nebula-b':'nebula-a'],0,0,850,425)
   f.globalCompositeOperation='source-in';f.fillStyle=['#7854cc','#da6038','#2582ae'][id];f.fillRect(0,0,850,425)
   c.globalCompositeOperation='screen';c.globalAlpha=.44;c.translate(w*.44,h*.48);c.rotate(-.53);c.drawImage(fog,-w*.82,-h*.6,w*1.6,h*1.2)
   this.bg=sky
   if(!this.worlds)this.worlds=[]
   if(!this.worlds[id])this.worlds[id]=horizon(id)
   this.oldPlanet=this.planet;this.blend=0;this.planet=this.worlds[id]
 }
 background(s){
  const c=this.sky,l=this.lens,w=this.w,h=this.h,sh=min(w,h),z=l.scale
  if(s.land)return
  const world=s.chapter?.skin??(s.roam?Math.floor(s.discoveries%3):s.stage===1&&s.route==='rescue'?2:s.stage)
  if(this.bakeId!==world)this.bake(world)
  c.setTransform(this.dpr,0,0,this.dpr,0,0);c.drawImage(this.bg,0,0,w,h)
  const x=l.x*l.u-l.y*l.v,y=l.y*l.u+l.x*l.v
  const tx=x+sin(l.yaw)*540,ty=y+(1-cos(l.yaw))*230
  for(let i=0;i<this.stars.length;i+=this.eco?2:1){
   const [a,b,v,r]=this.stars[i]
   let u=wrap(a*w-tx*v,w),j=wrap(b*h-ty*v,h)
   if(s.p.dash&&!this.reduce)line(c,u,j,u-(s.p.vx*l.u-s.p.vy*l.v)*v*.56,j-(s.p.vx*l.v+s.p.vy*l.u)*v*.56,'#72cef999',r)
   else {c.fillStyle=v>.27?'#dcf6ffba':'#adc6fc7a';c.fillRect(u,j,r,r)}
  }
  let px=w*(s.stage===1?.26:.79)-tx*.085,py=h*.235-ty*.074
  const k=sh*(s.roam?.00102:.00076)*(.85+.16*Math.sqrt(l.zoom))
  c.save()
  if(this.oldPlanet&&this.blend<1){
   c.globalAlpha=1-this.blend
   c.drawImage(this.oldPlanet,px-k*750,py-k*500,k*1500,k*1000)
   c.globalAlpha=this.blend
  }else c.globalAlpha=s.roam?.98:.78
  c.drawImage(this.planet,px-k*750,py-k*500,k*1500,k*1000)
  c.restore()
  light(c,px-k*257,py-k*252,125*k,'#ffd3a4',.59)
  c.fillStyle=s.roam?'#0105160c':'#01061635';c.fillRect(0,0,w,h)
  // Distant fragments follow a curved orbit below the fight. Never draw them as targets.
  const wide=clamp((1.45-l.zoom)/1.18,0,1)
  if(wide>0){
   c.save()
   c.translate(w*.50-tx*.046,h*.60-ty*.043)
   c.rotate(-.29+.12*sin(l.yaw))
   for(let i=0;i<this.belt.length;i+=this.eco?2:1){
     let [u,b,depth,index]=this.belt[i]
     u=wrap(u+s.t*.013*(.6+depth)-tx*.00013*depth+1,2)-1
     const size=(1.1+depth**3*16)*(.5+wide*.7)
     const xx=u*w*.89,yy=(b-.34*u*u)*h-ty*.063*depth
     c.globalAlpha=wide*(.13+depth*.34)
     c.drawImage(art['asteroid-realistic'],index%6*85,Math.floor(index/6)*100,85,100,xx,yy,size,size*.94)
   }
   c.restore()
  }
  // Dust is behind the combat layer, never a collision target.
  for(let n=0;n<this.debris.length;n+=this.eco?3:1){
   let [a,b,v,i,r]=this.debris[n]
   let xx=wrap(a*(w+100)-tx*v+s.t*17*v,w+100)-50
   let yy=wrap(b*(h+100)-ty*v+s.t*6*v,h+100)-50
   let width=r*min(1.7,.64+.35*Math.sqrt(z))
   c.globalAlpha=.06+v*.35;c.drawImage(art['asteroid-realistic'],i%6*85,Math.floor(i/6)*100,85,100,xx,yy,width,width)
  }
  c.globalAlpha=1
 }
 plane(c){
  let l=this.lens,k=l.scale*this.dpr
  let [x,y]=l.screen(0,0)
  c.setTransform(l.u*k,l.v*k*l.c,-l.v*k,l.u*k*l.c,x*this.dpr,y*this.dpr)
 }
 add(e){
   if(['note','shot','warn','beam','thunder'].includes(e.type))return
   this.impact.add(e,this.reduce,this.eco)
   if(e.type==='rail'){this.shake=max(this.shake,e.q*7);return}
   if(e.type==='boom'||e.type==='rupture'||e.type==='nova'){
      this.shake=max(this.shake,e.count>35?12:5);return
   }
   if(e.type==='arc'){this.fx.push({...e,arc:true,life:1});return}
   if(e.type==='hurt')this.red=.3
   if(['hurt','pulse','parry'].includes(e.type))this.shake=max(this.shake,e.type==='pulse'?6:4)
   if(['pulse','boom','gate','heal','dash','hurt'].includes(e.type)){
     this.fx.push({...e,r:e.type==='pulse'?292:e.type==='gate'?166:e.count>35?174:e.type==='heal'?41:63,life:1,wave:true})
   }
   for(let j=0;j<(this.reduce?1:e.count)&&this.fx.length<285;j++){
     let a=Math.random()*TAU,v=(.25+Math.random())*(e.type==='boom'?205:95)
     this.fx.push({x:e.x,y:e.y,vx:cos(a)*v,vy:sin(a)*v,col:e.type==='boom'?['#fffbd9','#ffb549','#ff6834'][j%3]:e.col,life:.2+Math.random()*.77})
   }
 }
 marker(s,o){
   let c=this.c,w=this.w,h=this.h,[sx,sy]=this.lens.screen(o.x,o.y),dx=sx-w/2,dy=sy-h/2
   const upper=min(h*.33,h<520?82:w<=650?163:115),lower=min(h*.31,h<500?95:w<700?188:160)
   const cap=s.delta?min(w*.26,dx>0?159:143):dx>0&&abs(dy)<103?99:67
   const scale=min(1,(w*.5-cap)/(abs(dx)||1),(h*.5-(dy<0?upper:lower))/(abs(dy)||1))
   let x=w/2+dx*scale,y=h/2+dy*scale,ang=Math.atan2(dy,dx)
   this.markers.push({x,y,o});c.save();c.translate(x,y)
   if(scale<1){
     c.save();c.rotate(ang);c.fillStyle=o.color;c.beginPath();c.moveTo(12,0);c.lineTo(-5,-7);c.lineTo(0,0);c.lineTo(-5,7);c.fill();c.restore()
     const offset=s.delta?clamp(x,w*.27,w*.73)-x:0
     label(c,offset,23,(o.label==='Ретранслятор'?'Антенна':o.label)+' '+Math.round(o.metres??distance(s.p,o))+(o.metres!=null?' м':''),o.color,12)
   }else{
     let r=clamp((s.exit?111:o.type==='boss'?106:(o.r||42)+19)*this.lens.scale,14,min(h,w)*.27)
     let yoff=-r-12
     if(y+yoff<upper-30)yoff=r+29
     label(c,s.delta?clamp(x,w*.25,w*.75)-x:0,yoff,o.label.toUpperCase(),o.color,12)
     for(let j=0;j<4;j++)ring(c,0,0,r,o.color,2,.046,j*TAU/4-.143)
   }
   c.restore()
 }
 gate(x,y,r,open,t,alt=0){
  const c=this.sky,col=open?mint:gold
  c.save()
  const shift=alt*this.lens.d/this.lens.c
  c.translate(this.lens.v*shift,this.lens.u*shift)
  light(c,x,y,r*1.65,col,open?.52:.16)
  disk(c,x,y,r*.68,open?'#153b4d':'#060d20cd')
  if(open){
   light(c,x,y,r*.76,ice,.87)
   for(let i=0;i<9;i++)ring(c,x,y,r*(.62-i*.058),i%2?'#b8fffb':'#77eeff99',2,.57,t*2+i*1.7)
   for(let j=0;j<38;j++){let a=j*7+t*(.4+j%3),d=r*(.6-wrap(j*.731+t*.29,.57));disk(c,x+cos(a)*d,y+sin(a)*d,1.55,'#acfff6')}
  }
  c.restore();this.render.object('gate',x,y,r,t*.068,0,0,-12-alt)
 }
 exhaust(o,spd,player=true,scale=1){
  const c=this.sky,t=player?ice:fire
  c.save();c.translate(o.x,o.y);c.rotate(o.dir+PI/2);c.scale(scale,scale)
  for(let i of player?[-12,0,12]:[0]){
   const start=player?22:o.r*.83,len=(player?22:9)+spd*(player?53:13)+(o.dash?134:0)
   light(c,i,start,player?14:10,t,.94)
   const g=c.createLinearGradient(0,start,0,start+len)
   g.addColorStop(0,'#ffffff');g.addColorStop(.25,player?'#72eeff':'#ffb688');g.addColorStop(1,player?'#30a3ff00':'#ff4a3100')
   c.fillStyle=g;c.beginPath();c.moveTo(i-3,start-2);c.lineTo(i,start+len);c.lineTo(i+3,start-2);c.fill()
  }
  c.restore()
 }
 enemy(a,s){
   const c=this.c,boss=a.type==='boss',body=a.type==='relay'||a.type==='node',r=a.r,z=this.lens.scale
   if(a.evade>s.t)for(let i=0;i<2;i++)ring(c,a.x,a.y,r+6+9*i,'#ffb371bd',1.8,.29,a.dir+PI*.74)
   const back=this.sky
   light(back,a.x,a.y,r*2.35,a.stun>0?ice:fire,.44)
   if(a.lock>0||a.beam>0){
     let len=boss?990:326
     c.save();c.translate(a.x,a.y);c.rotate(a.dir)
     if(a.beam>0){
       line(c,0,0,len,0,'#ff314558',52);line(c,0,0,len,0,'#ff304b',25);line(c,0,0,len,0,'#fff5cd',11)
     }else{
       c.fillStyle='#ff41582c';c.fillRect(0,-14,len,28)
       c.setLineDash([11,7]);line(c,0,0,len,0,'#ff8b89',2);c.setLineDash([])
       for(let i of [-1,1])line(c,0,i*14,len,i*14,'#ff5e65a8',1.3)
     }
     c.restore()
   }
   let k=body?r*1.25:boss?2.75:r/23*(a.harvest?.84:.77)
   if(a.harvest&&a.stun<=0){
     line(c,a.x,a.y,a.harvest.x,a.harvest.y,'#ffb6477a',6)
     line(c,a.x,a.y,a.harvest.x,a.harvest.y,'#fff78a',2)
     light(c,a.harvest.x,a.harvest.y,47,'#ffa424',.74+.28*sin(s.t*33))
   }
   if(!body&&!boss&&!a.flak&&!a.harvest)this.exhaust(a,a.lunge?2:1,false,.77)
   if(a.flak)this.render.object('emplacement:2',a.x,a.y,28,a.dir+PI/2,0,0,-26-91*s.lift,a.flash>0?.68:0)
   else this.render.object(a.type,a.x,a.y,k,body?s.t*.28:a.dir+PI/2,body?0:sin(a.id+s.t*2)*.14,0,0,a.flash>0?.68:0)
   if(boss&&s.shielded){disk(c,a.x,a.y,106,'#a995ff1d');ring(c,a.x,a.y,106,'#c7abff',2.5)}
   if(body)light(c,a.x,a.y,r*.73,fire,.45)
   if(a.anchor)ring(c,a.x,a.y,r*1.3,violet,2.4)
   if(a.stun>0)ring(c,a.x,a.y,r*1.5,ice,2,.75,s.t*6)
   if(!body&&!boss&&z<.84)ring(c,a.x,a.y,max(r*1.25,6.8/z),'#ff6164cf',1.7/z,.55,a.dir-1.75)
   if(s.focus===a.id)for(let i=0;i<4;i++)ring(c,a.x,a.y,r*1.4+7/z,ice,2.1/z,.13,i*PI/2+s.t)
   if((a.hp<a.max||body||a.anchor)&&!boss){
     let w=max(21/z,1.7*r)
     c.fillStyle='#331222';c.fillRect(a.x-w/2,a.y+r+10,w,3/z);c.fillStyle=fire;c.fillRect(a.x-w/2,a.y+r+10,w*a.hp/a.max,3/z)
   }
 }
 player(s,dt){
   const p=s.p,c=this.c,l=this.lens,z=l.scale
   let spd=min(1,Math.hypot(p.vx,p.vy)/270)
   const side=(-sin(p.dir)*p.vx+cos(p.dir)*p.vy)/293
   this.roll+=(side*.52+.107*sin(1.65*s.t)-this.roll)*min(1,dt*9)
   if(s.hullFault&&s.weakEngine&&!this.reduce){
    const u=s.weakEngine,r=p.dir,dx=p.x-13*cos(r)-u*11*sin(r),dy=p.y-13*sin(r)+u*11*cos(r)
    this.roll+=dt*1.6*u
    for(let i=0;i<9;i++){
     const a=(s.t*1.93+i*.1111)%1
     const x=dx-p.vx*a*.33+(s.windX||0)*a*.54+3*cos(i*8+s.t*3)
     const y=dy-p.vy*a*.33+(s.windY||0)*a*.54-18*a
     light(c,x,y,6+19*a,a<.14?'#ff8b23':'#202631',.72*(1-a))
    }
   }
   let h=2+sin(s.t*1.7)*1.3
   const hull=l.hull
   this.render.object('hero:'+s.kit+':'+(z>.85&&!this.render.cpu?1:0)+(s.delta?(s.fixed&&!s.hullFault?':azure':':damaged'):''),p.x,p.y,hull,p.dir+PI/2,this.roll,.06*cos(s.t*1.6),h)
   if(!s.sputter&&!s.hive?.stand)this.exhaust(p,spd,true,hull)
   if(!s.sputter&&(p.dash||spd>.39))this.trail.push({x:p.x,y:p.y,dir:p.dir,life:.29,dash:p.dash})
   for(let j=0;j<this.trail.length;j++){
    const a=this.trail[j],b=this.trail[j+1]
    a.life-=dt
    if(b)for(let i of [-1,1]){
     const dx=q=>q.x-hull*(22*cos(q.dir)+i*12*sin(q.dir)),dy=q=>q.y-hull*(22*sin(q.dir)-i*12*cos(q.dir))
     line(this.sky,dx(a),dy(a),dx(b),dy(b),'rgba(91,211,255,'+max(0,a.life*(a.dash?2.7:1.04))+')',a.dash?6:2)
    }
   }
   this.trail=this.trail.filter(a=>a.life>0)
   if(!s.roam){
    const r=max(43*hull,10/z)
    if(z<.58){
     c.save();c.translate(p.x,p.y);c.rotate(p.dir)
     for(const i of [-1,1])line(c,14/z,0,8/z,i*5/z,ice,1.9/z)
     c.restore()
    }
    if(p.shield>0){ring(c,p.x,p.y,r,'#77e7ff34',1/z);ring(c,p.x,p.y,r,ice,1.55/z,.46*p.shield/(s.maxShield||45),PI*.27)}
    if(p.hp<45&&!this.reduce){
     const dx=p.x-16*cos(p.dir),dy=p.y-16*sin(p.dir)
     light(c,dx,dy,13+sin(s.t*27)*4,'#ff7327',.75)
    }
    if(p.inv>0)ring(c,p.x,p.y,r+2,ice,2.5/z)
   }else if(z<.44)ring(c,p.x,p.y,10/z,ice,2/z)
   this.friends(s)
 }
 friends(s){
   const c=this.c,z=this.lens.scale
   for(let a of s.friends){
    if(a.bird)continue
    this.render.object(a.captured?'dart':'hero:-1:0',a.x,a.y,a.captured?.39:.28,a.dir+PI/2,.12,0,3,0,[.4,1.7,1.6])
    ring(c,a.x,a.y,18,mint,1.4/z,.77,s.t)
   }
 }
 effects(dt){
   const c=this.c
   for(let e of this.fx){
     c.globalAlpha=e.life
     if(e.arc){
       let x=e.x,y=e.y
       for(let j=1;j<=9;j++){
        let dx=e.x+(e.x2-e.x)*j/9+(j<9?(Math.random()-.5)*17:0),dy=e.y+(e.y2-e.y)*j/9+(j<9?(Math.random()-.5)*17:0)
        line(c,x,y,dx,dy,'#30bbff55',9);line(c,x,y,dx,dy,'#e1faff',2.7);x=dx;y=dy
       }
       e.life-=dt*4.5
     }else if(e.wave){
       const r=e.r*(1-e.life**3)
       ring(c,e.x,e.y,r,e.col,e.life*4.2)
       light(c,e.x,e.y,e.r*.86,e.col,.6)
       if(e.type==='boom'){
        light(c,e.x,e.y,e.r*1.34,'#ff5a19',.77)
        light(c,e.x,e.y,e.r*e.life*.91,'#ffedac',1)
        if(e.life>.54)line(c,e.x-e.r*1.5,e.y,e.x+e.r*1.5,e.y,'#ffcd8b99',2)
       }
       e.life-=dt*1.9
     }else{
       e.x+=e.vx*dt;e.y+=e.vy*dt;e.life-=dt*1.48
       line(c,e.x,e.y,e.x-e.vx*.046,e.y-e.vy*.046,e.col,2.7)
     }
   }
   this.fx=this.fx.filter(o=>o.life>0);c.globalAlpha=1
 }
 dock(s){
   const y=s.yard,c=this.c,R=this.render,progress=y.open?1:y.progress,t=s.t
   for(const side of [-1,1]){
     const x=side*240,edge=side*(88+132*progress)
     R.object('node',x,-550,46,side*.4+.08*Math.sin(t*.4),0,0,0)
     line(c,x,-550,edge,-550,'#628baf',17);line(c,x,-550,edge,-550,'#b3d6e0',3)
     R.object('gun',edge,-550,.66,Math.PI*.5*side,0,0)
     light(this.sky,edge,-550,38,y.open?'#52ffae':'#e1ab52',.8)
   }
   if(y.entry==='tow'){
     const a=y.tow
     R.object('ark',a.x+progress*150,a.y-progress*150,1.35,.2,.08)
     line(c,a.x+progress*150,a.y-progress*150,-220,-545,'#9ccddabe',3)
     ring(c,a.x,a.y,115,'#83ffbd',2.2,progress)
   }else if(y.entry==='service'&&!y.open){
     const q=serviceGap(s)
     line(c,-350,q.y,q.x-65,q.y,'#cfb26b',12);line(c,q.x+65,q.y,350,q.y,'#cfb26b',12)
     light(this.sky,q.x,q.y,95,'#74efff',.55);ring(c,q.x,q.y,65,'#74efff',2.5,progress)
   }
   if(y.sockets&&y.phase!=='entry'){
    for(const [name,o] of Object.entries(y.sockets)){
      const selected=y.choice===name||y.device===name
      R.object(name==='crane'?'gun':'node',o.x,o.y,name==='crane'?1.1:42,t*.3,0,0)
      ring(c,o.x,o.y,o.r,selected?'#83ffbd':'#74efff55',3,selected?Math.max(.15,y.power):1)
      if(selected)line(c,o.x,o.y,0,-550,'#75ffcda8',5)
    }
    if(y.phase==='trial'){
     if(y.device==='crane'&&y.wreck)line(c,y.sockets.crane.x,y.sockets.crane.y,y.wreck.x,y.wreck.y,'#9ccddabe',4)
     if(y.device==='lens'&&y.trial<1){
      const o=trialGap(s);line(c,-480,o.y,o.x-o.r,o.y,'#74efff99',9);line(c,o.x+o.r,o.y,480,o.y,'#74efff99',9);ring(c,o.x,o.y,o.r,'#74efff',3,y.trial)
     }
     if(y.trial>=1)this.gate(y.workshop.x,y.workshop.y,110,true,t,0)
    }
   }
 }
 caravan(s){
   const c=this.c,R=this.render,q=s.caravan,b=q.beacon
   if(q.phase==='cross'){
    c.save();c.setLineDash([12,11]);line(c,-s.wx,180,s.wx,180,'#74efff66',3);c.restore()
   }
   if(!q.fixed){
    R.object('node',b.x,b.y,29,s.t*.75,0,0,0);light(this.sky,b.x,b.y,50,'#ffb65c',.85)
    if(q.phase==='intercept'){
     c.save();c.setLineDash([9,8]);line(c,b.x,b.y,b.x+Math.sign(b.vx)*180,-330-115*Math.sin((b.x+Math.sign(b.vx)*180+780)/390),'#ffbc588f',3);c.restore()
    }
    if(q.caught)line(c,s.p.x,s.p.y,b.x,b.y,'#9ccddabe',3)
   }else R.object('node',b.x,b.y,30,.4,0,0,0)
   if(q.caught||q.fixed){
    const target=frameSocket(s);R.object('gun',target.x-120,target.y,.8,0,0,0);R.object('gun',target.x+120,target.y,.8,Math.PI,0,0)
    ring(c,target.x,target.y,target.r,'#83ffbd',3,q.seal)
    if(s.chapter.device==='lens'){c.save();c.setLineDash([10,8]);line(c,target.x,target.y+240,target.x,target.y-200,'#74efffaa',3);c.restore();line(c,target.x-22,target.y-165,target.x,target.y-200,'#74efff',3);line(c,target.x+22,target.y-165,target.x,target.y-200,'#74efff',3)}
    else line(c,target.x-120,target.y,target.x+120,target.y,'#83ffbd',4)
   }
 }
 draw(s,dt){
   if(!this.eco&&dt>0){
     this.slowFrames=dt>.044?(this.slowFrames||0)+1:max(0,(this.slowFrames||0)-1)
     if(this.slowFrames>=(this.render.cpu?7:15)){this.eco=true;this.resize()}
   }
   const c=this.c,p=s.p,w=this.w,h=this.h,l=this.lens,R=this.render
   l.update(s,w,h,dt,this.reduce?0:this.shake)
   const z=l.scale
   this.shake=max(0,this.shake-dt*27);this.red=max(0,this.red-dt)
   this.blend=(this.blend||0)+dt*1.3;this.background(s);R.begin(l);this.impact.lights(s,R)
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.canvas.width,this.canvas.height)
   this.plane(c);this.plane(this.sky)
   const visible=(o,extra=120)=>{let [x,y]=l.screen(o.x,o.y);const b=extra*z;return x>-b&&x<w+b&&y>-b&&y<h+b}
   if(s.land){landscape(this,s,art,visible,line,light);spray(this,s)}
   if(s.campaign)combat(this,s,visible,line,ring,light)
   if(isShipyard(s))this.dock(s)
   if(isCaravan(s))this.caravan(s)
   const forecast=lensPreview(s);if(forecast){const u=forecast.dir;c.save();c.setLineDash([16,12]);line(c,forecast.x,forecast.y,forecast.x+990*Math.cos(u),forecast.y+990*Math.sin(u),'#74efff9a',4);c.restore()}
   c.setLineDash([6,14]);c.strokeStyle='#ffac6377';c.lineWidth=2/z;c.strokeRect(-s.wx-10,-s.wy-10,s.wx*2+20,s.wy*2+20);c.setLineDash([])
   if(visible(s.home,240))this.gate(s.home.x,s.home.y,s.stage===2?160:110,s.exit||s.roam||s.yard?.open,s.t,s.land?14+91*s.lift:0)
   if(s.roam&&!s.river){
    const [,a,b]=s.beacons
    R.object('relay',a.x,a.y,115,s.t*.24,0,.4)
    R.object('ark',b.x,b.y,3.5,.62,.44)
    for(const o of s.beacons)ring(c,o.x,o.y,98,o.found?'#67ecbb4f':mint,2/z,.72,s.t)
   }else if(!s.land&&!s.exit&&s.stage!==2&&!s.ark)for(let a of objectives(s)){
     c.setLineDash([6,13]);line(c,s.home.x,s.home.y,a.x,a.y,'#ff88614a',1.6);c.setLineDash([])
   }
   for(const o of s.rocks)if(visible(o)){
     if(o.parasite){
       R.object('maw',o.x,o.y,o.r,s.t*.72,.2,0,1,(o.cut||0)*.3)
       ring(c,o.x,o.y,o.r+8,'#ff93db',2/z,.7,s.t*2)
       continue
     }
     if(o.gold){
       if(o.codeFragment){ring(c,o.x,o.y,o.r+13,'#74efff',2);label(c,o.x,o.y-o.r-15,'КОД '+o.codeFragment,'#74efff',11)}
       light(this.sky,o.x,o.y,o.r*2.08,gold,.61)
       if(!this.clean&&z<2.1&&distance(p,o)<(l.zoom<.58?420:620)){
         const h=o.y-o.r-13/z
         c.save();c.translate(o.x,h);c.rotate(PI/4);c.fillStyle='#ffbe49';c.strokeStyle='#391d0e';c.lineWidth=1.5/z
         c.fillRect(-4.4/z,-4.4/z,8.8/z,8.8/z);c.strokeRect(-4.4/z,-4.4/z,8.8/z,8.8/z);c.restore()
       }
     }
     if(o.cut)for(let j=0;j<7;j++){
       const a=j*2.4+o.a
       line(c,o.x,o.y,o.x+cos(a)*o.r*o.cut,o.y+sin(a)*o.r*o.cut,'#ffc156c7',2.2)
     }
     if(o.vx){
       const v=o.vx*.7;line(this.sky,o.x,o.y,o.x-v,o.y-.32*v,'#c7dbef37',o.r*.53)
       if(!s.roam)ring(c,o.x,o.y,o.r*1.1,'#ff9b4fc7',1.6/z,.32,o.vx>0?-.69:2.45)
     }
     const size=z*o.r,level=size>(this.eco?26:14)?3:size>3.1?2:1
     if(s.land){R.object('vein:'+o.idx,o.x,o.y,o.r,o.a,0,0,-11-91*s.lift,(o.cut||0)*.24);continue}
     R.object((o.gold?'ore:':'rock:')+(o.idx%8)+':'+level,o.x,o.y,o.r,o.a+s.t*o.spin,o.a+s.t*.21,o.spin*s.t,0,(o.cut||0)*.24)
   }
   if(s.ark){
     let a=s.ark
     disk(c,a.x,a.y,182,'#34efbe10');ring(c,a.x,a.y,182,'#86ffd293',2)
     ring(c,a.x,a.y,182,mint,5,a.repair)
     if(distance(a,p)<182)line(c,p.x,p.y,a.x,a.y,'#8effd599',3)
     R.object('ark',a.x,a.y,1.72,.23,.09)
   }
   if(s.ally){let a=s.ally;R.object('ark',a.x,a.y,1,(a.dir||0)+PI/2);ring(c,a.x,a.y,37,'#83ffca6e',1.7)
     if(a.heal>5.6)line(c,p.x,p.y,a.x,a.y,mint,2)}
   for(let o of s.drops){
     light(c,o.x,o.y,29,gold,.67);R.object('shard:2',o.x,o.y,max(6,4/z),s.t*2,s.t*2.5,1.3,5)
   }
   for(let m of s.mines){ring(c,m.x,m.y,164*min(1,m.life*2),gold,2);light(c,m.x,m.y,45,gold,.9);disk(c,m.x,m.y,7,'#fff2b6')}
   if(s.shielded){
     let b=s.ships.find(a=>a.type==='boss')
     for(let a of s.ships)if(a.anchor)line(c,b.x,b.y,a.x,a.y,'#bd93ffab',3.3)
   }
   for(let a of s.ships)if(visible(a,a.lock||a.beam?1000:145))this.enemy(a,s)
   for(let o of s.shots)if(visible(o)){
     const rocket=o.kind==='missile',col=o.friendly?(o.kind==='ally'?mint:ice):rocket?gold:fire,len=rocket?39:o.friendly?24:12
     const x=o.x-cos(o.dir)*len,y=o.y-sin(o.dir)*len
     line(c,x,y,o.x,o.y,col,max(2.8/z,rocket?8:o.friendly?4:6));if(!this.eco||rocket)light(c,o.x,o.y,rocket?28:17,col,.8)
     line(c,x,y,o.x,o.y,'#fff7dd',2)
     if(!o.friendly)disk(c,o.x,o.y,max(2/z,rocket?7:4),'#ffdfb4')
   }
   if(s.hive?.gift&&(s.hive.left>0||s.hive.fold!=null&&s.t-s.hive.fold<.69)){
     const point=(o,height=o.z??s.p.z)=>[o.x-l.v*(height-s.p.z)*l.d/l.c,o.y-l.u*(height-s.p.z)*l.d/l.c]
     const obj=(key,o,r,height=0,angle=0,roll=0,pitch=0,flash=0,tint)=>R.object(key,o.x,o.y,r,angle,roll,pitch,height-s.p.z,flash,tint)
     this.trail=[];this.friends(s);murmuration(this,s,obj,point,dt)
   }else{this.cloud=null;this.player(s,dt)}
   this.impact.solids(s,this,dt);R.end()
   this.impact.paint(this,dt,art.plume)
   this.impact.field(s,this);this.effects(dt)
   if(this.tip)ring(c,this.tip.x,this.tip.y,10/z,ice,1.4/z)
   c.setTransform(this.dpr,0,0,this.dpr,0,0)
   if(s.land)weather(this,s)
   if(this.red>.03){c.strokeStyle='rgba(255,60,67,'+this.red+')';c.lineWidth=18;c.strokeRect(0,0,w,h)}
   this.markers=[]
   if(!this.clean){
     for(const o of objectives(s))this.marker(s,o)
     if(!s.roam&&s.stage===0&&s.seams<2&&l.zoom<=1.65){
       const best=s.rocks.filter(r=>!r.dead&&(s.chapter?.sector==='belt'?r.codeFragment:r.gold)).sort((a,b)=>distance(a,p)-distance(b,p))[0]
       if(best){
         const [x,y]=l.screen(best.x,best.y)
         if(x<40||x>w-40||y<46||y>h-46)this.marker(s,{...best,label:best.codeFragment?'КОД '+best.codeFragment:'Жила',color:best.codeFragment?ice:gold})
         else if(!s.hive?.left&&!s.drill&&distance(best,p)<300)label(c,x,y+best.r*z+19,'РЕЗАК',gold,11)
       }
     }
   }
   if(s.counter>0){
    c.globalAlpha=min(1,s.counter*3)
    c.strokeStyle='#6be9ff99';c.lineWidth=7;c.strokeRect(0,0,w,h)
    let [x,y]=l.screen(p.x,p.y)
    for(let i=0;i<3;i++)ring(c,x,y,(46+(.68-s.counter)*76)*z,ice,2,.19,s.t*5+i*TAU/3)
    c.globalAlpha=1
   }
   if(!s.roam&&l.zoom>1.3){
    const [x,y]=l.screen(p.x,p.y)
    for(const a of s.ships){
     const [u,v]=l.screen(a.x,a.y)
     if((u>=0&&u<w&&v>=0&&v<h)||distance(a,p)>560||a.hp<=0)continue
     const angle=Math.atan2(v-y,u-x)
     ring(c,x,y,min(w,h)*.347,a.type==='hunter'?gold:fire,3,.023,angle-.072)
    }
   }
 }
}
