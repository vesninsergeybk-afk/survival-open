// Fixed silhouettes across the four mesh tiers. Detail and placement consume
// independent random streams so adding a twig never moves the next branch.
import {shore,peaks} from './atlas.mjs'
const {cos,sin,PI,floor,min,max,sqrt,abs,imul}=Math,tau=PI*2
const sat=x=>min(1,max(0,x))
function random(x){return ()=>((x=imul(x,1664525)+1013904223>>>0)/4294967296)}
function tint(c,k){return min(255,(c>>16)*k)<<16|min(255,(c>>8&255)*k)<<8|min(255,(c&255)*k)}
function around(o,a,r,h){return [o[0]+r*cos(a),o[1]+r*sin(a),o[2]+h]}

// The axis can be close to horizontal at the roots. Keep each cross section
// perpendicular to the wood, including on the carbonised skeleton.
function stem(h,A,B,r,s,n,col){
 const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],d=sqrt(x*x+y*y),len=sqrt(d*d+z*z)
 const u=d?x/d:1,v=d?y/d:0
 function ring(P,w,j){
  const a=j*tau/n,t=w*cos(a),b=w*sin(a)/len
  return [P[0]-v*t-u*z*b,P[1]+u*t-v*z*b,P[2]+d*b]
 }
 let a=ring(A,r,0),b=ring(B,s,0)
 for(let i=1;i<=n;i++){
  const c=ring(A,r,i),d=ring(B,s,i),l=tint(col,i%2?1.12:.84)
  h.tri(a,b,c,A,l,3)
  if(s)h.tri(c,d,b,B,l,3)
  a=c;b=d
 }
}
function crown(h,o,r,n,col,rng,detail){
 const top=around(o,1.9,.13*r,.87*r),low=around(o,1.4,.15*r,-.76*r)
 const rim=[],mid=[]
 for(let i=0;i<n;i++){
  const a=(i+rng()*.23)*tau/n
  rim.push(around(o,a,r*(.75+.47*rng()),r*(rng()*.52-.31)))
  if(detail)mid.push(around(o,a-.25,r*(.51+.34*rng()),r*(.39+rng()*.33)))
 }
 for(let i=0;i<n;i++){
  const j=(i+1)%n,A=rim[i],B=rim[j],k=.72+rng()*.28
  h.tri(A,B,low,o,tint(col,k*.57),6)
  if(!detail){h.tri(A,B,top,o,tint(col,k*1.13),6);continue}
  h.tri(A,B,mid[j],o,tint(col,k),6)
  h.tri(A,mid[j],mid[i],o,tint(col,k*1.08),6)
  h.tri(mid[i],mid[j],top,o,tint(col,1.02+.18*rng()),6)
  // Slender pairs of leaves projecting beyond the contour break up the
  // broad shoulders of the crown. Dark undersides, sunlit folded edges.
  for(let m=0;m<3;m++){
   const a=tau*i/n+rng()*.49,P=m===2?top:m?mid[i]:A
   const D=around(P,a,r*(.23+rng()*.19),r*(rng()*.46-.25))
   const C=around(P,a+1.01,r*.24,-r*.051),E=around(P,a-1.14,r*.19,-r*.071)
   const ref=[P[0],P[1],P[2]-r]
   const cap=around(P,a,r*.15,.099*r)
   const light=k*(m?1.24:1.04)
   h.tri(cap,C,D,ref,tint(col,light),6)
   h.tri(cap,E,D,ref,tint(col,light*.86),6)
   h.tri(cap,C,P,ref,tint(col,light*.85),6)
   h.tri(cap,E,P,ref,tint(col,light*.71),6)
  }
 }
}
function frond(h,o,a,len,k,col,detail,rng){
 const dir=a+.21*(rng()-.5),join=around(o,dir,len*.49,-.41*k)
 const tip=around(o,dir,len,-k),lip=around(join,dir,len*.08,-k*.68)
 for(const sign of [-1,1]){
  const side=around(lip,dir+sign*1.49,len*.37,-.055*k)
  h.tri(o,side,join,lip,tint(col,.71+.24*rng()),6)
  h.tri(join,side,tip,lip,tint(col,.99+.17*rng()),6)
  if(!detail)continue
  h.tri(o,side,lip,join,tint(col,.47),6)
  h.tri(lip,side,tip,join,tint(col,.59),6)
  for(let n=0;n<4;n++){
   const root=around(side,dir+sign*1.32,-len*.13,.19*k)
   const needle=around(side,dir+sign*(.16+.27*n),len*(.47-.06*n),k*(rng()*.69-.31))
   const arm=around(root,dir,len*.28*(n+1)/3,k*.15)
   const fan=around(arm,dir+sign*1.28,len*.17,k*.18*rng())
   h.tri(root,needle,arm,lip,tint(col,.91+.34*rng()),6)
   h.tri(fan,needle,arm,lip,tint(col,.95+.36*rng()),6)
  }
 }
}

