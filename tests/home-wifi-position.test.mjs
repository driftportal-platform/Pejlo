import {test} from 'node:test';
import assert from 'node:assert/strict';
import {displayPosition,homeWifiPosition,approximateText,HOME_WIFI_HOLD_MS} from '../packages/shared/location-display.js';

const now=1800000000000,mac='28:BD:89:05:5C:10';
const profile={trackerId:'080608317309',homeConfirmed:true,home:{lat:56.55644,lon:8.32983,radius:100},homeWifi:{macs:[mac],samples:[]}};
const gps={lat:56.55440,lon:8.33055,timestamp:now,valid:true};
const data={source:'traccar',device:{identifier:profile.trackerId,status:'online'},position:gps,route:[gps],telemetry:{wifiMeasuredAt:now-10000,wifiAccessPoints:[{macAddress:mac,signalStrength:-66}]}};

test('fresh strong home Wi-Fi places the display at home with a chosen 20 m area, preserving raw GPS',()=>{
 const before=JSON.stringify(data),p=displayPosition(data,now,profile);
 assert.deepEqual([p.lat,p.lon,p.displayRadius],[profile.home.lat,profile.home.lon,20]);
 assert.equal(p.accuracy,null);assert.equal(p.approximate,true);assert.equal(p.locationSource,'homeWifi');
 assert.match(approximateText(p),/Hjemmets Wi-Fi registreret/);assert.match(approximateText(p),/ikke en målt præcision/);
 assert.equal(JSON.stringify(data),before);assert.equal(data.position,gps);assert.equal(data.route[0],gps);
 assert.equal(displayPosition(data,now),gps,'no profile cannot infer a home');
});

test('weak, old, absent, future, foreign or offline Wi-Fi cannot place the tracker at home',()=>{
 const variants=[{device:{...data.device,status:'offline'}},{device:{...data.device,identifier:'other'}},{source:'demo'},
 {telemetry:{...data.telemetry,wifiMeasuredAt:now-HOME_WIFI_HOLD_MS-1}},{telemetry:{...data.telemetry,wifiMeasuredAt:now+20000}},
 {telemetry:{...data.telemetry,wifiAccessPoints:[]}},{telemetry:{...data.telemetry,wifiAccessPoints:[{macAddress:mac,signalStrength:-76}]}},
 {telemetry:{...data.telemetry,wifiAccessPoints:[{macAddress:'28:BD:89:05:5C:47',signalStrength:-30}]}}];
 for(const change of variants)assert.equal(displayPosition({...data,...change},now,profile),gps,JSON.stringify(change));
 for(const change of [{homeConfirmed:false},{home:{lat:NaN,lon:8}},{homeWifi:{macs:[]}}])assert.equal(homeWifiPosition(data,{...profile,...change},now),null);
});

test('a calibrated outside fingerprint wins over merely strong home reception',()=>{
 const sample=(label,rssi,i)=>({label,at:now-100000+i,points:[{mac,rssi}]});
 const trained={...profile,homeWifi:{macs:[mac],samples:[0,1,2].flatMap(i=>[sample('inside',-40,i),sample('outside',-66,10+i)])}};
 assert.equal(homeWifiPosition(data,trained,now),null);
});

test('saved Wi-Fi retains its real timestamp and expires back to GPS without stale pinning',()=>{
 const saved={...data,telemetry:{lastWifi:{at:now-10000,points:[{mac,rssi:-69}]}}};
 assert.equal(displayPosition(saved,now,profile).timestamp,now-10000);
 const remembered=displayPosition(saved,now+120000,profile);
 assert.equal(remembered.historical,true);assert.equal(remembered.timestamp,now-10000);
 assert.match(approximateText(remembered),/anslået ved hjemmet; afventer ny scanning/);
 assert.equal(displayPosition(saved,now+HOME_WIFI_HOLD_MS,profile),gps);
 const newerForeign={...saved,telemetry:{...saved.telemetry,wifiMeasuredAt:now,wifiAccessPoints:[{macAddress:'28:BD:89:05:5C:47',signalStrength:-40}]}};
 assert.equal(displayPosition(newerForeign,now,profile),gps,'newest scan must supersede the old matching scan');
});

