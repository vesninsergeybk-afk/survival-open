import {total,retoolReason,initProgress} from './progress.mjs'
export const hasPerk=(s,id)=>!!s.training?.skills?.includes(id)
export const schools=[
 ['Прорыв',[4,7,0],
 ['tag','Трассер','Рельса отмечает цель. «Комета» по метке разбивает броню и глушит двигатель на 2 с.'],
 ['sabotage','Пробой','Две ракеты по одной цели за секунду отключают ПРО на 2,5 с. Изоляция защищает.'],
 ['prime','Детонация','Рельса по следу «Кометы» взрывает заряд. Соседи в пределах 175 м получают 38 урона.'],
 ['salvage','Перезарядка','Добейте подавленную цель ракетой. Следующий залп будет готов на 2,4 с раньше. Раз за залп.'],
 ['breacher','Пробить строй','Уничтожьте врага рельсой. Ближайшая цель в пределах 260 м получит метку и разряд.'],
 ['wave','Ударная волна','Уничтожьте подавленную цель ракетой. Соседние истребители на 2 с лишатся манёвра.']],
 ['Перехват',[3,7],
 ['back','Обратный ток','Верните ракету отправителю, чтобы восстановить 14 щита.'],
 ['blink','Шлейф','При рывке с повреждённым двигателем сбрасывается пара ловушек.'],
 ['echo','Ложный сигнал','Отражённая ракета передаёт помеху. У отправителя на 3 с отключается ПРО.'],
 ['evac','Эвакуация','Рывок при неисправности на 4 с возвращает полную тягу.'],
 ['relay','Ретранслятор','Отражение рядом с турелью срывает наведение ещё двух ракет у корабля.'],
 ['safe','Перехват ресурса','Отразите ракету с повреждённым корпусом, чтобы восстановить 12 прочности.']],
 ['Инженер',[1,2,5],
 ['fault','Разлом','За один проход резак разрушает два слоя породы.'],
 ['supply','Снабжение','При добыче жилы восстанавливается заряд турели и ракетной установки.'],
 ['mineral','Осколки','Обрушьте скалу резаком. Камни наносят 65 урона низким целям у подножия.'],
 ['patch','Ремкомплект','Добыча жилы восстанавливает 22 ед. прочности и снимает перегрев.'],
 ['scavenge','Добыча из осыпи','Каждая полностью срезанная скала даёт 3 сплава.'],
 ['rearm','Запасная линия','Можно держать две связки одновременно. Следующая заменяет самую старую.']],
 ['Рой',[6],
 ['bite','Вскрытие','Бросок раскалывает лобовые пластины тяжёлой техники.'],
 ['veil','Завеса','В конце броска Рой уничтожает до двух ракет в пределах 190 м.'],
 ['chain','Вихрь','Уничтожьте двух врагов за бросок. Рой сразу сможет повторить манёвр при наличии заряда.'],
 ['clean','Сборка','При уничтожении ракеты завесой корабль восстанавливает 9 щита.'],
 ['spiral','Спираль','В конце броска уцелевшие лёгкие враги в пределах 235 м притягиваются и теряют управление.'],
 ['fuel','Поглощение','За три цели в одном броске получите 2 секунды замедления. Один раз за превращение.']]
]
const table=new Map()
for(const [name,base,...nodes] of schools){
 nodes.forEach(([id,title,info],j)=>{
  const deps=j<2?[]:j<4?[nodes[j-2][0]]:[nodes[2][0],nodes[3][0]]
  table.set(id,{name,base,id,title,info,deps,cost:[2,2,3,3,5,5][j],rank:1+(j>>1),rival:j>3?nodes[j===4?5:4][0]:null})
 })
}
export function reason(s,id){
 const a=table.get(id),block=retoolReason(s)
 if(!a||!s.armed)return 'Нужен арсенал'
 if(block)return block
 if(hasPerk(s,id)){
  const child=[...table.values()].find(x=>hasPerk(s,x.id)&&x.deps.includes(id))
  return child?'Снимите «'+child.title+'»':''
 }
 if(a.rival&&hasPerk(s,a.rival))return 'Снимите «'+table.get(a.rival).title+'»'
 if(a.base[0]===6&&!s.hive.gift)return 'Найдите Иву'
 if(!a.base.some(j=>s.mods[j]?.length))return 'Улучшите систему'
 const next=a.deps.find(x=>!hasPerk(s,x))
 if(next)return 'Нужен навык «'+table.get(next).title+'»'
 if(total(s)<a.rank)return 'Модулей требуется · '+a.rank
 if(s.ore<a.cost)return 'Не хватает сплава'
 return ''
}
export function learnPerk(s,id){
 if(reason(s,id))return false
 const a=table.get(id),skills=initProgress(s).skills??=[]
 if(hasPerk(s,id)){
  skills.splice(skills.indexOf(id),1);s.ore+=a.cost
  if(id==='rearm')s.training.secondary=null
 }else{skills.push(id);s.ore-=a.cost}
 s.saveId++
 return true
}
export function fixHull(s){
 if(!s.hullFault||retoolReason(s)||s.ore<3||s.mode!=='play')return false
 s.ore-=3;s.p.hp=Math.max(s.p.hp,Math.ceil(.55*s.maxHp));s.hullFault=0;s.saveId++
 return true
}
export function academy(s,index,ui){
 const {panel,box,btn,label,commit,paths,choose}=ui
 const el=box(panel,'academy'),bar=box(el,'tracks')
 for(const [k,[name]] of schools.entries())btn(bar,name,()=>choose(k),index===k?'active':'')
 const [,base,...nodes]=schools[index]
 label(el,'Начните с одного улучшения   ·   '+base.map(j=>paths[j][0]).join('   /   '),'needs')
 const grid=box(el,'talents')
 for(const [i,[id]] of nodes.entries()){
  const a=table.get(id),yes=hasPerk(s,id),hint=reason(s,id)
  const cell=box(grid,'talent'+(yes?' owned':''))
  label(cell,(i<2?'I':i<4?'II':'III')+'   ·   '+a.title+(yes?'  ✓':''),'talentTitle')
  label(cell,a.info,'explain')
  const b=btn(cell,hint||(yes?'Вернуть +':'Изучить за ')+a.cost+' спл.',()=>{if(learnPerk(s,id))commit(a.title+(yes?' · сплав возвращён':' · изучено'))},'study')
  b.disabled=!!hint
 }
}
