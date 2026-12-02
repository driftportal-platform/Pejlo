import {cleanAccessPoints,cleanWifiConfig,homeWifiStatus} from './home-wifi.js';
export const INDOOR_HOLD=60*60000,CONTACT_GAP=6*60000,INDOOR_WAIT=15*60000;

// Device ignition is used as a practical movement heuristic, not measured sleep.
// Keep original scan/status times. New heartbeats extend contact, never Wi-Fi age.
export function indoorSignals(previous=[],samples=[],lastContact=null,now=Date.now()){
 const rows=new Map();
 for(const r of [...previous,...samples.map(p=>p?.radio)]){
  if(!r||!Number.isFinite(r.at)||r.at>now||r.at<now-2*INDOOR_HOLD)continue;
  const old=rows.get(r.at)||{at:r.at};
  for(const key of ['ignition','charging'])if(typeof r[key]==='boolean'){
   if(typeof old[key]==='boolean'&&old[key]!==r[key]){old.conflict=true;old[key+'Conflict']=true;}
   old[key]=r[key];
  }
  for(const key of ['ignitionConflict','chargingConflict'])if(r[key])old[key]=true;
  if(typeof r.gpsUnavailable==='boolean')old.gpsUnavailable=old.gpsUnavailable===false?false:r.gpsUnavailable;
  if(r.contact===true)old.contact=true;
  const wifi=cleanAccessPoints(r.wifi);if(wifi.length)old.wifi=wifi;
  if(r.conflict)old.conflict=true;
  rows.set(r.at,old);
 }
 if(Number.isFinite(lastContact)&&lastContact<=now&&now-lastContact<=CONTACT_GAP){const old=rows.get(lastContact)||{at:lastContact};old.contact=true;rows.set(lastContact,old);}
 return [...rows.values()].sort((a,b)=>a.at-b.at).slice(-256);
}
export function indoorRestEvidence(signals,profile,since,now,online=true){
 let wifi=null,ignition=null,charge=null,gps=null,from=null,until=null,last=null,stopReason='data_gap',wifiAt=null,fallbackUsed=false;
 const ignoredOnTimes=[];
 const config=cleanWifiConfig(profile.homeWifi);
 const home=r=>{
  const status=homeWifiStatus({device:{status:'online'},telemetry:{wifiMeasuredAt:r.at,wifiAccessPoints:r.wifi}},config,r.at);
  return {home:status.kind!=='outside'&&status.points.some(p=>p.rssi>=-85),strong:status.kind!=='outside'&&status.points.some(p=>p.rssi>=-75)};
 };
 // A home signal is only an indoor-rest estimate. It is not proof of sleep.
 // This alternative requires explicit missing GPS and actual fresh scans; a
 // heartbeat cannot extend scan, GPS-quality or charging measurement times.
 const fallback=at=>wifi?.strong&&gps?.value===true&&charge?.value===false&&at-wifi.at<=CONTACT_GAP&&at-gps.at<=CONTACT_GAP&&at-charge.at<=CONTACT_GAP;
 for(const r of signals){
  if(r.at>now)continue;
  if(last!==null&&r.at-last>CONTACT_GAP){from=null;fallbackUsed=false;}
  if(r.wifi?.length){wifi={at:r.at,...home(r)};wifiAt=r.at;}
  if(typeof r.ignition==='boolean')ignition={at:r.at,value:r.ignition};
  if(typeof r.charging==='boolean')charge={at:r.at,value:r.chargingConflict?null:r.charging};
  if(typeof r.gpsUnavailable==='boolean')gps={at:r.at,value:r.gpsUnavailable};
  const inferred=fallback(r.at)&&(!r.conflict||r.ignitionConflict&&!r.chargingConflict);
  if(inferred&&(r.ignition===true||r.ignitionConflict))ignoredOnTimes.push(r.at);
  if(r.at<since){last=r.at;continue;}
  const off=!r.conflict&&wifi?.home&&ignition?.value===false&&r.at-wifi.at<=INDOOR_HOLD&&r.at-ignition.at<=INDOOR_HOLD;
  const quiet=charge?.value===false&&r.at-charge.at<=INDOOR_HOLD&&(off||inferred);
  if(quiet){from??=r.at;until=r.at;fallbackUsed||=!!inferred&&!off;}
  else{from=null;fallbackUsed=false;stopReason=charge?.value===true?'charging':wifi&&!wifi.home?'wifi_lost':ignition?.value===true?'ignition_on':'data_gap';}
  last=r.at;
 }
 const fallbackAllowed=!!(online&&fallback(now));
 const eligible=online&&last!==null&&now-last<=CONTACT_GAP&&charge?.value===false&&now-charge.at<=INDOOR_HOLD&&((wifi?.home&&now-wifi.at<=INDOOR_HOLD&&ignition?.value===false&&now-ignition.at<=INDOOR_HOLD)||fallbackAllowed);
 return {from:eligible?from:null,until,ready:eligible&&from!==null&&until-from>=INDOOR_WAIT,reason:stopReason,wifiAt,ignitionAt:ignition?.at??null,fallbackAllowed,ignoredOnTimes,basis:fallbackUsed?'wifi_indoor':'wifi_ignition'};
}
export function restIgnitionSignals(signals,evidence){
 const ignored=new Set(evidence.ignoredOnTimes);
 return signals.map(r=>ignored.has(r.at)?{...r,ignition:false,conflict:false}:r);
}

// A known On blocks quiet evidence until a later explicit Off. GPS alone must
// not reopen a resting interval across an activity report.
export function ignitionQuietBoundary(signals,since,now){
 let boundary=since,blocked=false;
 for(const r of signals){
  if(r.at>now)continue;
  if(r.conflict){blocked=true;continue;}
  if(r.ignition===true)blocked=true;
  else if(r.ignition===false&&blocked){blocked=false;boundary=Math.max(boundary,r.at);}
 }
 return blocked?null:boundary;
}
export function ignitionStatus(signals,now){
 let status=null,charging=null;
 for(const r of signals){
  if(r.at>now)continue;
  if(typeof r.charging==='boolean')charging=r.charging;
  if(typeof r.ignition==='boolean'||r.conflict)status=r;
 }
 return status?{...status,charging}:null;
}
export function ignitionWake(signals,since,now){
 let charging=null;
 for(const r of signals){
  if(r.at>now)continue;
  if(typeof r.charging==='boolean')charging=r.charging;
  // An On is sufficient; a previously observed Off is not required.
  if(r.at>since&&!r.conflict&&r.ignition===true&&charging===false)return r.at;
 }
 return null;
}
