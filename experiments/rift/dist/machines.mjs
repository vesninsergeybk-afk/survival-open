// The Cordon. Soot enamel, exposed heat sinks, narrow cut-through position lamps.
const {sin,cos,PI}=Math
const black=0x141923,iron=0x344055,edge=0x86929a,paint=0xb62832,amber=0xff5926,
      eye=0xffc079,ash=0x463539,brass=0xb88253,bone=0xe1d6be,violet=0xff427e
export function machine(h,type,id){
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
 if(type!=='corsair')return null
 const harrier=id===1,jammer=id===2,guard=id===3
 const light=harrier?violet:amber,shell=harrier?0x941b52:jammer?brass:guard?0x9b2821:paint
 const wing=harrier?36:guard?25:32
 h.spine([[-34,1,-1,.3],[-16,6.6,-4,4],[-4,9,-6,9],[10,10,-6,8],[23,4,-3,3]],[edge,iron,black,iron])
 h.spine([[-32,.32,-.1,1],[-12,4,0,6.3],[-7,6,2,7.4],[2,5,5,9.5],[15,4,2,8.5],[22,2,0,4]],[shell,bone,black,shell,iron])
 h.spine([[-19,.6,3,4],[-9,3.8,5,8],[-1,4,7,10.8],[5,2,8,9.6]],0x194358,2)
 h.box(0,11,8.6,1,7,.6,light,1)
 for(const i of [-1,1]){
  const y=jammer?-17:harrier?-11:guard?14:22
  const blade=(shape,z,hgt,col,mat=0)=>h.plate(shape.map(([x,y])=>[i*x,y]),z,hgt,col,.86,mat)
  blade([[5,-16],[wing,y-6],[wing-3,y+4],[16,18],[6,17]],-3,5,black)
  blade([[6,-14],[wing-1,y-5],[wing-5,y+1],[14,14],[7,15]],2,2,shell)
  blade([[8,-12],[wing-2,y-5],[wing-4,y-3],[10,-6]],4,.66,edge)
  blade([[16,-3],[wing-6,y-2],[wing-8,y+1],[15,5]],4,.55,iron)
  blade([[8,-10],[12,-5],[12,11],[7,10]],3,4,shell)
  h.engine(11*i,17,0,4.7,light,true)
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
   for(let j=0;j<3;j++)h.box(i*20,j*4-7,2.8,3,3,1.88,shell,0,.7)
  }
 }
 if(jammer){
  for(const [z,r,c,m] of [[8,9,black,0],[10,8.2,light,1],[11,7.6,iron,0],[13,5.4,brass,0],[14,2.4,eye,1]])h.disc(0,6,z,r,2.15,c,m,20)
 }
 return h.data
}
export function detail(h,type,id){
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
   for(let j=0;j<5;j++)h.box(i*.482,.105+j*.063,.57+ride,.043,.028,.24,j%2?edge:ash)
   h.tube(i*.325,0,.63+ride,-.93,-.62,.078,.117,black,0,12)
   for(let j=0;j<4;j++)h.tube(i*.325,0,.63+ride,-.89+j*.093,-.873+j*.093,.091+j*.013,.094+j*.013,j===0?amber:edge,j===0?1:0,10)
   h.tube(i*.32,0,.75+ride,-.73,-.31,.025,.048,brass,0,7)
   h.box(i*.232,.18,.96+ride,.085,.5,.022,bone)
   for(const e of [-1,1]){
    let t=id*PI/4+(e===i?PI:0),up=Math.max(0,sin(t))
    let xx=i*(.66+.084*up),y=e*.38+.096*cos(t),z=.67+up*.16
    h.disc(xx,y,z+.132,.087,.042,black,0,10)
    h.disc(xx,y,z+.176,.052,.016,brass,0,9)
    h.box(i*.74,e*.49+.204*cos(t),.13+.278*up,.19,.18,.064,edge,0,.66)
   }
  }
  for(let j=0;j<7;j++)h.box(0,.01+j*.053,.961+ride,.18,.019,.022,iron)
  h.tube(0,0,.694+ride,-.7,-.47,.128,.16,black,0,14)
  h.tube(0,0,.694+ride,-.715,-.698,.091,.106,amber,1,14)
  h.tube(0,0,.694+ride,-.722,-.714,.054,.068,eye,1,12)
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
