import {start,scene,step,objectives,checkpoint,distance,randomFor} from './dist/flight.mjs'
export function fly(save,strategy='orbit'){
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
   step(s,motion);motion.boost=false;motion.pulse=false;s.events.length=0
   stats.hp=Math.min(stats.hp,p.hp);stats.shield=Math.min(stats.shield,p.shield)
 }
 return {s,stats}
}
if(process.argv[1]?.endsWith('simulate.mjs'))for(let hard of [false,true])for(let strategy of ["orbit"])for(let route of ['jam','rescue'])for(let kit=0;kit<3;kit++){
 let totals=[0,0,0],time=[0,0,0],hp=[0,0,0],run=12,k=0
 for(let seed=1;seed<=run;seed++){
   let save=start(seed,hard)
   for(let i=0;i<3;i++){
     let {s,stats}=fly(save,strategy)
     if(s.mode==='lost'||s.mode==='play')break
     totals[i]++;time[i]+=s.t;hp[i]+=stats.hp
     if(i===2)k+=s.kills;else save=checkpoint(s,route,i===1?kit:undefined)
   }
 }
 console.log(hard,strategy,route,kit,totals,time.map((t,i)=>totals[i]?Math.round(t/totals[i]):null),hp.map((t,i)=>totals[i]?Math.round(t/totals[i]):null),totals[2]?Math.round(k/totals[2]):null)
}
