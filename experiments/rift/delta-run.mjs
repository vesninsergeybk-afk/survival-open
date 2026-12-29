import {create,step,target,rockAt,dist,context,count,buy,pad,zones,task} from './dist/delta.mjs'
import {peaks} from './dist/atlas.mjs'
export function fly(seed=12,order=[0,1,2],frame=()=>{},manual=true){
 let s=create(seed),last='',i={},prev=-1
 for(let f=0;f<60*450&&s.mode==='play';f++){
  if(s.armed){
   if(prev!==count(s)){prev=count(s);s.way=order[prev]??0}
   for(let [b,k] of [[0,0],[0,1],[3,0],[0,3],[2,0],[2,1],[1,0],[3,1],[4,0],[1,1],[1,3],[2,3]])if(buy(s,b,k))break
  }
  const p=s.p,t=target(s),d=dist(p,t),a=context(s)
  const blocked=s.armed&&s.carrying<0&&count(s)<3&&!s.cells[s.way].free
  let ang=Math.atan2(t.y-p.y,t.x-p.x),wantHigh=s.fixed&&d>740
  if(s.beast&&dist(s.beast,p)<485&&d>125)wantHigh=true
  if(s.beast&&dist(s.beast,p)<160&&d<=125)wantHigh=false
  if(blocked&&d<325&&!(s.way===2&&!s.scan))ang+=1.38+Math.min(.83,(292-d)/169)
  const high=wantHigh!==s.high&&!s.grip
  for(const [x,y,r,h] of peaks){
   if(h<(s.high?141:50))continue
   const D=Math.hypot(x-p.x,y-p.y),u=Math.atan2(y-p.y,x-p.x),v=Math.atan2(Math.sin(ang-u),Math.cos(ang-u))
   if(D>r+145||Math.abs(v)>1.43)continue
   const b=Math.asin(Math.min(1,(r*.88+57)/D))
   if(Math.abs(v)<b)ang=u+(v>=0?1:-1)*(b+.12)
  }
  const use=a&&a.key!=='mine'&&a.key!=='find'&&!(a.key==='dock'&&s.fixed)
  const hold=use&&a.key!=='cut'||d<61&&(!blocked||s.way===2&&!s.scan)
  i={x:hold?0:Math.cos(ang),y:hold?0:Math.sin(ang),height:high,cover:!!s.evac?.open&&s.evac.age>1.8,fire:manual,use:!!use,
    pulse:s.armed&&s.ships.some(o=>dist(o,p)<151),tower:s.armed&&blocked&&d<400&&!s.high}
  let l=task(s).split(' · ')[0]+s.way
  if(l!==last||f%900===0){frame(s,f,i,true);last=l}
  step(s,i);frame(s,f,i,false);s.events.length=0
 }
 return s
}
if(process.argv[1]?.endsWith('/delta-run.mjs')){
 const s=fly(+process.argv[2]||12,(process.argv[3]||'012').split('').map(Number),(s,f,i,log)=>{
 if(log)console.log(f/60|0,s.way,Math.round(s.p.x),Math.round(s.p.y),Math.round(s.p.hp),s.kills,s.birdKills,task(s))})
 console.log(s.mode,s.t,s.p.hp,s.manual)
}
