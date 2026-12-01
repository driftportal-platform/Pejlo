import {quietGps,restSamples,QUIET_GAP} from '../../packages/shared/rest-observation.js';
import {restMovement,restStopDistance} from '../../packages/shared/rest-session.js';
import {cleanAttachment} from '../../packages/shared/attachment.js';
import {animalType} from '../../packages/shared/activity.js';

// Only evidence collected after activation can start a session. No device
// commands, Wi-Fi display coordinates or heartbeats are used as GPS evidence.
const quietRows=(rows,now)=>restSamples(rows,now).map(p=>Number.isInteger(p.satellites)&&p.satellites>=6?p:{timestamp:p.timestamp,valid:false});
const unpack=value=>{try{return JSON.parse(value||'[]');}catch{return [];}};
export async function observeAutomaticRest({db,identifier,owner,profile,source,samples,now,online=true}){
 const args=[identifier,owner,profile.id,source];
 const setting=await db.prepare('SELECT auto_enabled FROM pejlo_rest_session_settings WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=?').bind(...args).first();
 const worn=animalType(profile.type)&&cleanAttachment(profile.attachment,identifier,now)?.state==='worn';
 await db.prepare('INSERT OR IGNORE INTO pejlo_rest_auto_state(identifier,owner_uid,profile_id,source,since_at,checked_at) VALUES(?,?,?,?,?,?)').bind(...args,now,now).run();
 const state=await db.prepare('SELECT * FROM pejlo_rest_auto_state WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=?').bind(...args).first();
 if(!worn||!online||setting?.auto_enabled===0){
  await db.prepare("UPDATE pejlo_rest_auto_state SET since_at=?,checked_at=?,samples='[]' WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=?").bind(now,now,...args).run();return;
 }
 const recent=await db.prepare('SELECT ended_at,checked_at FROM pejlo_rest_sessions WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? ORDER BY started_at DESC LIMIT 1').bind(...args).first();
 const since=Math.max(state.since_at,profile.attachment.since,recent?.ended_at||0,recent?.checked_at||0);
 const combined=restSamples([...unpack(state.samples),...(samples||[])],now).filter(p=>p.timestamp>=since&&p.timestamp>=now-30*60000).slice(-64);
 await db.prepare('UPDATE pejlo_rest_auto_state SET checked_at=?,samples=? WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND samples=? AND since_at=?').bind(now,JSON.stringify(combined),...args,state.samples,state.since_at).run();
 const quiet=quietGps(quietRows(combined,now),now).at(-1),last=combined.at(-1);
 if(!quiet||quiet[1]!==last?.timestamp||now-quiet[1]>QUIET_GAP)return;
 // Recheck the setting and activation boundary atomically when inserting.
 await db.prepare(`INSERT OR IGNORE INTO pejlo_rest_sessions(id,identifier,owner_uid,profile_id,source,started_at,actor_uid,distance_metres,origin,confirmed_until,last_fix,checked_at,samples)
 SELECT ?,?,?,?,?,?,NULL,COALESCE((SELECT distance_metres FROM pejlo_rest_session_settings WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=?),40),'auto',?,?,?,?
 WHERE COALESCE((SELECT auto_enabled FROM pejlo_rest_session_settings WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=?),1)=1
 AND NOT EXISTS(SELECT 1 FROM pejlo_rest_sessions WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND ended_at IS NOT NULL AND checked_at>?)
 AND EXISTS(SELECT 1 FROM pejlo_rest_auto_state WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND since_at=?)`).bind(crypto.randomUUID(),...args,quiet[0],...args,quiet[1],quiet[1],now,JSON.stringify(combined),...args,...args,quiet[0],...args,state.since_at).run();
}

export async function updateAutomaticRest({db,row,profile,identifier,samples,now}){
 const current=restSamples([...unpack(row.samples),...(samples||[])],now).filter(p=>p.timestamp>=row.started_at&&p.timestamp>=now-30*60000).slice(-64);
 const attachment=cleanAttachment(profile.attachment,identifier,now),last=current.at(-1);
 const move=restMovement(current,Math.max(row.started_at,row.movement_since||0),profile.type,now,false,restStopDistance(row.distance_metres));
 const quiet=quietGps(quietRows(current,now),now).at(-1);
 let confirmed=row.confirmed_until,reason='',end=null;
 if(quiet&&quiet[1]===last?.timestamp&&quiet[0]<=confirmed&&now-quiet[1]<=QUIET_GAP)confirmed=Math.max(confirmed,quiet[1]);
 if(!animalType(profile.type)||attachment?.state!=='worn'){reason='removed';end=Math.min(confirmed,attachment?.since??now);}
 else if(current.some(p=>p.charging===true&&p.timestamp>=row.confirmed_until)){reason='charging';end=confirmed;}
 else if(move){reason='movement';end=Math.min(move.at,confirmed);}
 else if(now-confirmed>QUIET_GAP){reason='data_gap';end=confirmed;}
 await db.prepare('UPDATE pejlo_rest_sessions SET confirmed_until=?,last_fix=?,checked_at=?,samples=?,ended_at=?,reason=? WHERE id=? AND ended_at IS NULL AND confirmed_until=? AND distance_metres=? AND movement_since=?').bind(confirmed,last?.timestamp??null,now,end===null?JSON.stringify(current):'[]',end===null?null:Math.max(row.started_at,end),reason,row.id,row.confirmed_until,row.distance_metres,row.movement_since).run();
}
