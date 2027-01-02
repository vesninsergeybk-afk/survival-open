const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert')
const base='https://appassets.androidplatform.net/'
const types={mjs:'text/javascript',html:'text/html',css:'text/css',txt:'text/plain',woff:'font/woff',webp:'image/webp',mp3:'audio/mpeg'}
;(async()=>{
let b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:[...(process.env.FLAGS||'').split(' ').filter(Boolean),'--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']})
try{
let c=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:844,height:390},screen:{width:844,height:390},deviceScaleFactor:1,userAgent:'Mozilla/5.0 (Linux; Android 16; Mobile; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/134.0.0.0 Mobile Safari/537.36'})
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
await p.goto(base+'index.html');await ready();await p.tap('#straitLink');await p.waitForURL('**/*flight=strait');await ready()
await p.tap('#straitLink');await p.waitForURL('**/*flight=wing');await ready()
for(const width of [640,844]){
 await p.setViewportSize({width,height:Math.round(width*.46)})
 await p.screenshot({path:'qa/wing'+width+'.png'})
 const diff=await p.evaluate(()=>document.querySelector('#menu nav').getBoundingClientRect().top-document.querySelector('#menu .row').getBoundingClientRect().bottom)
 console.log('gap',width,diff)
 assert(diff>0)
}
await p.tap('#go');await p.waitForSelector('#hud')
console.log('mission',await p.innerText('#goal'))
await p.waitForFunction(()=>document.querySelector('#pulse').textContent.includes('·')||document.querySelector('#pulse').textContent.includes('Отразить'))
await p.tap('#pulse')
await p.waitForFunction(()=>document.querySelector('#pulse').textContent.includes('с'))
await p.screenshot({path:'qa/pulsed14.png'})
console.log('fired',await p.innerText('#pulse'))
await p.tap('#pause')
assert(!errors.length)
console.log('wing ok')
}finally{await b.close()}
})().catch(err=>{console.error(err.stack?.slice(0,600));process.exit(1)})
