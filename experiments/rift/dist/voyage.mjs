import {prepareVisit,applyReceipt,abortVisit,validate} from './colossus.mjs'
import {snapshot,restore,exercise} from './delta.mjs'
export function embark(s){
 const id=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('')
 const visit=prepareVisit({...s,decide:true},id,snapshot,restore)
 if(!visit)throw Error('Нет точки возврата')
 visit.sortie.anchorSave=snapshot(visit.anchor)
 return visit.sortie
}
export function practiceShip(){
 const s=exercise(true)
 Object.assign(s.mission,{sector:2,phase:'fork',goal:{x:0,y:-17000,label:'Верфь'}})
 s.brief=null;s.ships=[];s.rack=true;s.weapon='missile'
 return embark(s)
}
export function returnShip(s,abort=false){
 if(!validate(s)||!s.anchorSave)return
 const a=restore(s.anchorSave)
 if(abort)return abortVisit(a,s)?a:null
 if(!applyReceipt(a,s,(draft,receipt)=>{
  draft.tactical={receipt,version:1,unlocked:true,upgrades:[]};return true
 }))return
 a.tacticalLab={version:1,reserve:8}
 a.insight+=s.colossus.cache?6:4;a.ore+=12
 a.brief={title:'Колосс отпускает вас',body:'Вычислитель теперь на борту. В ангаре открылась «Тактика». Получено '+(s.colossus.cache?6:4)+' очка развития и 12 сплава. После настройки выберите на карте, кому передать питание.'}
 a.saveId++
 return a
}
