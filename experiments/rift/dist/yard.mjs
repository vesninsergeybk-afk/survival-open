import {buildColossus} from './colossus-art.mjs'
// Meshes use world units. The bow points down local -y. z is height above the flight deck.
import {buildSalvo} from './salvo-art.mjs'
import {buildBastion} from './bastion-art.mjs'
import {buildAbyss} from './abyss.mjs'
import {buildBiome} from './biomes.mjs'
import {machine,detail} from './machines.mjs'
import {buildRelic} from './relic-models.mjs'
import {buildAsset} from './foundry.mjs'
import {ridges} from './valley.mjs'
import {TAU,randomFor} from './flight.mjs'
const {cos,sin,PI}=Math
const alloy=0xd9e4ed, chalk=0xfbf9ec, steel=0x5c7285, ash=0x33455c, carbon=0x182338,
 copper=0xff7228, glass=0x133b59, blue=0x6ceaff, red=0xff393c, ruby=0xbe203b, gold=0xffb543, mint=0x6fffd4
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i]
const norm=v=>{let k=Math.hypot(...v)||1;return v.map(x=>x/k)}
const mean=points=>[0,1,2].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length)
class Hull {
 constructor(){this.data=[];this.rot=0}
 tri(a,b,c,ref,col,mat=0){
  let n=cross(sub(b,a),sub(c,a))
  if(Math.hypot(...n)<.00001)return
  if(n.reduce((s,x,i)=>s+x*(a[i]-ref[i]),0)<0){[b,c]=[c,b];n=n.map(x=>-x)}
  n=norm(n)
  for(const p of [a,b,c])this.data.push(...p,...n,(col>>16)/255,(col>>8&255)/255,(col&255)/255,mat)
 }
 solid(A,B,col,mat=0){
  let cr=cos(this.rot),sr=sin(this.rot)
  let spin=([x,y,z])=>[x*cr-y*sr,x*sr+y*cr,z]
  const a=A.map(spin),b=B.map(spin),o=mean([...a,...b])
  for(let i=1;i<a.length-1;i++){
   this.tri(a[0],a[i],a[i+1],o,col,mat)
   this.tri(b[0],b[i],b[i+1],o,col,mat)
  }
  for(let i=0;i<a.length;i++){
   let j=(i+1)%a.length
   this.tri(a[i],a[j],b[j],o,col,mat);this.tri(a[i],b[j],b[i],o,col,mat)
  }
 }
 plate(poly,z,h,col,inset=1,mat=0){
  const [x,y]=mean(poly.map(p=>[...p,0]))
  this.solid(poly.map(([u,v])=>[u,v,z]),poly.map(([u,v])=>[x+(u-x)*inset,y+(v-y)*inset,z+h]),col,mat)
 }
 box(x,y,z,w,l,h,col,mat=0,bevel=1){
  this.plate([[x-w/2,y-l/2],[x+w/2,y-l/2],[x+w/2,y+l/2],[x-w/2,y+l/2]],z,h,col,bevel,mat)
 }
 // Sections [y, half-width, lower deck, upper deck, centreline shift]
 spine(rows,palette,mat=0){
  let A
  for(let [i,[y,w,z,u,x=0]] of rows.entries()){
   const B=[[x-w*.65,y,z],[x+w*.65,y,z],[x+w,y,z*.57+u*.43],[x+w*.67,y,u],[x-w*.67,y,u],[x-w,y,z*.57+u*.43]]
   if(A)this.solid(A,B,Array.isArray(palette)?palette[(i-1)%palette.length]:palette,mat)
   A=B
  }
 }
 tube(x,y,z,a,b,r,t,col,mat=0,n=12){
  const loop=(v,k)=>Array.from({length:n},(_,i)=>[x+k*cos(i*TAU/n),y+v,z+k*sin(i*TAU/n)])
  this.solid(loop(a,r),loop(b,t),col,mat)
 }
 disc(x,y,z,r,h,col,mat=0,n=16){this.plate(Array.from({length:n},(_,i)=>[x+cos(i*TAU/n)*r,y+sin(i*TAU/n)*r]),z,h,col,.92,mat)}
 engine(x,y,z,r,lit,detailed){
  const n=detailed?20:detailed===false?12:10
  // Recess the hot core inside the bell. Each segment of the iris projects
  // past the throat so the nozzles have real depth when flying away.
  const drum=(a,b,u,v,col,m=0)=>this.tube(x,y,z,a*r,b*r,u*r,v*r,col,m,n)
  drum(-3,0,.78,1,carbon)
  drum(-2.8,-.55,.98,1.08,steel)
  drum(-.55,-.3,1.08,1,lit,1)
  drum(-.3,.48,1,.79,ash)
  drum(.46,.51,.71,.64,lit,1)
  if(!detailed)return
  drum(.51,.535,.41,.38,lit===0x411017?0x561305:lit===blue?0xc1fffd:0xffdd97,1)
  const pt=(a,d,t)=>[x+r*d*cos(a),y+t*r,z+r*d*sin(a)]
  for(let i=0;i<10;i++){
   const a=i*TAU/10+.018,b=a+TAU/10-.036
   const ref=[x,y,z]
   const skin=(D,E,F,G,c)=>{
    this.tri(D,E,F,ref,c)
    this.tri(D,F,G,ref,c)
   }
   const back=[pt(a,1.085,-.58),pt(b,1.085,-.58)]
   skin(pt(a+.071,1.01,-2.36),pt(b-.071,1.01,-2.36),back[1],back[0],i%2?carbon:ash)
   const f=.685+(i%2)*.061
   const A=pt(a,.814,f),B=pt(b,.814,f),C=pt(b,.719,f),D=pt(a,.719,f)
   skin(pt(a,1.038,-.24),pt(b,1.038,-.24),B,A,i%2?0x647787:0x96a8b7)
   skin(A,B,C,D,i%2?0xa9bbc0:0xc2cbd4)
   const inside=[pt(a,.66,.48),pt(b,.66,.48)]
   this.tri(D,C,inside[0],pt(a,1,.42),carbon)
   this.tri(C,inside[0],inside[1],pt(b,1,.42),carbon)
  }
 }
}
// The canopy is lofted independently of the metal collar. A curved windscreen
// and discrete ribs keep the reflected band legible at inspection distances.
function greenhouse(h){
 const rows=[[-16.1,.76,3.8,4.78],[-13,2.75,4.45,6.52],[-9,4.39,4.77,8.29],[-6,4.73,5.13,8.93],[-3,4.92,5.42,9.33],[0,4.83,5.67,9.22],[2.5,4.36,5.87,8.78],[4,3.78,5.94,8.07]]
 function profile([y,w,z,u],r=0){
  return Array.from({length:15},(_,j)=>{
   const a=j*PI/14
   return [(w+r)*cos(a),y,z+(u-z+r)*sin(a)]
  })
 }
 for(let i=1;i<rows.length;i++){
  const a=profile(rows[i-1]),b=profile(rows[i]),ref=[0,(rows[i-1][0]+rows[i][0])/2,3]
  for(let j=0;j<a.length-1;j++){
   h.tri(a[j],b[j],b[j+1],ref,glass,2)
   h.tri(a[j],a[j+1],b[j+1],ref,glass,2)
  }
 }
 for(const i of [2,6]){
  const a=profile(rows[i],.096)
  const b=a.map(([x,y,z])=>[x,y+.34,z+.028])
  for(let j=0;j<a.length-1;j++){
   h.tri(a[j],b[j],b[j+1],[0,rows[i][0],3],ash)
   h.tri(a[j],a[j+1],b[j+1],[0,rows[i][0],3],ash)
  }
 }
}
function kestrel(detail,kit,skin){
 const burnt=skin==='damaged',clean=skin==='azure'
 let h=new Hull(),trim=burnt?0xa64e25:clean?0x168fd1:kit===1?0x18b9ad:kit===2?0xf8a82f:copper
 const lit=burnt?0xff7b2c:blue
 h.spine([[-37,.72,-1,.3],[-32,2.4,-1.7,1.4],[-13,6.6,-3.8,4.6],[2,9,-4.8,5.1],[12,7.7,-4.9,4.5],[21,5,-2,2.6]],[ash,chalk,alloy,steel,carbon])
 h.spine([[-32,1,1],[-12,3,4],[-7,2.2,5]].map(([y,w,z])=>[y,w,z-.7,z+.72]),trim)
 h.spine([[-17,1,3,4.35],[-9,4.7,3.8,7.1],[1,5.6,4.6,8.1],[5,4.3,4.7,7.2]],carbon)
 if(detail)greenhouse(h)
 else h.spine([[-16.1,.7,3.6,4.65],[-9,4.3,4.2,7.65],[-1,4.75,4.9,8.8],[3.6,3.8,5.7,7.8]],glass,2)
 h.spine([[3.5,4.4,4,8],[6,4.6,4,7],[15,3.7,2,6],[20,3.5,1.8,4]],[trim,chalk,steel])
 h.box(0,11,5.3,3,9,1.6,carbon,0,.79)
 h.engine(0,22,-.1,3.75,lit,detail)
 for(let i of [-1,1]){
  const p=(a,z,t,col,b=.95,m=0)=>h.plate(a.map(([x,y])=>[x*i,y]),z,t,col,b,m)
  p([[4,-16],[11,-8],[35,18],[36,25],[7,15]],-2.7,3.1,ash)
  p([[5,-16],[9,-11],[34,17],[35,21],[7,12]],.25,1.6,alloy,.94)
  p([[14,-4],[17,.3],[23,16],[18,14]],1.82,.35,trim,1)
  p([[26,10],[34,18],[35,23],[30,21]],1.6,.65,trim)
  p([[4,-16],[10,-5],[14,10],[5,7]],1.5,2.7,chalk,.81)
  h.spine([[-14,1.1,-.9,.85,10*i],[-5,3.4,-2.8,3.6,11*i],[9,4.25,-3.4,4.6,12*i],[18,4,-3.3,3.6,12*i]],[trim,steel,carbon])
  h.engine(12*i,20.5,0,3.7,burnt&&i>0?0x411017:lit,detail)
  p([[9,-8],[12,-5],[15,8],[9,7]],3.18,1.58,chalk,.8)
  p([[9,4],[12,4],[15,17],[10,14]],3.2,2.1,trim)
  h.spine([[5,.45,3.7,4.4,12.7*i],[14,.9,3.4,10.6,14*i],[19,.45,2,11.4,15*i]],[ash,steel])
  h.box(34*i,20,2.3,.96,2.4,.46,i<0?red:mint,1)
  const r=kit===0?1.64:.99
  h.tube(21*i,0,1.2,-6,15,r,r*1.22,carbon,0,8)
  h.tube(21*i,0,1.2,-10,-1,r*.48,r*.75,steel,0,8)
  h.tube(21*i,0,1.2,-10.7,-10,.6*r,.5*r,blue,1,8)
  // Cranked tip fences, leading-edge strakes and projecting radiator
  // intakes keep the silhouette recognizable at tactical scale.
  h.spine([[16,.51,.8,1.9,32.27*i],[20,.84,1.3,4.29,34.21*i],[24.6,.48,.06,6.42,35.6*i]],trim)
  h.spine([[-18,.56,.12,.87,5.02*i],[-9,3.98,-.6,1.2,8.43*i],[-7,.74,.1,1.69,6.34*i]],[ash,trim])
  h.spine([[-10.9,.61,1.01,2.1,10.52*i],[-7,1.85,1.15,3.84,11.02*i],[-5,2.79,1.19,3.4,11.27*i]],[carbon,steel])
  h.box(35.4*i,24.27,5.99,.65,.82,.59,i>0?mint:red,1)
  p([[7.1,1.1],[9,4],[8.58,14.4],[6.02,12.58]],4.29,.53,carbon)
  if(detail){
   // A narrow warm-metal gasket separates the ceramic skin and glass.
   h.spine([[-13.3,.063,4.31,4.58,2.89*i],[-9,.166,4.57,5,4.49*i],[-3,.188,5.23,5.65,4.99*i],[2.5,.161,5.61,6.02,4.5*i]],0xd88c3e)
   h.spine([[-31.4,.036,.89,1.07,1.47*i],[-19.7,.174,2.94,3.61,2.39*i],[-13.8,.081,3.82,4.42,3.04*i]],0x40929e)
   h.spine([[-15,.29,-.44,.4,10.03*i],[-9,2.29,-1.11,2.11,10.42*i],[-6,1.98,.6,3.19,11.04*i]],[trim,steel])
   // Embedded shutter blades on the nacelle shoulders.
   for(let j=0;j<3;j++){
    const y=5.68+j*2.08
    p([[6.7,y-.53],[8.74,y+.14],[8.57,y+1.14],[6.57,y+.73]],4.83,.24,j===2?trim:steel,.92)
   }
   // Recoil carriage and gun jackets attach the barrels to the deck.
   h.spine([[-1,.84,.42,1.64,21*i],[4.3,2.13,.37,2.95,21*i],[14.5,2.42,.84,3.18,21*i],[16,.96,1.39,2.58,21*i]],[ash,carbon,trim])
   h.spine([[3,.52,1.56,2.68,22.64*i],[6,.91,1.52,3.26,22.91*i],[14,.86,1.7,3.37,22.98*i]],[chalk,alloy])
   h.tube(21*i,0,1.2,-9.41,-8.18,r*.696,r*.761,0xa76b3d,0,10)
   h.tube(21*i,0,1.2,-6.5,-5.7,r*1.11,r*1.14,alloy,0,10)
   h.tube(21*i,0,1.2,-10.04,-9.28,r*.83,r*.69,carbon,0,10)
   for(let j=0;j<4;j++)h.box(21*i,5.9+j*2,2.98,.83,1.07,.59,j===0?lit:steel,j===0?1:0)
   // Painted fin caps and a cut-back pinstripe along the tailplane.
   h.spine([[10,.28,7.44,8.1,13.43*i],[14,.68,9.3,10.99,14*i],[19.1,.43,10.4,11.69,15*i]],trim)
   h.spine([[17,.19,2.83,3.51,33.26*i],[21,.46,4.25,5.16,34.68*i],[24.1,.27,5.2,6.28,35.43*i]],alloy)
   p([[24.91,17.94],[26.04,18.42],[27.52,21.64],[26.4,21.17]],1.23,.31,carbon)
   p([[16,1.98],[16.4,2.32],[18.79,13.34],[18.37,13.1]],2.15,.095,0xf5c464)
   if(burnt&&i>0){
    // Torn skin exposes the ribs on the side of the failed engine.
    h.spine([[4.51,.49,4.66,5.45,12.1],[8.2,.86,5.04,6.57,11.7],[9.6,.26,5.11,7.14,11.16]],steel)
    h.spine([[9,.34,4.67,5.28,10.34],[12.58,.65,4.41,6.07,10.77],[13.73,.14,4.57,6.66,10.48]],ash)
    for(let j=0;j<3;j++)h.box(11.02,9.1+j*.68,5.31,1.6,.18,.22,j===0?0xc43709:steel,j===0?1:0)
   }
  }
  if(kit===2)p([[3,-35],[8,-13],[7,-5],[4,-13]],-.7,2.3,trim)
  if(detail){
   // Root rails, contrasting control surfaces, wing fences and recessed slats.
   p([[23,9.4],[32.5,17.7],[33.5,21],[25,18.3]],1.85,.21,steel)
   p([[24,11.3],[31.7,17.7],[32.1,19.5],[26,17.7]],2.04,.21,alloy)
   p([[25,13.2],[26.2,14.2],[29,19.5],[27.5,19]],2.23,.12,trim)
   p([[30.4,16.3],[31.5,17.2],[32.2,19.5],[31.4,19]],2.23,.12,ash)
   p([[16.3,14.7],[34,21],[35.8,24.3],[16.4,17.3]],.51,.46,steel)
   p([[17,15.4],[26,18.6],[26.5,20.9],[17.6,17.8]],.94,.29,alloy)
   p([[29,20],[33,21.5],[34.6,24],[29.5,22.3]],.96,.21,trim)
   h.spine([[-27,.085,1.14,1.34,2.18*i],[-16,.38,3.39,3.83,3.69*i],[-8,.44,4.46,4.95,5.51*i]],steel)
   h.spine([[-8,.53,4.51,4.79,4.66*i],[-1,.61,4.72,5.41,5.32*i],[4,.45,4.65,5.97,4.65*i]],alloy)
   h.box(16.26*i,13,3.61,.3,5.3,.14,steel)
   h.box(15*i,18.53,11.21,.55,.72,.34,i>0?mint:red,1)
   for(let j=0;j<3;j++){
    h.box(20.96*i,-3.3+j*1.24,2.34,r*1.39,.704,.59,j===0?blue:alloy,j===0?1:0)
    h.box(10.27*i,7.23+j*1.71,5.3,1.6,.65,.14,j===0?blue:ash,j===0?1:0)
   }
   for(let j=0;j<6;j++){
    if(i>0)h.box(0,8+j*1.04,6.94,2,.36,.19,j===1?blue:steel,j===1?1:0)
    h.box(7.5*i,7+j*1.12,3.7,1.5,.51,.45,j%3?carbon:steel)
   }
   for(let j=0;j<3;j++){
    p([[17+j*1.5,2+j*1.8],[17.22+j*1.5,2.3+j*1.8],[24+j*1.4,16+j*.55],[23.74+j*1.4,16+j*.55]],1.86,.13,ash)
    h.box(11*i,-3+j*1.6,4.77,1.5,.7,.11,ash)
    h.box(29*i,15+j*1.3,1.93,1,.6,.22,carbon)
   }
   h.box(5.3*i,-7,4.4,.52,3.4,.45,blue,1)
   h.box(12.8*i,14,5.5,.51,2.5,.52,blue,1)
   p([[17,9],[19,10],[21,15],[19,14]],1.96,.28,ash)
  }
 }
 if(burnt){
  // Scorching is baked per face. Burnt metal, exposed copper and a leaking
  // starboard nozzle remain identifiable when the exhaust sputters out.
  for(let j=0;j<h.data.length;j+=30){
   const x=(h.data[j]+h.data[j+10]+h.data[j+20])/3
   const y=(h.data[j+1]+h.data[j+11]+h.data[j+21])/3
   const soot=Math.min(1,Math.hypot(x-15,y-13)*.053)
   const k=(.22+.58*soot)*(.93+.07*sin(3*x+4*y))
   for(let i=j;i<j+30;i+=10){
    if(h.data[i+9]===1||h.data[i+9]===2)continue
    h.data[i+6]*=k;h.data[i+7]*=k*.78;h.data[i+8]*=k*.61
   }
  }
  h.plate([[11,4],[12,7],[12,10],[9,9]],5.31,.1,carbon)
  h.plate([[11.35,6.7],[11.28,7.04],[9.84,8.64],[9.97,8.1]],5.39,.11,0xfe4711,1,1)
  for(let i=0;i<4;i++)h.box(13.71+i*.22,10.64+i*1.06,5.42-i*.34,.97,.45,.16,i===1?copper:carbon,i===1?1:0)
  h.plate([[25,15],[33,20],[28,19]],2.51,.122,0x221f23)
 }
 return h.data
}
function enemy(type){
 let h=new Hull(),boss=type==='boss',heavy=type==='gun',ram=type==='ram',ship=type==='ark',rocket=type==='hunter'
 const skin=ship?alloy:boss?0x54516b:heavy?0x9d4754:ruby,lamp=ship?mint:rocket?gold:red
 h.spine([[-31,ram?1:5,-1,2],[-16,9,-4,5],[4,12,-6,8],[21,7,-4,6]],[skin,ash,steel])
 h.spine([[-21,1,3,4],[-3,6,6,11],[10,5,6,9]],[lamp,skin],ship?0:1)
 for(let i of [-1,1]){
  if(boss||ship||heavy){
   h.box(13*i,-2,-4,13,38,10,skin,0,.86)
   for(let j=0;j<4;j++){
    h.box(15*i,-15+j*9,4,10,8,4,j%2?steel:skin,0,.8)
    h.box(17*i,-15+j*9,8,1,5,.25,lamp,1)
    if(boss){
     h.box(5*i,-15+j*10,8,3,6,2,carbon)
     h.disc(5*i,-14+j*10,10,1.4,1.25,steel,0,8)
     h.tube(5*i,-14+j*10,11,-4,0,.42,.55,carbon,0,6)
    }
   }
   if(!ship)h.tube(13*i,-20,0,-12,6,1.4,3,steel)
  }else if(rocket){
   h.box(i*14,2,-3,10,28,8,ash,0,.75)
   for(let j=0;j<3;j++)h.tube((11+j*3)*i,-8,3,-12,12,1,1.45,j===1?lamp:skin,0,6)
   h.box(16*i,4,5,2,8,.6,lamp,1)
  }else{
   const wing=ram?[[6*i,5],[18*i,-24],[21*i,-11],[12*i,18]]:[[3*i,-19],[31*i,22],[10*i,12]]
   h.plate(wing,-2,5,skin,.84)
   h.box(13*i,8,3,2,7,.6,lamp,1)
  }
  h.engine((boss||ship||heavy?13:7)*i,21,0,4,lamp,false)
 }
 return h.data
}
function rotor(type){
 const h=new Hull(),gate=type==='gate',r=gate?1:.84,k=gate?36:14,lit=gate?blue:type==='relay'?gold:red
 for(let j=0;j<k;j++){
  const t=TAU/k;h.rot=j*t
  const p=(a,b,off=.01)=>[[a*cos(off),a*sin(off)],[a*cos(t-off),a*sin(t-off)],[b*cos(t-off),b*sin(t-off)],[b*cos(off),b*sin(off)]]
  h.plate(p(r*.67,r*1.05,0),-.08,.15,ash)
  h.plate(p(r*.72,r,.004),.065,j%3?.06:.135,j%3?steel:alloy,.88)
  h.plate(p(r*.63,r*.675,.003),.063,.045,lit,1,1)
  if(j%3===0)h.box(.86*r,.075,.19,.15,.035,.02,lit,1)
  if(!gate)h.box(.41,0,0,.54,.11,.14,steel,0,.88)
 }
 if(!gate){
  h.disc(0,0,0,.48,.25,carbon);h.disc(0,0,.24,.34,.11,lit,1)
  h.disc(0,0,.34,.19,.15,0xffefb5,1)
  if(type==='relay')for(let j=0;j<3;j++){h.rot=TAU*j/3;h.box(.82,0,.05,.22,.21,.56,ash);h.box(.82,0,.61,.18,.18,.06,lit,1)}
 }
 return h.data
}
function asteroid(seed,ore,lod){
 const h=new Hull(),rnd=randomFor(731+seed*357),zero=[0,0,0]
 const noise=Array.from({length:6},()=>rnd()*10)
 let distort=([x,y,z])=>{
   const [u,v,w,a,b,c]=noise
   let k=.96+.135*sin(x*3+u)*cos(y*4-v)+.108*cos(z*5+w)*sin(x*4-a)+.086*sin(x*8+y*6+b)*cos(z*7+c)+.05*cos(y*14-z*9+v)
   return [x*k*1.06,y*k*.98,z*k*.87]
 }
 function face(a,b,c,d){
  if(d){
   const half=(p,q)=>norm(p.map((x,i)=>x+q[i]))
   let m=half(a,b),n=half(b,c),t=half(c,a)
   face(a,m,t,d-1);face(b,n,m,d-1);face(c,t,n,d-1);face(m,n,t,d-1)
  }else{
   const q=rnd(),col=ore?(q<.12?0xfb9c32:0xae7951):(q<.25?0x736869:0x847e84)
   h.tri(distort(a),distort(b),distort(c),zero,col,ore&&q<.1?1:3)
  }
 }
 for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1])face([x,0,0],[0,y,0],[0,0,z],lod)
 return h.data
}
function debris(i){
 const h=new Hull()
 if(i===2){
   h.solid([[-.7,0,0],[0,-.8,0],[.7,0,0],[0,.8,0]],[[0,0,1.3],[0,0,1.3],[0,0,1.3],[0,0,1.3]],gold,1)
   h.solid([[-.7,0,0],[0,-.8,0],[.7,0,0],[0,.8,0]],[[0,0,-1.3],[0,0,-1.3],[0,0,-1.3],[0,0,-1.3]],copper)
 }else{
   h.plate([[-.32,-1],[.51,-.59],[.28,.88],[-.48,.61]],-.21,.47,i?steel:ash,.74)
   h.box(0,.1,.24,.14,1.12,.08,i?gold:copper,1)
 }
 return h.data
}
function jet(){
 const h=new Hull()
 h.tube(0,0,0,0,2.2,.95,.46,0x528aff,1,7)
 h.tube(0,0,0,.32,1.36,1.01,.22,0xeaffff,1,7)
 h.tube(0,0,0,2.18,3.54,.46,.02,0x2b77ff,1,7)
 return h.data
}
function landscape(type,id,level){
 const h=new Hull(),rnd=randomFor(id*512+921)
 if(type==='ridge'){
  const [,,r,z]=ridges[id],top=z/r,n=56,bands=19
  let rim
  // Several off-centre spurs form a ridge; erosion follows the same ravines
  // from the snow line down to the scree. Smooth the normals across each fan.
  const phase=rnd()*6,seed=rnd()*20
  const peaks=Array.from({length:7},(_,i)=>[i*TAU/7+phase,.19+rnd()*.4,.47+rnd()*.36])
  for(let j=0;j<=bands;j++){
   const k=1-j/bands
   const slice=Array.from({length:n},(_,i)=>{
    const a=TAU*(i+rnd()*.32)/n,b=a+phase
    const radius=k*(1.042+.098*cos(b*5)+.076*sin(7*a-seed)+.06*cos(a*13+2*k)+.035*rnd())
    const x=radius*cos(a),y=radius*sin(a)
    const spur=peaks.reduce((m,[q,f,p])=>Math.max(m,p-1.42*Math.hypot(x-f*cos(q),y-f*sin(q))),0)
    const g=.13*cos(a*9+phase+k*2)+.087*sin(17*a+seed-k*6)+.074*sin(24*a+4*k)+.1*(rnd()-.5)
    const profile=Math.max((1-k)**1.55,spur*(1-k**4))+(k*(1-k))*(g*1.86+.25*(rnd()-.5))
    return [x+.13*(1-k),y-.18*(1-k),top*Math.max(0,profile)]
   })
   if(j)for(let i=0;i<n;i++){
    const u=(i+1)%n,ref=[0,0,-3]
    for(const tri of [[rim[i],slice[i],rim[u]],[slice[i],slice[u],rim[u]]]){
     const [a,b,c]=tri
     let h0=(a[2]+b[2]+c[2])/3/top
     const edge=.14+.066*sin(i*.7+phase)+.055*rnd()
     const snow=z>105&&h0>.69+.117*sin(i*1.07+seed)+.09*sin(i*.45)+.06*rnd()-(z-155)/650
     const n0=norm(cross(sub(b,a),sub(c,a)))
     const gray=rnd()*.35+h0*.45
     let col=snow?(gray>.56?0xe5f2fa:0xbad1d9):h0<edge?(h0<edge*.5?0x4c6037:0x46523c):
        gray<.22?0x484742:gray<.39?0x625e55:gray<.55?0x797267:0x918b81
     if(Math.abs(n0[2])<.24)col=snow?0x8c9393:0x484643
     h.tri(a,b,c,ref,col,3)
    }
   }
   rim=slice
  }
  const groups=new Map()
  for(let i=0;i<h.data.length;i+=10){
    const key=h.data[i]+','+h.data[i+1]+','+h.data[i+2]
    let a=groups.get(key)
    if(!a)groups.set(key,a={sum:[0,0,0],ids:[]})
    a.ids.push(i);for(let d=0;d<3;d++)a.sum[d]+=h.data[i+3+d]
  }
  for(const a of groups.values()){
   const N=norm(a.sum)
   for(let i of a.ids){
    const v=norm(N.map((x,j)=>.64*x+.36*h.data[i+j+3]))
    for(let j=0;j<3;j++)h.data[i+3+j]=v[j]
   }
  }
 }else if(type==='vein'){
  // Crystals grow in inclined hexagonal clusters from a broken basalt bed.
  for(let i=0;i<29;i++){
   const a=2.39996*i,d=.27+Math.sqrt(i/29)*.78,w=.093+.24*rnd(),x=cos(a)*d,y=sin(a)*d
   const b=Array.from({length:6},(_,j)=>[x+w*cos(j*TAU/6),y+w*sin(j*TAU/6)])
   h.plate(b,-.94,.27+rnd()*.29,i%2?0x4a4741:0x756153,.53+rnd()*.32,3)
  }
  for(let i=0;i<24;i++){
   const d=Math.sqrt(i/24),a=2.39996*i+.07*rnd(),x=d*cos(a),y=d*sin(a)
   const w=.074+(1-d)*.15+.067*rnd(),z=.37+.41*rnd()-.99*d
   const rim=(k,h,p)=>Array.from({length:6},(_,j)=>[x*p+k*cos(a+TAU*j/6),y*p+k*sin(a+TAU*j/6),h])
   const A=rim(w,-.77,.53),B=rim(w,z,1),C=rim(w*.098,z+w*1.35,1.08)
   const ref=[x*.81,y*.81,(z-.77)*.5]
   for(let j=0;j<6;j++){
    const k=(j+1)%6,col=[0xffcf5a,0xc96b23,0xee8b14,0xffd871,0xffb837,0xf49321][(i+j)%6]
    h.tri(A[j],B[j],B[k],ref,col)
    h.tri(B[k],A[k],A[j],ref,col)
    h.tri(B[j],B[k],C[k],ref,j%2?0xffde80:0xffac20,j%3?0:1)
    h.tri(C[k],C[j],B[j],ref,0xffe994)
   }
   h.solid(C,rim(w*.022,z+w*1.41,1.08),0xffec94,1)
  }
 }else if(type==='pine'){
  const detail=id>1
  const leaves=id%2?[0x122f2a,0x1d4831,0x346234,0x537b39,0x709a4a]:[0x0d2923,0x183a2d,0x20503d,0x35654c,0x467c57]
  const count=detail?5:3,n=detail?11:7
  if(detail)h.box(0,0,0,.065,.065,.37,0x593a29)
  for(let i=0;i<count;i++){
   const k=(.265-.171*i/count),y=.09+i*(.73/count)
   let ring=Array.from({length:n},(_,j)=>{
    let a=j*TAU/n+1.6*i,r=k*(j%2?.54+rnd()*.21:.87+rnd()*.26)
    return [r*cos(a),r*sin(a),y+rnd()*.085]
   })
   for(let j=0;j<n;j++)h.tri(ring[j],ring[(j+1)%n],[.022,-.012,y+.46-i*.026],[0,0,y+.14],leaves[Math.min(4,Math.floor(i*5/count)+(j%4===0?1:0))],3)
  }
 }else if(type==='emplacement'){
  const hue=id===1?mint:id===2?red:gold
  h.disc(0,0,-.6,.89,.34,ash,0,10)
  h.disc(0,0,-.26,.78,.08,hue,1,10)
  h.disc(0,0,-.18,.75,.32,steel,0,10)
  for(let i=0;i<6;i++){
   h.rot=i*PI/3
   h.box(0,.82,-.58,.29,.49,.5,carbon,0,.71)
   h.box(0,.84,-.07,.15,.24,.046,hue,1)
  }
  h.rot=0
  for(let x of [-.29,.29]){
   h.tube(x,0,.32,-1.24,.2,.11,.15,ash,0,8)
   h.tube(x,0,.32,-1.25,-1.13,.12,.12,hue,1,8)
   h.box(x,0,.19,.33,.84,.27,alloy,0,.72)
  }
  h.box(0,.06,.09,.43,.98,.46,carbon,0,.79)
  h.box(0,-.01,.56,.14,.53,.04,hue,1)
  if(level==='1'){
   // Gunner optics, muzzle cages, traversing ring and ribbed heat sinks.
   for(let j=0;j<20;j++){
    h.rot=j*PI/10
    h.box(.764,0,-.18,.082,.107,.232,j%2?carbon:steel,0,.81)
   }
   h.rot=0
   for(const side of [-1,1]){
    const x=side*.29
    for(let j=0;j<5;j++){
     h.box(x,j*.11-.18,.44,.22,.076,.057,j===3?hue:ash,j===3?1:0)
     h.tube(x,0,.32,-.99+.095*j,-.94+.095*j,.144,.143,j===4?copper:steel,0,10)
    }
    h.tube(x,0,.32,-1.288,-1.243,.086,.091,carbon,0,12)
    h.box(side*.48,.18,.16,.133,.62,.27,carbon,0,.88)
    h.box(side*.48,.34,.43,.075,.144,.032,hue,1)
   }
   h.box(0,-.21,.5,.313,.324,.19,steel,0,.73)
   h.tube(0,0,.592,-.428,-.31,.102,.127,carbon,0,16)
   h.tube(0,0,.592,-.458,-.426,.073,.087,hue,1,16)
   h.disc(0,.27,.54,.144,.044,steel,0,12)
  }
 }else if(type==='maw'){
  h.spine([[-.87,.34,-.16,.22],[-.57,.79,-.41,.4],[0,.91,-.6,.63],[.64,.72,-.47,.54],[1.04,.25,-.15,.22],[1.16,.02,-.02,.04]],[0x582051,0x822961,0x611954,0x571453])
  // Overlapping paired chitin plates, a luminous dorsal slit and hooked fins.
  for(let j=0;j<7;j++){
    const y=.18*j-.25,k=1-.57*(j/7)**1.76
    const cap=(u,v)=>.19+.57*Math.sqrt(Math.max(.02,1-.93*u*u-.66*(v-.12)**2))
    for(let d of [-1,1]){
     let rim=[]
     for(let i=0;i<8;i++){
      const u=.053+.84*i/7*k,x=u*d,v=y-.23*u+.07*sin(i*.7)
      rim.push([x,v,cap(u,v)])
     }
     let over=rim.map(([x,v,z])=>[x*.99,v+.157,z+.065])
     for(let i=0;i<7;i++){
      const col=i>5?0x4b1f56:j%2?0x682357:0x872859
      h.tri(rim[i],over[i],rim[i+1],[0,y,-.4],col)
      h.tri(over[i],rim[i+1],over[i+1],[0,y,-.4],col)
      const lip=([x,v,z])=>[x,v+.02,z-.044]
      h.tri(over[i],lip(over[i]),over[i+1],[0,y,-.4],0xe23953,1)
      h.tri(lip(over[i]),lip(over[i+1]),over[i+1],[0,y,-.4],0x532251)
     }
     h.spine([[y-.12,.023,.34,.38,.72*d*k],[y+.1,.102,.41,.58,.79*d*k],[y+.44,.008,.68,.69,.97*d*k]],0x48183f)
    }
    h.tube(0,y,cap(0,y)+.015,.01,.139,.058,.044,0xff462b,1,7)
  }
  for(const d of [-1,1]){
    for(let i=0;i<5;i++){
     let x=d*(.42+.088*i),y=i*.19-.54
     h.spine([[y-.27,.01,.17,.19,x*.89],[y,.18,.12,.46,x],[y+.21,.06,.18,.31,x*1.14]],i%2?0x472453:0x983f82)
     h.disc(x,y,.465,.079-.009*i,.034,0xff844a,1,8)
    }
    h.tube(d*.44,-.68,.06,-.55,.12,.009,.15,0xffcf99,0,9)
  }
  h.disc(0,-.5,.44,.28,.15,0x2a072d)
  h.disc(0,-.5,.59,.22,.04,0xff3d56,1)
  h.disc(0,-.49,.64,.121,.016,0x200321)
  h.disc(-.048,-.51,.662,.038,.02,0xffeed9,1,8)
 }else if(type==='arm'){
  const w=[.42,.34,.23,.14][id]
  h.tube(0,0,0,-.71,.66,w,w*.91,id%2?0x842558:0x692456,0,8)
  h.tube(0,0,0,-.63,-.43,w*1.04,w*1.06,0xbf407e,0,8)
  h.disc(0,.07,w*.93,w*.48,.055,0xff5843,1,6)
  h.disc(0,.07,w*.99+.04,w*.25,.05,0x571635,0,6)
 }else return null
 return h.data
}
// Round continuous skin and foliage in model space once per mesh. Keep
// plates and enamel seams sharp even where several shells meet.
function soften(a){
 const buckets=new Map(),n=a.slice()
 for(let i=0;i<a.length;i+=10){
  const mat=a[i+9]
  if(mat!==5&&mat!==6&&mat!==2)continue
  const key=mat+'/'+Math.round(a[i]*1e5)+'/'+Math.round(a[i+1]*1e5)+'/'+Math.round(a[i+2]*1e5)
  let list=buckets.get(key)
  if(!list)buckets.set(key,list=[])
  list.push(i+3)
 }
 for(const list of buckets.values())for(const i of list){
  let x=n[i]*.12,y=n[i+1]*.12,z=n[i+2]*.12
  for(const j of list){
   if(n[i]*n[j]+n[i+1]*n[j+1]+n[i+2]*n[j+2]<.42)continue
   x+=n[j];y+=n[j+1];z+=n[j+2]
  }
  const d=Math.hypot(x,y,z)||1
  a[i]=x/d;a[i+1]=y/d;a[i+2]=z/d
 }
}
// Modular crown, articulated lifting arms and independent cutter wheel.
function drillingRig(h,type,id){
 if(!['excavator','borer','winch','auger'].includes(type))return
 const hull=0x304050,iron=0x65727b,lit=id===3?0x58eeff:0xff7b23,trim=id===3?0x426dc4:0xd19a48,dark=0x15222e
 if(type==='excavator'){
  h.disc(0,0,0,.68,.19,dark,0,18)
  h.disc(0,0,.18,.61,.09,trim,0,18)
  for(let i=0;i<8;i++){
   h.rot=i*PI/4
   h.box(0,.61,.04,.24,.63,.24,hull,0,.85)
   h.box(0,.95,0,.24,.24,.31,iron,0,.72)
   h.box(0,.6,.28,.09,.47,.02,trim)
   h.box(0,.94,.31,.12,.038,.018,lit,1)
  }
  h.disc(0,0,.27,.54,.11,hull,0,16)
 }else if(type==='winch'){
  for(let i of [-1,1]){
   h.box(i*.19,.21,0,.085,1.8,.12,iron)
   h.box(i*.19,.15,.12,.053,1.6,.02,trim)
   for(let j=0;j<6;j++)h.box(i*.19,j*.27-.47,.13,.06,.044,.02,lit,1)
  }
  for(let j=0;j<9;j++)h.box(0,j*.2-.58,.02,.37,.09,.04,hull)
  h.box(0,-.55,0,.54,.45,.28,hull,0,.83)
  h.box(0,-.54,.28,.34,.28,.05,trim)
  h.disc(0,1.08,-.06,.22,.21,dark)
 }else if(type==='auger'){
  h.disc(0,0,0,.87,.18,hull,0,20)
  for(let i=0;i<14;i++){
   h.rot=2*PI*i/14
   h.box(0,.83,.03,.24,.34,.23,i%2?iron:trim,0,.73)
   h.box(0,.58,.18,.07,.39,.05,lit,1)
  }
  h.disc(0,0,.18,.53,.18,dark,0,12)
  h.disc(0,0,.36,.33,.06,lit,1,10)
 }else{
  h.disc(0,0,0,.68,.26,dark,0,14)
  for(let i=0;i<6;i++){
   h.rot=i*PI/3
   h.box(0,.6,.02,.26,.56,.27,hull,0,.69)
   h.box(0,.65,.29,.12,.22,.045,trim,0,.85)
   for(let j of [-1,1]){
    h.box(.09*j,.93,-.14,.085,.32,.27,iron,0,.77)
    h.box(.09*j,1.05,.13,.066,.075,.025,lit,1)
   }
   h.box(0,.39,.275,.26,.32,.13,iron,0,.71)
   h.box(0,.34,.405,.21,.03,.012,lit,1)
  }
  h.disc(0,0,.26,.31,.21,trim,0,12)
  h.disc(0,0,.47,.24,.07,dark)
  h.disc(0,0,.54,.18,.055,lit,1)
 }
 return h.data
}
const cache=new Map()
export function geometry(name){
 if(cache.has(name))return cache.get(name)
 let [type,id,level,skin]=name.split(':')
 const h=new Hull()
 let mesh=buildColossus(h,type,+id)??drillingRig(h,type,+id)??buildSalvo(h,type,+id)??buildBastion(h,type,+id)??buildAbyss(h,type,+id)??buildBiome(h,type,+id)??machine(h,type,+id,+level)??buildRelic(h,type,+id)??buildAsset(h,type,+id,+level)??landscape(type,+id,level)??(type==='shard'?debris(+id):type==='jet'?jet():type==='hauler'?enemy('ark'):type==='hero'?kestrel(+level,+id,skin):type==='gate'||type==='node'||type==='relay'?rotor(type):type==='rock'||type==='ore'?asteroid(+id,type==='ore',+level):enemy(type))
 if(mesh===h.data)detail(h,type,+id||0,+level)
 const vertices=new Float32Array(mesh)
 const glassHull=+level&&(type==='hero'||type==='corsair')
 if(type==='mantle'||type==='gullet'||type==='canopy'||type==='raptor'||glassHull)soften(vertices)
 cache.set(name,vertices)
 return vertices
}
