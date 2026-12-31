import {nano,startForm,enterForm,closeForm,feed,field,reformBonus} from './swarm.mjs'
import {validProfile} from './orbit-profile.mjs'
const {min,max,hypot}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
export function initOrbitSwarm(s){
 if(!validProfile(s.profile))return
 s.p.z=43
 s.hive={gift:s.profile.unlocked.gift,left:0,cool:s.profile.swarmCooldown,duration:15,mass:0,
  eaten:s.profile.unlocked.eaten,memory:s.profile.unlocked.memory,trace:[],feast:null,screen:false}
 // An imported build gets the actual form, never the older passive for its nodes.
 s.transfer={...s.transfer,swarm:0}
}
export function carriedProfile(s){
 if(!validProfile(s.profile))return {}
 return {profile:{...s.profile,swarmCooldown:s.hive?.left>0?24:Math.max(0,Math.min(24,s.hive?.cool||0)),unlocked:{...s.profile.unlocked,eaten:s.hive?.eaten??s.profile.unlocked.eaten}}}
}
export function updateOrbitSwarm(s,i,dt,api){
 const h=s.hive
 if(!h?.gift)return i
 const p=s.p,t=s.t,mods=s.profile.mods[6]
 h.cool=max(0,h.cool-dt)
 const eligible=a=>a.hp>0&&!(a.type==='boss'&&s.shielded)
 const fold=()=>{
  api.effect(s,'pulse',p,'#52ffed',12);closeForm(h,p,t)
  if(mods.includes(3)){
   const bonus=reformBonus(s)
   p.hp=min(s.maxHp,p.hp+h.mass)
   for(const a of s.ships.slice())if(eligible(a)&&dist(p,a)<bonus.radius)api.hit(s,a,bonus.damage)
   for(const a of s.shots)if(!a.friendly&&dist(p,a)<bonus.radius)a.life=0
  }
  api.effect(s,'heal',p,'#79efff',8)
 }
 const note=label=>api.effect(s,'note',p,'#79efff',1,label)
 if(i.swarm){
  if(nano(h)){fold();return i}
  if(h.cool>0)note('Рой собирается · '+Math.ceil(h.cool)+' с')
  else if(s.caravan?.caught)note('Сначала верните маяк в створ')
  else if(s.exit&&dist(p,s.exit)<80)note('Сначала завершите переход')
  else{
   startForm(h,t,mods);enterForm(h,t)
   // No ground-specific scripts or grab targets survive the transformation.
   s.grab=false;if(s.beast?.prey===p){s.beast.prey=null;s.beast.hold=0;s.beast.wind=0;s.beast.rest=.63;s.beast.cut=0;s.beast.cutting=false}
   s.scope=null;s.volts=0;s.cutter=null;s.drill=null;p.dash=0;p.inv=.84
   api.effect(s,'pulse',p,'#52ffed',8)
  }
 }
 if(!nano(h))return i
 if((h.left-=dt)<=0){fold();return i}
 const {range,bite}=field(s,i,dt,mods)
 if(h.screen)for(const a of s.shots)if(!a.friendly&&a.life>0&&dist(p,a)<=range){
  a.life=0;api.effect(s,'parry',a,'#52ffed',3)
 }
 // Fixed mission shields remain authoritative; hit() also protects the boss.
 let target=null,d=range
 for(const a of s.ships)if(eligible(a)){const q=dist(p,a);if(q<d){d=q;target=a}}
 if(s.beast?.hp>0&&dist(p,s.beast)<range+49)target=s.beast
 if(target){
  h.feast={x:target.x,y:target.y,z:p.z,r:target.r||83}
  if(target===s.beast){
   target.hp-=bite;target.flash=.08;target.rest=.63
   if(target.hp<=0)feed(s,14)
  }else{
   if(mods.includes(2))target.stun=max(target.stun||0,.22)
   api.hit(s,target,bite)
   if(target.hp<=0)feed(s,4)
  }
 }
 return {...i,boost:false,pulse:false,turret:false,height:false,fire:false,tap:false,mine:false}
}
