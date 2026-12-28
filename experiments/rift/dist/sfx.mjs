// Short synthesized effects. No audio files, backing tracks or remote requests.
let ctx,master,enabled=true,buffer
export function unlock(){
 try{
   if(!ctx){
     ctx=new AudioContext()
     master=ctx.createGain();master.gain.value=.18;master.connect(ctx.destination)
     buffer=ctx.createBuffer(1,ctx.sampleRate*.65,ctx.sampleRate)
     const data=buffer.getChannelData(0)
     for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
}
export function audio(on){enabled=on;if(master)master.gain.value=on?.18:0}
const sounds={shot:[700,130,.08,.15],spark:[270,100,.07,.07],hurt:[125,38,.22,.52],pulse:[400,46,.45,.6],dash:[100,570,.19,.3],collect:[780,1050,.085,.16],heal:[410,820,.2,.17],warn:[300,630,.32,.25],beam:[230,45,.4,.55],gate:[80,470,.6,.4],start:[220,610,.18,.26],boom:[125,23,.32,.78]}
const last={}
export function sfx(type){
 if(!ctx||!enabled||!sounds[type])return
 const t=ctx.currentTime
 if(t-(last[type]??-2)<.07)return
 last[type]=t
 const [f,z,d,v]=sounds[type],g=ctx.createGain()
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(master)
 const o=ctx.createOscillator();o.type=type==='hurt'?'triangle':'sine'
 o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(z,t+d)
 o.connect(g);o.start();o.stop(t+d)
 if(['boom','dash','hurt','beam'].includes(type)){
   const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=type==='dash'?2300:890
   n.buffer=buffer;n.connect(filter);filter.connect(g);n.start();n.stop(t+d)
 }
}
