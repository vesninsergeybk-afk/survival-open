// Offline raymarch of a turbulent expanding shell. 6 x 5 frames, front-to-back compositing.
const {createCanvas}=require('@napi-rs/canvas')
const {writeFileSync}=require('node:fs')
const {sin,cos,sqrt,floor,max,min,exp,abs}=Math
const n=180,atlas=createCanvas(6*n,5*n),ctx=atlas.getContext('2d')
let seed=477
const lut=Float32Array.from({length:64**3},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5)
const mix=(a,b,t)=>a+(b-a)*t,s=t=>t*t*(3-2*t),sat=t=>min(1,max(0,t))
function noise(x,y,z){
 let i=floor(x),j=floor(y),k=floor(z),u=s(x-i),v=s(y-j),w=s(z-k)
 let a=i&63,b=(i+1)&63,c=(j&63)<<6,d=((j+1)&63)<<6,f=(k&63)<<12,g=((k+1)&63)<<12
 return mix(mix(mix(lut[f+c+a],lut[f+c+b],u),mix(lut[f+d+a],lut[f+d+b],u),v),mix(mix(lut[g+c+a],lut[g+c+b],u),mix(lut[g+d+a],lut[g+d+b],u),v),w)
}
for(let j=0;j<30;j++){
 const t=(j+.75)/30,sz=.16+.72*(1-exp(-4.4*t)),image=ctx.createImageData(n,n)
 for(let row=0;row<n;row++)for(let col=0;col<n;col++){
   let x=(2*col/n-1)/sz,y=(2*row/n-1)/sz,r2=x*x+y*y
   if(r2>1.3)continue
   let R=0,G=0,B=0,A=0
   for(let z=1;z>=-1&&A<.997;z-=.044){
     let r=sqrt(r2+z*z)
     if(r>1.095)continue
     const u=x*2+8+t*.56,v=y*2+1-t*.26,w=z*2-t*1.38
     const f=noise(u,v,w)*.72+noise(2.4*u,2.4*v,2.4*w+t)*.36+noise(5.3*u+t,5.3*v,5.3*w)*.21+noise(11*u,11*v,11*w)*.105+noise(26*u,26*v,26*w)*.045
     const d=(.665-r+f)*3.9
     if(d<=0)continue
     const alpha=(1-A)*sat(d*.44)*sat((1-t)*1.75)
     const temp=sat(1.48-1.42*t-r*.89+f*1.32+sin(25*r+5*f-12*t)*.116+.115*z)
     R+=alpha*(.118+.9*sat(temp*3.8))
     G+=alpha*(.109+.91*sat((temp-.17)*1.85))
     B+=alpha*(.132+.868*sat((temp-.43)*2.1))
     A+=alpha
   }
   if(A<=0)continue
   let i=(row*n+col)*4,b=image.data
   b[i]=255*R/A;b[i+1]=255*G/A;b[i+2]=255*B/A;b[i+3]=255*A*sat((1-t)*2.45)
 }
 ctx.putImageData(image,j%6*n,floor(j/6)*n)
}
writeFileSync('dist/art/plume.webp',atlas.toBuffer('image/webp',90))
