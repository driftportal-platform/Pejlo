import {homeWifiStatus} from './home-wifi.js';
import {validPoint} from './geo.js';
// Home Wi-Fi selects a display area, not a measured GPS accuracy or a geofence event.
export function homeWifiPosition(data,profile,now=Date.now()){
 if(!profile?.homeConfirmed||!validPoint(profile.home)||data?.source!=='traccar'||data.device?.identifier!==profile.trackerId)return null;
 const wifi=homeWifiStatus(data,profile.homeWifi,now);
 if(!wifi.fresh||wifi.kind==='outside'||!wifi.points.some(p=>p.rssi>=-75))return null;
 return {lat:profile.home.lat,lon:profile.home.lon,timestamp:wifi.at,approximate:true,locationSource:'homeWifi',displayRadius:20,accuracy:null};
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
 if(point.locationSource==='homeWifi')return 'Wi-Fi-estimat ved hjemmet · vist område 20 m fra hjemmepunktet. Området er valgt til visningen; Wi-Fi dokumenterer ikke en præcision på 20 m.';
 const radius=point.accuracy>=1000?(point.accuracy/1000).toLocaleString('da-DK',{maximumFractionDigits:1})+' km':Math.round(point.accuracy)+' m';
 return 'Omtrentlig mobil-/Wi-Fi-placering · usikkerhedsradius ca. '+radius+'. Området er et estimat, ikke en præcis position.';
}

