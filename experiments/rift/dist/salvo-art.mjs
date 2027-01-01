// Flight-deck graphics for the Delta. All art is generated locally. Project
// world-space exhaust and sight lines with the same lens as the flight model.
const {abs,atan2,cos,floor,hypot,max,min,PI,sin,sqrt}=Math,T=2*PI
const mix=(x,y,k)=>x+(y-x)*k, sat=x=>min(1,max(0,x)), fract=x=>x-floor(x)
const rand=(i)=>fract(sin(i*2.519+1.415)*42535.41)
const carbon=0x142130,steel=0x55728a,ivory=0xdde8e6,chrome=0x95acb7
const ice=0x4effff,amber=0xff7225,crimson=0xc42f24,sky=0x287aaf
import {returnTarget} from './salvo.mjs'
const styles={
 rebound:{id:0,size:15,color:'#00ffbe',core:'#e3fff1',smoke:.94},
 lance:{id:0,size:13.3,color:'#39beff',core:'#b4faff',smoke:1.04},
 dart:{id:1,size:12.9,color:'#ff451e',core:'#ffb335',smoke:1.09},
 spire:{id:2,size:15.7,color:'#ff237e',core:'#ff9049',smoke:1.04},
 hive:{id:3,size:14,color:'#ff6327',core:'#ffe99a',smoke:1.26},
 hammer:{id:3,size:17.2,color:'#ff7a12',core:'#ffd04e',smoke:1.25}
}

// Each rocket uses a different silhouette. Emissive side rails stay visible
// from above even when the exhaust is hidden by the nose during a dive.
function missile(h,id){
 const heavy=id===3,spire=id===2,our=id===0
 const m=heavy?.22:spire?.163:.135
 const trim=our?sky:spire?0x83244c:crimson,hot=our?ice:spire?0xff388f:amber
 const tube=(a,b,r,t,col,mat=0)=>h.tube(0,0,0,a,b,m*r,m*t,col,mat,8)
 tube(-1.22,-.92,.1,.76,our?ice:hot,1)
 tube(-.92,-.62,.76,1,carbon)
 tube(-.62,-.51,1.02,1.02,hot,1)
 tube(-.51,-.39,1,1,trim)
 tube(-.39,.21,1,1,spire?steel:ivory)
 tube(.21,.26,1,1,steel)
 tube(.26,.35,1,1,chrome)
 tube(.35,.68,1,1.02,trim)
 tube(.68,.77,.99,.73,chrome)
 tube(.77,.94,.71,.96,carbon)
 tube(.94,.97,.85,.85,hot,1)
 for(const i of [-1,1]){
  const span=heavy?.48:spire?.54:our?.32:.42
  const root=heavy?-.3:spire?-.45:our?.08:-.27
  h.plate([[i*m*.61,root],[i*span,.72],[i*span,.83],[i*m*.61,.64]],-.022,.049,trim,.81)
  h.plate([[i*m,.29],[i*span*.78,.62],[i*span*.78,.68],[i*m,.54]],.031,.02,chrome)
  h.box(i*m*.57,-.04,m*.78,.042,.69,.042,hot,1)
  for(let j=0;j<3;j++)h.box(i*m*.33,-.23+.082*j,m*.942,.049,.032,.018,steel)
  if(heavy){
   h.tube(i*.212,0,0,.12,.87,.054,.091,steel,0,6)
   h.tube(i*.212,0,0,.87,.93,.068,.074,hot,1,6)
  }else if(our||spire){
   h.plate([[i*.08,-.63],[i*.29,-.29],[i*.29,-.21],[i*.08,-.31]],-.011,.022,trim)
  }
 }
 h.spine([[.23,.019,m*.77,m],[.67,.026,m*.85,m+.212],[.85,.017,m*.65,m+.185]],steel)
}
// Split armour curves around a luminous core. The blue spiral is projected
// separately, so its diameter remains legible even at map scale.
function shell(h,rig){
 const r=rig?.31:.24
 h.tube(0,0,0,-1.03,-.57,.013,r,0xdfffff,1,10)
 h.tube(0,0,0,-.57,.63,r,r*.79,0x2ba6ff,1,12)
 h.tube(0,0,0,.63,.94,r*.79,.09,ice,1,9)
 for(let j=0;j<6;j++){
  const a=T*j/6,u=cos(a),v=sin(a)
  const p=(s,d,w)=>[u*r*s-v*w,d,v*r*s+u*w]
  const strip=(s,d,b)=>[p(s,d,-b),p(s+.22,d,-b*.57),p(s+.22,d,b*.57),p(s,d,b)]
  h.solid(strip(1,-.69,.06),strip(1.23,.13,.112),j%2?ivory:steel)
  h.solid(strip(1.23,.13,.112),strip(1.29,.49,.079),sky)
  h.solid(strip(1.29,.49,.079),strip(1.65,.85,.009),ice,1)
  if(rig)h.solid(strip(1.27,-.23,.11),strip(1.39,-.11,.115),chrome)
 }
}
export function buildSalvo(h,type,id){
 if(type==='burstPod')missile(h,id)
 else if(type==='haloShell')shell(h,id===1)
 else if(type==='sparkSeed'){
  h.spine([[-.87,.012,-.027,.049],[-.18,.34,-.16,.22],[.42,.19,-.12,.166],[.84,.045,0,.052]],[0xff7c29,0xffefc2,amber],1)
 }else return null
 return h.data
}

