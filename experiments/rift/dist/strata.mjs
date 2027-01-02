import {peaks} from './atlas.mjs'
const {cos,sin,PI,floor,min,max,sqrt,hypot}=Math,T=2*PI
function stream(seed){
 let x=seed>>>0
 return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
}
const tint=(c,a)=>min(255,(c>>16)*a)<<16|min(255,(c>>8&255)*a)<<8|min(255,(c&255)*a)
function region(x,y){return y<-1700&&x>-2090&&x<2030?3:x<-2070&&y<1450?2:x>1500?1:0}
export function cutHeight(x,y,code){
 if(!code)return 1
 const u=(code%12)*PI/6,d=x*cos(u)+y*sin(u)
 const stage=Math.floor(code/12)
 if(stage===4)return .027+.012*sin(13*x-6*y)
 const cross=y*cos(u)-x*sin(u)
 const shelf=.18*sin(x*5+y*3)+.09*sin(11*y-3*x)+.028*cos(27*x+13*y)
 const lip=.81-.395*stage-d+.49*cross*cross+shelf
 const k=min(1,max(0,lip*2.35))
 return .035+.965*k*k*(3-2*k)
}
export function bluff(h,id,code=0){
 const [x,y,r,H]=peaks[id],height=H/r,area=region(x,y)
 const seed=stream(9783+id*8487),shift=seed()*T
 const [soil,moss,shale,cap]=[
 [0x52603c,0x697944,0x706d5e,0xb5ab91],
 [0x47604c,0x638d62,0x79878a,0xdedbc0],
 [0x825c40,0xb47c4c,0x99624a,0xe3aa6b],
 [0x42353b,0x77443c,0x605660,0xb09e9c]][area]
 const n=r>152?88:60,bands=r>152?27:18
 const tilt=.06+seed()*.24,az=seed()*T
 const rim=Array.from({length:n},(_,i)=>{
  const a=T*(i+.22*seed())/n,u=a+shift
  return {a,edge:1+.08*cos(u*5)+.058*sin(a*7-shift)+.046*sin(u*13)+seed()*.053,
   fold:.49*cos(3*u)+.2*sin(7*a+shift)+.123*sin(u*16)+.09*cos(21*a)+.14*seed()}
 })
 const capPoint=[tilt*cos(az),tilt*sin(az),height]
 const layers=Array.from({length:bands+1},(_,j)=>{
  const v=j/bands
  return rim.map(({a,edge,fold})=>{
   if(j===bands)return capPoint
   const k=v*(1-v),u=a+.12*v*sin(4*a+shift)
   const R=(1-v)*edge+.28*k*fold+.026*sin(23*v+.67*sin(a*3+shift))*sin(PI*v)
   const strata=.09*sin(24*v+sin(a*3+shift))
   const q=v*v*(3-2*v)+k*min(1,(1-v)*3.25)*(.55*fold+.21*sin(10*u+7*v)+strata+.115*(seed()-.5))
   return [cos(u)*R+capPoint[0]*v,sin(u)*R+capPoint[1]*v,height*min(.995,max(0,q))]
  })
 })
 if(code)for(const layer of layers)for(const p of layer){
  if(p.cut)continue
  p.cut=true;p[2]*=excavate(p[0],p[1],code)
 }
 // Average the area-weighted normals across adjacent triangles. Keep part of
 // the face normal at each vertex so a cliff edge survives the smoothing.
 const mesh=new Float32Array((bands*2-1)*n*30),ref=[]
 let cursor=0
 function emit(A,B,C){
  const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],u=C[0]-A[0],v=C[1]-A[1],w=C[2]-A[2]
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,k=1/(sqrt(nx*nx+ny*ny+nz*nz)||1)
  // Paint per vertex after accumulating the shared normals. Snow and moss
  // follow the slope across triangle boundaries.
  for(const p of [A,B,C]){
   if(!p.normal)p.normal=[0,0,0]
   const m=p.normal
   m[0]+=nx;m[1]+=ny;m[2]+=nz
   ref.push(m)
   mesh[cursor++]=p[0];mesh[cursor++]=p[1];mesh[cursor++]=p[2]
   mesh[cursor++]=nx*k;mesh[cursor++]=ny*k;mesh[cursor++]=nz*k
   cursor+=3;mesh[cursor++]=3
  }
 }
 for(let j=0;j<bands;j++)for(let i=0;i<n;i++){
  const k=(i+1)%n,A=layers[j][i],B=layers[j][k],C=layers[j+1][i],D=layers[j+1][k]
  emit(A,B,C)
  if(j<bands-1)emit(C,B,D)
 }
 for(let i=0;i<ref.length;i++){
  const m=ref[i],u=i*10+3,k=6.9/(sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2])||1)
  const x=mesh[u]+m[0]*k,y=mesh[u+1]+m[1]*k,z=mesh[u+2]+m[2]*k
  const a=1/(sqrt(x*x+y*y+z*z)||1)
  mesh[u]=x*a;mesh[u+1]=y*a;mesh[u+2]=z*a
  const X=mesh[u-3],Y=mesh[u-2],Z=mesh[u-1]/height,steep=z*a
  const ripple=.075*sin(X*12+sin(Y*14)+shift)+.047*cos(Y*24-X*13)+.03*sin(Y*54+X*31)
  const ramp=t=>min(1,max(0,t))
  const snow=H>163?ramp((Z-.71+ripple)*10)*ramp((steep-.19)*2.6):0
  const face=code?1-excavate(X,Y,code):0
  const cover=(1-face)*ramp((.36+ripple-Z)*6)*ramp((steep-.28)*2.8)
  const ledge=sin(Z*29+X*4+Y*3+shift)
  const bleaching=ramp((steep-.38)*1.32+.19*ledge+.27*Z)
  const soilMix=ramp(1.34-Z*12)
  const brightness=(.93+.056*ledge+.034*cos(X*27+Y*12)+.06*Z)
  for(let k=0;k<3;k++){
   const channel=c=>(c>>(16-k*8))&255
   let c=channel(shale)*(1-bleaching)+channel(cap)*bleaching
   c=c*(1-cover)+channel(moss)*cover
   c=c*(1-soilMix)+channel(soil)*soilMix
   c+=face*([36,19,6][k]+20*ledge-17*cos(53*Z+7*Y-3*X))
   mesh[u+3+k]=(c*(1-snow)+channel(0xe4ecf1)*snow)*brightness/255
  }
 }
 h.data=mesh
}
function excavate(x,y,state){
 if(typeof state==='number')return cutHeight(x,y,state)
 if(!state.cuts)return cutHeight(x,y,state.code)
 let depth=state.legacy?1-cutHeight(x,y,state.legacy):0
 const seam=.047*sin(12*x+6*y)+.023*sin(29*y-11*x)+.016*cos(51*x+24*y)
 for(const q of state.cuts){
  const u=x-q.x*.63,v=y-q.y*.63
  const d=hypot(u,v)+seam-.15*(u*q.x+v*q.y)
  const k=min(1,max(0,1.58-d/q.w*1.63))
  depth+=k*k*(3-2*k)*(.55*q.depth+.18)
 }
 // On loss of support a low broken spur remains at the foot.
 const bed=.054+.023*sin(17*x+12*y)+.017*cos(11*y-6*x)
 return max(bed,(1-depth)*(state.gone?.135:1))
}
const cache=new WeakMap()
function derive(id,state,live){
 let rec=cache.get(state)
 if(!rec){
  const cur={}
  bluff(cur,id,state)
  rec={end:cur.data}
  cache.set(state,rec)
 }
 // Save files contain the cuts. Allocate the extra meshes only during
 // the slide and release them once the rock has come to rest.
 if(!live){
  if(rec.live){rec.begin=rec.live=rec.lag=null;rec.t=null}
  return rec
 }
 if(rec.live)return rec
 const prev={}
 const old=state.cuts?.length>1?{...state,gone:false,cuts:state.cuts.slice(0,-1)}:state.previous
 bluff(prev,id,old)
 const end=rec.end,begin=prev.data,lag=new Float32Array(end.length/10)
 const hit=state.cuts?.at(-1)||{x:0,y:0}
 for(let i=0;i<end.length;i+=10)lag[i/10]=.21*hypot(end[i]-hit.x,end[i+1]-hit.y)+.043*sin(14*end[i]+6*end[i+1])
 Object.assign(rec,{begin,lag,live:end.slice()})
 return rec
}
export function settling(id,s,t){
 if(!s)return 'bluff:'+id
 const v=derive(id,s,t-s.t<1)
 if(!v.live)return v.end
 if(v.t===t)return v.live
 v.t=t
 for(let i=0;i<v.end.length;i+=10){
  const u=max(0,min(1,(t-s.t-v.lag[i/10])/.5)),k=u*u*(2-u)
  for(let j=i+2;j<i+9;j++)v.live[j]=v.begin[j]+(v.end[j]-v.begin[j])*k
 }
 return v.live
}
// Triangles retain horizontal coordinates throughout the collapse. One
// two-dimensional bin index serves ship, munitions and falling boulders.
const cell=x=>floor((x+1.6)*16)
export function ground(id,s,x,y,t){
 if(!s||x*x+y*y>1.8)return 0
 const m=settling(id,s,t),v=cache.get(s)
 if(!v.bins){
  const bins=v.bins=[]
  for(let i=0;i<m.length;i+=30){
   const x=m[i],y=m[i+1],a=m[i+10],b=m[i+11],c=m[i+20],d=m[i+21]
   for(let j=cell(min(x,a,c));j<=cell(max(x,a,c));j++)
    for(let k=cell(min(y,b,d));k<=cell(max(y,b,d));k++)(bins[j*64+k]??=[]).push(i)
  }
 }
 let z=0
 for(const i of v.bins[cell(x)*64+cell(y)]||[]){
  const A=m[i],B=m[i+1],u=m[i+10]-A,v=m[i+11]-B,a=m[i+20]-A,b=m[i+21]-B,k=u*b-v*a
  if(!k)continue
  const f=((x-A)*b-(y-B)*a)/k,g=(u*(y-B)-v*(x-A))/k
  if(f>=-1e-6&&g>=-1e-6&&f+g<=1.000001)z=max(z,m[i+2]*(1-f-g)+f*m[i+12]+g*m[i+22])
 }
 return z*peaks[id][2]
}

const clamp=k=>Math.min(1,Math.max(0,k))
export function visible(s,a,b){
 const dx=b.x-a.x,dy=b.y-a.y
 for(const [id,[x,y,r,h]] of peaks.entries()){
  if(id===0&&s.broken)continue
  if(h<=min(a.z,b.z)||x<min(a.x,b.x)-r||x>max(a.x,b.x)+r||y<min(a.y,b.y)-r||y>max(a.y,b.y)+r)continue
  const k=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1))
  const cut=s.terrain?.[id]
  if(cut){
   const span=1.27*r/(hypot(dx,dy)||1),end=min(1,k+span)
   for(let f=max(0,k-span);f<=end;f+=span/18)if(ground(id,cut,(a.x+dx*f-x)/r,(a.y+dy*f-y)/r,s.t)>a.z+(b.z-a.z)*f)return false
  }else if(h>a.z+(b.z-a.z)*k&&(a.x+dx*k-x)**2+(a.y+dy*k-y)**2<(.74*r)**2)return false
 }
 return true
}
