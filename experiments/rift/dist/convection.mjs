import {texture} from './textures.mjs'
const W=112,H=144,N=64
const sheet=typeof Image==='function'?new Image():null
let ready=false
export const plumeReady=sheet?texture(sheet,'art/flameflow.webp').then(()=>ready=true,()=>false):Promise.resolve(false)
export function thermalSheet(c,phase,w,h){
 if(!ready)return false
 const f=((phase%N)+N)%N,i=Math.floor(f),a=c.globalAlpha
 const draw=k=>c.drawImage(sheet,(k%8)*W+1,Math.floor(k/8)*H+1,W-2,H-2,-w*.645,-h*.846,w*1.29,h)
 c.globalAlpha=a*(1-(f-i)*.74);draw(i)
 if(h>12){c.globalAlpha=a*(f-i);draw((i+1)%N)}
 c.globalAlpha=a
 return true
}
