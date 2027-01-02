const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert')
const base='https://appassets.androidplatform.net/'
const types={mjs:'text/javascript',html:'text/html',css:'text/css',txt:'text/plain',woff:'font/woff',webp:'image/webp',mp3:'audio/mpeg'}
;(async()=>{
let b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:[...(process.env.FLAGS||'').split(' ').filter(Boolean),'--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']})
try{
let c=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:844,height:390},screen:{width:844,height:390},deviceScaleFactor:1,userAgent:'Mozilla/5.0 (Linux; Android 16; Mobile; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/134.0.0.0 Mobile Safari/537.36'})
let p=await c.newPage(),errors=[],paths=new Set()
p.setDefaultTimeout(36000)
await p.route('**/*',r=>{
 let u=new URL(r.request().url()),n=u.pathname.slice(1)||'index.html'
 if(u.origin+'/'!==base||n.includes('..')||!fs.existsSync('../dist/'+n)){errors.push('missing: '+n);return r.abort()}
 if(process.env.DROP==='yes'&&n==='art/delta.webp'&&!u.search){console.log('Simulate interrupted terrain load');return r.abort()}
 if(n==='art/delta.webp'&&u.search)console.log('Retry',u.search)
 if(process.env.LOG)console.log(n);paths.add(n)
 return r.fulfill({contentType:types[n.split('.').pop()],path:'../dist/'+n,headers:{'Cache-Control':'no-store'}})
})
p.on('pageerror',e=>{errors.push(e.stack?.slice(0,320));console.log(errors.at(-1))})
p.on('console',e=>{if(e.type()==='error')console.log('console',e.text().slice(0,142))})
const ready=()=>p.waitForFunction(()=>typeof document.getElementById('go')?.onclick==='function')
async function start(id){
 await p.goto(base+'index.html?flight=colossus');await ready()
 const raw=fs.readFileSync('qa/'+id+'.json','utf8')
 await p.evaluate(raw=>localStorage.setItem('survivor.rift.v1.delta-wreck11',raw),raw)
 await p.reload();await ready();await p.tap('#go');await p.waitForSelector('#hud')
}
await p.setViewportSize({width:640,height:304})
await start('ready11');await p.tap('#tacticalMode')
console.log('small',await p.locator('#tacticalPanel').boundingBox())
await p.screenshot({path:'qa/small13.png'})
await p.getByRole('button',{name:'Серия',exact:true}).tap()
await p.screenshot({path:'qa/detail13.png'})
console.log('manual',await p.locator('#tacticalPanel').innerText())
await p.locator('.ops button:enabled').first().tap()
await p.getByRole('button',{name:'Исполнить',exact:true}).tap()
await p.waitForSelector('#tacticalPanel',{state:'hidden'})
console.log('manual command executed')
await p.setViewportSize({width:915,height:412})
await start('ready11');await p.tap('#tacticalMode')
await p.waitForSelector('#tacticalMarker')
const o=await p.locator('#tacticalMarker').boundingBox()
assert(o);await p.touchscreen.tap(o.x+o.width/2,o.y+o.height/2)
await p.waitForSelector('#tacticalPanel',{state:'hidden'})
console.log('target contact executed',o)
await start('ready11');const r=await p.locator('#tacticalMode').boundingBox();await p.mouse.move(r.x+18,r.y+15);await p.mouse.down();await p.waitForSelector('#tacticalPanel');let m=await p.locator('#tacticalMarker').boundingBox();await p.mouse.move(m.x+25,m.y+25,{steps:4});await p.mouse.up()
await p.waitForFunction(()=>JSON.parse(localStorage.getItem('survivor.rift.v1.delta-wreck11'))?.ships?.some(a=>a.bastion&&a.jammed>10))
console.log('drag fired')
assert(!errors.length)
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,810));process.exit(1)})

