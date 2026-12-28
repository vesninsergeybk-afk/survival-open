import {mineral} from './dist/systems.mjs'
import {start,scene,step,objectives,checkpoint,distance,randomFor} from './dist/flight.mjs'
export function fly(save,strategy='orbit',core=-1,mod=-1){
 const s=scene(save),rand=randomFor(save.seed+143)
 let dir=1,change=3,next=0,motion={},stats={hp:100,shield:45}
 for(let frame=0;frame<60*110&&s.mode==='play';frame++){
   let p=s.p
   if(frame%10===0){
     let o=objectives(s).sort((a,b)=>distance(a,p)-distance(b,p))[0]
     const a=Math.atan2(o.y-p.y,o.x-p.x),d=distance(p,o)
     if(s.t>change){dir*=-1;change=s.t+1+rand()*3}
     let ram=s.kit===2&&!s.exit
     let close=s.exit?0:s.ark?105:s.kit===0?102:ram?142:182
     let m=a+(strategy==='orbit'&&!s.exit?dir*Math.max(0,Math.min(2.4,1.56+(close-d)/80)):0)
     if(ram&&p.cd<.02&&d<228)m=a
     motion={x:Math.cos(m),y:Math.sin(m),boost:strategy==='orbit'&&(ram?!p.cd&&d<228:s.t>next&&d>220),pulse:strategy==='orbit'&&s.ships.some(e=>distance(p,e)<245)}
     if(motion.boost)next=s.t+2.7
     if(strategy==='idle')motion={}
   }
   let command=motion
   if(mod>=0&&s.stage===0&&s.seams<2&&s.t<16){
    const target=mineral(s),o=s.rocks.filter(r=>r.gold).sort((a,b)=>distance(a,p)-distance(b,p))[0]
    const a=o?Math.atan2(o.y-p.y,o.x-p.x):0
    if(target?.gold)command={mine:true,pulse:s.alert>0}
    else if(o)command={x:Math.cos(a),y:Math.sin(a)}
   }
   step(s,command);motion.boost=false;motion.pulse=false;s.events.length=0
   if(mod>=0&&s.mined>=4&&s.mod<0)s.mod=mod
   if(core>=0&&s.stage===0&&s.core<0&&s.mode==='play'&&s.ships.filter(a=>a.type==='node').length<2){
     s.core=core;s.p.inv=Math.max(s.p.inv,1.3)
     if(core===1||core===3)s.p.charge=100
     if(core===2)s.p.cd=0
   }
   stats.hp=Math.min(stats.hp,p.hp);stats.shield=Math.min(stats.shield,p.shield)
 }
 return {s,stats}
}
if(process.argv[1]?.endsWith('simulate.mjs'))for(let hard of [false,true])for(let strategy of ["orbit"])for(let core of [0,1,2,3])for(let route of ['jam','rescue'])for(let kit=0;kit<3;kit++){
 let totals=[0,0,0],time=[0,0,0],hp=[0,0,0],run=6,k=0
 for(let seed=1;seed<=run;seed++){
   let save=start(seed,hard)
   for(let i=0;i<3;i++){
     let {s,stats}=fly(save,strategy,core)
     if(s.mode==='lost'||s.mode==='play')break
     totals[i]++;time[i]+=s.t;hp[i]+=stats.hp
     if(i===2)k+=s.kills;else save=checkpoint(s,route,i===1?kit:undefined)
   }
 }
 console.log(JSON.stringify({hard,strategy,core,route,kit,totals,time:time.map((t,i)=>totals[i]?Math.round(t/totals[i]):null),hp:hp.map((t,i)=>totals[i]?Math.round(t/totals[i]):null),kills:totals[2]?Math.round(k/totals[2]):null}))
}
