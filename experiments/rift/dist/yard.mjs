// Meshes use world units. The bow points down local -y. z is height above the flight deck.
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
  this.tube(x,y,z,-r*3,0,r*.78,r,carbon)
  this.tube(x,y,z,-r*2.8,-r*.55,r*.98,r*1.08,steel)
  this.tube(x,y,z,-r*.55,-r*.3,r*1.08,r,lit,1)
  this.tube(x,y,z,-r*.3,r*.48,r,r*.79,ash)
  this.tube(x,y,z,r*.46,r*.51,r*.71,r*.58,lit,1)
  if(detailed)for(let i=0;i<8;i++){
   let a=i*PI/4
   this.box(x+cos(a)*r,y-r*1.5,z+sin(a)*r-.26,r*.23,r*1.65,r*.23,carbon)
  }
 }
}
function kestrel(detail,kit){
 let h=new Hull(),trim=kit===1?0x18b9ad:kit===2?0xf8a82f:copper
 h.spine([[-37,.72,-1,.3],[-32,2.4,-1.7,1.4],[-13,6.6,-3.8,4.6],[2,9,-4.8,5.1],[12,7.7,-4.9,4.5],[21,5,-2,2.6]],[ash,chalk,alloy,steel,carbon])
 h.spine([[-32,1,1],[-12,3,4],[-7,2.2,5]].map(([y,w,z])=>[y,w,z-.7,z+.72]),trim)
 h.spine([[-17,1,3,4.35],[-9,4.7,3.8,7.1],[1,5.6,4.6,8.1],[5,4.3,4.7,7.2]],carbon)
 h.spine([[-16.1,.7,3.6,4.65],[-9,4.3,4.2,7.65],[-1,4.75,4.9,8.8],[3.6,3.8,5.7,7.8]],glass,2)
 h.spine([[3.5,4.4,4,8],[6,4.6,4,7],[15,3.7,2,6],[20,3.5,1.8,4]],[trim,chalk,steel])
 h.box(0,11,5.3,3,9,1.6,carbon,0,.79)
 h.engine(0,22,-.1,3.75,blue,detail)
 for(let i of [-1,1]){
  const p=(a,z,t,col,b=.95,m=0)=>h.plate(a.map(([x,y])=>[x*i,y]),z,t,col,b,m)
  p([[4,-16],[11,-8],[35,18],[36,25],[7,15]],-2.7,3.1,ash)
  p([[5,-16],[9,-11],[34,17],[35,21],[7,12]],.25,1.6,alloy,.94)
  p([[14,-4],[17,.3],[23,16],[18,14]],1.82,.35,trim,1)
  p([[26,10],[34,18],[35,23],[30,21]],1.6,.65,trim)
  p([[4,-16],[10,-5],[14,10],[5,7]],1.5,2.7,chalk,.81)
  h.spine([[-14,1.1,-.9,.85,10*i],[-5,3.4,-2.8,3.6,11*i],[9,4.25,-3.4,4.6,12*i],[18,4,-3.3,3.6,12*i]],[trim,steel,carbon])
  h.engine(12*i,20.5,0,3.7,blue,detail)
  p([[9,-8],[12,-5],[15,8],[9,7]],3.18,1.58,chalk,.8)
  p([[9,4],[12,4],[15,17],[10,14]],3.2,2.1,trim)
  h.spine([[5,.45,3.7,4.4,12.7*i],[14,.9,3.4,10.6,14*i],[19,.45,2,11.4,15*i]],[ash,steel])
  h.box(34*i,20,2.3,.96,2.4,.46,i<0?red:mint,1)
  const r=kit===0?1.64:.99
  h.tube(21*i,0,1.2,-6,15,r,r*1.22,carbon,0,8)
  h.tube(21*i,0,1.2,-10,-1,r*.48,r*.75,steel,0,8)
  h.tube(21*i,0,1.2,-10.7,-10,.6*r,.5*r,blue,1,8)
  if(kit===2)p([[3,-35],[8,-13],[7,-5],[4,-13]],-.7,2.3,trim)
  if(detail){
   h.box(2.4*i,-2.1,8.02,.16,4.4,.18,0x68afcd)
   for(let j=0;j<6;j++){
    h.box(0,8+j*1.04,6.94,2,.36,.19,j===1?blue:steel,j===1?1:0)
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
const cache=new Map()
export function geometry(name){
 if(cache.has(name))return cache.get(name)
 let [type,id,level]=name.split(':')
 let mesh=type==='shard'?debris(+id):type==='jet'?jet():type==='hero'?kestrel(+level,+id):type==='gate'||type==='node'||type==='relay'?rotor(type):type==='rock'||type==='ore'?asteroid(+id,type==='ore',+level):enemy(type)
 const vertices=new Float32Array(mesh)
 cache.set(name,vertices)
 return vertices
}
