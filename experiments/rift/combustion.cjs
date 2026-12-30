// Build with node combustion.cjs and @napi-rs/canvas. The game only loads the WebP.
const {createCanvas}=require('@napi-rs/canvas')
const {writeFileSync}=require('node:fs')
const {join}=require('node:path')
const W=112,H=160,N=32,P=8
const canvas=createCanvas(P*W,H*N/P+W),g=canvas.getContext('2d')
const rgba=g.createImageData(canvas.width,canvas.height)
const {min,max,sqrt,exp,abs,floor,sin,cos,pow}=Math
const clip=x=>min(1,max(0,x)),smooth=x=>x*x*(3-2*x),ease=x=>smooth(clip(x)),mix=(a,b,t)=>a+(b-a)*t
let state=174380
const table=Float32Array.from({length:65536},()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2147483648)-1)
function noise(x,y,z,period=256){
  const u=floor(x),v=floor(y),w=floor(z),a=smooth(x-u),b=smooth(y-v),c=smooth(z-w)
  const d=u+1173*w,f=d+317*(v&(period-1)),h=d+317*((v+1)&(period-1))
  const line=i=>mix(table[i&65535],table[(i+1)&65535],a)
  return mix(mix(line(f),line(h),b),mix(line(f+1173),line(h+1173),b),c)
}
function write(x,y,r,g,b,a){
  const i=4*(y*canvas.width+x),p=rgba.data
  p[i]=r;p[i+1]=g;p[i+2]=b;p[i+3]=255*clip(a)
}
// Vertical advection wraps after one cycle. Eddies shear the fuel in multiple
// frequency bands, giving the tongues independent necking and lift-off.
function flame(frame){
  let t=frame/N
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    let h=1-(j+.5)/H,x=(i+.5)*2/W-1
    let shear=noise(1.6*x,4*h-8*t,11.6,8), lift=noise(3*x,5*h-8*t,94,8)
    let u=x+(.025+.21*h)*shear+.095*lift
    let v=h+.095*noise(u*2.7,h*3-4*t,33,4)
    let w=noise(u*5,v*5-8*t,19,8)
    u+=.072*w+.033*noise(u*10,v*9-16*t,1,16); v+=w*.038
    let heat=.31*noise(u*3.1,v*3.6-4*t,9,4)+.27*noise(u*6,v*4.3-8*t,58,8)
      +.117*noise(u*12,v*9-16*t,4,16)+.061*noise(u*20,v*17-32*t,25,32)
      +.042*noise(u*34,v*35-64*t,71,64)
    let fuel=.77-h*1.04-abs(u)*.93+heat+.04*sin(20*u+4*w)
    let mask=ease((1-abs(x))/.18)*ease((1-h)/.14)*ease((h-.034-.16*x*x-.018*w)/.12)
    let light=clip(fuel*1.55),a=ease((fuel+.087)/.31)*mask
    let r=160+95*ease(light/.37),g=29+210*ease(light*1.35),b=8+66*ease(light*1.25)+132*ease((light-.74)/.26)
    write((frame%P)*W+i,floor(frame/P)*H+j,r,g,b,a)
  }
}
// Lit soot and steam. Integrate optical density front to back through a
// distorted 3D volume, estimating incident light along the sun direction.
function cloud(k){
  const steam=k>=5
  function rho(x,y,z){
    let d=x*x+y*y+z*z
    if(d>1)return 0
    const a=2*x+43*k,b=2*y+21*k,c=2*z-8*k
    let w=noise(a,b,c),u=a+w*.41,v=b+w*.57,l=c-.46*w
    return clip(.51-d+.37*w+.27*noise(2*u,2*v,2*l)+.132*noise(u*4,v*4,l*4)+.07*noise(a*9,b*9,c*9)+.035*noise(a*16,b*16,c*16))*ease((1-d)*5)
  }
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){
    const x=(i+.5)*2/W-1,y=(j+.5)*2/W-1
    let tau=1,L=0
    for(let z=1;z>=-1&&tau>.014;z-=.056){
      const density=rho(x,y,z)
      if(!density)continue
      const shadow=rho(x-.08,y-.11,z+.06)+rho(x-.2,y-.29,z+.15)+rho(x-.31,y-.45,z+.25)
      const opacity=1-exp(-density*.53)
      L+=tau*opacity*(.13+.87*exp(-3.17*shadow))
      tau*=1-opacity
    }
    const a=1-tau
    if(!a)continue
    let light=L/a
    const intensity=(steam?87:12)+light*(steam?130:117)
    write(k*W+i,N/P*H+j,intensity+4,intensity+2,intensity+7,a)
  }
}
// Thin seams of incandescent material between irregular lumps of charcoal.
// This tile is mapped onto the ground, unlike the vertical flame sprites.
function clinker(){
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){
    const x=(i+.5)*2/W-1,y=(j+.5)*2/W-1,d=sqrt(x*x+y*y)
    let grain=noise(x*51,y*51,4),cluster=noise(x*3,y*3,45)
    const shape=d+.13*noise(x*5,y*5,12)+.07*noise(x*11,y*11,77)+.035*grain
    let u=x*7+.32*noise(x*6,y*6,39)+grain*.083,v=y*7+.32*noise(x*8,y*8,22)+grain*.083
    let first=8,second=8,tint=0
    for(let b=floor(v)-1;b<=floor(v)+1;b++)for(let a=floor(u)-1;a<=floor(u)+1;a++){
      let i=(a+b*127)&65535
      let f=(a+.5+table[i]*.42-u)**2+(b+.5+table[(i+912)&65535]*.42-v)**2
      if(f<first){second=first;first=f;tint=table[(i+930)&65535]}
      else if(f<second)second=f
    }
    const hot=clip(.73+.36*cluster+.31*grain+.21*tint-.43*d)
    const heat=clip(hot*(.25+.92*exp((first-second)*7)+.21*grain))
    const ash=18+12*tint+10*grain
    write(4*W+i,N/P*H+j,ash+306*heat,ash+176*heat**2.5,ash+56*heat**4,ease((1-d)*8)*ease((.935-shape)*3.15))
  }
}
function bloom(){
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){
    let x=(i+.5)*2/W-1,y=(j+.5)*2/W-1,r=sqrt(x*x+y*y)
    write(7*W+i,N/P*H+j,255,86+77*exp(-13*r*r),14+39*exp(-26*r*r),exp(-4*r)*ease((1-r)*2.7))
  }
}
for(let k=0;k<N;k++)flame(k)
for(let k=0;k<7;k++)if(k!==4)cloud(k)
clinker()
bloom()
g.putImageData(rgba,0,0)
writeFileSync(join(__dirname,'dist/art/combustion.webp'),canvas.toBuffer('image/webp',85))
