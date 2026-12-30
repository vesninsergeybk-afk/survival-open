// Fixed 20 s encounter, no aim assistance beyond normal in-game controls.
// Rotate the initial heading at 30-degree intervals. A delayed reaction to
// an inbound costs 15 ticks; the pilot does not read future enemy positions.
const mod=await import(process.argv[2]||'./dist/delta.mjs')
const span=12
for(const flight of ['rangeFlight','intercept']){
 if(!mod[flight])continue
 for(const mode of ['circle','pulse','fight','turrets']){
  let alive=0,parry=0,total=0,kills=0,hull=[],first=[],bait=0
  for(let n=0;n<span;n++){
   const s=mod[flight](),launch=new Set(),decoy=new Set()
   const offset=n*Math.PI*2/span
   let react=Infinity
   for(let j=0;j<20*60&&s.mode==='play';j++){
    const u=j/60*.92+offset
    const incoming=s.missiles.some(m=>m.enemy&&!m.bait&&!m.miss&&Math.hypot(s.p.x-m.x,s.p.y-m.y)<=470)
    if(incoming&&s.t>=s.pulseAt&&!Number.isFinite(react))react=j+15
    const pulse=mode!=='circle'&&j===react
    if(pulse)react=Infinity
    mod.step(s,{x:-.68*Math.sin(u),y:-.68*Math.cos(u),fire:mode==='fight'||mode==='turrets',pulse,tower:mode==='turrets'&&j%60===0})
    for(const m of s.missiles)if(m.enemy){if(!launch.size)first.push(j/60);launch.add(m.id);if(m.bait)decoy.add(m.id)}
    parry+=s.events.filter(e=>e.type==='parry').length;s.events=[]
   }
   total+=launch.size;bait+=decoy.size;kills+=s.kills
   if(s.mode==='play')alive++
   hull.push(Math.max(0,Math.round(s.p.hp)))
  }
  console.log(flight,mode,'survived',alive+'/'+span,'hull',hull.join(','),'rockets',total,'decoy',bait,'parryEvents',parry,'kills',kills)
 }
}
