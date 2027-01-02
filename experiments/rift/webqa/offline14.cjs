const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert')
const base='https://appassets.androidplatform.net/'
const types={mjs:'text/javascript',html:'text/html',css:'text/css',txt:'text/plain',woff:'font/woff',webp:'image/webp',mp3:'audio/mpeg'}
;(async()=>{
let b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:[...(process.env.FLAGS||'').split(' ').filter(Boolean),'--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']})
try{
let c=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:844,height:390},screen:{width:844,height:390},deviceScaleFactor:1,userAgent:'Mozilla/5.0 (Linux; Android 16; Mobile; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/134.0.0.0 Mobile Safari/537.36'})
let p=await c.newPage(),errors=[],paths=new Set()
p.setDefaultTimeout(60000)
const url=require('node:url').pathToFileURL(path.resolve('../Survivor-0.14.0.html')).href
p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.stack.slice(0,320))})
p.on('console',e=>{if(e.type()==='error')console.log('console',e.text().slice(0,156))})
p.on('request',r=>{if(!/^(blob|file|data):/.test(r.url()))errors.push(r.url())})
const ready=()=>p.waitForFunction(()=>typeof document.getElementById('go')?.onclick==='function')
const snap=async n=>p.screenshot({path:'qa/'+n+'.png'})
const game=async()=>{await ready();await p.tap('#go');await p.waitForSelector('#hud')}
await p.goto(url);await ready();await snap('home13')
await p.tap('#straitLink');await p.waitForURL('**/*flight=strait');await ready();await snap('coast13')
for(const width of [640,568,915,1216]){
 await p.setViewportSize({width,height:Math.round(width*.46)})
 await p.waitForTimeout(140)
 const dif=await p.evaluate(()=>document.querySelector('#menu nav').getBoundingClientRect().top-document.querySelector('#menu .row').getBoundingClientRect().bottom)
 console.log('menu gap',width,dif)
 await snap('coast13-'+width)
}
await p.setViewportSize({width:844,height:390});await game()
await p.waitForSelector('#tacticalMode')
console.log('Strait',await p.textContent('#goal'))
await snap('strait13')
await p.tap('#tree')
await p.locator('.systems button').first().tap()
await snap('research13')
for(let i of [0,1,3]){
 await p.locator('.advanced .t'+i).tap()
 console.log('stage',i,await p.locator('.details').innerText())
 await p.locator('.details .learn').tap()
}
await p.locator('.advanced .t2').tap();await p.locator('.details .learn').tap()
for(const w of [1216,844,640]){
 await p.setViewportSize({width:w,height:Math.round(w*.46)});await p.waitForTimeout(140);await snap('systems13-'+w)
 console.log('overflow',w,await p.locator('#panel').evaluate(el=>[el,...el.querySelectorAll('.advanced,.scheme,.details,.hangarbar')].map(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])))
}
await p.tap('.exit')
const data=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem('survivor.rift.v1.delta-strait13')))
console.log('installed',(await data()).training.advanced)
assert.deepEqual((await data()).training.advanced[0],[0,2,3])
await p.reload();await game();assert.deepEqual((await data()).training.advanced[0],[0,2,3])
await p.tap('#map');await snap('map13');await p.locator('button').getByText('Батарея',{exact:true}).tap()
await p.touchscreen.tap(200,20)
await p.goto(url+'?archive=1');await p.waitForSelector('#stage');await p.waitForTimeout(600)
console.log('archive',await p.locator('#menu').innerText().then(t=>t.slice(0,65)))
await p.getByText('Дельта',{exact:true}).first().tap();await ready();await game()
console.log('campaign',await p.textContent('#goal'))
console.log('loaded',await p.evaluate(()=>Object.keys(loaded).filter(a=>a.endsWith('mp3')).length))
assert(!errors.length,errors.join(','))
console.log('single file passed')
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,810));process.exit(1)})
