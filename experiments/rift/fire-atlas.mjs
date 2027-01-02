// Tiled plume simulation. Store a complete cycle in sRGB with straight alpha.
import {execFileSync as run} from 'node:child_process'
const {min,max,sin,cos,floor,exp,PI,hypot}=Math
const W=112,H=144,N=64,D=W*8,buf=Buffer.alloc(W*H*4*N)
const sat=x=>min(1,max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x))
let a=new Float32Array(W*H),b=a.slice(),seed=88325
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const vortices=Array.from({length:48},(_,i)=>({x:W*(.18+.64*rand()),id:rand(),phase:rand()*PI*2,r:3+rand()*12,strength:(i%2?1:-1)*(.5+2*rand())}))
function sample(x,y){
 x=max(0,min(W-1.0001,x));y=min(H-1.0001,max(0,y))
 const j=floor(y),k=floor(x),u=x-k,i=W*j+k,f=y-j
 return (a[i]*(1-u)+a[i+1]*u)*(1-f)+(a[i+W]*(1-u)+a[i+1+W]*u)*f
}
const X=a.slice(),Y=a.slice()
for(let n=-N;n<N;n++){
 const t=2*PI*n/N
 X.fill(0);Y.fill(0)
 for(const q of vortices){
  const u=(n/N*2+q.id+2)%1,h=H*(1-u),w=q.x+sin(t*3+q.phase)*12
  const r=q.r*(.64+.65*u),k=q.strength*sin(u*PI)**.42
  for(let y=max(0,floor(h-2*r));y<min(H,h+2*r);y++)for(let x=max(0,floor(w-2*r));x<min(W,w+2*r);x++){
   const dx=(x-w)/r,dy=(y-h)/r,f=2.1*k*max(0,1-(dx*dx+dy*dy)*.25)**2
   X[y*W+x]+=dy*f;Y[y*W+x]-=dx*f
  }
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W,h=1-y/H,u=x/W-.5
  const sx=x+u*1.35+X[i]+.36*sin(.35*x+.12*y+6*t)+sin(2*t+y*.04)*.55
  const sy=y+3.46+2.6*a[i]+Y[i]+.33*cos(.5*x+5*t)
  const src=.64*sample(sx,sy)+.18*(sample(sx+.79,sy+.14)+sample(sx-.79,sy-.16))
  const air=max(0,1-a[i]*1.33),turb=.52+.19*cos(.19*x+4*t)+.21*cos(.38*x-7*t)+.08*sin(.88*x+12*t)
  const cool=.018+.035*air+.13*u*u+.01*sin(.28*y+.52*x-7*t)+.009*cos(.59*y-.31*x+t*9)
  const feed=(1.34*turb+.43)*exp(-9*u*u)*smooth((y-H+17+9*turb)/17)
  const f=b[i]=max(0,src-cool,feed)
  if(n<0)continue
  const p=4*((floor(n/8)*H+y)*D+(n%8)*W+x),k=sat(f*1.03)
  buf[p]=min(255,136+590*k);buf[p+1]=floor(238*k**1.19);buf[p+2]=floor(142*k**4.15)
  buf[p+3]=floor(247*smooth(f*3.86)*smooth(y/23)*smooth((H-y-1)/(10+9*cos(.16*x+3*t)))*smooth(min(x,W-x-1)/14))
 }
 ;[a,b]=[b,a]
}
run('convert',['-size',D+'x'+(H*8),'-depth','8','rgba:-','-quality','88','dist/art/flameflow.webp'],{input:buf})
