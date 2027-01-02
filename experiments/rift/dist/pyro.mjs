import {texture} from './textures.mjs'
import {light,art,line,disk} from './view.mjs'
import {shore} from './atlas.mjs'
const {min,max,cos,sin,PI,hypot,floor,abs,exp}=Math
const TAU=2*PI,sat=u=>min(1,max(0,u)),fract=x=>x-floor(x),noise=i=>fract(sin(i*315.344+64)*3569.6)
const atlas=new Image()
export const painted=texture(atlas,'art/weather.webp').then(()=>true,()=>false)
function puff(c,n,x,y,r,alpha,turn=0,ratio=1){
 if(r<.1||alpha<.003)return
 c.save();c.globalAlpha=sat(alpha);c.translate(x,y);c.rotate(turn)
 c.drawImage(atlas,(n%4)*256,512+floor(n/4)*256,256,256,-r,-r*ratio,2*r,2*r*ratio)
 c.restore()
}
export function terrain(v,s){
 const c=v.sky,l=v.lens,r=s.viewRange
 c.save()
 c.fillStyle='#061d2e30';c.fillRect(l.x-r,l.y-r,r*2,r*2)
 function field(w,u,mode,a){
  c.globalCompositeOperation=mode;c.globalAlpha=a
  const dx=u?((s.t*.009)%1)*w:0,dy=u?dx*.5:0
  for(let i=floor((l.x-r-dx)/w);i*w+dx<l.x+r;i++)for(let j=floor((l.y-r-dy)/w);j*w+dy<l.y+r;j++)
    c.drawImage(atlas,u,0,512,512,i*w+dx,j*w+dy,w+.6,w+.6)
 }
 if(l.scale>.6&&!v.eco)field(432,0,'overlay',.52)
 field(1296,0,'overlay',.48)
 field(2688,512,'multiply',.28+s.rain*.13+(s.wet||0)*.13)
 if(s.wet>.04){
  c.globalCompositeOperation='screen';c.globalAlpha=s.wet*(.1+.36*(s.flash||0))
  c.fillStyle='#78bacf'
  const span=v.eco?117:78
  for(let i=floor((l.x-r)/span);i<(l.x+r)/span;i++)for(let j=floor((l.y-r)/span);j<(l.y+r)/span;j++){
   const k=i*613+j,x=(i+noise(k))*span,y=(j+noise(k+71))*span
   if(noise(k+94)<.45||shore(x,y)<6)continue
   const a=13+13*noise(k+212)
   c.beginPath();c.ellipse(x,y,a*s.wet,4*s.wet,.28,0,TAU);c.fill()
   c.fillRect(x-5,y-.4,7+5*cos(k+s.t*3),.9)
  }
 }
 c.restore()
}
export function scar(c,a,t){
 const k=sat((t-a.t)*3.1)
 puff(c,7,a.x,a.y,a.r*(1.15+.37*k),1,a.x,1.04)
}
export function shadow(c,o,r){
 puff(c,6,o.x+o.z*.41,o.y+o.z*.32,r*(1.8+.006*o.z),max(.4,.96-o.z*.0038),.54,.59)
}
export function grade(v,s){
 const c=v.c,w=v.w,H=v.h
 if(!v.shade8||v.shade8.w!==w||v.shade8.height!==H){
  const g=c.createRadialGradient(w*.49,H*.5,H*.14,w*.49,H*.48,hypot(w*.53,H*.63))
  g.addColorStop(0,'#00000000');g.addColorStop(.58,'#060f1b08');g.addColorStop(.87,'#08122546');g.addColorStop(1,'#040d1b94')
  const h=c.createLinearGradient(0,0,0,H)
  h.addColorStop(0,'#8bc9e023');h.addColorStop(.42,'#e1c49700');h.addColorStop(1,'#000b1d1b')
  v.shade8={g,h,w,height:H}
 }
 c.fillStyle=v.shade8.h;c.fillRect(0,0,w,H)
 c.fillStyle=v.shade8.g;c.fillRect(0,0,w,H)
}
export function reaction(v,s,o,point){
 const l=v.lens,c=v.c,t=s.t,z=l.scale,age=t-(o.hitAt??-10),a=o.wound||0
 const f=o.type==='gun'||o.type==='core'
 const snap=age<.55?sin(age*22)*exp(-age*7)*(o.kick||0):0
 const recoil=sat(1-(t-(o.recoil??-10))*6)
 const u=o.heading??o.dir,r=(f?2.3:9)*snap
 const x=o.x-r*cos(a)-4*recoil*cos(u),y=o.y-r*sin(a)-4*recoil*sin(u)
 const body={x,y,z:o.z}
 if(recoil>0){
  const [X,Y]=point({x:x+o.r*1.12*cos(u),y:y+o.r*1.12*sin(u)},o.z+7)
  light(c,X,Y,41,'#ff621f',recoil*.86)
  disk(c,X,Y,recoil*4,'#fff6b8')
 }
 if(o.cracked&&o.type!=='bird'&&o.hp>0){
  const [x0,y0]=point(body,o.z+9)
  const k=o.hp/o.max<.23?1:.6
  if(k===1)light(c,x0,y0,27,'#ff470e',.7+.23*sin(t*34))
  for(let j=0;j<(v.eco?3:6);j++){
   const v0=fract(j/6+t*1.37),q=v0*.48
   const [X,Y]=l.screen(x+((s.windX||0)-(o.vx||0))*q+5*sin(o.id+j*3),y+q*((s.windY||0)-(o.vy||0)),o.z-s.p.z+9+q*93)
   c.save();c.setTransform(v.dpr,0,0,v.dpr,0,0)
   puff(c,j%2,X,Y,(8+v0*18)*z,(1-v0)*k*.6,j+v0)
   c.restore()
  }
 }
 const lean=sin(a-u)*snap
 return {body,roll:lean*.6,pitch:-.42*snap*cos(a-u)+recoil*.092,turn:u+PI/2+lean*.27,flash:age<.09?.16*(1-age/.09):0}
}
// Bursts are in world space. Only billowing smoke and lens highlights are
// camera-facing. Each fragment has its own mass, initial velocity and spin.
export class Pyro{
 constructor(){this.list=[];this.serial=0}
 add(e,v){
  const impact=e.type==='contact',blast=e.type==='boom',tear=e.type==='ichor'||e.type==='dissolve'
  const kill=e.type==='fracture',blue=e.type==='nova',eat=e.type==='digest'||kill&&e.method==='nano'
  const shield=e.type==='deflect'
  if(!(impact||blast||tear||kill||blue||eat||shield))return false
  const big=blast&&e.count>35,shred=e.type==='dissolve'
  const size=big?114:shred?96:blast?min(63,31+(e.r||20)*.69):blue?76:shield?(e.r||27):eat?22:14+14*(e.force||0)
  const metal=kill&&e.unit!=='bird'&&!eat
  const pieces=metal?(e.r>30?11:5):e.cracked?2:0
  const count=pieces+(kill?6:big?44:blast?20:shred?60:blue?17:shield?6:tear?12:impact?11:4)
  const bits=[],seed=++this.serial*299
  const limit=v.reduce?2:v.eco?Math.ceil(count*.56):count
  for(let j=0;j<limit;j++){
   const u=noise(j+seed),b=noise(j+seed+.3),angle=(impact||tear&&!shred||shield?(e.angle||0)+(b-.5)*2.65:b*TAU)
   const hard=j<pieces,speed=(hard?60:97)+(blast||shred?262:hard?109:173)*u
   bits.push({x:e.x,y:e.y,z:e.z??10,hard,w:hard?4+u*min(11,(e.r||21)*.35):1+u*1.45,a:angle,
     vx:cos(angle)*speed+(e.vx||0)*.62,vy:sin(angle)*speed+(e.vy||0)*.62,
     vz:hard?109+b*109:(u-.19)*164,spin:b*TAU,life:hard?1.86:tear?.83:blast?.29+u*.44:.14+.24*u})
  }
  this.list.push({...e,size,blast,big,tear,shield,eat,blue,kill,age:0,bits,seed})
  if(this.list.length>(v.eco?18:37))this.list.shift()
  if(blast||blue)v.shake=max(v.shake,big?8:3)
  return true
 }
 lights(s,v){
  for(const a of this.list){
   const f=sat(1-a.age/(a.blast?.47:.19))
   if(f<=0||a.kill||a.tear)continue
   const cold=a.blue||a.eat||a.shield
   v.render.light(a.x,a.y,a.size*2.7,cold?[.13,.53,1.12]:[1.4,.46,.07],f*(a.eat?.23:1.07))
   light(v.sky,a.x,a.y,a.size*3.1,cold?'#27c5ff':'#ff793b',f*.42)
  }
 }
 solids(s,v,obj,dt){
  for(const a of this.list){
   a.age+=dt
   for(const b of a.bits){
    if(a.age>b.life)continue
    const drag=exp(-dt*(b.hard?.9:2.55))
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt
    const air=b.hard?.13:.9
    b.vx=b.vx*drag+(s.windX||0)*air*(1-drag);b.vy=b.vy*drag+(s.windY||0)*air*(1-drag)
    b.vz-=dt*(b.hard?480:391)
    if(b.z<1){
     const friction=.43+.19*(s.wet||0)
     b.z=1;b.vz=abs(b.vz)*.27;b.vx*=friction;b.vy*=friction
     if(shore(b.x,b.y)<0)b.life=a.age
    }
    if(b.hard){
     const u=min(1.3,a.age)
     obj('scale:'+(b.w>7?1:0),b,b.w*sat((b.life-a.age)*4),b.z,b.a+u*8,u*13,b.spin+u*7)
    }
   }
  }
  this.list=this.list.filter(a=>a.age<(a.blast?2.47:a.kill||a.cracked?1.92:a.tear?.92:.76))
 }
 paint(s,v){
  const l=v.lens,c=v.c,z=l.scale,H=s.p.z
  const screen=o=>l.screen(o.x,o.y,(o.z??H)-H)
  c.save();c.setTransform(v.dpr,0,0,v.dpr,0,0)
  for(const a of this.list){
   const t=a.age,r=a.size*z,[x,y]=screen(a)
   if(x<-440||y<-440||x>v.w+440||y>v.h+440)continue
   if(a.blast||a.blue){
    const u=sat(t/.64),k=sat(t/.42)
    if(a.blast){
     for(let j=0;j<(v.eco?3:a.big?10:6);j++){
      const n=noise(a.seed+j),w=sat((t-.05-.04*j)/(1.31+n))
      if(w>0){
       const dx=(s.windX||0)*z*w,dy=(s.windY||0)*z*w
       const ax=x+(n-.43)*r*(.5+w)+dx*l.u-dy*l.v,ay=y-r*(.49+w)*noise(j+18)-r*w+l.c*(dy*l.u+dx*l.v)
       puff(c,j%2,ax,ay,r*(.42+.76*w),sin(PI*w)*.58,j+w*.87)
      }
     }
     if(u<1){
      for(let j=0;j<(v.eco?3:7);j++){
       const q=j*2.399+a.seed,b=noise(a.seed+j),w=sat((t-b*.11)/(.39+b*.37)),p=r*(.13+.73*w)
       const ax=x+cos(q)*p,ay=y+sin(q)*p*.78-r*w*.32
       puff(c,4+j%2,ax,ay,r*(.25+.41*b+.28*w),.95*sin(PI*w)**.59,q+.7*w)
      }
     }
    }
    if(k<1&&!(a.unit&&a.ground===false)){
     const [X,Y]=l.screen(a.x,a.y,-H)
     c.save();c.translate(X,Y);c.scale(1,l.c)
     const w=r*(.4+1.35*Math.sqrt(k))
     for(let j=0;j<(v.eco?6:15);j++){
      const u=j*2.4,b=noise(a.seed+j)
      puff(c,2+j%2,cos(u)*w,sin(u)*w,r*(.38+.41*b),(.46-.21*b)*sin(k*PI),u+PI/2,.49)
     }
     c.restore()
    }
    if(t<.34){
     const w=1-t/.34,col=a.blue?'#33bdff':'#ff8321'
     light(c,x,y,r*1.88,col,w*.74);light(c,x,y,r*.70,'#fff4c4',w*.52)
     if(!v.reduce){
      c.save();c.translate(x,y);c.scale(1,.052)
      light(c,0,0,r*(1.6+w),col,w*.63);c.restore()
     }
    }
   }else if(a.shield&&t<.29){
    c.save();c.translate(x,y);c.rotate(a.angle);c.scale(1,.88);c.globalAlpha=sat(1-t/.29)
    for(let j=0;j<3;j++){
     c.lineWidth=(j===0?2:4)*z;c.strokeStyle=j?'#44e3ff70':'#f7ffff'
     c.beginPath();c.arc(0,0,r*(1+.16*j+t),-1.08,1.08);c.stroke()
    }
    c.restore()
   }else if(!a.kill&&t<.2){
    const w=1-t/.2
    light(c,x,y,r*1.87,a.tear?'#c62243':a.eat?'#30ffd1':'#ff912a',(a.eat?.49:.91)*w)
    if(!a.tear)disk(c,x,y,max(1,r*.18*w),a.eat?'#aefff7':'#fff3be')
   }
   for(const b of a.bits)if(t<b.life&&!b.hard){
    const [X,Y]=screen(b),w=1-t/b.life
    const [U,V]=l.screen(b.x-b.vx*.052,b.y-b.vy*.052,b.z-b.vz*.052-H)
    c.globalAlpha=w
    if(a.tear){
     line(c,X,Y,U,V,'#671330',b.w*z*2.6);disk(c,X,Y,b.w*z*1.58,'#b20c39')
    }else{
     const color=a.blue||a.shield||a.eat?'#48deff':'#ff8b16'
     line(c,X,Y,U,V,color+'91',b.w*2*w)
     line(c,X,Y,U,V,'#fff4c6',max(.74,b.w*w*.76))
    }
   }
   c.globalAlpha=1
  }
  c.restore()
 }
}
