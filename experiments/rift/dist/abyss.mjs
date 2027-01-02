// Pelagic organism. The mantle faces local -Y. All game coordinates are in metres.
// The arms share a single transient vertex stream. Each cross-section transports
// the previous frame of the curve, so a limb can loop without an axial flip.
const {sin,cos,hypot,atan2,PI,min,max,abs}=Math
const TAU=2*PI,sat=u=>max(0,min(1,u)),ease=u=>sat(u)**2*(3-2*sat(u))
const plus=(p,n,d=1)=>[p[0]+n[0]*d,p[1]+n[1]*d,p[2]+n[2]*d]
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
const unit=([x,y,z])=>{const d=hypot(x,y,z)||1;return [x/d,y/d,z/d]}
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const mix=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k]
const radial=(u,z=0)=>[cos(u),sin(u),z]
const skin=5,lit=1,ink=0x180d24,sangria=0x681b41,ivory=0xffdfa9,gum=0xd83a49
function azimuth(curve,i){
 return unit(sub(curve[min(curve.length-1,i+1)],curve[max(i-1,0)]))
}
function frame(d,last){
 const a=unit(cross(d,last)),b=cross(a,d)
 return [b,a]
}
function surfaces(h,first,last,ref,col,mat=skin){
 for(let j=0;j<last.length;j++){
  const n=(j+1)%last.length,c=typeof col==='function'?col(j):col
  h.tri(first[j],first[n],last[n],ref,c,mat)
  h.tri(first[j],last[n],last[j],ref,c,mat)
 }
}
function sphere(h,p,rad,col,mat=skin,n=14,m=8){
 let prev
 for(let k=0;k<=m;k++){
  const a=PI*(k/m-.5),r=cos(a),row=[]
  for(let j=0;j<n;j++){
   const u=TAU*j/n
   row.push([p[0]+rad[0]*cos(u)*r,p[1]+rad[1]*sin(u)*r,p[2]+rad[2]*sin(a)])
  }
  if(k)surfaces(h,prev,row,p,col,mat)
  prev=row
 }
}
// Horns, vascular ribs and the lips of the eyes. Each row has its own radius.
function spine(h,rows,colors,n=7,mat=skin){
 let prev,up=abs(azimuth(rows,0)[2])>.94?[1,0,0]:[0,0,1]
 for(let i=0;i<rows.length;i++){
  const p=rows[i],d=azimuth(rows,i),[A,B]=frame(d,up),row=[]
  up=A
  for(let j=0;j<n;j++){
   const u=j*TAU/n
   row.push(plus(plus(p,A,p[3]*cos(u)),B,(p[4]??p[3])*sin(u)))
  }
  if(i)surfaces(h,prev,row,mix(p,rows[i-1],.5),typeof colors==='number'?colors:colors[i-1],mat)
  prev=row
 }
}
function mantle(h,cheap){
 const n=cheap?18:32
 const core=[0,.18,.04]
 let prev
 // Raised ridges break the rear silhouette, the frontal roof recedes under the throat.
 for(const [y,w,z,r,c] of [[-.94,.04,.05,.04,ink],[-.69,.55,.09,.27,0x46152d],[-.41,.84,.05,.36,sangria],
  [-.1,.9,.09,.44,0x972d4a],[.2,.83,.11,.44,0x611c3d],[.55,.67,.12,.43,sangria],[.89,.44,.13,.31,0x541a34],
  [1.12,.25,.12,.22,0x451436],[1.32,.08,.07,.07,0x3c122c],[1.38,0,.06,0,ink]]){
   const row=Array.from({length:n},(_,i)=>[w*cos(i*TAU/n),y,z+r*sin(i*TAU/n)])
   if(prev)surfaces(h,prev,row,core,i=>i<n*.5?c:0x43172f)
   prev=row
 }
 // Overlapping black-cherry scutes with recessed, living seams.
 for(let j=0;j<6;j++){
  const y=-.13+j*.184,k=1-.46*(j/5)**1.5
  for(const s of [-1,1]){
   const shell=(t,b)=>[s*(.035+.806*t)*k,y-.016*t+.125*t*t+b*(.24+.025*t),.708-.16*(j/5)**2-.31*t*t-.064*t+.074*b-.05*b*b]
   const edge=[],rim=[],cut=[],gap=[]
   const steps=cheap?6:11
   for(let i=0;i<=steps;i++){
    const t=i/steps,q=shell(t,1)
    edge.push(shell(t,0));rim.push(q)
    cut.push(plus(q,[0,.016,-.038]));gap.push(plus(q,[0,.023,-.067]))
   }
   for(let i=0;i<steps;i++){
    const pairs=[[edge,rim,i<steps*.12?0x832040:j%2?0x472441:0x582342,skin],[rim,cut,0xbe555e,skin],[cut,gap,i%5?0xde4429:0xff9a41,lit]]
    for(const [a,b,col,mat] of pairs){
     const ref=[a[i][0],y-.6,-.35]
     h.tri(a[i],a[i+1],b[i],ref,col,mat);h.tri(a[i+1],b[i],b[i+1],ref,col,mat)
    }
   }
   if(!cheap){
    // Veins climb onto the shell. They stand proud enough to catch highlights from a low camera.
    const rib=(u,b,r)=>{const a=shell(u,b);return [a[0],a[1],a[2]+.024,r]}
    spine(h,[rib(.041,.35,.006),rib(.26,.26,.014),rib(.49,.18,.012),rib(.74,.08,0)], [0xf46544,0xc34041,0x762443],5,lit)
    for(const t of [.2,.39,.58,.77])sphere(h,plus(shell(t,.74),[0,0,.018]),[.024,.033,.019],0x380d23,skin,5,3)
   }
   spine(h,[[s*.55*k,y+.07,.38,.14],[s*.76*k,y+.15,.41,.13],[s*.87*k,y+.33,.52,.057],[s*.97*k,y+.57,.55,0]], [0x401534,0x7d344b,0xdf986f],cheap?4:7)
  }
  if(!cheap)sphere(h,[0,y+.147,.686-.16*(j/5)**2],[.042,.059,.053],j%2?0xffba57:gum,lit,7,5)
 }
 for(const s of [-1,1]){
  // Fin rays and recurved jaw spurs. These keep the head readable at map scale.
  for(let i=0;i<3;i++){
   const y=-.18+i*.24
   spine(h,[[s*.61,y,.05,.18],[s*.89,y+.07,.09,.107,.166],[s*1.04,y+.21,.16,.052,.09],[s*1.14,y+.44,.32,0]], [sangria,0x39132a,0xe68c62],cheap?5:7)
  }
  spine(h,[[s*.56,-.39,.11,.214],[s*.68,-.68,.17,.146],[s*.65,-.94,.26,.086],[s*.51,-1.13,.37,.036],[s*.37,-1.19,.47,0]], [ink,0x71273a,0xde8f66,ivory],cheap?6:11)
  // Eyes are inset behind the brows. The slit and highlight stay legible when the camera rolls.
  for(let i=0;i<3;i++){
   const x=s*(.565+i*.117),y=-.447+i*.123,z=.373-.039*i,r=[.124,.068,.052][i]
   sphere(h,[x,y,z],[1.21*r,1.35*r,.8*r],ink,skin,cheap?9:14,6)
   sphere(h,[x,y,z+.38*r],[1.04*r,.93*r,.61*r],0xe82f17,lit,cheap?8:14,6)
   sphere(h,[x,y-.1*r,z+.84*r],[.60*r,.62*r,.26*r],0xff9726,lit,8,4)
   if(!i){
    sphere(h,[x,y-.14*r,z+1.04*r],[.24*r,.91*r,.16*r],0x1e0319,skin,9,6)
    sphere(h,[x-.31*r,y-.38*r,z+1.12*r],[.175*r,.21*r,.13*r],0xfffbce,lit,7,5)
   }
  }
  // A hooked orbital hood ties the eye sockets to the head shield.
  spine(h,[[s*.327,-.54,.48,.046],[s*.434,-.415,.519,.084],[s*.558,-.32,.529,.081],[s*.705,-.255,.49,.044],[s*.873,-.163,.438,0]],[0x321021,0x461231,0x78203d,0xc88360],cheap?6:11)
  spine(h,[[s*.34,-.53,.39,.045],[s*.443,-.28,.541,.102],[s*.651,-.165,.527,.114],[s*.795,-.09,.446,.073],[s*.963,.034,.537,0]], [0x6a223b,0x7c2d42,0x662339,0xcd7955],cheap?5:8)
 }
 return h.data
}
// A double iris of chitin and ivory. The throat pulses independently of the mantle.
function jaws(h,cheap){
 const n=cheap?24:48
 let prev
 for(const [r,z,col] of [[.012,.12,ink],[.34,.173,0x300920],[.64,.32,0x310417],[.74,.492,0xb51f38],[.87,.49,0xa1213d],[1,.22,sangria],[1.04,-.03,0x44112c]]){
  const row=Array.from({length:n},(_,i)=>[r*cos(i*TAU/n),r*sin(i*TAU/n),z+.036*sin(6*i*TAU/n)])
  if(prev)surfaces(h,prev,row,[0,0,-.8],col)
  prev=row
 }
 h.disc(0,0,.126,.315,.041,0x1a031c,skin,16)
 sphere(h,[0,0,.174],[.167,.167,.052],0xe21c22,lit,11,5)
 for(let j=0;j<16;j++){
  const theta=TAU*j/16
  const p=(r,u,z,w)=>[r*cos(theta+u),r*sin(theta+u),z,w]
  spine(h,[p(.823,0,.418,.13),p(.743,.063,.582,.095),p(.591,.124,.571,.056),p(j%2?.451:.315,.21,.376,0)], [0xa45244,0xe1906c,ivory],cheap?4:6)
  if(!cheap)spine(h,[p(.533,.25,.272,.072),p(.436,.19,.365,.039),p(.295,.119,.321,0)], [0xa61e32,ivory],5)
 }
 return h.data
}
export function buildAbyss(h,type,id){
 if(type==='mantle')return mantle(h,id===1)
 if(type==='gullet')return jaws(h,id===1)
 return null
}

