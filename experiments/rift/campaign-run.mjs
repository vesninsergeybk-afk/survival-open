import {start,scene,step,checkpoint,distance} from './dist/flight.mjs'
import {launchData,learn} from './dist/front.mjs'
import {fly} from './simulate.mjs'
export function ascend(seed,hard=false,east=false,smart=true,record=null){
 const s=scene(launchData(start(seed,hard)))
 const path=east?[[131,220],[138,-215],[529,-247],[84,-257],[-22,-580]]:[[-189,314],[-537,217],[-545,-118],[-423,-266],[-18,-550]]
 let i=0
 for(let f=0;f<60*58&&s.mode==='play';f++){
   const p=s.p
   let input={}
   if(!s.seedPod||s.grab)input.mine=true
   else {
    if(s.xp)learn(s,s.comet?1:0)
    if(i===2&&s.comet)i++
    if(i>=path.length-1&&s.siege!==undefined&&!s.exit){
     const u=s.t*(east?1.09:-.9)
     path[i]=[-22+135*Math.cos(u),-618+133*Math.sin(u)]
    }else if(s.exit)path[i]=[-22,-618]
    let [x,y]=path[i],d=Math.hypot(x-p.x,y-p.y)
    input.x=(x-p.x)/Math.max(51,d);input.y=(y-p.y)/Math.max(51,d)
    if(d<48&&i!==2&&i<path.length-1)i++
    if(s.cyst&&!s.cyst.dead)input.mine=true
    if(smart){
      input.pulse=s.ships.some(a=>distance(a,p)<205)
      input.turret=!s.towerCd&&(i===2||s.siege!==undefined)
    }
   }
   step(s,input);record?.(s,f,input)
   s.events.length=0
 }
 return s
}
if(process.argv[1]?.endsWith('/campaign-run.mjs'))for(const east of [false,true])for(const hard of [false,true])for(const smart of [false,true]){
 let report=[]
 for(let seed=1;seed<=(smart&&!hard?6:2);seed++){
  const s=ascend(seed,hard,east,smart)
  let row=[seed,s.mode,s.t.toFixed(1),s.p.hp,s.kills,Math.round(s.p.x),Math.round(s.p.y)]
  if(s.mode==='ascent'&&smart){
   let a=fly(checkpoint(s),'orbit',0,1).s
   row.push(a.mode,a.p.hp)
   if(a.mode==='route'){
    let route=a.seams>=2?'ghost':east?'rescue':'jam'
    let b=fly(checkpoint(a,route)).s;row.push(route,b.mode,b.p.hp)
    if(b.mode==='kit'){let c=fly(checkpoint(b,route,seed%3)).s;row.push(c.mode,c.p.hp)}
   }
  }
  report.push(row)
 }
 console.log(east,hard,smart,JSON.stringify(report))
}
