const {cos,sin,PI}=Math
export function industrial(h,type,id,detail){
 const oxide=0x9b4931,ink=0x101c27,iron=0x556978,steel=0xabb9b8,orange=id===3?0x3371a6:0xdb8d39,light=id===3?0x49efff:0xff9a32
 const disc=(z,r,t,c,m=0)=>h.disc(0,0,z,r,t,c,m,detail?36:16)
 function strut(x,y,z,X,Y,Z,r,c){
  const u=Math.atan2(Y-y,X-x),v=Math.atan2(Z-z,Math.hypot(X-x,Y-y)),n=detail?7:4
  const loop=(a,b,d)=>Array.from({length:n},(_,i)=>{
   const p=r*cos(i*2*PI/n),q=r*sin(i*2*PI/n)
   return [a-sin(u)*p-cos(u)*sin(v)*q,b+cos(u)*p-sin(u)*sin(v)*q,d+cos(v)*q]
  })
  h.solid(loop(x,y,z),loop(X,Y,Z),c)
 }
 if(type==='conduit'||type==='scrap'){
  for(let i of [-1,1])h.tube(i*.113,0,0,-1,1,.075,.075,iron,0,6)
  h.box(0,0,0,.088,2,.07,id?light:ink,id?1:0)
  for(let y of [-.7,.2])h.box(0,y,-.09,.45,.09,.19,ink)
 }else if(type==='winch'){
  for(const i of [-1,1]){
   const x=i*.18
   h.box(x,.18,.01,.067,1.81,.08,iron)
   h.box(x,.18,.19,.04,1.81,.035,orange)
   for(let j=0;j<10;j++){
    const y=-.71+j*.18
    strut(x,y,j%2?.2:.06,x,y+.18,j%2?.06:.2,.019,steel)
    if(detail){
     h.box(x,y,.21,.012,.014,.078,iron)
     h.box(x,y+.09,.286,.01,.185,.009,steel)
     h.box(x*.67,y,.099,.029,.076,.02,light,1)
    }
   }
   strut(x*.55,-.16,.31,x*.55,.14,.53,.025,steel)
   for(const y of [-.6,.95])strut(x*.55,.14,.53,x,y,.2,.012,ink)
   h.box(x*.55,-.5,.04,.176,.47,.29,ink,0,.83)
   for(let j=0;j<6;j++)h.box(x*.55,-.68+j*.066,.33,.138,.041,.018,j===0?orange:iron)
  }
  h.box(0,.29,.012,.33,1.47,.05,ink)
  for(let j=0;j<19;j++)h.box(0,j*.069-.29,.062,.243,.054,.03,j%4?iron:orange,0,.86)
  h.box(.244,-.18,.06,.134,.24,.14,orange,0,.81)
  h.box(.244,-.18,.2,.102,.18,.067,0x68c8ed,2,.84)
  h.disc(0,1.08,-.06,.22,.21,ink)
 }else if(type==='auger'){
  disc(-.13,.37,.45,iron);disc(.32,.3,.095,ink);disc(.415,.17,.047,light,1)
  for(let j=0;j<16;j++){
   h.rot=j*PI/8
   if(j%2)h.box(0,.52,.06,.109,.64,.14,iron)
   h.box(0,.745,-.06,.315,.13,.36,ink)
   h.box(0,.88,.025,.25,.27,.25,j%2?steel:orange,0,.74)
   if(detail)h.box(.044,.874,.272,.136,.183,.026,ink)
   h.box(0,.717,.3,.154,.038,.018,light,1)
  }
 }else if(type==='excavator'||type==='borer'){
  const beast=type==='borer',n=beast?6:8
  disc(-.24,.58,.36,ink);disc(.12,.644,.064,orange);disc(.184,.6,.129,iron)
  disc(.313,.485,.063,ink);disc(.376,.39,.066,orange);disc(.442,.318,.041,ink)
  disc(.483,.25,.055,light,1)
  for(let j=0;j<n;j++){
   h.rot=2*j*PI/n
   if(beast){
    strut(0,.4,.18,0,.84,.49,.136,iron)
    strut(0,.84,.49,0,1.14,-.27,.099,ink)
    h.disc(0,.84,.425,.142,.133,orange,0,10)
    h.disc(0,.84,.558,.073,.02,light,1,8)
    for(let k of [-1,1]){
     strut(k*.11,.45,.22,k*.11,.79,.445,.039,steel)
     strut(k*.086,.84,.41,k*.067,1.2,-.33,.038,oxide)
     h.box(k*.065,1.16,-.35,.094,.36,.15,steel,0,.46)
    }
   }else{
    h.box(0,.84,-.12,.315,.56,.27,ink,0,.84)
    h.box(0,.87,.15,.23,.458,.101,iron,0,.82)
    h.disc(0,1,.25,.099,.06,orange,0,10)
    for(let k of [-1,1]){
     strut(k*.088,.48,.34,k*.088,.92,.21,.043,steel)
     if(detail)for(let q=0;q<8;q++)h.box(.148*k,.66+.056*q,.047,.05,.033,.08,iron)
    }
   }
   h.box(0,.45,.318,.296,.394,.132,beast?oxide:iron,0,.77)
   h.box(0,.44,.45,.196,.24,.031,ink)
   for(let k=0;k<6;k++)h.box(0,.355+.035*k,.481,.174,.017,.024,k===0?light:steel,k===0?1:0)
   if(detail)for(let i of [-1,1])h.disc(i*.111,.577,.451,.017,.026,steel,0,6)
  }
 }else return
 h.rot=0
 return h.data
}
