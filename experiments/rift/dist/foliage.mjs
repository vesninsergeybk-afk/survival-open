// Orthographic canopy atlas for the overhead camera. Each entry is built once.
// Layer branches from the ground up. Light falls from the upper left.
const {sin,cos,PI,max,min}=Math,atlas=new Map()
const colours=[[48,102,77],[81,121,60],[99,135,58],[42,101,85],[130,153,58],[64,128,62],[181,124,39],[95,140,51]]
function foliage(id){
 if(atlas.has(id))return atlas.get(id)
 let seed=5471+id*1973
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const c=document.createElement('canvas');c.width=216;c.height=252
 const g=c.getContext('2d'),v=id%8,broad=v>=4,rgb=colours[v]
 g.scale(1.5,1.5)
 const ink=k=>'rgb('+rgb.map((x,i)=>min(255,Math.round(x*k+[46,22,1][i]*max(0,k-1)+[2,7,10][i]))).join(',')+')'
 const pal=Array.from({length:42},(_,i)=>ink(.17+.042*i))
 const tone=x=>pal[max(0,min(41,Math.round(x*24)-4))]
 function stroke(x,y,u,w,r,col){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,w);g.lineWidth=r;g.strokeStyle=col;g.stroke()
 }
 g.lineCap='round'
 const tilt=rand()*15-7
 for(let j=0;j<7;j++){
  const a=j*2.39
  stroke(72,144,72+cos(a)*(5+rand()*9),147+sin(a)*6,2.1,'#362c1e')
 }
 for(let n=0;n<11;n++){
  const f=n/11,x=72+tilt*f+sin(7*f)*1.3,y=148-f*106
  stroke(x,y,x+tilt/11,y-11,6-4*f,'#33261d')
  stroke(x-1.6,y,x-1.6+tilt/11,y-10,1.43-f*.7,'#866945')
 }
 if(broad){
  const arms=[]
  for(let i=0;i<27;i++){
   const a=2.4*i+rand()*.63,f=i/27,d=1-f*.9
   const x=72+cos(a)*(34+rand()*12)*d+tilt*f,y=47+sin(a)*37*d+32*d
   const u=72+tilt*f*.6,h=120-f*65
   stroke(u,h,(u+x)*.5,y+(h-y)*.47,3.8-f*2,'#413422')
   stroke((u+x)*.5,y+(h-y)*.47,x,y,1.9,'#513a26')
   arms.push([x,y,.42+.48*f+.002*(72-x)-.12*sin(a)])
  }
  for(const [x,y,L] of arms){
   for(let b=0;b<10;b++){
    const a=2.4*b+rand()*.4,f=(1-b*.087),R=7+rand()*5
    const X=x+cos(a)*15*f,Y=y+sin(a)*11*f
    const K=L*(.77+.22*rand()+b*.032-.22*cos(a)-.11*sin(a))
    g.fillStyle=tone(K*.58);g.beginPath();g.ellipse(X,Y+1,R,R*.82,.23,0,2*PI);g.fill()
    for(let i=0;i<30;i++){
     const u=rand()*PI*2,d=Math.sqrt(rand())*R*1.14,dx=d*cos(u),dy=d*sin(u)*.86
     const k=K*(.8+.41*rand()-.36*(dx+dy)/R)
     g.fillStyle=tone(k);g.beginPath();g.ellipse(X+dx,Y+dy,1.3+rand()*1.62,.63+rand()*.93,u+.3,0,2*PI);g.fill()
    }
   }
  }
 }else{
  const spread=.8+.23*rand()
  for(let i=0;i<80;i++){
   const f=i/80,a=2.399*i+.21*rand(),x=72+tilt*f,y=119-f*102
   const L=spread*(42-37*f)*(.62+.62*rand())+3
   const dx=cos(a)*L,dy=sin(a)*L*.58+L*.29
   const side=.61+f*.42-.22*cos(a)-.08*sin(a)+rand()*.15
   stroke(x,y,x+dx,y+dy,2,tone(.26))
   for(let j=0;j<9;j++){
    const u=j/10,X=x+dx*u,Y=y+dy*u+sin(u*3)*6*(1-f)
    for(const dir of [-1,1]){
     const w=dir*(1.9+(1-u)*(1-f)*10)*(.62+.61*rand())
     const q=dx*.21-sin(a)*w,b=dy*.16+cos(a)*w*.67-w*.18-2
     const lum=side*(.57+u*.36+rand()*.22)
     stroke(X,Y,X+q,Y+b,3.4-f*1.7,tone(lum*.54))
     for(let i=0;i<7;i++){
      const n=i/7,tx=X+q*n,ty=Y+b*n
      stroke(tx,ty,tx+q*.4+rand()*3-1.5,ty+b*.42-2.5*rand(),1.1,tone(lum*(.84+n*.51+rand()*.18)))
     }
    }
   }
  }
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
 const w=r*(leaf>=4?2.16:1.75)*(1+.07*sin(j)),h=r*(leaf>=4?1.83:2.08)*(1+.13*cos(j*1.64))
 g.drawImage(tile,-w*.5,-h*.88,w,h)
 g.restore()
}
