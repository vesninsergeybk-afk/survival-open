import {geometry as rockMesh} from './yard.mjs'
import {bases} from './outposts.mjs'
import {texture} from './textures.mjs'
import {upheaval} from './heat-art.mjs'
import {coastline,buried} from './leviathan.mjs'
import {shelf as blocksBeam} from './bedrock.mjs'
import {occluded as deckWall} from './colossus.mjs'
import {expeditionArt,planet,preparePit} from './expedition-art.mjs'
import {localTrees,intensity} from './biosphere.mjs'
import {daylight,shadows,gravel,caldera,localLights,strata,shafts,wreckage,flush} from './daylight.mjs'
import {charcoal,fieldArt} from './wildland-art.mjs'
import {fires,fireReady,spindrift} from './combustion.mjs'
import {leviathan} from './abyss.mjs'
import {decorate,drawTree} from './biomes.mjs'
import {Pyro,painted,shadow,terrain,scar,grade,reaction} from './pyro.mjs'
import {rackTarget} from './salvo.mjs'
import {salvoArt,threat} from './salvo-art.mjs'
import {guardian,otherSide,phenomenon} from './chorus.mjs'
import {iva,scene,busy,nano,anchor} from './wings.mjs'
import {View,ready,art,line,disk,ring,light,label} from './view.mjs'
import {clamp} from './flight.mjs'
import {peaks,shore,extent} from './atlas.mjs'
import {woodland,dock,cache,pad,zones,ruins,context,dist,target,count,relays,rockAt,lock} from './delta.mjs'
import {Basin} from './water.mjs'
import {weather,spray} from './squall.mjs'
const {cos,sin,abs,PI,hypot,min,max,floor,atan2}=Math
import {settling} from './strata.mjs'
const image=new Image(),south=new Image(),east=new Image()
export const loaded=Promise.all([ready,texture(image,'art/delta.webp'),painted,fireReady,texture(south,'art/south.webp'),texture(east,'art/strait.webp')]).then(([a,,b])=>a&&b,()=>false)
const ice='#86eeff',gold='#ffd77b',red='#ff5a47',violet='#ff81dd'
const sat=x=>clamp(x,0,1),rad=PI*2
const offset=(o,a,r)=>({x:o.x+cos(a)*r,y:o.y+sin(a)*r})
function camera(v,s,dt){
 const l=v.lens,p=s.p,e=s.ending||0,cut=s.entryScene
 const h=s.hive,film=scene(h),memory=h.stage==='flight'||h.stage==='lesson'
 const chase=v.chase&&!v.overview&&!e&&!cut&&!film&&!memory&&!anchor(h)
 v.inside=chase&&v.cockpit&&!nano(h)
 const fresh=l.state!==s
 if(fresh){l.state=s;l.x=p.x;l.y=p.y;l.zoom=v.zoom;l.yaw=chase?-PI/2-p.dir:0}
 const k=1-Math.exp(-dt*8),wide=min(v.w/1000,v.h/630,1.66)
 let X=p.x,Y=p.y,yaw=0,z=v.zoom,pitch=.67
 if(film){
  const age=s.t-h.since
  X=iva.x;Y=iva.y;z=1.55+.104*sin(age*.63);pitch=.81+.12*cos(age*.61);yaw=.16*age
 }else if(anchor(h)){
  X=p.x;Y=p.y;z=.62*v.zoom;pitch=.47
  if(v.bombSight)z=min(z,.33*v.zoom)
 }else if(memory){
  X=iva.x+(p.x-iva.x)*.49;Y=p.y-61;z=.85*v.zoom;pitch=.57
 }else if(chase){
  yaw=-PI/2-p.dir;pitch=1.13-.14*s.lift
  z=min(2.15,v.zoom*1.35)
  if(v.inside){pitch=1.27;z=min(2.4,v.zoom*1.56);l.yaw=yaw;l.x=X;l.y=Y}
 }else if(cut){
  const approach=sat(1-cut/2)
  const close=sat((cut-1.6)/3.1)*(s.rescued?0:1)
  X=236+86*close;Y=220+101*approach-131*close
  z=1.42-.35*approach+.42*close;pitch=.88+.16*close;yaw=-.27+.24*close
 }else if(e){
  X=e<13?0:-131;Y=235;z=e<5?1.56:e<11?1.09:.785;yaw=.35*sin(.25*e);pitch=.89
  if(e>22){X=0;Y=300;z=1.28;pitch=1.03}
 }else{
  X+=p.vx*.48;Y+=p.vy*.48;pitch+=.13*max(0,z-1)
  if(s.fireDemo&&s.t<9&&!v.reduce){
   const f=sat((9-s.t)/4)*sat(1-hypot(p.x-1870,p.y-559)/260)
   X-=(77+116*sat((4.8-s.t)/1.9))*f;Y-=141*f
   if(fresh){l.x=X;l.y=Y}
  }
 }
 if(s.mission?.phase==='rise'&&!v.reduce){
  const a=s.t-s.mission.since,b=sat(a/2.5)*sat((11-a)/2.4)
  X*=1-b;Y+=(s.mission.cy-Y)*b;z+=(.56-z)*b;pitch+=.15*b
 }else if(s.mission?.phase==='boss'&&!chase&&!anchor(h)){
  const b=s.mission.boss,d=hypot(b.x-p.x,b.y-p.y)
  const f=sat((1130-d)/460)
  X+=((b.x+p.x)*.5-X)*.69*f;Y+=((b.y+p.y)*.5-Y)*.69*f;z*=1-.32*f
 }
 if(v.overview){
  X=p.x;Y=p.y;z=min(z,.72);pitch=.8;yaw=l.yaw
  if(v.frameLock){z=l.zoom;X=l.x;Y=l.y}
 }
 if(v.bombSight&&!anchor(h)&&!chase)z=min(z,.77*v.zoom)
 if(fresh&&(film||memory)){l.x=X;l.y=Y;l.yaw=yaw;l.zoom=z}
 l.yaw+=atan2(sin(yaw-l.yaw),cos(yaw-l.yaw))*min(1,dt*10)
 l.x+=(X-l.x)*k;l.y+=(Y-l.y)*k
 l.zoom+=(z-l.zoom)*k;l.pitch=pitch;l.c=cos(pitch);l.d=sin(pitch);l.u=cos(l.yaw);l.v=sin(l.yaw)
 l.w=v.w;l.h=v.h;l.scale=max(anchor(h)?.155:.29,wide*l.zoom*(1-s.lift*.12))
 l.hull=.59+.19*sat(l.zoom-1)+(chase?.13:0)
 const shake=v.reduce||v.overview?0:min(v.shake,5)
 l.ox=v.w*.5+shake*sin(s.t*77);l.oy=v.h*(v.inside?.86:chase?.692:.52)+shake*cos(s.t*81)
 if(film)l.oy=v.h*(.454+sat((s.t-h.since-2.2)*.31)*(h.stage==='gift'?.14:0))
 if(e>23)l.oy-=(s.p.z-43)*l.d*l.scale*.71
 s.viewRange=hypot(v.w*.56,v.h*(chase?.77:.59)/l.c)/l.scale+130
}
function oval(c,x,y,w,h,col){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,.44,0,rad);c.fill()
}
function stranded(g,obj,a,t){
 const k=a.big?1.4:1
 g.save();g.lineCap='round'
 for(const side of [-1,0,1]){
  const off=side*12*k
  line(g,a.startX,a.startY+off,a.x,a.y+off,side?'#2917089c':'#100f11c4',k*(side?5:12))
 }
 g.restore()
 obj(a.big?'ark':'corsair:'+(a.type==='interceptor'?1:a.type==='jammer'?2:a.type==='guard'?3:a.type==='flank'?4:0),a,a.big?1.26:.78,4*k,a.dir+PI/2,2.88,.18,0,[.39,.33,.31])
}
function meteor(c,[x,y],[u,v],t,r){
 const length=hypot(u-x,v-y)
 c.save();c.translate(x,y);c.rotate(atan2(v-y,u-x))
 c.globalCompositeOperation='lighter'
 for(let i=0;i<3;i++){
  const w=r*(1-i*.32),h=length*(1-i*.17)
  const g=c.createLinearGradient(0,0,h,0)
  g.addColorStop(0,['#f2420eae','#ff6b10ce','#fffbc4'][i])
  g.addColorStop(.58,['#dd251246','#fc572267','#f698236b'][i])
  g.addColorStop(1,'#be1f0000')
  c.fillStyle=g;c.beginPath();c.moveTo(0,-w)
  for(let j=1;j<=16;j++){
   const k=j/16
   c.lineTo(k*h,-w*(1-k)*(.97+.21*sin(j*6.86-t*19)))
  }
  for(let j=16;j>=0;j--){
   const k=j/16
   c.lineTo(k*h,w*(1-k)*(1.12+.31*cos(j*13.9-t*20)))
  }
  c.closePath();c.fill()
 }
 for(let i=0;i<19;i++){
  const age=(t*1.35+i*.173)%1,q=sin(i*54)*r*(.55+age*1.5)
  c.globalAlpha=1-age
  line(c,age*length,q,age*length+14+8*sin(i),q*1.1,'#ff822d',1.8)
 }
 c.restore()
}
// A display locked to 30 Hz is not automatically overloaded. Enlarge the water
// grid first; preserve pixel density and every simulation setting until that fails.
export function sampleDetail(v,dt){
 // The renderer replaces its canvas if the WebGL context is lost mid-flight.
 // The replacement inherits the old pixel dimensions, even in manual Economy.
 if(v.render.cpu){
  if(v.quality!==1&&(v.detailCanvas!==v.render.canvas||v.quality===0&&!v.eco)){
   v.detail=null;v.eco=true;v.resize()
  }
  return
 }
 if(v.quality!==0||!(dt>0)||!Number.isFinite(dt))return
 const a=v.detail||(v.detail={level:v.eco?2:0,bad:0,good:0,cool:0,recover:9})
 const elapsed=min(dt,.13), ms=v.drawMs||0
 a.cool=max(0,a.cool-elapsed)
 const bad=dt>.038||(dt>.022&&ms>16)
 // An inexpensive, stable ~30 Hz frame can also earn a cautious quality probe.
 const headroom=dt<.021&&ms<14?1:dt>=.029&&dt<.036&&ms<9?.35:-4
 a.bad=max(0,a.bad+(bad?elapsed:-2*elapsed))
 a.good=max(0,a.good+headroom*elapsed)
 let next=a.level
 if(!a.cool&&a.level<2&&a.bad>.75)next++
 else if(!a.cool&&a.level>0&&a.good>a.recover)next--
 if(next===a.level)return
 if(next>a.level&&a.promoted){
  // If a quality probe could not hold, wait longer before attempting another.
  a.recover=min(60,a.recover*2);a.promoted=false
 }else if(next<a.level)a.promoted=true
 a.level=next;a.bad=a.good=0;a.cool=next===2?3:1.5
 if(!!v.eco!==(next===2)){v.eco=next===2;v.resize()}
}
export class DeltaView extends View{
 constructor(c){
  super(c);this.zoom=1.04;this.chase=false;this.basin=new Basin()
 }
 resize(){super.resize();this.detailCanvas=this.render.canvas}
 reset(){super.reset();this.pyro=new Pyro();this.cloud=null}
 add(e){
  if(this.pyro.add(e,this))return
  if(e.type==='rail'&&e.q<.4)e={...e,q:.13}
  super.add(e)
 }
 draw(s,dt){
  sampleDetail(this,dt)
  if(s.mission&&!s.mission.orbit&&!this.pitWarming){
   this.pitWarming=true
   if(typeof requestIdleCallback==='function')requestIdleCallback(preparePit,{timeout:2000})
   else setTimeout(preparePit,260)
  }
  const drawStart=performance.now()
  camera(this,s,dt)
  const l=this.lens,c=this.c,g=this.sky,w=this.w,h=this.h,p=s.p,t=s.t,R=this.render,z=l.scale,H=p.z,e=s.ending||0
  const lod=!this.eco&&!R.cpu&&z>.78?':1':''
  const obj=(key,o,r,height=0,angle=0,roll=0,pitch=0,flash=0,tint)=>R.object(key,o.x,o.y,r,angle,roll,pitch,height-H,flash,tint,o===p&&typeof key!=='string')
  const point=(o,height=o.z??0)=>[o.x-l.v*(height-H)*l.d/l.c,o.y-l.u*(height-H)*l.d/l.c]
  const beam=(a,b,col,width)=>line(c,...point(a),...point(b),col,width/z)
  const inView=(o,m=220)=>abs(o.x-l.x)<s.viewRange+m&&abs(o.y-l.y)<s.viewRange+m
  const screen=()=>c.setTransform(this.dpr,0,0,this.dpr,0,0)
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height)
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#153e43';g.fillRect(0,0,g.canvas.width,g.canvas.height)
  this.shake=max(0,this.shake-dt*28);this.red=max(0,this.red-dt)
  daylight(this,s);R.begin(l);this.impact.lights(s,R);localLights(this)
  if(s.armed&&!s.siegeUnlocked&&s.rocks.length&&!e&&!s.entryScene&&!scene(s.hive)){
   const a=s.rocks.reduce((a,b)=>dist(p,b)<dist(p,a)?b:a)
   if(inView(a))obj('siegekit',{x:a.x+36,y:a.y+17},24,0,.4)
  }
  if(e>25.4){this.escape(s);this.drawMs=performance.now()-drawStart;return}
  this.plane(c);this.plane(g)
  const hq=s.hive,mirrored=hq.stage==='flight'||hq.stage==='lesson'
  if(mirrored)otherSide(this,s,obj,point,beam)
  else{
  const ground=!s.mission||!s.mission.orbit&&l.y>=-5330
  if(ground){
  g.save();g.translate(l.v*H*l.d/l.c,l.u*H*l.d/l.c)
  // Tile the hinterland well beyond the navigable frontier.
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   if(abs(i*extent*2-l.x)>extent+s.viewRange+500||abs(j*extent*2-l.y)>extent+s.viewRange+500)continue
   g.save();g.translate(i*extent*2,j*extent*2);g.scale(i?-1:1,j?-1:1);g.drawImage(image,-extent,-extent,extent*2,extent*2);if(south.naturalWidth)g.drawImage(south,-extent,extent-1462.5,extent*2,1462.5);g.restore()
  }
  if(east.naturalWidth&&l.x+s.viewRange+1800>extent)for(let j=-1;j<=1;j++){
   g.save();g.translate(0,j*extent*2);g.scale(1,j?-1:1);g.drawImage(east,4050,-extent,4446,9216);g.restore()
  }
  terrain(this,s)
  strata(this,s)
  this.pyro.lights(s,this)
  if(e<23){
   const lake=this.basin.mesh(s,l,this.eco||this.quality===0&&this.detail?.level===1)
   gravel(g,lake.banks,l)
   R.water(lake)
  }
  shadows(this);decorate(this,s,obj,inView);charcoal(g,s,inView)
  for(const a of s.scars)if(inView(a)){
   scar(g,a,t)
   if(a.hulk)stranded(g,obj,{...a,...a.hulk},t)
   if(a.beam){
    const glow=sat(1-(t-a.t)/7)
    for(let i=0;i<8;i++){
     const x=a.x+sin(a.x+i*8)*14,y=a.y+(i-4)*6
     light(g,x,y,18,'#ff4014',glow*.52)
     if(glow>.2)line(g,x-4,y,x+7*cos(i),y+9,'rgba(255,154,61,'+.8*glow+')',3)
    }
   }
   if(a.wreck){
    const age=t-a.t
    for(let i=0;i<(this.eco?4:9);i++){
     const u=i*2.39+a.x,d=a.r*(.057+.038*i),x=a.x+d*cos(u),y=a.y+d*sin(u)
     if(shore(x,y)<0)continue
     const f=sat(age*1.35),size=(a.r*.141+2)/(1+.24*i)
     const b={x:a.x+d*cos(u)*f,y:a.y+d*sin(u)*f}
     oval(g,b.x,b.y,size*1.31,size*.61,'#160d0aba')
     obj('shard:'+i%2,b,size,size*.2+f*(1-f)*a.r*.84,u+f*3,2*f+i*.34,f*4+i,0,[.48,.35,.29])
    }
   }
   if(a.burn){
    light(g,a.x,a.y,a.r*1.12,'#ff540c',intensity(a,t)*(.72+.08*sin(t*16)))
   }
  }
  for(const [j,[x,y,r,height]] of peaks.entries()){
   if(!inView({x,y},r*3))continue
   if(!j&&s.broken){
    caldera(this,s,obj,x,y,r)
    continue
   }
   obj(settling(j,s.terrain?.[j],t),{x,y},r,0,0,0,0,0,y<-1500?[1.09,.73,.68]:[1,1,1])
  }
  if(!s.mission)for(const b of bases)if(inView(b,256)){
   const w=s.forts?.[b.k],f=w?.down?1:w?.fall?sat((s.t-w.fall)/1.24)**2:0
   light(g,b.x+23,b.y+38,188,'#0b1214',.85)
   obj('works:'+b.k+lod,b,121,-62*f,.12*b.k,.42*f,-.55*f)
   if((b.k===1||b.k===4)&&!f){
    const u=.12*b.k,x=b.x+121*(-.49*cos(u)+.88*sin(u)),y=b.y+121*(-.49*sin(u)-.88*cos(u))
    obj('aerial:0',{x,y},69,181,t*.89)
    light(c,...point({x,y},186),39,'#ffb851',.5+.32*sin(4*t))
   }
   if(w?.down){for(let j=0;j<18;j++)obj('rock:'+j%6+':2',{x:b.x-65+138*cos(j*71),y:b.y+110*sin(j*6.66)},21+20*cos(j),4,j,j*.18)}
   else light(c,...point(b,57),59,'#ff934c',.41+.34*sin(t*4))
  }
  if(!s.mission)for(const b of bases){
   const w=s.forts?.[b.k]
   if(!w||w.down||w.arc<t||!w.arc||!inView(b,630))continue
   const other=s.ships.find(a=>a.id===w.repair)
   if(!other)continue
   const from={...b,z:62},u=t*1.35%1
   beam(from,other,'#3df8e548',5)
   beam(from,other,'#b3fbf9c8',1.25)
   light(c,...point({x:b.x+(other.x-b.x)*u,y:b.y+(other.y-b.y)*u,z:62+(other.z-62)*u}),18,'#60fff5',.88)
  }
  coastline(this,s,obj,point,beam,inView)
  upheaval(this,s,obj,inView,point)
  this.forest=woodland(s)
  localTrees(this.forest,l.x,l.y,s.viewRange+100,(a,j)=>{
   if(bases.some(b=>abs(a.x-b.x)<145&&abs(a.y-b.y)<120))return
   if(buried(a.x,a.y)&&j%19)return
   const fallen=s.felled?.[j]
   const age=t-(fallen?.t??Infinity),f=sat(age/(fallen?.duration||.64))
   const bend=f<1?f*f*(1.17-.17*f):1-.07*Math.exp(-12*(age-(fallen?.duration||.64)))*abs(sin(21*(age-(fallen?.duration||.64))))
   drawTree(this,s,obj,a,j,bend,fallen?.dir??a.a)
  })
  for(const a of s.skids||[])stranded(g,obj,a,t)
  if(s.beast&&inView(s.beast,245))shadow(g,{...s.beast,z:55},86)
  for(const a of [p,...s.ships]){
   if(a.roost||!inView(a)||shore(a.x,a.y)<0)continue
   let r=a.r+2
   if(a!==p||!nano(hq))shadow(g,a,r)
  }
  g.strokeStyle='#ffae48';g.lineWidth=3/z;g.setLineDash([19,12]);if(!s.mission)g.strokeRect(-s.wx,-s.wy,s.wx+7260,2*s.wy);g.setLineDash([])
  for(const q of [dock,pad,zones[1]])if(inView(q))shadow(g,{...q,z:16},q===pad?145:108)
  for(const b of s.blocks)if(b.hp>0&&inView(b)){
   shadow(g,{...b,z:11},b.r)
   obj('box:0'+lod,b,b.r,0,0,0,0,0,b.powder?[1.65,.53,.27]:[1,1,1])
   if(b.powder)light(g,b.x,b.y,42,red,.66)
  }
  for(const a of s.rocks){obj('vein:'+a.idx,a,a.r,29,a.idx);light(g,a.x,a.y,a.glassUntil>t?131:68,a.glassUntil>t?'#53ffef':gold,.67)}
  obj('wreck',{x:67,y:3084},68,0,.81)
  obj('dock',dock,104,0,0,0,0,s.operation==='dock'?sin(s.t*12)*.15+.23:0)
  if(!s.armed)obj('cell',cache,31,20+6*sin(3*t),t)
  obj('mast',zones[2],65);obj('vault',zones[1],160);if(s.cells[0].free)obj('wreck',zones[0],110)
  for(const [j,o] of ruins.entries())obj(s.found.includes(j)?'wreck':j%2?'mast':'dock',o,71,0,j*.9)
  for(const o of s.cells)if(o.free&&s.carrying!==o.i&&!s.delivered[o.i])obj('cell',o,28,29+6*cos(t*3),t)
  this.platform(s,obj,point,beam)
  g.restore()
  }
  if(s.mission)expeditionArt(this,s,obj,point,beam,inView)
  for(const a of s.zonesFX||[]){
   const col=a.type==='cover'?ice:a.type==='nest'?gold:'#78ffd9'
   const [x,y]=point(a,3)
   light(c,x,y,a.r,col,.28)
   for(let i=0;i<12;i++){
    const u=i*.5236,r=a.r*(.81+.06*sin(3*t))
    line(c,x+r*cos(u),y+r*sin(u),x+r*cos(u+.18),y+r*sin(u+.18),col,2/z)
   }
   if(!this.clean)label(c,...point(a,55),a.type==='cover'?'ЗАВЕСА':a.type==='nest'?'РОЙ +4 с':'РЕМОНТ',col,13/z)
  }
  for(const o of s.drops)obj('shard:2',o,8,29,t*4,t,t)
  for(const o of s.pods){
   const off=o.mutedUntil>t
   obj('emplacement:1'+lod,o,33*sat((t-o.born)*1.6),22,o.dir+PI/2,0,0,0,off?[.58,.45,.44]:undefined)
   const [u,h]=point(o)
   if(off){
    ring(c,u,h,32,'#ff815e',3/z,(o.mutedUntil-t)/2.8)
    line(c,u-15,h-15,u+15,h+15,'#ffb888',2/z)
    line(c,u+15,h-15,u-15,h+15,'#ffb888',2/z)
   }else if(o.interceptAt>t){
    ring(c,u,h,31,'#70fff1',2/z,(o.interceptAt-t)/.32)
   }
  }
  if(s.mods[2].includes(2)&&s.pods.length===2&&!s.pods.some(o=>o.mutedUntil>t)&&!blocksBeam(s,...s.pods)&&!deckWall(s,...s.pods))beam(...s.pods,'#59ffb6',3)
  if(ground)guardian(this,s,obj,point,beam)
  if(e<23&&!scene(hq)&&ground){
   spray(this,s);spindrift(this,s);wreckage(this,s,obj,point);fieldArt(this,s,point,inView);fires(this,s,obj,point,dt);flush(this,s,point)
  }
  if(s.wingEnd>t)for(const id of s.wingTargets||[]){
   const a=s.ships.find(a=>a.hp>0&&a.id===id)
   if(!a)continue
   const age=t-s.wingEnd+3.3,k=Math.min(1,age*3)
   for(let j=0;j<12;j++){
    const u=j*2.4+t*4,r=34+15*Math.cos(u*2)
    const o={x:p.x*(1-k)+a.x*k+r*Math.cos(u),y:p.y*(1-k)+a.y*k+r*Math.sin(u)}
    obj('shard:1',o,9,a.z+18*Math.sin(t*7+j),u)
    light(c,...point(o,a.z),13,'#5fffee',.66)
   }
  }
  for(const a of [...s.ships,...s.friends])if(!a.bastion&&!a.ancient&&!a.roost&&!a.port&&inView(a)){
   const {body,turn,roll,pitch,flash:F}=reaction(this,s,a,point),kind=a.type
   const tint=a.stun>t?[.46,1.4,1.9]:a.garrison?[[1.55,.91,.64],[.58,1.51,1.48],[1.68,1.41,.7],[1.32,.82,1.54],[.6,1.5,2],[1.9,.97,.55],[1.6,.6,.87]][a.garrison-1]:a.escort?[1.38,.8,.58]:undefined
   if(a.paintUntil>t&&a.hp>0&&!(a.stun>t||a.jammed>t)){
    const o={x:p.x+p.vx*.12,y:p.y+p.vy*.12,z:p.z}
    beam(a,o,'#ffb55394',1.14)
    const f=t*1.93%1
    light(c,...point({x:a.x+f*(o.x-a.x),y:a.y+f*(o.y-a.y)},a.z+f*(o.z-a.z)),16,'#ff8b41',.92)
   }
   if(a.weld>t||a.escortShield>t){
    const patch=a.weld>t,q=s.ships.find(b=>b.id===(patch?a.toPatient:a.warden))
    if(q&&q.hp>0&&!(a.jammed>t||q.jammed>t||q.stun>t||a.stun>t)){
     const col=patch?'#54ffca':'#b8a2ff'
     beam(a,q,col+'40',4);beam(a,q,col+'cd',1.1)
     const f=t*1.37%1
     light(c,...point({x:a.x+f*(q.x-a.x),y:a.y+f*(q.y-a.y)},a.z+f*(q.z-a.z)),21,col,.86)
    }
   }
   if(a.droneMark>t||a.markedRail>t||a.tracer>t||a.primedAt>t)light(c,...point(a,a.z+14),54,a.droneMark>t?'#80ffb1':'#96c4ff',.67)
   if(kind==='walker'){
    obj('walker:'+floor((a.stride||0)*8)%8+lod,body,a.heavy?44:35,0,turn,roll*.37+(a.bank||0),pitch*.68,F,tint)
    if(a.heavy){
     const dt=t-(a.snapAt??-1),charge=a.lock?.claw?1-sat((a.lock.end-t)/.53):0
     const extension=dt<.42?sat((.42-dt)/.31):.27*charge+.73*sat((charge-.77)/.23)
     obj('pincer:'+Math.round(extension*8),body,1,0,turn,0,0,F,tint)
    }
   }
   else if(kind==='core')obj('citadel',a,111,0,0,0,0,F)
   else if(kind==='gun')obj('emplacement:2'+lod,body,a.fort?65:a.relay?48:36,a.fort?51:21,turn,0,pitch*.26,F,a.relay?[.69,1.5,2]:tint)
   else if(kind==='bird'||a.bird)obj('raptor:'+floor(a.beat??(t*17+(a.id||0)))%8+lod,body,a.bird?28:23,a.z+4*sin(t*3+(a.id||0)),turn,roll+(a.bank||0),pitch-.14*(a.thrust||0),F,a.bird?[.35,2.4,2]:tint)
   else{
    const carrier=kind==='carrier',key=kind==='interceptor'?1:kind==='jammer'?2:kind==='guard'?3:kind==='flank'?4:0
    const throttle=a.thrust||0,dir=turn-PI/2
    const bank=roll+(a.bank||0)+(a.spin||0)+.032*sin(t*2+a.id)
    obj(carrier?'ark':'corsair:'+key+lod,body,carrier?1.31:.78,a.z,turn,bank,pitch+(a.tilt||0)-throttle*.105,F,tint)
    if(a.special)obj('equipment:'+({eye:0,tug:1,warden:2}[a.special]),body,23,a.z+6,turn,bank,pitch+(a.tilt||0),F)
    const col=key===1?'#ff3e86':key===4?'#ffc554':key===2?'#fd9b43':'#ff6231'
    if(!(a.stun>t))for(const i of [-1,1])for(const side of key===4?[8,20]:[carrier?24:8]){
     const d=carrier?40:side===20?17:14
     const x=body.x-d*cos(dir)+i*side*sin(dir),y=body.y-d*sin(dir)-i*side*cos(dir)
     const q=point({x,y},a.z+bank*i*side),len=(carrier?1.85:1)*(4+throttle*(17+3*sin(t*32+a.id)))
     const tail=point({x:x-len*cos(dir)+(s.windX||0)*.036,y:y-len*sin(dir)+(s.windY||0)*.036},a.z+bank*i*side)
     line(c,...tail,...q,col+'8b',carrier?6:3)
     line(c,...tail,...q,'#ffecbb',carrier?2.5:1.3)
     light(c,...q,14+11*throttle,col,.54+throttle*.23)
    }
   }
   const [x,y]=point(body)
   if(a.courier&&!this.clean){
    for(const j of [0,1])for(const side of [1,-1])line(c,x,y-a.r-20/z-j*7/z,x+side*9/z,y-a.r-13/z-j*7/z,'#ffcb71',2.4/z)
   }
   if(a.jammed>t&&s.pulseReport?.hit.includes(a.id)){
    const r=(a.r+8)+2*sin(t*12)
    if(t-s.pulseReport.t<.27)beam(s.pulseReport,a,'#7df6ff88',1.8/z)
    for(const k of [-1,1]){
     const h=x+r*k
     line(c,h,y-7/z,h,y+7/z,'#7cffff',2.4/z)
     line(c,h,y-7/z,h-5*k/z,y-12/z,'#a5efff',2/z)
     line(c,h,y+7/z,h-5*k/z,y+12/z,'#a5efff',2/z)
    }
    const l=15/z
    line(c,x-l,y+r,x-l+2*l*sat((a.jammed-t)/3.9),y+r,'#76ffef',2/z)
   }
   if(!this.clean&&(a.magnetic>t||a.telemetry>t||a.corona>t||a.hound>t)){
    const col=a.magnetic>t?'#ffbc5f':ice
    for(const k of [-1,1])line(c,x+k*(a.r+3),y-6/z,x+k*(a.r+3),y+6/z,col,2.1/z)
   }
   if(kind==='gun'||kind==='walker'||kind==='core'){
    const charge=a.lock?sat(1-(a.lock.end-t)/.83):0
    const r=kind==='core'?0:a.r*.84,dir=turn-PI/2
    const lamp=point({x:body.x+cos(dir)*r,y:body.y+sin(dir)*r},a.z+(kind==='core'?35:10))
    light(c,...lamp,(kind==='core'?44:14)+charge*36,a.relay||kind==='core'&&relays(s)?ice:'#ff572d',.41+.38*charge+.12*sin(5*t))
    if(charge>0)disk(c,...lamp,charge*5,'#fff3c9')
   }
   if(kind==='core'&&relays(s)){ring(c,x,y,125,'#74cbff',3/z);disk(c,x,y,122,'#68deff33')}
   if(a.relay)beam(a,{...zones[0],z:64},'#56edff8c',1.7)
   if(!this.clean&&a.hp<a.max&&kind!=='bird'){
    const top=y-1.23*a.r-15/z
    line(c,x-13/z,top,x+13/z,top,'#121b27af',3.3/z)
    line(c,x-13/z,top,x+(26*a.hp/a.max-13)/z,top,a.cracked?'#ff883e':'#ffcec0',1.73/z)
   }
   if(!this.clean&&!a.bird&&kind!=='bird'&&kind!=='core'){
    ring(c,x,y,a.r+5/z,a.z>95?'#ff8de1':'#ffb38b',1.7/z,.26,t*.38)
    if(a.z>95){line(c,x-4/z,y-28/z,x,y-35/z,'#ffa1ed',2/z);line(c,x,y-35/z,x+4/z,y-28/z,'#ffa1ed',2/z)}
   }
   if(a.lock?.claw){
    const [cx,cy]=point(a,s.p.z),k=1-sat((a.lock.end-t)/.53)
    c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,146,a.dir-.84,a.dir+.84);c.closePath()
    c.fillStyle='#ff4b2639';c.fill();c.strokeStyle='#ff9f3c';c.lineWidth=2/z;c.stroke()
    c.beginPath();c.arc(cx,cy,146*k,a.dir-.84,a.dir+.84);c.strokeStyle='#fff0c7';c.lineWidth=3/z;c.stroke()
   }else if(a.lock?.suppress!=null){
    c.setLineDash([6/z,3/z]);beam(a,a.lock,'#ff9142',2.4);c.setLineDash([])
    ring(c,...point(a.lock),35,'#ffd07e',3/z,sat((a.lock.end-t)/.81))
   }else if(a.lock?.ordnance){
    const type=a.lock.ordnance,col=type==='ion'?'#d282ff':type==='fan'?'#ff9b52':'#fff6b8'
    const k=sat(1-(a.lock.end-t)/.94)
    const v=Math.atan2(a.lock.y-a.y,a.lock.x-a.x)
    const n=type==='fan'?2:0
    for(let i=-n;i<=n;i++){
     const end=i===0?a.lock:{x:a.x+349*cos(v+i*.195),y:a.y+349*sin(v+i*.195),z:a.lock.z}
     beam(a,end,col+'79',(.6+k*1.1)/z)
    }
    light(c,...point(a),14+24*k,col,k)
   }else if(a.lock?.fixedPoint){
    const q=point(a.lock)
    disk(c,...q,108,'#ff440b36');ring(c,...q,108,'#ff713a',2/z)
    ring(c,...q,108*sat((a.lock.end-t)/1.18),'#ffdfaa',1.8/z)
   }else if(a.lock){c.setLineDash([7/z,6/z]);beam(a,a.lock,'#ff553fcc',1.8);c.setLineDash([]);ring(c,...point(a.lock),23+24*sat(a.lock.end-t),red,2/z)}
  }
  for(const ev of s.net.radioEvents||[])if(inView(ev.from)){
   const k=sat((t-ev.at)*1.75),a=ev.from,b=ev.to
   beam(a,b,'#ffb16e91',1.55)
   disk(c,...point({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k}),5/z,'#ffdc89')
  }
  if(s.echo&&!e){
   const b=s.echo,u=sat((b.until-t)/3)
   obj('hero:-1:1:azure',b,.64,b.z,b.dir+PI/2,0,0,.26,[.3,1.9,1.9])
   ring(c,...point(b),42,ice,2/z,u,t)
   for(let j=0;j<4;j++)ring(c,...point(b,b.z+j*6),37+5*sin(5*t+j),'#5fffee6b',1.8/z,u,t*2+j*.4)
  }
  if(s.ally&&e<23){
   const b=s.ally
   obj('dart',b,.78,b.z,b.dir+PI/2,0,0,0,[.38,1.8,1.9])
   ring(c,...point(b),29,ice,2/z,.7)
   if(s.entryScene)beam(p,b,'#96fcfd91',4)
  }
  if(s.orbital){
   const b=s.orbital,[x,y]=point(b)
   disk(c,x,y,188,'#31cfff27');ring(c,x,y,188,ice,3/z)
   ring(c,x,y,188*sat((b.until-t)/2.6),gold,2/z)
  }
  if(s.strike){
   const b=s.strike,u=sat((b.until-t)/2.18),[x,y]=point(b)
   disk(c,x,y,153,b.back?'#45ffbc4c':'#ff401526');ring(c,x,y,153,red,2/z);ring(c,x,y,153*u,gold,2/z)
   for(let j=0;j<4;j++)ring(c,x,y,159,'#fff1c1',4/z,.08,t*1.6+j*PI/2)
  }
  if(s.lastStrike&&t-s.lastStrike.t<.4){
   const a=s.lastStrike
   beam(a,{...a,x:a.x-245,z:1900},'#ff7647ae',37);beam(a,{...a,x:a.x-245,z:1900},'#fff8d4',9)
  }
  leviathan(this,s,obj,point)
  for(const b of s.shots)if(inView(b)){
   if(b.comet){
    for(let j=1;j<b.trail.length;j++)beam(b.trail[j],b.trail[j-1],'#46b8ff9f',10-j*.7)
    light(c,...point(b),58,'#00aaff',1.6);disk(c,...point(b),6,'#efffff')
   }else{
    const col=b.ordnance==='ion'?'#cc73ff':b.ordnance==='needle'?'#fcfbd4':b.aa?'#ff64dc':'#ff5d21'
    if(b.ordnance==='ion'){light(c,...point(b),38,col,.9);disk(c,...point(b),7/z,col)}
    beam(b,{...b,x:b.x-b.vx*.085,y:b.y-b.vy*.085},col,4)
    disk(c,...point(b),4/z,'#fff6bb');light(c,...point(b),24/z,col)
   }
  }
  for(const a of s.links){beam(a,{x:a.x2,y:a.y2,z:a.z2},a.col,2.3);light(c,...point({x:a.x2,y:a.y2,z:a.z2}),25,a.col)}
  if(s.carrying>=0){let a=offset(p,p.dir+PI,56);a.z=p.z-14;obj('cell',a,16,a.z,t);beam(p,a,ice,2)}
  if(!s.fixed){
   ring(c,p.x,p.y,25+4/z,'#ffa759be',1.8/z,.67,-1.23)
   for(let j=0;j<22;j++){
    let age=(t*1.1+j/22)%1
    let x=p.x-(28+36*age)*cos(p.dir)-p.vx*age*.54+sin(j*3)*age*13,y=p.y-28*sin(p.dir)-p.vy*age*.54-age*17
    c.globalAlpha=(1-age)*.53;disk(c,x,y,4+12*age,j%2?'#17202b':'#525458')
   }
   c.globalAlpha=1;if(s.sputter)light(c,p.x-14*cos(p.dir),p.y-14*sin(p.dir),24,'#ff6227')
  }
  
  }
  if(!this.inside&&!nano(hq)&&(!hq.fold||t-hq.fold>.55))this.player(s,dt)
  if(!e&&!s.entryScene)phenomenon(this,s,obj,point,beam,dt)
  if(!e&&!s.entryScene&&!scene(hq))salvoArt(this,s,obj,point,dt)
  this.pyro.solids(s,this,obj,dt)
  this.impact.solids(s,this,dt);R.end()
  this.impact.paint(this,dt,art.plume)
  this.pyro.paint(s,this)
  this.impact.field(s,this);this.effects(dt)
  if(s.progress)ring(c,p.x,p.y,49/z,ice,4/z,s.progress)
  if(s.acid){
   const a=s.acid
   const pos=point(a,0),u=sat(1-(a.land-t)/2.2)
   c.save();c.globalAlpha=(a.water?.18:.38)*sat((a.end-t)*2)
   disk(c,...pos,105,a.hit?'#9bff32':'#6aa322');c.restore()
   ring(c,...pos,105,'#cdff52',3/z,a.hit?1:u)
   if(!a.hit&&a.fromX!=null){
    for(let i=0;i<10;i++){
     const f=max(0,u-i*.009)
     const q=point({x:a.fromX+(a.x-a.fromX)*f,y:a.fromY+(a.y-a.fromY)*f},(1-f)*(62+610*f))
     disk(c,...q,7-i*.59,'#abf85a')
     if(!i)light(c,...q,44,'#abff26',.8)
    }
   }
  }
  screen();if(!s.mission?.orbit&&!mirrored&&!scene(hq))weather(this,s)
  if(!mirrored&&!s.mission?.orbit){if(!scene(hq))shafts(this,s);grade(this,s)}
  if(this.red>0){c.fillStyle='rgba(240,48,21,'+this.red*.57+')';c.fillRect(0,0,w,h)}
  if(!e&&!s.entryScene&&!scene(hq)&&!this.clean&&!this.overview){
   if(this.inside&&!this.bombSight){
    c.save();c.strokeStyle='#89faff';c.lineWidth=1.5
    c.beginPath()
    for(const sign of [-1,1]){
     c.moveTo(w/2+sign*9,h*.46);c.lineTo(w/2+sign*29,h*.46)
     c.moveTo(w/2+sign*9,h*.46);c.lineTo(w/2+sign*5,h*.47)
     c.moveTo(w*.5+sign*w*.13,h);c.lineTo(w*.5+sign*w*.21,h*.89);c.lineTo(w*.5+sign*w*.41,h*.86)
    }
    c.stroke();c.restore()
   }
   const a=!this.bombSight&&!mirrored&&!anchor(hq)&&!nano(hq)&&(s.rack?rackTarget(s,{aim:this.aim}):lock(s,{aim:this.aim}))
   if(a){
    const [x,y]=l.screen(a.x,a.y,a.z-H)
    for(let j=0;j<4;j++)ring(c,x,y,max(12,z*a.r+6),s.rack?ice:gold,2,.115,j*PI/2)
   }
   if(!mirrored)for(const hit of s.salvageHits||[]){
    const age=t-hit.at
    if(age<0||age>.76)continue
    const [x,y]=l.screen(hit.x,hit.y,hit.z-H)
    c.globalAlpha=sat((.76-age)*4)
    label(c,x,y-28-21*age,'−'+Math.round(hit.n),hit.method==='comet'?'#86f4ff':'#ffe6ad',this.h<480?11:14)
    c.globalAlpha=1
   }
   if(!mirrored)threat(this,s)
   this.markers=[]
   const o=target(s),[x,y]=point(o)
   if(!s.fireDemo||t>=17)this.marker(s,{...o,x,y,metres:dist(p,o),color:gold,r:o.r||55})
   if(context(s)&&!s.grip){let b=context(s);const v=l.screen(b.o.x,b.o.y,-H);ring(c,v[0],v[1],34,ice,1.6,.68,t)}
  }
  this.drawMs=performance.now()-drawStart
 }
 platform(s,obj,point,beam){
  const c=this.c,l=this.lens,e=s.ending||0,t=s.t,z=l.scale
  const charge=count(s),u=sat(e/6)
  // Match each lit rail to the same point on the moving model.
  for(let j=0;j<charge;j++){
   const a=t*.013+PI/2+j*rad/3,r=24+23*((t*.68+j/3)%1)
   const o=offset(pad,a,r)
   light(c,...point(o,34+17*u),15,'#47efff',.55+.21*sin(t*4.2+j))
  }
  obj('cradle:'+charge,pad,146,-6+17*u,t*.013)
  for(let i=0;i<6;i++){
   let a=i*PI/3,b=offset(pad,a,150+26*sat(e-21)),k=sat((e-.67*i)*.67)
   obj('gantry',b,64,-102+112*k,a-PI/2,0,-.8*sat(e-21))
   if(i<charge*2){const m=offset(pad,a,88);light(c,...point(m,25),38,ice,.7+.3*sin(t*4))}
   if(k>0)light(c,...point(b,k*122),46,gold,.4+.4*sin(t*8))
   if(e>9)obj('emplacement:1',b,31,k*96,t*1.72+i)
  }
  if(e>=6&&e<11){
   const y=-600+(e-6)*374
   for(let j=0;j<13;j++){
    const a=point({x:-1700,y:y-j*15}),b=point({x:1700,y:y-j*15})
    line(c,...a,...b,j?'#ff3e381f':'#ff9679',j?10:4/z)
    for(let i=-6;i<7;i++)line(c,...point({x:140*i,y}),...point({x:140*i+32,y},2040),'#ff423a20',9)
   }
  }
  if(e>=10&&e<24){
   for(let i=0;i<14;i++){
    const r=244*cos(PI*i/29)
    ring(c,...point(pad,i*13),r,'#7beeff4d',1.8/z)
   }
   for(let i=0;i<7;i++)beam({...offset(pad,i*rad/7,240),z:0},{...pad,z:207},'#63e6ff55',2)
  }
  if(e>11&&e<16){
   let a={x:420+sin(e*2)*97,y:-360+255*(e-11),z:0}
   const b={x:a.x-221,y:a.y,z:2000}
   for(let [r,col] of [[115,'#ff43295a'],[51,red],[16,'#fff6b8']])beam(a,b,col,r*z)
   light(c,...point(a),219,'#ff3600',1.2)
  }
  if(s.evac&&!s.evac.lost){
   const a=s.evac,u=a.age,x=point(a),ang=a.dx>0?PI/2:-PI/2
   obj('ark',a,.95,a.z,ang,.08*sin(u*3),.12,0,[.44,1.6,1.7])
   beam(a,{...a,x:a.x-84*a.dx},ice,3)
   ring(c,...x,54,ice,2/z,.7,t)
   if(!a.safe||u-a.parry<.31){
    const d=3.42-u,b={x:a.x+67*d,y:a.y,z:a.z+176*d},tail={x:b.x+77,y:b.y,z:b.z+226}
    obj('rock:3:1',b,27,b.z,t,2*t,t,.39,[2,.51,.14])
    meteor(c,point(b),point(tail),t,15);light(c,...point(b),80,red)
    ring(c,...point(b),45,red,4/z,1,t)
    if(a.safe){
     const f=sat((u-a.parry)/.31),p=a.help?s.ally:s.p
     const m={x:p.x+(b.x-p.x)*f,y:p.y+(b.y-p.y)*f,z:p.z+(b.z-p.z)*f}
     beam(p,m,'#76cdffb8',6);light(c,...point(m),48,ice)
    }
   }else if(u-a.parry<.92)light(c,...point(a,a.z+176*(3.42-a.parry)),177,ice,sat(1.7-(u-a.parry)*2))
  }
  for(const a of s.falls){
   const d=a.life,v={x:a.x-d*210,y:a.y-d*65,z:d*435},b={x:v.x-149,y:v.y-48,z:v.z+313}
   obj('rock:3:1',v,a.mountain?66:34,v.z,e*3,e*4,e,.25,[1.7,.45,.17])
   meteor(c,point(v),point(b),t+a.n,a.mountain?59:27)
   light(c,...point(v),94,'#ff5e06',.95)
   if(a.defend&&d<1.09){
    const gun=offset(pad,(a.n%6)*PI/3,136);gun.z=115
    beam(gun,v,'#a5feff',4);light(c,...point(gun),57,ice)
   }
  }
 }
 escape(s){
  const l=this.lens,t=s.ending-25.4,R=this.render,w=this.w,h=this.h,c=this.c,g=this.sky,k=sat(t/7)
  const d=this.dpr
  g.setTransform(d,0,0,d,0,0);c.setTransform(d,0,0,d,0,0)
  const K=1-(1-k)**2.4
  const W=max(w,h*1.78)*1.17
  g.drawImage(art.sky,-W*(.11-.064*k),(h-W*.57)*.5,W,W*.57)
  const r=w*(2.18-1.74*K),x=w*(.28+.5*K),y=h*(.035+k*.61)+r
  planet(g,x,y,r)
  const sunX=x-r*.43,sunY=y-.901*r
  light(g,sunX,sunY,w*.23,'#f99355',.53);light(g,sunX,sunY,w*.068,'#fff2b7',.96)
  g.save();g.beginPath();g.arc(x,y,r,0,PI*2);g.clip()
  for(let i=0;i<64;i++){
   const j=(i*.618+t*.25)%1,dx=sin(i*25)*w*.55
   const fx=x+dx,fy=y-r*Math.sqrt(max(0,1-(dx/r)**2))+h*(.09+.51*abs(cos(i*57)))
   const q=w*(.013+.019*j)*(1.36-k)
   light(g,fx,fy,q*2.7,'#ff4407',.27*(1-j))
   light(g,fx,fy,q*.91,'#ff8b21',.94*(1-j))
   light(g,fx,fy,q*.32,'#fff2b1',1-j)
  }
  g.restore()
  for(let i=0;i<24;i++){
   const f=(t*(.22+(i%6)*.061)+i*.4323)%1
   const x0=w*((i*.618)%1-.24+(.18+.21*sin(i*.86))*f),y0=(f*1.57-.29)*h
   const a=(.8+(i%6)*.51)*(.42+f)*h/550,L=a*(24+19*abs(sin(i*42)))
   g.save();g.translate(x0,y0);g.rotate(-.27-.32*sin(i*.86))
   const grad=g.createLinearGradient(0,-L,0,0)
   grad.addColorStop(0,'#ff4f0000');grad.addColorStop(.63,'#ff64122b');grad.addColorStop(.9,'#ffac34cb');grad.addColorStop(1,'#fffddf')
   g.beginPath();g.moveTo(-a*.57,0);g.lineTo(-a*1.7,-L*.38);g.lineTo(0,-L);g.lineTo(a,-L*.28);g.lineTo(a*.57,0);g.fillStyle=grad;g.fill()
   light(g,0,0,a*10,'#ff6308',.74);disk(g,0,0,a*.7,'#fff6bb')
   for(let j=0;j<4;j++)disk(g,a*sin(j*77+t*7)*1.6,-L*((t*2+j*.24)%1)*.52,a*.26,'#ffd265aa')
   g.restore()
  }
  l.x=l.y=0;l.ox=w*(.54+.12*sin(t));l.oy=h*(.61-.23*k);l.c=.43;l.d=.903;l.u=1;l.v=0
  l.scale=h/460*(1.4-.58*k)
  if(s.rescued)R.object('dart',-109+19*sin(t*1.5),61,.96,-.24,.5*cos(t*1.8),.22,0,0,[.38,1.8,1.9])
  R.object('hero:-1:1:azure',0,0,1.44,.19*sin(t*1.3),.52*cos(t*1.8),.22,0)
  for(let i=0;i<(s.survivors||0);i++){
   const j=i%2?1:-1
   R.object('ark',j*(162+i*25+8*t),111+i*31+29*t,.47,.12*j,.21*sin(t+i),.13,0,0,[.44,1.6,1.7])
  }
  for(let j of [-1,0,1]){
   const X=l.ox+j*16*l.scale-6*sin(t*1.3),Y=l.oy+15*l.scale
   light(c,X,Y,46*l.scale,ice,.89)
   c.save();c.translate(X,Y);c.rotate(.19*sin(t*1.3));c.scale(l.scale,l.scale)
   const hJet=83+13*sin(t*23+j)
   const jet=c.createLinearGradient(0,0,0,hJet)
   jet.addColorStop(0,'#fdffff');jet.addColorStop(.18,'#8defff');jet.addColorStop(.45,'#38a2ff9f');jet.addColorStop(1,'#063cff00')
   c.fillStyle=jet;c.beginPath();c.moveTo(-4,0);c.bezierCurveTo(-9,27,-1,42,0,hJet);c.bezierCurveTo(3,44,8,28,4,0);c.fill()
   for(let i=0;i<5;i++)light(c,0,4+i*8,9-i,'#91eaff',.66-i*.12)
   c.restore()
  }
  R.end()
  if(t<1.1){c.fillStyle='rgba(195,237,255,'+sat(1-t/1.1)+')';c.fillRect(0,0,w,h)}
 }
}
export function chart(c,s){
 const w=c.canvas.width,h=c.canvas.height
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)
 const base=w*9216/11952
 c.drawImage(image,0,0,base,h);if(south.naturalWidth)c.drawImage(south,0,h*(1-650/4096),base,h*650/4096)
 if(east.naturalWidth)c.drawImage(east,base*(1-558/9216),0,base*4446/9216,h)
 c.fillStyle='#0615246c';c.fillRect(0,0,w,h)
 const pos=o=>[base*(.5+o.x/(extent*2)),h*(.5+o.y/(extent*2))]
 const goal=target(s)
 c.setLineDash([6,8]);line(c,...pos(s.p),...pos(goal),gold,2);c.setLineDash([])
 for(const a of s.ships)if(!a.roost&&dist(a,s.p)<800)disk(c,...pos(a),3,red)
 for(const o of s.rocks)disk(c,...pos(o),3,gold)
 for(const [i,o] of [dock,cache,pad,...zones,...ruins].entries()){
  const [x,y]=pos(o),done=i===0?s.fixed:i===1?s.armed:i<3?false:i<6?s.delivered[i-3]:s.found.includes(i-6)
  const col=done?'#80ffb3':i>=6?ice:gold
  disk(c,x,y,8,col);label(c,x,y-14,o.label,col,15)
 }
 if(s.hive?.found){const [x,y]=pos(iva);ring(c,x,y,11,'#70ffcc',2.2);label(c,x,y-17,'Ива','#88ffed',15)}
 if(s.armed&&!s.mission)for(const b of bases){
  if(b.k>=4&&s.forts?.[b.k]?.down==null)for(const peer of bases.slice(4,b.k)){
   if(s.forts?.[peer.k]?.down)continue
   c.setLineDash([3,5]);line(c,...pos(peer),...pos(b),'#79e5ee99',2);c.setLineDash([])
  }
  const [x,y]=pos(b),col=s.forts?.[b.k]?.down?'#92ffd0':'#ffb08b'
  disk(c,x,y,6,col);label(c,Math.max(52,x),y-13,b.name,col,14)
 }
 ring(c,...pos(goal),16,gold,2)
 const [x,y]=pos(s.p);c.save();c.translate(x,y);c.rotate(s.p.dir)
 c.fillStyle='#fff';c.beginPath();c.moveTo(15,0);c.lineTo(-8,-9);c.lineTo(-5,0);c.lineTo(-8,9);c.fill();c.restore()
}
