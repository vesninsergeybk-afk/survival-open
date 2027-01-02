import {shore} from './dist/atlas.mjs'
import {execFileSync as run} from 'node:child_process'
const {min,max,sin,cos,hypot,floor,abs}=Math,W=1976,H=4096,clip=t=>max(0,min(1,t)),opt={maxBuffer:70000000}
const source=run('convert',['dist/art/delta.webp','-depth','8','rgb:-'],opt)
const land=Buffer.alloc(W*H*3)
let seed=9171
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const fld=Float32Array.from({length:65536},()=>rand()-.5)
function noise(x,y){
 let a=floor(x),b=floor(y),u=x-a,v=y-b
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 const i=(a&255)+256*(b&255)
 return ((1-u)*fld[i]+u*fld[(i+1)&65535])*(1-v)+v*((1-u)*fld[(i+256)&65535]+u*fld[(i+257)&65535])
}
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 const x=i*2.25+4050,y=j*2.25-4608,d=shore(x,y),q=3*(i+j*W),f=rand()
 const n=noise(x/224,y/186)*.51+noise(x/116,y/79)*.34+noise(x/42,y/37)*.29+noise(x/16,y/11)*.19+noise(x/9,y/5)*.11+.073*(f-.5)
 const wet=d+f*3+9*n,blue=clip(1+wet/136),foam=clip((wet+9)/11),forest=clip((wet-7)/37+n*.87)
 const earth=y<-1470?[92,92,66]:y<1200?[51,87,74]:[95,112,68]
 const rock=clip((abs(n)-.21)*5)
 const sx=floor(1100+((i+122*f+sin(y/100)*90)%472)),sy=floor(2120+sin(j*.012)*180+cos(i*.027)*21+51*n)
 const m=3*(sx+sy*4096)
 for(let k=0;k<3;k++){
  const water=[20,51,63][k]+[33,83,70][k]*blue+[114,69,34][k]*foam+n*(27+41*blue)
  const grass=earth[k]*(1-rock)+rock*[123,115,91][k]+n*89
  const pix=water*(1-forest)+forest*(.84*grass+.16*source[m+k])
  const base=source[(4095-Math.abs(i-248)+4096*j)*3+k],fade=clip(i/76)
  land[q+k]=min(255,max(0,base*(1-fade)+fade*pix))
 }
}
run('convert',['-size',W+'x'+H,'-depth','8','rgb:-','-quality','90','dist/art/strait.webp'],{...opt,input:land})
