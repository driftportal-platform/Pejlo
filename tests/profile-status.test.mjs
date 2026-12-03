import {test} from 'node:test';
import assert from 'node:assert/strict';
import {profileStatuses,renderProfileStatus,createProfileStatusHelp} from '../dist/src/features/profile-status.js';
const now=Date.now(),id='080608317309',profile={type:'cat',attachment:{state:'worn',since:now-3600000,trackerId:id},trackerId:id,homeWifi:{macs:['28:BD:89:05:5C:10']}};
const moving=[0,1].map(i=>({timestamp:now-121000+i*120000,lat:56.5+i*.0004,lon:8.3,valid:true,charging:false,speedKph:3,satellites:15}));
const data={restSamples:moving,source:'traccar',device:{identifier:id,status:'online'},position:{timestamp:now-1000,valid:true},telemetry:{receivedAt:now-1000,battery:80,batteryMeasuredAt:now-1000,charging:false,rssi:21,rssiMax:31,satellites:17,wifiMeasuredAt:now-1000,wifiAccessPoints:[{mac:'28:BD:89:05:5C:10',rssi:-60}]},reportState:{lastPositionReportAt:now-1000}};
const map=(d=data,p=profile,at=now)=>Object.fromEntries(profileStatuses(d,p,at).map(s=>[s.key,s]));
test('compact profile statuses show dated reporting, GPS, mobile, home Wi-Fi, battery and charging',()=>{
 const s=map();for(const name of ['active','gps','mobile','wifi','battery'])assert.equal(s[name].tone,'good',name);
 assert.equal(s.charging.tone,'bad');assert.match(s.charging.detail,/ikke/);assert.equal(s.sleep.tone,'unknown');
 assert.match(s.active.detail,/GPS/);
});
test('sleep evidence, weak signals and charging use independent indicators',()=>{
 const s=map({...data,restSamples:[],reportState:{lastSleepAt:now-500},telemetry:{...data.telemetry,charging:true,rssi:0,satellites:0,battery:0,wifiAccessPoints:[{mac:'28:BD:89:05:5C:10',rssi:-85}]}});
 assert.equal(s.sleep.tone,'unknown');assert.equal(s.active.tone,'unknown');assert.equal(s.charging.tone,'good');
 assert.equal(s.battery.tone,'good','charging takes precedence over the low level color');for(const name of ['gps','mobile','wifi'])assert.equal(s[name].tone,'bad',name);
});
test('expired, missing, demo and other-profile data never leave green indicators behind',()=>{
 for(const [d,p] of [[null,profile],[data,{}],[{...data,source:'demo'},profile],[{...data,device:{identifier:'another',status:'online'}},profile]])assert.ok(Object.values(map(d,p)).every(s=>s.tone==='unknown'));
 const old=map(data,profile,now+3600000);assert.ok(Object.values(old).every(s=>s.tone==='unknown'));
 const off=map({...data,device:{...data.device,status:'offline'}});assert.equal(off.active.tone,'bad');assert.equal(off.battery.tone,'unknown');assert.equal(off.wifi.tone,'unknown');
});
test('GPS uncertainty and query replies do not imply accurate GPS or an awake animal',()=>{
 const s=map({...data,gpsUncertain:true,reportState:{lastSleepAt:now-10000,lastQueryReportAt:now-500}});
 assert.equal(s.sleep.tone,'unknown');assert.equal(s.active.tone,'unknown');assert.equal(s.gps.tone,'bad');
});

test('the moon shows estimated GPS rest and the pulse no longer treats reporting as movement',()=>{
 const quiet=Array.from({length:10},(_,i)=>({timestamp:now-(18-i*2)*60000,lat:56.5,lon:8.3,valid:true,charging:false,speedKph:0,satellites:15}));
 const s=map({...data,restSamples:quiet});assert.equal(s.sleep.tone,'good');assert.equal(s.active.tone,'unknown');assert.match(s.sleep.detail,/ikke målt søvn/);
 assert.equal(map({...data,restSamples:quiet},profile,now+6*60000).sleep.tone,'unknown');
});
test('profile icons have accessible descriptions and are cleared on profile removal',()=>{
 const doc={createElement(){return {dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;}};}},root={ownerDocument:doc,replaceChildren(...items){this.children=items;}};
 renderProfileStatus(root,data,profile,now);assert.equal(root.hidden,false);assert.equal(root.children.length,7);
 for(const child of root.children){assert.equal(child.type,'button');assert.equal(child.attrs['aria-haspopup'],'dialog');assert.ok(child.attrs['aria-label'].includes(':'));assert.match(child.innerHTML,/<svg/);}
 renderProfileStatus(root,null,null,now);assert.equal(root.hidden,true);assert.ok(root.children.every(c=>c.dataset.tone==='unknown'));
});

