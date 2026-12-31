// Ecological dressing for the Delta. All coordinates, scatter and silhouettes
// are stable across respawns. Elevation and shoreline come from the flight map.
import {canopy,meadow,disturbance} from './grove.mjs'
import {peaks,shore} from './atlas.mjs'
const {cos,sin,PI,floor,min,max,sqrt,hypot}=Math,T=2*PI
function stream(seed){
 let x=seed>>>0
 return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
}
const tint=(c,a)=>min(255,(c>>16)*a)<<16|min(255,(c>>8&255)*a)<<8|min(255,(c&255)*a)
function region(x,y){return y<-1700&&x>-2090&&x<2030?3:x<-2070&&y<1450?2:x>1500?1:0}
// Continuous fans have the same topology along each contour. Deposit softer
// talus at the base, cut exposed strata through the middle and round the crest.
function bluff(h,id){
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
  const cover=ramp((.36+ripple-Z)*6)*ramp((steep-.28)*2.8)
  const ledge=sin(Z*29+X*4+Y*3+shift)
  const bleaching=ramp((steep-.38)*1.32+.19*ledge+.27*Z)
  const soilMix=ramp(1.34-Z*12)
  const brightness=(.93+.056*ledge+.034*cos(X*27+Y*12)+.06*Z)
  for(let k=0;k<3;k++){
   const channel=c=>(c>>(16-k*8))&255
   let c=channel(shale)*(1-bleaching)+channel(cap)*bleaching
   c=c*(1-cover)+channel(moss)*cover
   c=c*(1-soilMix)+channel(soil)*soilMix
   mesh[u+3+k]=(c*(1-snow)+channel(0xe4ecf1)*snow)*brightness/255
  }
 }
 h.data=mesh
}
// A split outcrop and its scatter of smaller, aligned stones.
function outcrop(h,id){
 const seed=stream(7213+id*643),col=[0x7a7763,0x8c9283,0x885742,0x554955][id%4]
 for(let j=0;j<9;j++){
  const a=j*2.4,x=j?cos(a)*(.44+.51*seed()):0,y=j?sin(a)*(.34+.38*seed()):0
  const w=j?.08+.21*seed():.57,z=w*(.42+.37*seed()),n=j?5:8
  const base=[],top=[]
  for(let i=0;i<n;i++){
   const b=i*T/n,u=w*cos(b)*(.73+.47*seed()),v=w*.84*sin(b)
   base.push([x+u,y+v,-.035]);top.push([x+.69*u+.1*w,y+.68*v,z*(.8+.34*seed())])
  }
  const apex=[x-w*.1,y+w*.13,z*1.16],o=[x,y,.15*z]
  for(let i=0;i<n;i++){
   const k=(i+1)%n
   h.tri(base[i],base[k],top[i],o,tint(col,.68+.23*seed()),3)
   h.tri(top[i],base[k],top[k],o,tint(col,.77+.26*seed()),3)
   h.tri(top[i],top[k],apex,o,tint(col,.86+.22*seed()),3)
  }
 }
}
// Curved leaf fans catch the crosswind; some patches carry seed spikes.
function fan(h,id){
 const seed=stream(92312+id*4711)
 const green=[0x98b548,0x8db773,0xd59a46,0xb6553a][id%4]
 for(let j=0;j<7;j++){
  const a=j*2.39996,x=j?.69*cos(a):0,y=j?.52*sin(a):0
  const H=.2+.32*seed()
  for(let i=0;i<8;i++){
   const u=a+i*.785,l=.09+.26*seed(),dx=.052*cos(u),dy=.052*sin(u)
   const A=[x+dx,y+dy,0],B=[x-dx,y-dy,0],C=[x-.67*l*sin(u),y+.67*l*cos(u),H*(.51+.55*seed())]
   const ref=[x,y,-.4]
   h.tri(A,B,C,ref,tint(green,.75+.43*seed()),6)
   if(i===2&&j%2)h.tri(C,[C[0]+.051,C[1],C[2]+.051],[C[0],C[1]+.067,C[2]+.055],ref,0xf2dda0,6)
  }
 }
}
// A single weathered guide pylon still stands next to a fragment of conduit.
function marker(h,id){
 const steel=0x5d6866,slate=0x313d44,ivory=0xbeb394
 h.box(0,0,-.05,.65,.56,.14,slate,0,.82)
 h.box(0,0,.09,.38,.35,.64,steel,0,.76)
 h.box(.02,0,.72,.44,.33,.15,slate,0,.84)
 h.box(.02,0,.874,.35,.28,.035,id?0xf9a553:0x9ec9be,id?1:0)
 h.box(-.07,0,.91,.14,.29,.12,ivory,0,.77)
 for(const x of [-1,1]){
  h.box(.148*x,0,.16,.09,.4,.32,ivory,0,.52)
  h.box(.21*x,0,.09,.16,.32,.11,steel)
 }
 h.box(0,.68,-.042,.33,.91,.12,slate,0,.89)
 for(let j=0;j<4;j++)h.box(0,.32+j*.18,.074,.29,.11,.038,j===1?ivory:steel)
}
export function buildBiome(h,type,id){
 if(type==='bluff')bluff(h,id)
 else if(type==='canopy')canopy(h,id)
 else if(type==='skerry')outcrop(h,id)
 else if(type==='sedge')fan(h,id)
 else if(type==='pylon')marker(h,id)
 else return null
 return h.data
}

