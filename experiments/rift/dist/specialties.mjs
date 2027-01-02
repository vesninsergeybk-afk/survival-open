import {retoolReason} from './progress.mjs'
export const lines=[
 ['Взлом',['arc','Каскад','Импульс глушит ещё одну цель в 205 м.'],['siphon','Отбор','При подавлении тяжёлой цели щит получает 12 ед.'],['break','Пробой','Импульс отключает пушки и ПРО машин с изоляцией.']],
 ['Рой',['flight','Звено','Рой подавляет ПРО и разбирает цель, пока корабль может стрелять. Требуется дар Ивы.'],['split','Вилки','Звено одновременно атакует соседнюю цель.'],['screen','Эскорт','Звено жертвует дронами для перехвата двух ракет у корабля.']],
 ['Защита',['catch','Возврат','Выберите ракету на расстоянии до 550 м. Возврат не тратит импульс.'],['pair','Дубль','Можно вернуть две разные ракеты в одном плане.'],['heat','Ложный след','Успешный возврат выпускает две дополнительные ловушки.']],
 ['Наведение',['lead','Упреждение','Комета летит к расчётной точке встречи с подвижной целью.'],['pin','Блокировка','Попадание Кометы выводит из строя ПРО на 4 с.'],['pierce','Метка','После попадания Кометы следующий удар рельсы пробивает броню.']],
 ['Манёвр',['dodge','Уклонение','Запланируйте рывок поперёк курса к выбранной цели.'],['exit','Отход','Рывок ведёт от цели и сбивает наведение ближайшей ракеты.'],['slide','За спину','Рывок к флангу с учётом курса цели и скал. Если рельса заряжена, она выстрелит в конце рывка.']],
 ['Ядро',['link','Связь','Третья команда в одном плане.'],['deep','Параллель','Четвёртая команда для общей атаки.'],['loop','Обратная связь','За отражение ракеты возвращается 2 секунды планирования.']]
]
export const skill=(s,k)=>s.tactical?.unlocked&&s.tactical.upgrades.includes(k)
export const limit=s=>skill(s,'deep')?4:skill(s,'link')?3:2
export function learn(s,k){
 const row=lines.find(r=>r.slice(1).some(a=>a[0]===k)),q=s.tactical
 if(!q?.unlocked||!row||skill(s,k)||k==='flight'&&!s.hive.gift)return false
 const root=row[1][0]===k,price=root?2:4
 if(!root&&(!skill(s,row[1][0])||row.slice(2).some(a=>skill(s,a[0]))))return false
 if(s.ore<price||s.insight<1)return false
 s.ore-=price;s.insight--;q.upgrades.push(k);s.saveId++;return true
}
export function replaceChoice(s,k){
 if(!s.tactical?.unlocked||retoolReason(s)||s.wingEnd>s.t||skill(s,k))return false
 const row=lines.find(r=>r.slice(2).some(a=>a[0]===k))
 if(!row||!skill(s,row[1][0]))return false
 const old=row.slice(2).find(a=>skill(s,a[0]))
 if(!old)return false
 const a=s.tactical.upgrades
 a[a.indexOf(old[0])]=k;s.saveId++;return true
}
export function school(s,panel,box,btn,label,commit){
 const grid=box(panel,'schools')
 for(const [title,base,left,right] of lines){
  const cell=box(grid,'school')
  label(cell,title,'schoolName')
  for(const [k,name,desc] of [base,left,right]){
   const root=k===base[0],owned=skill(s,k),opposite=!root&&skill(s,k===left[0]?right[0]:left[0])
   const gate=owned?'✓':opposite?'Сменить':!root&&!skill(s,base[0])?'Сначала «'+base[1]+'»':k==='flight'&&!s.hive.gift?'Нужна Ива':'1 очко · '+(root?2:4)+' спл.'
   const b=btn(cell,name+'   ·   '+gate,()=>{if(opposite){commit(replaceChoice(s,k)?'Выбрано · '+name:'Дождитесь затишья')}else if(learn(s,k))commit('Изучено · '+name)},owned?'active':'')
   label(b,desc,'skillNote')
   b.disabled=owned||!opposite&&(!root&&!skill(s,base[0])||k==='flight'&&!s.hive.gift||s.insight<1||s.ore<(root?2:4))
  }
 }
}
