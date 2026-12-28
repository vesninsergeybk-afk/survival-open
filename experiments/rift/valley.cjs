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
 const N=3072,canvas=createCanvas(N,N),ctx=canvas.getContext('2d')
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
     const wash=fb((x+.73*y)/110,(y-.32*x)/24)
     const grain=fb((x-.65*y)/15,(y+.91*x)/4)
     const t=(w-.5)*64+(m-.5)*64+(wash-.5)*58+(grain-.5)*85+rand()*11
     r=31+lush*96+t;g=69+lush*84+t;b=54+lush*17+t*.47
     const bank=sat((10-d+m*10+w*8)/16)
     r=mix(r,176+t,bank);g=mix(g,161+t,bank);b=mix(b,105+t,bank)
     const chalk=sat((m+w*.19-.776)*9)*.58
     r+=chalk*84;g+=chalk*42;b+=chalk*37
     if(w>.68&&lush>.44){r+=49;g+=28}
     if(grain<.29&&d<19){r*=.58;g*=.62;b*=.72}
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
 // Tracks cut into the scree, with two ruts and a verge.
 const trails=[
 [[-713,382],[-621,335],[-570,272],[-550,180],[-584,85],[-545,-118],[-480,-256],[-492,-337],[-491,-445]],
 [[702,374],[619,310],[677,131],[626,37],[690,-129],[635,-205],[529,-247],[456,-229],[332,-275],[212,-261],[105,-293],[42,-384],[-22,-618]],
 [[-22,-618],[-83,-524],[-109,-438],[-91,-290],[-20,-194],[74,-182],[178,-43],[139,70],[161,171],[84,235],[79,338],[126,393],[137,509]]
 ]
 ctx.lineJoin='round';ctx.lineCap='round'
 for(const path of trails){
   ctx.beginPath();ctx.moveTo(...path[0])
   for(let i=1;i<path.length-1;i++){
    const [x,y]=path[i],[u,v]=path[i+1];ctx.quadraticCurveTo(x,y,(x+u)*.5,(y+v)*.5)
   }
   ctx.lineTo(...path[path.length-1])
   for(let [k,col] of [[17,'#4a341424'],[11,'#b19b693e'],[7,'#c7af7766'],[4,'#61533466'],[1.6,'#98934a66']]){
    ctx.lineWidth=k;ctx.strokeStyle=col;ctx.stroke()
   }
 }
 // Gravel beds and outcrops only along the waterline and below steep slopes.
 for(let i=0;i<2500;i++){
   const x=rand()*2420-1210,y=rand()*2220-1110
   if(bank(x,y)<-3||bank(x,y)>28&&!ridges.some(([u,v,r])=>hypot(u-x,v-y)<r*1.35))continue
   for(let j=0;j<23;j++){
    const a=x+rand()*37-17,b=y+rand()*29-14,k=rand()**3*5+.6
    if(bank(a,b)<-1)continue
    for(const [off,col] of [[.44,'#1d2829ab'],[0,'#61675aff'],[-.24,'#aeab91cd']]){
      ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(a+k*off,b+k*off,k*(off<0?.59:1),k*(off<0?.31:.72),.7,0,Math.PI*2);ctx.fill()
    }
   }
 }
 for(let i=0;i<370000;i++){
   const x=rand()*2600-1300,y=rand()*2200-1100
   if(bank(x,y)<10)continue
   const k=rand()*1.25+.41
   ctx.fillStyle=i%4?'#d8df834b':'#163e257e';ctx.fillRect(x,y,k,k*2.15)
 }
 for(const [x,y] of [...pads,gate]){
   ctx.save();ctx.translate(x,y)
   for(let j=0;j<16;j++){
     ctx.rotate(Math.PI/8)
     ctx.fillStyle=j%2?'#253c43':'#42565c';ctx.fillRect(73,-14,34,28)
     ctx.fillStyle='#ffcb6e';ctx.fillRect(92,-8,3,16)
   }
   ctx.fillStyle='#273840';ctx.beginPath();ctx.arc(0,0,80,0,Math.PI*2);ctx.fill()
   for(let j=0;j<32;j++){
    ctx.rotate(Math.PI/16);ctx.fillStyle=j%4?'#47555a':'#5f6b6b';ctx.fillRect(51,-4,23,8)
    ctx.fillStyle=j%4?'#758789':'#ffb752';ctx.fillRect(69,-3,2,6)
    ctx.fillStyle='#a1b0aa';ctx.fillRect(118,-1,6,2)
   }
   ctx.strokeStyle='#7d9a95';ctx.lineWidth=2;ctx.stroke()
   ctx.restore()
 }
 fs.writeFileSync('dist/art/valley.webp',canvas.toBuffer('image/webp',84))
})()
