import {hullWidth} from './shipwright.mjs'
import {deckPoint,centre,synapse,angle,hullSpace,plug} from './landfall.mjs'
import {light,line} from './view.mjs'
const {cos,sin,abs,PI}=Math
const pitch=185,colors=[0x364950,0x69746d,0x526266,0x917657,0x827a69,0x566367]
const span=i=>[1.32,1.51,1.65,1.33,1.14,1.44,1.51,1.59,1.27,1.17,.92,.72,.54,.32][i]
const skin=0x9d8b63,iron=0x354754,voids=0x101d29,glow=0x5be6dd
export function leviathan(h,type,i,detail){
 if(type!=='fin'&&type!=='dread'&&type!=='nozzle'&&type!=='foot')return
 const oxidise=()=>{
  for(let k=9;k<h.data.length;k+=10)if(h.data[k]===0)h.data[k]=6.6
 }
 if(type==='fin'){
  const j=i%2?1:-1
  const slab=(arr,z,t,c,m=0)=>h.plate(arr.map(([x,y])=>[x,j*y]),z,t,c,.963,m)
  slab([[-.62,.21],[.67,.17],[.24,.76],[-.62,1.37],[-1.42,1.64],[-.81,.93]],-.14,.28,iron)
  slab([[.52,.25],[.28,.72],[-.57,1.31],[-1.22,1.54],[-.13,.53]],.13,.084,skin)
  slab([[.54,.23],[.25,.68],[-.76,1.33],[-.12,.62]],.21,.055,0x646556)
  slab([[-.63,.24],[.24,.24],[-.64,1.057],[-1.2,1.43],[-.68,.74]],.115,.11,voids)
  for(let k=0;k<11;k++){
   let x=-.64+k*.068,y=.93-.051*k
   slab([[x,.397],[x+.053,.36],[x+.048,y],[x,y+.05]],.224,.022,k%4===0?skin:0x42545b)
  }
  for(let k=0;k<8;k++){
   const x=.21-.106*k,y=.644+k*.074
   slab([[x,y],[x-.085,y+.06],[x-.109,y+.113],[x-.02,y+.044]],.268,.008,k===4?iron:glow,k===4?0:1)
  }
  for(let k=0;k<9;k++){
   const x=.14-.138*k,y=.767+k*.09
   slab([[x+.064,y-.078],[x-.027,y-.017],[x-.102,y+.071],[x-.043,y+.038]],.274,.013,k%3?0x685d4b:iron)
   slab([[x+.032,y-.038],[x-.016,y+.016],[x-.024,y+.014],[x+.02,y-.038]],.287,.008,k%4?voids:glow,k%4?0:1)
  }
  for(let k=0;k<7;k++){
   const x=-1.24+.092*k,y=1.481-.124*k
   slab([[x,y],[x+.076,y-.097],[x+.174,y-.117],[x+.061,y+.003]],.143,.047,k%2?0x39464a:0x687373)
  }
  h.box(-.41,j*.58,.22,.85,.155,.14,iron,0,.7)
  h.box(-.42,j*.58,.35,.64,.117,.038,skin,0,.93)
  h.box(-.71,j*.58,.384,.48,.03,.01,glow,1)
  for(let k=0;k<7;k++)h.box(-.35+.041*k,j*.58,.385,.026,.09,.024,voids)
 }else if(type==='nozzle'){
  for(const [z,r,a,b,m] of [[-.36,.82,.39,iron],[.02,.93,.11,skin],[.13,.86,.06,voids],[.19,.8,.038,glow,1],[.23,.74,.1,iron],[.33,.68,.035,voids],[.372,.35,.01,glow,1]])h.disc(0,0,z,r,a,b,m||0,detail?36:20)
  h.disc(0,0,.389,.286,.018,voids,0,24)
  h.disc(0,0,.411,.167,.037,skin,0,20)
  h.disc(0,0,.45,.096,.018,glow,1,16)
  for(let j=0;j<20;j++){
   h.rot=j*PI/10;h.box(.78,0,.122,.29,.12,.19,j%5?iron:skin,0,.76)
   if(detail)h.box(.53,0,.356,.24,.033,.049,0x725542)
  }
 }else if(type==='foot'){
  h.spine([[-.9,.26,-.12,.03],[-.48,.46,-.2,.43],[.38,.42,-.19,.34],[1,.12,-.1,.1]],[0x453531,iron,0xa6662d])
  for(let j of [-1,1]){
   h.tube(.33*j,0,.23,-.52,.47,.108,.13,0xadaea0)
   h.tube(.33*j,0,.23,-.6,-.17,.158,.15,0x303e47)
   for(let k=0;k<6;k++)h.box(j*.24,k*.113-.39,.36,.19,.076,.084,k%3?0x8c4c2b:0xf48220,k%3?0:1)
  }
  h.disc(0,0,.36,.23,.09,voids);h.disc(0,0,.45,.16,.03,0xff9832,1)
 }else{
  const w=span(i),w2=span(Math.min(13,i+1)),gap=i===4||i===9
  if(gap){
   for(let j=0;j<15;j++){
    const y=w*(j/7-1)
    h.box(-.41,y,-.21,.28+.23*sin(j*13),.142,.347,j%3?iron:skin,0,.76)
    h.box(.41,y,-.13,.31+.29*cos(j*13),.115,.26,0x503b30,0,.69)
    h.box(-.23,y,-.07,.42+.19*cos(j*21),.034,.14,j%4?iron:0xff9f4f,j%4?0:1)
   }
   h.rot=0;oxidise();return h.data
  }
  h.plate([[-.526,-w],[.532,-w2],[.532,w2],[-.526,w]],-.29,.38,iron,.97,0)
  h.box(0,0,.072,1.055,w*1.41,.054,voids)
  for(const j of [-1,1]){
   const y=j*w*.72,broke=gap&&(i===4?j>0:j<0)
   if(!broke){
    h.plate([[-.519,.28*j],[-.513,w*j],[.52,w2*j],[.5,.28*j]],.087,.094,colors[i%6],.95,0)
    h.box(0,y,.178,.989,.047,.021,skin)
    h.box(0,.29*j,.125,1.01,.058,.068,0x87744f)
    for(let k=0;k<4;k++){
     const x=-.371+.247*k,edge=w+(w2-w)*(k+.5)/4
     h.box(x,j*edge*.924,.15,.22,.134,.063,iron,0,.7)
     if(edge>.74)h.box(x,j*edge*.5,.177,.218,.204,.039,colors[(i+k)%6],0,.89)
     if(detail&&edge>.72)for(let l=0;l<4;l++)h.box(x-.067+l*.044,j*edge*.53,.215,.019,.1,.006,voids)
    }
   }else for(let k=0;k<7;k++){
    const x=-.41+k*.132
    h.box(x,y*.89,.084,.067,.83+.27*cos(k*8),.079,k%2?0x9e5e3b:iron)
   }
  }
  h.box(0,0,.128,1.025,.4,.037,0x18272e)
  if(i<12)for(let j of [-1,1]){
   h.box(0,j*.176,.163,1.03,.024,.029,i%3?glow:skin,i%3?1:0)
   h.box(0,j*.209,.147,1.03,.044,.072,skin)
  }
  if(!gap&&i%3!==0)h.box(-.09,0,.156,.72,.323,.061,colors[(i+2)%6],0,.84)
  for(let k=0;k<7;k++)h.box(.325,.137-k*.045,.139,.198,.018,.052,k===2?glow:iron,k===2?1:0)
  if(detail)for(let k=0;k<42;k++){
   const x=.461*sin(k*32+i),y=.71*w*cos(k*8.15+i)
   h.box(x,y,.213,.008+.028*abs(sin(k)),.045,.011,k%6?iron:0xffac55,k%6?0:1)
  }
 }
 h.rot=0;oxidise();return h.data
}
export function buried(x,y){
 if(abs(x-centre.x)>1450||abs(y-centre.y)>668)return false
 const [u,v]=hullSpace(x,y),i=Math.round(u/pitch+6)
 return abs(u)<1390&&abs(v-33*sin(u/316)+.062*u)<hullWidth(u)*.985
}
export function coastline(v,s,obj,point,beam,visible){
 if(s.mission?.orbit||!visible(centre,1710))return
 const g=v.sky,c=v.c,t=s.t,lod=v.eco||v.render.cpu||v.lens.scale<.58?':0':':1'
 for(let i=0;i<8;i++){
  const u=(i-3.5)*350,o=deckPoint(u,0)
  if(!visible(o,925))continue
  for(let j=0;j<2;j++){
   const a=deckPoint(u+127*j,48)
   light(g,a.x,a.y,hullWidth(u)*1.46,'#081219',.83)
  }
  obj('hulk:'+i+lod,o,530,-8,angle)
  if(i===6||i===3||i===0)for(let k=0;k<12;k++){
   const a=deckPoint(u-157+93*cos(k*8),172*sin(k*15))
   if(Math.hypot(a.x-synapse.x,a.y-synapse.y)>159)obj('rock:'+k%5+':2',a,23+36*abs(sin(k*3.5)),5,.35*k,.34)
  }
 }
 for(const [u,y,r,z,i] of [[-834,163,184,68,1],[911,26,118,20,2],[-395,-359,117,43,3],[451,-82,139,49,0]]){
  const a=deckPoint(u,y)
  obj('heart:'+i+lod,a,r,z,angle+.81*i)
  light(c,...point(a,z+.48*r),r*.62,'#57fadb',.42+.18*sin(t*4+i))
 }
 const well=deckPoint(-834,163)
 if(visible(well,415)){
  light(c,...point(well,149),166,'#37ebdc',.59+.19*sin(2*t))
  for(let j=0;j<(v.eco?15:43);j++){
   const k=(t*.21+j*.381967)%1,u=7*j+k*2.7,r=137*(1-k)+16
   const q=deckPoint(-834+r*cos(u),163+r*sin(u))
   const [x,y]=point(q,134+k*151)
   light(c,x,y,10+6*cos(j),'#7cfff1',sin(3.14*k)*.85)
  }
 }
 obj('iris:1',synapse,49,111,t*.19)
 light(c,...point(synapse,126),76,'#6bfdeb',.63)
 const live=s.relic?.stage===1&&!s.relic.done
 if(live&&s.relic.wave&&!s.relic.cut){
  light(c,...point(plug,159),105,'#ffaf3d',.54+.33*Math.cos(t*6))
  for(const a of s.ships)if(a.bastion&&a.hp>0&&!(a.jammed>t)){
   const dx=plug.x-a.x,dy=plug.y-a.y
   for(let j=0;j<8;j++){
    const f=(t*.46+j/8)%1
    light(c,...point({x:a.x+dx*f,y:a.y+dy*f},67+f*97),17,'#ffb34e',.87)
   }
  }
 }
 if(live)for(const a of s.ships)if(a.guardian&&a.hp>0&&visible(a,65)){
  const [x,y]=point(a,a.z)
  line(c,x,y,x-a.vx*.12,y-a.vy*.12,'#fc8854',1.25)
  light(c,x,y,18,'#f95818',.68)
 }
 for(const a of s.ships)if(a.bastion&&a.hp>0){
  obj('watcher:0:1',a,82,36,t*.2)
  light(c,...point(a,98),94,a.jammed>t?'#78ffe5':'#ff6114',.8)
  if(a.windup){
   const b=a.windup
   beam(a,b,'#ff815a',2.2);light(c,...point(b),151,'#ff4512',.53)
   for(let j=0;j<16;j++){
    const u=j*PI/8+t,r=139*Math.min(1,Math.max(.15,b.t-t))
    line(c,...point({x:b.x+r*cos(u),y:b.y+r*sin(u)},5),...point({x:b.x+(r-20)*cos(u),y:b.y+(r-20)*sin(u)},5),'#ffc36d',3)
   }
  }
 }
}
