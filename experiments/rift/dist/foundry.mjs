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

function walker(h,j){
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
}

function raptor(h,j){
 // Each membrane spans a shoulder, flexing elbow and wrist. Orange leading
 // edges mark the profile against rock and moss, even in the middle of a swarm.
 const t=j*PI/4,bend=sin(t),tip=sin(t-.84),furl=Math.max(0,cos(t))
 const face=(a,b,c,col,mat=0)=>h.tri(a,b,c,shifted(a,0,0,-1),col,mat)
 const keel=[0,-.27,.1],back=[0,.18,.091],belly=[0,.08,-.145]
 const beak=[0,-.811,-.055],crest=[0,.059,.243],tail=[0,.63,-.074+.11*sin(t-.7)]
 for(const i of [-1,1]){
  const ear=[i*.09,-.39,.075],neck=[i*.066,-.24,-.028],rib=[i*.115,-.02,.024]
  const arm=[i*(.43-.063*furl),-.221+.12*furl,.267*bend]
  const wrist=[i*(.75-.09*furl),-.11+.16*furl,.31*bend+.18*tip]
  const claw=[i*(1.051-.114*furl),.12+.29*furl,.35*bend+.393*tip]
  const finger=[i*.564,.24+.141*furl,.241*bend+.21*tip-.035]
  const toe=[i*.198,.345,-.062+.083*bend]
  const ridge=shifted(arm,0,.106,.017)
  const tipRim=lerp(finger,wrist,.68)
  face(beak,ear,neck,0xffbc53)
  face(beak,ear,[0,-.36,.137],0xffac41)
  face(ear,[0,-.36,.137],crest,0xc44a2b)
  face(crest,[0,-.36,.137],[0,.124,.292],0xffae51)
  face(ear,[0,.124,.292],crest,0xff6826)
  face(lerp(back,tail,.47),tail,[i*.069,.585,tail[2]+.081],0xff901a,1)
  face(ear,neck,crest,0x681b32)
  face(ear,shifted(ear,-.025*i,.115,.056),shifted(ear,-.029*i,.041,-.028),0xffed61,1)
  face(neck,keel,rib,0x8c2939)
  face(keel,back,rib,0xe0632e)
  face(back,tail,rib,0xa23839)
  face(tail,toe,rib,0x591e42)
  face(arm,ridge,neck,0xff8823,1)
  face(arm,ridge,wrist,0xe26328)
  face(wrist,ridge,tipRim,0xbb363a)
  face(claw,tipRim,wrist,0xff952d)
  face(claw,tipRim,finger,0x842241)
  face(tipRim,finger,ridge,0xcc3a43)
  face(finger,ridge,toe,0x9e2645)
  face(ridge,rib,toe,0xbf4145)
  face(neck,ridge,rib,0xe1603a)
  face(rib,belly,neck,0x641d2f)
  // Underwing faces stay visible when the leading edge rolls over.
  h.tri(neck,ridge,finger,shifted(neck,0,0,1),0x98294b)
  h.tri(wrist,ridge,claw,shifted(wrist,0,0,1),0xcc5936)
  h.tri(finger,toe,rib,shifted(finger,0,0,1),0x781d43)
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

const assets={walker,raptor,dock,cradle,gantry,citadel,cell,vault,mast,wreck,box:barricade}
export function buildAsset(h,type,id){
 if(!Object.hasOwn(assets,type))return null
 assets[type](h,type==='cradle'&&!Number.isFinite(id)?3:(id||0)&7)
 return h.data
}
