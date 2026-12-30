import {create,step,target,rockAt,dist,context,count,buy,pad,zones,task} from './dist/delta.mjs'
import {iva,rings,perch} from './dist/wings.mjs'
import {shore,peaks} from './dist/atlas.mjs'
export function fly(seed=12,order=[0,1,2],frame=()=>{},manual=true,secret=''){
 let s=create(seed),last='',i={},prev=-1
 for(let f=0;f<60*450&&s.mode==='play';f++){
  if(s.armed){
   if(prev!==count(s)){if(secret)s.seekKit=false;prev=count(s);s.way=order[prev]??0}
   for(let [b,k] of [[0,0],[3,0],[0,1],[0,3],[2,0],[2,1],[1,0],[3,1],[4,0],[1,1],[1,3],[2,3]])if(buy(s,b,k))break
  }
  const p=s.p,t=target(s),d=dist(p,t),a=context(s)
  const blocked=!s.seekKit&&s.armed&&s.carrying<0&&count(s)<3&&!s.cells[s.way].free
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
  const use=a&&(a.key!=='mine'||s.seekKit)&&a.key!=='find'&&!(a.key==='dock'&&s.fixed)
  const hold=use&&a.key!=='cut'||d<61&&(!blocked||s.way===2&&!s.scan)
  i={x:hold?0:Math.cos(ang),y:hold?0:Math.sin(ang),height:high,cover:!!s.evac?.open&&s.evac.age>1.8,fire:manual,use:!!use,
    pulse:s.armed&&s.ships.some(o=>dist(o,p)<151),tower:s.armed&&blocked&&d<400&&!s.high}
  if(manual&&s.siegeUnlocked&&blocked&&s.way===0&&shore(p.x,p.y)>14&&!rockAt(p.x,p.y,43)&&d<1080&&d>700&&(!secret||s.hive.won)&&!s.grip&&(!s.hive.kick||s.t-s.hive.kick>8||s.hive.rig)){
   if(!s.hive.rig||s.t-s.hive.at<3.36)i={siege:!s.hive.rig,point:{x:t.x,y:t.y}}
   else i.siege=true
  }
  if(manual&&s.fixed&&s.missiles.some(m=>m.enemy&&!m.miss&&dist(m,p)<185)&&!s.hive.rig)i.dash=true
  if(secret&&s.armed&&!s.hive.won){
    const h=s.hive
    const go=(o,r=68)=>{const a=Math.atan2(o.y-p.y,o.x-p.x),k=dist(o,p)>r?1:0;return {x:k*Math.cos(a),y:k*Math.sin(a)}}
    if(h.stage==='quiet')i={...go(iva,144),fire:true,use:a?.key==='iva',height:(dist(p,iva)>440)!==s.high}
    if(h.stage==='meet')i={decision:s.t-h.since>12?'enter':null}
    if(h.stage==='flight'){
     const gate=rings[h.rings]
     i={...go(gate),height:s.high!==(gate.z===134||!gate.z&&secret==='hunt')}
    }
    if(h.stage==='lesson'){
     i=dist(p,perch)>138?go(perch):{siege:!h.rig,fire:true}
    }
    if(h.stage==='gift')i={}
    if(h.stage==='battle'){
     const o=h.nest
     if(!o)i={...go(iva,240)}
     else if(o.open)i={...go(o,41),swarm:!h.left&&h.cool<=0,fire:dist(o,p)<112}
     else if(dist(p,o)>1170)i=go(o)
     else i=h.left?{swarm:true}:{siege:!h.rig,fire:true}
    }
  }
  // A test pilot must choose its own impact point. No target ID is
  // passed to the game. Aim a little ahead of moving contacts.
  const h=s.hive
  if(!i.point&&manual&&s.armed&&!h.left&&(h.rig||s.t>=s.nextComet)){
   const siege=h.rig||i.siege
   const range=siege?1220:s.mods[0].includes(0)?700:555
   const choices=(siege?h.stage==='lesson'?h.fly:h.nest?[h.nest]:[]:s.ships)
     .filter(a=>!a.roost&&a.hp>0&&dist(a,p)<range)
   const priority=a=>(a.type==='core'&&s.ships.some(b=>b.relay&&b.hp>0)?1500:0)+dist(a,p)-(a.relay?210:a.type==='carrier'?395:0)
   const enemy=choices.sort((a,b)=>priority(a)-priority(b))[0]
   if(enemy){
    const time=siege?.54:.17+dist(enemy,p)/1680
    i.point={x:enemy.x+time*(enemy.vx||0),y:enemy.y+time*(enemy.vy||0)}
   }
  }
  let l=task(s).split(' · ')[0]+s.way
  if(l!==last||f%900===0){frame(s,f,i,true);last=l}
  step(s,i);frame(s,f,i,false);s.events.length=0
 }
 return s
}
if(process.argv[1]?.endsWith('/delta-run.mjs')){
 const s=fly(+process.argv[2]||12,(process.argv[3]||'012').split('').map(Number),(s,f,i,log)=>{
 if(log)console.log(f/60|0,s.way,Math.round(s.p.x),Math.round(s.p.y),Math.round(s.p.hp),s.kills,s.birdKills,task(s))},true,process.argv[4])
 console.log(s.mode,s.t,s.p.hp,s.manual)
}
