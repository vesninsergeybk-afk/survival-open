// Fixed 20 s encounter, no aim assistance beyond normal in-game controls.
// Rotate the initial heading at 30-degree intervals. A delayed reaction to
// an inbound costs 15 ticks; the pilot does not read future enemy positions.
const compareComet=process.argv.includes('--comet')
const mod=await import(process.argv.slice(2).find(a=>a!=='--comet')||'./dist/delta.mjs')
const span=12
for(const flight of compareComet?['intercept']:['rangeFlight','intercept']){
 if(!mod[flight])continue
 for(const mode of compareComet?['fight','one-comet','two-comets','comets-dash']:['circle','pulse','fight','turrets']){
  let casts=0,alive=0,parry=0,total=0,kills=0,hull=[],first=[],bait=0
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
    // Fixed points on the west bank. Neither aim nor dash reads enemy positions.
    const point=compareComet&&mode!=='fight'&&j===18?{x:1310,y:550}:
      (mode==='two-comets'||mode==='comets-dash')&&j===141?{x:1430,y:540}:undefined
    const before=s.nextComet
    mod.step(s,{point,dash:mode==='comets-dash'&&j===288,x:-.68*Math.sin(u),y:-.68*Math.cos(u),fire:compareComet?!point:mode==='fight'||mode==='turrets',pulse,tower:mode==='turrets'&&j%60===0})
    if(s.nextComet>before)casts++
    for(const m of s.missiles)if(m.enemy){if(!launch.size)first.push(j/60);launch.add(m.id);if(m.bait)decoy.add(m.id)}
    parry+=s.events.filter(e=>e.type==='parry').length;s.events=[]
   }
   total+=launch.size;bait+=decoy.size;kills+=s.kills
   if(s.mode==='play')alive++
   hull.push(Math.max(0,Math.round(s.p.hp)))
  }
  console.log(flight,mode,'comets',casts,'survived',alive+'/'+span,'hull',hull.join(','),'rockets',total,'decoy',bait,'parryEvents',parry,'kills',kills)
 }
}
