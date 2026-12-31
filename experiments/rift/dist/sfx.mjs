// Short synthesized effects. No audio files, backing tracks or remote requests.
let shower,wind,lastRain=-1
export function rainSound(level=0){
 if(!shower||Math.abs(lastRain-level)<.025&&level!==0||lastRain===level)return
 lastRain=level
 shower.gain.setTargetAtTime(level*.235,ctx.currentTime,.25)
 wind.frequency.setTargetAtTime(640+level*2110,ctx.currentTime,.3)
}
let ctx,master,enabled=true,buffer,thrust,cut,throttle=-1,coil,toolLevel,buzz,prev=-1
export function toolsFX(mining=0,charge=0){
 if(!coil)return
 const x=mining?1+mining:charge
 if(x===prev)return
 prev=x
 const now=ctx.currentTime
 coil.frequency.setTargetAtTime(mining?94+132*mining:120+charge*610,now,.034)
 buzz.frequency.setTargetAtTime(mining?1600+1300*mining:420+charge*410,now,.024)
 toolLevel.gain.setTargetAtTime(mining?.14:charge*.22,now,.025)
}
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
     master=ctx.createGain();master.gain.value=enabled?.18:0;const compressor=ctx.createDynamicsCompressor()
     compressor.threshold.value=-12;compressor.knee.value=16;compressor.ratio.value=5
     master.connect(compressor);compressor.connect(ctx.destination)
     buffer=ctx.createBuffer(1,ctx.sampleRate*.65,ctx.sampleRate)
     const data=buffer.getChannelData(0)
     for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
     const n=ctx.createBufferSource();n.buffer=buffer;n.loop=true
     cut=ctx.createBiquadFilter();cut.type='lowpass';cut.frequency.value=80;cut.Q.value=1.6
     thrust=ctx.createGain();thrust.gain.value=0;n.connect(cut);cut.connect(thrust);thrust.connect(master);n.start()
     shower=ctx.createGain();shower.gain.value=0
     wind=ctx.createBiquadFilter();wind.type='bandpass';wind.Q.value=.47
     n.connect(wind);wind.connect(shower);shower.connect(master)
     coil=ctx.createOscillator();coil.type='triangle'
     toolLevel=ctx.createGain();toolLevel.gain.value=0
     buzz=ctx.createBiquadFilter();buzz.type='bandpass';buzz.Q.value=1.5
     n.connect(buzz);buzz.connect(toolLevel);coil.connect(toolLevel);coil.start();toolLevel.connect(master)
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
}
export function audio(on){enabled=on;if(master)master.gain.value=on?.18:0}
const sounds={ripple:[125,48,.67,.29],thunder:[66,25,2.1,.64],rupture:[195,39,.63,.79],nova:[142,27,.77,.94],rail:[610,38,.44,.7],drop:[80,400,.28,.33],parry:[164,1280,.28,.53],arc:[1180,105,.19,.28],shot:[550,90,.091,.17],spark:[270,100,.07,.055],hurt:[125,38,.22,.52],pulse:[400,46,.45,.6],dash:[90,425,.32,.5],collect:[780,1050,.085,.16],heal:[410,820,.2,.17],warn:[300,630,.32,.25],beam:[230,45,.4,.55],gate:[80,470,.6,.4],start:[220,610,.18,.26],boom:[152,32,.51,.91]}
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
 if(['boom','rupture','nova','rail','pulse'].includes(type)){
   const heavy=ctx.createOscillator(),level=ctx.createGain()
   heavy.type='triangle';heavy.frequency.setValueAtTime(type==='rail'?189:99,t)
   heavy.frequency.exponentialRampToValueAtTime(29,t+.45)
   level.gain.setValueAtTime(.74,t);level.gain.exponentialRampToValueAtTime(.0001,t+.65)
   heavy.connect(level);level.connect(master);heavy.start();heavy.stop(t+.66)
 }
 if(['thunder','ripple','rail','rupture','nova','boom','dash','hurt','beam'].includes(type)){
   const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=type==='rail'?4500:type==='dash'?2550:1820;filter.frequency.exponentialRampToValueAtTime(120,t+d)
   n.buffer=buffer
   if(type==='thunder'){n.loop=true;filter.frequency.setValueAtTime(286,t);filter.frequency.exponentialRampToValueAtTime(55,t+d)}
   n.connect(filter);filter.connect(g);n.start();n.stop(t+d)
 }
}

export function mixer(){return {ctx,master}}
