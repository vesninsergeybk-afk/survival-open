// Optional local diagnostic. No timers, DOM or samples exist until the player
// enables it. A result is calculated only on demand in the pause menu.
const cap=240, stride=5
function phase(s){
 if(s.ending)return 'выход на орбиту'
 if(s.entryScene)return 'встреча с транспортом'
 switch(s.hive?.stage){
 case 'meet': case 'gift': return 'встреча с Ивой'
 case 'flight': case 'lesson': return 'мир Ивы'
 case 'battle':return 'разломы'
 default:return 'полёт над Дельтой'
 }
}
function section(id){
 switch(id){
 case 'radar':return 'Радар'
 case 'grotto':return 'Грот'
 case 'intercept':return 'Ракетный бой'
 case 'wildfire':return 'Крушение'
 case 'salvo':return 'Стрельбы'
 case 'breach':return 'Пожиратель'
 case 'estuary':return 'Ива'
 default:return 'Кампания'
 }
}
const one=x=>x.toFixed(1).replace('.',',')
const labels=['Авто','Высокая','Экономная'],detail=['полная','средняя','экономная']
export class FrameProbe{
 constructor(flight,version){
  this.scenario=section(flight);this.version=typeof version==='string'&&/^\d+(?:\.\d+){1,3}$/.test(version)?version:'';this.data=new Float64Array(cap*stride);this.reset()
 }
 reset(){this.n=0;this.next=0;this.cut()}
 cut(){this.previous=null;this.interval=0}
 configure(s,v){
  const scene=phase(s),camera=v.chase?(v.cockpit?'кабина':'за кормой'):'сверху'
  const cpu=!!v.render.cpu,c=v.render.canvas,q=v.quality
  const tier=v.eco?2:q===0?v.detail?.level??0:0
  const zoom=Number.isFinite(v.zoom)?v.zoom:1,w=v.w,h=v.h,cw=c.width,ch=c.height,hw=v.canvas.width,hh=v.canvas.height
  const bw=v.back.width,bh=v.back.height
  if(scene===this.scene&&camera===this.camera&&cpu===this.cpu&&q===this.q&&tier===this.tier&&w===this.w&&h===this.h&&c===this.surface&&cw===this.cw&&ch===this.ch&&hw===this.hw&&hh===this.hh&&bw===this.bw&&bh===this.bh&&zoom===this.zoom)return false
  this.scene=scene;this.camera=camera;this.cpu=cpu;this.q=q;this.tier=tier
  this.w=w;this.h=h;this.surface=c;this.cw=cw;this.ch=ch;this.hw=hw;this.hh=hh;this.bw=bw;this.bh=bh;this.zoom=zoom
  this.reset();return true
 }
 begin(now,s,v){
  this.configure(s,v)
  this.interval=this.previous===null?0:now-this.previous;this.previous=now
 }
 add(s,v,t0,t1,t2,t3,t4){
  // A quality change or replacement surface during this frame would mix
  // two workloads. Next frame starts a new window.
  if(this.configure(s,v)||!(this.interval>0)||!Number.isFinite(this.interval))return
  const i=this.next*stride,a=this.data
  a[i]=this.interval;a[i+1]=t1-t0;a[i+2]=t2-t1;a[i+3]=t3-t2;a[i+4]=t4-t3
  this.next=(this.next+1)%cap;this.n=Math.min(cap,this.n+1)
 }
 report(){
  if(!this.n)return 'Пока нет завершённых измерений. Продолжите полёт, затем снова откройте паузу.'
  let total=0,a33=0,a50=0,a100=0
  const cols=Array.from({length:6},()=>new Array(this.n))
  for(let i=0;i<this.n;i++){
   const j=i*stride,a=this.data,dt=a[j]
   total+=dt;if(dt>1000/30+.01)a33++;if(dt>50+.01)a50++;if(dt>100+.01)a100++
   for(let k=0;k<stride;k++)cols[k][i]=a[j+k]
   cols[5][i]=a[j+1]+a[j+2]+a[j+3]+a[j+4]
  }
  const stat=values=>{
   values.sort((a,b)=>a-b)
   return [.5,.95,.99].map(q=>one(values[Math.ceil(values.length*q)-1])).join(' / ')
  }
  const name=['Интервал кадров (rAF)','Симуляция','События и звук','Вызов отрисовки','HUD','Вся работа JS']
  return [
   'Диагностика кадров · Дельта'+(this.version?' · '+this.version:''),
   this.scenario+' · '+this.scene+' · '+this.camera+' · приближение ×'+this.zoom.toFixed(2).replace('.',','),
   (this.cpu?'Canvas3D (CPU)':'WebGL')+' · '+labels[this.q]+' ('+detail[this.tier]+')',
   'Экран '+this.w+'×'+this.h+' CSS px; модели '+this.cw+'×'+this.ch,
   'Полёт '+this.hw+'×'+this.hh+'; фон '+this.bw+'×'+this.bh,
   'Интервалов: '+this.n+' · '+one(total/1000)+' с полёта · '+one(this.n*1000/total)+' кадр/с',
   'Длиннее 33,3 / 50 / 100 мс: '+a33+' / '+a50+' / '+a100,
   'p50 / p95 / p99, мс',
   ...cols.map((c,i)=>name[i]+': '+stat(c)),
   ...(this.n<100?['Малая выборка: p95/p99 пока ориентировочны.']:[]),
   'rAF — интервал вызовов браузера, не замер завершения команд GPU.',
   'Последние 240 интервалов или меньше; смена сцены, камеры, приближения или графики начинает новое окно.'
  ].join('\n')
 }
}
