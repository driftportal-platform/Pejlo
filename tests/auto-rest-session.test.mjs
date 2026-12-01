import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {ensureFamily} from '../apps/api/family.js';
import {restSessionAPI,observeRestSession,runRestSessions} from '../apps/api/rest-session.js';
import {registeredRest} from '../apps/api/rest-session-store.js';
import {automaticRest} from '../apps/api/rest-store.js';
import {deleteUserData} from '../apps/api/user-data.js';
import {createRestSession} from '../dist/src/features/rest-session.js';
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
