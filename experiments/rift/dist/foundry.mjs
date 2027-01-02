// Valley set. Buildings stand on the XY plane. Their sockets and doors face
// +Y. Moving units face -Y. One cached geometry is shared by each gait phase.
const {cos,sin,PI,hypot}=Math
const TAU=2*PI
const gunmetal=0x344055,steel=0x697f94,obsidian=0x141d2a,pearl=0xd4e3ec,
      copper=0xd66829,amber=0xffa41b,mint=0x42ffb2,ice=0x62dbff,
      laser=0xff2e13,brick=0x9b2b30,rust=0x743b31,navy=0x244e72
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=v=>{const n=hypot(...v)||1;return v.map(p=>p/n)}
const lerp=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x))
const shifted=(a,x=0,y=0,z=0)=>[a[0]+x,a[1]+y,a[2]+z]
function rod(h,a,b,r,s,col,mat=0,n=5){
 const w=unit(b.map((x,i)=>x-a[i]))
 const u=unit(cross(w,Math.abs(w[2])>.94?[1,0,0]:[0,0,1])),v=cross(w,u)
 const loop=(p,t)=>Array.from({length:n},(_,i)=>{
  const q=(i+.5)*TAU/n
  return p.map((j,k)=>j+t*(cos(q)*u[k]+sin(q)*v[k]))
 })
 h.solid(loop(a,r),loop(b,s),col,mat)
}
function sector(h,a,b,r,R,z,t,color,mat=0){
 h.plate([[r*cos(a),r*sin(a)],[R*cos(a),R*sin(a)],[R*cos(b),R*sin(b)],[r*cos(b),r*sin(b)]],z,t,color,.965,mat)
}

