import {fly} from './simulate.mjs'
import {start,checkpoint} from './dist/flight.mjs'
for(let hard of [false,true])for(let core=0;core<4;core++)for(let mod=0;mod<3;mod++)for(let seed=1;seed<=6;seed++){
  const a=fly(start(seed,hard),'orbit',core,mod).s
  const b=a.seams>=2&&a.mode==='route'?fly(checkpoint(a,'ghost')).s:null
  const wins=[0,1,2].map(kit=>b?.mode==='kit'&&fly(checkpoint(b,'ghost',kit)).s.mode==='won')
  console.log(JSON.stringify({hard,core,mod,seed,code:a.seams>=2,live:a.mode==='route',next:b?.mode==='kit',wins}))
}
