// Adapted from arcade/microdrone-intelligence.js in survival-open/main (MIT).
// Gate relay traffic on survival of the sender and local radio suppression.
export const MICRO_RADIO=Object.freeze({range:680,delay:.13,speed:1800,
 maxHops:5,ttl:4.5,maxPending:160,repeat:1.1,visual:.75});

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const alive=e=>!!e&&e.hp>0&&!e.converted;


export function microRadioInit(wing){
 wing.radioPending??=[];wing.radioSerial??=0;wing.radioEvents??=[];
 wing.radioInFlight??=new Set();
}

function receive(wing,e,packet,now){
 if(!Array.isArray(e._microSeenPackets))e._microSeenPackets=[];
 if(e._microSeenPackets.includes(packet.id))return false;
 if(e._microSeenPackets.length>110)e._microSeenPackets.length=0;
 e._microSeenPackets.push(packet.id);
 if(packet.kind==='contact'){
  if(!e.microIntel||packet.data.at>=e.microIntel.at)e.microIntel={...packet.data};
 }else if(packet.kind==='order'){
  if(!e.microOrder||packet.data.at>=e.microOrder.at)e.microOrder={...packet.data};
 }else if(packet.kind==='loss'){
  if(!Array.isArray(e.microKnownLosses))e.microKnownLosses=[];
  if(!e.microKnownLosses.includes(packet.data.serial))e.microKnownLosses.push(packet.data.serial);
 }else if(packet.kind==='threat'){
  e.microThreatReports??=[];
  e.microThreatReports.push({...packet.data,at:now});
  if(e.microThreatReports.length>14)e.microThreatReports.shift();
 }
 return true;
}

function sendToNeighbors(wing,from,packet,now,hops){
 if(hops>=MICRO_RADIO.maxHops||now-packet.at>MICRO_RADIO.ttl)return;
 for(const to of wing.members){
  if(to===from||!alive(to)||to._microSeenPackets?.includes(packet.id))continue;
  const d=distance(from,to);
  if(d>MICRO_RADIO.range)continue;
  const key=packet.id+':'+to.serial;
  if(wing.radioInFlight.has(key))continue;
  if(wing.radioPending.length>=MICRO_RADIO.maxPending)break;
  wing.radioInFlight.add(key);
  wing.radioPending.push({from,to,packet,hops:hops+1,
   key,due:now+MICRO_RADIO.delay+d/MICRO_RADIO.speed});
 }
}

export function microRadioPublish(wing,from,kind,data,now){
 if(!alive(from)||from.muted>now)return false;
 microRadioInit(wing);
 const packet={id:++wing.radioSerial,kind,data,at:now};
 receive(wing,from,packet,now);
 sendToNeighbors(wing,from,packet,now,0);
 return true;
}

export function microRadioAdvance(wing,now){
 microRadioInit(wing);
 const queued=wing.radioPending;
 wing.radioPending=[];
 for(const message of queued){
  if(message.due>now){wing.radioPending.push(message);continue;}
  wing.radioInFlight.delete(message.key);
  const {to,from,packet,hops}=message;
  if(!alive(to)||!alive(from)||from.muted>now||to.muted>now||now-packet.at>MICRO_RADIO.ttl||
     distance(from,to)>MICRO_RADIO.range*1.16)continue;
  if(!receive(wing,to,packet,now))continue;
  wing.radioEvents.push({from,to,kind:packet.kind,at:now});
  sendToNeighbors(wing,to,packet,now,hops);
 }
 wing.radioPending=wing.radioPending.slice(-MICRO_RADIO.maxPending);
 wing.radioEvents=wing.radioEvents.filter(ev=>now-ev.at<MICRO_RADIO.visual).slice(-12);
}


