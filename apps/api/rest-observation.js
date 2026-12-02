import {cleanAccessPoints} from '../../packages/shared/home-wifi.js';
import {gpsPoint} from './gps.js';

// Traccar speed is knots. Use decoded fix time, never receipt time, so delayed
// uploads and clock faults cannot become a fresh resting animal.
export function restObservation(raw){
 const timestamp=Date.parse(raw?.fixTime),received=Date.parse(raw?.serverTime);
 if(!Number.isFinite(timestamp))return null;
 const point=gpsPoint(raw),speed=raw?.speed;
 const measured=Date.parse(raw?.deviceTime??raw?.fixTime),wifi=cleanAccessPoints(raw?.network?.wifiAccessPoints),ignition=raw?.attributes?.ignition,charge=raw?.attributes?.charge;
 const radio=Number.isFinite(measured)&&Number.isFinite(received)&&measured<=received+60000&&(typeof ignition==='boolean'||typeof charge==='boolean'||wifi.length)?{at:measured,gpsUnavailable:!point||raw?.attributes?.sat===0,ignition:typeof ignition==='boolean'?ignition:null,charging:typeof charge==='boolean'?charge:null,...(wifi.length?{wifi}: {})}:null;
 const valid=!!point&&(!Number.isFinite(received)||timestamp<=received+60000);
 return {timestamp,valid,...(radio?{radio}:{}),...(point?{lat:point.lat,lon:point.lon,accuracy:point.accuracy}:{}),speedKph:Number.isFinite(speed)&&speed>=0?speed*1.852:null,charging:typeof raw?.attributes?.charge==='boolean'?raw.attributes.charge:null,satellites:Number.isInteger(raw?.attributes?.sat)?raw.attributes.sat:null};
}
