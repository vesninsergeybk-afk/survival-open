import {chapterStart,validChapter} from './chapter.mjs'
// A distinct save contract for the experimental campaign. No guessing a
// profile from an older orbital save, which only knew aggregate modifiers.
export const profileVersion=1
export const profileSlot='unifiedOrbitV1'
export const chapterSlot='chapterOrbitV1'
export const chapterSlotV2='chapterOrbitV2'
export function groundProfile(s){
 const mods=s.mods.map(a=>[...a])
 if(mods.length!==8)throw Error('profile branches')
 return {
  version:profileVersion,origin:{seed:s.seed,time:s.t,kills:s.kills},
  mods,hull:s.maxHp,shield:s.maxShield,oreAtAscent:s.ore,insight:s.insight,
  training:structuredClone(s.training??{combat:0,mining:0,paid:{},rank:0}),
  unlocked:{gift:!!s.hive?.gift,won:!!s.hive?.won,eaten:s.hive?.eaten||0,memory:s.hive?.memory||null,siege:!!s.siegeUnlocked,spent:!!s.spent},
  found:[...s.found],delivered:[...s.delivered],weapon:s.weapon,rack:!!s.rack,
  survivors:s.survivors||0,swarmCooldown:s.hive?.left>0?24:Math.max(0,Math.min(24,s.hive?.cool||0))
 }
}
const num=n=>Number.isFinite(n)&&n>=0
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const bool=b=>typeof b==='boolean'
const branch=a=>Array.isArray(a)&&a.length<=3&&(!a.length||a[0]===0)&&
 (a.length<2||[1,2].includes(a[1]))&&(a.length<3||a[2]===3)
const choiceList=(a,max)=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(k=>int(k,0,max))
const training=t=>t&&num(t.combat)&&num(t.mining)&&int(t.rank,0,3)&&t.paid&&
 typeof t.paid==='object'&&!Array.isArray(t.paid)&&Object.entries(t.paid).every(([k,v])=>/^[0-7]-[0-3]$/.test(k)&&v&&num(v.ore)&&num(v.xp))
export function validProfile(p){
 const u=p?.unlocked
 return !!(p?.version===profileVersion&&Array.isArray(p.mods)&&p.mods.length===8&&
 p.mods.every(branch)&&p.origin&&num(p.origin.seed)&&num(p.origin.time)&&num(p.origin.kills)&&
 num(p.hull)&&p.hull>0&&num(p.shield)&&num(p.oreAtAscent)&&num(p.insight)&&training(p.training)&&
 u&&bool(u.gift)&&bool(u.won)&&num(u.eaten)&&[null,'hunt','shelter'].includes(u.memory)&&bool(u.siege)&&bool(u.spent)&&
 choiceList(p.found,3)&&Array.isArray(p.delivered)&&p.delivered.length===3&&p.delivered.every(bool)&&
 ['rail','missile'].includes(p.weapon)&&bool(p.rack)&&num(p.survivors)&&num(p.swarmCooldown)&&p.swarmCooldown<=24)
}
export function validOrbitSave(s){
 const m=s?.transfer
 return !!(validProfile(s?.profile)&&validChapter(s)&&s.campaign===true&&int(s.stage,0,2)&&num(s.seed)&&bool(s.hard)&&
 int(s.core,-1,3)&&int(s.captures,0,2)&&['','rescue','jam','ghost'].includes(s.route)&&int(s.kit,-1,2)&&
 ['kills','points','ore','time','retries','mined','seams','entryOre'].every(k=>num(s[k]))&&
 num(s.hull)&&s.hull>0&&int(s.mod,-1,2)&&int(s.xp,0,7)&&Array.isArray(s.ranks)&&s.ranks.length===3&&
 s.ranks.every(n=>int(n,0,3))&&s.ranks.filter(n=>n===3).length<=1&&s.ranks.reduce((a,n)=>a+n,0)<=7&&
 bool(s.comet)&&bool(s.seedPod)&&m&&m.swarm===0&&m.hull===s.profile.hull&&m.shield===Math.max(45,s.profile.shield)&&
 s.hull<=m.hull&&['rail','siege','rack','rescue'].every(k=>num(m[k]))&&['cut','comet','turret','dash'].every(k=>bool(m[k])))
}
export function newOrbitSave(s,legacySave){
 const profile=groundProfile(s)
 const save={...legacySave,profile,transfer:{...legacySave.transfer,swarm:0}}
 if(!validOrbitSave(save))throw Error('invalid orbit save')
 return save
}

export function newChapterSave(s,legacySave){
 const save={...newOrbitSave(s,legacySave),chapter:chapterStart()}
 if(!validOrbitSave(save))throw Error('invalid chapter save')
 return save
}
