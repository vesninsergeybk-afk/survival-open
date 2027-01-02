// The same geometry drives terrain rendering, collision, altitude checks and water.
export const ridges=[
 [-890,390,165,270],[-769,512,102,148],[-699,620,64,104],
 [333,264,139,194],[442,167,116,166],[537,57,79,63],
 [-304,96,124,186],[-181,86,87,68],[-54,83,84,66],[47,73,55,40],
 [-826,-319,194,228],[-680,-454,109,119],[-738,-633,158,238],
 [-335,-766,133,195],[820,-610,214,278],[726,-407,135,182],[871,-274,119,112],
 [629,592,154,150],[774,666,117,129],[-104,913,141,120],
 [203,-421,86,66],[300,-444,123,136],[404,-530,80,113],
 [965,219,140,225],[-966,-37,110,162]
]
export function bank(x,y){
 const stream=-280+193*Math.sin((y+70)*.0046+1.6)+74*Math.sin(y*.0094)
 const river=Math.abs(x-stream)-54-19*Math.sin(y*.017)
 const lake=Math.hypot((x+385)*.86,(y-618)*1.24)-193
 const bay=Math.hypot((x-917)*.69,(y-56)*1.28)-178
 return Math.min(river,lake,bay)+7*Math.sin(x*.057+y*.024)+4*Math.cos(x*.023-y*.093)
}
export function ridgeAt(x,y,high=false,r=16){
 return ridges.find(([u,v,k,h])=>(!high||h>96)&&Math.hypot(x-u,y-v)<k*.84+r)
}
export function constrain(o,high=false){
 for(const [x,y,r,h] of ridges){
   if(high&&h<=96)continue
   const d=Math.hypot(o.x-x,o.y-y),k=r*.84+o.r
   if(d<k){
     const a=Math.atan2(o.y-y,o.x-x)
     o.x=x+k*Math.cos(a);o.y=y+k*Math.sin(a)
   }
 }
}
export const pads=[[-545,-118],[529,-247]]
export const gate=[-22,-618]
export const size=1776


