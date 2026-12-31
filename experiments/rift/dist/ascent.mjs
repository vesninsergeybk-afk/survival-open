import {newOrbitSave,newChapterSave} from './orbit-profile.mjs'
import {start,checkpoint} from './flight.mjs'
// The orbital campaign has three independent trees and a single tier-III
// slot. Carry the other systems as passive modifiers through sector saves.
export function orbitSave(s){
 const m=s.mods.map(a=>a.length),ranks=[m[1],m[0],m[2]].map(n=>Math.min(2,n))
 // Leave the orbital mastery slot for the pilot even if all ground
 // systems are complete. Ground masteries still give passive bonuses.
 const transfer={
  cut:m[1]===3,comet:m[0]===3,turret:m[2]===3,
  hull:s.maxHp,shield:Math.max(45,s.maxShield),rail:m[4]*4,siege:m[5]*5,
  swarm:m[6]*.4,rack:m[7]*4,dash:s.mods[3].includes(2),rescue:s.survivors||0
 }
 const a={...start(731),land:true,campaign:true,stage:-1,p:s.p,kills:s.kills,
  points:s.kills*40+transfer.rescue*200,ore:Math.min(16,s.ore+transfer.rescue*2),
  mined:0,time:s.t,seams:0,mod:-1,seedPod:true,comet:true,ranks,xp:0,transfer}
 return checkpoint(a)
}
export function unifiedOrbitSave(s){return newOrbitSave(s,orbitSave(s))}
export function chapterOrbitSave(s){return newChapterSave(s,orbitSave(s))}
export function equipmentNote(a){
 const m=a?.transfer
 if(!m)return ''
 const list=['Корпус '+m.hull,'щит '+m.shield]
 if(m.cut)list.push('скорость добычи +20%')
 if(m.comet)list.push('урон «Кометы» +10%')
 if(m.turret)list.push('урон турелей +12%')
 if(m.rail)list.push('заряд рельсы быстрее на '+m.rail+'%')
 if(m.siege)list.push('урон рельсы +'+m.siege+'%')
 if(m.rack)list.push('темп автопушки +'+m.rack+'%')
 if(a.profile?.unlocked?.gift)list.push('активный Рой')
 if(m.swarm)list.push('заряд импульса +'+m.swarm.toFixed(1).replace('.',',')+'/с')
 if(m.dash)list.push('рывок быстрее на 15%')
 return list.join(' · ')
}
