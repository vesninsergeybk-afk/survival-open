// Offline art generator. Outputs are included. Optional dependency: @napi-rs/canvas.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
const {sqrt,cos,sin,asin,atan2,abs,min,max,floor,pow,exp,PI}=Math
let seed=149
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const map=Float32Array.from({length:65536},rand)
const a=(x,y)=>map[(x&255)+256*(y&255)]
const ease=v=>v*v*(3-2*v),mix=(a,b,t)=>a+(b-a)*t
function noise(x,y){
 let i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j)
 return mix(mix(a(i,j),a(i+1,j),u),mix(a(i,j+1),a(i+1,j+1),u),v)
}
function fb(x,y,n=6){
 let s=0,f=.5
 for(let i=0;i<n;i++){s+=f*noise(x,y);let t=x;x=x*1.86+y*.86+9;y=y*1.86-.86*t;f*=.54}
 return s
}
const cl=t=>min(1,max(0,t))
for(let l=0;l<3;l++){
 const art=createCanvas(1024,1024),g=art.getContext('2d'),img=g.createImageData(1024,1024),buf=img.data
 let hue=[[69,156,255],[255,156,83],[92,244,227]][l]
 for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
  const n=4*(j*1024+i),x=(i-512)/468,y=(j-512)/468,r=sqrt(x*x+y*y),z=sqrt(max(0,1-r*r))
  const sun=-.74*x-.58*y-.34*z,inc=cl(sun)
  if(r>1.085)continue
  if(r>1){
   const b=exp((1-r)*49)*(.04+.96*inc)
   for(let c=0;c<3;c++)buf[n+c]=hue[c]*(1+b*.9)
   buf[n+3]=255*pow(b,.68);continue
  }
  let u=atan2(x,z)*3.2+17*l,v=asin(y)*3.2
  const swirl=fb(u*2.7,v*3.1)
  let t=fb(u+swirl,v+swirl),sea,cloud
  if(l===1){
   v+=swirl*.11+t*.22
   sea=cl(.36+sin(v*10)*.13+.84*(fb(u*.9,v*9)-.38)+.12*sin(v*64+swirl*5))
   cloud=cl((fb(u*4,v*12,5)-.55)*3)*.65
  }else{
   sea=cl((t-.496)*12)
   cloud=cl((fb(u*2+3*t,v*2+1.6*swirl,8)-.5)*5)
  }
  const scatter=(.045+.955*inc)*pow(1-z,3.8)
  const star=pow(max(0,-.653*x-.519*y+.55*z),105)
  const city=(l!==1&&t>.485&&t<.535&&cloud<.5&&noise(u*110,v*110)>.69&&swirl>.57)?(rand()**3)*cl(.35-sun)*1.6:0
  for(let c=0;c<3;c++){
   const land= l===1?[251,176,112][c]:[129,143,150][c]
   let base=mix(l===1?[104,49,26][c]:[20,57,112][c],land*(.5+.72*swirl),sea)
   base=mix(base,[255,249,245][c],cloud)
   let val=base*(.026+pow(inc,.68)*1.28)+[6,10,26][c]+scatter*hue[c]*2.05+scatter**3*235+star*84+[255,172,80][c]*city
   buf[n+c]=val+(rand()-.5)*3
  }
  buf[n+3]=255
 }
 g.putImageData(img,0,0)
 fs.writeFileSync('dist/art/world'+l+'.webp',art.toBuffer('image/webp',90))
}