function walker(h,j,near){
 // Heel, knee and hip are separate on each leg. Diagonal pairs alternate.
 const phase=j*PI/4,ride=.045*cos(2*phase)
 for(const side of [-1,1])for(const end of [-1,1]){
  const t=phase+(side===end?PI:0),up=Math.max(0,sin(t))
  const hip=[side*.24,end*.23,.49+ride]
  const knee=[side*(.66+.084*up),end*.38+.096*cos(t),.67+up*.16]
  const foot=[side*.74,end*.49+.204*cos(t),.095+.278*up]
  rod(h,hip,knee,.16,.12,gunmetal,0,5)
  rod(h,lerp(hip,knee,.17),lerp(hip,knee,.75),.18,.13,rust)
  rod(h,knee,foot,.139,.079,steel,0,4)
  rod(h,shifted(knee,0,-.071),shifted(lerp(knee,foot,.67),0,-.061),.105,.075,copper,0,4)
  h.disc(...shifted(knee,0,0,-.09),.145,.2,gunmetal,0,6)
  h.disc(...shifted(knee,0,0,.112),.084,.018,amber,1,6)
  h.box(...shifted(foot,0,-.043,-.092),.205,.348,.151,obsidian,0,.7)
  // Pale cloven toes, armoured knee and linked hydraulic strut. Every
  // cylinder and its shaft use the same end points as the driven leg.
  for(const toe of [-1,1]){
   const [x,y,z]=shifted(foot,toe*.054,-.157,-.091)
   h.plate([[x-.041,y+.061],[x+.041,y+.061],[x+.033,y-.112],[x-.027,y-.135]],z,.076,copper,.56)
  }
  const cap=shifted(knee,side*.022,0,.098)
  rod(h,shifted(lerp(hip,knee,.37),0,0,.081),cap,.126,.112,brick,0,5)
  rod(h,shifted(knee,side*.088,.013,.024),shifted(foot,side*.073,0,.094),.079,.062,obsidian,0,5)
  if(near){
   const a=shifted(knee,side*.116,.065,-.047),b=shifted(foot,side*.081,.052,.061)
   const cut=lerp(a,b,.55)
   rod(h,a,cut,.046,.039,copper,0,8)
   rod(h,cut,b,.023,.023,pearl,0,7)
   rod(h,lerp(a,b,.47),cut,.051,.047,obsidian,0,8)
   const top=shifted(hip,0,end*.135,.074),out=shifted(knee,0,end*.116,.008)
   rod(h,top,lerp(top,out,.53),.063,.055,obsidian,0,7)
   rod(h,lerp(top,out,.47),out,.033,.032,steel,0,6)
   rod(h,shifted(knee,side*.091,0,.017),shifted(knee,side*.16,0,.017),.107,.087,gunmetal,0,8)
   rod(h,shifted(knee,side*.159,0,.017),shifted(knee,side*.17,0,.017),.06,.049,amber,1,7)
   h.disc(...shifted(knee,0,0,.19),.035,.016,obsidian,0,6)
   h.box(...shifted(foot,0,-.076,.108),.124,.043,.015,amber,1,.92)
  }
 }
 h.spine([[-.62,.17,.4,.65],[-.37,.39,.31,.81],[.22,.42,.29,.88],[.56,.31,.36,.74]].map(([y,w,z,u])=>[y,w,z+ride,u+ride]),[copper,brick,gunmetal])
 h.box(0,-.407,.714+ride,.53,.324,.178,obsidian,0,.85)
 h.box(0,-.527,.845+ride,.396,.13,.079,laser,1)
 h.box(0,-.527,.926+ride,.135,.09,.021,pearl,1)
 for(const i of [-1,1]){
  h.box(.283*i,.158,.68+ride,.205,.664,.274,copper,0,.79)
  h.tube(.327*i,0,.63+ride,-.92,-.13,.061,.079,gunmetal,0,6)
  h.tube(.327*i,0,.63+ride,-.95,-.85,.074,.079,laser,1,6)
  h.box(.272*i,.12,.95+ride,.054,.4,.018,amber,1)
 }
 h.box(0,.51,.547+ride,.492,.159,.217,obsidian,0,.823)
 for(const i of [-1,1]){
  h.box(.108*i,.582,.634+ride,.124,.036,.056,laser,1)
  h.box(.388*i,.294,.571+ride,.168,.247,.166,steel,0,.89)
 }
 rod(h,[.31,.357,.772+ride],[.344,.47,1.187+ride],.024,.016,obsidian,0,4)
 h.disc(.344,.47,1.177+ride,.032,.059,laser,1,5)
 h.box(0,.146,.847+ride,.264,.571,.093,obsidian)
 for(let k=0;k<4;k++)h.box(0,k*.105,.94+ride,.245,.042,.029,steel)
 // Cleave the back of the hull into a pair of fluted exhaust stacks.
 for(const s of [-1,1]){
  const x=s*.252,z=.824+ride
  h.spine([[.044,.114,z-.089,z+.165,x],[.369,.132,z-.138,z+.211,x],[.543,.098,z-.192,z+.088,x]],[rust,gunmetal])
  h.tube(x,0,z-.032,.484,.608,.117,.094,obsidian,0,8)
  h.tube(x,0,z-.032,.606,.615,.061,.041,amber,1,8)
  if(near){
   for(let p=0;p<4;p++)h.box(x,.13+p*.068,z+.201+(p-2)*.01,.167,.04,.027,p?obsidian:steel)
   // Optical sight and armored eyelids at the bow.
   h.spine([[-.65,.043,.89+ride,.931+ride,s*.154],[-.48,.071,.832+ride,.99+ride,s*.185],[-.27,.064,.762+ride,.958+ride,s*.176]],[copper,brick])
   h.tube(s*.099,0,.774+ride,-.68,-.58,.037,.058,obsidian,0,8)
   h.tube(s*.099,0,.774+ride,-.687,-.679,.024,.026,laser,1,8)
   h.tube(s*.327,0,.63+ride,-.968,-.951,.061,.066,obsidian,0,8)
   h.tube(s*.327,0,.63+ride,-.969,-.964,.033,.035,amber,1,8)
  }
 }
}

