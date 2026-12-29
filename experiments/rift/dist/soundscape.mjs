import {mixer,unlock,engine,toolsFX,rainSound,audio,sfx} from './sfx.mjs'
let voice,spoken='',buffers={},started=false,bgm,cue='',musicOn=true
const samples={shot:'shot',enemy:'laser',rail:'laser',comet:'comet',dock:'dock',cough:'metal',radio:'alert',hurt:'metal',boom:'blast',alert:'alert',cannon:'cannon',lift:'lift',shield:'shield',gate:'shield',parry:'metal',dash:'comet',nova:'cannon'}
const last={}
export function startSound(enabled,music){
 unlock();audio(enabled);musicOn=music
 const {ctx}=mixer()
 if(!ctx||started)return
 started=true
 for(const name of new Set([...Object.values(samples),'ascent','iva','iva1','iva2','iva3'])){
  const src=['ascent','iva'].includes(name)?'score/'+name+'.mp3':'fx/'+name+'.mp3'
  fetch(src).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>buffers[name]=b).catch(()=>{})
 }
}
export function event(e,s){
 const {ctx,master}=mixer(),name=samples[e.type],b=buffers[name]
 if(!ctx)return
 if(!b){sfx(e.type);return}
 const t=ctx.currentTime
 if((last[name]??-2)>t)return
 const x=e.x-s.p.x,y=e.y-s.p.y,d=Math.hypot(x,y)
 if(!s.ending&&d>1350)return
 last[name]=t+({metal:.31,alert:.77,shot:.13,cannon:.37,blast:.135}[name]||.1)
 const n=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner?.()
 n.buffer=b;n.playbackRate.value=({cough:.46,radio:1.75,enemy:1.27,rail:.59,cannon:.71,comet:.85,dash:1.36,alert:.87}[e.type]||1)*(.965+.07*Math.random())
 g.gain.value=({cough:.34,shot:.46,enemy:.66,radio:.62,rail:1.43,alert:1.25,comet:1.58,cannon:1.52}[e.type]||1.05)*Math.max(.22,1-d/1250)
 n.connect(g)
 if(pan){pan.pan.value=Math.max(-.8,Math.min(.8,x/670));g.connect(pan);pan.connect(master)}else g.connect(master)
 n.start()
 if(['boom','rail','nova','hurt'].includes(e.type))sfx(e.type)
}
function stopMusic(){
 if(bgm){try{bgm.stop()}catch{}bgm=null}
 cue=''
}
function stopVoice(){if(voice)try{voice.stop()}catch{}voice=null;spoken=''}
export function hush(){stopMusic();stopVoice();engine(0);rainSound(0);toolsFX(0,0)}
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
 toolsFX(h.left?.34+.12*Math.sin(s.t*9):s.drill?.7:0,0);rainSound(utterance||stage==='flight'||stage==='lesson'?0:s.rain)
 const phase=s.ending?'end':utterance?'dialogue':stage==='lesson'||stage==='battle'&&h.marked?'war':stage==='flight'?'memory':s.t<18?'intro':''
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
