import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {cleanRestSchedule,restScheduleDue,validRestSchedule} from '../packages/shared/rest-schedule.js';
import {ensureFamily} from '../apps/api/family.js';
import {restSessionAPI,observeRestSession,runRestSessions} from '../apps/api/rest-session.js';
import {registeredRest} from '../apps/api/rest-session-store.js';
import {deleteUserData} from '../apps/api/user-data.js';
import {createRestSchedule} from '../dist/src/features/rest-schedule.js';
const now=Date.parse('2026-12-01T21:00:00Z'),identifier='080608317309',source='schedule-test';
const plan=(day=1,time='22:00')=>({enabled:true,days:cleanRestSchedule().days.map(r=>({...r,enabled:r.day===day,time}))});
async function fixture(){
 const raw=new DatabaseSync(':memory:');raw.exec('CREATE TABLE trackers(identifier TEXT PRIMARY KEY,owner_uid TEXT)');
 const db={prepare(sql){const stmt=raw.prepare(sql);let args=[];return {bind(...v){args=v;return this;},async first(){return stmt.get(...args)||null;},async all(){return {results:stmt.all(...args)};},async run(){return stmt.run(...args);}};}};
 await ensureFamily(db);raw.prepare('INSERT INTO trackers VALUES(?,?)').run(identifier,'owner');
 const profile={id:'loui',type:'cat',name:'Loui',trackerId:identifier,attachment:{state:'worn',trackerId:identifier,since:now-86400000}};
 raw.prepare('INSERT INTO pejlo_profiles VALUES(?,?,?,1)').run(identifier,'owner',JSON.stringify(profile));
 raw.prepare('INSERT INTO pejlo_members VALUES(?,?,?,?)').run(identifier,'viewer','viewer@test.dk','viewer');
 const query={identifier,profileId:'loui',type:'cat'};
 const api=(input=null,at=now,uid='owner',src=source)=>restSessionAPI({db,uid,query,input:input?{...query,...input}:null,now:at,source:src});
 const sample=(at=now,extra={})=>({timestamp:at,valid:false,charging:false,satellites:0,radio:{at,ignition:false,charging:false,...extra}});
 const observe=(samples=[sample()],at=now,extra={})=>observeRestSession({db,identifier,owner:'owner',profile,source,samples,now:at,lastContact:at,...extra});
 const enable=async()=>{await api({action:'schedule-settings',revision:0,schedule:plan()},now-60000);await api({action:'auto-settings',revision:1,autoEnabled:false},now-50000);};
 return {raw,db,profile,api,sample,observe,enable};
}
test('weekly schedules use Danish weekdays and local winter/summer time with a ten-minute window',()=>{
 assert.equal(validRestSchedule(plan()),true);assert.equal(cleanRestSchedule().enabled,false);
 assert.equal(restScheduleDue(plan(),now-1),null);assert.equal(restScheduleDue(plan(),now).key,'2026-12-01T22:00');
 assert.ok(restScheduleDue(plan(),now+9*60000));assert.equal(restScheduleDue(plan(),now+10*60000),null);
 assert.equal(restScheduleDue(plan(),now,now+1),null);assert.equal(restScheduleDue(plan(0),now),null);
 assert.equal(restScheduleDue(plan(1),Date.parse('2026-06-02T20:00:00Z')).key,'2026-06-02T22:00');
 const autumn=plan(6,'02:30');assert.equal(restScheduleDue(autumn,Date.parse('2026-10-25T00:30:00Z')).key,restScheduleDue(autumn,Date.parse('2026-10-25T01:30:00Z')).key);
 assert.equal(restScheduleDue(plan(6,'02:30'),Date.parse('2026-03-29T01:30:00Z')),null);
});
test('schedule settings require edit rights, valid times and current revision and remain source-scoped',async()=>{
 const f=await fixture();
 await assert.rejects(()=>f.api({action:'schedule-settings',revision:0,schedule:plan()},now,'viewer'),{status:403});
 for(const schedule of [{...plan(),days:[]},{...plan(),days:plan().days.map(r=>({...r,time:'24:00'}))},{...plan(),days:plan().days.map(r=>({...r,enabled:false}))}])await assert.rejects(()=>f.api({action:'schedule-settings',revision:0,schedule}),{status:400});
 await f.enable();assert.equal((await f.api()).settings.schedule.enabled,true);assert.equal((await f.api()).settings.autoEnabled,false);
 await assert.rejects(()=>f.api({action:'schedule-settings',revision:1,schedule:plan()}),{status:409});
 assert.equal((await f.api(null,now,'owner','other-source')).settings.schedule.enabled,false);
});
test('planned rest starts once without GPS or Wi-Fi and counts only confirmed contact',async()=>{
 const f=await fixture();await f.enable();await f.observe();
 const a=(await f.api()).active;assert.equal(a.origin,'scheduled');assert.equal(a.basis,'schedule');assert.equal(a.startedAt,now);
 await f.observe([f.sample()],now+5*60000);assert.equal((await f.api()).active.id,a.id);assert.equal((await f.api()).active.confirmedUntil,now+5*60000);
 assert.deepEqual(await registeredRest(f.db,'owner',f.profile,source,now,now+3600000,now+6*60000),[[now,now+5*60000]]);
 assert.deepEqual(await registeredRest(f.db,'owner',f.profile,source,now,now+3600000,now+6*60000,true),[]);
 await f.api({action:'stop',id:a.id},now+6*60000);await f.observe([f.sample(now+7*60000)],now+7*60000);
 assert.equal((await f.api()).active,null);assert.equal(f.raw.prepare('SELECT count(*) n FROM pejlo_rest_schedule_runs').get().n,1);
});
test('blocked planned starts are recorded and never retried later that day',async()=>{
 for(const mode of ['active','charging','offline','unknown','removed']){
  const f=await fixture();await f.enable();if(mode==='removed')f.profile.attachment.state='removed';
  await f.observe(mode==='unknown'?[]:[f.sample(now,{ignition:mode==='active',charging:mode==='charging'})],now,{online:mode!=='offline'});
  assert.equal((await f.api()).active,null,mode);assert.equal((await f.api()).lastSchedule.result,mode);
  f.profile.attachment.state='worn';await f.observe([f.sample(now+60000)],now+60000);assert.equal((await f.api()).active,null,mode);
 }
});
test('planned rest still stops for On, charging, lost contact and removal',async()=>{
 for(const mode of ['ignition_on','charging','data_gap','removed']){
  const f=await fixture();await f.enable();await f.observe();if(mode==='removed')f.profile.attachment.state='removed';
  const at=now+(mode==='data_gap'?7:1)*60000;
  await f.observe(mode==='data_gap'?[]:[f.sample(at,{ignition:mode==='ignition_on',charging:mode==='charging'})],at,{lastContact:mode==='data_gap'?now:at});
  const state=await f.api();assert.equal(state.active,null,mode);assert.equal(state.history[0].reason,mode);
 }
});
test('planned rest respects the existing GPS movement stop distance',async()=>{
 const f=await fixture();await f.enable();await f.observe();
 for(const m of [1,2,3]){
  const at=now+m*60000;await f.observe([{...f.sample(at),valid:true,lat:56.5+m*.0004,lon:8.3,speedKph:3,satellites:15}],at);
 }
 assert.equal((await f.api()).active,null);assert.equal((await f.api()).history[0].reason,'movement');
});
test('saving after the start does not backfill; a manual stop prevents a first late plan check',async()=>{
 const f=await fixture();await f.api({action:'schedule-settings',revision:0,schedule:plan()},now+60000);await f.observe([f.sample(now+120000)],now+120000);assert.equal((await f.api()).active,null);
 const g=await fixture();await g.enable();const id=crypto.randomUUID();await g.api({action:'start',id},now-30000);await g.api({action:'stop',id},now+1000);
 await g.observe([g.sample(now+60000)],now+60000);assert.equal((await g.api()).active,null);assert.equal((await g.api()).lastSchedule.result,'already_stopped');
});
test('existing active rest is preserved at the planned time; plan disabling does not stop manual rest',async()=>{
 const f=await fixture();await f.enable();const id=crypto.randomUUID();await f.api({action:'start',id},now-30000);await f.observe();assert.equal((await f.api()).active.id,id);assert.equal((await f.api()).lastSchedule.result,'already_active');
 await f.api({action:'schedule-settings',revision:2,schedule:{...plan(),enabled:false}},now+60000);assert.equal((await f.api()).active.id,id);
});
test('server cron can start a plan with the app closed and account deletion removes its runs',async()=>{
 const f=await fixture();await f.enable();
 const fetcher=async(url,options)=>{assert.ok(!options.method||options.method==='GET');return Response.json(url.includes('/api/devices?')?[{id:7,uniqueId:identifier,status:'online',positionId:11,lastUpdate:new Date(now).toISOString()}]:[{id:11,deviceId:7,fixTime:new Date(now).toISOString(),deviceTime:new Date(now).toISOString(),serverTime:new Date(now).toISOString(),latitude:0,longitude:0,valid:false,attributes:{ignition:false,charge:false,sat:0}}]);};
 await runRestSessions({DB:f.db,TRACCAR_TOKEN:'x',TRACCAR_SOURCE:source},fetcher,'https://traccar.test',now);
 assert.equal((await f.api()).active.origin,'scheduled');await deleteUserData(f.db,'owner');assert.equal(f.raw.prepare('SELECT count(*) n FROM pejlo_rest_schedule_runs').get().n,0);
});
test('the weekly editor keeps unsaved changes and their original revision across polling',async()=>{
 const element=()=>({children:[],handlers:{},attrs:{},append(...nodes){this.children.push(...nodes);},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,v){this.handlers[k]=v;}}),doc={createElement:element,createTextNode:t=>({textContent:t})};
 const fields=Object.fromEntries(['enabled','days','save','note'].map(k=>[k,element()])),form=element();form.ownerDocument=doc;form.querySelector=s=>fields[s.match(/schedule-(\w+)/)[1]];
 const saved=[],ui=createRestSchedule(form,async(...args)=>saved.push(args));
 ui.update({canEdit:true,settings:{revision:3,schedule:plan()}});assert.equal(fields.days.children.length,7);
 const monday=fields.days.children[0];monday.children[0].children[0].checked=true;monday.children[1].value='21:15';form.handlers.input();
 ui.update({canEdit:true,settings:{revision:4,schedule:plan()}});assert.equal(monday.children[1].value,'21:15');form.onsubmit({preventDefault(){}});
 assert.equal(saved[0][1],3);assert.equal(saved[0][0].days[0].time,'21:15');assert.equal(saved[0][0].days[0].enabled,true);
 ui.clear();ui.update({canEdit:false,settings:{schedule:plan()}});assert.equal(fields.save.disabled,true);assert.equal(monday.children[1].disabled,true);
});
test('a late eligible check starts at its actual time and simultaneous checks create one session',async()=>{
 const f=await fixture();await f.enable();const at=now+9*60000;
 await Promise.all([f.observe([f.sample(at)],at),f.observe([f.sample(at)],at)]);
 const state=await f.api();assert.equal(state.history.length,1);assert.equal(state.active.startedAt,at);assert.equal(state.lastSchedule.result,'started');
});
test('credible GPS motion also skips a scheduled start even when ignition reports Off',async()=>{
 const f=await fixture();await f.enable();
 const samples=[-3,-2,-1,0].map(m=>({...f.sample(now+m*60000),valid:true,lat:56.5+m*.0004,lon:8.3,speedKph:3,satellites:15}));
 await f.observe(samples);assert.equal((await f.api()).active,null);assert.equal((await f.api()).lastSchedule.result,'active');
});
test('a running planned period survives plan/auto disabling but expires without renewed Off evidence',async()=>{
 const f=await fixture();await f.enable();await f.observe();
 await f.api({action:'schedule-settings',revision:2,schedule:{...plan(),enabled:false}},now+60000);
 await f.api({action:'auto-settings',revision:3,autoEnabled:false},now+120000);assert.equal((await f.api()).active.origin,'scheduled');
 for(let m=5;m<=60;m+=5)await f.observe([f.sample()],now+m*60000);
 assert.ok((await f.api()).active);await f.observe([f.sample()],now+61*60000);
 assert.equal((await f.api()).active,null);assert.equal((await f.api()).history[0].reason,'data_gap');
});

test('scheduled indoor rest tolerates On only with fresh strong home scans and missing GPS',async()=>{
 for(const stop of ['charging','foreign','stale']){
  const f=await fixture();f.profile.homeWifi={macs:['28:BD:89:05:5C:10']};await f.enable();
  const extra={ignition:true,gpsUnavailable:true,wifi:[{mac:'28:BD:89:05:5C:10',rssi:-68}]};
  await f.observe([f.sample(now,extra)]);assert.equal((await f.api()).active.origin,'scheduled');
  await f.observe([f.sample(now+2*60000,extra)],now+2*60000);assert.ok((await f.api()).active);
  if(stop==='stale')await f.observe([],now+9*60000);
  else await f.observe([f.sample(now+4*60000,{...extra,...(stop==='charging'?{charging:true}:{wifi:[{mac:'AA:BB:CC:DD:EE:FF',rssi:-60}]})})],now+4*60000);
  assert.equal((await f.api()).active,null,stop);
 }
});