function raptor(h,j,near){
 // The wrist follows the elbow, the long fingers lag behind the wrist.
 // Both detail tiers hit the same wingbeats and keep the same outline.
 const t=j*PI/4,bend=sin(t),tip=sin(t-.84),furl=Math.max(0,cos(t))
 const sway=sin(t-.7)*.11
 const face=(a,b,c,col,mat=5)=>h.tri(a,b,c,shifted(a,0,0,-1),col,mat)
 // The beak bends down past the tooth line. The narrow, high casque sweeps back.
 const rows=[[-.825,.005,-.098,-.079],[-.61,.043,-.021,.067],[-.408,.087,-.038,.144],
             [-.217,.063,-.063,.09],[-.044,.133,-.136,.129],[.158,.085,-.105,.075],
             [.41,.034,-.063+sway*.5,.014+sway*.5],[.654,.006,-.084+sway,-.056+sway]]
 const section=([y,w,z,u])=>[[0,y,z],[w,y,z*.45+u*.55],[0,y,u],[-w,y,z*.45+u*.55]]
 for(let k=1;k<rows.length;k++){
  const a=section(rows[k-1]),b=section(rows[k]),ref=[0,a[0][1],(a[0][2]+a[2][2])*.5]
  for(let m=0;m<4;m++){
   const n=(m+1)%4
   const c=k<3?(m===0||m===3?0xab4230:0xffb056):k===5?0x9e213c:0x651533
   h.tri(a[m],a[n],b[m],ref,c,5)
   h.tri(a[n],b[n],b[m],ref,c,5)
  }
 }
 for(const s of [-1,1]){
  const ear=[s*.087,-.408,.062],crest=[s*.015,-.017,.312],rib=[s*.133,-.044,.026]
  const eye=[s*.079,-.393,.113]
  const crown=[0,-.015,.318]
  h.tri([0,-.408,.144],crest,crown,[0,-.3,0],0xff8327,1)
  h.tri(ear,[0,-.408,.144],crest,[0,-.3,0],0xf54c27,5)
  h.tri(ear,crest,[s*.059,-.19,.023],[0,-.3,0],0xa91c3c,5)
  h.tri(ear,eye,[s*.07,-.29,.109],[0,-.37,0],0xffe270,1)
  const foot=[s*.19,.39,-.06+.084*bend]
  const shoulder=[s*.064,-.215,.024]
  const arm=[s*(.406-.055*furl),-.26+.104*furl,.267*bend]
  const wrist=[s*(.75-.09*furl),-.123+.154*furl,.31*bend+.18*tip]
  const claw=[s*(1.056-.114*furl),.142+.29*furl,.35*bend+.393*tip]
  const point=[s*.555,.30+.14*furl,.241*bend+.21*tip-.035]
  const tendon=shifted(lerp(wrist,claw,.55),0,.232,.021)
  const bones=[[shoulder,foot],[arm,point],[wrist,tendon],[claw,claw]]
  // Crease at each finger, billow between them. The trailing edge pulls in
  // on the upstroke. Fold a narrow incandescent band into the leading edge.
  const stops=near?[0,.09,.19,.59,.88,1]:[0,.175,1]
  const colors=near?[0xff8a30,0xed512e,0xc4323a,0x85153b,0x461432]:[0xff7d27,0xa31c3b]
  const slices=near?4:2
  for(let i=1;i<bones.length;i++){
   let prev
   for(let p=0;p<=slices;p++){
    const u=p/slices,wave=sin(PI*u),a=lerp(bones[i-1][0],bones[i][0],u)
    const b=lerp(bones[i-1][1],bones[i][1],u)
    b[1]-=wave*(.091+.03*furl)
    const band=stops.map(v=>{
     const x=lerp(a,b,v)
     x[2]+=(.087+.038*wave-.026*bend)*sin(PI*v)*(i===3?1-u:1)
     return x
    })
    if(p===0&&i===1){
     for(let k=1;k<band.length;k++)face(band[k-1],rib,band[k],0xbe3532)
    }
    if(near&&p===0&&i>1){
     // Lay each finger on the very same curve as the membrane, tapering
     // from a dark leading joint to a thin golden hook at the trailing edge.
     const edge=band.map((q,k)=>shifted(q,s*(.015-.0018*k),0,.008))
     for(let k=1;k<band.length;k++){
      const c=k<3?0x572138:0xff9f31
      const u=shifted(band[k-1],0,0,.005),v=shifted(band[k],0,0,.005)
      face(u,v,edge[k-1],c)
      face(v,edge[k],edge[k-1],c)
     }
    }
    if(prev)for(let k=1;k<band.length;k++){
     const c=k===1&&i===1?0xff9a32:colors[k-1]
     const m=k===1?1:5
     face(prev[k-1],prev[k],band[k-1],c,m)
     face(prev[k],band[k],band[k-1],c,m)
    }
    prev=band
   }
  }
  face(rib,foot,[0,.352,sway*.4],0x711136)
  const fan=[s*.099,.627,-.012+sway]
  face([0,.374,sway*.47],fan,[0,.654,-.065+sway],0xfc5427,1)
  if(near){
   // Bone forks and curved, two-part talons, carried along by each pose.
   for(const [a,b,r] of [[shoulder,arm,.033],[arm,wrist,.026],[wrist,claw,.018]]){
    rod(h,a,b,r,r*.49,0x6e1d29,5,4)
   }
   const hook=shifted(arm,.059*s,-.073,-.03)
   rod(h,arm,hook,.025,.004,0xffd989,5,4)
   rod(h,shifted(rib,0,.14,-.066),foot,.041,.016,0x5c1639,5,4)
   rod(h,foot,shifted(foot,.013*s,.071,-.047),.023,.004,0xf6a039,5,4)
   rod(h,[s*.019,-.37,.154],crest,.016,.008,0xff7425,1,3)
   rod(h,eye,shifted(eye,.019*s,.023,-.013),.024,.018,0xffe16f,1,5)
   rod(h,ear,shifted(ear,.023*s,-.018,.005),.033,.02,0x330d21,5,5)
   face([0,.381,sway*.48],fan,[s*.049,.707,-.043+sway],0x852340)
  }
 }
}

