// One streamed mesh per flock. Each dart has a ridge, two hinged blades
// and a luminous keel. Steering controls its bank, altitude and local heading.
import {geometry} from './yard.mjs'
import {light,line,disk,ring} from './view.mjs'
const {cos,sin,PI,min,max,floor,atan2,abs,hypot}=Math,T=PI*2
const sat=x=>min(1,max(0,x)),mix=(x,y,k)=>x+(y-x)*k,fract=v=>v-floor(v)
const seed=i=>fract(sin(i*12.971+.481)*5471.393)
const cool=[[.028,.12,.19,0],[.05,.44,.53,0],[.34,.83,.85,0],[.92,.94,.83,0],[.23,1,.95,1],[.98,.61,.18,1]]
const warm=[[.082,.031,.087,0],[.44,.071,.071,0],[.94,.165,.075,0],[.91,.54,.24,0],[1,.21,.062,1],[1,.62,.22,1]]
class Flock{
 constructor(count){this.a=new Float32Array(count*30*12);this.p=new Float32Array(33)}
 start(p){this.idx=0;this.o=p}
 vertex(i,x,y,z){
  const u=this.p,k=i*3
  u[k]=this.x+this.f*x-this.b*y;u[k+1]=this.y+this.b*x+this.f*y
  u[k+2]=this.z+this.r*z
 }
 tri(i,j,k,col){
  const p=this.p,b=this.a,m=this.colors[col]
  i*=3;j*=3;k*=3
  const x=p[j]-p[i],y=p[j+1]-p[i+1],z=p[j+2]-p[i+2]
  const u=p[k]-p[i],v=p[k+1]-p[i+1],w=p[k+2]-p[i+2]
  const a=y*w-z*v,d=z*u-x*w,e=x*v-y*u,l=(e<0?-1:1)/Math.sqrt(a*a+d*d+e*e+.00000001)
  let t=this.idx
  for(let n=0;n<3;n++){
   const h=n===0?i:n===1?j:k
   b[t++]=p[h];b[t++]=p[h+1];b[t++]=p[h+2]
   b[t++]=a*l;b[t++]=d*l;b[t++]=e*l
   b[t++]=m[0];b[t++]=m[1];b[t++]=m[2];b[t++]=m[3]
  }
  this.idx=t
 }
 body(x,y,z,r,dir,bank,beat,red,gem){
  this.x=x-this.o.x;this.y=y-this.o.y;this.z=z-this.o.z
  this.r=r;this.f=r*cos(dir);this.b=r*sin(dir);this.colors=red?warm:cool
  this.vertex(0,1.3,0,0);this.vertex(1,-.59,.48,bank*.32);this.vertex(2,-.59,-.48,-bank*.32)
  this.vertex(3,-.24,0,.47);this.vertex(4,-1.12,0,.05)
  const reach=red?1.32:1
  this.vertex(5,-.88,reach,beat+bank);this.vertex(6,-.88,-reach,beat-bank)
  this.tri(0,1,3,gem?3:2);this.tri(0,3,2,1);this.tri(3,1,4,0);this.tri(3,4,2,1)
  this.tri(0,5,1,1);this.tri(0,2,6,gem?3:0)
  this.vertex(7,.71,0,.25);this.vertex(8,-.4,.2,.53);this.vertex(9,-.4,-.2,.53)
  this.tri(7,8,9,gem?5:4)
  if(red){
   this.tri(1,5,4,0);this.tri(2,4,6,0)
   this.vertex(10,-1.26,0,.43)
   this.tri(10,9,8,4)
  }
 }
 flush(obj){if(this.idx)obj(this.a.subarray(0,this.idx),this.o,1,this.o.z)}
}
function ribbon(c,points,width,color){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0])
 for(let i=1;i<points.length-1;i++){
  const a=points[i],b=points[i+1]
  c.quadraticCurveTo(...a,(a[0]+b[0])*.5,(a[1]+b[1])*.5)
 }
 c.lineTo(...points.at(-1));c.stroke()
}
export function host(v,s,obj,point){
 const p=s.p,c=v.c,t=s.t,z=v.lens.scale,h=s.hive
 const cloud=v.hostile8??=new Flock(190)
 cloud.start(p)
 for(const a of h.fly)if(a.hp>0){
  const u=a.id+t*10,dir=atan2(a.vy,a.vx),high=a.z>87
  const [x,y]=point(a),r=(high?10.3:8.7)*max(1,.79/z)
  cloud.body(a.x,a.y,a.z,r,dir,(a.bank||0)+.13*sin(u*.32),.45*sin(u),true,a.kind===2)
  const q=point({x:a.x-a.vx*.12,y:a.y-a.vy*.12},a.z-8)
  const color=high?'#ff3e86':'#ff421c'
  line(c,x,y,...q,color+'76',2.2/z)
  light(c,x,y,r*2.7,color,.61);disk(c,x,y,1.24/z,'#fff2c3')
 }
 cloud.flush(obj)
}
export function murmuration(v,s,obj,point,dt){
 const c=v.c,h=s.hive,p=s.p,t=s.t,z=v.lens.scale
 const live=h.left>0,rush=live?h.surge:null,ramp=rush?1:live?sat((t-h.born)/.62):1-sat((t-h.fold)/.69)
 if(!live&&!(ramp>0)){v.cloud=null;return}
 const k=ramp*ramp*(3-2*ramp),f=h.feast,scope=h.squeeze?.65:1
 const cap=v.eco?332:816,base=v.eco?146:342
 const n=min(cap,floor(base+(cap-base)*h.mass/55)),size=(73+h.mass*1.12)*scope
 const verts=geometry('hero:-1:1:azure'),rot=p.dir+PI/2
 const particles=v.cloud??=[],C=cos(rot),S=sin(rot)
 const swarm=v.swarm8??=new Flock(832)
 swarm.start(p)
 const [X,Y]=point(p)
 light(c,X,Y,size*1.78,'#42dfff',.25)
 const energy=(live?sat((.85-(t-h.born))/.85):ramp)
 if(energy>.05){
  light(c,X,Y,105*energy,'#a6ffed',energy*.63)
  for(let j=0;j<9;j++){
   const a=j*2.39+energy*.67,r=26+(1-energy)*(63+22*sin(j))
   line(c,X+cos(a)*r,Y+sin(a)*r*.72,X+cos(a)*(r+18),Y+sin(a)*(r+18)*.72,'#b4ffed90',1.65/z)
  }
 }
 const ds=min(.061,max(.002,dt))
 const tail=h.trace,age=min(1,(t-(tail.at(-1)?.t??t))/.05)
 const at=i=>tail[min(tail.length-1,max(0,i))]||p
 // Three flying ribbons bend around the recorded pilot track. The leading
 // edge stays on the reticle, the tail catches up after changes in heading.
 for(let j=0;j<n;j++){
  const u=seed(j),b=seed(j+311),a=2.399963*j+t*(3.92+u),wing=j%3
  const m=floor(verts.length/10*b)*10,px=verts[m]*.74,py=verts[m+1]*.74
  const x0=p.x+px*C-py*S,y0=p.y+px*S+py*C,z0=p.z+verts[m+2]*.74
  const q=particles[j]??={x:x0,y:y0,z:z0,vx:0,vy:0,vz:0}
  const off=max(0,tail.length-1-17*u*u+age),i=floor(off),l=off-i
  const head=at(i),end=i===tail.length-1?p:at(i+1),prev=at(i-2),next=at(i+2)
  const ahead=hypot(next.x-prev.x,next.y-prev.y)>1?atan2(next.y-prev.y,next.x-prev.x):p.dir
  const phase=t*3.47-5.3*u+wing*T/3+b*.28+sin(t*1.84+u*5)*.8
  const span=size*(.35+.77*sin(PI*u))*(.63+b*.27)
  const along=size*(.94-1.92*u+.155*cos(a))
  const across=span*cos(phase)+.087*size*sin(a)
  let tx=mix(head.x,end.x,l)+along*cos(ahead)-across*sin(ahead)
  let ty=mix(head.y,end.y,l)+along*sin(ahead)+across*cos(ahead)
  let tz=p.z+span*.71*sin(phase)+size*.102*cos(a)
  if(rush){
   const angle=rush.dir,dist=83-u*370,twist=wing*T/3+u*5.4+t*6.4
   const spread=(19+92*sin(PI*u))*(.4+.74*b)
   const side=spread*cos(twist)+12*sin(a)
   tx=p.x+dist*cos(angle)-side*sin(angle)
   ty=p.y+dist*sin(angle)+side*cos(angle)
   tz=p.z+spread*.65*sin(twist)
   q.x=tx;q.y=ty;q.z=tz;q.vx=cos(angle)*775;q.vy=sin(angle)*775
  }else if(f&&j%6!==0){
   const w=(f.r+10+size*.23)*(.56+.78*b),r=t*(4.93+u)+j*2.4
   tx=f.x+cos(r)*w;ty=f.y+sin(r)*w;tz=f.z+sin(r*2+u*6)*w*.73
  }
  const link=particles[j>=9?j-9:j],drag=1-Math.exp(-ds*17)
  for(const axis of ['x','y','z']){
   const target=axis==='x'?tx:axis==='y'?ty:max(9,tz),vel='v'+axis
   const align=link!==q?(link[vel]-q[vel])*.057:0
   q[vel]+=((target-q[axis])*13-q[vel]+align)*drag
   q[axis]+=q[vel]*ds
  }
  const x=rush?tx:mix(x0,q.x,k),y=rush?ty:mix(y0,q.y,k),height=rush?tz:mix(z0,q.z,k),gem=j%11===2
  const [ex,ey]=point({x,y},height)
  const r=(2.7+2.6*b)*(gem?1.39:1)*max(1,.77/z)*(.56+.44*k)
  swarm.body(x,y,height,r*(rush?1.31:1),atan2(q.vy,q.vx),.61*sin(a),.26*cos(j+t*15),false,gem)
  if(j%4===0){
   const su=point({x:x-.024*k*q.vx,y:y-.024*k*q.vy},height-.024*k*q.vz)
   line(c,ex,ey,...su,gem?'#ffc061be':'#77fdff58',1.18/z)
  }
  if(j%9===1)light(c,ex,ey,r*4,gem?'#ffbc30':'#12efd9',.44)
  if(j%17===1&&k>.5){
   const path=q.path??=[]
   path.push({x,y,z:height});if(path.length>5)path.shift()
   if(path.length>1)ribbon(c,path.map(o=>point(o)),1.28/z,gem?'#ffd28085':'#8cfff979')
  }
 }
 swarm.flush(obj)
 if(h.screen&&live){
  // Glowing outriders trace short wakes as the shield reforms.
  for(let j=0;j<(v.eco?6:11);j++){
   const pts=[],q=j*2.4+t*1.67
   for(let i=0;i<=7;i++){
    const u=q-i*.058,r=size*(1.12+.18*sin(u*3+j))
    pts.push(point({x:p.x+r*cos(u),y:p.y+r*sin(u)*.91},p.z+sin(u*2.1+j)*r*.44))
   }
   ribbon(c,pts,3.8/z,'#3eefff36');ribbon(c,pts,1.08/z,'#a4fff8b6')
   light(c,...pts[0],14/z,'#41fdf9',.7);disk(c,...pts[0],1.46/z,'#edffff')
  }
 }
}