// Trees and boulders share soft ground occlusion. Bake once at close-up size
// and reuse it across poses; the bend follows the trunk after a nearby blast.
let penumbra
function shade(g,x,y,w,h,alpha){
 if(!penumbra){
  penumbra=document.createElement('canvas')
  penumbra.width=96;penumbra.height=96
  const p=penumbra.getContext('2d'),f=p.createRadialGradient(48,48,1,48,48,48)
  f.addColorStop(0,'#061b1bf0');f.addColorStop(.33,'#082320ba')
  f.addColorStop(.63,'#0d262659');f.addColorStop(1,'#0b182000')
  p.fillStyle=f;p.fillRect(0,0,96,96)
 }
 g.globalAlpha=alpha;g.drawImage(penumbra,x-w,y-h,w*2,h*2);g.globalAlpha=1
}
// A sparse ground stamp breaks up the outlines of both scree and reeds.
// Debris is cached in four palettes; wind only affects the taller geometry.
const stamps=[]
function edgeLayer(g,a,k){
 const id=a.area+(a.stone?4:0)
 let c=stamps[id]
 if(!c){
  c=stamps[id]=document.createElement('canvas')
  c.width=c.height=128
  const p=c.getContext('2d'),seed=stream(79319+id*173)
  const light=a.stone?'#decdaaab':['#ebed85ab','#bfe7a9ab','#ebc184a3','#e07d568e'][a.area]
  const dark=a.stone?'#0c1825a3':'#0d251f93'
  for(let j=0;j<110;j++){
   const u=seed()*T,r=54*sqrt(seed()),x=64+r*cos(u),y=64+.76*r*sin(u)
   const size=(1.34+.95*seed())*(1-r/66)
   if(a.stone){
    p.fillStyle=dark;p.fillRect(x,y,size*3,size*2.7)
    p.fillStyle=light;p.fillRect(x-1,y-.8,size*2,size)
   }else{
    p.fillStyle=dark;p.fillRect(x,y,size*1.6,size*3)
    p.fillStyle=light;p.fillRect(x-.57,y-size*1.1,size*1.08,size*3.35)
   }
  }
 }
 g.globalAlpha=.78;g.drawImage(c,a.x-k*2.65,a.y-k*2.65,k*5.3,k*5.3);g.globalAlpha=1
}
function onScreen(v,o,margin){
 const l=v.lens,[x,y]=l.screen(o.x,o.y,-v.groundHeight)
 return x>=-margin&&x<=v.w+margin&&y>=-margin&&y<=v.h+margin
}
export function drawTree(v,s,obj,a,j,f=0,fallAngle=a.a){
 const r=a.r,z=v.lens.scale,g=v.sky
 if(!onScreen(v,a,r*z*1.65))return
 const patch=sin(a.x*.008+a.y*.003)+.7*cos(a.y*.014-a.x*.003)
 const area=region(a.x,a.y)
 const broad=patch>.34||area===1&&patch>-.6
 const leaf=broad?(area===2||area===3||j%11===0?6:j%3===0?7:4+(j%2)):j%4
 const size=r*(broad?1.22:1.18),pixels=size*z,low=v.eco||v.render.cpu
 const far=pixels<(low?38:19),near=pixels>(low?94:47)
 const age=s.t-(s.charred?.[j]??Infinity),burnt=age>1.7
 const scorch=Math.min(1,Math.max(0,age/1.7))
 if(pixels<10&&!f&&!burnt){
  shade(g,a.x+5,a.y+5,r*.86,r*.72,.52)
  g.fillStyle=area===3?'#685738':broad?'#3e642f':'#224736'
  g.beginPath();g.arc(a.x,a.y,r*.57,0,Math.PI*2);g.fill()
  g.fillStyle=broad?'#718d42':'#40684a';g.beginPath();g.arc(a.x-r*.18,a.y-r*.18,r*.36,0,Math.PI*2);g.fill()
  return
 }
 // Bank followed by pitch rotates the vertical stem onto the fall vector,
 // preserving the tree's initial yaw. No last-minute turn around the roots.
 let dx=.49,dy=.62,bank=0,pitch=0
 if(f){
  const turn=f*1.52,height=cos(turn),tilt=sin(turn),d=a.a-fallAngle
  dx=dx*height+cos(fallAngle)*tilt*.64
  dy=dy*height+sin(fallAngle)*tilt*.64
  bank=Math.asin(tilt*cos(d));pitch=Math.atan2(tilt*sin(d),height)
 }else if(!far&&!v.reduce){
  const wave=sin(s.t*2.35-a.x*.016-a.y*.023)
  const wind=(wave+.22*sin(s.t*4.4+a.a)+.44)*(.021+.042*s.rain)
  const push=disturbance(s,a.x,a.y)
  const gust=.74+.25*wave
  const x=(s.windX??10)*.0031*gust+wind*.4+push.x*.18,y=(s.windY??5)*.0031*gust+push.y*.18
  bank=x*cos(a.a)+y*sin(a.a);pitch=x*sin(a.a)-y*cos(a.a)
  dx+=x*.64;dy+=y*.64
 }
 if(burnt){
  shade(g,a.x+dx*r,a.y+dy*r,r*.55,r*.49,.48)
 }else{
  shade(g,a.x+dx*r,a.y+dy*r,r*(broad?.94:.75),r*(broad?.82:.68),.56)
  if(!far&&v.cast)v.cast('canopy:'+leaf,a,size,a.a,s.rain,f)
  if(!far)shade(g,a.x+dx*r*.25,a.y+dy*r*.25,r*.56,r*.51,.64)
 }
 const tone=scorch&&!burnt?[1-.49*scorch,1-.94*scorch,1-.97*scorch]:f&&!burnt?[.91,.73,.68]:area===3?[.89,.63,.61]:area===2?[1.32,.82,.62]:area===1?[.82,1,1.15]:undefined
 const level=burnt?24:far?16:near?8:0
 if(f){
  const q=size*f
  g.save();g.translate(a.x,a.y);g.rotate(fallAngle)
  g.fillStyle='#141d13a3';g.fillRect(0,-r*.09,q,r*.21)
  g.fillStyle='#a5754b';g.fillRect(0,-r*.05,q*.87,r*.1);g.restore()
  if(!v.reduce&&f<1){
   g.fillStyle=burnt?'#594335':'#9caa4a'
   for(let n=0;n<9;n++){
    const u=n*2.4+j,d=q*(.45+.2*(n%4))
    g.fillRect(a.x+d*cos(u)+q*cos(fallAngle),a.y+d*sin(u)+q*sin(fallAngle),2,3)
   }
  }
 }
 obj('canopy:'+(leaf+level),a,size,f*r*(burnt?.052:.17),a.a,bank,pitch,0,tone)
}