test('charging animation retains its SVG across age ticks and stops for full, stale, offline or other-profile data',()=>{
 const doc={createElement(){return {dataset:{},attrs:{},writes:0,setAttribute(k,v){this.attrs[k]=v;},set innerHTML(v){this.markup=v;this.writes++;},get innerHTML(){return this.markup;}};}},root={ownerDocument:doc,replaceChildren(...items){this.children=items;}};
 const charging={...data,telemetry:{...data.telemetry,charging:true,battery:10}};
 renderProfileStatus(root,charging,profile,now);const battery=root.children[6];
 assert.equal(battery.dataset.charging,'true');assert.equal(battery.dataset.tone,'good');assert.equal((battery.innerHTML.match(/class="battery-charge-step /g)||[]).length,3);assert.match(battery.attrs['aria-label'],/10 %.*Oplader/);
 renderProfileStatus(root,charging,profile,now+1000);assert.equal(root.children[6],battery);assert.equal(battery.writes,1,'one-second clock must not restart the animation');
 renderProfileStatus(root,{...charging,telemetry:{...charging.telemetry,battery:100}},profile,now);assert.ok(!battery.innerHTML.includes('battery-charge-step'));assert.match(battery.attrs['aria-label'],/100 %/);
 for(const [d,p,t] of [[charging,profile,now+360000],[{...charging,device:{...data.device,status:'offline'}},profile,now],[charging,{...profile,trackerId:'another'},now],[{...charging,telemetry:{...charging.telemetry,charging:false}},profile,now]]){
  renderProfileStatus(root,d,p,t);assert.equal(battery.dataset.charging,'false');assert.ok(!battery.innerHTML.includes('battery-charge-step'));
 }
});


test('icon activation opens an explanation, updates the reading and closes on profile switch',()=>{
 const doc={createElement(tag){return {tag,children:[],dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;},append(...nodes){this.children.push(...nodes);},addEventListener(name,fn){this[name]=fn;},showModal(){this.open=true;},close(){this.open=false;}};}};doc.body=doc.createElement('body');
 const help=createProfileStatusHelp(doc),root=doc.createElement('span');root.ownerDocument=doc;root.replaceChildren=(...nodes)=>root.children=nodes;
 const p={...profile,id:'loui',name:'Loui'};renderProfileStatus(root,data,p,now,help.show);
 root.children[6].onclick();const dialog=doc.body.children[0];assert.equal(dialog.open,true);assert.match(dialog.children[0].children[0].textContent,/Loui.*Batteri/);assert.match(dialog.children[2].textContent,/Animationen viser opladning/);
 help.update({...data,telemetry:{...data.telemetry,charging:true}},p);assert.equal(dialog.children[1].textContent,'Aktuelt: 80 % · Oplader');
 help.update(data,{...p,id:'another',name:'Hund'});assert.equal(dialog.open,false);
 root.children[0].onclick();assert.equal(dialog.open,true);assert.match(dialog.children[2].textContent,/ikke målt søvn/);
 dialog.children[0].children[1].onclick();assert.equal(dialog.open,false);
});

test('dated home Wi-Fi retains measured strength and age without claiming fresh coverage',()=>{
 const at=now+3*60000,s=map(data,profile,at).wifi;
 assert.equal(s.tone,'stale');assert.equal(s.level,2);assert.equal(s.ageLabel,'3 min.');assert.match(s.detail,/-60 dBm.*3 min.*afventer ny scanning/);
 const doc={createElement(){return {dataset:{},setAttribute(){}};}},root={ownerDocument:doc,replaceChildren(...nodes){this.children=nodes;}};
 renderProfileStatus(root,data,profile,at);assert.match(root.children[5].innerHTML,/profile-status-age.*3 min\./);
 assert.equal(map(data,profile,now+3600000).wifi.tone,'unknown');
 assert.equal(map({...data,device:{...data.device,status:'offline'}},profile,at).wifi.tone,'unknown');
 const foreign={...data,telemetry:{...data.telemetry,wifiMeasuredAt:at,wifiAccessPoints:[{mac:'28:BD:89:05:5C:47',rssi:-40}]}};
 const absent=map(foreign,profile,at).wifi;assert.equal(absent.tone,'bad');assert.equal(absent.level,0);
});

test('tracker activity follows ignition without GPS and dates unknown, old or charging status',()=>{
 const sample=(ignition,at=now-1000,charging=false)=>({timestamp:at,valid:false,radio:{at,ignition,charging}});
 const d=(samples)=>({...data,position:null,restSamples:samples,telemetry:{...data.telemetry,satellites:0}});
 assert.equal(map(d([sample(true)])).ignition.tone,'good');assert.equal(map(d([sample(false)])).ignition.tone,'calm');
 assert.match(map(d([sample(false)])).ignition.detail,/ignitionOff.*1 sek/);
 const stale=map(d([sample(true,now-6*60000)])).ignition;assert.equal(stale.tone,'stale');assert.equal(stale.ageLabel,'6 min.');
 for(const row of [d([]),d([sample(true,now-3600000)]),d([sample(true,now+1000)]),d([sample(true,now-1000,true)]),d([sample(true),sample(false)])])assert.equal(map(row).ignition.tone,'unknown');
 assert.equal(map({...d([sample(true)]),device:{...data.device,status:'offline'}}).ignition.tone,'unknown');
 const doc={createElement(){return {dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;}};}},root={ownerDocument:doc,replaceChildren(...nodes){this.children=nodes;}};
 renderProfileStatus(root,d([sample(false)]),profile,now);assert.match(root.children[1].attrs['aria-label'],/Trackeraktivitet.*Ro.*ignitionOff/);assert.match(root.children[1].innerHTML,/M9 8v8/);
 renderProfileStatus(root,d([sample(true)]),profile,now);assert.match(root.children[1].innerHTML,/M10 7.5 16 12l-6 4.5Z/);
 assert.match(root.children[0].attrs['aria-label'],/Hvile/);assert.match(root.children[2].attrs['aria-label'],/Bevægelse/);assert.match(root.children[3].attrs['aria-label'],/GPS/);
});

test('fresh ignitionOn overrides quiet GPS and sleep reports without lighting the GPS pulse',()=>{
 const quiet=Array.from({length:10},(_,i)=>({timestamp:now-(18-i*2)*60000,lat:56.5,lon:8.3,valid:true,charging:false,speedKph:0,satellites:15}));
 quiet.push({timestamp:now-500,valid:false,radio:{at:now-500,ignition:true,charging:false}});
 const d={...data,restSamples:quiet,reportState:{lastSleepAt:now-100}};
 const s=map(d);assert.equal(s.ignition.tone,'good');assert.equal(s.sleep.tone,'unknown');assert.equal(s.active.tone,'unknown');assert.match(s.sleep.detail,/ignitionOn/);
 assert.equal(map(d,profile,now+6*60000).sleep.tone,'unknown','a stale On does not turn back into resting');
});

test('estimated indoor rest and raw ignitionOn do not show contradictory green play',()=>{
 const samples=Array.from({length:9},(_,i)=>{const at=now-(16-i*2)*60000;return {timestamp:at,valid:false,satellites:0,charging:false,speedKph:0,radio:{at,gpsUnavailable:true,ignition:true,charging:false,wifi:[{mac:'28:BD:89:05:5C:10',rssi:-68}]}};});
 const s=map({...data,restSamples:samples,gpsUncertain:true,telemetry:{...data.telemetry,satellites:0}});
 assert.equal(s.sleep.tone,'good');assert.equal(s.ignition.tone,'unknown');assert.match(s.ignition.detail,/ikke som bevægelse/);
});

test('a retained fresh fix never makes the satellite icon green when the current satellite count is unknown',()=>{
 for(const satellites of [null,undefined,-1,256]){
  const s=map({...data,telemetry:{...data.telemetry,satellites}});assert.equal(s.gps.tone,'unknown',String(satellites));assert.match(s.gps.detail,/ingen frisk måling/);
 }
 assert.equal(map({...data,telemetry:{...data.telemetry,satellites:0}}).gps.tone,'bad');
 assert.equal(map({...data,telemetry:{...data.telemetry,satellites:12}}).gps.tone,'good');
});

test('a short report cannot prolong charging animation beyond the power measurement age',()=>{
 const charging={...data,telemetry:{...data.telemetry,receivedAt:now,charging:true,chargingMeasuredAt:now-4*60000}};
 assert.equal(map(charging).battery.charging,true);
 const stale={...charging,telemetry:{...charging.telemetry,chargingMeasuredAt:now-10*60000}};
 assert.equal(map(stale).battery.charging,false);assert.equal(map(stale).charging.tone,'unknown');
});
