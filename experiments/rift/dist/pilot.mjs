const clamp=x=>Math.min(1,Math.max(-1,x))
export function axes(beta,gamma,angle){
 const u=angle*Math.PI/180
 const rad=Math.PI/180,x=Math.cos(beta*rad)*Math.sin(gamma*rad),y=Math.sin(beta*rad)
 return [Math.asin(y*Math.sin(u)+x*Math.cos(u))/rad,Math.asin(y*Math.cos(u)-x*Math.sin(u))/rad]
}
export function tilt(sample,zero){
 return sample.map((x,j)=>{
  const d=(x-zero[j]+540)%360-180
  return Math.sign(d)*clamp(Math.max(0,Math.abs(d)-3)/16)
 })
}
export function steer(p,x,y){
 const thrust=-clamp(y),u=p.dir+.29*clamp(x)
 return {turn:clamp(x),x:thrust*Math.cos(u),y:thrust*Math.sin(u),reverse:thrust<0}
}
export function repairCost(s){
 if(!s.fixed||s.p.hp<=0||s.p.hp>=s.maxHp||s.grip||s.ending||s.entryScene||s.hive.rig||s.hive.left>0||['flight','lesson','gift','meet'].includes(s.hive.stage)||s.mode!=='play'||s.t-s.lastHit<6)return 0
 return Math.min(3,Math.ceil((s.maxHp-s.p.hp)/10),s.ore)
}
export function patchHull(s){
 const n=repairCost(s)
 if(!n)return false
 s.ore-=n;s.p.hp=Math.min(s.maxHp,s.p.hp+n*10);s.saveId++
 return true
}
export function corrosion(s,dt,shore,hurt,fx){
 const p=s.p,h=s.hive,t=s.t
 if(h.stage==='battle'&&h.nest&&!h.nest.open&&Math.hypot(p.x-h.nest.x,p.y-h.nest.y)<700&&!s.acid&&t>=(s.spitAt||0)){
  s.acid={x:p.x+p.vx*.48,y:p.y+p.vy*.48,land:t+2.2,end:t+8}
  s.spitAt=t+11
 }
 const a=s.acid
 if(a&&t>=a.land&&!a.hit){
  a.hit=true;a.water=shore(a.x,a.y)<0
  fx(s,a.water?'ripple':'nova',{...a,z:0},'#b3ff54',0)
  if(a.water)a.end=t+.65
 }
 if(a&&t>=a.end)s.acid=null
 const wet=shore(p.x,p.y)<0&&p.z<65
 if(wet)s.coat=0
 else if(a?.hit&&!a.water&&t<a.end&&p.z<65&&Math.hypot(p.x-a.x,p.y-a.y)<105)s.coat=3
 if(s.coat>0){
  s.coat=Math.max(0,s.coat-dt*(1+s.rain))
  if(t>=(s.burnAt||0)){hurt(s,4,{cause:'acid'});s.burnAt=t+.8}
 }
}
export function uplink(s){
 return s.armed&&s.found.includes(1)&&s.ore>=4&&!s.orbital&&!(s.linkAt>s.t)&&!s.hive.rig&&!s.hive.left&&!s.grip&&!s.entryScene&&!s.ending&&s.mode==='play'&&!['meet','flight','gift','lesson'].includes(s.hive.stage)
}
export function designate(s,q){
 if(!q||!uplink(s)||!(Math.hypot(s.p.x-q.x,s.p.y-q.y)<=1100))return false
 s.orbital={x:q.x,y:q.y,z:43,until:s.t+2.6,beam:true}
 s.linkAt=s.t+55;s.ore-=4;return true
}
export function firefront(s,shore,hurt){
 if((s.fireCheck||0)>s.t)return
 s.fireCheck=s.t+.25
 for(const a of s.scars.slice(-32)){
  if(!a.burn)continue
  const age=s.t-a.t
  if(age<1||age>=(a.burn===2?17:9))continue
  if(s.rain>.7&&age>4){a.burn=0;continue}
  if(s.p.z<65&&Math.hypot(s.p.x-a.x,s.p.y-a.y)<a.r*.52&&s.t>=(s.heatAt||0)){
   hurt(s,3,{cause:'fire'});s.heatAt=s.t+1
  }
  if(a.burn!==2||a.spread||age<3||s.rain>.32)continue
  a.spread=true
  const x=a.x+a.r*.87,y=a.y+Math.sin(a.x)*a.r*.38
  if(shore(x,y)>15&&!s.scars.some(b=>b!==a&&b.burn&&s.t-b.t<9&&Math.hypot(x-b.x,y-b.y)<60)){
   s.scars.push({x,y,t:s.t,r:51,burn:1})
   if(s.scars.length>105)s.scars.shift()
  }
 }
}
