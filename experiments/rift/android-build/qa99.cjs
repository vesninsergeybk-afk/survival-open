const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert')
const base='https://appassets.androidplatform.net/'
const types={mjs:'text/javascript',html:'text/html',css:'text/css',txt:'text/plain',woff:'font/woff',webp:'image/webp',mp3:'audio/mpeg'}
;(async()=>{
let b=await chromium.launch({executablePath:process.cwd()+'/chrome-headless-shell-linux64/chrome-headless-shell',args:[...(process.env.FLAGS||'').split(' ').filter(Boolean),'--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']})
try{
let c=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:844,height:390},screen:{width:844,height:390},deviceScaleFactor:1,userAgent:'Mozilla/5.0 (Linux; Android 16; Mobile; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/134.0.0.0 Mobile Safari/537.36'})
let p=await c.newPage(),errors=[],paths=new Set()
p.setDefaultTimeout(22000)
await p.route('**/*',r=>{
 let u=new URL(r.request().url()),n=u.pathname.slice(1)||'index.html'
 if(u.origin+'/'!==base||n.includes('..')||!fs.existsSync('qa/assets/'+n)){errors.push('missing: '+n);return r.abort()}
 if(process.env.LOG)console.log(n);paths.add(n)
 return r.fulfill({contentType:types[n.split('.').pop()],path:'qa/assets/'+n,headers:{'Cache-Control':'no-store'}})
})
p.on('pageerror',e=>{errors.push(e.stack?.slice(0,320));console.log(errors.at(-1))})
p.on('console',e=>{if(e.type()==='error')console.log('console',e.text().slice(0,142))})
const ready=()=>p.waitForFunction(()=>typeof window.gameBack==='function')
async function start(id){
 await p.goto(base+'index.html?flight=colossus');await ready()
 const raw=fs.readFileSync('qa/'+id+'.json','utf8')
 await p.evaluate(raw=>localStorage.setItem('survivor.rift.v1.colossus099',raw),raw)
 await p.reload();await ready();await p.tap('#go');await p.waitForSelector('#hud')
}
await p.goto(base+'index.html');await ready();await p.tap('#colLink')
await p.waitForURL('**/*flight=colossus');await ready();await p.tap('#go')
await p.waitForSelector('#panel .main');await p.tap('#panel .main')
await p.screenshot({path:'qa/coast.png'});console.log('launched')
await start('trial')
await p.waitForSelector('#tacticalMode')
await p.screenshot({path:'qa/deck99.png'})
await p.tap('#tacticalMode')
await p.tap('#tacticalPanel .tacActions button:nth-child(1)')
await p.tap('#tacticalPanel .tacActions button:nth-child(2)')
await p.screenshot({path:'qa/order99.png'});console.log(await p.locator('#tacticalPanel').innerText())
await p.tap('.tacGo')
await p.waitForFunction(()=>document.querySelector('#goal').textContent.includes('Вернитесь'))
console.log('plan executed')
await start('after');await p.tap('#panel .main');await p.tap('#tree')
await p.getByRole('button',{name:'Тактика',exact:true}).tap()
await p.screenshot({path:'qa/school99.png'})
console.log('cards',await p.locator('.school button').count());assert.equal(await p.locator('.school button').count(),18)
assert(!errors.length)
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,810));process.exit(1)})