// Dynamic vertices are in world axes relative to the mantle. A single upload
// also carries the two rows of papillae and the calcareous tips of all limbs.
const metres=440
class Stream{
 constructor(){
  this.data=new Float32Array(30*11700)
  this.rows=[new Float32Array(10*14),new Float32Array(10*14)]
  this.index=0
 }
 quad(a,b,i,j){
  const dst=this.data
  let k=this.index
  for(let n=0;n<6;n++){
   const r=n===0||n===1||n===3?a:b,u=n===1||n===3||n===4?j:i
   for(let q=0;q<9;q++)dst[k++]=r[u+q]
   // Material is a category. Interpolating skin (5) with light (1)
   // would select the water shader and discard pixels inside a sucker.
   dst[k++]=a[i+9]
  }
  this.index=k
 }
 join(n,flip=false){
  const a=this.rows[flip?1:0],b=this.rows[flip?0:1]
  for(let i=0;i<n;i++)this.quad(a,b,i*10,((i+1)%n)*10)
 }
}
const rings={}
for(const n of [4,6,7,11]){
 const row=rings[n]=new Float32Array(3*n)
 for(let k=0;k<n;k++){
  const theta=TAU*k/n
  row[3*k]=cos(theta);row[3*k+1]=sin(theta);row[3*k+2]=1+.029*cos(theta*3)
 }
}
function around(A,B,u){return [A[0]*cos(u)+B[0]*sin(u),A[1]*cos(u)+B[1]*sin(u),A[2]*cos(u)+B[2]*sin(u)]}
function cup(mesh,o,d,A,r,n){
 const B=cross(d,A),circle=rings[n]
 // Extruded ivory lip narrowing to a dark, recessed pupil.
 for(let j=0;j<3;j++){
  const radius=j===0?.97*r:j===1?r:.573*r,dz=j===0?0:j===1?r*.53:r*.48
  const row=mesh.rows[j%2],col=j===0?0x9c2538:j===1?0xff7730:0x330e22
  for(let k=0;k<n;k++){
   const C=circle[3*k],S=circle[3*k+1],q=k*10
   for(let axis=0;axis<3;axis++){
    const v=C*A[axis]+S*B[axis]
    row[q+axis]=(o[axis]+d[axis]*dz+v*radius)/metres
    row[q+axis+3]=j===1?.8*d[axis]+.6*v:d[axis]
   }
   row[q+6]=(col>>16)/255;row[q+7]=(col>>8&255)/255;row[q+8]=(col&255)/255;row[q+9]=j===1?lit:skin
  }
  if(j)mesh.join(n,j%2===0)
 }
}
// The first cuts remove a wrapping limb. Keep one working pair at low HP.
const severOrder=[7,2,1,8,4,3,6,5]
const offsets=[-.32,.32,-1.05,1.05,-1.81,1.81,-2.61,2.61]
function tentacle(mesh,origin,dir,j,clock,prey,grasp,lo,cut,tear,burn){
 const pair=j>>1,side=j%2?1:-1,phase=(j+5)*3.71+clock*2.83
 const lash=grasp*(pair===0?1:pair===1?.79:0),angle=dir+offsets[j]
 const length=pair===0?220:pair===1?210:pair===2?194:176
 const count=lo?19:31,n=lo?7:11,path=[],sections=[],start=plus(origin,radial(angle),38)
 const end=cut?.34:1
 let last=start
 const preyAngle=prey?atan2(prey[1]-start[1],prey[0]-start[0]):angle
 const normal=radial(preyAngle+PI/2)

 // Maintain resting length by integrating a travelling curvature wave from base to tip.
 for(let i=0;i<=count;i++){
  const u=i/count*end
  const curl=side*(.483*sin(6.7*u+phase*.47)+.56*sin(9.2*u-clock*2.67+j*11.7)*u+.27*cos(j+clock*1.14)+2.45*ease((u-.785)/.215))
  const az=angle+curl
  if(i)last=plus(last,radial(az,.5*sin(6*u-clock*2.35+j*8.34)+.18*side),end*length/count)
  let q=[last[0],last[1],max(-42,last[2])]
  if(prey&&lash){
   // First pair crosses the victim from above and below, then winds around its hull.
   const k=pair?ease(u/.91):sat(u/.68),loop=sat((u-.68)/.32),w=loop*TAU*.86+side*PI*.5+sin(clock*3.1)*.32
   const dest=plus(prey,normal,side*(pair?85:27))
   const arch=sin(k*PI)*(pair?53:47)
   const aim=plus(mix(start,dest,k),normal,side*(arch+sin(2*PI*k+phase)*sin(k*PI)*17))
   aim[2]+=sin(k*PI)*((pair?15:32)+sin(phase+k*6)*15)
   const around=plus(prey,normal,sin(w)*(27-loop*6))
   around[2]+=cos(w)*(21-loop*3)
   const final=plus(around,radial(preyAngle),(loop-.35)*31)
   const coil=pair?plus(aim,normal,side*37*ease(loop)):mix(aim,final,ease((u-.57)/.17))
   q=mix(q,coil,lash)
  }
  if(tear>0){
   const f=u>.34?1:0
   q=plus(q,radial(angle+.7*side),tear*185*f)
   q[2]=max(-52,q[2]+f*tear*(210-330*tear))
  }
  path.push(q)
 }
 let up=[0,0,1]
 for(let i=0;i<=count;i++){
  const u=i/count*end,pathPoint=path[i]
  const torn=tear&&u>.34&&(i-1)/count<=.34
  const d=torn?unit(sub(path[i+1],path[i])):azimuth(path,i)
  const [A,B]=frame(d,up)
  up=A
  const twist=side*(1.26*sin(phase*.47+5.23*u)+1.08+.28*cos(phase+u*5))
  const r=(2.6+16*(1-u)**1.16)*(1+.067*sin(phase+u*37)+.047*cos(u*63))*(tear&&u>.34?1-ease((tear-.54)/.42):1)*(cut&&i===count?.26:1)*(u>.914?max(0,(1-u)/.086):1)
  const row=mesh.rows[i%2],ct=cos(twist),st=sin(twist)
  const circle=rings[n]
  for(let k=0;k<n;k++){
   const C=circle[3*k],S=circle[3*k+1],cr=ct*C-st*S,sr=st*C+ct*S
   const x=A[0]*cr+B[0]*sr,y=A[1]*cr+B[1]*sr,z=A[2]*cr+B[2]*sr
   const index=min(k,n-k)
   const col=(cut&&i>=count-1)||burn&&abs(u-.34)<.05?0xff4a21:u>.913?(u>.96?ivory:0xdd995b):index<2?0xa82f48:index===2?0x5b1735:index===3?0xb23556:0x421632
   const shine=.88+.094*cos(u*101+phase*.13)+.048*sin(i*.45+k*1.72)
   const j=k*10,radius=r*circle[k*3+2]
   row[j]=(pathPoint[0]+x*radius)/metres;row[j+1]=(pathPoint[1]+y*radius)/metres;row[j+2]=(pathPoint[2]+z*radius)/metres
   row[j+3]=x;row[j+4]=y;row[j+5]=z
   row[j+6]=(col>>16)*shine/255;row[j+7]=(col>>8&255)*shine/255;row[j+8]=(col&255)*shine/255;row[j+9]=((cut&&i>=count-1)||burn&&abs(u-.34)<.05)?lit:skin
  }
  if(i&&!torn)mesh.join(n,i%2===0)
  if(!cut&&!(tear&&tear>.56)&&u>.047&&u<.89&&i%(lo?3:2)===0){
   for(let sign=lo?1:-1;sign<=1;sign+=2){
    const v=around(A,B,twist+(lo?0:sign*.48))
    sections.push([plus(plus(pathPoint,v,r*.88),d,sign*r*.139),v,d,r*(lo?.54:.384)])
   }
  }
 }
 for(const [p,v,d,r] of sections)cup(mesh,p,v,d,r<1.6?1.6:r,lo?4:6)
}
const streams=new WeakMap()
function arc(c,x,y,r,w,a,b,col){
 c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()
}
function bleed(c,x,y,r,col,a){
 const f=c.createRadialGradient(x,y,0,x,y,r)
 f.addColorStop(0,col);f.addColorStop(.31,col+'77');f.addColorStop(1,col+'00')
 c.save();c.globalAlpha=a;c.globalCompositeOperation='lighter';c.fillStyle=f;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
export function leviathan(v,s,obj,point){
 const b=s.beast
 if(!b)return
 const l=v.lens,c=v.c,t=s.t,z=l.scale,p=s.p,e=s.entryScene||0
 if(hypot(l.x-b.x,l.y-b.y)>s.viewRange+550)return
 const prey=e?s.ships.find(a=>a.id===s.victim):s.grip?p:b.wind>0?s.ships.find(a=>a.id===b.hunt)||p:null
 const grasp=prey?(e?ease((e-.73)*1.12):s.grip?1:ease((b.wind-.07)/1.01)):0
 const hurt=t-(b.hitAt??-10),recoil=hurt<.48?sin(hurt*18.6)*Math.exp(-hurt*6.2):0
 const wound=b.wound??b.dir??0
 const o={x:b.x-15*recoil*cos(wound),y:b.y-15*recoil*sin(wound)}
 const h=57+4.4*cos(t*2.82)+5.8*recoil,k=78+2.7*sin(t*3.1)+5*grasp
 const dir=(b.dir||0)+.087*sin(t*1.82)+.19*recoil
 const A=dir+PI/2,shudder=.047*sin(t*4.5)+recoil*.16
 const lo=v.eco||z<.69
 const flash=max(0,.095-hurt)*1.08
 const health=sat(b.hp/281)
 const lost=min(6,b.lost||0),cutAge=t-(b.severAt??-10)
 const color=health>.45?[1,1,1]:[1.16,.71,.62]
 let stream=streams.get(v)
 if(!stream){stream=new Stream();streams.set(v,stream)}
 stream.index=0
 const delta=prey?[prey.x-o.x,prey.y-o.y,(prey.z??43)-h]:null
 for(let j=0;j<8;j++){
  const cut=severOrder[j]<=lost
  const tear=cut&&severOrder[j]===lost&&cutAge<.96
  tentacle(stream,[0,0,-8],dir,j,t,delta,grasp,lo,cut&&!tear,tear?cutAge:0,tear)
 }
 obj(stream.data.subarray(0,stream.index),o,metres,h,0,0,0,flash*.53,color)
 obj('mantle:'+(lo?1:0),o,k,h,A,shudder,-.034*cos(t*3),flash,color)
 const depth=.641*k,mouth={x:o.x+cos(dir)*depth,y:o.y+sin(dir)*depth}
 const jaw=1+.088*sin(t*5.2)+grasp*.19-recoil*.12
 obj('gullet:'+(lo?1:0),mouth,.489*k*jaw,h+.33*k,A+.098*sin(t*3.71)+grasp*.14,shudder,.34+grasp*.55+.07*sin(t*6),flash)
 const [x,y]=point({x:mouth.x+cos(dir)*13*grasp,y:mouth.y+sin(dir)*13*grasp},h+.42*k)
 bleed(c,x,y,32*jaw,'#ff401e',.31+.22*grasp)
 const [X,Y]=point(o,h)
 // Broken outer arc tracks remaining vitality. Pulse direction telegraphs the lunge.
 if(health<.995||grasp>.03){
  arc(c,X,Y,k*1.24,4/z,-2.86,-.28,'#1b092dcc')
  arc(c,X,Y,k*1.24,2.1/z,-2.86,-2.86+2.58*health,'#fc5776')
 }
 if(s.grip){
  const r=52+4*cos(t*9)
  arc(c,p.x,p.y,r,5/z,-PI/2,-PI/2+TAU*sat(s.grip/4),'#ff4328')
  arc(c,p.x,p.y,r+7,2/z,-PI/2,-PI/2+TAU*sat(s.cut||0),'#89fff6')
 }else if(!e&&grasp>.07&&prey===p){
  const a=atan2(Y-p.y,X-p.x)
  arc(c,p.x,p.y,38+20*(1-grasp),2.6/z,a-.88,a+.88,'#ffb959')
 }
}

