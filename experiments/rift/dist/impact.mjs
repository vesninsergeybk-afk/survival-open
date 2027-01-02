// Movement, fire and shock fronts share the projection used by the solid hulls.
import {mineral} from './systems.mjs'
const {cos,sin,PI,min,max,random,atan2,hypot}=Math,T=PI*2
const cold='#5ddaff',hot='#ff823a',ore='#ffb443'
const tau=()=>random()*T
function segment(c,a,b,col,w){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()
}
function burst(c,light,x,y,r,tint,q){
 light(c,x,y,r*1.52,tint,.86*q)
 c.save();c.globalAlpha*=q;c.globalCompositeOperation='lighter'
 c.translate(x,y);c.scale(1,.038);light(c,0,0,r*2.35,tint,.92)
 c.scale(.55,.22);light(c,0,0,r*3.1,'#fffada',1);c.restore()
}
export class Impact{
 constructor(light,ring,disk){
  this.light=light;this.ring=ring;this.disk=disk
  this.balls=[];this.parts=[];this.beams=[];this.waves=[]
 }
 add(e,reduce,eco=false){
  const blast=e.type==='boom'||e.type==='rupture',r=e.count>35?205:e.type==='rupture'?89:76
  if(blast){
    const layers=reduce?1:e.count>35?(eco?4:7):(eco?2:3)
    for(let i=0;i<layers;i++){
      const a=i*2.37,k=i?r*(.16+random()*.32):0
      this.balls.push({x:e.x+k*cos(a),y:e.y+k*sin(a),h:random()*k*.64,angle:tau(),age:-i*.049,r:i?r*(.42+random()*.42):r*1.22,span:e.count>35?1.32:.81})
    }
    if(this.balls.length>28)this.balls.splice(0,this.balls.length-28)
    this.waves.push({...e,r:r*1.57,t:0,span:.66})
  }
  if(e.type==='rail')this.beams.push({...e,t:0})
  if(['parry','dash','nova','pulse','drop','gate','hurt'].includes(e.type)){
   const size={parry:119,dash:103,nova:245,pulse:292,drop:87,gate:179,hurt:49}
   this.waves.push({...e,r:size[e.type],t:0,span:e.type==='pulse'?.72:.51})
  }
  const count=reduce?0:blast?min(65,e.count*2):e.type==='rail'?21:e.type==='spark'?4:e.type==='parry'?23:0
  for(let i=0;i<(eco?count*.58:count)&&this.parts.length<(eco?84:190);i++){
   const a=tau(),v=(50+random()*(blast?262:173)),solid=blast&&i%3===0
   this.parts.push({x:e.x,y:e.y,h:0,vx:cos(a)*v,vy:sin(a)*v,vz:(random()-.45)*v*1.5,age:0,span:(.48+random()*.74)*(blast?1:.43),turn:tau(),r:2+random()*5,solid,color:e.type==='rail'?cold:i%2?ore:'#fff4bb'})
  }
 }
 lights(s,R){
  for(const a of this.balls)if(a.age>=0&&a.age<.42)R.light(a.x,a.y,a.r*3,[1,.32,.045],1.6*(1-a.age/.42))
  if(s.drill)R.light(s.drill.x,s.drill.y,166,[1,.44,.035],1.3+sin(s.t*66)*.42)
  if(s.volts)R.light(s.p.x,s.p.y,123,[.07,.6,1],s.volts*.85)
  for(const a of this.beams)R.light(a.x,a.y,149,[.14,.63,1],1.8*(1-a.t/.42))
 }
 solids(s,v,dt){
  const R=v.render,p=s.p,hull=v.lens.hull,drive=min(1,hypot(p.vx,p.vy)/250)
  if(!s.sputter&&!s.hive?.left&&!s.hive?.stand&&(!s.hive?.fold||s.t-s.hive.fold>.55)&&v.lens.scale>.35)for(const side of [-1,0,1]){
    let x=p.x-hull*(23*cos(p.dir)+side*12*sin(p.dir)),y=p.y-hull*(23*sin(p.dir)-side*12*cos(p.dir))
    R.object('jet',x,y,hull*(2.4+drive*.9+sin(s.t*47)*.22),p.dir+PI*.5,0,0,2)
  }
  for(const o of this.parts){
    o.age+=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.h+=o.vz*dt
    const k=1/(1+dt*1.33)
    o.vx*=k;o.vy*=k;o.vz*=k
    if(o.solid&&o.age<o.span)R.object('shard:'+(o.r>4?1:0),o.x,o.y,o.r*(1-o.age/o.span),o.turn+o.age*5,o.age*9,o.turn+o.age*4,o.h,0,[1.35,.85,.58])
  }
 }
 field(s,v){
  const p=s.p,c=v.c,z=v.lens.scale,t=s.t
  const {light,ring,disk}=this
  const candidate=mineral(s),near=candidate&&candidate.gold
  if(!v.clean&&candidate){
    const r=candidate,l=r.r+9/z
    for(let j=0;j<3;j++)ring(c,r.x,r.y,l,near?'#ffcd70':'#b1ceff98',1.8/z,.11,t*.84+j*T/3)
    if(r.cut)ring(c,r.x,r.y,l+5/z,ore,3/z,r.cut)
  }
  if(s.drill){
    const {x,y,dir}=s.drill,b=[x,y],a=[p.x+cos(dir)*27*v.lens.hull,p.y+sin(dir)*27*v.lens.hull]
    c.save();c.globalCompositeOperation='lighter'
    segment(c,a,b,'#ff630845',17);segment(c,a,b,'#f78120af',6)
    for(let j of [-1,1]){
      let last=a
      for(let i=1;i<=16;i++){
        const k=i/16,w=sin(k*PI)*sin(t*33+12*k)*7*j
        const n=[a[0]+k*(x-a[0])-sin(dir)*w,a[1]+k*(y-a[1])+cos(dir)*w]
        segment(c,last,n,'#ffb25cca',1.4);last=n
      }
    }
    segment(c,a,b,'#fff7ca',2.4);burst(c,light,x,y,42+7*sin(t*34),ore,.92)
    for(let j=0;j<15;j++){
      const k=(j*.618+t*2.4)%1,d=dir+PI+sin(j*51)*1.58
      const end=[x+cos(d)*k*55,y+sin(d)*k*55]
      segment(c,end,[end[0]+cos(d)*(1-k)*16,end[1]+sin(d)*(1-k)*16],j%3?'#ff923f':'#fffce9',1.5)
      const u=(t*2+j*.347)%1
      disk(c,x+(a[0]-x)*u+sin(j+t*26)*6,y+(a[1]-y)*u+cos(j+t*26)*6,2.6,ore)
    }
    c.restore()
  }
  if(s.scope){
    const a=s.scope,r=17+s.volts*13,h=[p.x+23*cos(a.dir),p.y+23*sin(a.dir)]
    c.setLineDash([6/z,7/z]);segment(c,h,[a.x,a.y],'#90dfffaa',1.6/z);c.setLineDash([])
    ring(c,p.x,p.y,44,cold,3.8/z,s.volts)
    if(a.lock){
      const o=s.ships.find(o=>o.id===a.lock)
      if(o)for(let j=0;j<4;j++)ring(c,o.x,o.y,o.r+13/z,a.wall&&a.length<hypot(p.x-o.x,p.y-o.y)-o.r?ore:cold,2/z,.119,j*PI/2-s.t)
    }
    if(s.volts){
      light(c,...h,r*1.8,cold,.98);disk(c,...h,r*s.volts*.28,'#efffff')
      for(let j=0;j<4;j++)ring(c,...h,r*(.5+j*.23),cold,1.3,.28,t*9+j*2)
    }
  }
  if(s.alert>0&&s.trace){
    const {x,y}=s.trace
    ring(c,x,y,70+((s.t*160)%120),'#ff665c9f',2/z)
    ring(c,x,y,63,'#ff6953',3/z,s.alert/3.5)
  }
  for(const b of this.beams){
    const k=max(0,1-b.t/.42),w=.38+b.q
    const a=[b.x,b.y],end=[b.x2,b.y2]
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=k
    segment(c,a,end,b.col+'35',44*w*k);segment(c,a,end,b.col+'93',13*w*k);segment(c,a,end,'#f4fcff',4.8*w*k)
    const len=hypot(b.x-b.x2,b.y-b.y2)
    c.translate(b.x,b.y);c.rotate(b.dir)
    for(let j of [-1,1]){
      let last=[0,0]
      for(let q=12;q<len;q+=12){
        const point=[q,j*sin(q*.088-b.t*37)*(7+18*(1-k))*k]
        segment(c,last,point,b.col,2*k);last=point
      }
    }
    c.restore()
    burst(c,light,...a,69*w,b.col,k)
    burst(c,light,...end,62*w,b.col,k)
  }
 }
 paint(v,dt,sheet){
  const c=v.c,l=v.lens,z=l.scale,{light,ring}=this
  c.save();c.setTransform(v.dpr,0,0,v.dpr,0,0)
  for(const a of this.balls){
   a.age+=dt
   if(a.age<0||a.age>=a.span)continue
   const k=a.age/a.span,i=min(29,Math.floor(k*30))
   const [x,y]=l.screen(a.x,a.y,a.h+k*22)
   const r=a.r*z
   if(x<-r*2||x>v.w+r*2||y<-r*2||y>v.h+r*2)continue
   light(c,x,y,r*1.65,hot,(1-k)*.9)
   c.save();c.translate(x,y);c.rotate(a.angle+k*.36)
   c.globalAlpha=v.reduce?.48:.93
   c.drawImage(sheet,(i%6)*180,Math.floor(i/6)*180,180,180,-r,-r,r*2,r*2)
   c.restore()
   if(k<.27&&!v.reduce)burst(c,light,x,y,r*1.33,'#ffc079',1-k/.27)
  }
  c.globalCompositeOperation='lighter'
  for(const o of this.parts){
    if(o.age>=o.span)continue
    const a=l.screen(o.x,o.y,o.h),b=l.screen(o.x-o.vx*.052,o.y-o.vy*.052,o.h-o.vz*.052)
    const k=1-o.age/o.span
    c.globalAlpha=k
    segment(c,a,b,o.color,max(1.05,z*k*2.3))
    if(o.solid||!v.eco&&k>.6)light(c,a[0],a[1],min(24,z*10),o.color,k)
  }
  for(const w of this.waves){
    w.t+=dt
    const life=max(0,1-w.t/w.span),rad=w.r*(1-life**3),ice=w.type==='pulse'||w.type==='parry'
    c.globalAlpha=life*(v.reduce?.35:.85)
    if(ice||w.type==='nova'){
     const [x,y]=l.screen(w.x,w.y)
     light(c,x,y,rad*z,ice?cold:hot,.38)
     for(let band=-2;band<=2;band+=v.eco?2:1){
       const angle=band*.53+life*.35
       let last=null
       for(let j=0;j<=42;j++){
         const a=j*T/42,b=rad*cos(angle)
         const vertex=l.screen(w.x+cos(a)*b,w.y+sin(a)*b,rad*sin(angle))
         if(last)segment(c,last,vertex,w.col+'95',max(.7,life*1.7*z))
         last=vertex
       }
     }
    }
    const [x,y]=l.screen(w.x,w.y)
    c.save();c.translate(x,y);c.scale(1,l.c)
    const tint=ice?'#6acfff':w.col
    for(let i=0;i<3;i++)ring(c,0,0,rad*z*(1-i*.045),i?tint+'62':tint,max(1,z*life*(i?8:3)))
    c.restore()
  }
  c.restore()
  for(let b of this.beams)b.t+=dt
  this.beams=this.beams.filter(b=>b.t<.42)
  this.parts=this.parts.filter(o=>o.age<o.span)
  this.balls=this.balls.filter(o=>o.age<o.span)
  this.waves=this.waves.filter(w=>w.t<w.span)
 }
}

