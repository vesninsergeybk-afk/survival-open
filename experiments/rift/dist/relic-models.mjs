// Iva and the deep swarm. Radii, offsets and heights are in local model units.
// Disk sockets face +Z. Fold the shell and the outriggers with phases 0..7.
const {sin,cos,PI,hypot}=Math,T=2*PI
const bone=0xffefce,nacre=0xc9f0e2,jade=0x187470,shade=0x153332,
 brass=0xcb8134,foil=0xffc35d,light=0x34ffe1,ice=0x9ffff6,
 onyx=0x191121,oxblood=0x600f26,ruby=0xc81429,red=0xff2e1d,
 blue=0x168bd0,metal=0xaac7dc,gun=0x35485d,coal=0x13233a
const arc=(a,r,z,t=0)=>[cos(a)*r-sin(a)*t,sin(a)*r+cos(a)*t,z]
const shift=([x,y,z],i,j,k)=>[x+i,y+j,z+k]
const mid=(a,b,k=.5)=>a.map((p,j)=>p+(b[j]-p)*k)
const cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i]
const unit=v=>{const m=hypot(...v)||1;return v.map(x=>x/m)}
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
function spar(h,a,b,r,s,color,mat=0,n=5){
 const w=unit(b.map((x,j)=>x-a[j])),u=unit(cross(w,Math.abs(w[2])>.94?[1,0,0]:[0,0,1])),v=cross(w,u)
 const ring=(p,k)=>seq(n,i=>p.map((x,j)=>x+k*(u[j]*cos(i*T/n)+v[j]*sin(i*T/n))))
 h.solid(ring(a,r),ring(b,s),color,mat)
}
// A swept leaf with a keel, an enamel strip and a darker underside. Only the
// outer skin is drawn, so model cost depends on curvature, not internal caps.
function leaf(h,a,rows,top,bottom,trim,mat=0){
 let last,previous
 for(let i=0;i<rows.length;i++){
  const [r,z,w,d,t=0]=rows[i],lo=rows[Math.max(0,i-1)],hi=rows[Math.min(rows.length-1,i+1)]
  const [dr,dz]=unit([hi[0]-lo[0],hi[1]-lo[1]])
  const at=(x,y)=>arc(a,r-x*dz*d,z+x*dr*d,t+y*w)
  const center=at(0,0),ring=[at(0,-1),at(.96,-.13),at(.96,.13),at(0,1),at(-.63,0)]
  if(last){
   const ref=mid(center,previous)
   for(let j=0;j<5;j++){
    const k=(j+1)%5,color=j===1?trim:j>=3?bottom:top
    const glow=j===1?mat:0
    h.tri(last[j],ring[j],ring[k],ref,color,glow)
    h.tri(last[j],ring[k],last[k],ref,color,glow)
   }
  }
  previous=center;last=ring
 }
}
function annulus(h,z,r,R,d,col,mat=0,n=16,gap=0){
 for(let j=0;j<n;j++){
  const section=a=>[arc(a,r,z),arc(a,R,z),arc(a,R-d*.22,z+d),arc(a,r+d*.15,z+d)]
  h.solid(section(T*(j+gap)/n),section(T*(j+1-gap)/n),col,mat)
 }
}
function ivory(h,u){
 // Six exposed root fans keep the ground silhouette distinct even when dormant.
 h.disc(0,0,0,.405,.092,shade,0,16)
 h.disc(0,0,.088,.334,.084,jade,0,16)
 annulus(h,.106,.355,.409,.032,brass,0,12,.06)
 for(let j=0;j<6;j++){
  const a=T*j/6+.18
  leaf(h,a+.51,[[.12,.07,0,0],[.34,.097,.101,.082],[.49,.117,.09,.069,.04],
   [.63,.096,.056,.049,.140],[.79,.047,.048,.036,.184],[.926,.016,0,0,.151]],nacre,jade,brass)
  leaf(h,a+.51,[[.48,.114,0,0,.041],[.61,.062,.032,.024,-.024],[.71,.031,.023,.021,-.131],[.84,.01,0,0,-.139]],foil,shade,foil)
  // Luminous nerve at the junction between adjacent roots.
  h.disc(...arc(a+.57,.503,.171),.033,.018,light,1,6)
  // The gilded shoulder pivots around an enamelled ball.
  const A=arc(a,.291,.129),B=arc(a,.389,.24)
  spar(h,A,B,.087,.063,brass,0,6)
  h.disc(...B,.066,.029,foil,0,7)
  const v=u*(.87+.13*cos(j*PI)),q=j%2?1:-1
  const rows=[
   [.373,.203,0,0,0],
   [.427+.022*v,.32,.087,.043,.01],
   [.475+.087*v,.482-.106*v,.154,.06,.048],
   [.444+.231*v,.627-.222*v,.178,.073,.083],
   [.344+.478*v,.783-.440*v,.142,.054,.107],
   [.257+.644*v,.86-.514*v,.083,.045,.099],
   [.176+.792*v,.938-.494*v,.044,.023,.061],
   [.107+.889*v,.982-.439*v,0,0,.012]
  ].map(([r,z,w,d,t])=>[r,z+.047*v*q*r,w,d,t])
  leaf(h,a,rows,j%2?nacre:bone,jade,foil)
  const nerve=rows.slice(1,-1).map(([r,z,w,d,t],i)=>{
   const p=rows[i],q=rows[i+2],[dr,dz]=unit([q[0]-p[0],q[1]-p[1]])
   return arc(a,r+.633*dz*d,z-.633*dr*d,t)
  })
  for(let i=1;i<nerve.length;i++)spar(h,nerve[i-1],nerve[i],.014,.012,i===3?light:foil,i===3?1:0,4)
  // Three smaller, counter-curved gills unfold below each ivory blade.
  for(let f=0;f<3;f++){
   const k=f/2,r=.53+.34*v-.17*k
   leaf(h,a+.19+.138*f,[[.28,.157,0,0],[.44,.245,.052,.025,.02],
    [r,.36-.082*v+.056*k,.075,.028,.066],[r+.18,.506-.183*v+.058*k,.04,.019,.082],
    [r+.29,.608-.32*v+.115*k,0,0,.135]],f===1?jade:0x50c4b8,shade,ice,1)
  }
  // A second gold sepal hugs the outside face, then sails away from it.
  leaf(h,a,[[.367,.199,0,0],[.479,.285,.054,.036],[.566+.029*v,.395-.065*v,.073,.036,-.007],
   [.585+.139*v,.51-.213*v,.036,.025,-.03],[.57+.231*v,.586-.29*v,0,0,-.072]],brass,shade,ice,1)
  // Six free tips in the upper crown. The widening gaps reveal the reactor.
  const b=a+.487
  leaf(h,b,[[.215,.146,0,0],[.244,.312,.057,.032],[.258+.066*u,.475,.058,.027],
   [.195+.242*u,.62,.034,.02],[.129+.405*u,.816-.059*u,0,0]],foil,jade,light,1)
  const c=arc(b,.144+.382*u,.751-.029*u)
  spar(h,c,shift(c,0,0,.082),.034,.001,ice,1,5)
 }
 // Deep well, with an actual open bore and two separated luminous arcs.
 h.disc(0,0,.173,.182,.042,shade,0,16)
 h.disc(0,0,.215,.126,.016,jade,0,16)
 annulus(h,.241,.124,.202,.072,foil,0,12,.04)
 annulus(h,.328,.108,.166,.11,jade,0,14)
 annulus(h,.444,.111,.191,.054,light,1,14,.034)
 annulus(h,.511+.064*u,.164,.223,.041,bone,0,16,.049)
 annulus(h,.539+.064*u,.084,.144,.036,ice,1,12,.023)
 for(let j=0;j<12;j++){
  const a=T*j/12,b=a+.26*u
  const p=arc(a,.156,.52),q=arc(b,.225+.055*u,.679+.037*u),r=arc(b+.27,.102+.126*u,.85+.116*u)
  spar(h,p,q,.016,.026,foil,0,5);spar(h,q,r,.026,.004,j%2?nacre:ice,1,5)
  h.disc(...q,.032,.024,light,1,6)
 }
 spar(h,[0,0,.54],[0,0,.741+.132*u],.06,.124,light,1,9)
 spar(h,[0,0,.741+.132*u],[0,0,.887+.125*u],.124,.002,ice,1,9)
}
function choir(h){
 // A black iron whirlpool, an incandescent seam and seven hooked jaws.
 spar(h,[0,0,-.37],[0,0,-.058],.018,.451,oxblood,0,10)
 spar(h,[0,0,-.063],[0,0,.131],.447,.323,onyx,0,10)
 annulus(h,.122,.161,.309,.055,ruby,0,10,.065)
 spar(h,[0,0,.117],[0,0,.324],.138,.018,red,1,7)
 for(let j=0;j<7;j++){
  const a=j*T/7
  leaf(h,a,[[.163,-.071,0,0],[.369,.003,.138,.119],[.598,.115,.178,.114,-.143],
    [.738,.228,.09,.073,-.33],[.721,.283,.048,.041,-.486],[.679,.311,0,0,-.706]],onyx,oxblood,red,1)
  leaf(h,a+.29,[[.31,.006,0,0],[.462,-.139,.091,.051],[.642,-.204,.068,.064,-.127],[.788,-.36,0,0,-.278]],ruby,onyx,oxblood)
  const dot=arc(a+.155,.397,.106)
  spar(h,dot,arc(a+.505,.286,.405),.061,.001,red,1,4)
 }
}
function bud(h){
 // A tuning fork growing from a half-buried six-sided seed.
 h.disc(0,0,0,.422,.109,shade,0,8)
 h.disc(0,0,.107,.323,.037,foil,0,8)
 spar(h,[0,0,.141],[0,0,.34],.224,.101,jade,0,8)
 annulus(h,.255,.128,.239,.047,light,1,8,.053)
 for(let j=0;j<4;j++){
  const a=j*PI/2+PI/4
  leaf(h,a,[[.148,.283,0,0],[.378,.202,.113,.098],[.619,.082,.054,.062,.091],[.935,.013,0,0,.215]],nacre,jade,brass)
 }
 for(const a of [0,PI]){
  leaf(h,a,[[.045,.244,0,0],[.242,.388,.082,.091],[.352,.582,.119,.086],
   [.353,.788,.091,.062],[.292,1.008,.046,.039],[.286,1.221,0,0]],bone,jade,foil)
  leaf(h,a,[[.185,.361,0,0],[.43,.527,.059,.046],[.551,.735,.061,.055],[.576,.98,0,0]],brass,shade,light,1)
  spar(h,arc(a,.297,.882),arc(a,.265,1.079),.031,.007,light,1,5)
 }
 spar(h,[0,0,.485],[0,0,.737],.001,.139,light,1,6)
 spar(h,[0,0,.737],[0,0,1.009],.139,.001,ice,1,6)
 annulus(h,.705,.132,.209,.046,foil,0,8,.055)
}
function foot(h,u){
 // Sliding hip, elbow, doubled pistons and non-slip cleat. The toe stays level.
 const a=[.062,0,0],b=[.239+.247*u,0,.171-.161*u],
       c=[.095+.78*u,0,-.098-.297*u]
 h.tube(a[0],0,0,-.096,.096,.106,.106,coal,0,8)
 spar(h,a,b,.084,.065,gun,0,6)
 spar(h,mid(a,b,.12),mid(a,b,.84),.091,.084,metal,0,6)
 spar(h,b,c,.069,.044,gun,0,6)
 spar(h,mid(b,c,.06),mid(b,c,.56),.078,.071,blue,0,6)
 h.tube(b[0],0,b[2],-.101,.101,.086,.086,coal,0,8)
 for(const i of [-1,1]){
  const m=shift(mid(b,a,.22),0,i*.072,-.021),n=shift(mid(c,b,.20),0,i*.058,0)
  spar(h,m,n,.024,.021,metal,0,5)
  spar(h,m,mid(m,n,.52),.032,.034,brass,0,5)
  h.tube(b[0],0,b[2],i*.1,i*.117,.062,.051,foil,0,7)
  h.tube(b[0],0,b[2],i*.117,i*.12,.028,.028,light,1,6)
 }
 h.disc(...shift(c,0,0,-.027),.083,.062,metal,0,8)
 h.box(...shift(c,0,0,-.085),.239,.175,.064,coal,0,.8)
 h.box(...shift(c,.071,0,-.042),.091,.149,.061,metal,0,.77)
 h.box(...shift(c,.086,0,.019),.037,.117,.009,light,1)
}
function lance(h){
 // Longitudinal accelerator with twin cold rails and a recessed black muzzle.
 h.disc(0,0,0,.222,.068,coal,0,12)
 h.disc(0,0,.069,.188,.027,light,1,12)
 h.disc(0,0,.096,.204,.061,gun,0,12)
 h.spine([[-.312,.085,.085,.203],[-.164,.147,.066,.234],[.129,.176,.087,.273],[.237,.109,.114,.211]],[metal,blue,coal])
 const z=.154
 h.tube(0,0,z,-.956,-.184,.061,.093,gun,0,8)
 h.box(0,-.61,.224,.036,.565,.016,ice,1,.91)
 for(const i of [-1,1]){
  h.spine([[-.89,.02,.114,.173,.069*i],[-.562,.034,.101,.206,.075*i],[-.19,.058,.065,.222,.105*i]], [metal,blue])
  h.box(.082*i,-.503,.201,.019,.37,.012,light,1)
  h.spine([[-.216,.035,.086,.135,.141*i],[-.028,.076,.059,.226,.194*i],[.19,.065,.073,.227,.203*i],[.273,.043,.075,.19,.207*i]],[gun,metal,blue])
  h.box(.207*i,.071,.213,.076,.246,.035,coal,0,.82)
  for(let j=0;j<4;j++)h.box(.207*i,.002+j*.047,.248,.055,.022,.013,j===0?light:brass,j===0?1:0)
  h.box(.129*i,.192,.213,.034,.065,.034,foil)
 }
 h.box(0,.026,.242,.077,.192,.032,coal,0,.84)
 h.box(0,.026,.274,.035,.147,.011,light,1)
 for(const y of [-.333,-.48,-.675,-.85])h.tube(0,0,z,y,y+.031,.098,.1,y===-.333?foil:coal,0,8)
 h.tube(0,0,z,-.969,-.874,.111,.09,metal,0,8)
 h.tube(0,0,z,-.998,-.963,.107,.114,coal,0,8)
 h.tube(0,0,z,-1,-.999,.082,.083,light,1,8)
 h.tube(0,0,z,-1.001,-1,.056,.056,coal,0,8)
}
const parts={ivory,choir,bud,foot,lance}
export function buildRelic(h,type,id){
 if(!Object.hasOwn(parts,type))return null
 const n=type==='ivory'?24:7
 const t=Math.max(0,Math.min(n,id||0))/n
 parts[type](h,t*t*(3-2*t))
 return h.data
}
