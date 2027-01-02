// Paid modules keep their receipts. Presets and old saves cannot mint currency.
export const cost=[3,5,5,8],points=[1,1,1,2]
const combat=[6,14,25,40,60,78,98,120,145,175,210,250],mining=[2,5,9,13,18,24]
export const total=s=>s.mods.reduce((n,a)=>n+a.length,0)
export function initProgress(s){
 if(!s.training){
  const birds=Math.min(s.kills||0,s.birdKills||0)
  s.training={combat:Math.max(0,(s.kills||0)-birds)+Math.floor(Math.min(40,birds)/5),mining:0,paid:{},rank:0}
  const retro=combat.filter(n=>s.training.combat>=n).length
  if(s.armed&&retro)earn(s,retro,'За прежние бои')
 }
 return s.training
}
export function earn(s,n,reason){
 s.insight+=n
 s.promotion={at:s.t,n,reason}
}
export function practice(s,kind,bird=false){
 if(!s.armed)return
 if(bird&&(s.birdKills%5||s.birdKills>40))return
 const q=initProgress(s),levels=kind==='combat'?combat:mining
 const n=++q[kind]
 if(levels.includes(n))earn(s,1,kind==='combat'?'Боевой опыт':'Добыча')
}
export function progress(s){
 const q=initProgress(s),next=combat.find(n=>n>q.combat),ore=mining.find(n=>n>q.mining)
 return [next?'Бой '+q.combat+'/'+next:'',ore?'Жилы '+q.mining+'/'+ore:''].filter(Boolean).join('   ·   ')
}
export const tactics=[
 ['Перехватчик','Верните ракету врагу, чтобы сразу восстановить рывок и сократить перезарядку импульса на 2,5 с.'],
 ['Канонир','Попадание из рельсы или ракетой ускоряет заряд «Кометы» на 0,65 с. Срабатывает раз в 1,5 с.'],
 ['Инженер','Добыча жилы и подбор обломков возвращают по 16 ед. прочности корпуса.']
]
export const trained=(s,id)=>s.training?.rank===id&&total(s)>=3
export function retoolReason(s){
 if(s.hive.left>0||s.hive.stand||s.grip||s.entryScene||s.ending||s.hive.rig)return 'Сначала вернитесь в полёт'
 if(s.t-s.lastHit<6||s.salvos.length||s.comets.length||s.missiles.length||s.strike||s.catchId!=null)return 'Дождитесь затишья'
 return ''
}
export function specialize(s,id){
 if(!s.armed||!Number.isInteger(id)||!tactics[id-1]||total(s)<3||id===s.training?.rank||retoolReason(s))return false
 initProgress(s).rank=id;s.saveId++;return true
}
export function swapReason(s,j,k){
 if(![1,2].includes(k)||!s.mods[j]?.includes(3-k))return 'Нужна специализация'
 if(j===3&&s.mods[3].includes(1)&&s.p.shield<35)return 'Дождитесь 35 ед. щита'
 return retoolReason(s)
}
export function swap(s,j,k){
 if(swapReason(s,j,k))return false
 const a=s.mods[j],paid=initProgress(s).paid,key=j+'-'+(3-k)
 if(paid[key]){paid[j+'-'+k]=paid[key];delete paid[key]}
 a[a.indexOf(3-k)]=k
 if(j===3){const v=k===1?35:-35;s.maxShield+=v;s.p.shield+=v}
 if(j===6)s.hive.screen=false
 s.saveId++;return true
}
export function refund(s,j){
 const a=s.mods[j],p=s.training?.paid?.[j+'-'+a?.at(-1)]
 if(!a?.length||!p)return null
 let reason=s.training.advanced?.[j]?.length?'Сначала снимите ступени IV–VI':retoolReason(s)
 if(j===3&&a.at(-1)===1&&s.p.shield<35)reason='Нужно 35 ед. щита'
 if(j===3&&a.at(-1)===0&&s.p.hp<=35)reason='Сначала почините корпус'
 return {...p,reason}
}
export function undo(s,j){
 const p=refund(s,j)
 if(!p||p.reason)return false
 const n=s.mods[j].pop()
 delete s.training.paid[j+'-'+n]
 s.ore+=p.ore;s.insight+=p.xp
 if(j===3&&n===0){s.maxHp-=35;s.p.hp-=35}
 if(j===3&&n===1){s.maxShield-=35;s.p.shield-=35}
 if(j===2&&!n)s.pods=s.pods.slice(-1)
 if(j===6)s.hive.screen=false
 if(total(s)<3)s.training.rank=0
 s.saveId++;return true
}
export function recover(s){
 if(trained(s,3))s.p.hp=Math.min(s.maxHp,s.p.hp+16)
}
export function kitHit(s,weapon){
 if(!trained(s,2)||!['rocket','rail'].includes(weapon)||s.t<s.batteryAt||s.nextComet<=s.t)return
 s.nextComet=Math.max(s.t,s.nextComet-.65)
 s.batteryAt=s.t+1.5
}
