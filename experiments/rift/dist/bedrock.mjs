import {scatter} from './fault.mjs'
// Quarry coordinates in metres. Only the history of the cuts and moving
// solids is saved. The height field can be rebuilt on any rendering backend.
const {abs,sqrt,floor,ceil,sin,cos,min,max,hypot}=Math
const pitch=10,W=485,N=W*W,R=242,C=-5700
const clamp=x=>max(0,min(1,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const random=i=>{i=Math.imul(i^i>>>15,0x2c1b3c6d);i=Math.imul(i^i>>>12,0x297a2d39);return ((i^i>>>15)>>>0)/4294967296}
const bank=Float32Array.from({length:65536},(_,i)=>random(i+391))
function noise(x,y){
 const i=floor(x),j=floor(y),k=(i+256*j)&65535
 let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v)
 return ((1-u)*bank[k]+u*bank[(k+1)&65535])*(1-v)+v*((1-u)*bank[(k+256)&65535]+u*bank[(k+257)&65535])-.5
}
const original=new Float32Array(N).fill(NaN),grade=new Uint8Array(N),haul=new Uint8Array(N)
function base(k){
 if(original[k]===original[k])return original[k]
 const x=(k%W-R)*pitch,y=(floor(k/W)-R)*pitch
 const a=noise(x/340,y/350),b=noise(x/87,y/81),c=noise(x/32,y/34),f=bank[k&65535]-.5
 const d=sqrt(x*x*.91+y*y),r=d+119*a+42*b+13*c
 const tier=(r-90)/198,lo=floor(tier),v=tier-lo
 const road=clamp(1-abs(d-2140+105*(Math.atan2(y,x)+Math.PI))/36)
 const lip=smooth((v-.67)*3.54)
 const z=-104+min(9.2,max(0,lo+lip))*11.9
 const undulation=16*a+13*b+9*c+4*f
 const ledge=12*sin(2.79+lo)*smooth(v*6)*(1-lip)+9*smooth((v-.57)*5)*(1-lip)
 grade[k]=max(0,min(255,131+88*a+91*b+65*c+f*72+27*cos(lo*2.7)))
 haul[k]=road*255
 original[k]=min(27,(z+ledge+undulation)*(1-road)+(6-(2140-d)*.066)*road)
 return original[k]
}
export function primeRock(){
 // The first cuts occur on the west wall.
 for(let j=289;j<362;j++)for(let i=53;i<156;i++)base(i+j*W)
}
const fields=new WeakMap()
function stamp(field,o){
 const x=o.x/pitch+R,y=(o.y-C)/pitch+R,r=max(2.2,o.r/pitch),span=r*1.52
 const depth=min(130,o.r*.56),amount=o.power??1
 const delta=[],start=o.t,slow=o.r>200?.76:.36
 for(let j=max(1,floor(y-span));j<=min(W-2,ceil(y+span));j++)for(let i=max(1,floor(x-span));i<=min(W-2,ceil(x+span));i++){
  const dx=(i-x)/r,dy=(j-y)/r,d=sqrt(dx*dx+dy*dy)
  if(d>1.5)continue
  const k=j*W+i,w=bank[(k*7)&65535]
  const u=d*(1+.29*noise(i*.19+o.a,j*.23)+.14*noise(i*.058,j*.078))
  if(u>=1.32)continue
  const slump=smooth((1.04-u)*3.2)
  const rim=max(0,1-abs(u-1.026)*3.65)
  const dz=amount*depth*(rim*rim*(.083+.132*w)-slump*(1.025-.44*u*u+.155*(w-.5)))
  delta.push(k,dz,u*.31+w*.15)
 }
 field.running.push({start,slow,delta})
}
function terrain(m,t){
 let f=fields.get(m)
 if(!f){f={sink:new Float32Array(N),now:new Float32Array(N),running:[],count:0,time:-1,revision:0};fields.set(m,f)}
 const list=m.cuts||m.holes
 if(t===f.time&&f.count===list.length)return f
 while(f.count<list.length)stamp(f,list[f.count++])
 f.time=t
 if(f.running.length){
  f.revision++
  for(const a of f.running)for(let i=0;i<a.delta.length;i+=3)f.now[a.delta[i]]=0
  for(let n=f.running.length-1;n>=0;n--){
   const a=f.running[n],age=(t-a.start)/a.slow,b=a.delta,done=age>=1.5
   for(let i=0;i<b.length;i+=3){
    const k=b[i],dz=b[i+1]
    if(done)f.sink[k]+=dz
    else f.now[k]+=dz*smooth(age-b[i+2])
   }
   if(done)f.running.splice(n,1)
  }
 }
 return f
}
const value=(f,k)=>max(-288,min(33,base(k)+f.sink[k]+f.now[k]))
function sample(f,x,y){
 const u=x/pitch+R,v=(y-C)/pitch+R,i=floor(u),j=floor(v)
 if(i<1||j<1||i>=W-1||j>=W-1)return 0
 const k=j*W+i,a=u-i,b=v-j
 return (1-b)*((1-a)*value(f,k)+a*value(f,k+1))+b*((1-a)*value(f,k+W)+a*value(f,k+W+1))
}
export const inPit=(x,y)=>abs(x)<2390&&abs(y-C)<2350
export function floorZ(s,x,y){
 const m=s.mission
 return m&&!m.orbit&&inPit(x,y)?sample(terrain(m,s.t),x,y):0
}
function pieces(m,x,y,h,r,seed,count,type,vx=0,vy=0){
 const fr=m.fragments??=[]
 for(let j=0;j<count;j++){
  const a=seed*1.804+j*2.3999,u=cos(a),v=sin(a)
  const f=random(seed*811+j*37),g=random(seed*199+j+7)
  const d=(.14+.7*f)*r,k=(.29+g*.84)*min(208,79+.62*r)
  const size=type===2?26+17*g:min(31,max(3.2,(.036+.12*g)*r))
  fr.push({x:x+d*u,y:y+d*v,z:h+size+f*9,vx:vx+u*k,vy:vy+v*k,vz:57+g*97+min(68,r*.34),r:size,
   type,rot:a,tilt:f,spin:(.32+g)*9*(j%2?1:-1),bounces:0})
 }
 if(fr.length>108)fr.splice(0,fr.length-108)
}
export function fracture(s,o,r,kind='shock'){
 const m=s.mission
 if(!m||m.orbit||!inPit(o.x,o.y))return
 const {x,y}=o
 const list=m.cuts??=m.holes.map(b=>({...b}))
 const prev=list.at(-1)
 if(kind==='hit'&&prev&&s.t-prev.t<.15&&hypot(prev.x-x,prev.y-y)<r*.7)return
 const h=floorZ(s,x,y)
 const cut={x,y,r,t:s.t,a:(m.serialCut=(m.serialCut||0)+1)*1.89,power:kind==='hit'?.64:1}
 // Saturation is local. Stop adding depth where rock has already bottomed out.
 if(h>-262&&list.length<512)list.push(cut)
 m.holes.push({...cut,h,harmless:kind==='hit'})
 if(m.holes.length>35)m.holes.shift()
 pieces(m,x,y,h,r,m.serialCut,r>185?17:r>88?9:4,0)
 for(const a of m.stone){
  if(a.down||a.crack)continue
  const d=hypot(a.x-x,a.y-y)
  if(d>r+a.r*.85)continue
  a.crack=s.t+.035+d/830
  a.dir=Math.atan2(a.y-y,a.x-x)
  a.top=floorZ(s,a.x,a.y)
 }
}
export function shear(s,a,r=88){
 const m=s.mission
 if(!m||m.orbit)return
 pieces(m,a.x,a.y,a.z||87,r,47+floor(s.t*31),7,1,a.vx*.34||0,a.vy*.34||0)
}
export function detach(s,index,o,angle){
 const m=s.mission
 ;(m.fallen??=[])[index]={angle,t:s.t,x:o.x,y:o.y}
 pieces(m,o.x,o.y,91,154,index+83,7,2)
 const k=[215,257,232][index],dx=-sin(angle),dy=cos(angle)
 const a={x:o.x+1.51*k*dx,y:o.y+1.51*k*dy,z:107}
 pieces(m,a.x,a.y,a.z,81,index+41,6,1,-dy*72,dx*72)
}
export function rubbleStep(s,dt,api){
 const m=s.mission
 if(!m||m.orbit||(!m.cuts&&!m.fragments))return
 const f=terrain(m,s.t)
 // A second impact removes support beneath previously settled debris.
 if(f.running.length&&m.rubble?.length){
  let n=0
  for(const a of m.rubble){
   const h=sample(f,a.x,a.y)
   if(a.base-h>Math.max(3,a.r*.23)&&m.fragments.length<108){
    m.fragments.push({...a,z:a.base+a.r*.62,vx:0,vy:0,vz:-4,spin:1.9,bounces:0})
   }else m.rubble[n++]=a
  }
  m.rubble.length=n
 }
 for(const a of m.stone)if(a.crack&&!a.down&&s.t>=a.crack+.32){
  a.down=s.t;m.changedRock=(m.changedRock||0)+1;pieces(m,a.x,a.y,a.top+a.r*.42,a.r,floor(a.x*47),6,0,45*cos(a.dir),45*sin(a.dir))
  api.fx(s,'spark',{...a,z:a.top+10},'#ffbc79',4)
 }
 const fr=m.fragments
 if(!fr?.length)return
 scatter(fr)
 let count=0
 for(const a of fr){
  const k=1-dt*.17
  a.vx*=k;a.vy*=k;a.vz-=262*dt;a.x+=dt*a.vx;a.y+=dt*a.vy;a.z+=dt*a.vz
  a.rot+=a.spin*dt;a.tilt+=dt*a.spin*.67
  const h=sample(f,a.x,a.y)+a.r*.62
  if(a.z<h){
   const x=(sample(f,a.x-8,a.y)-sample(f,a.x+8,a.y))/16,y=(sample(f,a.x,a.y-8)-sample(f,a.x,a.y+8))/16
   const impact=(a.vx*x+a.vy*y+a.vz)/(1+x*x+y*y)
   a.z=h
   if(impact<0){
    const impulse=-impact*(a.type?1.38:1.24)
    a.vx=(a.vx+x*impulse)*.68;a.vy=(a.vy+y*impulse)*.68;a.vz=(a.vz+impulse)*.76
    a.spin*=.57;a.bounces++
    if(impact< -100&&a.r>11&&a.bounces===1){
     const dust=m.dust??=[]
     dust.push({x:a.x,y:a.y,z:h,t:s.t,r:a.r*2.6,a:a.rot})
     if(dust.length>25)dust.shift()
    }
   }
   if(a.bounces>5||a.bounces>0&&hypot(a.vx,a.vy,a.vz)<26){
    if(a.r>7){
     const rubble=m.rubble??=[]
     rubble.push({base:h-a.r*.62,x:a.x,y:a.y,r:a.r,rot:a.rot,tilt:a.tilt,type:a.type})
     if(rubble.length>98)rubble.shift()
    }
    continue
   }
  }
  if(a.r>12&&!a.hit&&s.p.z<105&&!s.hive.left&&hypot(a.x-s.p.x,a.y-s.p.y,a.z-s.p.z)<a.r+15){
   a.hit=true;s.p.vx+=a.vx*.19;s.p.vy+=a.vy*.19
   if(a.vz< -56&&!(m.shardHit>s.t)&&!s.p.inv){m.shardHit=s.t+.9;api.hurt(s,min(9,ceil(a.r*.24)),{cause:'rock'})}
  }
  if(a.z>-360&&abs(a.x)<5000&&a.y< -2700)fr[count++]=a
 }
 fr.length=count
}

// The same indexed surface feeds WebGL and the software z-buffer.
// Tiling in world coordinates keeps the ridges fixed while turning.
export function renderGround(v,s,anchors){
 const l=v.lens,m=s.mission,f=terrain(m,s.t),z=l.scale
 const dx=(abs(l.u)*l.w*.57+abs(l.v)*l.h*.84/l.c)/z+abs(l.v)*410
 const dy=(abs(l.v)*l.w*.57+abs(l.u)*l.h*.84/l.c)/z+abs(l.u)*410
 let step=(v.eco||v.render.cpu)?(z<.6?3:2):z<.5?2:1
 const cap=v.render.cpu?6100:v.eco?9400:25400
 while((2*dx/(pitch*step)+10)*(2*dy/(pitch*step)+10)>cap)step++
 const S=pitch*step
 const x0=max(-2390,(floor((l.x-dx)/(4*S))-1)*4*S),y0=max(-2390,(floor((l.y-C-dy)/(4*S))-1)*4*S)
 const x1=min(2390,(ceil((l.x+dx)/(4*S))+1)*4*S),y1=min(2310,(ceil((l.y-C+dy)/(4*S))+1)*4*S)
 const w=1+floor((x1-x0)/S),h=1+floor((y1-y0)/S)
 if(w<2||h<2)return
 const cpu=v.render.cpu
 const key=[x0,y0,w,h,step,m.changedRock].join('/')
 const revision=f.revision
 let tile=v.bench
 const reset=!tile||tile.key!==key||tile.state!==m
 if(reset||tile.revision!==revision||tile.rubble!==m.rubble?.length){
  const n=w*h
  const data=tile?.data.length===n*10?tile.data:new Float32Array(n*10)
  const indices=tile?.indices.length===n*6?tile.indices:new Uint16Array(n*6)
  let p=reset?0:tile.index.length
  // Reuse positions, normals and indices outside the changing surface.
  const shade=reset?new Float32Array(n):tile.shade
  if(reset||tile.rubble!==m.rubble?.length){
   shade.fill(1)
   for(const a of anchors){
    if(a.down)continue
    const r=(a.r||220)*1.32,bx=a.x+.22*r,by=a.y-C+.25*r
    if(bx+r<x0||by+r<y0||bx-r>x1||by-r>y1)continue
    for(let j=max(0,floor((by-r-y0)/S));j<h&&y0+j*S<by+r;j++)
     for(let i=max(0,floor((bx-r-x0)/S));i<w&&x0+i*S<bx+r;i++){
      const U=(x0+i*S-bx)/r,V=(y0+j*S-by)/r
      shade[j*w+i]*=1-.78*smooth(1-U*U-V*V)
     }
   }
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=x0+i*S,y=y0+j*S,k=(R+y/pitch)*W+R+x/pitch,d=j*w+i,u=d*10
   const H=value(f,k)
   if(!reset&&tile.rubble===m.rubble?.length&&data[u+2]===H&&f.now[k-1]===0&&f.now[k+1]===0&&f.now[k-W]===0&&f.now[k+W]===0&&tile.moving===f.running.length)continue
   const drop=base(k)-H,scar=clamp(drop*.044)
   const left=value(f,k-1),right=value(f,k+1),top=value(f,k-W),bottom=value(f,k+W)
   const nx=(left-right)*.05,ny=(top-bottom)*.05,nz=1/sqrt(nx*nx+ny*ny+1)
   const cavity=clamp((left+right+top+bottom-4*H)*.018)
   const stone=grade[k]/255,track=haul[k]/255*(1-scar)
   const depth=clamp((H+140)*.006)
   const light=(.54+max(0,(.72-.58*nx-.43*ny)*nz)*.77)*(1-.65*cavity)*(.61+depth*.45)
   const ore=.92+.17*sin(y*.039+x*.027+H*.28)
   const strength=shade[d]*light*ore*(.52+.8*stone)*(1-.45*scar)
   data[u]=x;data[u+1]=y+C;data[u+2]=H
   data[u+3]=nx*nz;data[u+4]=ny*nz;data[u+5]=nz
   data[u+6]=strength*(.32+.197*depth+.067*(1-nz))+.17*track
   data[u+7]=strength*(.306+.073*depth)+.13*track
   data[u+8]=strength*(.326-.034*depth)+.071*track
   if(y>1310){
    const grass=smooth((y-1420+78*sin(x*.012)+42*sin(y*.039+x*.028))/437)
    const sun=shade[d]*light*ore*(.62+.72*stone)
    data[u+6]+=(sun*(.206+.122*stone)-data[u+6])*grass
    data[u+7]+=(sun*(.196+.113*stone)-data[u+7])*grass
    data[u+8]+=(sun*(.132+.088*stone)-data[u+8])*grass
   }
   data[u+9]=7+scar*.4
   if(reset&&i+1<w&&j+1<h){
    if(y>2290)continue
    indices[p++]=d;indices[p++]=d+1;indices[p++]=d+w
    indices[p++]=d+1;indices[p++]=d+w+1;indices[p++]=d+w
   }
  }
  tile=v.bench={key,data,indices,index:reset?indices.subarray(0,p):tile.index,state:m,revision,shade,rubble:m.rubble?.length,moving:f.running.length}
 }
 let data=tile.data
 if(cpu){
  if(v.earthCopy?.length!==data.length)v.earthCopy=new Float32Array(data.length)
  v.earthCopy.set(data);data=v.earthCopy
 }
 v.render.engine.water({data,index:tile.index,alt:s.p.z,time:s.t,rock:true},l)
}

// Use the same elliptical solid for cover, fire control and local steering.
export function shelf(s,a,b){
 const m=s.mission
 if(!m||m.orbit||!inPit(a.x,a.y))return
 const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1
 for(const o of m.stone){
  if(o.down||o.crack)continue
  const k=clamp(((o.x-a.x)*dx+(o.y-a.y)*dy)/len)
  const x=o.x-a.x-dx*k,y=o.y-a.y-dy*k
  if(x*x+y*y>o.r*o.r)continue
  const h=((a.z||0)+((b.z||0)-(a.z||0))*k-floorZ(s,o.x,o.y)-o.r*.53)/.81
  if(x*x+y*y+h*h<=o.r*o.r)return o
 }
}
