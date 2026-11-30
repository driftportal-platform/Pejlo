import {homeWifiStatus} from './home-wifi.js';
import {distance,validPoint} from './geo.js';
import {gpsMovingPair} from './gps-motion.js';
export const HOME_WIFI_HOLD_MS=60*60000;
export function wifiDeparture(data,profile,since,now){
 const points=new Map();
 for(const p of [...(data.route||[]),...(data.restSamples||[]),data.position]){
  if(p&&Number.isFinite(p.timestamp)&&p.timestamp>since&&p.timestamp<=now)points.set(p.timestamp,p);
 }
 const rows=[...points.values()].sort((a,b)=>a.timestamp-b.timestamp);
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i];
  if(distance(profile.home,b)>=40&&gpsMovingPair(a,b,profile.type||'cat',20))return true;
 }
 return false;
}
// Home Wi-Fi selects a display area, not a measured GPS accuracy or a geofence event.
export function homeWifiPosition(data,profile,now=Date.now()){
 if(!profile?.homeConfirmed||!validPoint(profile.home)||data?.source!=='traccar'||data.device?.identifier!==profile.trackerId)return null;
 const wifi=homeWifiStatus(data,profile.homeWifi,now);
 if(data.device.status!=='online'||!Number.isFinite(wifi.at)||now-wifi.at>HOME_WIFI_HOLD_MS||!wifi.points.some(p=>p.rssi>=-75))return null;
 // Classify the saved scan at its original time, never pretend it is fresh now.
 const original=wifi.fresh?wifi:homeWifiStatus({device:data.device,telemetry:{wifiMeasuredAt:wifi.at,wifiAccessPoints:wifi.all}},profile.homeWifi,wifi.at);
 if(original.kind==='outside')return null;
 if(wifiDeparture(data,profile,wifi.at,now))return null;
 if(!wifi.fresh&&data.historyTruncated)return null;
 return {lat:profile.home.lat,lon:profile.home.lon,timestamp:wifi.at,approximate:true,locationSource:'homeWifi',displayRadius:20,accuracy:null,historical:!wifi.fresh};
}
// Keep approximate coordinates separate from trusted GPS used by routes and alerts.
export function displayPosition(data,now=Date.now(),profile){
 const home=homeWifiPosition(data,profile,now);if(home)return home;
 const gps=data?.position,estimate=data?.approximatePosition;
 if(data?.mobileLocationEnabled===true&&estimate?.approximate===true&&
    Number.isFinite(estimate.accuracy)&&estimate.accuracy>0&&
    Number.isFinite(estimate.timestamp)&&estimate.timestamp<=now+60000&&now-estimate.timestamp<=300000&&
    (!gps||now-gps.timestamp>300000)&&(!gps||estimate.timestamp>gps.timestamp))return estimate;
 return gps||null;
}
export function approximateText(point){
 if(!point?.approximate)return '';
 if(point.locationSource==='homeWifi')return (point.historical?'Sidst set på hjemmets Wi-Fi. Afventer ny scanning; aktuel placering er usikker. ':'Wi-Fi-estimat ved hjemmet. ')+'Vist område 20 m fra hjemmepunktet. Området er valgt til visningen; Wi-Fi dokumenterer ikke en præcision på 20 m.';
 const radius=point.accuracy>=1000?(point.accuracy/1000).toLocaleString('da-DK',{maximumFractionDigits:1})+' km':Math.round(point.accuracy)+' m';
 return 'Omtrentlig mobil-/Wi-Fi-placering · usikkerhedsradius ca. '+radius+'. Området er et estimat, ikke en præcis position.';
}

