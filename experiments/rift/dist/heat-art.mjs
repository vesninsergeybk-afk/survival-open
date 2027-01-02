import {art,light,line} from './view.mjs'
import {peaks,shore} from './atlas.mjs'
const {sin,cos,PI,floor,min,max}=Math
export function upheaval(v,s,obj,visible,point){
 const c=v.c,t=s.t
 function smoke(a,h,r,q,angle,alpha){
  const i=floor(7+q*21)
  c.save();c.globalAlpha=alpha*(1-q)
  c.translate(...point(a,h));c.rotate(angle)
  c.drawImage(art.plume,i%6*180,floor(i/6)*180,180,180,-r,-r,2*r,2*r)
  c.restore()
 }
 for(const list of [s.talus,s.slides])if(list)for(const a of list){
  if(!visible(a,65))continue
  const seed=Math.floor(Math.abs(a.r*17+a.j))%9
  if(a.rest||list===s.talus||a.z<a.r*2){
   const g=v.sky
   g.beginPath();g.ellipse(a.x+2,a.y+3,a.r*1.08,a.r*.81,a.spin,0,PI*2)
   g.fillStyle='#160f1163';g.fill()
  }
  obj('slab:'+seed,a,a.r,a.z,a.spin,a.tilt)
 }
 for(const a of s.driftwood||[]){
  if(!visible(a,80))continue
  const bob=sin(t*3.1+a.seed+cos(a.x*.11)),k=min(1,(65-a.age)*.26)
  obj('wood:'+a.seed,a,a.len,.057*a.len+bob*.87-(1-k)*a.len*.45,a.dir,.038*bob,.074*cos(t*2+a.seed))
  if(v.eco)continue
  for(let i=0;i<5;i++){
   const x=(i/4-.5)*a.len,y=sin(i*4+t*3.1)*3
   const o={x:a.x+x*cos(a.dir)-y*sin(a.dir),y:a.y+x*sin(a.dir)+y*cos(a.dir)}
   if(shore(o.x,o.y)>0)continue
   const [u,w]=point(o,1)
   line(c,u-1,w,u+3,w,'rgba(207,252,255,'+.48*k+')',.83)
  }
 }
 for(const a of s.splashes||[]){
  const age=s.t-a.t
  if(!visible(a,260)||age<0||age>2.28)continue
  const n=v.eco?23:51,opacity=min(1,a.power*.49)*(1-age/2.28)
  c.save()
  c.globalCompositeOperation='screen'
  for(let j=0;j<n;j++){
   const u=j*2.39996+a.t,d=age*86+4.7*cos(j*61),f=age*(1.09+.37*sin(7*j))
   const x=a.x+cos(u)*d,y=a.y+sin(u)*d
   if(shore(x,y)<-1){
    const [p,q]=point({x,y},1.7)
    c.globalAlpha=opacity*(.32+.25*sin(37*j+t*4))
    c.fillStyle='#cafaff'
    c.beginPath();c.ellipse(p,q,2.4+age*2,1.9,u+1.57,0,2*PI);c.fill()
   }
   if(f>=1)continue
   const r=(.69+.38*cos(j*41))*(8+10*a.power)*f
   const q={x:a.x+cos(u)*r+a.vx*age,y:a.y+sin(u)*r+a.vy*age}
   const [X,Y]=point(q,1+f*(1-f)*(46+41*a.power)*(.62+.42*sin(j*39)))
   c.globalAlpha=(1-f)*.87
   c.fillStyle=j%3?'#aeecf5':'#e9ffff'
   c.beginPath();c.ellipse(X,Y,1.15+.93*Math.abs(cos(u)),1.71+3.1*Math.abs(1-2*f),cos(u)*.7,0,2*PI);c.fill()
   if(j%6===0)light(c,X,Y,(8+6*a.power)*(1-f*.41),'#8ed0e8',.22*(1-f))
  }
  c.restore()
 }
 if(s.terrain)for(const id in s.terrain){
  const [x,y,r]=peaks[id],age=t-s.terrain[id].t
  if(age>4.5||!visible({x,y},360))continue
  for(let k=0;k<8;k++){
   const f=(age-k*.09)/3.7
   if(f<0||f>1)continue
   smoke({x:x+r*cos(k*8)*.67+f*62,y:y+r*sin(k*8)*.74},f*168,r*(.35+.63*f),f,k+f,.62)
  }
 }
 for(const a of s.boil||[]){
  if(!visible(a,415))continue
  const power=min(1,a.heat),life=t-a.t
  for(let j=0;j< (v.eco?4:8);j++){
   const lift=(life*.37+.618*j)%1,theta=2.39*j+life*.15,d=a.r*(.23+.27*sin(j*6.92))
   const b={x:a.x+cos(theta)*d+lift*76,y:a.y+sin(theta)*d-lift*32}
   if(shore(b.x,b.y)>0)continue
   const [x,y]=point(b,13+lift*177)
   const size=a.r*(.29+lift*.48)
   c.save();c.globalCompositeOperation='screen';c.translate(x,y)
   c.scale(1,.82);c.rotate(theta+lift*.7)
   c.globalAlpha=power*.46*sin(lift*PI)
   const i=floor(lift*18+5)
   c.drawImage(art.plume,i%6*180,floor(i/6)*180,180,180,-size,-size,size*2,size*2)
   c.restore()
   light(c,x,y,size,'#c7eff4',.16*power*(1-lift))
  }
  for(let j=0;j<(v.eco?18:32);j++){
   const q=(life*1.36+j*.374)%1,u=j*2.39+q*.17,rad=a.r*(.28+.65*sin(17*j))*(.86+q*.34)
   const node={x:a.x+rad*cos(u),y:a.y+rad*sin(u)}
   if(shore(node.x,node.y)>0)continue
   const h=power*4*q*(1-q)*(39+43*sin(j*91)**2)
   const [x,y]=point(node,h)
   line(c,x,y,x+q*6,y+9*(1-q),'rgba(204,255,255,'+.8*power*(1-q)+')',3)
   if(j%3)continue
   const phase=(life*.44+j*.413)%1
   node.x+=phase*(78+28*sin(j*13));node.y+=phase*26
   smoke(node,17+phase*197,a.r*(.24+.68*phase),phase,u,.42*power)
   light(c,x,y,32,'#c7fcff',power*.31)
  }
 }
 if(s.hive?.surge){
  const h=s.hive,u=h.surge.dir,p=s.p
  for(let j=0;j<36;j++){
   const f=(j*.618+t*1.75)%1,q=j*2.4+f*2,r=153*sin(f*3.14)
   const a={x:p.x-f*326*cos(u)-sin(u)*r*cos(q),y:p.y-f*326*sin(u)+cos(u)*r*cos(q)}
   const [x,y]=point(a,p.z+sin(q)*r*.49)
   line(c,x,y,x-46*cos(u),y-46*sin(u),'rgba(93,255,237,'+(1-f)*.61+')',2)
   light(c,x,y,19,'#37dcff',.72*(1-f))
  }
 }
}
