// Curved ribs, thermal ducts and trusses. The sections are perpendicular
// to the tangent, including the vertical part of the arch.
const {hypot,sin,cos,PI,abs}=Math
const pitch=0x11212a,iron=0x2d4551,slate=0x5f7777,bone=0xb6b295,brass=0xc99155,lit=0x75ffe9,hot=0xffac56
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=p=>p.map(x=>x/(hypot(...p)||1))
function link(h,A,B,r,R,col,mat=0,n=5){
 const u=unit(B.map((b,j)=>b-A[j])),v=unit(cross(u,abs(u[2])>.94?[1,0,0]:[0,0,1])),w=cross(u,v)
 const wheel=(a,r)=>Array.from({length:n},(_,i)=>a.map((x,j)=>x+r*(v[j]*cos(i*2*PI/n)+w[j]*sin(i*2*PI/n))))
 h.solid(wheel(A,r),wheel(B,R),col,mat)
}
function arc(h,o,r,z,w,start,end,count,col,mat=6.6){
 const [x,y,t]=o
 const section=(a,s)=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([u,v])=>{
  const d=r+w*u
  return [x+cos(a)*d+s,y-.27*sin(a)*d+.57*w*v,t+z*sin(a)*(d/r)-.83*w*v]
 })
 for(let i=0;i<count;i++){
  const a=start+(end-start)*i/count,b=a+(end-start)/count
  h.solid(section(a,0),section(b,0),col,mat)
 }
}
export function cathedral(h,id,lod){
 // Three exhaust bells are embedded in the river bank.
 if(!id)for(let k=-1;k<=1;k++){
  const x=-107-57*(1-abs(k)),y=k*92+88,r=k?42:62
  const p=u=>[x+u,y+.22*u*k,34+u*.14]
  for(const [a,b,m,n,c] of [[-66,-51,1.08,1.11,brass],[-51,38,1.1,.78,iron],[38,168,.8,.67,slate],[-68,-66,.86,.83,pitch],[-70,-68,.59,.63,k===-1?lit:iron]]){
   link(h,p(a),p(b),m*r,n*r,c,c===lit?1:6.6,18)
  }
  for(let i=0;i<16;i++){
   const shift=(a,r)=>{const [x,y,z]=p(a);return [x,y+r*cos(i*PI/8),z+r*sin(i*PI/8)]}
   link(h,shift(-48,r*1.08),shift(48,r*.81),4,2,i%4?bone:brass)
  }
 }
 // The power cradle has two surviving ribs, a torn outer rim and a suspended winding.
 if(id===1||id===2){
  const o=[id===1?41:-309,159,68]
  if(id===1){
   for(let j=0;j<20;j++){
    if(j===4||j===5||j===15)continue
    const a=PI*j/17-.34
    arc(h,o,247,298,23,a,a+.176,3,j%3?slate:bone)
    arc(h,o,267,322,3.8,a,a+.17,3,j%3?brass:lit,j%3?0:1)
    arc(h,o,218,263,7,a,a+.184,3,pitch)
    arc(h,o,211,255,3.8,a,a+.168,3,j<12?lit:brass,j<12?1:0)
    if(j%2===0)arc(h,o,254,307,18,a,a+.054,2,brass)
    if(lod)for(let k=0;k<4;k++)arc(h,o,271,325,6,a+k*.042,a+k*.042+.021,1,iron)
   }
   for(let j=0;j<10;j++){
    const a=j*.245+.29
    if(j===3||j===2)continue
    const from=[o[0]+219*cos(a),o[1]-59*sin(a),o[2]+262*sin(a)]
    link(h,from,[o[0]+126*cos(a),o[1]-33*sin(a),o[2]+151*sin(a)],8,3,brass)
   }
   arc(h,o,122,147,8,.28,2.85,27,iron)
   arc(h,o,114,136,3,.32,2.82,24,lit,1)
  }
 }
 if(id===3){
  // Splintered vertical city. Houses are stepped and staggered along a
  // common leaning spine. Different storey counts leave a serrated skyline.
  for(let j=0;j<8;j++){
   const x=-131+j*35,y=-88+24*sin(4.5*j),H=61+197*sin(PI*(j+1)/9)**2
   const slice=(f,w)=>[[1,0],[.58,.73],[-.64,1],[-1,0],[-.52,-1],[.47,-.96]].map(([a,b])=>[x-H*.43*f+a*w,y+48*f+b*w*2.7,57+H*f])
   h.solid(slice(0,32),slice(.87,15),j%2?iron:slate,6.6)
   h.solid(slice(.87,16),slice(.97,12),j%3?lit:hot,1)
   h.solid(slice(.97,18),slice(1.09,12),bone,6.6)
   for(let k=1;k<7;k++){
    const f=k*.12
    h.solid(slice(f,34-18*f),slice(f+.028,37-18*f),k%3?pitch:brass)
    if(lod)h.solid(slice(f+.028,34-17*f),slice(f+.049,33-17*f),slate)
   }
   if(j===4||j===2||j===3)link(h,[x-H*.46,y+48,57+H],[x-H*.73,y+72,164+H],7,1,brass)
  }
 }
 if(id===7||id===6){
  const offset=id===7?350:0
  for(const side of [-1,1]){
   const pt=f=>[-133+f*677-offset,-54+side*(87-62*f+26*sin(f*PI)),33+89*sin(PI*f*.85)]
   for(let i=0;i<16;i++){
    const f=i/16,w=31*(1-f)+3
    if((i<8)!==(id===6))continue
    link(h,pt(f),pt(f+.061),w,w-1.6,i%4?bone:brass,6.6)
    const top=u=>{let p=pt(u);p[2]+=w;return p}
    link(h,top(f),top(f+.062),3,3,i%4?lit:iron,1)
   }
  }
 }
 // A partly uncovered railway on either side of the keel.
 for(const side of [-1,1]){
  const y=side*(id>=6?44:90)+33*sin((id-3.5)*350/316)-.062*(id-3.5)*350
  const z=id>5?62:id===2?111:85
  for(let i=0;i<8;i++){
   if((id===3||id===6)&&i<3)continue
   const x=-152+44*i
   const d=y+sin(id*1.8+i*.23)*24,e=z+10*sin(id*3+i*.42)
   h.box(x,d,e-46,43,33,47,pitch,0,.81)
   h.box(x,d,e-4,38,31,9,i%3?slate:brass,6.6,.79)
   for(const a of [-1,1])h.box(x,d+a*14,e-16,40,4,11,i%4?iron:lit,i%4?0:1)
   if(lod)for(let j=0;j<4;j++)h.box(x-13+j*8,d,e+5,4,18,3,j===2&&i%3===0?lit:iron,j===2&&i%3===0?1:0)
  }
 }
}
export function installation(h,k,lod){
 const c=[0xc27041,0x56b6b9,0xc0ad76,0x8c899b,0x68b4d7,0xb38a5e,0xb3493b][k]
 const foundry=k===0||k===5,radar=k===1||k===4
 // Assembly hall or capacitor galleries. Buried supply pipes flare into the foundations.
 for(let side of [-1,1]){
  const x=side*1.06,y=side*(foundry?.61:.3),height=foundry?.44:.28
  h.box(x,y,-.04,.64,1.18,.18,iron,0,.91)
  h.box(x,y,.132,.52,1.01,height,slate,0,.89)
  for(let i=0;i<7;i++){
   const Y=y+i*.139-.42
   h.box(x,Y,.13,.54,.035,height+.024,pitch)
   h.box(x,Y,height+.14,.415,.12,.038,i%2?c:iron,0,.92)
   if(lod)for(let j=-1;j<2;j++)h.box(x+.155*j,Y,height+.178,.126,.017,.007,j===0&&i%2?hot:pitch,j===0&&i%2?1:0)
  }
  for(let i=0;i<3;i++){
   let Y=y+.084*i-.08
   link(h,[x,Y,height*.73],[side*.34,Y,.21],.036,.036,i===2?c:brass,0,7)
   link(h,[x+side*.27,Y,.28],[x+side*.43,Y,.28],.036,.036,c)
   link(h,[x+side*.43,Y,.28],[x+side*.43,Y,-.02],.036,.036,iron)
  }
  if(foundry)for(let j=0;j<2;j++){
   const X=x+side*.362,Y=y+.25+j*.25
   h.disc(X,Y,.01,.126,.49,slate,0,14)
   for(let m of [.15,.34,.51])h.disc(X,Y,m,.135,.034,m===.51?c:iron)
   h.disc(X,Y,.545,.093,.02,pitch)
  }
  if(!foundry&&!radar)for(let j=-1;j<=1;j++){
   const Y=y+j*.32
   link(h,[x,Y,.395],[x+.26*side,Y,.72],.112,.099,iron,0,9)
   link(h,[x+.26*side,Y,.72],[x+.28*side,Y,.75],.096,.092,hot,1,9)
  }
 }
 if(radar){
  for(const side of [-1,1]){
   const X=-.49+side*.2,Y=-.88
   link(h,[X,Y,.01],[-.49+side*.11,Y,1.21],.034,.022,c)
   for(let i=0;i<4;i++)link(h,[X-.021*i*side,Y,.25*i],[-.49-side*(.17-.024*i),Y,.25*(i+1)],.014,.014,slate,0,4)
  }
  h.disc(-.49,-.88,1.17,.145,.12,brass)
 }
}
export function array(h){
 const rim=(a,r)=>[r*cos(a),r*sin(a)*.58+r*r*.74,r*sin(a)*.82-r*r*.5]
 for(let j=0;j<24;j++){
  const a=j*PI/12
  for(let k=0;k<4;k++){
   const p=(a,r)=>rim(a,.08+.18*r)
   const quad=[p(a,k),p(a+.26,k),p(a+.26,k+1),p(a,k+1)]
   h.tri(...quad.slice(0,3),[0,2,-2],j%4?slate:bone);h.tri(quad[0],quad[2],quad[3],[0,2,-2],j%4?slate:bone)
  }
  link(h,rim(a,.8),rim(a+.26,.8),.025,.025,brass)
  if(j%6===0)link(h,rim(a,.8),[0,.8,-.52],.016,.016,pitch)
 }
 h.disc(0,.8,-.52,.083,.086,hot,1)
}
export function equipment(h,k){
 const lamp=[hot,0x68ffbb,0xb7a3ff][k]
 if(k===0){
  h.disc(0,.22,.025,.17,.31,iron)
  h.disc(0,.22,.33,.41,.068,bone,0,18)
  h.disc(0,.22,.405,.33,.02,iron,0,16)
  h.disc(0,.22,.43,.22,.018,lamp,1,16)
 }else for(let d of [-1,1]){
  const x=d*(k===1?.83:.98)
  link(h,[0,.02,0],[x,0,.03],.109,.072,slate,0,6)
  if(k===1){
   h.tube(x,0,0,-.52,.46,.184,.165,0xbedbd4)
   for(let y of [-.54,-.22,.13,.37])h.tube(x,0,0,y,y+.092,.19,.19,y<0?lamp:iron,y<0?1:0)
  }else{
   link(h,[x,.61,-.14],[x*1.12,-.32,.42],.166,.212,iron,0,9)
   for(let j=0;j<4;j++){
    const f=j*.2
    link(h,[x*(1+.12*f),.61-.93*f,-.14+.56*f],[x*(1+.12*f),.54-.93*f,-.10+.56*f],.207,.207,lamp,1,8)
   }
  }
 }
}