export function canopy(h,id){
 const tier=floor(id/8),near=tier===1,far=tier===2,burnt=tier===3
 const v=id%8,broad=v>=4,seed=1717+7391*v,shape=random(seed),rng=random(seed^224391)
 const green=[0x4c8967,0x628a50,0x78975a,0x508174,0x8ba64b,0x518e48,0xc58b39,0x5c9349][v]
 const H=broad?.74+.16*shape():1.02+.15*shape()
 const foot=[0,0,-.013],knee=[.013,-.012,H*.31],end=[-.047,.013,H*.93]
 const bark=burnt?0x372c29:0x73513a
 if(far)stem(h,foot,end,.052,0,4,bark)
 else{
  stem(h,foot,knee,.056,.031,near?8:4,bark)
  stem(h,knee,end,.033,.005,near?7:4,bark)
  if(near||burnt)for(let i=0;i<5;i++){
   const root=around(foot,2.4*i,.13+.06*rng(),.018)
   stem(h,[0,0,.108],root,.036,0,4,bark)
  }
 }
 if(broad){
  for(let j=0;j<(far?6:12);j++){
   const a=j*2.39996+.35*shape(),d=j?(.19+.18*shape())*(far?.76:1):0
   const r=(j?.159+.095*shape():.265)*(far?1.28:1)
   const o=around(end,a,d,.04-.64*d+.085*shape())
   const fork=around(knee,a,d*.48,.139*H)
   if((near||burnt)&&j){
    stem(h,knee,fork,.022,.015,near?5:3,bark)
    stem(h,fork,o,.016,0,near?4:3,bark)
    stem(h,fork,around(o,a+1.4,.105,.05),.011,0,3,bark)
   }
   if(!burnt){
    const base=tint(green,1.12-d*.98)
    crown(h,o,r,far?6:near?10:8,base,rng,near)
    if(!near&&!far)crown(h,around(o,a+.27,r*.87,r*.05),r*.48,5,base,rng,false)
   }
  }
 }else{
  for(let t=0;t<7;t++){
   const f=t/7,base=[-.047*f,.013*f,H*(.46+.55*f)]
   for(let i=0;i<6;i++){
    const a=2.4*t+i*tau/6+.19*shape(),r=(.39-.3*f)*(.81+.37*shape())
    const k=H*(.31-.23*f)*(.79+.29*shape())
    if(burnt){
     const root=[base[0],base[1],base[2]-k*.69]
     stem(h,root,around(base,a,r*.73,-k),.016-.011*f,0,3,bark)
    }else if(far){
     if(t%2)continue
     const root=around(base,a,0,-k*.68),arm=around(base,a,r,-k)
     const left=around(base,a-.37,r*.61,-k*.55),right=around(base,a+.37,r*.61,-k*.55)
     h.tri(arm,left,base,root,tint(green,.74+.42*f+.15*rng()),6)
     h.tri(arm,base,right,root,tint(green,.61+.43*f),6)
     h.tri(arm,left,right,base,tint(green,.5),6)
    }else{
     frond(h,base,a,r,k,tint(green,.64+f*.52),near,rng)
    }
   }
  }
  if(!burnt)crown(h,[end[0],end[1],H*.92],.091,far?3:6,tint(green,1.18),rng,near)
 }
}

