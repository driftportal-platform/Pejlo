import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {ensureFamily} from '../apps/api/family.js';
import {restSessionAPI,observeRestSession,runRestSessions} from '../apps/api/rest-session.js';
import {registeredRest} from '../apps/api/rest-session-store.js';
import {automaticRest} from '../apps/api/rest-store.js';
import {deleteUserData} from '../apps/api/user-data.js';
import {createRestSession} from '../dist/src/features/rest-session.js';
import {restObservation} from '../apps/api/rest-observation.js';
const start=Date.parse('2026-11-25T10:00:00Z'),identifier='080608317309',source='test';
const fix=(m,extra={})=>({timestamp:start+m*60000,lat:56.5564,lon:8.3298,valid:true,speedKph:0,charging:false,satellites:15,accuracy:null,...extra});
async function fixture(){
 const raw=new DatabaseSync(':memory:');raw.exec('CREATE TABLE trackers(identifier TEXT PRIMARY KEY,owner_uid TEXT)');
 const db={prepare(sql){const s=raw.prepare(sql);let a=[];return {bind(...v){a=v;return this;},async first(){return s.get(...a)||null;},async run(){return s.run(...a);},async all(){return {results:s.all(...a)};}};}};
 await ensureFamily(db);raw.prepare('INSERT INTO trackers VALUES(?,?)').run(identifier,'owner');
 const profile={id:'loui',name:'Loui',type:'cat',trackerId:identifier,attachment:{state:'worn',since:start-60000,trackerId:identifier}};
 raw.prepare('INSERT INTO pejlo_profiles VALUES(?,?,?,1)').run(identifier,'owner',JSON.stringify(profile));
 raw.prepare('INSERT INTO pejlo_members VALUES(?,?,?,?)').run(identifier,'viewer','viewer@test.dk','viewer');
 const query={identifier,profileId:'loui',type:'cat'};
 const api=(input=null,now=start,uid='owner')=>restSessionAPI({db,uid,query,input:input?{...query,...input}:null,source,now});
 const observe=(samples,minute,extra={})=>observeRestSession({db,identifier,owner:'owner',profile,source,samples,now:start+minute*60000,...extra});
 const quiet=async()=>{for(let m=0;m<=16;m+=2)await observe([fix(m)],m);};
 return {raw,db,profile,api,observe,quiet};
}
test('auto start needs 15 minutes of new quiet evidence, retains original time and is idempotent',async()=>{
 const f=await fixture();
 for(let m=0;m<=14;m+=2){await f.observe([fix(m)],m);assert.equal((await f.api()).active,null);}
 await f.observe([fix(16)],16);const a=(await f.api()).active;
 assert.equal(a.origin,'auto');assert.equal(a.startedAt,start);assert.equal(a.confirmedUntil,start+16*60000);
 await f.observe([fix(16)],17);assert.equal((await f.api()).history.length,1);
 await f.observe([fix(18)],18);assert.equal((await f.api()).active.confirmedUntil,start+18*60000);
 const total=await automaticRest(f.db,'owner','profile:loui',f.profile,source,'2026-11-25','2026-11-25',start+19*60000);
 assert.equal(total.restDays[0].estimatedRestMinutes,18);assert.equal(total.restDays[0].registeredRestMinutes,0);
});
test('old history at activation and duplicate frozen fixes do not fabricate an auto session',async()=>{
 const f=await fixture(),rows=Array.from({length:9},(_,i)=>fix(i*2));
 await f.observe(rows,16,{historical:true});assert.equal((await f.api()).active,null);
 for(let m=18;m<=32;m+=2)await f.observe([fix(16)],m);
 assert.equal((await f.api()).active,null);
});
test('charging, unknown charge, weak GPS, moving, gaps, uncertain or approximate positions block auto start',async()=>{
 const variants=[{charging:true},{charging:null},{satellites:3},{satellites:null},{accuracy:80},{valid:false},{approximate:true},{speedKph:2}];
 for(const variant of variants){const f=await fixture();for(let m=0;m<=20;m+=2)await f.observe([fix(m,variant)],m);assert.equal((await f.api()).active,null,JSON.stringify(variant));}
 const f=await fixture();for(const m of [0,2,4,10,12,14,16,18,20,22,24])await f.observe([fix(m)],m);assert.equal((await f.api()).active,null);
 const j=await fixture();for(let m=0;m<=18;m+=2)await j.observe([fix(m,{lat:m===10?56.558:56.5564})],m);assert.equal((await j.api()).active,null);
});
test('offline and removed trackers cannot automatically start resting',async()=>{
 for(const kind of ['offline','removed']){const f=await fixture();if(kind==='removed')f.profile.attachment.state='removed';for(let m=0;m<=20;m+=2)await f.observe([fix(m)],m,{online:kind!=='offline'});assert.equal((await f.api()).active,null);}
});
test('automatic sessions stop at evidence boundary on charging and data loss; manual sessions stay manual',async()=>{
 for(const mode of ['charging','gap']){
  const f=await fixture();await f.quiet();await f.observe(mode==='charging'?[fix(18,{charging:true})]:[],mode==='charging'?18:22);
  const state=await f.api();assert.equal(state.active,null);assert.equal(state.history[0].endedAt,start+16*60000);assert.equal(state.history[0].reason,mode==='charging'?'charging':'data_gap');
  assert.deepEqual(await registeredRest(f.db,'owner',f.profile,source,start,start+3600000,start+3600000),[[start,start+16*60000]]);
 }
 const f=await fixture(),id=crypto.randomUUID();await f.api({action:'start',id});await f.observe([fix(2,{charging:true})],2);assert.equal((await f.api()).active.origin,'manual');await f.api({action:'stop',id},start+180000);assert.equal((await f.api()).active,null);
});
test('manual stop works on auto sessions and requires 15 entirely new minutes before another start',async()=>{
 const f=await fixture();await f.quiet();const id=(await f.api()).active.id;
 await f.api({action:'stop',id},start+17*60000);await f.observe([fix(18)],18);assert.equal((await f.api()).active,null);
 for(let m=20;m<=32;m+=2)await f.observe([fix(m)],m);assert.equal((await f.api()).active,null);
 await f.observe([fix(34)],34);assert.equal((await f.api()).active.startedAt,start+18*60000);
});
test('confirmed movement stops auto rest while a lone GPS jump never counts as more quiet time',async()=>{
 const f=await fixture();await f.quiet();
 await f.observe([fix(18,{speedKph:3,lat:56.5566})],18);
 await f.observe([fix(20,{speedKph:3,lat:56.5571})],20);
 const state=await f.api();assert.equal(state.active,null);assert.equal(state.history[0].reason,'movement');assert.equal(state.history[0].endedAt,start+16*60000);
 const j=await fixture();await j.quiet();await j.observe([fix(18,{lat:56.558})],18);
 assert.equal((await j.api()).active.confirmedUntil,start+16*60000);
 await j.observe([],22);assert.equal((await j.api()).history[0].reason,'data_gap');
});
test('auto settings are revision guarded and scoped; disabling does not stop manual rest',async()=>{
 const f=await fixture();await f.quiet();
 await assert.rejects(()=>f.api({action:'auto-settings',autoEnabled:false,revision:0},start+17*60000,'viewer'),{status:403});
 const off=await f.api({action:'auto-settings',autoEnabled:false,revision:0},start+17*60000);assert.equal(off.active,null);assert.equal(off.settings.autoEnabled,false);
 await assert.rejects(()=>f.api({action:'auto-settings',autoEnabled:true,revision:0}),{status:409});
 for(let m=18;m<=40;m+=2)await f.observe([fix(m)],m);assert.equal((await f.api()).active,null);
 const id=crypto.randomUUID();await f.api({action:'start',id},start+41*60000);await f.api({action:'auto-settings',autoEnabled:true,revision:1},start+42*60000);assert.equal((await f.api()).active.id,id);
 await deleteUserData(f.db,'owner');assert.equal(f.raw.prepare('SELECT count(*) n FROM pejlo_rest_auto_state').get().n,0);
});
test('server cron starts and checks automatic rest while the browser is closed, using GET only',async()=>{
 const f=await fixture();let minute=0;
 const fetcher=async(url,options)=>{assert.ok(!options.method||options.method==='GET');
  if(url.includes('/api/devices?'))return Response.json([{id:7,uniqueId:identifier,status:'online',positionId:11}]);
  assert.ok(url.includes('/api/positions?id='));return Response.json([{id:11,deviceId:7,fixTime:new Date(start+minute*60000).toISOString(),serverTime:new Date(start+minute*60000+1000).toISOString(),valid:true,latitude:56.5564,longitude:8.3298,speed:0,attributes:{charge:false,sat:15}}]);
 };
 for(minute=0;minute<=18;minute+=2)await runRestSessions({DB:f.db,TRACCAR_TOKEN:'x',TRACCAR_SOURCE:source},fetcher,'https://traccar.test',start+minute*60000+1000);
 const state=await f.api();assert.equal(state.active.origin,'auto');assert.equal(state.active.confirmedUntil,start+18*60000);
});
test('UI labels estimated sessions, keeps manual stop, and saves the automatic start preference',async()=>{
 const fields=Object.fromEntries(['toggle','status','log','auto'].map(k=>[k,{children:[],setAttribute(){},replaceChildren(){this.children=[];},append(p){this.children.push(p);}}]));
 const root={ownerDocument:{createElement:()=>({})},querySelector:s=>fields[s.match(/rest-([\w-]+)/)[1]]};
 const profile={id:'loui',type:'cat',name:'Loui',trackerId:identifier,attachment:{state:'worn'}};
 const calls=[],active={id:'auto',origin:'auto',startedAt:Date.now()-20*60000,confirmedUntil:Date.now()-4*60000,endedAt:null};
 let model={active,history:[active],canEdit:true,settings:{revision:0,autoEnabled:true}};
 const request=async(path,input)=>{if(input){calls.push(input);if(input.action==='stop')model={...model,active:null};else model={...model,settings:{revision:1,autoEnabled:input.autoEnabled}};}return model;};
 const ui=createRestSession({root,selected:()=>profile,request,data:()=>null,notice(){}});ui.sync();await new Promise(r=>setImmediate(r));
 assert.equal(fields.toggle.textContent,'Stop hvile');assert.match(fields.status.textContent,/Estimeret hvile.*0 t 16 min/);assert.match(fields.log.children[0].textContent,/Estimeret hvile/);
 fields.toggle.onclick();await new Promise(r=>setImmediate(r));assert.equal(calls[0].action,'stop');assert.equal(fields.toggle.textContent,'Start hvile');
 fields.auto.checked=false;await fields.auto.onchange();assert.equal(calls[1].action,'auto-settings');assert.equal(calls[1].autoEnabled,false);assert.equal(fields.auto.checked,false);assert.equal(fields.toggle.disabled,false);
});

