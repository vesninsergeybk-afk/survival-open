import {clamp} from './flight.mjs'
import {geometry} from './yard.mjs'
import {stableWaterTopology} from './water.mjs'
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
uniform vec3 sunDirection,vertical;
uniform vec4 skyState;
uniform sampler2D reflectionMap;
uniform vec2 viewport;
uniform float reflecting;
uniform mat3 turn;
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
 vec3 n=normalize(N); vec3 L=sunDirection;
 if(reflecting>.5)n-=vertical*2.*dot(n,vertical); vec3 halfV=normalize(L+vec3(0.,0.,1.));
 if(C.w>3.5&&C.w<4.5){
   if(C.w<4.)discard;
   // Current, capillary waves and shallows have independent world-space scales.
   float rain=skyState.x;
   float t=seconds;
   vec2 q=vec2(P.x+.16*P.y,P.y-.12*P.x)*vec2(.064,.163);
   float swell=noise(vec3(q,t*.55))-.5;
   float detail=noise(vec3(q*2.83+vec2(-.37,.68)*t,swell))-.5;
   float wave=swell+.43*detail;
   float crosscut=noise(vec3(P.xy*vec2(.25,.36)+t*.51,2.1*wave))-.5;
   float depth=(C.w-4.)*38.;
   if(depth<3.){
    float edge=noise(vec3(P.xy*.18,1.3));
    depth-=edge*1.67+.94*swell+.54*detail;
    if(depth<0.)discard;
   }
   vec3 surface=normalize(n+turn*vec3(wave*.14+crosscut*.12,detail*.2+wave*.21,0.));
   // Each droplet creates an expanding, fading capillary wave. The phase
   // lives on the lake, independent of the view matrix.
   float rings=0.;
   if(rain>.12){
    vec2 g=P.xy*.047;
    vec2 cell=floor(g);
    float seed=hash(vec3(cell,41.));
    vec2 dr=fract(g)-vec2(.31+seed*.38,.31+.38*hash(vec3(cell,9.)));
    float age=fract(t*1.63+seed*12.);
    float d=length(dr);
    float mask=rain*step(seed,rain)*(1.-age)*smoothstep(.0,.11,age);
    float x=(d-.295*age)*38.;
    rings=mask*(1.-smoothstep(.1,1.29,abs(x)));
    surface=normalize(surface+turn*vec3(dr/(d+.001)*rings*.18*clamp(x,-1.,1.),0.));
   }
   vec3 eye=vec3(0.,0.,1.);
   vec3 ray=reflect(-eye,surface);
   float glancing=pow(1.-clamp(surface.z,0.,1.),3.);
   float sun=max(dot(ray,L),0.);
   float rim=1.-smoothstep(.0,14.,depth);
   float thread=abs(sin(depth*.94+t*1.72+wave*4.3+crosscut));
   float lace=1.-smoothstep(.04,.31,thread);
   float chop=clamp(.24+1.6*wave+.73*crosscut+.32*detail,0.,1.);
   float wash=rim*(.15+.44*lace+.44*chop)*chop;
   float mud=(1.-smoothstep(.0,10.,depth+wave*5.))*(.82-.36*chop);
   float caustic=1.-smoothstep(.0,.052,abs(swell+.48*detail+.28*crosscut));
   vec3 tint=C.rgb*(.88+.63*wave+.21*crosscut)+vec3(.039,.12,.099)*caustic*(.27+rim);
   tint=mix(tint,vec3(.185,.22,.148)+vec3(.22,.19,.15)*(wave+crosscut),mud);
   vec3 sky=mix(vec3(.32,.54,.67),vec3(.96,.81,.56),pow(sun,6.));
   tint=mix(tint,sky,.07+.46*glancing);
   if(skyState.z>.5){
     vec2 uv=gl_FragCoord.xy/viewport;
     vec2 off=(n.xy-vertical.xy+vec2(.24*detail,.16*swell))*.033;
     vec4 silhouette=texture2D(reflectionMap,clamp(uv+vec2(off.x,-off.y),vec2(.0),vec2(1.)));
     float k=.57+.31*glancing;
     tint=tint*(1.-k*silhouette.a)+silhouette.rgb*k;
   }
   vec3 glitter=vec3(1.,.84,.55)*(pow(sun,119.)*1.6+.34*pow(sun,14.))*(1.-.6*rain);
   float glints=pow(max(0.,dot(surface,normalize(halfV+vertical*.9))),58.);
   float fleck=smoothstep(.06,.49,detail+.56*crosscut+.54*swell);
   tint+=vec3(.91,.859,.66)*fleck*(.103+.95*glints)*(1.-.75*rain);
   tint+=vec3(.2,.37,.45)*rings+glitter+vec3(.62,.85,.82)*wash+skyState.y*vec3(.6,.81,1.);
   gl_FragColor=vec4(tint,1.);
   return;
 }
 if(C.w>6.9){
   // Weathered cleavage, sediment and seams in world units.
   vec3 q=P*vec3(.042,.042,.083);
   float mass=noise(q*.49);
   float shard=noise(q*1.73+mass*1.8);
   float grain=hash(floor(P*1.62));
   float sand=noise(q*6.4+shard);
   float cut=smoothstep(.03,.24,C.w-7.);
   float ledge=P.z*.11+P.x*.009+P.y*.018+mass*.79+shard*.21;
   float bed=smoothstep(.26,.64,fract(ledge));
   float seam=1.-smoothstep(.0,.041,abs(fract(ledge)-.43));
   float crack=1.-smoothstep(.0,.025,abs(shard+.17*mass+.08*sand-.632));
   vec3 grit=C.rgb*(.37+.52*shard+.48*sand+.27*grain+.16*bed-.21*seam-.25*crack);
   float slope=1.-clamp(dot(n,vertical),0.,1.);
   grit*=.87+.31*max(0.,dot(n,L));
   grit+=vec3(.063,.044,.026)*bed*slope;
   grit+=vec3(.72,.19,.029)*cut*crack*smoothstep(.61,.85,mass);
   // Erosion stops gradually inside the real forest texture under the mesh.
   float apron=P.y+5700.+74.*sin(.008*P.x)+42.*cos(.021*P.x)+104.*(shard-.5)+38.*(grain-.5);
   float cover=1.-smoothstep(1530.,2090.,max(apron,abs(P.x)-233.));
   if(cover<.002)discard;
   gl_FragColor=vec4((grit+skyState.y*.26)*cover,cover);
   return;
 }
 vec3 base=C.rgb;
 float sun=max(dot(n,L),0.);
 float rim=pow(1.-clamp(n.z,0.,1.),2.3);
 float delta=skyState.w;
 float wet=skyState.x;
 float up=clamp(dot(n,vertical)*.5+.5,0.,1.);
 vec3 sunColor=mix(vec3(1.13,.97,.78),vec3(1.4,1.16,.83),delta)*(1.-wet*.26);
 vec3 sky=mix(vec3(.18,.285,.435),mix(vec3(.14,.125,.11),vec3(.32,.445,.565),up),delta);
 sky+=skyState.y*vec3(.47,.67,1.)*up;
 float bounce=max(0.,dot(n,mix(vec3(.56,.78,.11),vertical*.6-L*.7,delta)));
 vec3 halfSun=vec3(.96,.91,.77)*pow(max(0.,dot(n,halfV)),32.);
 vec3 col=base*(sky+sunColor*sun);
 if(C.w>6.4){
   vec3 q=P*vec3(21.,21.,12.);
   float grain=noise(q*3.1);
   float erosion=noise(q*.47+.46*grain);
   float oxide=smoothstep(.615,.96,erosion+.115*grain);
   vec2 panel=q.xy*vec2(1.37,2.4)+q.z*vec2(.31,.6);
   panel.x+=floor(panel.y)*.396;
   vec2 cut=abs(fract(panel)-.5);
   float inlay=smoothstep(.427,.495,max(cut.x,cut.y));
   float grille=step(.73,hash(vec3(floor(panel),4.)))*smoothstep(.31,.45,cut.y)*step(.45,fract(9.*panel.x));
   vec2 uv=fract(q.xy*vec2(.31,.63)+.11);
   float rivet=1.-smoothstep(.007,.036,length(uv-vec2(.071,.077)));
   float groove=1.-smoothstep(.005,.033,min(uv.x,uv.y));
   float edge=smoothstep(.962,.991,max(uv.x,uv.y));
   vec3 metal=mix(base,vec3(.39,.219,.12),oxide);
   metal=mix(metal,vec3(.14,.226,.139),smoothstep(.62,.85,noise(q*.19)+.2*grain)*up);
   float rough=.92+.24*grain-.16*inlay-.37*grille-.33*groove+.17*edge+.23*rivet;
   col=metal*(sky+sunColor*sun+.162*bounce)*rough+halfSun*(.27+.38*wet)*(1.-oxide);
   col+=vec3(.22,.38,.48)*rim*.51;
 }else if(C.w<.5){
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
   float horizon=dot(reflect(vec3(0.,0.,-1.),n),vertical);
   col=mix(col,col*vec3(.46,.69,.83)+vec3(.025,.14,.23)*up,.74*delta);
   col+=.46*(smoothstep(.045,.15,horizon)-smoothstep(.17,.24,horizon))*vec3(.74,1.,1.);
   col+=vec3(1.,.74,.35)*pow(max(0.,dot(reflect(vec3(0.,0.,-1.),n),L)),23.);
 }else if(C.w<3.5){
   float mass=noise(P*5.);
   float vein=noise(P*vec3(18.,18.,11.));
   float fine=noise(P*56.+vein);
   float chip=noise(P*137.);
   float rock=mass*.39+vein*.31+fine*.21+chip*.09;
   float layer=P.z*16.+P.x*3.+P.y*2.+mass*3.1+fine*.37+vein;
   float fissure=1.-smoothstep(.0,.049,abs(vein+.26*fine+.083*chip-.69));
   float cleft=1.-smoothstep(.0,.15,abs(fract(layer)-.48));
   vec3 stone=base*mix(vec3(.61,.71,.83),vec3(1.32,1.22,1.09),rock);
   float moss=smoothstep(.53,.73,rock+.32*(up-.73))*smoothstep(.68,.95,up)*(1.-smoothstep(.27,.65,P.z));
   stone=mix(stone,vec3(.32,.44,.17),moss*.62*delta);
   float facet=.64+.43*fine+.28*chip-(.17*cleft+.26*fissure)*delta;
   col=stone*(sky+sunColor*sun+vec3(.11,.18,.22)*bounce)*(.21+rock*1.24)*facet+rim*vec3(.06,.12,.19)*bounce;
   col+=halfSun*.27*wet*(.21+fine);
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
   float vein=noise(P*49.);
   float through=max(0.,-dot(n,L));
   col=base*(vec3(.25,.35,.44)+sun*vec3(1.24,1.12,.68)+vec3(.19,.28,.14)*bounce);
   col*=.81+.34*vein;
   col+=base*vec3(.99,.74,.1)*through*(.17+.56*rim)+halfSun*(.08+wet*.25);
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
 const state=uniform('skyState'),pass=uniform('reflecting'),sun=uniform('sunDirection'),up=uniform('vertical'),vp=uniform('viewport')
 // Single half-resolution RGBA target, shared by all river tiles. A complete
 // 1px texture stays bound when sampling is disabled, including during writes.
 function texture(){
  const o=g.createTexture()
  g.bindTexture(g.TEXTURE_2D,o)
  for(const d of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,d,g.LINEAR)
  for(const d of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,d,g.CLAMP_TO_EDGE)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,null)
  return o
 }
 const mirror=texture(),dummy=texture(),target=g.createFramebuffer(),depth=g.createRenderbuffer()
 let mw=0,mh=0,available=false,uploadedIndex=null
 return {
  mirror(l,visible){
   if(!visible){
    g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,canvas.width,canvas.height)
    g.bindTexture(g.TEXTURE_2D,mirror);g.uniform1f(pass,0)
    return
   }
   const w=min(960,Math.ceil(canvas.width/2)),h=min(640,Math.ceil(canvas.height/2))
   g.bindFramebuffer(g.FRAMEBUFFER,target)
   if(w!==mw||h!==mh){
    mw=w;mh=h
    g.bindTexture(g.TEXTURE_2D,mirror)
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null)
    g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,mirror,0)
    g.bindRenderbuffer(g.RENDERBUFFER,depth)
    g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,w,h)
    g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,depth)
    available=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE
   }
   g.bindTexture(g.TEXTURE_2D,dummy)
   if(!available){g.bindFramebuffer(g.FRAMEBUFFER,null);return false}
   g.uniform1f(pass,1);g.uniform4f(state,l.day.rain,l.day.flash,1,1)
   g.viewport(0,0,w,h);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT)
   return true
  },
  begin(lens){
   g.uniform3fv(sun,lens.day?.sun||[-.5124,-.6536,.557])
   g.uniform3fv(up,[0,-lens.d,lens.c])
   g.uniform4f(state,lens.day?.rain||0,lens.day?.flash||0,0,lens.day?1:0)
   g.uniform2f(vp,canvas.width,canvas.height)
   g.bindTexture(g.TEXTURE_2D,dummy)
   g.viewport(0,0,canvas.width,canvas.height);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT)
   g.uniform2f(screen,lens.w,lens.h)
  },
  water({data,index,topology,alt,time},l){
   if(!index.length)return
   g.bindBuffer(g.ARRAY_BUFFER,flow);g.bufferData(g.ARRAY_BUFFER,data,g.STREAM_DRAW)
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,faces)
   // Basin assigns a fresh array on each topology change. Other inputs may be
   // mutable: upload every time, and invalidate the cached buffer identity.
   const stable=stableWaterTopology(topology,index)
   if(!stable||uploadedIndex!==index){
    g.bufferData(g.ELEMENT_ARRAY_BUFFER,index,g.STREAM_DRAW)
    uploadedIndex=stable?index:null
   }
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
// Tiled stone grain in world coordinates. Bake the two noise octaves once.
let stoneGrain
function strataTile(wind){
 const a=new Uint16Array(512*512)
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const u=x+18*Math.sin(y*Math.PI/128),v=y+13*Math.cos(x*Math.PI/64)
  a[x+(y<<9)]=241+77*windSample(wind,u/8,v/16)+41*windSample(wind,u*.5,v*.5)+21*wind[(x+257*y)&65535]
 }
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
function pixel(a,i,nx,ny,nz,tint,f,material,light){
 const sun=max(0,light[0]*nx+light[1]*ny+light[2]*nz),rim=(1-nz)**2
 let shine=max(0,light[3]*nx+light[4]*ny+light[5]*nz)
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
 let img,depth,px,w,h,dpr,wind,source
 return {
  begin(l){
   source=l.day?.sun.slice()||[-.52,-.66,.57]
   const k=1/(Math.hypot(source[0],source[1],1+source[2])||1)
   source.push(source[0]*k,source[1]*k,(1+source[2])*k)
   w=canvas.width;h=canvas.height;dpr=w/l.w
   if(img?.width!==w||img?.height!==h){
    img=c.createImageData(w,h);depth=new Float32Array(w*h);px=new Uint32Array(img.data.buffer)
   }
   depth.fill(-Infinity);px.fill(0)
  },
  end(){c.putImageData(img,0,0)},
  water({data:a,index:idx,alt,time,rock},l){
   wind??=windTile()
   if(rock)stoneGrain??=strataTile(wind)
   const k=l.scale*dpr,ox=l.ox*dpr-.5,oy=l.oy*dpr-.5
   for(let i=0;i<a.length;i+=10){
    const dx=a[i]-l.x,dy=a[i+1]-l.y,h=a[i+2]-alt,D=dx*l.v+dy*l.u
    if(rock){
     const y=a[i+1]+5700+74*sin(.008*a[i])+42*cos(.021*a[i])
     const fade=min(1,max(0,(2090-max(y,abs(a[i])-233))/560))
     a[i+5]=fade*fade*(3-2*fade)
    }
    a[i+3]=rock?a[i]*.97+a[i+1]*.24:a[i]*.125+a[i+1]*.03+time*.88
    a[i+4]=rock?a[i+1]*1.17-a[i]*.18+h*.71:a[i+1]*.39-a[i]*.047-time*2.1
    a[i]=ox+k*(dx*l.u-dy*l.v);a[i+1]=oy+k*(D*l.c-h*l.d);a[i+2]=k*(D*l.d+h*l.c)
   }
   const detailed=k>.76,phaseU=time*.61,phaseV=time*5.61
   for(let i=0;i<idx.length;i+=3){
    const j=idx[i]*10,r=idx[i+1]*10,s=idx[i+2]*10,x=a[j],y=a[j+1]
    const X=a[r],Y=a[r+1],A=a[s],B=a[s+1]
    const x0=max(0,Math.ceil(min(x,X,A))),x1=min(w-1,Math.floor(max(x,X,A)))
    const y0=max(0,Math.ceil(min(y,Y,B))),y1=min(h-1,Math.floor(max(y,Y,B)))
    const u=X-x,v=Y-y,p=A-x,q=B-y,det=u*q-v*p
    if(det<=.00001||x0>x1||y0>y1)continue
    const mask0=a[j+9],mask1=a[r+9],mask2=a[s+9]
    const lo=min(mask0,mask1,mask2),hi=max(mask0,mask1,mask2)
    // The covered weights may reach -1e-5. For masks in [3.5,4.5],
    // the extrapolation across an edge is at most 2e-5 (plus rounding).
    // Leave a wider margin and use the exact old test near the shoreline.
    const bounded=lo>=3.5&&hi<=4.5
    if(bounded&&hi<3.9999)continue
    const wet=rock||bounded&&lo>4.0001
    const soft=rock&&(a[j+5]<1||a[r+5]<1||a[s+5]<1)
    const z0=a[j+2],z1=a[r+2],z2=a[s+2]
    const u0=a[j+3],u1=a[r+3],u2=a[s+3],v0=a[j+4],v1=a[r+4],v2=a[s+4]
    const r0=a[j+6],r1=a[r+6],r2=a[s+6],g0=a[j+7],g1=a[r+7],g2=a[s+7],b0=a[j+8],b1=a[r+8],b2=a[s+8]
    const df=q/det,dt=v/det
    for(let b=y0;b<=y1;b++){
     let f=((x0-x)*q-(b-y)*p)/det,t=((b-y)*u-(x0-x)*v)/det
     for(let m=x0,h0=b*w+m;m<=x1;m++,h0++,f+=df,t-=dt){
      const o=1-f-t
      if(f<-.00001||t<-.00001||o<-.00001||(!wet&&mask0*o+mask1*f+mask2*t<4))continue
      const d=z0*o+z1*f+z2*t
      if(d<depth[h0])continue
      const coverage=soft?o*a[j+5]+f*a[r+5]+t*a[s+5]:1
      if(coverage<.002)continue
      depth[h0]=d
      const base=o*r0+f*r1+t*r2
      let light=255,glow=0
      if(rock){
       const U=o*u0+f*u1+t*u2,V=o*v0+f*v1+t*v2
       light=stoneGrain[(Math.floor(U)&511)|((Math.floor(V)&511)<<9)]
      }else if(detailed){
       const U=o*u0+f*u1+t*u2,V=o*v0+f*v1+t*v2
       const swell=windSample(wind,U,V),micro=windSample(wind,U*1.67+phaseU,V*1.85+phaseV+swell*.44)
       const wave=swell+.58*micro
       light+=41*wave
       glow=480*min(.58,base)*max(0,wave-.35)
      }
      const red=min(255,light*base+glow)
      const green=min(255,light*(o*g0+f*g1+t*g2)+glow)
      const blue=min(255,light*(o*b0+f*b1+t*b2)+glow)
      px[h0]=(red|0)|(green<<8)|(blue<<16)|(soft?(255*min(1,coverage+.0001))<<24:0xff000000)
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
    const rgb=pixel(a,i,tr(i+3,0),tr(i+3,1),nz,tint,f,material,source)
    const blend=(material===5||material===3)&&det>3&&
     (a[i+3]!==a[i+13]||a[i+3]!==a[i+23]||a[i+4]!==a[i+14]||a[i+4]!==a[i+24]||
      a[i+5]!==a[i+15]||a[i+5]!==a[i+25]||a[i+6]!==a[i+16]||a[i+6]!==a[i+26]||
      a[i+7]!==a[i+17]||a[i+7]!==a[i+27]||a[i+8]!==a[i+18]||a[i+8]!==a[i+28])
    let dr1,dg1,db1,dr2,dg2,db2
    if(blend){
     const b=pixel(a,i+10,tr(i+13,0),tr(i+13,1),tr(i+13,2),tint,f,material,source)
     const c=pixel(a,i+20,tr(i+23,0),tr(i+23,1),tr(i+23,2),tint,f,material,source)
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
 water(surface){
  if(this.reflect&&surface.index.length)this.lake=surface
  else this.engine.water(surface,this.lens)
 }
 end(){
  if(this.lake){
   const l=this.lens,e=this.engine
   if(this.queue.length&&e.mirror(l,true)){
    for(const args of this.queue)e.object(...args)
    e.mirror(l,false)
   }
   e.water(this.lake,l)
   this.lake=null
  }
  this.engine.end?.()
 }
 begin(lens){
  this.lens=lens;this.lights=[];this.engine.begin(lens)
  this.lake=null;this.queue=[]
  this.reflect=!!(lens.day?.reflect&&this.engine.mirror)
 }
 light(x,y,r,col,power){
   if(this.lights.length<8)this.lights.push({x,y,r,col,power})
 }
 object(key,x,y,size,angle=0,roll=0,pitch=0,z=0,flash=0,tint=[1,1,1],swarm=false){
  const l=this.lens,xyz=l.screen(x,y,z),k=size*l.scale
  const r=typeof key==='string'?k*(key.startsWith('scarp:')?7:key.startsWith('fin:')?2.36:/^(hero|ark|boss|dart|hunter|ram|gun|corsair)/.test(key)?52:1.73):Infinity
  if(xyz[0]<-r||xyz[1]<-r||xyz[0]>l.w+r||xyz[1]>l.h+r)return
  for(const a of this.lights){
    const amt=1-((x-a.x)**2+(y-a.y)**2)/(a.r*a.r)
    if(amt>0)tint=tint.map((v,i)=>v+a.col[i]*amt*amt*a.power)
  }
  // Keep the pilot visible over half-buried armour without changing aim or parallax.
  if((swarm||typeof key==='string'&&key.startsWith('hero:'))&&
     (x>-4110&&x<-860&&y> -3010&&y< -1120||y< -4700&&y> -7900))xyz[2]+=389*l.scale
  const rotation=l.matrix(angle,roll,pitch)
  this.engine.object(key,xyz,rotation,k,flash,tint)
  if(!this.lake||typeof key!=='string'||this.queue.length>=100||!l.day.near(x,y,z+l.day.alt,r/l.scale))return
  const h=(z+l.day.alt)*l.scale
  const reflected=[xyz[0],xyz[1]+2*h*l.d,xyz[2]-2*h*l.c]
  if(reflected[1]<-r||reflected[1]>l.h+r)return
  const m=rotation.slice()
  for(let i=0;i<9;i+=3){
   const f=-l.d*m[i+1]+l.c*m[i+2]
   m[i+1]+=2*l.d*f;m[i+2]-=2*l.c*f
  }
  this.queue.push([key,reflected,m,k,flash,tint])
 }
}
