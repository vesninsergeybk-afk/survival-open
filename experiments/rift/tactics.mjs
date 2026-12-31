import {intercept,step} from './dist/delta.mjs'
for(let mode of ['idle','move','defend','turret']){
 let alive=0,flares=0,hp=0,kills=0
 for(let j=0;j<8;j++){
  const s=intercept()
  for(let f=0;f<720&&s.mode==='play';f++){
   let u=j*Math.PI/4+f*.004
   const defence=mode==='defend'||mode==='turret'
   let incoming=s.missiles.find(m=>m.enemy&&!m.miss&&Math.hypot(m.x-s.p.x,m.y-s.p.y)<155)
   step(s,mode==='idle'?{}:{x:Math.cos(u),y:Math.sin(u),fire:true,pulse:defence&&!!incoming,tower:mode==='turret'&&f%100===0})
   s.events.length=0
  }
  alive+=s.mode==='play';flares+=!!s.p.flareAt;hp+=Math.max(0,s.p.hp);kills+=s.crossing.kills
 }
 console.log({mode,alive,flares,hp:hp/8,kills})
}
