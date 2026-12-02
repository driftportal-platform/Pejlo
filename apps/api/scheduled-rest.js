import {restSamples} from '../../packages/shared/rest-observation.js';
import {cleanRestSchedule,restScheduleDue} from '../../packages/shared/rest-schedule.js';
import {indoorSignals,indoorRestEvidence,restIgnitionSignals,ignitionStatus,ignitionWake,CONTACT_GAP,INDOOR_HOLD} from '../../packages/shared/indoor-rest.js';
import {cleanAttachment} from '../../packages/shared/attachment.js';
import {animalType} from '../../packages/shared/activity.js';
import {restMovement} from '../../packages/shared/rest-session.js';
const unpack=s=>{try{return JSON.parse(s||'{}');}catch{return {};}};
export async function observeScheduledRest({db,identifier,owner,profile,source,samples,now,online=true,lastContact=null}){
 const args=[identifier,owner,profile.id,source];
 const setting=await db.prepare('SELECT * FROM pejlo_rest_session_settings WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=?').bind(...args).first();
 const schedule=cleanRestSchedule(unpack(setting?.schedule_json)),due=restScheduleDue(schedule,now,setting?.schedule_since||0);
 if(!due)return false;
 const claimed=await db.prepare(`INSERT OR IGNORE INTO pejlo_rest_schedule_runs(identifier,owner_uid,profile_id,source,occurrence,at,result)
 SELECT ?,?,?,?,?,?,'pending' WHERE EXISTS(SELECT 1 FROM pejlo_rest_session_settings WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND revision=? AND schedule_json=?) RETURNING occurrence`).bind(...args,due.key,now,...args,setting.revision,setting.schedule_json).first();
 if(!claimed)return false;
 const radio=indoorSignals([],samples,lastContact,now),status=ignitionStatus(radio,now),indoor=indoorRestEvidence(radio,profile,now,now,online);
 const recent=await db.prepare('SELECT checked_at FROM pejlo_rest_sessions WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND ended_at IS NOT NULL AND checked_at>=? ORDER BY checked_at DESC LIMIT 1').bind(...args,due.at).first();
 let result='started';
 if(recent)result='already_stopped';
 else if(!animalType(profile.type)||cleanAttachment(profile.attachment,identifier,now)?.state!=='worn')result='removed';
 else if(!online||!Number.isFinite(lastContact)||lastContact>now||now-lastContact>CONTACT_GAP)result='offline';
 else if(!status||(status.conflict&&!indoor.fallbackAllowed)||now-status.at>INDOOR_HOLD||typeof status.ignition!=='boolean'||typeof status.charging!=='boolean')result='unknown';
 else if(status.charging)result='charging';
 else if((status.ignition&&!indoor.fallbackAllowed)||restMovement(samples||[],now-900000,profile.type,now,false,setting.distance_metres))result='active';
 if(result==='started'){
  const id=crypto.randomUUID();
  const saved=await db.prepare(`INSERT OR IGNORE INTO pejlo_rest_sessions(id,identifier,owner_uid,profile_id,source,started_at,origin,rest_basis,confirmed_until,last_fix,checked_at,distance_metres,radio_samples)
   SELECT ?,?,?,?,?,?,'scheduled','schedule',?,?,?,?,? WHERE EXISTS(SELECT 1 FROM pejlo_rest_session_settings WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND revision=? AND schedule_json=?) RETURNING id`).bind(id,...args,now,now,now,now,setting.distance_metres,JSON.stringify(radio),...args,setting.revision,setting.schedule_json).first();
  if(!saved)result='already_active';
 }
 await db.prepare('UPDATE pejlo_rest_schedule_runs SET result=? WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND occurrence=?').bind(result,...args,due.key).run();
 return result==='started';
}
export async function updateScheduledRest({db,row,profile,identifier,samples,now,online=true,lastContact=null}){
 const old=unpack(row.radio_samples),radio=indoorSignals(Array.isArray(old)?old:[],samples,lastContact,now),status=ignitionStatus(radio,now),indoor=indoorRestEvidence(radio,profile,now,now,online);
 const previous=unpack(row.samples),current=restSamples([...(Array.isArray(previous)?previous:[]),...(samples||[])],now).filter(p=>p.timestamp>=row.started_at&&p.timestamp>=now-900000).slice(-64);
 const move=restMovement(current,Math.max(row.started_at,row.movement_since||0),profile.type,now,false,row.distance_metres);
 const wake=ignitionWake(restIgnitionSignals(radio,indoor),row.started_at,now),charge=radio.find(r=>r.at>=row.started_at&&r.charging===true);
 let reason='',confirmed=row.confirmed_until;
 if(cleanAttachment(profile.attachment,identifier,now)?.state!=='worn')reason='removed';
 else if(charge)reason='charging';
 else if(wake!==null)reason='ignition_on';
 else if(indoorRestEvidence(Array.isArray(old)?old:[],profile,row.started_at,now,online).fallbackAllowed&&indoor.reason==='wifi_lost')reason='wifi_lost';
 else if(move)reason='movement';
 else if(!online||!Number.isFinite(lastContact)||lastContact>now||now-lastContact>CONTACT_GAP||!status||(status.conflict&&!indoor.fallbackAllowed)||(status.ignition!==false&&!indoor.fallbackAllowed)||status.charging!==false||now-status.at>INDOOR_HOLD)reason='data_gap';
 if(!reason)confirmed=Math.max(confirmed,lastContact);
 else if(charge)confirmed=Math.min(confirmed,charge.at);
 else if(wake!==null)confirmed=Math.min(confirmed,wake);
 else if(move)confirmed=Math.min(confirmed,move.at);
 await db.prepare('UPDATE pejlo_rest_sessions SET confirmed_until=?,last_fix=?,checked_at=?,radio_samples=?,samples=?,ended_at=?,reason=? WHERE id=? AND ended_at IS NULL AND confirmed_until=?').bind(confirmed,confirmed,now,JSON.stringify(radio),JSON.stringify(current),reason?Math.max(row.started_at,confirmed):null,reason,row.id,row.confirmed_until).run();
}