function dock(h){
 // Open drydock with a recessed service bed, two rail-mounted repair arms
 // and a green navigation beacon at the end of each guide rail.
 h.box(0,0,-.021,1.53,1.53,.1,obsidian,0,.93)
 h.disc(0,.028,.08,.523,.061,steel,0,16)
 h.disc(0,.028,.14,.437,.037,gunmetal,0,16)
 for(let k=0;k<16;k++)sector(h,k*PI/8+.013,(k+1)*PI/8-.013,.393,.431,.176,.015,mint,1)
 h.box(0,.022,.18,.137,.438,.019,mint,1)
 h.box(0,.022,.183,.431,.137,.019,mint,1)
 h.box(0,-.649,.075,1.21,.38,.319,gunmetal,0,.91)
 h.box(0,-.661,.394,1.132,.327,.133,pearl,0,.86)
 h.box(0,-.471,.221,.9,.03,.095,ice,1)
 h.box(0,-.65,.527,.62,.186,.018,gunmetal,0,.86)
 for(let i=0;i<6;i++)h.box((i-2.5)*.084,-.65,.544,.044,.157,.028,steel)
 h.disc(.62,-.588,.987,.042,.317,gunmetal,0,6)
 h.disc(.62,-.588,1.304,.046,.048,amber,1,6)
 for(const i of [-1,1]){
  const x=.616*i
  h.box(x,.01,.076,.39,1.57,.156,steel,0,.89)
  h.box(.471*i,.079,.218,.048,1.42,.022,mint,1)
  for(const y of [-.235,.492]){
   h.box(.662*i,y,.226,.32,.334,.244,pearl,0,.76)
   h.box(.681*i,y,.466,.147,.219,.027,navy)
   h.box(.681*i,y,.496,.06,.153,.01,ice,1)
  }
  h.box(x,-.581,.215,.379,.453,.548,navy,0,.79)
  h.box(x,-.581,.762,.337,.365,.071,mint,1)
  h.box(x,-.581,.832,.326,.361,.132,pearl,0,.66)
  h.box(x,-.581,.963,.13,.193,.022,gunmetal)
  h.box(x,.774,.207,.19,.102,.127,mint,1)
  h.box(.584*i,-.397,.354,.211,.32,.073,steel,0,.872)
  for(const u of [-.029,.029]){
   rod(h,[.812*i,.414,.157+u],[.812*i,-.33,.157+u],.027,.023,steel,0,5)
  }
  for(const y of [.46,.62]){
   h.box(.314*i,y,.083,.086,.038,.023,amber,1)
  }
  const elbow=[i*.581,.165,.687]
  rod(h,[i*.735,.16,.218],elbow,.092,.079,navy)
  rod(h,elbow,[i*.297,.115,.527],.071,.045,pearl)
  h.disc(...shifted(elbow,0,0,-.076),.084,.168,copper,0,6)
  h.box(.293*i,.116,.431,.094,.164,.099,steel)
  h.box(.293*i,.116,.411,.059,.106,.038,mint,1)
 }
}