const mac='28:BD:89:05:5C:47';
const radio=(minute,extra={})=>({timestamp:start+minute*60000,valid:false,satellites:0,charging:false,speedKph:0,radio:{at:start+minute*60000,ignition:false,charging:false,wifi:[{mac,rssi:-66}],...extra}});
const wifiFixture=async()=>{const f=await fixture();f.profile.homeWifi={macs:[mac],samples:[]};f.raw.prepare('UPDATE pejlo_profiles SET profile=?').run(JSON.stringify(f.profile));return f;};
const contact=(minute)=>({lastContact:start+minute*60000});
async function indoorStart(f){await f.observe([radio(0)],0,contact(0));for(const m of [5,10,15])await f.observe([],m,contact(m));}
test('home Wi-Fi plus ignitionOff starts indoor rest without GPS, using heartbeats as contact only',async()=>{
 const f=await wifiFixture();await indoorStart(f);let state=await f.api();assert.equal(state.active.basis,'wifi_ignition');assert.equal(state.active.startedAt,start);assert.equal(state.active.confirmedUntil,start+15*60000);
 await f.observe([],20,contact(20));state=await f.api();assert.equal(state.active.confirmedUntil,start+20*60000);
 const total=await automaticRest(f.db,'owner','profile:loui',f.profile,source,'2026-11-25','2026-11-25',start+21*60000);assert.equal(total.restDays[0].estimatedRestMinutes,20);assert.equal(total.restDays[0].registeredRestMinutes,0);
});
test('a recent pre-activation scan can seed context without backdating rest or renewing scan time',async()=>{
 const f=await wifiFixture();f.profile.attachment.since=start-20*60000;await f.observe([radio(-10)],0,contact(0));
 for(const m of [5,10,15])await f.observe([],m,contact(m));const state=await f.api();assert.equal(state.active.startedAt,start);
 await f.observe([],20,contact(20));assert.equal((await f.api()).active.confirmedUntil,start+20*60000);
 const saved=JSON.parse(f.raw.prepare('SELECT radio_samples FROM pejlo_rest_sessions WHERE ended_at IS NULL').get().radio_samples);assert.equal(saved.find(r=>r.wifi?.length).at,start-10*60000);
});
test('ignitionOn ends indoor rest without waiting for GPS or a new Wi-Fi scan',async()=>{
 const f=await wifiFixture();await indoorStart(f);await f.observe([radio(16,{ignition:true,wifi:[]})],16,contact(16));const state=await f.api();assert.equal(state.active,null);assert.equal(state.history[0].reason,'ignition_on');
});
test('a later ignitionOff needs a new 15-minute quiet period before restart',async()=>{
 const f=await wifiFixture();await indoorStart(f);await f.observe([radio(16,{ignition:true,wifi:[]})],16,contact(16));await f.observe([radio(17,{wifi:[]})],17,contact(17));
 for(const m of [22,27,31])await f.observe([],m,contact(m));assert.equal((await f.api()).active,null);
 await f.observe([],32,contact(32));assert.equal((await f.api()).active.startedAt,start+17*60000);
});
test('indoor estimates expire at an hour; contact alone cannot renew Wi-Fi or ignition',async()=>{
 const f=await wifiFixture();await indoorStart(f);for(let m=20;m<=60;m+=5)await f.observe([],m,contact(m));assert.ok((await f.api()).active);
 await f.observe([],61,contact(61));const state=await f.api();assert.equal(state.active,null);assert.equal(state.history[0].endedAt,start+60*60000);
});
test('offline, absent contact, charging, foreign or missing home Wi-Fi do not invent indoor rest',async()=>{
 for(const mode of ['offline','missingContact','charging','foreign','missingConfig','unknownIgnition']){
  const f=await wifiFixture();if(mode==='missingConfig')f.profile.homeWifi={macs:[]};
  const changes=mode==='charging'?{charging:true}:mode==='foreign'?{wifi:[{mac:'28:BD:89:05:5C:48',rssi:-60}]}:mode==='unknownIgnition'?{ignition:null}:{};
  await f.observe([radio(0,changes)],0,contact(0));for(const m of [5,10,15,20])await f.observe([],m,{lastContact:mode==='missingContact'?null:start+m*60000,online:mode!=='offline'});
  assert.equal((await f.api()).active,null,mode);
 }
});
test('charging and losing home Wi-Fi stop indoor estimation; manual stop remains available',async()=>{
 for(const mode of ['charging','foreign','manual','offline']){
  const f=await wifiFixture();await indoorStart(f);const active=(await f.api()).active;
  if(mode==='manual')await f.api({action:'stop',id:active.id},start+16*60000);
  else await f.observe(mode==='offline'?[]:[radio(16,mode==='charging'?{charging:true}:{wifi:[{mac:'28:BD:89:05:5C:48',rssi:-60}]})],16,{...contact(16),online:mode!=='offline'});
  const state=await f.api();assert.equal(state.active,null,mode);assert.equal(state.history[0].reason,{charging:'charging',foreign:'wifi_lost',manual:'manual',offline:'data_gap'}[mode]);
 }
});
test('manual rest stops on a new off/on transition but ignition during charging does not end it',async()=>{
 const f=await wifiFixture();await f.api({action:'start',id:crypto.randomUUID()});await f.observe([radio(1)],1);await f.observe([radio(2,{ignition:true})],2);assert.equal((await f.api()).history[0].reason,'ignition_on');
 const g=await wifiFixture();await g.api({action:'start',id:crypto.randomUUID()});await g.observe([radio(1)],1);await g.observe([radio(2,{ignition:true,charging:true})],2);assert.ok((await g.api()).active);
});
test('realistic zero-GPS Traccar Wi-Fi report retains ignition and original device time separately',()=>{
 const raw={valid:false,latitude:0,longitude:0,fixTime:new Date(start).toISOString(),deviceTime:new Date(start).toISOString(),serverTime:new Date(start+5000).toISOString(),speed:0,attributes:{ignition:false,charge:false,sat:0,approximate:true},network:{wifiAccessPoints:[{macAddress:mac,signalStrength:-66}]}};
 const p=restObservation(raw);assert.equal(p.valid,false);assert.equal(p.radio.ignition,false);assert.equal(p.radio.at,start);assert.deepEqual(p.radio.wifi,[{mac,rssi:-66}]);
 const old=restObservation({...raw,serverTime:new Date(start+600000).toISOString()});assert.equal(old.radio.at,start,'receipt time must not renew old Wi-Fi');
 const ahead=restObservation({...raw,deviceTime:new Date(start+120000).toISOString()});assert.equal(ahead.radio,undefined);
});
test('cron uses incoming contact while GPS stays unavailable; no tracker commands or invented scans',async()=>{
 const f=await wifiFixture();let minute=0;
 const fetcher=async(url,options)=>{assert.ok(!options.method||options.method==='GET');
  if(url.includes('/api/devices?'))return Response.json([{id:7,uniqueId:identifier,status:'online',positionId:11,lastUpdate:new Date(start+minute*60000).toISOString()}]);
  assert.ok(url.includes('/api/positions?id='));return Response.json([{id:11,deviceId:7,fixTime:new Date(start).toISOString(),deviceTime:new Date(start).toISOString(),serverTime:new Date(start).toISOString(),valid:false,latitude:0,longitude:0,speed:0,attributes:{ignition:false,charge:false,sat:0},network:{wifiAccessPoints:[{macAddress:mac,signalStrength:-66}]}}]);
 };
 for(minute=0;minute<=20;minute+=5)await runRestSessions({DB:f.db,TRACCAR_TOKEN:'x',TRACCAR_SOURCE:source},fetcher,'https://traccar.test',start+minute*60000);
 const state=await f.api();assert.equal(state.active.basis,'wifi_ignition');assert.equal(state.active.confirmedUntil,start+20*60000);
 const row=f.raw.prepare('SELECT radio_samples FROM pejlo_rest_sessions WHERE ended_at IS NULL').get();assert.equal(JSON.parse(row.radio_samples).filter(r=>r.wifi?.length).length,1);
});
test('indoor UI names the actual source and keeps Stop hvile enabled with no GPS data',async()=>{
 const fields=Object.fromEntries(['toggle','status','log','auto'].map(k=>[k,{children:[],setAttribute(){},replaceChildren(){this.children=[];},append(p){this.children.push(p);}}]));
 const root={ownerDocument:{createElement:()=>({})},querySelector:s=>fields[s.match(/rest-([\w-]+)/)[1]]};
 const profile={id:'loui',type:'cat',name:'Loui',trackerId:identifier,attachment:{state:'worn'}};
 const active={id:'indoor',origin:'auto',basis:'wifi_ignition',startedAt:Date.now()-20*60000,confirmedUntil:Date.now()-4*60000,endedAt:null};
 const ui=createRestSession({root,selected:()=>profile,request:async()=>({active,history:[active],canEdit:true,settings:{autoEnabled:true}}),data:()=>null,notice(){}});
 ui.sync();await new Promise(r=>setImmediate(r));assert.equal(fields.toggle.textContent,'Stop hvile');assert.equal(fields.toggle.disabled,false);assert.match(fields.status.textContent,/Estimeret indendørs hvile/);assert.match(fields.log.children[0].textContent,/Wi-Fi \+ ignitionOff/);assert.doesNotMatch(fields.status.textContent,/Mangler friske GPS/);
});

