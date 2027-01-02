// Ship form shared by Delta and orbit. World-specific targets and consequences
// belong to the caller, not to the form or its rendering.
const {min,max}=Math
export const nano=h=>h?.left>0
export function swarmDuration(mods){return 15+(mods.includes(0)?6:0)+(mods.includes(3)?4:0)}
export function startForm(h,t,mods){
 h.left=swarmDuration(mods)
}
export function enterForm(h,t){
 h.surge=null;h.duration=h.left;h.born=t;h.mass=0;h.rig=false;h.stand=0;h.trace=[]
}
export function closeForm(h,p,t){
 h.left=0;h.surge=null;h.fold=t;h.cool=Math.max(9,16-h.mass*.13);h.feast=null
 p.inv=max(p.inv,.94)
}
export function feed(s,n){
 const h=s.hive
 h.mass=min(55,h.mass+n*(h.memory==='hunt'?1.65:1));h.eaten+=n
 if(h.memory==='shelter')s.p.shield=min(s.maxShield,s.p.shield+n*2.1)
}
export function field(s,i,dt,mods){
 const h=s.hive,p=s.p,t=s.t
 if((h.trace.at(-1)?.t??-10)<t-.04){
  h.trace.push({x:p.x,y:p.y,z:p.z,t})
  if(h.trace.length>34)h.trace.shift()
 }
 h.squeeze=!!i.fire;h.feast=null;h.screen=mods.includes(1)&&h.mass>=3
 const range=(h.surge?228:i.fire?129:168)+min(h.mass*1.35,69)+(mods.includes(2)?42:0)
 const bite=(h.surge?288:i.fire?226:124)*(1+h.mass*.036)*(mods.includes(2)?1.55:1)*dt
 return {range,bite}
}
export const reformBonus=(s)=>({radius:159+s.hive.mass*2,damage:53+s.hive.mass*2})