function cradle(h,power){
 h.disc(0,0,-.05,1,.12,obsidian,0,24)
 h.disc(0,0,.061,.755,.062,steel,0,24)
 h.disc(0,0,.122,.587,.07,obsidian,0,20)
 h.disc(0,0,.19,.38,.046,navy,0,16)
 for(let i=0;i<24;i++){
  const a=i*PI/12,b=a+PI/12,live=((i+2)%24)<power*8
  sector(h,a+.009,b-.009,.692,.956,.067,.111,i%3?gunmetal:steel)
  sector(h,a+.014,b-.014,.625,.668,.127,.024,live?(i%3?pearl:amber):obsidian,live&&i%3===0?1:0)
  sector(h,a+.007,b-.007,.398,.574,.192,.03,i%2?steel:gunmetal)
  if(i%2===0)sector(h,a+.037,b-.037,.446,.559,.221,.015,live?ice:obsidian,live?1:0)
  if(i%3===0){
   h.rot=(a+b)*.5
   h.box(.827,0,.175,.273,.111,.111,pearl,0,.79)
   h.box(.827,0,.286,.15,.051,.023,copper)
   h.rot=0
  }
 }
 for(let i=0;i<3;i++){
  h.rot=i*TAU/3
  h.box(0,.229,.234,.092,.254,.024,i<power?ice:obsidian,i<power?1:0)
  h.box(0,.806,.176,.231,.148,.025,obsidian)
  h.box(0,.806,.201,.174,.098,.014,i<power?mint:amber,1)
 }
}

function gantry(h){
 h.box(0,0,0,.73,.697,.296,gunmetal,0,.75)
 h.box(0,0,.294,.639,.594,.092,amber,1)
 h.box(0,0,.382,.619,.557,.102,steel,0,.89)
 for(const i of [-1,1]){
  h.box(.208*i,0,.47,.124,.366,1.165,pearl)
  h.box(.208*i,.183,.619,.07,.021,.827,amber,1)
  rod(h,[.217*i,-.063,.727],[.182*i,-.593,1.536],.065,.044,steel)
 }
 for(let i=0;i<3;i++){
  const a=.47+.37*i
  for(const y of [-.13,.13]){
   rod(h,[-.186,y,a],[.186,y,a+.35],.04,.04,copper,0,4)
   rod(h,[.186,y,a],[-.186,y,a+.35],.04,.04,copper,0,4)
  }
 }
 h.box(0,-.316,1.531,.57,1.197,.234,gunmetal,0,.87)
 h.box(0,-.306,1.759,.499,1.016,.138,copper,0,.91)
 h.box(0,-.816,1.523,.422,.26,.138,ice,1)
 h.box(0,-.354,1.899,.115,.766,.032,pearl)
 h.disc(0,.085,1.899,.139,.079,amber,1,8)
}


function citadel(h){
 h.disc(0,0,-.041,1,.202,obsidian,0,10)
 h.disc(0,0,.159,.842,.063,laser,1,10)
 h.disc(0,0,.222,.826,.253,brick,0,10)
 h.disc(0,0,.474,.532,.121,gunmetal,0,12)
 h.disc(0,0,.595,.402,.048,amber,1,10)
 h.disc(0,0,.639,.331,.274,obsidian,0,10)
 h.disc(0,0,.907,.285,.081,laser,1,10)
 h.disc(0,0,.986,.245,.224,steel,0,10)
 h.disc(0,0,1.205,.143,.074,amber,1,10)
 for(let i=0;i<5;i++){
  h.rot=i*TAU/5+PI
  h.box(0,.719,0,.423,.61,.486,gunmetal,0,.738)
  h.box(0,.705,.475,.341,.508,.097,steel,0,.86)
  h.box(0,.74,.571,.214,.318,.04,obsidian)
  h.box(0,.755,.612,.092,.259,.033,laser,1)
  h.box(0,.446,.575,.186,.159,.462,brick,0,.63)
  h.box(0,.446,1.032,.137,.144,.041,laser,1)
 }
}

