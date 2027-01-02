import {cathedral,installation,array,equipment} from './ossuary.mjs'
// The buried hull is lofted in world metres. Hull stations line up across LOD seams.
const {cos,sin,PI,pow,abs,sqrt,max,min}=Math,T=2*PI
const iron=0x20323a,deep=0x0e1e25,brass=0xc99155,trim=0xedce86,teal=0x3e766e,arc=0x66ffde
const paints=[0x718785,0x899487,0x667879,0x607a77,0x9ca08d,0x536e6a,0x7d8170]
function band(h,x,y,z,r,w,hgt,start,span,col,n,mat=0){
 const curve=(a,d,m)=>[x+cos(a)*d,y+sin(a)*d,z+m]
 for(let j=0;j<n;j++){
  const a=start+span*j/n,b=start+span*(j+1)/n
  const side=u=>[curve(u,r,0),curve(u,r+w,0),curve(u,r+w*.9,hgt),curve(u,r+w*.13,hgt)]
  h.solid(side(a),side(b),col,mat)
 }
}
function heart(h,i,lod){
 if(i===2||i===3){
  for(let j=0;j<6;j++){
   h.rot=j*PI/3
   h.plate([[.035,0],[.58,-.34],[1.14,-.16],[.83,.26],[.32,.16]],.01,.36,iron,.81,6.6)
   h.plate([[.12,0],[.66,-.18],[1.09,-.13],[.67,.11]],.37,.12,brass,.89)
   h.box(.64,0,.49,.42,.032,.024,i===2?arc:0xffb476,1)
  }
  h.rot=0
  for(let j=0;j<4;j++)band(h,0,0,.44+.1*j,.38-.076*j,.086,.11,.08+j*.85,5.51,j===3?arc:teal,29,j===3?1:0)
  return
 }
 h.disc(0,0,0,.98,.17,iron,0,36)
 h.disc(0,0,.17,.81,.04,deep,0,36)
 band(h,0,0,.193,.54,.026,.02,0,T,arc,32,1)
 for(let j=0;j<12;j++){
  if(j===4+i)continue
  const a=T*j/12
  band(h,0,0,.14,.67,.31,.16+.085*cos(j*6),a,.49,j%3?teal:brass,lod?5:3,6.6)
  h.rot=a+.2
  h.plate([[.24,0],[.5,-.15],[.68,-.06],[.57,.14],[.46,.16]],.2,.085,j%2?0x476267:0x68837a,.91,6.6)
  h.box(.83,0,.374,.11,.041,.018,j===6?trim:arc,1)
  if(lod)for(let k=0;k<4;k++)h.box(.78+k*.036,-.1,.352,.013,.072,.022,iron)
  h.rot=0
 }
 h.disc(0,0,.2,.29,.12,brass,0,24)
 h.disc(0,0,.32,.22,.07,iron,0,24)
 h.disc(0,0,.39,.148,.055,arc,1,24)
}
export function hullWidth(x){
 const t=min(1,max(0,(x+1340)/2800))
 return 72+202*sin(t*PI)**.63+96*sin(2*t*PI)+47*cos(5*PI*t)+118*Math.exp(-((t-.31)**2)/.008)-61*t
}
const curve=x=>33*sin(x/316)-.062*x
function relic(h,id,lod){
 const origin=(id-3.5)*350,fractured=id===3||id===6,cut=fractured?62:0
 const v=(x,t,side,off=0,sw=0)=>{
  const u=x+sw*t*t
  const w=hullWidth(u)*(side===1&&u>180?1-.19*cos(u*.009):1)
  const roof=21+.157*w+17*sin(u*.008)
  const rim=16*sin(u/145+side)+13*cos(u/51)
  return [u-origin,curve(u)+side*t*w,(roof-rim)*sqrt(max(.004,1-t*t))+rim+off]
 }
 for(const side of [-1,1]){
  const n=lod?15:9,m=lod?11:6
  const seam=(x,t,e)=>v(x,t,side,e,0)
  function skin(fn,start,end,w0,w1,rows,cols,col,mat=6.6){
   for(let j=0;j<rows;j++){
    const x=start+(end-start)*j/rows,u=start+(end-start)*(j+1)/rows
    for(let i=0;i<cols;i++){
     const a=w0+(w1-w0)*i/cols,b=w0+(w1-w0)*(i+1)/cols
     const A=fn(x,a),B=fn(u,a),C=fn(u,b),D=fn(x,b),ref=[A[0],A[1],-300]
     h.tri(A,B,C,ref,col,mat);h.tri(A,C,D,ref,col,mat)
    }
   }
  }
  const lo=origin-175,hi=origin+175
  skin(seam,lo+cut*.4,hi,0,1,n,m,iron)
  for(let i=0;i<4;i++){
   const x=lo+cut+i*(350-cut)/4,step=(350-cut)/4
   const gap=(i===1&&side===1&&id===2)||(i>1&&id===5&&side<0)
   const tip=gap?.62:.979
   const fan=(x,t)=>v(x,t,side,6+8*sin(t*PI),-103)
   // Armour follows the curvature of the keel. Bare conduits in the torn openings.
   skin(fan,x+2,x+step-4,.125,tip,lod?4:2,m,paints[(i+id+(side+1))%7])
   skin((a,t)=>v(a,t,side,12+9*sin(t*PI),-103),x+step-11,x+step-4,.107,tip,1,m,(i+id)%3===0?brass:0x455b5a)
   if(lod)for(let j=1;j<=4;j++){
    const depth=.18+j*.134
    if(depth>=tip)break
    skin((a,t)=>v(a,t,side,8+8*sin(t*PI),-103),x+3,x+step-14,depth,depth+.011,2,1,0x394d4b)
   }
   for(let j=0;j<(lod?6:3);j++){
    const t=.195+.046*j,[a,b,c]=fan(x+step*.7,t)
    h.box(a,b,c,22,4,3,deep,0,.92)
    if((i+j+id)%4===0)h.box(a,b,c+3.1,13,2.4,1,arc,1)
   }
   if(!gap)skin((a,t)=>v(a,t,side,8,-103),x,x+step-2,.947,.982,3,2,brass)
  }
  for(const [a,b,z,col,lit] of [[.024,.048,4,arc,1],[.061,.12,11,brass,6.6],[.51,.524,21,0xc0ad7b,6.6],[.73,.744,18,iron,0]]){
   skin((x,t)=>v(x,t,side,z),lo+cut,hi,a,b,n,1,col,lit)
  }
  if(fractured)for(let j=0;j<12;j++){
   const t=j/13,[a,b,c]=v(lo+cut,t,side)
   h.box(a-25,b,c-21,55+44*cos(j*2.7),7+j%4,9,j%2?brass:teal,0,.72)
  }
 }
 if(id===1||id===2||id===5){
  // Swept supporting fins form a broken crescent well outside the central hull.
  for(const side of [-1,1]){
   const len=(id===2?539:id===1?334:268)*(id===2&&side>0?.76:1)
   const n=lod?22:14
   const rib=(j,l,r,d)=>{
    const t=j/n,x=85-488*t*t,y=curve(origin)+side*(hullWidth(origin)*.65+t*len)
    const w=148*pow(1-t,.72)+4,z=18+94*sin(PI*t*.84)-44*t
    // A pinched trailing edge makes the cross-section read as an aerofoil.
    if(l < -.9)l+=.048*t
    if(r > .98)r-=.032*t
    return [[x+l*w,y,z-52],[x+r*w,y,z-54],[x+r*w,y,z+d],[x+l*w,y,z+15+d]]
   }
   for(let i=0;i<n;i++){
    if(i>n*.64&&id===2&&side===1)break
    for(const [l,r,d,col] of [[-1,-.28,6,teal],[-.27,.78,15,paints[(i>>2)%6]],[.78,1,8,brass]]){
     h.solid(rib(i,l,r,d),rib(i+1,l,r,d),col,6.6)
    }
    const flange=(start,end,l,r,top,depth,col,m=6.6)=>{
     const q=f=>{
      const [,,A,B]=rib(f,l,r,top)
      return [[B[0],B[1],B[2]-depth],[A[0],A[1],A[2]-depth],A,B]
     }
     h.solid(q(start),q(end),col,m)
    }
    const torn=id===2&&side===1&&i>=n*.64-1
    const stripe=i%6===0||torn
    flange(i,i+1,-.77,-.54,17,13,deep)
    flange(i+.04,i+.89,-.735,-.642,20,5,stripe?brass:arc,stripe?6.6:1)
    flange(i,i+1,.65,.81,26,13,brass)
    if(i%4===0)flange(i,i+.23,-1,1,32,14,iron)
    // The broken tip exposes a fan of severed conductors.
    if(torn)for(let k=0;k<8;k++){
     const u=-.98+.24*k,d=.25+1.22*sin(42*k)**2
     flange(i+.94,i+1+d,u,u+.086,k%3?5:-14,8,k%4===0?arc:brass,k%4===0?1:6.6)
    }
    if(lod||i%2===0){
     const shade=i%3?iron:teal
     flange(i+.28,i+.88,-.39,.51,22,10,shade)
     for(let q=0;q<(lod?4:1);q++){
      const r=-.32+.19*q
      flange(i+.32,i+.76,r,r+.11,25,5,q===2&&stripe?brass:deep)
     }
     // Copper heat exchanger along the vertical outside edge.
     flange(i,i+1,.95,1.04,-6,9,brass)
     flange(i+.16,i+.9,.97,1.02,-20,7,deep)
    }
   }
  }
 }
 cathedral(h,id,lod)
 for(let q=0;q<h.data.length;q+=10){h.data[q]/=530;h.data[q+1]/=530;h.data[q+2]/=530}
}
function works(h,k,lod){
 const paint=[0xc56439,0x5cafa3,0xc0a164,0x8c899b,0x68b4d7,0xb38a5e,0xb3493b][k]
 const steel=0x586974
 h.disc(0,0,-.045,.91,.12,iron,0,12)
 for(let i=0;i<6;i++){
  h.rot=i*PI/3
  h.plate([[.36,-.18],[.81,-.24],[1.05,-.13],[1.05,.13],[.81,.24],[.36,.18]],0,.19,steel,.84)
  h.box(.81,0,.18,.28,.29,.047,paint,0,.93)
  for(const y of [-.117,.117])h.box(.81,y,.217,.27,.024,.024,trim)
  for(let j=-2;j<=2;j++)h.box(.81+j*.04,0,.225,.02,.17,.016,deep)
  h.box(.54,0,.19,.085,.29,.145,iron)
  h.box(.54,0,.33,.06,.19,.025,0xff8844,1)
  if(i===2||i===4||i===3&&k===1){
   const H=.61+.23*(i%2)+.18*(k===0)
   h.disc(.897,0,.216,.146,H,iron,0,12)
   for(let j=1;j<=4;j++)h.disc(.897,0,.19+H*j*.25,.154,.052,j===4?paint:steel)
   h.disc(.897,0,.25+H,.103,.015,deep)
   h.disc(.897,0,.266+H,.077,.01,0xff9935,1)
   if(lod)for(let a=0;a<8;a++)h.box(.897+.14*cos(a*PI/4),.14*sin(a*PI/4),.25,.017,.017,H,brass)
  }
 }
 h.rot=0
 h.disc(0,0,.06,.502,.238,steel,0,16)
 h.disc(0,0,.27,.42,.09,deep)
 band(h,0,0,.328,.315,.142,.085,0,T,paint,24)
 for(let i=0;i<10;i++){
  h.rot=T*i/10
  h.box(.38,0,.409,.084,.08,.019,iron)
  h.box(.38,0,.428,.03,.046,.006,i%2?arc:trim,1)
 }
 h.rot=0
}
export function fabricate(h,type,i,lod){
 if(type==='hulk')relic(h,i,lod)
 else if(type==='heart')heart(h,i,lod)
 else if(type==='works'){works(h,i,lod);installation(h,i,lod)}
 else if(type==='equipment')equipment(h,i)
 else if(type==='aerial')array(h)
 else return
 return h.data
}
