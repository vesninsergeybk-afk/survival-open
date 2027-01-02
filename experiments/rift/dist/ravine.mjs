// A world-locked relief drawn once for each quality setting.
const {sin,cos}=Math
let plate
const river=y=>122*sin(y*.006)+56*cos(y*.014)+19*sin(y*.026)
function bake(eco){
 const a=document.createElement('canvas'),k=eco?.5:.8
 a.width=2000*k;a.height=2400*k
 const g=a.getContext('2d',{alpha:false})
 g.scale(k,k);g.translate(1000,0)
 let seed=298
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const gradient=g.createLinearGradient(-1000,0,1000,0)
 for(const [f,c] of [[0,'#19212d'],[.27,'#6a4b41'],[.46,'#232338'],[.6,'#392c30'],[.8,'#674d46'],[1,'#141c29']])gradient.addColorStop(f,c)
 g.fillStyle=gradient;g.fillRect(-1000,0,2000,2400)
 const colors=['#987564','#412e30','#91604b','#352835','#745854','#402f30','#9f7252','#29303b','#514650','#101e2b','#113a46','#0c1826','#086272','#47d3bb','#143c44','#091e2e']
 const widths=[320,310,286,246,226,180,167,155,132,120,79,71,26,19,16,8]
 for(let j=0;j<widths.length;j++){
  g.beginPath()
  for(let side of [-1,1])for(let n=0;n<=300;n++){
   const y=side===1?n*8:2400-n*8
   const x=river(y)+side*widths[j]*(1+.2*cos(y*.009+side)+.095*sin(y*.038))+(rnd()-.5)*(j<10?34:12)
   g.lineTo(x,y)
  }
  g.fillStyle=colors[j];g.closePath();g.fill()
 }
 for(let n=0;n<13500;n++){
  const y=rnd()*2400,x=rnd()*2000-1000,d=Math.abs(x-river(y))
  if(d<40)continue
  const w=(.6+rnd()**6*18)*Math.min(1,d/280),h=w*(.5+1.6*rnd()),u=w*.57
  g.fillStyle='#070d1d46';g.beginPath();g.moveTo(x-u,y);g.lineTo(x+w,y-h*.2);g.lineTo(x+u,y+h);g.lineTo(x,y+h*.68);g.fill()
  g.fillStyle=d<110?'#5eaeba43':n%4?'#efc09723':'#ffaf693c'
  g.beginPath();g.moveTo(x-u,y);g.lineTo(x,y-h*.7);g.lineTo(x+w,y-h*.22);g.lineTo(x+.13*w,y+h*.1);g.fill()
 }
 for(let i=0;i<70;i++){
  let y=rnd()*2400,x=river(y),side=i%2?1:-1
  g.beginPath();g.moveTo(x,y)
  for(let j=0;j<16;j++){x+=side*rnd()*15;y+=rnd()*37-9;g.lineTo(x,y)}
  g.strokeStyle=i%4?'#060f2188':'#43f9e48c';g.lineWidth=rnd()*3;g.stroke()
 }
 // Fine mineral grain and soft patches of shadow below each bank.
 const grain=document.createElement('canvas');grain.width=grain.height=256
 const ctx=grain.getContext('2d'),im=ctx.createImageData(256,256)
 for(let i=0;i<im.data.length;i+=4){
  const n=rnd()
  im.data[i]=im.data[i+1]=im.data[i+2]=n>.68?227:10
  im.data[i+3]=rnd()*42
 }
 ctx.putImageData(im,0,0)
 g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(-1000,0,2000,2400)
 for(let i=0;i<130;i++){
  const y=rnd()*2400,x=river(y)+sin(32*i)*234
  const glow=g.createRadialGradient(x,y,0,x,y,128)
  glow.addColorStop(0,Math.abs(sin(32*i))>.38?'#10132380':'#27e1d435')
  glow.addColorStop(1,'#0e172500')
  g.fillStyle=glow;g.fillRect(x-128,y-128,256,256)
 }
 return a
}
export function paintRift(g,cy,t,eco){
 plate??=bake(eco)
 g.save();g.translate(0,cy+640);g.drawImage(plate,-1000,0,2000,2400)
 g.globalCompositeOperation='lighter'
 for(let i=0;i<134;i++){
  const y=(i*347+t*(22+i%4*3))%2400,x=river(y)+sin(7*i+t)*36
  g.fillStyle=i%3?'#49efef74':'#acfafaec';g.fillRect(x,y,2,2+i%7)
 }
 g.restore()
}
