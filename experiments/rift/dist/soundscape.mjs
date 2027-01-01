import {mixer,unlock,engine,toolsFX,rainSound,audio,sfx} from './sfx.mjs'
let voice,spoken='',buffers={},started=false,bgm,cue='',musicOn=true
const samples={rebound:'cometfall',ripple:'ripple',decoy:'decoy',servo:'servo',siege:'siege',cometfall:'cometfall',contact:'plate',deflect:'shield',roar:'maw',dissolve:'gnaw',digest:'gnaw',flux:'flux',reform:'flux',shot:'bolt',enemy:'laser',rail:'laser',comet:'comet',dock:'dock',cough:'metal',radio:'alert',hurt:'metal',boom:'blast',alert:'alert',cannon:'cannon',lift:'lift',shield:'shield',gate:'shield',parry:'metal',dash:'comet',nova:'cannon'}
const last={}
let waitingRoar
export function startSound(enabled,music){
 unlock();audio(enabled);musicOn=music
 const {ctx}=mixer()
 if(!ctx||started)return
 started=true
 for(const name of new Set([...Object.values(samples),'rupture','ascent','iva','iva1','iva2','iva3'])){
  const src=['ascent','iva'].includes(name)?'score/'+name+'.mp3':'fx/'+name+'.mp3'
  fetch(src).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>{
   buffers[name]=b
   if(name==='maw'&&waitingRoar){
    const {e,s,lens,until}=waitingRoar
    waitingRoar=null
    if(ctx.currentTime<until)event(e,s,lens)
   }
  }).catch(()=>{})
 }
}
const interval={ripple:.071,servo:.58,decoy:.31,siege:.7,cometfall:.52,plate:.22,bolt:.14,maw:4.5,flux:1.2,gnaw:.46,rupture:1.2,metal:.31,alert:.77,cannon:.37,blast:.135,shield:.21}
const power={ripple:.95,servo:1.12,siege:1.31,decoy:1.07,cometfall:1.03,bolt:.61,plate:.64,rupture:1.34,maw:1.48,gnaw:.63,flux:1.09}
const speed={rebound:1.55,cough:.46,radio:1.75,enemy:1.27,rail:.59,cannon:.71,comet:.85,dash:1.36,alert:.87,reform:1.29,dissolve:.78}
const volume={cough:.34,enemy:.66,radio:.62,rail:1.29,alert:1.02,comet:1.38,cannon:1.16}
const playing=new Set()
export function positionSound(e,s,lens){
 const x=e.x-s.p.x,y=e.y-s.p.y,d=Math.hypot(x,y)
 return {d,pan:Math.max(-.91,Math.min(.91,(x*(lens?.u??1)-y*(lens?.v??0))/560))}
}
export function event(e,s,lens){
 const {ctx,master}=mixer()
 if(!ctx)return
 const name=e.type==='boom'&&e.count>35?'rupture':samples[e.type],b=buffers[name]
 if(!b&&name==='maw'){waitingRoar={e,s,lens,until:ctx.currentTime+3};return}
 if(!b){sfx(e.type);return}
 const t=ctx.currentTime
 if(e.type!=='dissolve'&&((last[name]??-2)>t||playing.size>21&&name!=='maw'&&name!=='flux'))return
 const {d,pan}=positionSound(e,s,lens)
 if(!s.ending&&d>1450&&name!=='maw')return
 last[name]=t+(interval[name]||.105)
 const n=ctx.createBufferSource(),g=ctx.createGain(),panner=ctx.createStereoPanner?.()
 const bite=e.type==='digest',finish=e.type==='dissolve'
 const vary=name==='plate'||name==='gnaw'?.15:name==='bolt'?.06:.035
 n.buffer=b;n.playbackRate.value=(speed[e.type]||1)*(1+vary*(2*Math.random()-1))
 if(bite)n.playbackRate.value*=.82+.24*Math.min(1,(s.hive?.mass||0)/55)
 const attenuation=name==='maw'?.92:Math.max(.16,1-d/1480)
 g.gain.value=(power[name]||volume[e.type]||.97)*attenuation*(e.cracked?1.27:1)*(bite?.48:finish?1.29:1)
 if(bite){
  g.gain.setValueAtTime(g.gain.value,t)
  g.gain.setTargetAtTime(.0001,t+.147,.084)
 }
 if((bite||d>240)&&name!=='maw'&&ctx.createBiquadFilter){
  const filter=ctx.createBiquadFilter()
  filter.type='lowpass';filter.frequency.value=bite?4600:Math.max(1950,16100/(1+d*d/200000));filter.Q.value=.49
  n.connect(filter);filter.connect(g)
 }else n.connect(g)
 if(panner){panner.pan.value=pan;g.connect(panner);panner.connect(master)}else g.connect(master)
 playing.add(n);n.onended=()=>playing.delete(n)
 n.start()
 if(['rail','hurt'].includes(e.type))sfx(e.type)
}
function stopMusic(){
 if(bgm){try{bgm.stop()}catch{}bgm=null}
 cue=''
}
function stopVoice(){if(voice)try{voice.stop()}catch{}voice=null;spoken=''}
export function hush(){waitingRoar=null;for(const src of playing){try{src.stop()}catch{}}playing.clear();stopMusic();stopVoice();engine(0);rainSound(0);toolsFX(0,0)}
export function mix(s){
 const {ctx,master}=mixer(),p=s.p
 if(!ctx)return
 const h=s.hive,stage=h.stage,age=s.t-h.since
 const utterance=stage==='meet'?(age<6?'iva1':'iva2'):stage==='gift'?'iva3':''
 if(spoken!==utterance){
  stopVoice()
  if(utterance&&buffers[utterance]){
   spoken=utterance;voice=ctx.createBufferSource();voice.buffer=buffers[utterance]
   const gain=ctx.createGain();gain.gain.value=2.15;voice.connect(gain);gain.connect(master)
   const offset=age-(spoken==='iva2'?6:0)
   if(offset<voice.buffer.duration)voice.start(0,offset)
  }
 }
 engine(utterance||h.left||h.rig?.01:s.sputter?.01:Math.min(1,.17+Math.hypot(p.vx,p.vy)/285))
 toolsFX(s.drill?.7:0,0);rainSound(utterance||stage==='flight'||stage==='lesson'?0:s.rain)
 const phase=s.ending?'end':utterance?'dialogue':stage==='lesson'||stage==='battle'&&h.marked?'war':stage==='flight'?'memory':s.t<18?'intro':s.mission?.phase==='boss'||s.mission?.orbit||s.mission&&s.mission.n<3?'war':'memory'
 const bed=['end','intro'].includes(phase)?buffers.ascent:buffers.iva
 if(phase===cue||!bed||!musicOn)return
 stopMusic()
 if(!phase)return
 cue=phase;bgm=ctx.createBufferSource();bgm.buffer=bed
 const g=ctx.createGain(),now=ctx.currentTime
 if(bed===buffers.iva){
  const lo=phase==='war'?24:0
  bgm.loop=true;bgm.loopStart=lo;bgm.loopEnd=lo?53:22
  g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(phase==='dialogue'?.31:1.04,now+.7)
  bgm.connect(g);g.connect(master);bgm.start(now,lo+age%(bgm.loopEnd-lo))
  return
 }
 const offset=phase==='end'?19+s.ending:s.t,len=phase==='end'?33-s.ending:18-s.t
 if(len<.2)return
 g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(phase==='end'?2.15:1.03,now+Math.min(.72,len*.4))
 g.gain.setTargetAtTime(0,now+len*.94,.48)
 bgm.connect(g);g.connect(master);bgm.start(now,offset,len)
}
