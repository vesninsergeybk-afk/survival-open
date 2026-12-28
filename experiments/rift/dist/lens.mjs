import {clamp} from './flight.mjs'
import {geometry} from './yard.mjs'
const {cos,sin,min,max,abs}=Math
const mix=(a,b,t)=>a+(b-a)*t
export class Lens{
 constructor(){this.yaw=this.bearing=0;this.target=this.zoom=1}
 setZoom(x){this.target=clamp(x,.18,7.8)}
 update(s,w,h,dt,shake=0){
  const p=s.p,first=this.state!==s
  if(first){
   this.zoom=s.roam?5.4:1.75;this.target=s.roam?5.4:1
   this.bearing=this.yaw=s.roam?-.54:0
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
uniform vec3 lighting; uniform float flash;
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
 vec3 base=C.rgb;
 float rough=.82;float rim=pow(1.-clamp(n.z,0.,1.),2.);
 if(C.w>2.5){
   float rock=noise(P*5.)*.46+noise(P*15.)*.3+noise(P*48.)*.18+noise(P*98.)*.06;
   base*=.26+rock*1.21;rough=.1;
 }else if(C.w<.5){
   vec3 grid=abs(fract(P*vec3(.31,.18,.22)+.221)-.5);
   float seam=smoothstep(.467,.495,max(grid.x,grid.y));
   base*=1.-seam*.17;
 }
 float diff=max(dot(n,L),0.);
 vec3 shade=vec3(.19,.26,.41)+vec3(1.24,1.13,.99)*diff;
 shade+=vec3(.16,.42,.71)*max(dot(n,vec3(.63,.68,.13)),0.);
 float spec=pow(max(0.,dot(n,halfV)),22.);
 vec3 col=base*shade+rough*(vec3(.97,.89,.73)*spec+vec3(.16,.38,.55)*rim);
 if(C.w>1.5&&C.w<2.5)col=vec3(.025,.11,.22)+vec3(.18,.65,.94)*(rim+.36*diff)+spec;
 if(C.w>.5&&C.w<1.5)col=base*1.34+.08;
 if(C.w>2.5)col+=vec3(.12,.29,.48)*rim*max(0.,dot(n,vec3(.83,.56,.0)));
 gl_FragColor=vec4(col*lighting+flash*vec3(1.,.86,.68),1.);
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
 const buffers=new Map(),attrs=['pos','normal','material'].map(n=>g.getAttribLocation(prog,n))
 for(let i of attrs)g.enableVertexAttribArray(i)
 const uniform=n=>g.getUniformLocation(prog,n)
 const center=uniform('center'),turn=uniform('turn'),scale=uniform('scale'),screen=uniform('screen'),flash=uniform('flash'),lighting=uniform('lighting')
 return {
  begin(lens){
   g.viewport(0,0,canvas.width,canvas.height);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT)
   g.uniform2f(screen,lens.w,lens.h)
  },
  object(key,xyz,rot,k,f,tint){
   let buf=buffers.get(key)
   if(!buf){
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
function software(canvas){
 const c=canvas.getContext('2d',{alpha:true})
 let img,depth,px,w,h,dpr
 return {
  begin(l){
   w=canvas.width;h=canvas.height;dpr=w/l.w
   if(img?.width!==w||img?.height!==h){
    img=c.createImageData(w,h);depth=new Float32Array(w*h);px=new Uint32Array(img.data.buffer)
   }
   depth.fill(-Infinity);px.fill(0)
  },
  end(){c.putImageData(img,0,0)},
  object(key,[x,y,z],m,k,f,tint){
   const a=geometry(key)
   const tr=(i,j)=>a[i]*m[j]+a[i+1]*m[j+3]+a[i+2]*m[j+6]
   x=x*dpr-.5;y=y*dpr-.5;k*=dpr;z*=dpr
   for(let i=0;i<a.length;i+=30){
    const nz=tr(i+3,2)
    if(nz<=0)continue
    let x0=x+k*tr(i,0),y0=y+k*tr(i,1)
    let x1=x+k*tr(i+10,0),y1=y+k*tr(i+10,1)
    let x2=x+k*tr(i+20,0),y2=y+k*tr(i+20,1)
    const xmin=max(0,Math.ceil(min(x0,x1,x2))),xmax=min(w-1,Math.floor(max(x0,x1,x2)))
    const ymin=max(0,Math.ceil(min(y0,y1,y2))),ymax=min(h-1,Math.floor(max(y0,y1,y2)))
    if(xmin>xmax||ymin>ymax)continue
    const u=x1-x0,v=y1-y0,p=x2-x0,q=y2-y0,det=u*q-v*p
    if(det<=.00001)continue
    const z0=z+k*tr(i,2),z1=z+k*tr(i+10,2)-z0,z2=z+k*tr(i+20,2)-z0
    const nx=tr(i+3,0),ny=tr(i+3,1),material=a[i+9]
    const sun=max(0,-.52*nx-.66*ny+.57*nz),rim=(1-nz)**2
    const spec=max(0,-.29*nx-.37*ny+.88*nz)**22
    const color=(j,t,shine)=>{
     let value=a[i+6+j]*(t+sun)+spec*.61+rim*shine
     if(material===1)value=a[i+6+j]*1.3+.14
     if(material===2)value=shine*(.4+sun*.4+1.6*rim)+spec
     if(material===3)value=a[i+6+j]*(t*.67+sun*1.22)+rim*shine*max(0,nx*.8+ny*.53)
     return min(255,255*((value+f)*tint[j]))|0
    }
    const rgb=color(0,.27,.11)|(color(1,.38,.43)<<8)|(color(2,.54,.75)<<16)|0xff000000
    for(let b=ymin;b<=ymax;b++){
     let first=(xmin-x0)*q-(b-y0)*p,second=(b-y0)*u-(xmin-x0)*v,j=w*b+xmin
     for(let t=xmin;t<=xmax;t++,j++,first+=q,second-=v){
      if(first<-.00001||second<-.00001||first+second>det+.00001)continue
      const d=z0+(first*z1+second*z2)/det
      if(d<depth[j])continue
      depth[j]=d;px[j]=rgb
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
 end(){this.engine.end?.()}
 begin(lens){this.lens=lens;this.lights=[];this.engine.begin(lens)}
 light(x,y,r,col,power){
   if(this.lights.length<8)this.lights.push({x,y,r,col,power})
 }
 object(key,x,y,size,angle=0,roll=0,pitch=0,z=0,flash=0,tint=[1,1,1]){
  const l=this.lens,xyz=l.screen(x,y,z),k=size*l.scale
  const r=k*(/^(hero|ark|boss|dart|hunter|ram|gun)/.test(key)?47:1.4)
  if(xyz[0]<-r||xyz[1]<-r||xyz[0]>l.w+r||xyz[1]>l.h+r)return
  for(const a of this.lights){
    const amt=1-((x-a.x)**2+(y-a.y)**2)/(a.r*a.r)
    if(amt>0)tint=tint.map((v,i)=>v+a.col[i]*amt*amt*a.power)
  }
  this.engine.object(key,xyz,l.matrix(angle,roll,pitch),k,flash,tint)
 }
}