test('stationary GPS with ignitionOn cannot start auto rest; Off needs 15 new minutes',async()=>{
 const f=await fixture();
 const gpsRadio=(m,on)=>fix(m,{radio:{at:start+m*60000,ignition:on,charging:false}});
 for(let m=0;m<=20;m+=2)await f.observe([gpsRadio(m,true)],m);
 assert.equal((await f.api()).active,null);
 for(let m=22;m<=36;m+=2)await f.observe([gpsRadio(m,false)],m);
 assert.equal((await f.api()).active,null,'GPS before Off cannot count');
 await f.observe([gpsRadio(38,false)],38);assert.equal((await f.api()).active.startedAt,start+22*60000);
});
test('GPS and manual rest stop on On even without a recorded Off transition',async()=>{
 for(const origin of ['gps','manual']){
  const f=await fixture();if(origin==='gps')await f.quiet();else await f.api({action:'start',id:crypto.randomUUID()});
  await f.observe([fix(18,{radio:{at:start+18*60000,ignition:true,charging:false}})],18);
  const state=await f.api();assert.equal(state.active,null,origin);assert.equal(state.history[0].reason,'ignition_on');
 }
});
test('a single On remains a barrier despite quiet GPS without a later Off',async()=>{
 const f=await fixture();await f.observe([fix(0,{radio:{at:start,ignition:true,charging:false}})],0);
 for(let m=2;m<=40;m+=2)await f.observe([fix(m)],m);
 assert.equal((await f.api()).active,null);
});
test('charging On preserves manual rest; noncharging On after the charger ends it',async()=>{
 const f=await fixture();await f.api({action:'start',id:crypto.randomUUID()});
 await f.observe([fix(1,{charging:true,radio:{at:start+60000,ignition:true,charging:true}})],1);assert.ok((await f.api()).active);
 await f.observe([fix(2,{radio:{at:start+120000,ignition:true,charging:false}})],2);
 assert.equal((await f.api()).active,null);assert.equal((await f.api()).history[0].reason,'ignition_on');
});