function cell(h){
 h.disc(0,0,0,.72,.164,obsidian,0,8)
 h.disc(0,0,.16,.689,.124,pearl,0,8)
 h.disc(0,0,.28,.479,.827,0x0a71ed,1,12)
 h.disc(0,0,.731,.509,.111,ice,1,12)
 h.disc(0,0,1.082,.681,.167,navy,0,8)
 h.disc(0,0,1.248,.573,.078,pearl,0,8)
 h.disc(0,0,1.324,.457,.105,0x0776fc,1,8)
 h.disc(0,0,1.426,.299,.051,ice,1,8)
 for(let i=0;i<4;i++){
  h.rot=i*PI/2
  h.box(0,.539,.256,.199,.184,.847,steel)
  h.box(0,.635,.53,.105,.023,.383,ice,1)
  h.box(0,.676,1.011,.227,.28,.259,amber,0,.72)
 }
}

function vault(h){
 // Asymmetric basalt arch with broken columns around an exposed mineral seam.
 const rings=[]
 for(let i=0;i<=16;i++){
  const a=i*PI/16,c=cos(a),s=sin(a)
  const point=(r,y)=>[c*r,y,r*s*1.03]
  const outer=.866+.064*cos(a*7)+.09*sin(a*13)
  const k=.494+.031*sin(a*14),d=.36+.053*cos(a*5)
  rings.push([point(k*.79,-.56),point(k,d),point(outer,d+.066),point(outer+.091,-.26),point(outer*.69,-.74)])
 }
 for(let i=0;i<16;i++){
  const A=rings[i],B=rings[i+1]
  const ref=A[0].map((p,j)=>A.reduce((n,q)=>n+q[j],0)/5)
  for(let k=0;k<5;k++){
   const j=(k+1)%5,color=k===0?0x251e35:[0x635864,0x746570,0x8c8388,0x695a63][(i*9+k*7)%4]
   h.tri(A[k],A[j],B[j],ref,color,3)
   h.tri(A[k],B[k],B[j],ref,color,3)
  }
  h.tri([0,-.57,.013],A[0],B[0],[0,-1,.21],0x0d0a1a,3)
 }
 for(const i of [-1,1])for(let n=0;n<6;n++){
  const p=[i*(.5+.077*n),.483-.063*n,.016]
  const u=[i*(.513+.07*n),.428-.068*n,.319+.173*sin(1.11*n+i)]
  rod(h,p,u,.135,.077,0x4e4256,3)
  rod(h,u,shifted(u,.033*i,0,.105),.068,.009,n%2?0xd34578:0xffae5c,1)
 }
 // Fan of broken strata and a skewed line of lichen on the arch.
 for(let i=0;i<17;i++){
  const a=i*2.39,r=.28+.035*i
  const p=[r*cos(a)*.89,-.21+.171*sin(a),.75-.266*r]
  const q=shifted(p,.13*cos(a),-.19,.28+.175*sin(a*3.1))
  rod(h,p,q,.191,.051+i%3*.037,[0x5c4d5b,0x514c59,0x5b6348,0x8c7783][i%4],3)
 }
 h.box(0,-.071,.003,1.071,.988,.013,0x121323,3)
}

function mast(h){
 h.disc(0,0,-.018,.755,.172,gunmetal,0,8)
 h.disc(0,0,.154,.665,.081,amber,1,8)
 h.disc(0,0,.233,.611,.212,steel,0,8)
 for(let i=0;i<3;i++){
  const a=i*TAU/3
  const p=[.443*cos(a),.443*sin(a),.406],q=[.133*cos(a),.133*sin(a),1.173]
  rod(h,p,q,.099,.058,copper,0,4)
  rod(h,p,[-.133*cos(a),-.133*sin(a),1.173],.033,.033,gunmetal,0,4)
 }
 h.disc(0,0,1.118,.209,.166,gunmetal,0,8)
 // Off-axis parabolic receiver. The feed sits above its apex.
 const apex=[0,0,1.27]
 const rim=Array.from({length:16},(_,i)=>{
  const a=i*TAU/16
  return [.896*cos(a),.147+.449*sin(a),1.475-.358*sin(a)]
 })
 for(let i=0;i<16;i++){
  const p=rim[i],q=rim[(i+1)%16]
  h.tri(apex,p,q,[0,-1,1.02],i%4?pearl:steel)
  h.tri(apex,p,q,[0,1,2.38],gunmetal)
  if(i%4===0)rod(h,p,[0,.36,1.787],.024,.016,gunmetal,0,4)
 }
 h.disc(0,.36,1.776,.124,.091,laser,1,6)
}