// Broken runs of the old maglev line. The overgrown path between the wreck
// and the first repair station doubles as a quiet landmark without a HUD.
const routes=[
 [[-55,2940],[-192,2810],[-390,2722],[-522,2564],[-700,2320]],
 [[-714,2170],[-677,2065],[-688,1975],[-528,1830],[-402,1662]],
 [[-339,1510],[-245,1358],[-287,1179],[-159,998],[-63,777],[-12,488]],
 [[-2932,-495],[-2720,-657],[-2780,-898],[-3044,-1195]],
 [[400,-2440],[231,-2111],[280,-1734],[481,-1515]],
 [[257,264],[408,208],[734,203],[980,53],[1341,74]],
 [[2116,237],[2294,338],[2501,508],[2782,513]],
 [[3283,-1987],[3409,-1822],[3486,-1683]],
 [[-2998,2173],[-3073,1965],[-3017,1667]]
]
const routePoints=[]
for(let j=0;j<routes.length;j++){
 const path=routes[j]
 for(let k=1;k<path.length;k++){
  const [x,y]=path[k-1],[u,v]=path[k],a=Math.atan2(v-y,u-x)
  const n=Math.ceil(hypot(u-x,v-y)/31)
  for(let i=0;i<n;i++){
   const X=x+(u-x)*i/n,Y=y+(v-y)*i/n
   if(shore(X,Y)<18)continue
   routePoints.push({x:X,y:Y,a,pylon:i===0,active:j<3})
  }
 }
}
function relics(v,obj){
 const g=v.sky,z=v.lens.scale
 for(const o of routePoints){
  if(!onScreen(v,o,55))continue
  const {x,y,a}=o
  if(o.pylon){
   shade(g,x+5,y+5,23,17,.83)
   obj('pylon:'+Number(o.active),o,16,0,a-PI*.5)
  }else if(z>.52){
   g.save();g.translate(x,y);g.rotate(a)
   g.fillStyle='#51382338';g.fillRect(-18,-5.5,33,12)
   g.fillStyle='#1929257e';g.fillRect(-11,-3,27,7)
   g.fillStyle='#c2b9a990';g.fillRect(-11,-3,23,1.45)
   g.fillStyle='#9b977997';g.fillRect(-8,1,16,1.36)
   g.fillStyle='#344440a6';g.fillRect(-10,-4,3,8)
   g.restore()
  }
 }
}

