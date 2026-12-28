// Generate a tile in world space with several scales of ridged and billow noise.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
const {floor,sin,cos,hypot,max,min,abs,exp,sqrt}=Math
let seed=37
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const table=Float32Array.from({length:65536},rand)
const sat=v=>min(1,max(0,v)),mix=(a,b,t)=>a+(b-a)*t,ease=x=>x*x*(3-2*x)
function noise(x,y){
 const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j),a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8
 return mix(mix(table[c+a],table[c+b],u),mix(table[d+a],table[d+b],u),v)
}
function fb(x,y){
 return .44*noise(x,y)+.26*noise(2.07*x+10,2.1*y)+.16*noise(x*4.3,y*4.34)+.09*noise(x*9,y*9)+.05*noise(x*18,y*18)
}
;(async()=>{
 const {bank,size,ridges,pads,gate}=await import('./dist/valley.mjs')
 const N=2432,canvas=createCanvas(N,N),ctx=canvas.getContext('2d')
 const im=ctx.createImageData(N,N),a=im.data
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const x=(i/N*2-1)*size,y=(j/N*2-1)*size
   const f=fb(x/200,y/200),m=fb(x/51,y/51),w=fb(x/10,y/10),h=fb(x/570+3,y/444)
   const d=bank(x,y)+m*11-6+w*4-2
   let r,g,b
   if(d<=0){
     const q=exp(d*.031),p=fb(x/33,y/7),glint=55*sat((p-.64)*6)
     r=10+glint+q*59;g=71+q*113+glint+p*18;b=86+q*74+glint+p*39
     if(d>-2.4){r+=63;g+=50;b+=44}
   }else{
     const lush=sat((f*.67+.22*h+.11*m-.31)*2.65)
     const t=(w-.5)*68+(m-.5)*57+rand()*12
     r=41+lush*103+t;g=81+lush*83+t;b=62+lush*8+t*.41
     const bank=sat((15-d+m*11)/16)
     r=mix(r,176+t,bank);g=mix(g,161+t,bank);b=mix(b,105+t,bank)
     const chalk=sat((m+w*.19-.776)*9)*.58
     r+=chalk*84;g+=chalk*42;b+=chalk*37
     if(w>.68&&lush>.44){r+=48;g+=26}
   }
   let ii=(j*N+i)*4
   a[ii]=r;a[ii+1]=g;a[ii+2]=b;a[ii+3]=255
 }
 ctx.putImageData(im,0,0)
 ctx.translate(N/2,N/2);ctx.scale(N/(size*2),N/(size*2))
 for(const [x,y,r] of ridges){
   const f=ctx.createRadialGradient(x,y,0,x,y,r*1.25)
   f.addColorStop(0,'#1c2a22');f.addColorStop(.63,'#302d26ba');f.addColorStop(1,'#21313a00')
   ctx.fillStyle=f;ctx.fillRect(x-2*r,y-2*r,4*r,4*r)
 }
 for(let i=0;i<118000;i++){
   const x=rand()*2600-1300,y=rand()*2200-1100
   if(bank(x,y)<10)continue
   const k=rand()*2.2+.65
   ctx.fillStyle=i%3?'#d8df834b':'#163e256e';ctx.fillRect(x,y,k,k*1.3)
 }
 for(const [x,y] of [...pads,gate]){
   ctx.save();ctx.translate(x,y)
   for(let j=0;j<16;j++){
     ctx.rotate(Math.PI/8)
     ctx.fillStyle=j%2?'#253c43':'#42565c';ctx.fillRect(73,-14,34,28)
     ctx.fillStyle='#ffcb6e';ctx.fillRect(92,-8,3,16)
   }
   ctx.fillStyle='#273840';ctx.beginPath();ctx.arc(0,0,80,0,Math.PI*2);ctx.fill()
   ctx.strokeStyle='#7d9a95';ctx.lineWidth=2;ctx.stroke()
   ctx.restore()
 }
 fs.writeFileSync('dist/art/valley.webp',canvas.toBuffer('image/webp',89))
})()