const line=(c,x,y,u,v,col,w)=>{
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function arc(c,x,y,r,col,w,a=0,b=T){
 c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function bead(c,x,y,r,col){
 c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=col;c.fill()
}
function visible(v,x,y,b=60){return x>=-b&&x<v.w+b&&y>=-b&&y<v.h+b}
function sprite(size){
 const a=document.createElement('canvas')
 a.width=a.height=size
 return a
}
const glows=new Map()
function glow(c,x,y,r,col,w){
 if(w<.001||r<.2)return
 let a=glows.get(col)
 if(!a){
  a=sprite(96)
  const d=a.getContext('2d'),g=d.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,col);g.addColorStop(.24,col+'84');g.addColorStop(.6,col+'22');g.addColorStop(1,col+'00')
  d.fillStyle=g;d.fillRect(0,0,96,96)
  glows.set(col,a)
 }
 c.save();c.globalAlpha=sat(w);c.globalCompositeOperation='lighter'
 c.drawImage(a,x-r,y-r,2*r,2*r);c.restore()
}

// Bake the shadow, blue-grey body and sunlit curl into one sprite per
// billow. Only one texture submission per parcel even in a full salvo.
let sheet,clouds
function smokeTiles(){
 if(clouds)return clouds
 if(!sheet){sheet=new Image();sheet.src='art/weather.webp'}
 if(!sheet.complete||!sheet.naturalWidth)return null
 const layers=[]
 for(let j=0;j<6;j++){
  const a=sprite(64),c=a.getContext('2d')
  c.drawImage(sheet,(j%4)*256,512,256,256,0,0,64,64)
  c.globalCompositeOperation='source-atop'
  c.fillStyle=j<2?'#12223e8a':j<4?'#d5e6f449':j===4?'#d8e6e9a1':'#eeefddb0'
  c.fillRect(0,0,64,64)
  layers.push(a)
 }
 clouds=[]
 for(let j=0;j<9;j++){
  const a=sprite(72),c=a.getContext('2d'),n=rand(j+.87)
  c.globalAlpha=.62+.24*n
  c.drawImage(layers[j&1],8,10,64,59)
  c.globalAlpha=.68+.16*rand(j+1)
  c.drawImage(layers[2+(j&1)],10,8,53,52)
  c.globalAlpha=.26+.43*n
  c.drawImage(layers[4+(j&1)],6+12*n,4,43-11*n,38)
  c.globalAlpha=.44+.45*rand(j+5)
  c.drawImage(layers[2+((j+1)&1)],31,13+7*n,31,34)
  const fall=c.createRadialGradient(36,36,3,36,36,36)
  fall.addColorStop(0,'#000')
  fall.addColorStop(.52,'#000000ac')
  fall.addColorStop(.79,'#00000044')
  fall.addColorStop(1,'#00000000')
  c.globalAlpha=1
  c.globalCompositeOperation='destination-in'
  c.fillStyle=fall
  c.fillRect(0,0,72,72)
  clouds.push(a)
 }
 return clouds
}
function haze(c,list,j,x,y,r,w){
 if(w<=.01||r<.45)return
 c.globalAlpha=sat(w)
 if(list)c.drawImage(list[j],x-r,y-r,r*2,r*2)
 else{
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,j%2?'#eaf6ffcc':'#717580bf');g.addColorStop(1,'#737e8c00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
}
// Sample smoke by fixed game time instead of the current frame rate. A plume
// keeps its shape when the camera rotates or its source disappears. Successive
// parcels expand, rise and roll apart under the same crosswind.
function wake(v,s,o,F){
 const trail=o.trail
 if(!trail?.length)return
 const c=v.c,l=v.lens,z=l.scale,t=s.t,eco=v.eco||v.reduce
 const size=F.smoke,split=o.enemy?1:-1
 const list=smokeTiles(),[pilotX,pilotY]=l.screen(s.p.x,s.p.y,0)
 // A dense knot of smoke at the launcher persists after the motor clears it.
 const startPoint=trail[0],age=t-startPoint.t
 if(age<.64&&trail.length>1){
  const [u,h]=l.screen(startPoint.x+age*15,startPoint.y,(startPoint.z??43)+age*19-s.p.z)
  const R=max(8,z*(16+age*44)*size)
  if(visible(v,u,h,R)){
   const f=sat(1-age/.64)*sat(hypot(u-pilotX,h-pilotY)/(z*37))
   haze(c,list,5,u,h,R,f*.86)
   if(age<.16)glow(c,u,h,R*1.76,F.color,f*(1-age/.16))
   c.globalAlpha=1
  }
 }
 const step=eco?.032:.015
 const old=trail[0].t,start=max(old,t-1.65),end=trail[trail.length-1].t
 if(!Number.isFinite(start)||!Number.isFinite(end))return
 const tick=floor(end/step),first=Math.ceil(start/step)
 const hop=eco?1:2
 let i=1,lastX,lastY
 for(let j=first;j<=tick;j++){
  if(j%hop!==0&&t-j*step>.51)continue
  const at=j*step+min(end-j*step,(rand(j)-.5)*step*.55)
  while(i<trail.length-1&&trail[i].t<at)i++
  const a=trail[i-1],b=trail[i]||a
  const u=sat((at-a.t)/(b.t-a.t||1)),age=max(0,t-at),k=sat(age/1.65)
  const dx=b.x-a.x,dy=b.y-a.y,len=hypot(dx,dy)||1
  const speed=min(1,len/max(1,(b.t-a.t)*550))
  const offset=j+split*4.74+floor((a.x+a.y)*.001)
  const n=rand(offset+1.74),d=rand(offset+18.47)
  const wave=sin(at*27+age*7+split*1.94),wobble=wave*(2.5+14*k)*size*sqrt(k)
  const skew=(n-.5)*(2+21*k)*size
  const lift=age*(6+10*k+6*d)
  const wind=age*((s.windX??17)+sin(at*2.52)*3)
  const X=mix(a.x,b.x,u)+wind-(wobble+skew)*dy/len
  const Y=mix(a.y,b.y,u)+age*(s.windY??6)+(wobble+skew)*dx/len
  const H=mix(a.z??43,b.z??43,u)+lift
  const [x,y]=l.screen(X,Y,H-s.p.z)
  const r=max(3.9,z*(9.5+24*sqrt(k)+9*k)*size*(.84+.39*d))*(eco?1.18:1)
  if(!visible(v,x,y,r*1.3)){lastX=lastY=undefined;continue}
  const dPilot=hypot(x-pilotX,y-pilotY)
  const visibility=.085+.915*sat((dPilot-24*z)/(r+18*z))
  const fade=visibility*(.18+.64*(1-k)**1.36)*(1-sat((k-.72)/.28))*(.62+.38*speed)*(v.reduce?.7:1)
  if(lastX!==undefined&&hypot(lastX-x,lastY-y)>r*1.1){
   haze(c,list,5,(lastX+x)*.5,(lastY+y)*.5,r*1.16,fade*.77)
  }
  lastX=x;lastY=y
  haze(c,list,floor(n*9),x,y,r*1.57,fade*(age>.51?1.22:1.04))
  // Lit vortices cool into the grey plume. Leave its dark edge visible
  // on a bright bank and the hot core visible over deep water.
  if(age<.25&&visibility>.45){
   const hot=(1-age/.25)*visibility
   glow(c,x,y,r*1.25,F.color,.55*hot)
   if(!eco&&j%3===0){
    c.globalAlpha=hot*.82
    const px=x+dy/len*r*(n-.5),py=y-dx/len*r*(n-.5)
    line(c,px,py,px-5*dx/len,py-5*dy/len,F.core,1.35)
   }
  }
  if(age<.123){
   glow(c,x,y,r*.78,F.core,(1-age/.123)*.5)
  }
 }
 c.globalAlpha=1
}

// The projected edge is a true horizontal circle, shared by the preview
// and the shot in flight. Its moving inner ring shows time remaining.
function footprint(c,x,y,r,width,col,k,alert=false,lock=false){
 const w=width
 bead(c,x,y,r,col+(alert?'25':lock?'19':'10'))
 arc(c,x,y,r,'#02131fb2',3.3*w)
 arc(c,x,y,r,col,1.45*w)
 if(k!=null)arc(c,x,y,r*k,alert?'#ffcd76cc':'#acf7ffaf',1.45*w)
 const length=min(r*.24,11*w)
 for(let j=0;j<4;j++){
  const a=j*PI/2,u=cos(a),v=sin(a)
  arc(c,x,y,r,'#fffae8',3*w,a-.121,a+.121)
  line(c,x+r*u,y+r*v,x+(r+length)*u,y+(r+length)*v,col,2*w)
  if(alert)continue
  line(c,x+u*5*w,y+v*5*w,x+u*14*w,y+v*14*w,'#06162bce',4.2*w)
  line(c,x+u*5*w,y+v*5*w,x+u*14*w,y+v*14*w,col,1.8*w)
 }
 if(alert){
  line(c,x-4*w,y-4*w,x+4*w,y+4*w,'#ffee9d',2.4*w)
  line(c,x+4*w,y-4*w,x-4*w,y+4*w,'#ffee9d',2.4*w)
 }else{
  bead(c,x,y,2*w,'#ffffff')
  if(lock)arc(c,x,y,20*w,col,1.3*w)
 }
}
// Preserve ambiguity when a target changes direction. These small lead
// marks extrapolate motion; the actual round always goes to the cursor.
function leadMarks(v,s,b,point){
 const l=v.lens,c=v.c,w=1/l.scale,dt=b.time
 if(!dt||!b.inRange)return
 let n=0
 function indicate(a){
  if(n>=10||a.hp<=0||a.caught||a.roost||hypot(a.x-s.p.x,a.y-s.p.y)>b.range+b.r)return
  const dx=(a.vx||0)*dt,dy=(a.vy||0)*dt,g={x:a.x+dx,y:a.y+dy}
  if(hypot(dx,dy)<13*w||b.locked&&hypot(g.x-b.x,g.y-b.y)>b.r*1.72)return
  const [x,y]=point(a),[u,h]=point(g,b.z??0)
  const hit=hypot(g.x-b.x,g.y-b.y)<=b.r
  c.setLineDash([3*w,4*w])
  line(c,x,y,u,h,hit?'#b4ffffc0':'#ffce87ae',1.12*w)
  c.setLineDash([])
  arc(c,u,h,4.2*w,hit?'#a1ffff':'#ffd596',1.35*w)
  if(hit)bead(c,u,h,1.6*w,'#ffffff')
  n++
 }
 for(const a of s.ships||[])indicate(a)
 for(const a of s.hive?.fly||[])indicate(a)
}
function diskFront(c,x,y,r,w,t){
 bead(c,x,y,r,'#20a8ff2b')
 arc(c,x,y,r,'#52dfff92',3*w)
 for(let j=0;j<8;j++){
  const u=t*2+j*PI/4
  arc(c,x,y,r-2*w,'#c7ffff',1.65*w,u,u+.48)
 }
}
function sight(v,s,point){
 const l=v.lens,c=v.c,w=1/l.scale,p=s.p,t=s.t
 for(const a of s.fronts||[]){
  const [x,y]=point(a),k=sat((a.until-t)/.38)
  c.globalAlpha=k
  diskFront(c,x,y,a.r,w,t)
  c.globalAlpha=1
 }
 for(const a of s.barrages||[]){
  const [x,y]=point(a)
  footprint(c,x,y,a.r,w,'#ff4933',sat((a.at-t)/1.8),true)
 }
 for(const a of s.comets||[]){
  const [x,y]=point({x:a.tx,y:a.ty},a.tz??0)
  footprint(c,x,y,a.r,w,'#34c7ff',sat(1-a.age/a.duration))
 }
 const b=v.bombSight
 if(!b)return
 const col=!b.inRange?'#ff6656':b.ready?'#57eaff':'#ffc761'
 const [x,y]=point(b),start=p.z+(b.rig?38:9)
 const [x0,y0]=point(p,start)
 if(b.range){
  const bearing=atan2(b.y-p.y,b.x-p.x)
  const [u,h]=point(p,b.z??0)
  c.setLineDash([10*w,6*w])
  arc(c,u,h,b.range,b.inRange?'#77dcff52':'#ffc38ad1',1.5*w,bearing-.56,bearing+.56)
  c.setLineDash([])
 }
 const length=hypot(x-x0,y-y0)
 const path=k=>point({x:mix(p.x,b.x,k),y:mix(p.y,b.y,k)},
     mix(start,b.z??0,k)+sin(PI*k)*(b.rig?145:83))
 const count=max(5,min(62,Math.ceil(length/(14*w))))
 const phase=v.reduce?0:fract(t*3)
 c.beginPath()
 c.moveTo(x0,y0)
 for(let i=1;i<=26;i++)c.lineTo(...path(i/26))
 c.strokeStyle=col+'5f';c.lineWidth=1.5*w;c.stroke()
 for(let j=0;j<count;j++){
  const k=(j+phase)/count
  const [a,d]=path(k),[u,g]=path(min(1,k+.43/count))
  line(c,a,d,u,g,'#071726b0',3.5*w)
  line(c,a,d,u,g,col,1.75*w)
 }
 if(b.second){
  const u=atan2(b.y-p.y,b.x-p.x),back=.96*b.r
  const X=x-back*cos(u),Y=y-back*sin(u)
  c.setLineDash([6*w,5*w])
  const cut=Math.acos(.48)
  arc(c,X,Y,b.r,col+'a9',1.8*w,u+cut,u+T-cut)
  c.setLineDash([])
  arc(c,X,Y,4.8*w,col,1.35*w)
 }
 leadMarks(v,s,b,point)
 footprint(c,x,y,b.r,w,col,null,false,b.locked)
}

// Render the hot core along recorded positions, so a last-second turn
// leaves a hook in the plume. Light dies out before the smoke disperses.
function ribbon(v,s,a){
 const tr=a.trail
 if(!tr?.length)return
 const c=v.c,l=v.lens,F=styles[a.kind]||styles.dart
 const width=max(2.4,min(8,l.scale*F.size*.44)),span=v.reduce?.13:.245
 const sample=b=>l.screen(b.x,b.y,b.z-s.p.z)
 let [x,y]=sample(a)
 for(let j=tr.length-1;j>=0;j-=v.eco?2:1){
  const b=tr[j],k=1-(s.t-b.t)/span
  if(k<=0)break
  const [u,h]=sample(b),w=width*sqrt(k)
  if(visible(v,x,y,98)){
   c.globalAlpha=k*.64
   line(c,x,y,u,h,'#201725',w*2.35)
   c.globalAlpha=k*.96
   line(c,x,y,u,h,F.color,w*1.76)
   line(c,x,y,u,h,k>.61?'#fffad9':F.core,w*.7)
  }
  x=u;y=h
 }
 c.globalAlpha=1
}

// The cue is pilot-relative, even when the launcher is outside the viewport.
// One bearing for the nearest inbound, plus one for the next firing solution.
export function threat(v,s){
 const c=v.c,l=v.lens,p=s.p,t=s.t
 const [x,y]=l.screen(p.x,p.y,0),R=max(39,min(v.h*.18,l.scale*39+18))
 if(s.pulseUntil>t){
  const k=sat((s.pulseUntil-t)/.72)
  c.globalAlpha=min(1,k*5)
  for(let i=0;i<8;i++){
   const u=i*PI/4+(v.reduce?0:.58*k)
   arc(c,x,y,R-7,'#102735',5,u,u+.66)
   arc(c,x,y,R-7,'#6cffef',2.4,u,u+.66)
  }
  c.globalAlpha=1
 }
 if(v.clean)return
 const answer=s.pulseAt<=t&&returnTarget(s)
 if(answer){
  const [u,h]=l.screen(answer.m.x,answer.m.y,answer.m.z-p.z)
  const r=max(11,min(23,l.scale*16))
  for(let i=0;i<4;i++){
   const a=i*PI/2+.24
   arc(c,u,h,r,'#052434',4.6,a,a+.95)
   arc(c,u,h,r,'#99ffe6',2.2,a,a+.95)
  }
 }
 let track,launch,nearest=Infinity
 for(const a of s.ships)if(a.lock?.rocket&&a.lock.rocket!=='hammer'&&a.hp>0&&(!launch||a.lock.end<launch.lock.end))launch=a
 for(const m of s.missiles)if(m.enemy&&!m.miss&&!m.bait&&!m.mark){
  const d=hypot(m.x-p.x,m.y-p.y)
  if(d<nearest){nearest=d;track=m}
 }
 for(const a of [launch,track]){
  if(!a)continue
  const [u,h]=l.screen(a.x,a.y,a.z-p.z)
  const angle=atan2(h-y,u-x),live=a===track
  const k=live?sat(1-nearest/640):sat(1-(a.lock.end-t)/.98)
  const col=live?'#ff5743':'#ffb537',r=live?R:R+13
  const f=.17+.36*k
  arc(c,x,y,r,'#130d1cdb',5,angle-f,angle+f)
  arc(c,x,y,r,col,2.7,angle-f,angle+f)
  c.save();c.translate(x,y);c.rotate(angle)
  for(let j=0;j<(live?2:1);j++){
   const b=r+4+j*7
   c.beginPath();c.moveTo(b,-6);c.lineTo(b+6,0);c.lineTo(b,6)
   c.strokeStyle='#16111b';c.lineWidth=5;c.stroke()
   c.strokeStyle=j?'#fffad7':col;c.lineWidth=2.8;c.stroke()
  }
  if(live&&s.fixed&&!(p.flareAt>t)&&!s.hive.stand&&!s.grip){
   // Stay aligned with the actual movement condition for the flare bank.
   const aligned=cos(p.dir-atan2(p.y-a.y,p.x-a.x))>.65&&hypot(p.vx,p.vy)>=55
   c.beginPath();c.moveTo(-R+4,-6);c.lineTo(-R-4,0);c.lineTo(-R+4,6)
   c.strokeStyle='#082034';c.lineWidth=5;c.stroke()
   c.strokeStyle=aligned?'#80ffb0':'#faf4b3';c.lineWidth=2.5;c.stroke()
  }
  c.restore()
 }
}

// A short trail of expanding light rings follows a returned missile.
// The previous hot exhaust remains on the original trajectory.
function echoes(c,l,s,a){
 const tr=a.trail
 if(!tr?.length)return
 for(let j=tr.length-1;j>=0;j-=2){
  const b=tr[j],k=1-sat((s.t-b.t)/.26)
  if(!k)break
  const [x,y]=l.screen(b.x,b.y,b.z-s.p.z)
  arc(c,x,y,max(3,l.scale*(9+(1-k)*23)),'#64ffd88a',k*2.7)
 }
}
function rocket(v,s,a,obj){
 const l=v.lens,c=v.c,z=l.scale,t=s.t,F=styles[a.kind]||styles.dart
 const age=a.age??0,height=a.z??43,dir=a.dir??atan2(a.vy,a.vx)
 const [x,y]=l.screen(a.x,a.y,height-s.p.z)
 const r=F.size*max(1,.69/z),size=r*z
 if(!visible(v,x,y,6*size))return
 if(a.kind==='rebound')echoes(c,l,s,a)
 const pitch=-atan2(a.vz||0,hypot(a.vx,a.vy))
 obj('burstPod:'+F.id,a,r,height,dir+PI/2,.27*sin(age*12),pitch)
 const [u,h]=l.screen(a.x-r*cos(dir)*cos(pitch),a.y-r*sin(dir)*cos(pitch),
     height-s.p.z+r*sin(pitch))
 const dx=u-x,dy=h-y
 const flicker=v.reduce?.7:.72+.18*sin(age*89)+.10*sin(age*53)
 const spark=1-sat(age/.156)
 const thrust=1.03+flicker*1.14+spark
 const A=u+dx*thrust,B=h+dy*thrust
 // Tapered flame needles, stretched by the lens, with a bright white throat.
 const denom=hypot(dx,dy)||1,ix=-dy/denom,iy=dx/denom
 function needle(span,len,fill){
  const half=size*span
  c.beginPath()
  c.moveTo(u+half*.58*ix,h+half*.58*iy)
  c.lineTo(mix(u,A,len*.24)+half*ix,mix(h,B,len*.24)+half*iy)
  c.lineTo(mix(u,A,len),mix(h,B,len))
  c.lineTo(mix(u,A,len*.24)-half*ix,mix(h,B,len*.24)-half*iy)
  c.lineTo(u-half*.58*ix,h-half*.58*iy)
  c.closePath()
  c.fillStyle=fill
  c.fill()
 }
 needle(.21,1,F.color+'ab')
 needle(.112,.78,F.core)
 needle(.076,.48,'#ffffeb')
 glow(c,u,h,size*(1.68+spark*1.9),F.color,flicker*.84)
 glow(c,u,h,size*.79,F.core,.9)
 if(!v.reduce){
  // Concentric shock cells recede from the nozzle along the real thrust axis.
  for(let j=0;j<3;j++){
   const k=(j+.37+fract(age*18))*.21
   const X=mix(u,A,k),Y=mix(h,B,k),d=size*.138*(1-k)
   line(c,X-ix*d,Y-iy*d,X+ix*d,Y+iy*d,'#fffabeaa',max(1,d*.64))
  }
  const flare=size*(.35+spark*.8)
  line(c,u-flare,h,u+flare,h,F.core+'b5',1.17)
 }
 // Small emissive stripe for device pixels where the wing panels disappear.
 if(size<12)line(c,x+.23*dx,y+.23*dy,x-.85*dx,y-.85*dy,F.core,1.44)
 if(spark>0&&!v.reduce){
  const first=a.trail?.[0]
  const [X,Y]=first?l.screen(first.x,first.y,(first.z??height)-s.p.z):[u,h]
  glow(c,X,Y,size*(1.7+3.1*spark),'#ff923f',spark*.96)
  for(let j=0;j<6;j++){
   const k=dir+PI+(rand(j)-.5)*2.1,d=r*(1-spark)*(1.2+1.5*rand(j+1))
   const [U,V]=l.screen((first?.x??a.x)+cos(k)*d,(first?.y??a.y)+sin(k)*d,
     (first?.z??height)-s.p.z+sin(j*3.79)*d*.44)
   c.globalAlpha=spark
   line(c,U,V,mix(X,U,.73),mix(Y,V,.73),'#ffdf99',max(1,size*.11))
  }
  c.globalAlpha=1
 }
}

function countermeasure(v,s,a,obj){
 const c=v.c,l=v.lens,z=l.scale,t=s.t,age=t-a.born
 const [x,y]=l.screen(a.x,a.y,(a.z??43)-s.p.z)
 if(!visible(v,x,y,92*z))return
 const r=max(4.4,6.6*z),hue=a.enemy?'#ff4351':'#ffae43'
 const end=sat(min(a.life??1,1)*4)
 const flick=v.reduce?.93:.88+.12*sin(72*age)
 const k=flick*end
 obj('sparkSeed',a,r*.65/z,a.z??43,atan2(a.vy,a.vx)+PI/2,age*8,age*5)
 let X=x,Y=y
 const list=a.trail||[]
 if(!a.enemy&&!v.reduce){
  const cloud=smokeTiles()
  if(cloud)for(let j=0;j<list.length;j+=v.eco?4:2){
   const b=list[j],dt=t-b.t
   if(dt>.77)continue
   const [u,h]=l.screen(b.x+dt*(s.windX||0),b.y+dt*(s.windY||0),b.z+14*dt-s.p.z)
   haze(c,cloud,(a.id+j)%9,u,h,(10+dt*34)*z,.61*sat(1-dt/.77)*end)
  }
  const burst=a.drawn?sat(1-(t-a.catchAt)/.35):sat(1-age*4)
  glow(c,x,y,9*r,'#ff630d',.29+burst*.6)
  for(let i=0;i<(v.eco?6:15);i++){
   const j=i*2.4+a.id*3.1,q=fract(age*1.72+rand(j)),R=(.3+rand(j+1)*1.4)*38*q
   const [u,h]=l.screen(a.x+(cos(j)*R-a.vx*.12*q),a.y+(sin(j)*R-a.vy*.12*q),a.z+q*23-62*q*q-s.p.z)
   c.globalAlpha=k*(1-q)
   line(c,u,h,u+sin(j)*4,h-4-q*6,'#ffe49e',1.45)
   glow(c,u,h,6,'#ff9223',.52*(1-q)*end)
  }
  c.globalAlpha=1
 }
 for(let j=list.length-1;j>=0;j-=v.eco?2:1){
  const b=list[j],f=1-sat((t-b.t)/.47)
  if(f<=0)break
  const [u,h]=l.screen(b.x,b.y,(b.z??43)-s.p.z)
  c.globalAlpha=f*k*.49
  line(c,X,Y,u,h,hue,r*(.5+.66*f))
  c.globalAlpha=f*k*.98
  line(c,X,Y,u,h,'#fff2b8',max(.75,r*.46*f))
  if(j%2===0)bead(c,u+sin(31*b.t)*r*(1-f),h+r*3*(1-f),r*.27*f,'#ffb559')
  X=u;Y=h
 }
 c.globalAlpha=1
 glow(c,x,y,r*6,hue,k)
 glow(c,x,y,r*3.4,'#ffc460',k)
 c.globalAlpha=k
 bead(c,x,y,r*.58,'#fffde4')
 for(let j=0;j<4;j++){
  const u=j*PI/2+.24
  line(c,x,y,x+cos(u)*r*(j%2?1.95:2.55),y+sin(u)*r*1.9,'#ffebb0',1.08)
 }
 c.globalAlpha=1
}

function sacrifice(v,s,a){
 const l=v.lens,c=v.c,z=l.scale,age=s.t-(a.hotAt??s.t)
 const [x,y]=l.screen(a.x,a.y,(a.z??43)-s.p.z)
 const r=max(5,min(a.r||9,17)*z)
 if(!visible(v,x,y,r*5))return
 const f=v.reduce?.75:.77+.23*sin(age*27)
 glow(c,x,y,r*3.3,'#ff1114',.9*f)
 glow(c,x,y,r*1.5,'#ff3707',f)
 arc(c,x,y,r*1.19,'#ff2b21',2.3)
 bead(c,x,y,r*.39,'#ffcf66')
 for(let j=0;j<3;j++){
  const u=j*T/3+(v.reduce?0:age*4)
  arc(c,x,y,r*1.2,'#ffb452',1.6,u,u+.96)
 }
 const [X,Y]=l.screen(a.x-(a.vx||0)*.087,a.y-(a.vy||0)*.087,(a.z??43)-s.p.z)
 line(c,x,y,X,Y,'#ff342886',r*.62)
}

// The shell follows the simulation. Two thin, counter-coloured filaments
// orbit the wake in 3D while the core narrows towards the launch position.
function comet(v,s,a,obj){
 const l=v.lens,c=v.c,z=l.scale,t=s.t
 const trail=a.trail||[],n=trail.length
 const [x,y]=l.screen(a.x,a.y,a.z-s.p.z)
 const d=(a.rig?17:12)*max(1,.68/z),r=d*z
 let X=x,Y=y,U=x,V=y,I=x,J=y
 const dx0=a.tx-(a.sx??a.x),dy0=a.ty-(a.sy??a.y)
 const angle=hypot(dx0,dy0)>.01?atan2(dy0,dx0):a.dir??0
 // Match the arc continuously even between two recorded trail samples.
 const pitch=a.sz==null?0:-atan2(a.tz-a.sz+PI*cos(PI*a.age/a.duration)*(a.rig?145:83),hypot(dx0,dy0))
 const life=a.rig?.41:.29
 for(let j=n-1;j>=0;j--){
  const b=trail[j],age=max(0,t-(b.t??(t-(n-j)/60))),k=age/life
  if(k>1)break
  const [u,h]=l.screen(b.x,b.y,b.z-s.p.z)
  const f=1-k
  const theta=age*34+(v.reduce?0:t*8),radius=d*sin(k*PI)*.77
  const dx=radius*sin(theta)*sin(angle),dy=-radius*sin(theta)*cos(angle),dh=radius*cos(theta)
  const [aa,bb]=l.screen(b.x+dx,b.y+dy,b.z+dh-s.p.z)
  const [cc,dd]=l.screen(b.x-dx,b.y-dy,b.z-dh-s.p.z)
  c.globalAlpha=f*.39
  line(c,X,Y,u,h,'#145eff',r*1.35*f)
  c.globalAlpha=f
  line(c,X,Y,u,h,'#46bcff',r*.55*f)
  line(c,X,Y,u,h,'#e1ffff',r*.27*f)
  line(c,U,V,aa,bb,'#9bffff',max(.8,r*.12*f))
  line(c,I,J,cc,dd,'#7f9dff',max(.8,r*.12*f))
  if(j%2===0)glow(c,u,h,r*1.87,'#226aff',.54*f)
  X=u;Y=h;U=aa;V=bb;I=cc;J=dd
 }
 c.globalAlpha=1
 if(!visible(v,x,y,5*r))return
 obj('haloShell:'+(a.rig?1:0),a,d,a.z,angle+PI/2,a.age*7,pitch)
 glow(c,x,y,3.8*r,'#154bff',.86)
 glow(c,x,y,2.1*r,'#37d8ff',.77)
 const flash=v.reduce?.7:.68+.22*sin(t*24)
 line(c,x-r*1.53,y,x+r*1.53,y,'#b3ecff68',r*.08)
 bead(c,x,y,r*flash*.41,'#edffff')
}

export function salvoArt(v,s,obj,point,dt){
 const c=v.c
 c.save()
 c.lineCap='round'
 c.setTransform(v.dpr,0,0,v.dpr,0,0)
 for(const a of s.plumes||[])wake(v,s,a,styles[a.kind]||styles.dart)
 for(const a of s.missiles||[])wake(v,s,a,styles[a.kind]||styles.dart)
 for(const a of s.missiles||[])ribbon(v,s,a)
 for(const a of s.missiles||[])rocket(v,s,a,obj)
 const burst=s.flareBurst
 if(burst&&s.t-burst.t<.39&&!v.reduce){
  const f=(s.t-burst.t)/.39
  for(const d of [-1,1]){
   const u=burst.dir+PI+d*.51
   const [x,y]=v.lens.screen(burst.x+(17+f*62)*cos(u),burst.y+(17+f*62)*sin(u),burst.z-s.p.z+15*f)
   glow(c,x,y,43*(1+f),'#ff770f',.73*(1-f))
   glow(c,x,y,20,'#fffada',.87*(1-f))
  }
 }
 for(const a of s.decoys||[])countermeasure(v,s,a,obj)
 for(const a of s.comets||[])comet(v,s,a,obj)
 for(const a of s.ships||[])if(a.sacrifice)sacrifice(v,s,a)
 for(const a of s.hive?.fly||[])if(a.sacrifice)sacrifice(v,s,a)
 c.restore()
 if(v.bombSight||s.comets?.length||s.barrages?.length||s.fronts?.length){
  c.save()
  c.lineCap='round'
  sight(v,s,point)
  c.restore()
 }
}
