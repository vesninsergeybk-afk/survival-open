import {clamp} from './flight.mjs'
import {geometry} from './yard.mjs'
const {cos,sin,min,max,abs}=Math
const mix=(a,b,t)=>a+(b-a)*t
// The combat model measures a ship at its fuselage. Only the wing tips
// extend beyond it. Use a small mark at map scale without inflating the hull.
export function hullScale(l){
 const near=clamp((l.zoom-1.6)/4,0,1)
 return mix(.52,.88,near)
}
export class Lens{
 constructor(){this.yaw=this.bearing=0;this.target=this.zoom=1}
 setZoom(x){this.target=clamp(x,.18,7.8)}
 update(s,w,h,dt,shake=0){
  const p=s.p,first=this.state!==s
  if(first){
   this.zoom=s.river?2.45:s.roam?5.4:1.26;this.target=s.river?1.62:s.roam?5.4:1
   this.bearing=this.yaw=s.river?.16:s.roam?-.54:0
   this.x=p.x;this.y=p.y
  }
  this.state=s
  const k=1-Math.exp(-dt*9)
  this.zoom=mix(this.zoom,this.target,k)
  this.yaw=mix(this.yaw,this.bearing,1-Math.exp(-dt*14))
  this.u=cos(this.yaw);this.v=sin(this.yaw)
  const detail=clamp((this.zoom-1)/5,0,1),map=clamp((.55-this.zoom)/.37,0,1)
  this.pitch=.59+detail*.46+.10*map+(s.land?.12:0)-.155*(s.lift||0)
  this.c=cos(this.pitch);this.d=sin(this.pitch)
  const base=min(w/(w<600?620:888),h/666,1.8)
  const sector=min(w/((abs(this.u)*s.wx+abs(this.v)*s.wy)*2.22),h/((abs(this.v)*s.wx+abs(this.u)*s.wy)*2.32*this.c))
  this.scale=this.zoom<.55?mix(max(base*.55,sector),sector,map):min(max(base*this.zoom,sector),w/91,h/67)
  this.scale*=1-.12*(s.lift||0)
  if(!s.roam)this.scale*=1-(s.land?.17:.11)*(1-detail)*(1-map)
  this.hull=hullScale(this)
  this.x=mix(this.x,(p.x+clamp(p.vx*.085,-32,32)*(1-detail))*(1-map),k)
  this.y=mix(this.y,(p.y+clamp(p.vy*.085,-32,32)*(1-detail))*(1-map),k)
  this.ox=w*.5-(w<570?detail*14:0)+shake*(Math.random()-.5);this.oy=h*(.5+.055*detail)+shake*(Math.random()-.5)
  this.w=w;this.h=h
 }
 screen(x,y,z=0){
  x-=this.x;y-=this.y
  let a=this.u*x-this.v*y,b=this.v*x+this.u*y
  return [this.ox+a*this.scale,this.oy+(b*this.c-z*this.d)*this.scale,(b*this.d+z*this.c)*this.scale]
 }
 world(x,y){
  let a=(x-this.ox)/this.scale,b=(y-this.oy)/this.scale/this.c
  return {x:this.x+a*this.u+b*this.v,y:this.y-a*this.v+b*this.u}
 }
 input(x,y){
  let q=y/this.c,k=Math.hypot(x,y)/(Math.hypot(x,q)||1)
  return [(x*this.u+q*this.v)*k,(q*this.u-x*this.v)*k]
 }
 // Column-major rotation. Yaw about the deck normal, bank around the bow axis.
 matrix(angle,bank=0,pitch=0){
  const u=cos(angle+this.yaw),v=sin(angle+this.yaw),b=cos(bank),e=sin(bank),t=cos(pitch),p=sin(pitch)
  const axis=(x,y,z)=>{
    let X=x*b+z*e,Z=z*b-x*e,Y=y*t-Z*p
    Z=y*p+Z*t
    let a=X*u-Y*v,f=X*v+Y*u
    return [a,f*this.c-Z*this.d,f*this.d+Z*this.c]
  }
  return [...axis(1,0,0),...axis(0,1,0),...axis(0,0,1)]
 }
}
const vertex=`
attribute vec3 pos, normal; attribute vec4 material;
uniform mat3 turn; uniform vec3 center; uniform vec2 screen; uniform float scale;
varying vec3 N,P; varying vec4 C;
void main(){
 vec3 xyz=center+turn*pos*scale;
 gl_Position=vec4((xyz.xy/screen*2.-1.)*vec2(1.,-1.),-xyz.z/12000.,1.);
 N=turn*normal;P=pos;C=material;
}`
const fragment=`
precision highp float;
varying vec3 N,P; varying vec4 C;
uniform vec3 lighting; uniform float flash; uniform float seconds;
float hash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
 vec3 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 vec2 d=vec2(0.,1.);
 return mix(mix(mix(hash(a),hash(a+d.yxx),f.x),mix(hash(a+d.xyx),hash(a+d.yyx),f.x),f.y),
 mix(mix(hash(a+d.xxy),hash(a+d.yxy),f.x),mix(hash(a+d.xyy),hash(a+d.yyy),f.x),f.y),f.z);
}
void main(){
 vec3 n=normalize(N); vec3 L=normalize(vec3(-.69,-.88,.75)); vec3 halfV=normalize(L+vec3(0.,0.,1.));
 if(C.w>3.5&&C.w<4.5){
   if(C.w<4.)discard;
   vec2 q=vec2(P.x+.16*P.y,P.y-.12*P.x)*vec2(.081,.24);
   float swell=noise(vec3(q,seconds*.55))-.5;
   float detail=noise(vec3(q*2.4+vec2(-.37,.68)*seconds,swell))-.5;
   float ripple=swell+.45*detail;
   float pearl=smoothstep(.22,.51,detail+.4*swell)*smoothstep(.06,.35,C.r);
   float caustic=smoothstep(.35,.52,ripple+max(0.,-.21*n.y));
   float spark=pow(max(0.,1.-abs(n.x-.15+.7*ripple)*1.8-abs(n.y+.52+swell*.56)),8.);
   vec3 tint=C.rgb*(.96+.48*ripple)+vec3(.23,.41,.42)*caustic+.56*spark+vec3(.71,.81,.82)*pearl;
   gl_FragColor=vec4(tint,1.);
   return;
 }
 vec3 base=C.rgb;
 float sun=max(dot(n,L),0.);
 float rim=pow(1.-clamp(n.z,0.,1.),2.3);
 vec3 sunColor=vec3(1.13,.97,.78);
 vec3 sky=vec3(.18,.285,.435);
 float bounce=max(0.,dot(n,vec3(.56,.78,.11)));
 vec3 halfSun=vec3(.96,.91,.77)*pow(max(0.,dot(n,halfV)),32.);
 vec3 col=base*(sky+sunColor*sun);
 if(C.w<.5){
   // Weathered enamel. UVs are attached to the part, not the camera.
   vec3 Q=P*(max(max(abs(P.x),abs(P.y)),abs(P.z))<1.6?17.:1.);
   float grain=noise(Q*2.7);
   vec3 uv=abs(fract(Q*vec3(.25,.095,.16)+.173)-.5);
   float seam=smoothstep(.467,.5,max(uv.x,uv.y));
   float chip=smoothstep(.64,.82,grain)*seam;
   vec3 alloy=mix(base,vec3(.7,.74,.72),chip);
   vec3 reflection=reflect(vec3(0.,0.,-1.),n);
   float band=smoothstep(.44,.55,-reflection.y)-smoothstep(.72,.80,-reflection.y);
   col=alloy*(.83+.24*grain-seam*.20)*(sky+sunColor*sun+vec3(.12,.22,.33)*bounce);
   col+=halfSun*(.37+grain*.36)+vec3(.23,.44,.55)*(rim*.58+band*.22);
 }else if(C.w<1.5){
   col=base*1.35+.056;
 }else if(C.w<2.5){
   float reflection=smoothstep(.12,.5,-n.y);
   col=mix(vec3(.012,.036,.095),vec3(.085,.58,.82),reflection*.88+rim*.45)+halfSun;
   col+=.37*(smoothstep(.34,.38,-n.y)-smoothstep(.41,.44,-n.y))*vec3(.74,1.,1.);
 }else if(C.w<3.5){
   float rock=noise(P*5.)*.46+noise(P*15.)*.3+noise(P*48.)*.18+noise(P*98.)*.06;
   col=base*(sky+sunColor*sun+vec3(.11,.18,.22)*bounce)*(.27+rock*1.27)+rim*vec3(.06,.12,.19)*bounce;
 }else if(C.w<5.5){
   float vein=noise(P*11.);
   float grain=noise(P*37.+vein);
   float flesh=pow(max(0.,.48-dot(n,L))*.67,3.);
   col=base*(sky+sunColor*sun+vec3(.57,.066,.12)*flesh)*(.73+.37*vein+.17*grain);
   float cells=abs(noise(P*20.+.74*vein)-.5);
   float thread=(1.-smoothstep(.008,.045,cells))*smoothstep(.54,.87,vein);
   col=col*(.93+.18*grain)+vec3(.29,.041,.016)*thread;
   col+=halfSun*(.26+grain*.46)+vec3(.31,.038,.113)*rim+vec3(.09,.31,.49)*bounce*rim;
 }else{
   col=base*(vec3(.34,.44,.55)+sun*vec3(1.08,.97,.62)+vec3(.13,.25,.18)*bounce);
 }
 vec3 radiance=col*lighting+flash*vec3(1.,.61,.24);
 vec3 shoulder=max(radiance-.78,0.);
 gl_FragColor=vec4(min(radiance,.78)+.22*shoulder/(shoulder+.22),1.);
}`
function gpu(canvas){
 const g=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'})
 if(!g)return null
 const prog=g.createProgram()
 for(const [type,src] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
  let sh=g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh)
  if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh))
  g.attachShader(prog,sh)
 }
 g.linkProgram(prog)
 if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog))
 g.useProgram(prog);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL)
 const flow=g.createBuffer(),faces=g.createBuffer(),stream=g.createBuffer()
 const buffers=new Map(),attrs=['pos','normal','material'].map(n=>g.getAttribLocation(prog,n))
 for(let i of attrs)g.enableVertexAttribArray(i)
 const uniform=n=>g.getUniformLocation(prog,n)
 const center=uniform('center'),turn=uniform('turn'),scale=uniform('scale'),screen=uniform('screen'),flash=uniform('flash'),lighting=uniform('lighting')
 return {
  begin(lens){
   g.viewport(0,0,canvas.width,canvas.height);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT)
   g.uniform2f(screen,lens.w,lens.h)
  },
  water({data,index,alt,time},l){
   if(!index.length)return
   g.bindBuffer(g.ARRAY_BUFFER,flow);g.bufferData(g.ARRAY_BUFFER,data,g.STREAM_DRAW)
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,faces);g.bufferData(g.ELEMENT_ARRAY_BUFFER,index,g.STREAM_DRAW)
   for(let j=0;j<3;j++)g.vertexAttribPointer(attrs[j],j===2?4:3,g.FLOAT,false,40,j*12)
   g.uniformMatrix3fv(turn,false,l.matrix(0));g.uniform3fv(center,l.screen(0,0,-alt));g.uniform1f(scale,l.scale)
   g.uniform1f(uniform('seconds'),time);g.uniform1f(flash,0);g.uniform3fv(lighting,[1,1,1])
   g.drawElements(g.TRIANGLES,index.length,g.UNSIGNED_SHORT,0)
  },
  object(key,xyz,rot,k,f,tint){
   let buf
   if(typeof key!=='string'){
    buf={id:stream,count:key.length/10}
    g.bindBuffer(g.ARRAY_BUFFER,stream);g.bufferData(g.ARRAY_BUFFER,key,g.STREAM_DRAW)
   }else if(!(buf=buffers.get(key))){
    let a=geometry(key);buf={id:g.createBuffer(),count:a.length/10}
    g.bindBuffer(g.ARRAY_BUFFER,buf.id);g.bufferData(g.ARRAY_BUFFER,a,g.STATIC_DRAW);buffers.set(key,buf)
   }else g.bindBuffer(g.ARRAY_BUFFER,buf.id)
   for(let j=0;j<3;j++)g.vertexAttribPointer(attrs[j],j===2?4:3,g.FLOAT,false,40,j*12)
   g.uniformMatrix3fv(turn,false,rot);g.uniform3fv(center,xyz);g.uniform1f(scale,k)
   g.uniform1f(flash,f);g.uniform3fv(lighting,tint)
   g.drawArrays(g.TRIANGLES,0,buf.count)
  }
 }
}
// The same meshes and depth test on browsers that decline a WebGL context.
// Project each triangle once, then step its barycentric weights across the covered pixels.
// Short wind ripples for the software renderer. Filter two independent
// moving samples in world space so the glitter does not follow the screen.
function windTile(){
 const a=new Float32Array(65536)
 let seed=327
 for(let i=0;i<a.length;i++)a[i]=(seed=(1664525*seed+1013904223)>>>0)/2147483648-1
 return a
}
function windSample(a,x,y){
 const i=Math.floor(x),j=Math.floor(y),k=(j&255)<<8,n=((j+1)&255)<<8
 const m=i&255,u=(i+1)&255,s=x-i,t=y-j
 return (a[k+m]*(1-s)+a[k+u]*s)*(1-t)+(a[n+m]*(1-s)+a[n+u]*s)*t
}
// The depth-buffer fallback shades moving skin per vertex. A single flat
// colour on each face produces a sawtooth along both sides of a bending arm.
function shoulder(v){return (v<.78?255*v:199+56*(v-.78)/(v-.56))|0}
function pixel(a,i,nx,ny,nz,tint,f,material){
 const sun=max(0,-.52*nx-.66*ny+.57*nz),rim=(1-nz)**2
 let shine=max(0,-.29*nx-.37*ny+.88*nz)
 shine*=shine;shine*=shine
 const sp=shine**5
 let R=a[i+6],G=a[i+7],B=a[i+8]
 if(material===5){
  const k=1.15*sun,s=sp*.44
  R=R*(.22+k)+s+.26*rim;G=G*(.25+k)+s+.052*rim;B=B*(.35+k)+s+.16*rim
 }else if(material===6){
  R*=.36+1.07*sun;G*=.43+.96*sun;B*=.536+.8*sun
 }else if(material===1){
  R=R*1.35+.056;G=G*1.35+.056;B=B*1.35+.056
 }else if(material===2){
  const k=.4+sun*.4+1.6*rim
  R=k*.11+sp;G=k*.43+sp;B=k*.75+sp
 }else if(material===3){
  const k=rim*max(0,nx*.8+ny*.53)
  R=R*(.18+sun*1.22)+k*.11;G=G*(.255+sun*1.22)+k*.43;B=B*(.36+sun*1.22)+k*.75
 }else{
  R=R*(.27+sun)+sp*.61+rim*.11;G=G*(.38+sun)+sp*.61+rim*.43;B=B*(.54+sun)+sp*.61+rim*.75
 }
 return shoulder(R*tint[0]+f)|(shoulder(G*tint[1]+f*.62)<<8)|(shoulder(B*tint[2]+f*.24)<<16)|0xff000000
}
function software(canvas){
 const c=canvas.getContext('2d',{alpha:true})
 let img,depth,px,w,h,dpr,wind
 return {
  begin(l){
   w=canvas.width;h=canvas.height;dpr=w/l.w
   if(img?.width!==w||img?.height!==h){
    img=c.createImageData(w,h);depth=new Float32Array(w*h);px=new Uint32Array(img.data.buffer)
   }
   depth.fill(-Infinity);px.fill(0)
  },
  end(){c.putImageData(img,0,0)},
  water({data:a,index:idx,alt,time},l){
   wind??=windTile()
   const k=l.scale*dpr,ox=l.ox*dpr-.5,oy=l.oy*dpr-.5
   for(let i=0;i<a.length;i+=10){
    const dx=a[i]-l.x,dy=a[i+1]-l.y,h=a[i+2]-alt,D=dx*l.v+dy*l.u
    a[i+3]=a[i]*.125+a[i+1]*.03+time*.88
    a[i+4]=a[i+1]*.39-a[i]*.047-time*2.1
    a[i]=ox+k*(dx*l.u-dy*l.v);a[i+1]=oy+k*(D*l.c-h*l.d);a[i+2]=k*(D*l.d+h*l.c)
   }
   for(let i=0;i<idx.length;i+=3){
    const j=idx[i]*10,r=idx[i+1]*10,s=idx[i+2]*10,x=a[j],y=a[j+1]
    const X=a[r],Y=a[r+1],A=a[s],B=a[s+1]
    const x0=max(0,Math.ceil(min(x,X,A))),x1=min(w-1,Math.floor(max(x,X,A)))
    const y0=max(0,Math.ceil(min(y,Y,B))),y1=min(h-1,Math.floor(max(y,Y,B)))
    const u=X-x,v=Y-y,p=A-x,q=B-y,det=u*q-v*p
    if(det<=.00001)continue
    for(let b=y0;b<=y1;b++){
     let f=((x0-x)*q-(b-y)*p)/det,t=((b-y)*u-(x0-x)*v)/det
     for(let m=x0,h0=b*w+m;m<=x1;m++,h0++,f+=q/det,t-=v/det){
      const o=1-f-t
      if(f<-.00001||t<-.00001||o<-.00001||a[j+9]*o+a[r+9]*f+a[s+9]*t<4)continue
      const d=a[j+2]*o+a[r+2]*f+a[s+2]*t
      if(d<depth[h0])continue
      depth[h0]=d
      const base=o*a[j+6]+f*a[r+6]+t*a[s+6]
      let light=255,glow=0
      if(k>.76){
       const U=o*a[j+3]+f*a[r+3]+t*a[s+3],V=o*a[j+4]+f*a[r+4]+t*a[s+4]
       const swell=windSample(wind,U,V),micro=windSample(wind,U*1.67+time*.61,V*1.85+time*5.61+swell*.44)
       const wave=swell+.58*micro
       light+=41*wave
       glow=480*min(.58,base)*max(0,wave-.35)
      }
      const red=min(255,light*base+glow)
      const green=min(255,light*(o*a[j+7]+f*a[r+7]+t*a[s+7])+glow)
      const blue=min(255,light*(o*a[j+8]+f*a[r+8]+t*a[s+8])+glow)
      px[h0]=(red|0)|(green<<8)|(blue<<16)|0xff000000
     }
    }
   }
  },
  object(key,[x,y,z],m,k,f,tint){
   const a=typeof key==='string'?geometry(key):key
   const tr=(i,j)=>a[i]*m[j]+a[i+1]*m[j+3]+a[i+2]*m[j+6]
   x=x*dpr-.5;y=y*dpr-.5;k*=dpr;z*=dpr
   for(let i=0;i<a.length;i+=30){
    const material=a[i+9],nz=tr(i+3,2)
    if(nz<=0&&material!==5&&material!==3)continue
    let x0=x+k*tr(i,0),y0=y+k*tr(i,1)
    let x1=x+k*tr(i+10,0),y1=y+k*tr(i+10,1)
    let x2=x+k*tr(i+20,0),y2=y+k*tr(i+20,1)
    const xmin=max(0,Math.ceil(min(x0,x1,x2))),xmax=min(w-1,Math.floor(max(x0,x1,x2)))
    const ymin=max(0,Math.ceil(min(y0,y1,y2))),ymax=min(h-1,Math.floor(max(y0,y1,y2)))
    if(xmin>xmax||ymin>ymax)continue
    const u=x1-x0,v=y1-y0,p=x2-x0,q=y2-y0,det=u*q-v*p
    if(det<=.00001)continue
    const z0=z+k*tr(i,2),z1=z+k*tr(i+10,2)-z0,z2=z+k*tr(i+20,2)-z0
    const rgb=pixel(a,i,tr(i+3,0),tr(i+3,1),nz,tint,f,material)
    const blend=(material===5||material===3)&&det>3
    let dr1,dg1,db1,dr2,dg2,db2
    if(blend){
     const b=pixel(a,i+10,tr(i+13,0),tr(i+13,1),tr(i+13,2),tint,f,material)
     const c=pixel(a,i+20,tr(i+23,0),tr(i+23,1),tr(i+23,2),tint,f,material)
     dr1=((b&255)-(rgb&255))/det;dr2=((c&255)-(rgb&255))/det
     dg1=(((b>>8)&255)-((rgb>>8)&255))/det;dg2=(((c>>8)&255)-((rgb>>8)&255))/det
     db1=(((b>>16)&255)-((rgb>>16)&255))/det;db2=(((c>>16)&255)-((rgb>>16)&255))/det
    }
    for(let b=ymin;b<=ymax;b++){
     let first=(xmin-x0)*q-(b-y0)*p,second=(b-y0)*u-(xmin-x0)*v,j=w*b+xmin
     for(let t=xmin;t<=xmax;t++,j++,first+=q,second-=v){
      if(first<-.00001||second<-.00001||first+second>det+.00001)continue
      const d=z0+(first*z1+second*z2)/det
      if(d<depth[j])continue
      depth[j]=d
      if(!blend){px[j]=rgb;continue}
      const red=(rgb&255)+first*dr1+second*dr2
      const green=((rgb>>8)&255)+first*dg1+second*dg2
      const blue=((rgb>>16)&255)+first*db1+second*db2
      px[j]=red|(green<<8)|(blue<<16)|0xff000000
     }
    }
   }
  }
 }
}
export class Renderer {
 constructor(before){
  this.canvas=document.createElement('canvas');this.canvas.id='models';before.before(this.canvas)
  try{this.engine=gpu(this.canvas)}catch(error){console.warn(error)}
  if(!this.engine)this.fallback()
  else this.canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.fallback()})
 }
 fallback(){
  const c=document.createElement('canvas');c.id='models';c.width=this.canvas.width;c.height=this.canvas.height
  this.canvas.replaceWith(c);this.canvas=c;this.engine=software(c);this.cpu=true
 }
 water(surface){this.engine.water(surface,this.lens)}
 end(){this.engine.end?.()}
 begin(lens){this.lens=lens;this.lights=[];this.engine.begin(lens)}
 light(x,y,r,col,power){
   if(this.lights.length<8)this.lights.push({x,y,r,col,power})
 }
 object(key,x,y,size,angle=0,roll=0,pitch=0,z=0,flash=0,tint=[1,1,1]){
  const l=this.lens,xyz=l.screen(x,y,z),k=size*l.scale
  const r=typeof key==='string'?k*(/^(hero|ark|boss|dart|hunter|ram|gun|corsair)/.test(key)?52:1.73):Infinity
  if(xyz[0]<-r||xyz[1]<-r||xyz[0]>l.w+r||xyz[1]>l.h+r)return
  for(const a of this.lights){
    const amt=1-((x-a.x)**2+(y-a.y)**2)/(a.r*a.r)
    if(amt>0)tint=tint.map((v,i)=>v+a.col[i]*amt*amt*a.power)
  }
  this.engine.object(key,xyz,l.matrix(angle,roll,pitch),k,flash,tint)
 }
}
