import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {runUtcMaintenance,utcDue,utcCommand,utcTracker} from '../apps/api/utc-maintenance.js';
import {deleteUserData} from '../apps/api/user-data.js';

const start=Date.parse('2026-12-05T03:00:00Z'); // 04:00 in Denmark
function fixture(){
 const raw=new DatabaseSync(':memory:');
 raw.exec('CREATE TABLE trackers(identifier TEXT PRIMARY KEY,owner_uid TEXT); CREATE TABLE pejlo_profiles(identifier TEXT PRIMARY KEY,owner_uid TEXT,profile TEXT)');
 raw.prepare('INSERT INTO trackers VALUES(?,?)').run(utcTracker,'owner');
 raw.prepare('INSERT INTO pejlo_profiles VALUES(?,?,?)').run(utcTracker,'owner','{}');
 const db={prepare(sql){const stmt=raw.prepare(sql);let args=[];return {bind(...v){args=v;return this;},async first(){return stmt.get(...args)||null;},async run(){return stmt.run(...args);},async all(){return {results:stmt.all(...args)};}};}};
 const env={DB:db,TRACCAR_TOKEN:'private',TRACCAR_SOURCE:'one',PEJLO_UTC_DEVICES:utcTracker};
 const device={id:7,uniqueId:utcTracker,status:'online',attributes:{'decoder.timezone':'UTC'}};
 const calls=[],sent=[];let status=200,broken=false,types=[{type:'custom'}],beforeSend=null;
 const fetcher=async(url,options={})=>{
  calls.push(url);assert.equal(options.headers.Authorization,'Bearer private');
  assert.equal(options.redirect,'manual');
  if(url.includes('/devices?'))return Response.json([device]);
  if(url.includes('/commands/types')){if(beforeSend)beforeSend();return Response.json(types);}
  if(url.endsWith('/commands/send')){sent.push(JSON.parse(options.body));if(broken)throw Error('timeout');return Response.json({}, {status});}
  throw Error('unexpected path');
 };
 return {raw,db,env,device,calls,sent,tick:(now=start,base='https://gps.example')=>runUtcMaintenance(env,fetcher,base,now),row:()=>raw.prepare('SELECT * FROM pejlo_utc_maintenance').get(),status:v=>status=v,broken:()=>broken=true,types:v=>types=v,beforeSend:fn=>beforeSend=fn};
}

test('daily UTC sends the physically verified single-parameter frame once across overlapping cron runs',async()=>{
 const f=fixture();try{
  await Promise.all([f.tick(),f.tick()]);await f.tick(start+3600000);
  assert.deepEqual(f.sent,[{deviceId:7,type:'custom',textChannel:false,attributes:{data:utcCommand,noQueue:true}}]);
  assert.equal(f.row().result,'sent');assert.equal(f.row().attempted_day,'2026-12-05');
  const b=Buffer.from(utcCommand,'hex').subarray(1,-1);
  assert.equal(b.reduce((a,v)=>a^v,0),0);assert.equal(b.readUInt16BE(2),7);
  assert.equal(b.subarray(4,10).toString('hex'),utcTracker);assert.equal(b.subarray(12,-1).toString('hex'),'010000f1420100');
  const prior=f.calls.length;await f.tick(start+86400000-1);assert.equal(f.calls.length,prior);
  await f.tick(start+86400000);assert.equal(f.sent.length,2);
 }finally{f.raw.close();}
});

test('Danish 04:00, day boundary, daylight saving and 24-hour minimum govern dispatch',()=>{
 assert.equal(utcDue(null,Date.parse('2026-12-05T02:59:59Z')),false);
 assert.equal(utcDue(null,start),true);
 assert.equal(utcDue(null,Date.parse('2026-07-05T01:59:59Z')),false);
 assert.equal(utcDue(null,Date.parse('2026-07-05T02:00:00Z')),true);
 const attempted=Date.parse('2026-03-28T03:00:00Z'),row={attempted_day:'2026-03-28',attempted_at:attempted};
 assert.equal(utcDue(row,Date.parse('2026-03-29T02:00:00Z')),false,'23-hour DST day cannot cause an early second send');
 assert.equal(utcDue(row,Date.parse('2026-03-29T03:00:00Z')),true);
 assert.equal(utcDue({attempted_day:'2026-12-05',attempted_at:start},start+10*3600000),false);
});

test('disabled, unrelated tracker and early morning perform no database or network work',async()=>{
 for(const [ids,now] of [['',start],['123456789012',start],[utcTracker,start-1]]){
  await runUtcMaintenance({DB:{prepare(){throw Error('must not query');}},TRACCAR_TOKEN:'secret',PEJLO_UTC_DEVICES:ids},()=>{throw Error('must not fetch');},'https://gps.example',now);
 }
});

test('offline waits without queueing or consuming the day and retries only after 15 minutes',async()=>{
 const f=fixture();try{
  f.device.status='offline';await f.tick();assert.equal(f.row().result,'offline');assert.equal(f.row().attempted_at,0);
  f.device.status='online';const calls=f.calls.length;await f.tick(start+60000);assert.equal(f.calls.length,calls);
  await f.tick(start+900000);assert.equal(f.sent.length,1);
 }finally{f.raw.close();}
});

test('missing UTC decoder setting and unsupported commands cannot change tracker time',async()=>{
 for(const value of ['Asia/Shanghai',undefined]){
  const f=fixture();try{f.device.attributes['decoder.timezone']=value;await f.tick();assert.equal(f.row().result,'decoder_not_utc');assert.equal(f.sent.length,0);}finally{f.raw.close();}
 }
 const f=fixture();try{f.types([]);await f.tick();assert.equal(f.row().result,'unsupported');assert.equal(f.sent.length,0);}finally{f.raw.close();}
});

test('timeouts, queued, rejected and uncertain responses never cause a second daily attempt',async()=>{
 for(const [status,result] of [[202,'queued_unconfirmed'],[403,'rejected'],[503,'uncertain'],[0,'uncertain']]){
  const f=fixture();try{
   if(status)f.status(status);else f.broken();
   await f.tick();assert.equal(f.row().result,result);
   await f.tick(start+16*60000);await f.tick(start+6*3600000);assert.equal(f.sent.length,1);
  }finally{f.raw.close();}
 }
});

test('owner/profile checks prevent stale ownership from dispatching and account deletion removes state',async()=>{
 for(const mutation of ["DELETE FROM pejlo_profiles","UPDATE pejlo_profiles SET owner_uid='different'","UPDATE trackers SET owner_uid=NULL"]){
  const f=fixture();try{f.raw.exec(mutation);await f.tick();assert.equal(f.sent.length,0);}finally{f.raw.close();}
 }
 const f=fixture();try{
  f.beforeSend(()=>f.raw.exec("UPDATE trackers SET owner_uid='changed'"));await f.tick();assert.equal(f.sent.length,0);
 }finally{f.raw.close();}
 const other=fixture();try{
  await other.tick();await deleteUserData(other.db,'owner');assert.equal(other.row(),undefined);
 }finally{other.raw.close();}
});

test('state is scoped to the active Traccar server and survives worker restarts',async()=>{
 const f=fixture();try{
  await f.tick();await runUtcMaintenance(f.env,async()=>{throw Error('no networking after restart');},'https://gps.example',start+60000);
  assert.equal(f.sent.length,1);await f.tick(start+60000,'https://other.example');assert.equal(f.sent.length,2);
  assert.equal(f.raw.prepare('SELECT COUNT(*) AS n FROM pejlo_utc_maintenance').get().n,2);
 }finally{f.raw.close();}
});