// Sparse world grid, jittered with a per-cell seed. Evaluate a cell only on
// first entry. The 146 m lattice is invisible because neighbours share no offset.
const grid=new Map(),cell=146
function scatter(i,j){
 const key=i+128*j
 if(grid.has(key))return grid.get(key)
 const random=stream(Math.imul(i,73856093)^Math.imul(j,19349663))
 const x=(i+random())*cell,y=(j+random())*cell,d=shore(x,y)
 const list=[]
 grid.set(key,list)
 if(d<-5||d>240&&random()<.12)return list
 const rock=d<53||random()>.84
 const n=rock?3:4,area=region(x,y)
 for(let m=0;m<n;m++){
  const u=random()*T,rr=m?20+random()*54:0
  const X=x+rr*cos(u),Y=y+rr*sin(u)
  if(Y>2920&&Y<3200&&Math.abs(X-(Y-3000)*.62)<84)continue
  const stone=rock&&m!==2
  if(shore(X,Y)<(stone?-3:5))continue
  const r=stone?(m?6+random()*11:13+random()*16):(9+random()*10)
  const a=stone?.36+sin(X*.003)*.57+random()*.29:u
  list.push({x:X,y:Y,a,r,stone,area,key:(stone?'skerry:':'sedge:')+(area+4*floor(random()*2))})
 }
 return list
}
export function decorate(v,s,obj,inView){
 const l=v.lens,g=v.sky,z=l.scale
 v.groundHeight=s.p.z
 for(let i=0;i<peaks.length;i++){
  if(i===0&&s.broken)continue
  const [x,y,r,height]=peaks[i]
  if(!inView({x,y},r*3))continue
  shade(g,x+.44*height,y+.33*height,r*1.51,r*1.45,.84)
  shade(g,x,y,r*1.6,r*1.6,.68)
 }
 relics(v,obj)
 meadow(v,s,obj,shade,region)
 const near=v.eco?610:875,far=v.eco?1030:1640
 const span=min(s.viewRange+90,far),x0=floor(l.x/cell),y0=floor(l.y/cell)
 let budget=v.eco?50:v.render.cpu?109:167
 // Visit the centre first so the budget never cuts clear bands across the map.
 for(let ring=0;ring<=Math.ceil(span/cell)&&budget>0;ring++){
  for(let i=-ring;i<=ring;i++)for(let j=-ring;j<=ring;j++){
   if(Math.abs(i)<ring&&Math.abs(j)<ring)continue
   for(const a of scatter(i+x0,j+y0)){
    if(!inView(a,35)||!onScreen(v,a,46))continue
    const d2=(a.x-l.x)**2+(a.y-l.y)**2
    if(d2>far*far||!a.stone&&(d2>near*near||a.r*z<5.4||s.scars.some(o=>(o.x-a.x)**2+(o.y-a.y)**2<o.r*o.r)))continue
    const k=a.r*(a.stone?1:max(0,min(1,(near-sqrt(d2))/110)))
    if(k<1)continue
    shade(g,a.x+k*.13,a.y+k*.08,k*1.39,k*1.08,a.stone?.76:.39)
    if(!v.eco&&k*z>10)edgeLayer(g,a,k)
    const wind=a.stone?0:(.14+s.rain*.13)*sin(a.x*.013+a.y*.018+s.t*3.1)
    obj(a.key,a,k,0,a.a,wind*cos(a.a),wind*sin(a.a))
    if(--budget<=0)return
   }
  }
 }
}
