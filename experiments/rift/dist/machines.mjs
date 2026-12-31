// The Cordon. Soot enamel, exposed heat sinks, narrow cut-through position lamps.
const {sin,cos,PI}=Math
const black=0x141923,iron=0x344055,edge=0x86929a,paint=0xb62832,amber=0xff5926,
      eye=0xffc079,ash=0x463539,brass=0xb88253,bone=0xe1d6be,violet=0xff427e
// A continuous teardrop visor replaces the flat wedge on the close model.
// Half-rings share vertices so the reflected sky rolls across the glass.
function visor(h){
 const rows=[[-19,.57,3.15,4.46],[-15,2.44,4.22,6.53],[-10,3.61,5,8.48],
             [-5,4.08,6.4,10.22],[-1,4.17,6.78,11.38],[2,3.54,7,11.42],[5,2.15,8,9.91]]
 let prev
 for(const [y,w,z,u] of rows){
  const ring=Array.from({length:13},(_,j)=>[w*cos(j*PI/12),y,z+(u-z)*sin(j*PI/12)])
  if(prev)for(let k=1;k<ring.length;k++){
   const ref=[0,y,z-1]
   h.tri(prev[k-1],prev[k],ring[k-1],ref,0x184366,2)
   h.tri(prev[k],ring[k],ring[k-1],ref,0x184366,2)
  }
  if(y===-5||y===2){
   const b=ring.map(([x,v,t])=>[x*1.022,v,t+.113])
   const c=b.map(([x,v,t])=>[x,v+.41,t+.091])
   for(let j=1;j<b.length;j++){
    h.tri(b[j],c[j],c[j-1],[0,y,z],iron)
    h.tri(c[j-1],b[j],b[j-1],[0,y,z],iron)
   }
  }
  prev=ring
 }
}
export function machine(h,type,id,near=0){
 if(type==='iris'){
  const leaf=[[-.09,-1.03],[.22,-.58],[.28,-.11],[.18,.34],[-.16,.52],[-.29,.17],[-.36,-.26]]
  h.plate(leaf,-.17,.23,0x231828,.84)
  h.plate(leaf,.02,.095,0xb46537,.90)
  h.plate(leaf.map(([x,y])=>[x*.88,y*.92]),.10,.14,0x412936,.63)
  h.spine([[-.87,.007,.08,.134],[-.42,.09,.16,.34],[.11,.1,.15,.29],[.43,.018,.1,.13]],[0x63303a,brass,black,iron])
  h.box(.01,-.21,.318,.041,.44,.038,id?0x8cfff3:0xff511b,1,.62)
  for(const s of [-1,1])h.box(.16*s,-.13,.205,.035,.43,.045,0xffaf54,1)
  return h.data
 }
 if(type==='husk'){
  h.spine([[-.88,.05,0,.03],[-.51,.44,-.17,.34],[0,.62,-.28,.47],[.53,.39,-.06,.36],[.8,.12,0,.09]],[0x741636,0x532441,0x310d21,0xca3042],5)
  h.plate([[-.38,-.22],[.08,-.85],[.32,.37],[-.2,.51]],.19,.25,0x8c3941,.46,5)
  h.spine([[-.81,.02,0,.1],[-.12,.11,.21,.56],[.66,.018,.11,.32]],0xd58968,5)
  return h.data
 }
 if(type==='scale'){
  h.plate([[-.85,-.56],[.26,-.77],[.9,-.36],[.66,.47],[-.3,.68],[-.95,.36]],-.12,.2,iron,.91)
  h.plate([[-.78,-.51],[.22,-.69],[.84,-.32],[.56,.42],[-.4,.61],[-.88,.34]],.08,.12,id?paint:brass,.81)
  h.box(.15,-.3,.21,.76,.062,.032,eye,1)
  return h.data
 }
 if(type==='pincer'){
  // Nine cached poses of a twin telescopic ram, in metres.
  const k=id/8,reach=25+k*92
  for(const i of [-1,1]){
   const x=i*31
   h.box(x,0,20,19,38,12,black,0,.81)
   h.box(x,1,31,16,30,7,paint,0,.78)
   for(let j=0;j<4;j++)h.box(x,10-5*j,38,10,2,1.3,iron)
   for(let j=0;j<3;j++){
    const y=12+j*(reach-12)/3
    h.tube(x,0,27,-y-(reach-12)/3-2,-y,6-j,6-j,j===1?edge:iron,0,9)
    h.tube(x,0,27,-y-2,-y,6.6-j,6.6-j,id?amber:brass,id?1:0,9)
   }
   const hook=[[22,1],[32,-10],[41,-5],[38,14],[30,28],[7+k*7,33],[18,21]]
   const part=(points,z,d,col,m=0)=>h.plate(points.map(([u,v])=>[i*u,-reach-v]),z,d,col,.81,m)
   part(hook,21,11,black);part(hook,31,5,paint)
   part([[30,20],[30,28],[7+k*7,33],[20,23]],35,1.8,id>5?eye:amber,1)
   h.box(x,-reach,36,9,10,3,edge,0,.72)
   h.box(x,-reach,39,4,5,1.3,id?eye:paint,1)
  }
  return h.data
 }
 if(type!=='corsair')return null
 const harrier=id===1,jammer=id===2,guard=id===3,flank=id===4
 const light=harrier?violet:flank?0xffdb51:amber,shell=flank?0xdc5d23:harrier?0x941b52:jammer?brass:guard?0x9b2821:paint
 const wing=flank?39:harrier?36:guard?25:32
 h.spine([[-34,1,-1,.3],[-16,6.6,-4,4],[-4,9,-6,9],[10,10,-6,8],[23,4,-3,3]],[edge,iron,black,iron])
 h.spine([[-32,.32,-.1,1],[-12,4,0,6.3],[-7,6,2,7.4],[2,5,5,9.5],[15,4,2,8.5],[22,2,0,4]],[shell,bone,black,shell,iron])
 if(near)visor(h)
 else h.spine([[-19,.6,3,4],[-9,3.8,5,8],[-1,4,7,10.8],[5,2,8,9.6]],0x194358,2)
 h.box(0,11,8.6,1,7,.6,light,1)
 for(const i of [-1,1]){
  const y=flank?10:jammer?-17:harrier?-11:guard?14:22
  const blade=(shape,z,hgt,col,mat=0)=>h.plate(shape.map(([x,y])=>[i*x,y]),z,hgt,col,.86,mat)
  blade([[5,-16],[wing,y-6],[wing-3,y+4],[16,18],[6,17]],-3,5,black)
  blade([[6,-14],[wing-1,y-5],[wing-5,y+1],[14,14],[7,15]],2,2,shell)
  blade([[8,-12],[wing-2,y-5],[wing-4,y-3],[10,-6]],4,.66,edge)
  blade([[16,-3],[wing-6,y-2],[wing-8,y+1],[15,5]],4,.55,iron)
  blade([[8,-10],[12,-5],[12,11],[7,10]],3,4,shell)
  h.engine(11*i,17,0,4.7,light,near)
  h.spine([[-13,1.3,-1,1,12*i],[-4,4,-2,5.6,12*i],[11,4.2,-4,5.9,11*i],[16,3.2,-3,4,11*i]],[black,shell,edge])
  h.tube(15*i,0,1,-22,-2,1.23,1.76,iron,0,8)
  h.tube(15*i,0,1,-22,-20,1.36,1.4,light,1,8)
  h.box(12*i,1,6,2,8,.35,black)
  for(let j=0;j<5;j++)h.box(12*i,j*2.35-2,6.42,3.6,.59,.63,j===0?eye:edge,j===0?1:0)
  h.spine([[4,.6,3,5,i*6],[11,1.45,3,12,i*6.4],[21,.45,6,14,i*8]],shell)
  h.box(7*i,15,12,1,6,1,light,1)
  h.box(i*(wing-4),y-1,4,1.5,4,.65,light,1)
  if(guard||jammer){
   h.tube(20*i,0,0,-13,15,2.4,2.8,iron)
   h.tube(20*i,0,0,-14,-11,2.1,2.7,bone)
   if(jammer)for(let j=0;j<3;j++)h.box(i*20,j*4-7,2.8,3,3,1.88,shell,0,.7)
  }
  if(flank){
   blade([[12,2],[36,9],[42,28],[28,20],[17,18]],-1,4,iron)
   blade([[18,5],[34,10],[40,24],[27,16]],3,1.3,shell)
   h.spine([[-19,.3,1,2,23*i],[-7,2.1,0,6,24*i],[16,3.8,-1,8,26*i],[23,2,3,10,26*i]],[edge,black,shell])
   h.engine(26*i,20,3,3.4,light,near)
   h.tube(24*i,0,2,-18,-10,.68,1.27,light,1,6)
  }else if(harrier){
   // A narrow fork on each forward-swept wing and an aft steering vane.
   h.spine([[-24,.14,.53,1.56,35.9*i],[-14,1.67,-1.34,4.68,33.42*i],[-9,.87,-1.82,3.65,32.12*i]],[edge,shell])
   blade([[5,7],[13,5],[19.1,21.3],[11.3,17]],-3.1,2.49,shell)
   blade([[11,8],[13,7.4],[18.8,20.8],[16.4,19.1]],-.58,1.41,iron)
   if(near){
    blade([[18,-4],[32,-12],[31.7,-9.6],[18.3,-1]],4.42,.37,black)
    blade([[26,-7.59],[32.29,-10.98],[30.9,-9.71],[26.54,-6.84]],4.81,.16,violet,1)
    h.tube(i*34.8,0,1.54,-21,-15,.36,.95,violet,1,7)
   }
  }else if(jammer){
   // Outboard antennae bracket the dorsal scanner.
   h.spine([[-25,.57,1.6,3.3,27.56*i],[-17,2.8,-1,6.33,26.8*i],[-7,.56,-1,4.1,26.37*i]],[black,brass])
   h.tube(i*27.15,0,2.03,-26,-21,.39,1.17,amber,1,7)
   h.spine([[8,.73,1.2,3.4,20*i],[16,1.41,1.2,9.84,20.57*i],[18,.94,.33,8,21.1*i]],iron)
   if(near)for(let j=0;j<4;j++)h.box(i*26.9,-15.86+j*1.44,5.34-j*.26,2.89,.59,.9,j===0?eye:iron,j===0?1:0)
  }else if(guard){
   // A guard trades wing area for armored, boxy shoulder launchers.
   h.spine([[-13.2,2,-1,3.45,20*i],[-9,3.61,-2.16,6.8,20*i],[5,4.63,-3,7.92,20.5*i],[12,3.12,-2.8,6.81,21*i],[15,1.64,-2.4,3.98,21*i]],[edge,black,shell,iron])
   blade([[17,-8],[22,-6],[24,5],[18,4]],6.01,1.99,shell)
   if(near){
    for(let n=0;n<3;n++)h.box(20.24*i,-5.1+3.45*n,8.01,3.38,.93,.64,n===0?amber:edge,n===0?1:0)
    for(const n of [-1,1]){
     h.tube((20+1.29*n)*i,0,1,-14.69,-11,1.19,1.44,black,0,10)
     h.tube((20+1.29*n)*i,0,1,-14.9,-14.63,.69,.78,eye,1,9)
    }
   }
  }else{
   // Raised air brakes and a swept lightning stripe on the line fighter.
   h.spine([[11,.53,1,2.8,24.5*i],[21,1.35,.2,6.85,29*i],[26,.31,.05,9.05,31.12*i]],shell)
   blade([[15,1],[17.71,4],[25.4,18],[21.21,15]],4.05,.72,black)
   if(near){
    blade([[16,3.01],[17.1,4.44],[24.56,17.74],[23.36,17.2]],4.78,.44,bone)
    blade([[21.29,11.75],[27.58,15.45],[28.35,17.33],[24.08,16.98]],4.07,.35,iron)
    h.box(i*30.67,25.23,8.26,.66,1.51,.66,light,1)
   }
  }
  if(near){
   // Recessed shoulder slot, oxide trim, gun heat shields and fin flash.
   h.spine([[-17,.23,3.65,4.27,1.94*i],[-10,.41,5,6.03,4.04*i],[-4,.36,6.76,8.03,4.53*i],[1,.47,7.02,8.89,4.22*i]],[brass,edge,brass])
   h.spine([[-30,.11,.32,1.07,1.11*i],[-19.8,.26,2.6,4.19,2.75*i],[-14.09,.39,4.5,5.12,3.85*i]],edge)
   h.spine([[-18.64,.42,-.45,.81,12.42*i],[-11.46,2.22,-.95,2.14,12*i],[-3,2.24,-1.4,4.47,11.43*i]],[iron,shell])
   h.spine([[9,.62,9.01,10.4,i*6.32],[11,1.12,10.74,12.38,i*6.4],[21,.46,13.04,14.4,i*8]],[edge,black])
   h.tube(15*i,0,1,-19.67,-13.24,1.53,1.89,black,0,10)
   h.tube(15*i,0,1,-18.48,-17.29,1.67,1.91,brass,0,10)
   h.tube(15*i,0,1,-22.19,-21.96,1.14,1.19,black,0,10)
   h.tube(15*i,0,1,-22.26,-22.16,.65,.76,light,1,10)
   for(let j=0;j<3;j++)h.box(i*8.6,-4.66+j*1.61,6.86,1.81,.78,.62,j===0?light:black,j===0?1:0)
   h.spine([[11,.41,6.34,7.42,i*2.35],[17,.52,3.96,6.73,i*1.88],[22,.35,2.45,4.18,i*1.31]],shell)
  }
 }
 if(jammer){
  for(const [z,r,c,m] of [[8,9,black,0],[10,8.2,light,1],[11,7.6,iron,0],[13,5.4,brass,0],[14,2.4,eye,1]])h.disc(0,6,z,r,2.15,c,m,20)
  if(near){
   for(let j=0;j<12;j++){
    const a=PI*j/6
    h.rot=a
    h.box(6*sin(a),6*cos(a)+6.52,13.19,1.6,1.9,.8,j%3?iron:eye,j%3?0:1,.72)
   }
   h.rot=0
   h.disc(0,6,15.59,2.98,.93,iron,0,16)
   h.disc(0,6,16.53,2.12,.52,light,1,16)
   h.disc(0,6,17.06,1.26,.45,bone,0,12)
  }
 }
 return h.data
}
export function detail(h,type,id,near=0){
 if(type==='cradle'){
  // Three battery rails, eight locking jaws, and a recessed turbine. All
  // hardware follows the rotation of the pad. Each live rail has a lit seam.
  h.rot=0
  h.disc(0,0,.236,.133,.029,black,0,24)
  h.disc(0,0,.265,.105,.009,id===3?0x70fff5:brass,id===3?1:0,24)
  h.disc(0,0,.274,.087,.013,ash,0,16)
  h.disc(0,0,.286,.054,.007,iron,0,12)
  for(let j=0;j<24;j++){
   h.rot=(j+.5)*PI/12
   h.box(.743,0,.177,.054,.107,.008,black)
   h.box(.739,.022,.184,.04,.019,.008,edge)
   if(!(j%3)){
    h.box(.833,0,.309,.18,.025,.013,black)
    h.box(.833,0,.322,.067,.016,.006,0xffac3a,1)
    for(const s of [-1,1])h.box(.835,.079*s,.178,.192,.025,.052,iron,0,.75)
   }else{
    h.box(.84,0,.177,.126,.143,.024,j%2?edge:ash,0,.84)
    for(let b=-1;b<2;b++)h.box(.84,b*.034,.201,.092,.017,.007,b?iron:black)
   }
  }
  for(let j=0;j<3;j++){
   h.rot=j*2*PI/3
   const c=j<id?0x51e9ef:0x9a532a
   for(const s of [-1,1]){
    h.box(.074*s,.242,.234,.024,.212,.04,black,0,.67)
    h.box(.074*s,.254,.273,.011,.158,.005,edge)
   }
   for(let b=0;b<3;b++)h.box(0,.153+b*.068,.257,.093,.017,.019,iron)
   h.box(0,.819,.219,.20,.021,.017,c,j<id?1:0)
  }
  h.rot=0
 }
 if(type==='gantry'){
  for(const s of [-1,1]){
   h.box(.194*s,-.297,1.881,.054,.875,.033,black)
   for(let i=0;i<5;i++)h.box(.194*s,-.6+i*.15,1.913,.05,.058,.018,i===0?0xff9016:edge,i===0?1:0)
  }
  h.box(0,-.349,1.933,.044,.674,.009,iron)
 }
 if(type==='walker'){
  const ride=.045*cos(id*PI/2)
  for(const i of [-1,1]){
   const x=i*.29
   h.spine([[-.68,.04,.45,.6,x],[-.5,.126,.42,.76,x],[-.36,.1,.56,.91,x],[-.19,.084,.7,.87,x]],[iron,paint,amber])
   h.box(i*.42,.23,.49+ride,.15,.41,.38,black,0,.82)
   h.box(i*.42,.23,.88+ride,.134,.34,.06,brass,0,.76)
   if(near)for(let j=0;j<5;j++)h.box(i*.482,.105+j*.063,.57+ride,.043,.028,.24,j%2?edge:ash)
   h.tube(i*.325,0,.63+ride,-.93,-.62,.078,.117,black,0,near?12:7)
   for(let j=0;j<(near?4:1);j++)h.tube(i*.325,0,.63+ride,-.89+j*.093,-.873+j*.093,.091+j*.013,.094+j*.013,j===0?amber:edge,j===0?1:0,10)
   h.tube(i*.32,0,.75+ride,-.73,-.31,.025,.048,brass,0,7)
   h.box(i*.232,.18,.96+ride,.085,.5,.022,bone)
   for(const e of [-1,1]){
    let t=id*PI/4+(e===i?PI:0),up=Math.max(0,sin(t))
    let xx=i*(.66+.084*up),y=e*.38+.096*cos(t),z=.67+up*.16
    h.disc(xx,y,z+.132,.087,.042,black,0,near?10:6)
    h.disc(xx,y,z+.176,.052,.016,brass,0,near?9:5)
    h.box(i*.74,e*.49+.204*cos(t),.13+.278*up,.19,.18,.064,edge,0,.66)
   }
  }
  for(let j=0;j<7;j++)h.box(0,.01+j*.053,.961+ride,.18,.019,.022,iron)
  h.tube(0,0,.694+ride,-.7,-.47,.128,.16,black,0,14)
  h.tube(0,0,.694+ride,-.715,-.698,.091,.106,amber,1,14)
  h.tube(0,0,.694+ride,-.722,-.714,.054,.068,eye,1,12)
 }
 if(type==='box'&&near){
  // Separate lift points on both end plates; service hatch and warning stripe.
  h.rot=0
  for(const d of [-1,1]){
   const x=.796*d
   h.box(x,0,.532,.058,.688,.62,black,0,.93)
   for(let j=0;j<5;j++)h.box(x+d*.041,0,.31+.104*j,.054,.552,.047,j===3?brass:iron)
   for(const k of [-1,1]){
    h.box(x,d*k*.323,.54,.129,.072,.756,edge,0,.83)
    h.box(.684*d,k*.339,.959,.24,.093,.092,iron,0,.87)
   }
   for(let j=0;j<8;j++){
    h.box(j*.126-.45,.348*d,.656,.077,.054,.29,j%3?iron:ash,0,.71)
   }
  }
  h.box(0,0,.984,.47,.49,.038,black)
  h.disc(0,0,1.015,.181,.045,edge,0,8)
  h.disc(0,0,1.059,.12,.021,black,0,8)
  h.disc(0,0,1.079,.066,.015,amber,1,6)
 }
 if(type==='dock'||type==='box'){
  if(type==='dock'){
   for(let m=0;m<36;m++){
    const a=PI*m/18;h.rot=a
    h.box(.5,0,.151,.078,.013,.012,m%3?iron:amber,0)
   }
   h.rot=0
   for(const i of [-1,1]){
    h.box(.872*i,.02,.031,.13,1.65,.079,black,0,.83)
    for(let n=0;n<12;n++)h.box(.871*i,n*.131-.705,.107,.116,.099,.048,n%4?iron:brass,0,.86)
    for(let x of [.46,.73]){
     h.disc(i*x,-.62,.91,.041,.242,black,0,8)
     h.disc(i*x,-.62,1.15,.044,.032,0x86fff9,1,8)
    }
    for(let y of [-.235,.492]){
     for(let j=0;j<5;j++)h.box(.558*i,y-.109+j*.054,.475,.062,.03,.021,iron)
     h.tube(i*.73,y,.31,-.23,-.14,.026,.032,brass)
    }
    for(let j=0;j<8;j++)h.box(i*.39,-.62+j*.023,.538,.115,.014,.025,iron)
   }
  }
 }
 return h.data
}
