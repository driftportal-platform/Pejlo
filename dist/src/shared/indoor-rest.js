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
   if(typeof old[key]==='boolean'&&old[key]!==r[key])old.conflict=true;
   old[key]=r[key];
  }
  if(r.contact===true)old.contact=true;
  const wifi=cleanAccessPoints(r.wifi);if(wifi.length)old.wifi=wifi;
  if(r.conflict)old.conflict=true;
  rows.set(r.at,old);
 }
 if(Number.isFinite(lastContact)&&lastContact<=now&&now-lastContact<=CONTACT_GAP){const old=rows.get(lastContact)||{at:lastContact};old.contact=true;rows.set(lastContact,old);}
 return [...rows.values()].sort((a,b)=>a.at-b.at).slice(-256);
}
export function indoorRestEvidence(signals,profile,since,now,online=true){
 let wifi=null,ignition=null,charge=null,from=null,until=null,last=null,stopReason='data_gap',wifiAt=null;
 const config=cleanWifiConfig(profile.homeWifi);
 const home=r=>{
  const status=homeWifiStatus({device:{status:'online'},telemetry:{wifiMeasuredAt:r.at,wifiAccessPoints:r.wifi}},config,r.at);
  return status.kind!=='outside'&&status.points.some(p=>p.rssi>=-85);
 };
 for(const r of signals){
  if(r.at>now)continue;
  if(last!==null&&r.at-last>CONTACT_GAP)from=null;
  if(r.wifi?.length){wifi={at:r.at,home:home(r)};wifiAt=r.at;}
  if(typeof r.ignition==='boolean')ignition={at:r.at,value:r.ignition};
  if(typeof r.charging==='boolean')charge={at:r.at,value:r.charging};
  if(r.at<since){last=r.at;continue;}
  const quiet=!r.conflict&&wifi?.home&&ignition?.value===false&&charge?.value===false&&r.at-wifi.at<=INDOOR_HOLD&&r.at-ignition.at<=INDOOR_HOLD&&r.at-charge.at<=INDOOR_HOLD;
  if(quiet){from??=r.at;until=r.at;}
  else{from=null;stopReason=charge?.value===true?'charging':ignition?.value===true?'ignition_on':wifi&&!wifi.home?'wifi_lost':'data_gap';}
  last=r.at;
 }
 const eligible=online&&last!==null&&now-last<=CONTACT_GAP&&wifi?.home&&now-wifi.at<=INDOOR_HOLD&&ignition?.value===false&&now-ignition.at<=INDOOR_HOLD&&charge?.value===false&&now-charge.at<=INDOOR_HOLD;
 return {from:eligible?from:null,until,ready:eligible&&from!==null&&until-from>=INDOOR_WAIT,reason:stopReason,wifiAt,ignitionAt:ignition?.at??null};
}

export function ignitionWake(signals,since,now){
 let off=false,charging=null;
 for(const r of signals){
  if(r.at>now)continue;
  if(r.at<=since){if(typeof r.charging==='boolean')charging=r.charging;if(r.conflict||r.charging===true)off=false;else if(typeof r.ignition==='boolean')off=!r.ignition;continue;}
  if(typeof r.charging==='boolean')charging=r.charging;
  if(r.charging===true||r.conflict){off=false;continue;}
  if(r.ignition===false)off=true;
  if(r.ignition===true&&off&&charging===false)return r.at;
 }
 return null;
}
