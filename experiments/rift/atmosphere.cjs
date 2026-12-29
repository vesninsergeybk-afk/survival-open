// Bake seamless multi-band field, cloud shadows, transparent billows and crater.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('node:fs')
let state=2161
const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
const {min,max,sqrt,sin,cos,floor,pow,hypot}=Math
const n=new Float32Array(512*512).map(()=>rand()*2-1)
const sat=x=>min(1,max(0,x)),fade=q=>q*q*(3-2*q)
function field(x,y,period){
 let a=floor(x),b=floor(y),u=fade(x-a),v=fade(y-b)
 const r=a&(period-1),s=a+1&(period-1),p=(b&(period-1))*512,q=(b+1&(period-1))*512
 return (n[p+r]*(1-u)+n[p+s]*u)*(1-v)+(n[q+r]*(1-u)+n[q+s]*u)*v
}
function fb(x,y,first=4,end=512,weight=.66){
 let sum=0,k=.58
 for(let j=first;j<=end;j*=2){sum+=k*field(x*j,y*j,j);k*=weight}
 return sum
}
const c=createCanvas(1024,1024),g=c.getContext('2d'),im=g.createImageData(1024,1024)
for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
 let x=i/512,y=j/512,R,G,B,A=255
 if(j<512&&i<512){
  const r=fb(x,y,16,512,.83),s=fb(x+.057,y+.182,8)
  const grain=rand()-.5,k=128+56*r+31*grain
  R=k+16*s;G=k+4*s;B=k-14*s
 }else if(j<512){
  let a=fb(x+.13,y-.07,4,256,.52);R=G=B=255*sat(.45+a*.84)
 }else{
  const k=(i>>8)+(j-512>>8)*4
  const X=(i%256-127.5)/126,Y=(j%256-127.5)/126
  const r=hypot(X,Y),angle=Math.atan2(Y,X)
  const f=fb(x,y,8),b=fb(x+f*.08,y+f*.063,32,256)
  let d=r+.21*f+.066*b+mottle()*.012
  function mottle(){return rand()-.5}
  const a=sat(1-r*r),l=sat(.49+f*.59+b*.36-X*.19-Y*.32)
  if(k===7){
   d=r+f*.19+.027*sin(angle*28)
   let rim=sat(1-Math.abs(d-.58)*7),ash=sat((d-.18)*2+f*.2)
   R=19+ash*52+rim*l*41;G=18+ash*31+rim*l*23;B=20+ash*23+rim*l*15;A=255*sat((.88-d)*3.1)*sat(a*3)
  }else if(k===6){
   R=9;G=16;B=24;A=255*a*a*a
  }else{
   if(k<2){R=14+l*53;G=19+l*51;B=26+l*52}
   else if(k<4){R=86+l*138;G=68+l*124;B=49+l*107}
   else{R=246;G=48+193*l*l;B=9+114*l**4}
   A=255*sat((.78-d)*3.2)*sat(a*3)*(k>3?.65+.35*l:.88)
  }
 }
 let m=(j*1024+i)*4
 im.data[m]=R;im.data[m+1]=G;im.data[m+2]=B;im.data[m+3]=A
}
g.putImageData(im,0,0)
fs.writeFileSync('dist/art/weather.webp',c.toBuffer('image/webp',86))
