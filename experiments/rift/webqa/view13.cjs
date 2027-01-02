const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert')
const base='https://appassets.androidplatform.net/'
const types={mjs:'text/javascript',html:'text/html',css:'text/css',txt:'text/plain',woff:'font/woff',webp:'image/webp',mp3:'audio/mpeg'}
;(async()=>{
let b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:[...(process.env.FLAGS||'').split(' ').filter(Boolean),'--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']})
try{
let c=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:1216,height:564},screen:{width:1216,height:564},deviceScaleFactor:1,userAgent:'Mozilla/5.0 (Linux; Android 16; Mobile; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/134.0.0.0 Mobile Safari/537.36'})
let p=await c.newPage(),errors=[],paths=new Set()
p.setDefaultTimeout(60000)
await p.route('**/*',r=>{
 let u=new URL(r.request().url()),n=u.pathname.slice(1)||'index.html'
 if(u.origin+'/'!==base||n.includes('..')||!fs.existsSync('../dist/'+n)){errors.push('missing: '+n);return r.abort()}
 if(process.env.LOG)console.log(n);paths.add(n)
 return r.fulfill({contentType:types[n.split('.').pop()],path:'../dist/'+n,headers:{'Cache-Control':'no-store'}})
})
p.on('pageerror',e=>{errors.push(e.stack?.slice(0,320));console.log(errors.at(-1))})
p.on('console',e=>{if(e.type()==='error')console.log('console',e.text().slice(0,142))})
const ready=()=>p.waitForFunction(()=>typeof document.getElementById('go')?.onclick==='function')
await p.goto(base+'index.html');await ready()
await p.screenshot({path:'qa/menu98.png'})
await p.evaluate(async()=>{
 const D=await import('./delta.mjs'),V=await import('./delta-view.mjs')
 await V.loaded
 document.getElementById('menu').hidden=true
 const canvas=document.createElement('canvas')
 const layer=document.createElement('main');document.body.replaceChildren(layer);layer.append(canvas)
 const v=new V.DeltaView(canvas);v.resize()
 window.shot=(s,id)=>{
  let state=s?D.restore(s):D.wildfire()
  const m=state.mission
  v.reset();v.zoom=id==='west11'?.41:id.endsWith('12')?1.07:id==='oil13'||id==='storm13'?1.66:.86
  if(id==='swarm'){state=D.exercise();state.mission=null;Object.assign(state.p,{x:1575,y:456,z:43});Object.assign(state.hive,{left:18,duration:21,mass:31,screen:true,born:state.t-3,trace:[]});v.zoom=2.09}
  if(id==='gshunt0'){state.p.x=-1070;state.p.y=-4780;v.zoom=.87}
  if(id.includes('boss')){state.p.x=-180;state.p.y=m.cy+230;v.zoom=1.01;for(let i=0;i<80;i++)D.step(state,{})}
  if(id==='won'){state.ending=30.25;state.p.z=700}
  if(id==='ogate0'){state.p.x=m.goal.x-175;state.p.y=m.goal.y+100}
  if(id==='fire'||id==='forest'){
   for(let i=0;i<180;i++)D.step(state,{})
   if(id==='fire'){state.fireDemo=false;state.slicks=[{x:3580,y:-741,r:106,limit:113,t:0,life:41,fire:23,vx:3,vy:1,stretch:.26}]}
   if(id==='fire'&&state.slicks?.length){state.p.x=state.slicks[0].x-130;state.p.y=state.slicks[0].y+90}
   if(id==='forest'){state.p.x=1550;state.p.y=447;state.fireDemo=false}
   v.zoom=id==='fire'?2:2.8
  }
  v.clean=id.startsWith('cover')||['drift','crest','riverbank'].includes(id)
  if(id==='crest'||id==='drift'){state.p.x=1166;state.p.y=3265;v.zoom=id==='crest'?2.25:3.47}
  if(id==='isle4'||id==='cover4'){
   for(const a of state.ships)if(a.garrison===5&&a.post===0)a.special='eye'
  }
  if(id==='cover4'){state.p.x=5414;state.p.y=-2603;v.zoom=1.41}
  if(id==='cover11'){state.p.x=-3220;state.p.y=-2052;v.zoom=.69}
  v.lens.state=null
  v.draw(state,0);v.draw(state,.12)
 }
})
for(const id of process.argv.slice(2)){
 const source=({cover11:'cradle',cover4:'isle4'})[id]||id
 try{
 await p.evaluate(([s,id])=>window.shot(s,id),[fs.existsSync('qa/'+source+'.json')?fs.readFileSync('qa/'+source+'.json','utf8'):null,id])
 await p.screenshot({path:'qa/'+id+'.png'});console.log(id)
 }catch(e){console.log('error',e.stack.slice(0,480))}
}
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,810));process.exit(1)})
