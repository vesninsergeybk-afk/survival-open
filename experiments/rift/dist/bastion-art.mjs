// The siege frame. Local nose is -Y. Each rigid piece lives in the yard cache,
// including the rack variants. Nothing in the model depends on frame time.
import {shore} from './atlas.mjs'
const {cos,sin,PI,atan2,hypot,min,max}=Math
const black=0x101f31,dark=0x26374d,grey=0x506881,steel=0x9bb7ca,
      pearl=0xf3f3e5,blue=0x158bd6,amber=0xff9926,ice=0x72efff,copper=0xce6337
const sat=x=>min(1,max(0,x)),mix=(a,b,u)=>a+(b-a)*u
function travel(x,a,b){
 const t=sat((x-a)/(b-a))
 return t*t*(3-2*t)
}
function offset(p,a,d,z){
 return {x:p.x+d*cos(a),y:p.y+d*sin(a),z}
}
const sides=[-1,1]
function rack(h,id){
 const flare=id&1,heavy=id&2,wide=id&4,twin=id&8,detail=id&16
 for(const i of sides){
  const x=i*(wide?23:22),w=wide?5.7:4.4
  h.box(x,9,1,2*w-1,11,3.8,black,0,.84)
  h.spine([[-5,w-.7,2.7,8.2,x],[-2,w,2.5,9,x],[11,w,2.6,8.5,x],[16,w-1,3.1,7.3,x]],
   [grey,dark,steel])
  h.spine([[-2,w-.3,6,9.3,x],[.4,w,6.1,9.4,x],[8,w-.2,6,9.1,x],[13,w-.9,6.2,8.5,x]],
   [blue,pearl,grey])
  h.box(x,3,9.36,1.5,7.8,.34,heavy?amber:blue)
  if(flare){
   const q=x+i*w
   h.box(q,12,4.1,3.8,7.4,2.95,dark,0,.8)
   for(let j=0;j<2;j++)h.box(q,13-j*2.6,7.04,2.5,1.23,.25,amber)
  }
  if(twin){
   const q=x+i*(w+1.55)
   h.spine([[-2,1.55,3.7,6.6,q],[1,1.92,2.75,7.36,q],[11,1.8,2,6,q]],
    [dark,blue])
   h.box(q,3,7,2.7,3.4,.51,pearl)
   if(detail)h.tube(q,0,5.1,-2.62,-1.85,1.21,1.26,black,0,8)
  }
  h.box(x,14,7.38,w,.95,.8,ice,1)
  if(!detail)continue
  for(let j=0;j<3;j++)h.box(x,9.5+1.24*j,9-.158*j,w,.61,.43,black)
  h.box(x+i*(w-.2),4,5.75,.78,11,.73,amber)
  // Recessed launch mouths, with a ceramic lip and distinct warhead tip.
  if(heavy){
   for(const dx of [-1.97,1.97]){
    h.tube(x+dx,0,5.65,-5.7,-4.55,1.92,1.94,steel,0,10)
    h.tube(x+dx,0,5.65,-6,-5.59,1.67,1.76,black,0,10)
    h.tube(x+dx,0,5.65,-7.8,-5.92,.24,1.32,amber,0,10)
   }
   continue
  }
  for(const z of [4.42,6.9])for(const dx of wide?[-2.85,0,2.85]:[-1.42,1.42]){
   h.tube(x+dx,0,z,-5.64,-4.55,1.22,1.32,steel,0,8)
   h.tube(x+dx,0,z,-5.78,-5.59,1.03,1.09,black,0,8)
   h.tube(x+dx,0,z,-6.47,-5.75,.24,.77,amber,0,6)
  }
 }
}
function arm(h,lower,detail){
 // Both link meshes run from 0 to -24. The elbow clevis rides on the
 // proximal link, so its axle and ram remain coupled through the entire fold.
 if(lower){
  h.tube(0,0,0,-24,0,2.12,2.12,steel,0,8)
  h.tube(0,0,0,-15,0,3.35,3.64,dark,0,8)
  h.tube(0,0,0,-15.5,-13.6,3.47,3.55,amber,0,8)
  h.box(0,-7,2,4.7,10,1.75,blue,0,.85)
  if(detail)for(const i of sides){
   h.tube(i*3.3,0,.2,-22,-5,.64,.69,grey,0,6)
   h.tube(i*3.3,0,.2,-10,-1,1,1.1,black,0,6)
  }
 }else{
  h.spine([[-24,4,-3.3,2.4],[-19,4.7,-3.5,3.2],[-7,3.7,-2.4,3.4],[0,4.2,-3.3,2.6]],[dark,grey,black])
  h.box(0,-13,2.4,6.6,13,1.8,pearl,0,.76)
  h.box(0,-14,4.2,2.1,11,.45,blue)
  h.disc(0,-24,-3,4.7,6.3,black,0,10)
  h.disc(0,-24,3.3,3.3,1.1,steel,0,8)
  h.disc(0,-24,4.4,2,.48,amber,0,6)
  if(detail)for(const i of sides)h.tube(i*4.1,0,0,-21,-4,.79,.78,copper,0,6)
 }
}
function pad(h,detail){
 const sole=[[-4,-9],[4,-9],[7,-3],[6,4],[3,6],[-3,6],[-6,4],[-7,-3]]
 h.plate(sole,0,2.2,black,.94)
 h.plate(sole,2.2,1.9,steel,.74)
 h.disc(0,0,4,4.15,2.35,dark,0,8)
 h.box(0,-5.6,4,6.6,1.43,.59,amber)
 if(detail)for(const i of sides){
  h.box(4.5*i,-1,3,1.8,5.5,2.3,grey,0,.7)
  h.disc(4.5*i,-2.2,5.3,.73,.25,pearl,0,6)
  h.box(i*3,-8,.5,2.75,4.3,1.8,dark,0,.65)
 }
}
function bearing(h,detail){
 h.disc(0,0,0,11,4.8,black)
 h.disc(0,0,4.8,10.2,2.4,steel)
 h.disc(0,0,7.2,9.5,1.3,ice,1)
 h.disc(0,0,8.5,11,3.5,dark)
 for(const i of sides){
  h.spine([[-10,1.7,9,15,i*8],[-4,3.7,6,20,i*9],[8,3.8,7,18,i*9],[12,2.8,8,13,i*7]],
   [blue,pearl,grey])
  h.box(i*9,2,19.1,2,7,.8,blue)
  if(detail){
   h.disc(i*9,-3,19.74,2,.74,black,0,8)
   h.disc(i*9,-3,20.48,1,.43,ice,1,8)
   for(let j=0;j<3;j++)h.box(i*12.3,6-j*3,11,1.2,1.6,4,dark)
  }
 }
 if(detail)for(let j=0;j<10;j++){
  h.rot=j*PI/5
  h.box(0,10.4,1.1,2.9,2.75,4.6,grey,0,.8)
 }
 h.rot=0
}
function breech(h,detail){
 h.tube(0,0,0,-21,14,5.35,7.4,black,0,12)
 h.tube(0,0,0,-23,-19,6,6.7,steel,0,12)
 h.tube(0,0,0,11,16,7.8,6.5,grey,0,12)
 h.tube(0,0,0,16,17,5.7,5.2,black,0,12)
 h.tube(0,0,0,17,17.4,3.9,3.7,ice,1,12)
 h.spine([[-19,2.3,4.1,6],[-11,4.1,4,7],[7,4.8,3,8.3],[13,3,4,7.3]],[blue,pearl,blue])
 for(const i of sides){
  h.tube(i*4.7,0,2,-20,11,1.18,1.33,copper,0,8)
  h.box(i*3.9,-2,6.2,1.22,12,1.1,grey)
 }
 if(detail)for(let j=0;j<5;j++)h.box(0,6-j*3,8.2-.22*j,4.7,1.36,.42,black)
}
function accelerator(h,detail){
 // Open accelerator fork with a dark channel separating the two rails.
 h.tube(0,0,0,-21,1,2.4,4.35,dark,0,10)
 h.tube(0,0,0,.8,13,4.38,4.54,grey,0,10)
 for(const i of sides)h.tube(i*3.94,0,0,0,13,.83,.88,copper,0,6)
 h.tube(0,0,0,5,6.33,4.65,4.65,blue,0,10)
 h.tube(0,0,0,-22,-20,2.62,2.6,ice,1,10)
 for(const i of sides){
  const x=3.63*i
  h.spine([[-33,1.22,-2.5,2.5,x],[-28,1.9,-3.1,3.1,x],[-22,1.86,-3,3,x],[-19,1.18,-2.4,2.4,x],[1,1.46,-2.5,2.5,x]],
   [steel,blue,grey,pearl])
  h.box(i*2.35,-26,-.5,.9,12,1.55,ice,1)
  h.box(x,-27,3,1.3,5.5,.47,ice,1)
  if(detail){
   h.tube(x,0,0,-33.5,-32,.96,1.26,black,0,8)
   for(let j=0;j<3;j++)h.box(x,-23.9-j*1.5,-3.7,2.9,.8,1.4,dark)
  }
 }
 for(let j=0;j<(detail?4:2);j++){
  const y=-18+j*(detail?4:9)
  h.tube(0,0,0,y,y+2,5.08,5.12,grey,0,10)
  h.tube(0,0,0,y+1.5,y+2,5.23,5.23,ice,1,10)
 }
}
function kit(h){
 // A portable cradle, with the same four feet and two-pronged muzzle.
 h.box(0,0,0,32,28,4,black,0,.85)
 h.box(0,0,4,28,24,3,amber,0,.83)
 h.disc(0,0,7,10,3.2,grey,0,12)
 for(let j=0;j<4;j++){
  h.rot=PI/4+j*PI/2
  h.box(0,-13,3.6,6,12,6,steel,0,.77)
  h.box(0,-17.8,9.6,4,2,.47,ice,1)
 }
 h.rot=0
 h.spine([[-4,4,9,16],[7,6,8,17],[12,5,9,14]],[pearl,blue])
 for(const i of sides){
  h.tube(3*i,0,13,-17,2,2,2.2,dark,0,8)
  h.box(3*i,-10,14.4,2.56,11,1.1,ice,1)
 }
}
export function buildBastion(h,type,id){
 let unit
 switch(type){
  case 'siegekit':kit(h);unit=23;break
  case 'wingpods':rack(h,id);unit=36;break
  case 'outrigger':arm(h,false,id);unit=24;break
  case 'jack':arm(h,true,id);unit=24;break
  case 'claw':pad(h,id);unit=10;break
  case 'pawl':
   h.box(0,0,-.8,6,2.53,1.46,dark,0,.75)
   h.box(0,0,.66,4.37,1.31,.26,ice,1)
   unit=3;break
  case 'trunnion':bearing(h,id);unit=20;break
  case 'receiver':breech(h,id);unit=24;break
  case 'fork':accelerator(h,id);unit=34;break
  default:return null
 }
 // Unit geometry keeps the renderer's frustum test valid even for the pistons.
 for(let i=0;i<h.data.length;i+=10){
  h.data[i]/=unit;h.data[i+1]/=unit;h.data[i+2]/=unit
 }
 return h.data
}
function glow(c,x,y,r,col,a){
 if(r<.1||a<.01)return
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col+'ff');g.addColorStop(.38,col+'8b');g.addColorStop(1,col+'00')
 c.globalAlpha=sat(a);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function rod(obj,key,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
 obj(key,a,hypot(dx,dy,dz),a.z,atan2(dy,dx)+PI/2,0,atan2(-dz,hypot(dx,dy)))
}
function footprint(v,point,foot,a,k,size,age,j,memory){
 const c=v.c,[x,y]=point(foot,0)
 const wet=!memory&&shore(foot.x,foot.y)<0
 if(v.sky){
  const g=v.sky
  g.save()
  glow(g,x,y,17*size,'#0b111c',k*.89)
  g.restore()
 }
 if(!memory&&wet){
  c.globalAlpha=.49*k;c.strokeStyle='#c2fbff';c.lineWidth=1.2
  c.beginPath();c.arc(x,y,10*size+4,0,PI*2);c.stroke()
 }
 if(age<0||age>.55||v.reduce)return
 // The spray starts at the contact patch. Chips follow a short ballistic arc
 // while dust rolls away and settles. In Iva's vault the ground is luminous.
 const u=age/.55,f=1-(1-u)*(1-u)
 const colour=memory?'#6afaff':wet?'#ceffff':'#ebc190'
 c.globalCompositeOperation=memory||wet?'lighter':'source-over'
 for(let i=0;i<(v.eco?4:9);i++){
  const q=(i+1)*36.8+j*4.33,dir=a+1.81*sin(q)
  const reach=7+f*(18+9*cos(1.7*q)),lift=4*u*(1-u)*(6+5*sin(q*.4))
  const b=offset(foot,dir,reach*size,lift)
  const [bx,by]=point(b)
  glow(c,bx,by,(5+16*f)*size,colour,(1-u)*.41)
  if(i%2===0&&u<.78){
   c.fillStyle=wet||memory?'#e4fffe':'#584330';c.globalAlpha=.85*(1-u)
   c.beginPath();c.ellipse(bx,by,.56,1.12,dir+u*7,0,2*PI);c.fill()
  }
 }
 c.globalCompositeOperation='source-over'
}
function discharge(v,point,beam,tip,axis,angle,age,charge,size){
 const c=v.c
 c.globalCompositeOperation='lighter'
 glow(c,...point(tip),14*size,'#10cfff',.15+.39*charge)
 if(charge>.1)for(const i of sides){
  const a=offset(tip,angle+PI/2,i*3*size,tip.z)
  const b=offset(a,angle,-10*size,tip.z-2.8*size)
  c.globalAlpha=charge*.77
  beam(a,b,'#7beeff',1.8*size*v.lens.scale)
 }
 if(age>=0&&age<.32){
  const k=1-age/.32,f=1-k
  const p=axis(37*f*size)
  const alpha=v.reduce?.34:1
  glow(c,...point(p),size*(25+47*f),'#039dff',alpha*k)
  glow(c,...point(tip),size*(24+9*f),'#b2ffff',alpha*k*k)
  c.globalAlpha=k*k*alpha
  beam(tip,axis((18+42*f)*size),'#88faff',11*k*size*v.lens.scale)
  if(!v.reduce)for(let i=0;i<(v.eco?6:14);i++){
   const a=PI*.5+angle,t=i*2.39
   const r=(17+7*sin(1.7*t))*size*f
   const b=axis((4+f*(43+14*cos(t)))*size)
   const d=offset(b,a,r*cos(t),b.z+r*sin(t))
   const e=offset(d,angle,-12*k,d.z-5*k)
   beam(d,e,i%2?'#eeffff':'#59d9ff',1.4*size*v.lens.scale)
  }
 }
 c.globalCompositeOperation='source-over'
}
export function landing(v,s,obj,point,beam){
 const h=s.hive,p=s.p,t=s.t,c=v.c,l=v.lens
 if(!h||h.left>0||h.fold&&t-h.fold<=.55)return
 const k=sat(h.stand||0),dir=p.dir,yaw=dir+PI/2
 const hull=l.hull??.59,deck=p.z+2+sin(t*1.7)*1.3
 const detail=+(l.scale>.83&&!v.eco)
 if(s.rack){
  const age=t-(s.launchAt??-1),upgrades=s.mods?.[7]||[]
  let variant=16*detail
  for(const i of upgrades)if(i>=0&&i<4)variant|=1<<i
  const bank=v.roll||0,pitch=.06*cos(t*1.6)
  const firing=age>=0?1-travel(age,0,.24):0
  obj('wingpods:'+variant,p,hull*36,deck,yaw,bank,pitch,firing*(v.reduce?.03:.14))
  if(firing>0&&!v.reduce){
   // Exhaust vents follow the banked wing, not the horizontal flight plane.
   c.save();c.globalCompositeOperation='lighter'
   for(const i of sides){
    const x=i*(variant&4?23:22),u=x*cos(bank)+8*sin(bank),w=8*cos(bank)-x*sin(bank)
    const vent=offset(p,yaw,u*hull,deck+(11*sin(pitch)+w*cos(pitch))*hull)
    const port=offset(vent,dir,(w*sin(pitch)-11*cos(pitch))*hull,vent.z)
    glow(c,...point(port),13*hull,'#ff7626',firing*.72)
    glow(c,...point(port),6*hull,'#ffe7be',firing)
   }
   c.restore()
  }
 }
 if(k<=0)return
 const size=.49+.51*hull,age=t-(h.kick??-1)
 const extent=travel(k,0,.49),drop=travel(k,.24,.68),lock=travel(k,.68,.85)
 const rise=travel(k,.26,.7),slide=travel(k,.51,.95)
 const kick=age>=0?travel(age,0,.056)*(1-travel(age,.056,.41)):0
 const angle=h.angle??dir,memory=h.stage==='lesson'
 const contact=h.rig?(k<.68?-1:t-(h.at??t)-.68/1.12):(1-k)*1.3
 const dust=age>=0&&age<.55?age:contact
 c.save()
 for(let j=0;j<4;j++){
  const a=dir+PI*(.224+.5*j+(j%2?.052:0))
  const root=offset(p,a,8*hull,deck-2*hull)
  const knee=offset(root,a,(3+18*extent)*size,root.z-(2+3*drop+kick*1.5)*size)
  const foot=offset(knee,a,(2+18*extent)*size,mix(knee.z-3,4.6*size,drop))
  const footZ=foot.z-4.6*size
  if(k>.015){
   rod(obj,'outrigger:'+detail,root,knee)
   rod(obj,'jack:'+detail,knee,foot)
  }
  if(drop>.85){
   if(v.sky&&!memory){
    const g=v.sky
    g.save()
    g.globalAlpha=(drop-.85)*1.3;g.strokeStyle='#071424';g.lineWidth=8*size
    g.beginPath();g.moveTo(...point(root,0));g.lineTo(...point(foot,0));g.stroke()
    g.restore()
   }
   footprint(v,point,foot,a,(drop-.85)/.15,size,dust,j,memory)
  }
  const padSize=10*size*travel(k,.04,.45)
  if(padSize>.01){
   obj('claw:'+detail,foot,padSize,footZ,a+PI/2,0,(1-drop)*.54)
   if(lock>0){
    // Fastener advances towards the toe, then exposes its blue witness line.
    const pin=offset(foot,a,(3.4+2.2*lock)*size,footZ+4.9*size)
    obj('pawl',pin,3.15*size*lock,pin.z,a+PI/2)
    c.globalCompositeOperation='lighter'
    glow(c,...point(pin),7*size,'#39eaff',lock*.76)
    c.globalCompositeOperation='source-over'
   }
  }
 }
 if(rise>.001){
  // The cradle lifts out of the spine behind the canopy. Its bearing turns
  // independently of the planted airframe; the breech returns on a longer stroke.
  const base=offset(p,dir,-7*hull,deck+4*hull)
  const bearingSize=size*rise
  obj('trunnion:'+detail,base,20*bearingSize,base.z,angle+PI/2)
  const pitch=-(.29*slide+.095*kick)
  const axis=d=>offset(base,angle,cos(pitch)*d,base.z+16*bearingSize-sin(pitch)*d)
  const recoil=kick*8*size
  const carriage=axis(-recoil)
  const scope=s.mods?.[5]?.includes(0)
  const length=mix(0,scope?31:22,slide)*size-recoil
  const load=h.volley>t?1-sat((h.volley-t)/(h.volley-h.kick||2.1)):1
  const heat=slide*(h.primed?1:load)
  const glowPower=v.reduce?.04:.26
  obj('receiver:'+detail,carriage,24*bearingSize,carriage.z,angle+PI/2,0,pitch,kick*glowPower)
  if(slide>.001){
   const start=axis(length),tip=axis(length+33*size*slide)
   obj('fork:'+detail,start,34*size*slide,start.z,angle+PI/2,0,pitch,kick*glowPower,
       [1-.18*heat,1+.32*heat,1+.68*heat])
   discharge(v,point,beam,tip,d=>axis(length+33*size*slide+d),angle,age,heat,size)
  }
 }
 c.restore()
}

