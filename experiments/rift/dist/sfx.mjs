// Short synthesized effects. No audio files, backing tracks or remote requests.
let ctx,master,enabled=true,buffer,thrust,cut,throttle=-1
export function engine(speed){
 if(!ctx||!thrust||Math.abs(throttle-speed)<.045&&speed!==0||speed===throttle)return
 throttle=speed
 const t=ctx.currentTime
 thrust.gain.setTargetAtTime(speed*.24,t,.08)
 cut.frequency.setTargetAtTime(110+speed*306,t,.09)
}
export function unlock(){
 try{
   if(!ctx){
     ctx=new AudioContext()
     master=ctx.createGain();master.gain.value=enabled?.18:0;master.connect(ctx.destination)
     buffer=ctx.createBuffer(1,ctx.sampleRate*.65,ctx.sampleRate)
     const data=buffer.getChannelData(0)
     for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
     const n=ctx.createBufferSource();n.buffer=buffer;n.loop=true
     cut=ctx.createBiquadFilter();cut.type='lowpass';cut.frequency.value=80;cut.Q.value=1.6
     thrust=ctx.createGain();thrust.gain.value=0;n.connect(cut);cut.connect(thrust);thrust.connect(master);n.start()
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
}
export function audio(on){enabled=on;if(master)master.gain.value=on?.18:0}
const sounds={parry:[164,1280,.28,.53],arc:[1180,105,.19,.28],shot:[550,90,.091,.17],spark:[270,100,.07,.055],hurt:[125,38,.22,.52],pulse:[400,46,.45,.6],dash:[90,425,.32,.5],collect:[780,1050,.085,.16],heal:[410,820,.2,.17],warn:[300,630,.32,.25],beam:[230,45,.4,.55],gate:[80,470,.6,.4],start:[220,610,.18,.26],boom:[152,32,.51,.91]}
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
   const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=type==='dash'?2550:1220;filter.frequency.exponentialRampToValueAtTime(120,t+d)
   n.buffer=buffer;n.connect(filter);filter.connect(g);n.start();n.stop(t+d)
 }
}