// The low flyer parts grass along its actual flight path. Project onto recent
// trail segments rather than predicting from velocity after a sharp turn.
// Return a reusable record. Consume immediately, independently for each tuft.
const thrust={x:0,y:0,burn:0}
export function disturbance(s,x,y,grass=false){
 const p=s.p,t=s.t
 let px=0,py=0,burn=0
 if(p.z<108&&abs(x-p.x)<550&&abs(y-p.y)<550){
  let a=p,strength=0
  for(let n=0;n<5;n++){
   const b=n===0?p:s.trails[s.trails.length-n]
   if(!b||t-b.t>1.17)break
   const u=b.x-a.x,v=b.y-a.y,len=u*u+v*v
   if(len>230*230)break
   const f=sat(((x-a.x)*u+(y-a.y)*v)/(len||1))
   const dx=x-a.x-u*f,dy=y-a.y-v*f,d=sqrt(dx*dx+dy*dy)
   const delay=n?t-(a.t??t)*(1-f)-b.t*f:0
   const power=sat(1-d/87)*sat(1-delay/1.1)*sat((110-p.z)/68)
   if(power>strength){
    const inv=power/(d+12)
    strength=power
    px=(dx+.14*u)*inv;py=(dy+.14*v)*inv
   }
   a=b
  }
 }
 for(const hit of s.scars){
  const age=t-hit.t
  if(age<0||!grass&&age>.74)continue
  const dx=x-hit.x,dy=y-hit.y,r=hit.r
  if(abs(dx)>2*r||abs(dy)>2*r)continue
  const d=sqrt(dx*dx+dy*dy)
  if(grass)burn=max(burn,sat((1.03-d/r)*5)*sat(age*5))
  if(age<.74){
   const push=sat(1-abs(d/r-age*3)*1.5)*(1-age/.74)*1.6/(d+3)
   px+=dx*push;py+=dy*push
  }
 }
 if(grass&&s.grass)for(const a of s.grass){
  const d=(x-a.x)**2+(y-a.y)**2
  if(d<a.r*a.r)burn=max(burn,sat((39-s.t+a.t)/6))
 }
 thrust.x=px;thrust.y=py;thrust.burn=burn
 return thrust
}

