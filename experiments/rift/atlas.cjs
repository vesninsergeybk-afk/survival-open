// Rebuild the static height-shaded part of the Delta. The live water surface,
// trees, terrain peaks, fire and moving installations are separate meshes.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
const {floor,sin,cos,min,max,sqrt,PI,abs}=Math
let seed=7405
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const table=Float32Array.from({length:65536},random)
const sat=v=>min(1,max(0,v)),mix=(a,b,t)=>a+(b-a)*t,ease=x=>x*x*(3-2*x)
function noise(x,y){
 const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j),a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8
 return mix(mix(table[c+a],table[c+b],u),mix(table[d+a],table[d+b],u),v)
}
function fractal(x,y){
 return .44*noise(x,y)+.26*noise(1.33*x+1.62*y+11,1.62*x-1.33*y)+.16*noise(x*4.3,y*4.34)+.09*noise(x*9,y*9)+.05*noise(x*18,y*18)
}
const span=(x,a,b)=>ease(sat((x-a)/(b-a)))
const dist=(x,y)=>sqrt(x*x+y*y)
;(async()=>{
 const {extent:e,peaks,shore}=await import('./dist/atlas.mjs')
 const N=4096,canvas=createCanvas(N,N),ctx=canvas.getContext('2d')
 const im=ctx.createImageData(N,N),a=im.data,pitch=e*2/N,floorHeight=new Float32Array(N*N)
 const mask=new Uint8Array(N*N)
 // Foot of each physical ridge and its scree fan.
 for(const [x,y,r] of peaks){
  const u=(x+e)/pitch,v=(y+e)/pitch,k=r*2.15/pitch
  for(let j=floor(v-k);j<=v+k;j++)for(let i=floor(u-k);i<=u+k;i++){
   const h=span(dist(i-u,j-v),k*.97,k*.16)
   mask[j*N+i]=max(mask[j*N+i],255*h)
  }
 }
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const n=j*N+i,x=(i+.5)*pitch-e,y=(j+.5)*pitch-e
   const d=shore(x,y),q=fractal(x/97,y/93)
   let r,g,b,H
   if(d<0){
    const t=span(d,-200,0),foam=span(d,-9,0),u=fractal(x/42,y/11)*25
    r=8+u*.36+22*t+foam*79;g=47+u+114*t+foam*36;b=83+u+91*t+foam*17;H=0
   }else{
    const h=fractal(x/635+13,y/577),m=fractal(x/262,y/213)
    const U=x+(h-.5)*311+(q-.5)*19,V=y+(m-.5)*171+(q-.5)*25
    const f=fractal((U-.21*V)/61,(V+.21*U)/17)
    const w=fractal(x/12,y/12)
    const seam=abs(noise((U+.65*V)/74,(V-.65*U)/171)-.49)
    const west=span(U,-1430,-2760)*span(V,2210,0)
    const volcano=span(V+sin(U*.002)*160+(h-.5)*1031,-1370,-2580)*span(abs(U),3230,1450)
    const east=span(U,1400,3190),coast=span(d,135,0)
    const meadow=span(.43*h+.31*m+.26*q,.29,.715)
    const valley=span(V,1400,3250)
    const wash=span(m+.23*q,.72,.88)
    const rim=mask[n]/255
    const stone=sat(.89*rim*span(q+m*.34,.24,.68)+wash*.61+span(f+.19*q,.77,.94)*.38)
    const dust=(w-.5)*58+(f-.5)*32+random()*11
    let rr=28+84*meadow+valley*18,gg=66+87*meadow+valley*9,bb=47+23*meadow+valley*3
    rr=mix(rr,46+meadow*107,east);gg=mix(gg,88+meadow*80,east);bb=mix(bb,85+meadow*20,east)
    const pit=dist((U+2940)*.79,V+360)
    const bench=west*span(pit,1010,690)*span(pit,305,470)
    const terrace=sin(pit*.096)
    rr=mix(rr,123+65*meadow-16*bench,west);gg=mix(gg,72+68*meadow,west);bb=mix(bb,50+49*meadow,west)
    rr=mix(rr,51+meadow*44,volcano);gg=mix(gg,44+meadow*38,volcano);bb=mix(bb,47+meadow*41,volcano)
    const cinder=volcano*span(m+.18*h,.52,.78)*span(dist(U-470,V+2570),420,635)
    const lava=cinder*span(seam,.104,.005)
    const glint=span(w,.63,.78)*span(q,.48,.67)*21
    const stoneColor=74+67*q+32*east+20*west
    rr=mix(rr,stoneColor+16*west,stone);gg=mix(gg,stoneColor+4,stone);bb=mix(bb,stoneColor+1-16*west,stone)
    rr+=lava*201+44*cinder+glint;gg+=lava*61+glint;bb-=lava*31
    const sand=span(d+q*18,39+25*east,9)
    const cliff=span(d,64,12)*span(f*.32+q,.42,.67)
    r=mix(rr,174+18*east,sand)+dust;g=mix(gg,158+14*east,sand)+dust;b=mix(bb,108+34*east,sand)+dust*.8
    const highlight=span(d,6,0)*45
    r+=highlight;g+=highlight;b+=highlight
    H=span(d,1,77)*(h*130+m*48)+(q*18+f*7+seam*20)*(.36+stone*.8+volcano*.66+east*.22)
    H+=cliff*6+rim*92+bench*(terrace*8+23)+w*(1.3+2*stone)-lava*3
   }
   floorHeight[n]=H
   a[n*4]=r;a[n*4+1]=g;a[n*4+2]=b;a[n*4+3]=255
 }
 for(let j=2;j<N-2;j++)for(let i=2;i<N-2;i++){
  const n=j*N+i
  const dx=(floorHeight[n+1]-floorHeight[n-1])+(.42*(floorHeight[n+2]-floorHeight[n-2]))
  const dy=(floorHeight[n+N]-floorHeight[n-N])+(.42*(floorHeight[n+N*2]-floorHeight[n-N*2]))
  const s=(dx*.56+dy*.82)/sqrt(37+dx*dx+dy*dy)
  const l=.99+s*.61
  a[n*4]*=l;a[n*4+1]*=l;a[n*4+2]*=.21+.79*l
 }
 ctx.putImageData(im,0,0)
 ctx.translate(N/2,N/2);ctx.scale(1/pitch,1/pitch)
 // Routes run between the mine, stations and river crossings.
 const paths=[
 [[-780,2250],[-690,2100],[-721,1950],[-543,1820],[-380,1600],[-243,1380],[-307,1182],[-190,1030],[-57,813],[0,300]],
 [[-780,2250],[-1110,2228],[-1429,2390],[-1666,2280],[-2140,2260],[-2470,2090],[-2680,2140],[-3020,2280],[-3130,2000],[-3040,1630],[-3150,1400],[-3380,1115],[-3310,720],[-3480,340],[-3390,0],[-2940,-360]],
 [[-2940,-360],[-2640,-520],[-2355,-470],[-1750,-329],[-1260,-318],[-1100,-154],[-816,196],[-560,320],[0,300]],
 [[-2940,-360],[-2750,-650],[-2810,-930],[-3060,-1220],[-3110,-1630],[-2900,-2200],[-2450,-2390],[-2020,-2550],[-1730,-2780],[-1200,-2680],[-620,-2720],[40,-2430],[470,-2570]],
 [[470,-2570],[190,-2100],[290,-1720],[474,-1520],[524,-1190],[412,-820],[380,-587],[141,-350],[0,300]],
 [[0,300],[382,200],[756,211],[964,7],[1351,92],[1770,194],[2200,246],[2540,540],[2890,500]],
 [[470,-2570],[760,-2430],[1290,-2440],[1470,-2250],[1720,-2140],[2200,-2190],[2720,-2030],[3230,-2090]],
 [[-380,1600],[22,1360],[488,1340],[700,1410],[1160,1290],[1440,1380],[2030,1310],[2480,1230],[2730,880],[2890,500]],
 [[2460,2450],[2170,2180],[1945,1780],[2030,1310]],
 [[-380,1600],[-875,1580],[-1187,1670],[-1558,1830],[-2010,1750],[-2460,1420],[-3050,1620]]
 ]
 ctx.lineJoin='round';ctx.lineCap='round'
 function route(path,width,passes){
  ctx.beginPath();ctx.moveTo(...path[0])
  for(let i=1;i<path.length-1;i++){
   const [x,y]=path[i],[u,v]=path[i+1];ctx.quadraticCurveTo(x,y,(x+u)*.5,(y+v)*.5)
  }
  ctx.lineTo(...path[path.length-1])
  for(const [k,col] of passes){ctx.lineWidth=k*width;ctx.strokeStyle=col;ctx.stroke()}
 }
 for(let i=0;i<paths.length;i++)route(paths[i],i===0?1.35:1,[[39,'#2d251825'],[27,'#40382141'],[21,'#ad8e696f'],[16,'#c7af78a6'],[10,'#69573988'],[5,'#ba9c59a0']])
 // The wound in the hillside from the crash ends directly at the hull.
 route([[410,3510],[218,3310],[110,3175],[16,3050],[0,3000]],1,[[86,'#60391d55'],[67,'#39262288'],[48,'#55321fca'],[30,'#221b19d2'],[11,'#181917bd']])
 for(let i=0;i<150;i++){
   const t=random(),x=t*340+(random()-.5)*179,y=3000+t*450
   ctx.save();ctx.translate(x,y);ctx.rotate(random()*PI)
   ctx.fillStyle=i%3?'#1f2429cc':'#733915c9';ctx.fillRect(-6,-3,random()*21+2,random()*12+3)
   ctx.fillStyle=i%13?'#d4c19787':'#ff7939';ctx.fillRect(-6,-3,7,2)
   ctx.restore()
 }
 // Rock outcrops and loose pebbles.
 for(let i=0;i<29000;i++){
  const x=random()*8450-4225,y=random()*7100-3550,d=shore(x,y)
  const n=floor((x+e)/pitch)+floor((y+e)/pitch)*N
  if(d<1||d>54&&mask[n]<28&&random()>.025)continue
  for(let j=0;j<20;j++){
   const a=x+random()*72-36,b=y+random()*72-36,k=random()**3*9+.99
   if(shore(a,b)<-1)continue
   for(const [off,col] of [[.5,'#10191c93'],[0,'#61615bde'],[-.24,'#c4bfabcc']]){
    ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(a+k*off,b+k*off,k*(off<0?.6:1),k*(off<0?.32:.76),.73,0,2*PI);ctx.fill()
   }
  }
 }
 for(const [x,y,scale] of [[-780,2250,1.1],[470,-2570,1.1],[-2940,-360,1.45],[0,300,1.65],[-380,1600,.6],[-3020,2280,.52],[-2020,-2550,.52],[3230,-2090,.52],[2460,2450,.52]]){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
  for(const [r,tint] of [[118,'#40352340'],[105,'#40362380'],[90,'#263637eb'],[80,'#3b4546'],[56,'#243131']]){
    ctx.fillStyle=tint;ctx.beginPath();ctx.arc(0,0,r,0,2*PI);ctx.fill()
  }
  for(let i=0;i<32;i++){
   ctx.rotate(PI/16)
   ctx.fillStyle=i%2?'#47575a':'#5f7072';ctx.fillRect(81,-6,25,12)
   ctx.fillStyle=i%4?'#97aaa5':'#e5a331';ctx.fillRect(102,-6,3,12)
   ctx.fillStyle='#192628';ctx.fillRect(69,-6,2,12)
   if(i%8===0){ctx.fillStyle='#4b5255';ctx.fillRect(87,-11,48,22);ctx.fillStyle='#b8a881';ctx.fillRect(119,-9,4,18)}
  }
  ctx.restore()
 }
 // Roads stop at the edge, including in software when far below map zoom.
 ctx.resetTransform()
 const final=ctx.getImageData(0,0,N,N)
 for(let n=0;n<N*N;n++)if(floorHeight[n]===0){
  final.data[4*n]=a[4*n];final.data[4*n+1]=a[4*n+1];final.data[4*n+2]=a[4*n+2]
 }
 ctx.putImageData(final,0,0)
 let data,q=78
 do{data=canvas.toBuffer('image/webp',q);console.log('Quality',q,'bytes',data.length);q-=5}while(data.length>2950000&&q>=38)
 fs.writeFileSync('dist/art/delta.webp',data)
})()
