// Orthographic canopy atlas for the overhead camera. Each entry is built once.
// Layer branches from the ground up. Light falls from the upper left.
const {sin,cos,PI,max,min}=Math,atlas=new Map()
const colours=[[48,102,77],[81,121,60],[99,135,58],[42,101,85],[130,153,58],[64,128,62],[181,124,39],[95,140,51]]
function foliage(id){
 if(atlas.has(id))return atlas.get(id)
 let seed=5471+id*1973
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const c=document.createElement('canvas');c.width=144;c.height=168
 const g=c.getContext('2d'),v=id%8,broad=v>=4,rgb=colours[v]
 const ink=k=>'rgb('+rgb.map((x,i)=>min(255,Math.round(x*k+[38,23,2][i]*max(0,k-1)+[2,9,13][i]))).join(',')+')'
 function stroke(x,y,u,w,r,col){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,w);g.lineWidth=r;g.strokeStyle=col;g.stroke()
 }
 function tuft(x,y,r,light,tilt){
  const k=light*(.9+.2*rand())
  g.save();g.translate(x,y);g.rotate(tilt)
  const b=g.createRadialGradient(-r*.36,-r*.54,0,0,0,1.14*r)
  b.addColorStop(0,ink(k*1.35));b.addColorStop(.52,ink(k*.86));b.addColorStop(1,ink(k*.36))
  g.fillStyle=b;g.beginPath()
  for(let i=0;i<30;i++){
   const a=PI*i/15,d=r*(.74+.44*rand())
   g.lineTo(cos(a)*d,sin(a)*d*(broad?.92:.69))
  }
  g.fill()
  for(let i=0;i<20;i++){
   const a=rand()*6.283,d=rand()**.48*r,X=cos(a)*d,Y=sin(a)*d*.81
   const l=k*(.96-.42*(X+Y)/r)*(.66+rand()*.65)
   g.fillStyle=ink(l);g.beginPath()
   g.ellipse(X,Y,r*(.08+.15*rand()),r*(broad?.115:.064),a+.4,0,2*PI);g.fill()
  }
  g.restore()
 }
 g.lineCap='round'
 const tilt=rand()*14-7
 stroke(72,148,72+tilt,36,9,'#231d18');stroke(70,148,70+tilt,36,3,'#9b7955')
 if(broad){
  for(let i=0;i<25;i++){
   const a=2.4*i+rand()*.48,d=1-i/25,x=72+cos(a)*43*d+tilt*(1-d),y=73+sin(a)*42*d+34*d-27
   stroke(72,121,x,y,4.7,'#40341d')
   tuft(x,y,15+rand()*10,.64+.48*(1-d)+.002*(72-x),.2*sin(a))
  }
 }else{
  for(let i=0;i<59;i++){
   const f=i/59,a=2.4*i+.43*rand(),x=72+tilt*f,y=107-f*84
   const L=(46-31*f)*(.64+.46*rand()),X=cos(a)*L,Y=sin(a)*L*.67+12*(1-f)
   stroke(x,y,x+X,y+Y,3,'#3b3720')
   for(let j=0;j<3;j++){
    const u=.27+j*.35
    tuft(x+X*u,y+Y*u,(17-j*3.1)*(1-.55*f),(.58+.42*f+.14*j-.18*cos(a)),.3*sin(a))
   }
  }
  tuft(72+tilt,20,10,1.38,0)
 }
 atlas.set(id,c);return c
}
// Prepare the small atlas during menu idle time. Starting immediately is
// safe: the first visible tree can always build the variant on demand.
if(typeof requestIdleCallback==='function'){
 let i=0
 function prepare(deadline){
  do {foliage(i++)}while(i<24&&deadline.timeRemaining()>5)
  if(i<24)requestIdleCallback(prepare)
 }
 requestIdleCallback(prepare)
}
export function canopyTile(v,s,g,a,j,leaf,r){
 const l=v.lens,tile=foliage(leaf+(((j/4)|0)%3)*8)
 const wind=v.reduce?0:(.022+.05*s.rain)*sin(s.t*2.35-a.x*.016-a.y*.023)
 g.save();g.translate(a.x,a.y);g.rotate(-l.yaw);g.scale(1,1/l.c)
 g.transform(1,0,wind-(s.windX||0)*.001,1,0,0)
 const w=r*(leaf>=4?1.82:1.55),h=r*(leaf>=4?1.61:1.82)
 g.drawImage(tile,-w*.5,-h*.88,w,h)
 g.restore()
}