// A small, bounded patch cache. Per-frame work is confined to the camera's
// footprint. All blades and seed heads share a single streamed vertex buffer.
const spacing=43,patches=new Map()
const colours=[0x789641,0x689855,0xb08245,0x9a4935]
function patch(i,j,region){
 const key=i+1024*j
 if(patches.has(key))return patches.get(key)
 if(patches.size>=1536){
  const first=patches.keys()
  for(let n=0;n<128;n++)patches.delete(first.next().value)
 }
 const rng=random(imul(i+741,73856093)^imul(j+419,19349663))
 const x=(i+rng())*spacing,y=(j+rng())*spacing,d=shore(x,y)
 if(d<9||peaks.some(([u,v,r])=>(x-u)**2+(y-v)**2<r*r)){
  patches.set(key,null)
  return null
 }
 const lush=sat(.49+sin(x*.027+y*.014)*.34+cos(y*.032-x*.022)*.21+rng()*.31)
 const area=region(x,y),reed=d<53,flower=rng()<.22
 const count=3+floor(lush*4),blades=[]
 for(let n=0;n<count;n++){
  const a=n*2.39996,rad=n?min(d*.61,6+rng()*17):0
  const dx=cos(a)*rad,dy=sin(a)*rad*(reed?.77:.52)
  const height=(2.72+lush*3+rng()*1.7)*(reed?1.59:1)
  for(let m=0;m<5;m++){
   const k=rng()*tau,c=cos(k),s=sin(k),length=height*(.45+rng()*.76)
   const reach=length*(.23+.72*rng()),w=.48+.61*rng()
   blades.push({x:dx+c*1.5,y:dy+s*1.5,z:length,c,s,w,tx:reach*c,ty:reach*s,
    gain:.66+.53*rng(),head:!m&&(reed||flower)})
  }
 }
 const o={x,y,blades,col:tint(reed?0x96a956:colours[area],.77+rng()*.39),head:reed?0xe8c06c:area===2?0xff9358:0xffe6aa}
 patches.set(key,o)
 return o
}
function facing(l,a,k,lx,ly,lh){
 return (a*ly-k*lx)*l.c-(a*l.u-k*l.v)*lh*l.d>0?1:-1
}
// Anchor in the hinterland, outside the local light volume. This keeps the
// foliage shader's noise attached to the ground during camera motion, and
// avoids flashing the entire meadow when the ship fires near the camera.
const meadowOrigin={x:0,y:-5600}
export function meadow(v,s,obj,shade,region){
 const l=v.lens,z=l.scale,low=v.eco||v.render.cpu
 if(z<(low?.47:.34))return
 const budget=v.render.cpu?780:v.eco?1470:5400
 if(!v.grass||v.grass.length<budget*30)v.grass=new Float32Array(budget*30)
 const data=v.grass,time=v.reduce?0:s.t
 const X=l.x-l.v*s.p.z*l.d/l.c,Y=l.y-l.u*s.p.z*l.d/l.c
 const span=min(low?226:438,sqrt(v.w*v.w+v.h*v.h/(l.c*l.c))*.59/z+46)
 const x0=floor(X/spacing),y0=floor(Y/spacing)
 const extent=Math.ceil(span/spacing)
 let at=0
 let red,green,blue
 function vertex(x,y,h,nx,ny,nz,col,k){
  data[at++]=(x+X)/32;data[at++]=(y+Y-meadowOrigin.y)/32;data[at++]=h/32
  data[at++]=nx;data[at++]=ny;data[at++]=nz
  data[at++]=(col>>16)*k*red;data[at++]=(col>>8&255)*k*green;data[at++]=(col&255)*k*blue
  data[at++]=6
 }
 for(let ring=0;ring<=extent;ring++){
  for(let i=-ring;i<=ring;i++)for(let j=-ring;j<=ring;j++){
   if(abs(i)<ring&&abs(j)<ring)continue
   const o=patch(x0+i,y0+j,region)
   if(!o)continue
   const x=o.x-X,y=o.y-Y,dist=sqrt(x*x+y*y)
   if(dist>span)continue
   const u=(l.u*x-l.v*y)*z+l.ox,w=(l.v*x+l.u*y)*z*l.c+l.oy
   if(u<-32*z||u>v.w+32*z||w<-36*z||w>v.h+42*z)continue
   const fade=sat((span-dist)/84)*sat((z-(low?.47:.34))*4)
   if(fade<.06)continue
   const detail=!low&&z>1.28&&dist<205
   const count=low?9:dist>289?12:o.blades.length
   const gust=.13+(.24+.27*s.rain)*sin(time*2.35-o.x*.016-o.y*.023)
   const push=disturbance(s,o.x,o.y,true),burn=push.burn
   const sway=v.reduce?0:1
   const bendX=(gust*.51+(s.windX||0)*.007+1.23*push.x)*sway,bendY=(gust*.28+(s.windY||0)*.007+1.23*push.y)*sway
   const taller=fade*(1-.84*burn)*max(.23,1-.42*(bendX*bendX+bendY*bendY))
   const col=burn>.58?0x493729:o.col
   red=green=blue=1/255
   if(!low){
    shade(v.sky,o.x+1,o.y+1,19,11,.33*fade)
    for(const light of v.render.lights||[]){
     const u=1-((light.x-o.x)**2+(light.y-o.y)**2)/(light.r*light.r)
     if(u<=0)continue
     const power=u*u*light.power/255
     red+=light.col[0]*power;green+=light.col[1]*power;blue+=light.col[2]*power
    }
   }
   for(let n=0;n<count&&at<budget*30-120;n++){
    const b=o.blades[n],dx=x+b.x,dy=y+b.y,c=b.c,q=b.s
    const h=b.z*taller,flutter=sin(time*4.8+b.x*.23+b.y*.12)*.17*sway
    const tx=dx+fade*(b.tx+b.z*(bendX+flutter)),ty=dy+fade*(b.ty+b.z*(bendY+.54*flutter))
    const a=-q*b.w*fade,k=c*b.w*fade,light=b.gain*(1-.43*burn)
    const mx=detail?dx+(tx-dx)*.31:dx,my=detail?dy+(ty-dy)*.31:dy,mh=detail?h*.66:0
    const nx=-c*.59,ny=-q*.59
    // Keep the tip first. The software renderer on older phones shades
    // foliage once per triangle, so the lit edge needs to stay visible.
    if(detail){
     const f=facing(l,a,k,mx-dx,my-dy,mh),A=f*a,B=f*k
     vertex(mx+A,my+B,mh,nx,ny,.81,col,light*.84)
     vertex(dx-A,dy-B,0,nx,ny,.81,col,.26)
     vertex(dx+A,dy+B,0,nx,ny,.81,col,.26)
     vertex(mx-A,my-B,mh,nx,ny,.81,col,light*.84)
     vertex(dx-A,dy-B,0,nx,ny,.81,col,.26)
     vertex(mx+A,my+B,mh,nx,ny,.81,col,light*.84)
    }
    const root=detail?light*.84:.29,f=facing(l,a,k,tx-mx,ty-my,h-mh)
    vertex(tx,ty,h,nx,ny,.81,col,light*1.11)
    vertex(mx-f*a,my-f*k,mh,nx,ny,.81,col,root)
    vertex(mx+f*a,my+f*k,mh,nx,ny,.81,col,root)
    if(b.head&&burn<.3){
     const u=facing(l,a,k,(tx-dx)*.24,(ty-dy)*.24,h*.29)
     vertex(tx-u*a,ty-u*k,h,nx,ny,.81,o.head,.98)
     vertex(tx+u*a,ty+u*k,h,nx,ny,.81,o.head,1.08)
     vertex(tx+(tx-dx)*.24,ty+(ty-dy)*.24,h*1.29,nx,ny,.81,o.head,1.31)
    }
   }
  }
  if(at>=budget*30-120)break
 }
 if(at)obj(data.subarray(0,at),meadowOrigin,32)
}