test('an ignition stop preserves its On barrier across session boundaries until explicit Off',async()=>{
 for(const origin of ['gps','manual']){
  const f=await fixture();if(origin==='gps')await f.quiet();else await f.api({action:'start',id:crypto.randomUUID()});
  await f.observe([fix(18,{radio:{at:start+18*60000,ignition:true,charging:false}})],18);
  for(let m=20;m<=40;m+=2)await f.observe([fix(m)],m);
  assert.equal((await f.api()).active,null,origin+' must wait for Off');
  for(let m=42;m<=56;m+=2)await f.observe([fix(m,{radio:{at:start+m*60000,ignition:false,charging:false}})],m);
  assert.equal((await f.api()).active,null);
  await f.observe([fix(58,{radio:{at:start+58*60000,ignition:false,charging:false}})],58);
  assert.equal((await f.api()).active.startedAt,start+42*60000);
 }
});

// Regression: Dec 2 indoor reports repeatedly switched ignition with no satellites.
const indoorOn=(m,extra={})=>radio(m,{ignition:true,gpsUnavailable:true,...extra});
async function freshIndoorStart(f){for(let m=0;m<=16;m+=2)await f.observe([indoorOn(m)],m,contact(m));}
test('fresh home scans without GPS start estimated indoor rest despite repeated On',async()=>{
 const f=await wifiFixture();
 for(let m=0;m<=14;m+=2){await f.observe([indoorOn(m)],m,contact(m));assert.equal((await f.api()).active,null);}
 await f.observe([indoorOn(16)],16,contact(16));let state=await f.api();assert.equal(state.active.basis,'wifi_indoor');assert.equal(state.active.startedAt,start);
 await f.observe([indoorOn(18)],18,contact(18));assert.equal((await f.api()).active.confirmedUntil,start+18*60000);
 await f.api({action:'stop',id:state.active.id},start+19*60000);assert.equal((await f.api()).active,null);
});
test('indoor On fallback needs explicit missing GPS, strong configured Wi-Fi and known battery operation',async()=>{
 for(const extra of [{gpsUnavailable:false},{gpsUnavailable:null},{wifi:[]},{wifi:[{mac,rssi:-81}]},{wifi:[{mac:'AA:BB:CC:DD:EE:FF',rssi:-50}]},{charging:true},{charging:null}]){
  const f=await wifiFixture();for(let m=0;m<=20;m+=2)await f.observe([indoorOn(m,extra)],m,contact(m));assert.equal((await f.api()).active,null,JSON.stringify(extra));
 }
});
test('indoor fallback ends on charging, foreign Wi-Fi, usable GPS with On, or stale scans',async()=>{
 for(const mode of ['charging','foreign','gps','stale']){
  const f=await wifiFixture();await freshIndoorStart(f);assert.ok((await f.api()).active);
  const extra=mode==='charging'?{charging:true}:mode==='foreign'?{wifi:[{mac:'AA:BB:CC:DD:EE:FF',rssi:-50}]}:{gpsUnavailable:false};
  if(mode==='stale')for(const m of [20,23])await f.observe([],m,contact(m));else await f.observe([indoorOn(18,extra)],18,contact(18));
  const state=await f.api();assert.equal(state.active,null,mode);
 }
});
test('same-time query On/Off conflicts do not reset an otherwise supported indoor run',async()=>{
 const f=await wifiFixture();for(let m=0;m<=16;m+=2){const on=indoorOn(m);await f.observe(m===8?[on,indoorOn(m,{ignition:false})]:[on],m,contact(m));}
 assert.equal((await f.api()).active.startedAt,start);assert.equal((await f.api()).active.basis,'wifi_indoor');
});
test('manual rest tolerates indoor On, keeps manual stop, and still permits charging',async()=>{
 const f=await wifiFixture(),id=crypto.randomUUID();await f.api({action:'start',id});
 await f.observe([indoorOn(2)],2,contact(2));assert.equal((await f.api()).active.id,id);
 await f.observe([indoorOn(4,{charging:true})],4,contact(4));assert.equal((await f.api()).active.id,id);
 await f.api({action:'stop',id},start+5*60000);assert.equal((await f.api()).active,null);
});
test('actual Traccar observation explicitly carries unavailable GPS into indoor evidence',()=>{
 const raw={fixTime:new Date(start).toISOString(),deviceTime:new Date(start).toISOString(),serverTime:new Date(start+1000).toISOString(),valid:false,latitude:56.55635,longitude:8.32994,speed:0,attributes:{sat:0,ignition:true,charge:false},network:{wifiAccessPoints:[{macAddress:mac,signalStrength:-68}]}};
 const observation=restObservation(raw);assert.equal(observation.radio.gpsUnavailable,true);assert.equal(observation.radio.ignition,true);
});
