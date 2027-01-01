import {mixer,unlock,engine,toolsFX,rainSound,audio,sfx} from './sfx.mjs'
let voice,spoken='',buffers={},started=false,bgm,retiring,cue='',musicOn=true,soundOn=true
const samples={'rock-cut':'rock-cut',seam:'seam',wake:'wake',resonator:'resonator',collect:'pickup',rebound:'cometfall',ripple:'ripple',decoy:'decoy',servo:'servo',siege:'siege',cometfall:'cometfall',contact:'plate',deflect:'shield',roar:'maw',dissolve:'gnaw',digest:'gnaw',flux:'flux',reform:'flux',shot:'bolt',enemy:'laser',rail:'laser',comet:'comet',dock:'dock',cough:'metal',radio:'alert',hurt:'metal',boom:'blast',alert:'alert',cannon:'cannon',lift:'lift',shield:'shield',gate:'shield',parry:'metal',dash:'comet',nova:'cannon'}
const colossusFX=['rock-cut','seam','wake','resonator']
let warmedColossus=false
const last={}
let waitingRoar
export function startSound(enabled,music){
 unlock();audio(enabled);soundOn=enabled;musicOn=music
 if(!music||!enabled)stopMusic()
 const {ctx}=mixer()
 if(!ctx||started)return
 started=true
 for(const name of new Set([...Object.values(samples),'rupture','ascent','iva','iva1','iva2','iva3'])){
  if(colossusFX.includes(name))continue
  const src=['ascent','iva'].includes(name)?'score/'+name+'.mp3':'fx/'+name+'.mp3'
  fetch(src).then(r=>{if(!r.ok)throw Error('audio '+r.status);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(b=>{
   buffers[name]=b
   if(name==='maw'&&waitingRoar){
    const {e,s,lens,until}=waitingRoar
    waitingRoar=null
    if(ctx.currentTime<until)event(e,s,lens)
   }
  }).catch(()=>{})
 }
}
const interval={'rock-cut':.95,seam:.95,wake:4,resonator:1.2,pickup:.28,ripple:.071,servo:.58,decoy:.31,siege:.7,cometfall:.52,plate:.22,bolt:.14,maw:4.5,flux:1.2,gnaw:.46,rupture:1.2,metal:.31,alert:.77,cannon:.37,blast:.135,shield:.21}
const power={'rock-cut':1.06,seam:.87,wake:.79,resonator:.63,pickup:.34,ripple:.95,servo:1.12,siege:1.31,decoy:1.07,cometfall:1.03,bolt:.61,plate:.64,rupture:1.34,maw:1.48,gnaw:.63,flux:1.09}
const speed={rebound:1.55,cough:.46,radio:1.75,enemy:1.27,rail:.59,cannon:.71,comet:.85,dash:1.36,alert:.87,reform:1.29,dissolve:.78}
const volume={cough:.34,enemy:.66,radio:.62,rail:1.29,alert:1.02,comet:1.38,cannon:1.16}
const playing=new Set()
export function positionSound(e,s,lens){
 const x=e.x-s.p.x,y=e.y-s.p.y,d=Math.hypot(x,y)
 return {d,pan:Math.max(-.91,Math.min(.91,(x*(lens?.u??1)-y*(lens?.v??0))/560))}
}
export function event(e,s,lens){
 const {ctx,master}=mixer()
 if(!ctx||!soundOn)return
 const type=e.audioKey??e.type
 if(type==='silent')return
 const preferred=type==='boom'&&e.count>35?'rupture':samples[type]
 // Preserve a meaningful previous cue if a new short sample cannot decode.
 const replacement={'rock-cut':'shield',seam:'shield',wake:'dock',resonator:'pickup'}[type]
 const name=!buffers[preferred]&&replacement?replacement:preferred,b=buffers[name]
 if(!b&&name==='maw'){waitingRoar={e,s,lens,until:ctx.currentTime+3};return}
 if(!b){sfx(replacement?type==='resonator'?'collect':'gate':type);return}
 const t=ctx.currentTime
 // Action feedback, radio, and threat alarms have distinct priorities.
 const lane=type==='alert'?'threat-alert':replacement?type:name
 if(type!=='dissolve'&&((last[lane]??-2)>t||playing.size>21&&name!=='maw'&&name!=='flux'&&type!=='alert'&&!replacement))return
 const {d,pan}=positionSound(e,s,lens)
 if(!s.ending&&d>1450&&name!=='maw')return
 last[lane]=t+(interval[type]||interval[name]||.105)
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
// A dialogue uses the same part of Iva's score as quiet flight: dip its level
// rather than cutting and seeking the music when the speaker opens her mouth.
const calm='memory',fight='war'
let extraCache,extraLoading,extraWanted=''
const extraMissing=new Set()
function extraTheme(s,phase){
 if(!s.mission?.orbit)return ''
 // Preserve Iva's own scenes and the original intro/end.
 if(phase===calm&&s.hive.stage!=='flight')return 'orbit-calm'
 if(phase===fight&&(s.mission.phase==='boss'||s.colossus?.stage==='extract'))return 'orbit-boss'
 return ''
}
function extraBuffer(ctx,wanted){
 extraWanted=wanted
 if(!wanted)return null
 if(extraCache?.name===wanted)return extraCache.buffer
 if(extraLoading||extraMissing.has(wanted))return null
 extraCache=null
 extraLoading=wanted
 // Even on a rapid succession of scenes only one extra track is fetched or
 // decoded at a time; the short original theme remains the active fallback.
 const current=()=>extraWanted===wanted&&musicOn&&soundOn
 fetch('score/'+wanted+'.mp3')
  .then(r=>{if(!r.ok)throw Error('audio '+r.status);return r.arrayBuffer()})
  .then(data=>current()?ctx.decodeAudioData(data):null)
  .then(buffer=>{
   if(buffer&&current())extraCache={name:wanted,buffer}
  })
  .catch(()=>extraMissing.add(wanted))
  .finally(()=>{extraLoading=null})
 return null
}
export function scorePhase(s,utterance){
 if(s.ending)return 'end'
 if(utterance)return 'dialogue'
 const h=s.hive,m=s.mission,t=s.t
 if(h.stage==='flight')return calm
 if(h.stage==='lesson'||h.stage==='battle'&&h.marked||m?.phase==='boss')return fight
 if(!m&&t<18)return 'intro'
 const hit=t-(s.hitLog?.at??-Infinity),last=t-(s.lastStrike?.t??-Infinity)
 // Actual hits and incoming missile/strike warnings sustain tension for a few seconds.
 // Being on an orbital map (or in an early quarry sector) isn't itself a threat.
 if(hit>=0&&hit<5.5||last>=0&&last<5.5||s.warningAt>0&&s.warningAt>=t-4||s.strike&&s.strike.until>=t)return fight
 return calm
}
function drop(track){
 if(!track)return
 try{track.n.stop()}catch{}
 track.n.disconnect();track.g.disconnect()
}
function stopMusic(){
 drop(bgm);drop(retiring);bgm=retiring=null;cue='';extraWanted=''
}
function ramp(track,to,now,duration){
 const param=track.g.gain,e=track.env
 // Keep the instantaneous value even on WebViews without cancelAndHoldAtTime.
 const f=Math.max(0,Math.min(1,(now-e.t)/Math.max(.00001,e.d)))
 const from=e.a+(e.b-e.a)*f
 param.cancelScheduledValues(now);param.setValueAtTime(from,now);param.linearRampToValueAtTime(to,now+duration)
 track.env={a:from,b:to,t:now,d:duration}
}
function selectTrack(ctx,master,key,buffer,now){
 // No unbounded tail of old sources if a player crosses several states quickly.
 drop(retiring);retiring=bgm
 if(retiring){ramp(retiring,0,now,.45);retiring.n.stop(now+.46)}
 const track={key,n:ctx.createBufferSource(),g:ctx.createGain(),env:{a:0,b:0,t:now,d:0}}
 track.n.buffer=buffer;track.g.gain.value=0
 track.n.connect(track.g);track.g.connect(master)
 track.n.onended=()=>{
  track.n.disconnect();track.g.disconnect()
  if(retiring===track)retiring=null
  if(bgm===track)bgm=null
 }
 bgm=track;return track
}
function stopVoice(){if(voice)try{voice.stop()}catch{}voice=null;spoken=''}
export function hush(){waitingRoar=null;for(const src of playing){try{src.stop()}catch{}}playing.clear();stopMusic();stopVoice();engine(0);rainSound(0);toolsFX(0,0)}
// Warm only on entering the Colossus: all four together are about 2 MiB PCM.
async function warmColossus(s,ctx){
 if(warmedColossus||s.mission?.chapter!=='colossus-v1')return
 warmedColossus=true
 for(const name of colossusFX){
  try{
   const r=await fetch('fx/'+name+'.mp3')
   if(r.ok)buffers[name]=await ctx.decodeAudioData(await r.arrayBuffer())
  }catch{}
 }
}
export function mix(s){
 const {ctx,master}=mixer(),p=s.p
 if(!ctx||!soundOn)return
 void warmColossus(s,ctx)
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
 if(!musicOn)return
 const phase=scorePhase(s,utterance),fallback=phase==='dialogue'?calm:phase
 const preferred=extraTheme(s,phase),extra=extraBuffer(ctx,preferred),key=extra?preferred:fallback
 const bed=extra||(key==='end'||key==='intro'?buffers.ascent:buffers.iva)
 // If a recording arrives after its fallback has begun, allow the crossfade
 // even when the game phase itself has not changed.
 if(!bed||phase===cue&&(!bgm||bgm.key===key))return
 const now=ctx.currentTime,level=phase==='dialogue'?.31:phase==='end'?2.15:phase==='intro'?1.03:1.04
 if(bgm&&bgm.key===key){
  ramp(bgm,level,now,phase==='dialogue'?.14:.65);cue=phase;return
 }
 const loop=!!extra||key===calm||key===fight
 const offset=phase==='end'?19+s.ending:s.t,len=phase==='end'?33-s.ending:18-s.t
 if(!loop&&(len<.2||offset>=bed.duration)){stopMusic();cue=phase;return}
 const track=selectTrack(ctx,master,key,bed,now),n=track.n
 cue=phase;ramp(track,level,now,loop?.64:Math.min(.64,len*.4))
 if(loop){
  const lo=key===fight?24:0
  n.loop=true;n.loopStart=lo;n.loopEnd=extra?bed.duration:lo?53:22
  n.start(now,lo+Math.max(0,extra?s.t-(s.mission?.since??s.t):age)%(n.loopEnd-lo))
 }else{
  track.g.gain.setTargetAtTime(0,now+len*.94,.48)
  n.start(now,offset,len)
 }
}