test('a saved home scan survives the supplied zero-satellite drift pattern 43 minutes later',()=>{
 const old=now-43*60000,drift={lat:56.55588,lon:8.32984,timestamp:now-60000,valid:true,satellites:0,speedKph:0,charging:false};
 const input={...data,position:drift,telemetry:{lastWifi:{at:old,points:[{mac,rssi:-69}]}},route:[drift]};
 const p=displayPosition(input,now,profile);
 assert.equal(p.lat,profile.home.lat);assert.equal(p.historical,true);assert.equal(p.timestamp,old);
 assert.equal(input.position,drift);
});

test('credible travel after Wi-Fi releases the home estimate, even while the old scan was fresh',()=>{
 const fix=(timestamp,lat)=>({lat,lon:profile.home.lon,timestamp,valid:true,satellites:15,speedKph:4,charging:false});
 for(const age of [90000,30*60000]){
  const at=now-age,a=fix(at+20000,56.5565),b=fix(at+80000,56.5572);
  const input={...data,position:b,route:[a,b],telemetry:{lastWifi:{at,points:[{mac,rssi:-66}]}}};
  assert.equal(displayPosition(input,now,profile),b);
  // Departure remains relevant after the two fixes have aged; do not pin back home.
  assert.equal(displayPosition(input,now+5*60000,profile),b);
 }
});

test('one jump or poor-satellite fixes cannot release saved home Wi-Fi',()=>{
 const at=now-600000,fix=(timestamp,lat,satellites=15)=>({lat,lon:profile.home.lon,timestamp,valid:true,satellites,speedKph:4,charging:false});
 for(const route of [[fix(now,56.5575)],[fix(now-60000,56.5565,4),fix(now,56.5575,4)]]){
  const input={...data,position:route.at(-1),route,telemetry:{lastWifi:{at,points:[{mac,rssi:-69}]}}};
  assert.equal(displayPosition(input,now,profile).locationSource,'homeWifi');
 }
});

const activeHome=()=>{
 const at=now-18*60000,point={lat:56.55653,lon:8.32963,timestamp:now-60000,valid:true,satellites:15,speedKph:0,charging:false,accuracy:null};
 return {...data,position:point,route:[point],restSamples:[{...point,radio:{at:point.timestamp,ignition:true,charging:false}}],telemetry:{lastWifi:{at,points:[{mac,rssi:-66}]}}};
};
test('fresh activity and trusted GPS release an 18-minute-old home pin even for small stationary changes',()=>{
 const input=activeHome(),before=JSON.stringify(input);assert.equal(displayPosition(input,now,profile),input.position);
 assert.equal(homeWifiPosition(input,profile,now),null);assert.equal(JSON.stringify(input),before);
 // A newer position near home must also be displayed, not a fabricated departure.
 const newer={...input.position,lat:56.55654,lon:8.32964,timestamp:now};
 assert.equal(displayPosition({...input,position:newer},now,profile),newer);
});
test('activity alone, stale activity and old or unreliable GPS retain the home estimate',()=>{
 const input=activeHome();
 const changes=[{position:null},{restSamples:[]},{restSamples:[{timestamp:now-6*60000,radio:{at:now-6*60000,ignition:true,charging:false}}]},
  {restSamples:[{timestamp:now-1000,radio:{at:now-1000,ignition:false,charging:false}}]},
  {gpsUncertain:true},{gpsProvisional:true},{positionLookupFailed:true},{telemetry:{...input.telemetry,gpsClockAhead:true}},
  ...[{satellites:0},{satellites:5},{accuracy:50},{valid:false},{approximate:true},{charging:true},{timestamp:now+1000},{timestamp:now-6*60000},{timestamp:now-20*60000}].map(extra=>({position:{...input.position,...extra}}))];
 for(const change of changes)assert.equal(displayPosition({...input,...change},now,profile).locationSource,'homeWifi',JSON.stringify(change));
});
test('a fresh home scan or fresh charging status keeps the home anchor despite activity',()=>{
 const input=activeHome();
 const freshScan={...input,telemetry:{lastWifi:{at:now-10000,points:[{mac,rssi:-66}]}}};
 assert.equal(displayPosition(freshScan,now,profile).locationSource,'homeWifi');
 assert.equal(displayPosition({...input,telemetry:{...input.telemetry,receivedAt:now,charging:true}},now,profile).locationSource,'homeWifi');
 const conflict={...input,restSamples:[...input.restSamples,{timestamp:input.position.timestamp,radio:{at:input.position.timestamp,ignition:false,charging:false}}]};
 assert.equal(displayPosition(conflict,now,profile).locationSource,'homeWifi');
});
