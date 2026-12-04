import {once} from './schema.js';
export const ensureRestSessions=db=>once(db,'rest-sessions',async()=>{
 await db.prepare(`CREATE TABLE IF NOT EXISTS pejlo_rest_sessions(id TEXT PRIMARY KEY,identifier TEXT NOT NULL,owner_uid TEXT NOT NULL,profile_id TEXT NOT NULL,source TEXT NOT NULL,started_at INTEGER NOT NULL,ended_at INTEGER,reason TEXT NOT NULL DEFAULT '',actor_uid TEXT,checked_at INTEGER NOT NULL DEFAULT 0,last_fix INTEGER,samples TEXT NOT NULL DEFAULT '[]')`).run();
 await db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS pejlo_rest_one_active ON pejlo_rest_sessions(identifier,owner_uid,profile_id,source) WHERE ended_at IS NULL').run();
 await db.prepare('CREATE INDEX IF NOT EXISTS pejlo_rest_sessions_history ON pejlo_rest_sessions(identifier,owner_uid,profile_id,source,started_at)').run();
 for(const [column,initial] of [['reviewed_until',0],['history_checked_at',0],['distance_metres',40],['movement_since',0]])try{await db.prepare('ALTER TABLE pejlo_rest_sessions ADD COLUMN '+column+' INTEGER NOT NULL DEFAULT '+initial).run();}catch(e){if(!/duplicate column/i.test(String(e.message)))throw e;}
 await db.prepare('CREATE TABLE IF NOT EXISTS pejlo_rest_session_settings(identifier TEXT NOT NULL,owner_uid TEXT NOT NULL,profile_id TEXT NOT NULL,source TEXT NOT NULL,distance_metres INTEGER NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(identifier,owner_uid,profile_id,source))').run();
 for(const [column,definition] of [['origin',"TEXT NOT NULL DEFAULT 'manual'"],['confirmed_until','INTEGER NOT NULL DEFAULT 0'],['rest_basis',"TEXT NOT NULL DEFAULT 'gps'"],['radio_samples',"TEXT NOT NULL DEFAULT '[]'"]])try{await db.prepare('ALTER TABLE pejlo_rest_sessions ADD COLUMN '+column+' '+definition).run();}catch(e){if(!/duplicate column/i.test(String(e.message)))throw e;}
 try{await db.prepare('ALTER TABLE pejlo_rest_session_settings ADD COLUMN auto_enabled INTEGER NOT NULL DEFAULT 1').run();}catch(e){if(!/duplicate column/i.test(String(e.message)))throw e;}
 for(const [column,definition] of [['schedule_json',"TEXT NOT NULL DEFAULT '{}'"],['schedule_since','INTEGER NOT NULL DEFAULT 0']])try{await db.prepare('ALTER TABLE pejlo_rest_session_settings ADD COLUMN '+column+' '+definition).run();}catch(e){if(!/duplicate column/i.test(String(e.message)))throw e;}
 await db.prepare('CREATE TABLE IF NOT EXISTS pejlo_rest_schedule_runs(identifier TEXT NOT NULL,owner_uid TEXT NOT NULL,profile_id TEXT NOT NULL,source TEXT NOT NULL,occurrence TEXT NOT NULL,at INTEGER NOT NULL,result TEXT NOT NULL,PRIMARY KEY(identifier,owner_uid,profile_id,source,occurrence))').run();
 await db.prepare('CREATE INDEX IF NOT EXISTS pejlo_rest_schedule_latest ON pejlo_rest_schedule_runs(identifier,owner_uid,profile_id,source,at)').run();
 await db.prepare(`CREATE TABLE IF NOT EXISTS pejlo_rest_auto_state(identifier TEXT NOT NULL,owner_uid TEXT NOT NULL,profile_id TEXT NOT NULL,source TEXT NOT NULL,since_at INTEGER NOT NULL,checked_at INTEGER NOT NULL,samples TEXT NOT NULL DEFAULT '[]',PRIMARY KEY(identifier,owner_uid,profile_id,source))`).run();
 for(const [column,definition] of [['radio_samples',"TEXT NOT NULL DEFAULT '[]'"]])try{await db.prepare('ALTER TABLE pejlo_rest_auto_state ADD COLUMN '+column+' '+definition).run();}catch(e){if(!/duplicate column/i.test(String(e.message)))throw e;}

});
export async function registeredRest(db,owner,profile,source,from,to,now,manualOnly=false){
 if(!profile)return [];
 await ensureRestSessions(db);
 const rows=await db.prepare('SELECT started_at,ended_at,origin,confirmed_until FROM pejlo_rest_sessions WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND started_at<? AND (ended_at IS NULL OR ended_at>?) ORDER BY started_at LIMIT 5001').bind(profile.trackerId,owner,profile.id,source||'environment',to,from).all();
 if(rows.results.length>5000)throw Error('Vælg en kortere hvileperiode.');
 return rows.results.filter(r=>!manualOnly||r.origin==='manual').map(r=>[Math.max(from,r.started_at),Math.min(to,r.origin!=='manual'?Math.min(r.ended_at??now,r.confirmed_until):r.ended_at??now)]).filter(([a,b])=>b>a);
}