// Torn wood uses real cross-sections. Longitudinal bark strips, broken
// lateral branches and the radial fibres share the same local coordinates.
export function timber(h,id){
 const stump=id>=5,k=id%5,seed=random(733+k*191)
 const bark=stump?0x664630:0x735139
 if(stump){
  const n=10
  const root=Array.from({length:n},(_,i)=>[cos(i*tau/n)*.14,sin(i*tau/n)*.14,-.013])
  const rim=root.map(([x,y])=>[x*.67,y*.67,.15+seed()*.23])
  h.solid(root,rim,bark,3)
  h.solid(rim,rim.map(([x,y,z])=>[x*.79,y*.79,z+.017]),0xd59555,3)
  for(let i=0;i<6;i++)stem(h,[0,0,.12],around([0,0,.01],i*2.4,.21+.17*seed(),0),.057,.011,4,bark)
  return
 }
 const start=[-.49,0,0],end=[.51,.02,.018]
 stem(h,start,end,.086,.041,10,bark)
 for(const [p,r] of [[start,.086],[end,.041]]){
  const ring=i=>[p[0],p[1]+r*cos(i*tau/10),p[2]+r*sin(i*tau/10)]
  for(let i=0;i<10;i++)h.tri(p,ring(i),ring(i+1),[0,0,0],0xbf9363,3)
 }
 for(let i=0;i<8;i++){
  const a=i*tau/8,d=.057*seed()
  stem(h,[-.5,cos(a)*.045,sin(a)*.045],[-.51-d,cos(a)*.067,sin(a)*.067],.024,.005,4,0xc18952)
 }
 for(let i=0;i<9;i++){
  const a=i*2.4,x=i*.087-.26
  const p=[x,.012,0],q=[x+.11,cos(a)*(.18+.05*seed()),sin(a)*.17]
  stem(h,p,q,.024,.01,4,bark)
  if(i%2)stem(h,q,[x+.22,q[1]*1.17,q[2]+.051],.012,0,3,0x96673f)
 }
}