function wreck(h){
 h.box(0,0,-.056,1.54,1.226,.149,obsidian,0,.93)
 h.box(-.49,-.29,.073,.586,.679,.38,gunmetal,0,.731)
 h.box(-.49,-.29,.441,.466,.506,.082,obsidian)
 for(const i of [-1,1]){
  const p=[.355*i,-.37,.149],q=[.481*i,-.43,.862+.182*i]
  rod(h,p,q,.161,.136,rust,3,7)
  rod(h,q,shifted(q,.029*i,0,.091),.156,.128,obsidian,3,7)
 }
 for(let k=0;k<16;k++){
  const a=k*2.39,r=.824-.029*k
  h.rot=a
  h.box(0,r,.051,.157+.24*Math.abs(cos(k)),.286,.081+.172*(1+sin(a*4)),[0x483b3b,0x201e26,0x5b483b,0x3e4552][k%4],3,.67)
  if(k%3===0)h.box(-.063,r,.073,.079,.218,.204,0xe1420e,1)
 }
}

function burntStation(h){
 wreck(h)
 h.rot=0
 // Three split heat exchangers and lengths of conduit protrude through the roof.
 for(let i of [-1,1]){
  const p=[.355*i,-.37,.149],q=[.481*i,-.43,.862+.182*i]
  for(let j=1;j<6;j++){
   const k=j/6
   rod(h,lerp(p,q,k),lerp(p,q,k+.044),.16,.163,j===4?copper:steel,0,12)
  }
  for(let j=0;j<8;j++){
   const a=j*PI/4
   const x=q[0]+.029*i+.101*cos(a),y=q[1]+.101*sin(a)
   rod(h,[x,y,q[2]+.074],[x+.037*cos(a),y+.04*sin(a),q[2]+.17+.083*cos(a*3)],.028,.017,j%2?rust:gunmetal)
  }
  rod(h,shifted(q,.029*i,0,.09),shifted(q,.029*i,0,.095),.072,.071,0xf65918,1,10)
  rod(h,shifted(q,.029*i,0,.094),shifted(q,.029*i,0,.098),.053,.052,0x391015,0,9)
  for(let j=0;j<3;j++){
   const a=[.62*i,.33,.32+j*.039],b=[(.45+.03*j)*i,.035,.56+j*.03],c=[q[0],q[1],q[2]*.74+j*.05]
   rod(h,a,b,.018,.019,j?steel:copper)
   rod(h,b,c,.018,.019,j?steel:copper)
  }
 }
 for(let j=0;j<13;j++){
  h.rot=2.31*j
  const size=.14+.06*sin(j)
  h.box(.924,.12,.04,.32,size,.033,j%3?steel:rust,0,.78)
  if(j%3)h.box(.86,.12,.073,.046,size,.01,obsidian)
 }
 h.rot=0
}
function barricade(h){
 h.box(0,0,-.038,1.877,.846,.216,obsidian,0,.88)
 h.box(0,0,.169,1.581,.637,.693,steel,0,.886)
 h.box(0,0,.858,1.386,.561,.124,gunmetal,0,.93)
 for(let i of [-1,1]){
  h.box(.684*i,0,.146,.251,.84,.859,copper,0,.719)
  h.box(.684*i,0,1.002,.166,.349,.067,amber,1)
  h.box(0,.31*i,.366,1.129,.041,.311,gunmetal,0,.924)
  h.box(0,.332*i,.462,.844,.017,.084,amber,1)
  h.box(.426*i,0,.97,.033,.396,.028,steel)
  for(let j=0;j<2;j++){
   let x=i*(.375-.246*j)
   h.plate([[x-.153,-.211],[x-.025,-.211],[x+.154,.208],[x+.024,.208]],.983,.016,amber)
  }
 }
}

const assets={walker,raptor,dock,cradle,gantry,citadel,cell,vault,mast,wreck:burntStation,box:barricade}
export function buildAsset(h,type,id,near=0){
 if(!Object.hasOwn(assets,type))return null
 assets[type](h,type==='cradle'&&!Number.isFinite(id)?3:(id||0)&7,near)
 return h.data
}

