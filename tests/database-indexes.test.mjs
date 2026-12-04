import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {ensureRest,archiveRestReports} from '../apps/api/rest-store.js';
import {ensureRestSessions} from '../apps/api/rest-session-store.js';
import {ensureArchive} from '../apps/api/archive.js';
import {ensureHandoffs,pruneHandoffs} from '../apps/api/handoffs.js';

function fixture(){
 const raw=new DatabaseSync(':memory:');
 const db={prepare(sql){const stmt=raw.prepare(sql);let args=[];return {
  bind(...values){args=values;return this;},
  async run(){return stmt.run(...args);},
  async first(){return stmt.get(...args)||null;},
  async all(){return {results:stmt.all(...args)};}
 };}};
 const plan=(sql,...args)=>raw.prepare('EXPLAIN QUERY PLAN '+sql).all(...args).map(r=>r.detail).join('\n');
 return {raw,db,plan};
}

test('existing report history upgrades to bounded retention; keeps owner, tracker and 90-day boundaries',async()=>{
 const {raw,db,plan}=fixture();
 try{
  // Use the pre-upgrade schema and populate it before running the migration.
  raw.exec('CREATE TABLE pejlo_rest_reports(identifier TEXT NOT NULL,source TEXT NOT NULL,owner_uid TEXT NOT NULL,profile_id TEXT NOT NULL,at INTEGER NOT NULL,kind TEXT NOT NULL,charging INTEGER,motion INTEGER,PRIMARY KEY(identifier,source,owner_uid,profile_id,at,kind))');
  const now=100*86400000,cutoff=now-90*86400000;
  const insert=raw.prepare('INSERT INTO pejlo_rest_reports VALUES(?,?,?,?,?,?,0,NULL)');
  raw.exec('BEGIN');
  for(let i=0;i<20000;i++)insert.run('tracker','source','owner','cat',cutoff+i,'heartbeat');
  for(const [id,owner,source] of [['tracker','owner','old-source'],['tracker','other','source'],['other','owner','source']])insert.run(id,source,owner,'cat',cutoff-1,'heartbeat');
  raw.exec('COMMIT');
  const cleanup='DELETE FROM pejlo_rest_reports WHERE identifier=? AND owner_uid=? AND at<?';
  const before=plan(cleanup,'tracker','owner',cutoff);
  assert.doesNotMatch(before,/at<\?/,'original index cannot seek the retention date');
  await ensureRest(db);
  assert.match(plan(cleanup,'tracker','owner',cutoff),/pejlo_rest_reports_retention .*identifier=\? AND owner_uid=\? AND at<\?/);
  raw.exec('CREATE TABLE trackers(identifier TEXT PRIMARY KEY,owner_uid TEXT); CREATE TABLE pejlo_profiles(identifier TEXT PRIMARY KEY,owner_uid TEXT,profile TEXT)');
  raw.prepare('INSERT INTO trackers VALUES(?,?)').run('tracker','owner');
  raw.prepare('INSERT INTO pejlo_profiles VALUES(?,?,?)').run('tracker','owner',JSON.stringify({id:'cat',type:'cat'}));
  await archiveRestReports({DB:db},'tracker',[{at:now,kind:'heartbeat',charging:null}],now);
  assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM pejlo_rest_reports WHERE identifier=? AND owner_uid=? AND at<?').get('tracker','owner',cutoff).n,0);
  assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM pejlo_rest_reports WHERE at=?').get(cutoff).n,1,'exact cutoff is retained');
  assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM pejlo_rest_reports WHERE at<?').get(cutoff).n,2,'other owner/tracker are untouched');
  assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM pejlo_rest_reports').get().n,20003);
 }finally{raw.close();}
});

test('rest history, latest schedule and wear queries use ordered scope indexes',async()=>{
 const {raw,db,plan}=fixture();
 try{
  await ensureRest(db);await ensureRestSessions(db);
  const scope='identifier=? AND owner_uid=? AND profile_id=? AND source=?';
  for(const [sql,args,index] of [
   ['SELECT * FROM pejlo_rest_sessions WHERE '+scope+' ORDER BY started_at DESC LIMIT 20',['tracker','owner','cat','source'],'pejlo_rest_sessions_history'],
   ['SELECT started_at,ended_at,origin,confirmed_until FROM pejlo_rest_sessions WHERE '+scope+' AND started_at<? AND (ended_at IS NULL OR ended_at>?) ORDER BY started_at LIMIT 5001',['tracker','owner','cat','source',100,0],'pejlo_rest_sessions_history'],
   ['SELECT occurrence,at,result FROM pejlo_rest_schedule_runs WHERE '+scope+' ORDER BY at DESC LIMIT 1',['tracker','owner','cat','source'],'pejlo_rest_schedule_latest'],
   ['SELECT at,worn FROM pejlo_rest_wear WHERE identifier=? AND owner_uid=? AND profile_id=? AND at<=? ORDER BY at,revision',['tracker','owner','cat',100],'pejlo_rest_wear_time']
  ]){
   const detail=plan(sql,...args);assert.ok(detail.includes(index),detail);assert.doesNotMatch(detail,/SCAN |TEMP B-TREE/);
  }
  assert.match(plan('SELECT * FROM pejlo_rest_sessions WHERE '+scope+' AND ended_at IS NULL','tracker','owner','cat','source'),/pejlo_rest_one_active/,'active-session index is preserved');
 }finally{raw.close();}
});

test('minute-job retention seeks dates and preserves current alarms/handoffs',async()=>{
 const {raw,db,plan}=fixture();
 try{
  await ensureArchive(db);await ensureHandoffs(db);
  assert.match(plan('DELETE FROM pejlo_alarm_history WHERE created_at<?',100),/pejlo_alarm_history_retention .*created_at<\?/);
  assert.match(plan('DELETE FROM pejlo_handoffs WHERE started_at<?',100),/pejlo_handoffs_retention .*started_at<\?/);
  raw.exec("INSERT INTO pejlo_alarm_history VALUES('old','t','u','test','{}',99,NULL,NULL,'pending'),('current','t','u','test','{}',100,NULL,NULL,'pending')");
  raw.prepare('DELETE FROM pejlo_alarm_history WHERE created_at<?').run(100);
  assert.deepEqual(raw.prepare('SELECT id FROM pejlo_alarm_history').all().map(r=>r.id),['current']);
  raw.exec("INSERT INTO pejlo_handoffs VALUES(1,'t','u','u','User',99,200,NULL,NULL),(2,'t','u','u','User',100,200,NULL,NULL)");
  await pruneHandoffs(db,90*86400000+100);
  assert.deepEqual(raw.prepare('SELECT id FROM pejlo_handoffs').all().map(r=>r.id),[2]);
 }finally{raw.close();}
});
