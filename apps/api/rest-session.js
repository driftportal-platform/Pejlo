import {cleanRestSchedule,validRestSchedule} from '../../packages/shared/rest-schedule.js';
import {observeScheduledRest,updateScheduledRest} from './scheduled-rest.js';
import {indoorSignals,indoorRestEvidence,restIgnitionSignals,ignitionWake} from '../../packages/shared/indoor-rest.js';
import {observeAutomaticRest,updateAutomaticRest} from './auto-rest-session.js';
import {activityAccess} from './activity-access.js';
import {ensureFamily} from './family.js';
import {ensureRestSessions} from './rest-session-store.js';
import {cleanAttachment} from '../../packages/shared/attachment.js';
import {restMovement,REST_STOP_DISTANCES,restStopDistance} from '../../packages/shared/rest-session.js';
import {restSamples} from '../../packages/shared/rest-observation.js';
import {restObservation} from './rest-observation.js';
import {ensureRest} from './rest-store.js';
import {animalType} from '../../packages/shared/activity.js';
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const clean=r=>r?{id:r.id,startedAt:r.started_at,endedAt:r.ended_at,reason:r.reason,checkedAt:r.checked_at,lastFixAt:r.last_fix,distanceMeters:restStopDistance(r.distance_metres),origin:r.origin==='scheduled'?'scheduled':r.origin==='auto'?'auto':'manual',basis:r.rest_basis==='wifi_indoor'?'wifi_indoor':r.rest_basis==='schedule'?'schedule':r.rest_basis==='wifi_ignition'?'wifi_ignition':'gps',confirmedUntil:r.origin!=='manual'?r.confirmed_until:null,conditionsSinceAt:Math.max(r.started_at,r.movement_since||0)}:null;
export async function restSessionAPI({db,uid,query,input,source='environment',now=Date.now()}){
 const v=input||query,{owner,editable,profile}=await activityAccess(db,uid,v,input);
 if(!profile||!v.identifier)fail(400,'Vælg et kæledyr med en tilknyttet tracker.');
 await ensureRestSessions(db);
 const args=[v.identifier,owner,profile.id,source];
 const readSettings=()=>db.prepare('SELECT * FROM pejlo_rest_session_settings WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=?').bind(...args).first();
 if(input){
  if(!editable)fail(403,'Du har kun læseadgang til hvileperioderne.');
  if(input.action==='schedule-settings'){
   if(!validRestSchedule(input.schedule)||!Number.isSafeInteger(input.revision))fail(400,'Vælg ugedage og gyldige klokkeslæt, og hent indstillingerne igen.');
   const setting=await readSettings();if(input.revision!==(setting?.revision??0))fail(409,'Indstillingerne er ændret. Hent status igen.');
   const value=JSON.stringify(cleanRestSchedule(input.schedule));
   const updated=input.revision===0?await db.prepare('INSERT OR IGNORE INTO pejlo_rest_session_settings(identifier,owner_uid,profile_id,source,distance_metres,revision,schedule_json,schedule_since) VALUES(?,?,?,?,40,1,?,?) RETURNING revision').bind(...args,value,now).first():await db.prepare('UPDATE pejlo_rest_session_settings SET schedule_json=?,schedule_since=?,revision=revision+1 WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND revision=? RETURNING revision').bind(value,now,...args,input.revision).first();
   if(!updated)fail(409,'Indstillingerne er ændret. Hent status igen.');
  }else if(input.action==='auto-settings'){
   if(typeof input.autoEnabled!=='boolean'||!Number.isSafeInteger(input.revision))fail(400,'Hent indstillingerne igen.');
   const setting=await readSettings();
   if(input.revision!==(setting?.revision??0))fail(409,'Indstillingerne er ændret. Hent status igen.');
   const updated=input.revision===0?await db.prepare('INSERT OR IGNORE INTO pejlo_rest_session_settings(identifier,owner_uid,profile_id,source,distance_metres,revision,auto_enabled) VALUES(?,?,?,?,40,1,?) RETURNING revision').bind(...args,input.autoEnabled?1:0).first():await db.prepare('UPDATE pejlo_rest_session_settings SET auto_enabled=?,revision=revision+1 WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND revision=? RETURNING revision').bind(input.autoEnabled?1:0,...args,input.revision).first();
   if(!updated)fail(409,'Indstillingerne er ændret. Hent status igen.');
   await db.prepare("UPDATE pejlo_rest_auto_state SET since_at=?,checked_at=?,samples='[]',radio_samples='[]' WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=?").bind(now,now,...args).run();
   if(!input.autoEnabled)await db.prepare("UPDATE pejlo_rest_sessions SET ended_at=confirmed_until,reason='auto_disabled',checked_at=?,samples='[]',radio_samples='[]' WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND ended_at IS NULL AND origin='auto'").bind(now,...args).run();
  }else if(input.action==='settings'){
   if(!REST_STOP_DISTANCES.includes(input.distanceMeters)||!Number.isSafeInteger(input.revision)||input.revision<0)fail(400,'Vælg 10, 20, 30, 40 eller 50 meter og hent indstillingerne igen ved fejl.');
   const active=await db.prepare('SELECT * FROM pejlo_rest_sessions WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND ended_at IS NULL').bind(...args).first(),setting=await readSettings();
   if(input.activeId!==(active?.id??null)||input.revision!==(setting?.revision??0))fail(409,'Hvile eller indstillinger er ændret. Hent status igen før gemning.');
   if(input.distanceMeters!==(setting?.distance_metres??40)||active&&input.distanceMeters!==restStopDistance(active.distance_metres)){
    const match="COALESCE((SELECT id FROM pejlo_rest_sessions WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND ended_at IS NULL),'')=?";
    const changed=input.revision===0?await db.prepare('INSERT OR IGNORE INTO pejlo_rest_session_settings(identifier,owner_uid,profile_id,source,distance_metres,revision) SELECT ?,?,?,?,?,1 WHERE '+match+' RETURNING revision').bind(...args,input.distanceMeters,...args,input.activeId??'').first():await db.prepare('UPDATE pejlo_rest_session_settings SET distance_metres=?,revision=revision+1 WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND revision=? AND '+match+' RETURNING revision').bind(input.distanceMeters,...args,input.revision,...args,input.activeId??'').first();
    if(!changed)fail(409,'Indstillingerne er ændret. Hent status igen før gemning.');
    if(active)await db.prepare("UPDATE pejlo_rest_sessions SET distance_metres=?,movement_since=?,samples='[]',last_fix=NULL,checked_at=0,reviewed_until=?,history_checked_at=0 WHERE id=? AND ended_at IS NULL AND EXISTS(SELECT 1 FROM pejlo_rest_session_settings WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND revision=?)").bind(input.distanceMeters,now,now,active.id,...args,changed.revision).run();
   }
  }else if(input.action==='start'){
   if(cleanAttachment(profile.attachment,v.identifier,now)?.state!=='worn')fail(409,'Markér først trackeren som påsat dyret, og gem profilen.');
   await ensureRest(db);
   const charge=await db.prepare('SELECT charging FROM pejlo_rest_reports WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND charging IS NOT NULL AND at>=? AND at<=? ORDER BY at DESC LIMIT 1').bind(...args,now-300000,now).first();
   if(charge?.charging===1)fail(409,'Trackeren rapporterer opladning. Start hvile, når den er på dyret igen.');
   if(typeof input.id!=='string'||!/^[a-f0-9-]{36}$/.test(input.id))fail(400,'Hent hvileknappen igen og prøv på ny.');
   await db.prepare('INSERT OR IGNORE INTO pejlo_rest_sessions(id,identifier,owner_uid,profile_id,source,started_at,actor_uid,distance_metres) VALUES(?,?,?,?,?,?,?,COALESCE((SELECT distance_metres FROM pejlo_rest_session_settings WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=?),40))').bind(input.id,...args,now,uid,...args).run();
   const row=await db.prepare('SELECT * FROM pejlo_rest_sessions WHERE id=? AND identifier=? AND owner_uid=? AND profile_id=? AND source=?').bind(input.id,...args).first();
   if(!row)fail(409,'Der er allerede en hvileperiode. Hent status igen.');
  }else if(input.action==='stop'){
   if(typeof input.id!=='string')fail(400,'Vælg den aktive hvileperiode.');
   const row=await db.prepare('SELECT * FROM pejlo_rest_sessions WHERE id=? AND identifier=? AND owner_uid=? AND profile_id=? AND source=?').bind(input.id,...args).first();
   if(!row)fail(409,'Hvileperioden er ændret. Hent status igen.');
   await db.prepare("UPDATE pejlo_rest_sessions SET ended_at=?,reason='manual',checked_at=?,samples='[]' WHERE id=? AND ended_at IS NULL").bind(row.origin!=='manual'?Math.max(row.started_at,Math.min(now,row.confirmed_until)):Math.max(now,row.started_at),now,row.id).run();
  }else fail(400,'Vælg start eller stop hvile.');
 }
 const active=await db.prepare('SELECT * FROM pejlo_rest_sessions WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND ended_at IS NULL').bind(...args).first();
 const history=await db.prepare('SELECT * FROM pejlo_rest_sessions WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? ORDER BY started_at DESC LIMIT 20').bind(...args).all();
 const setting=await readSettings();let schedule;try{schedule=JSON.parse(setting?.schedule_json||'{}');}catch{}
 const lastSchedule=await db.prepare('SELECT occurrence,at,result FROM pejlo_rest_schedule_runs WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? ORDER BY at DESC LIMIT 1').bind(...args).first();
 return {lastSchedule,active:clean(active),history:history.results.map(clean),canEdit:editable,checkedAt:now,settings:{schedule:cleanRestSchedule(schedule),autoEnabled:setting?.auto_enabled!==0,distanceMeters:restStopDistance(setting?.distance_metres),revision:setting?.revision??0}};
}
export async function observeRestSession({db,identifier,owner,profile,source='environment',samples,now=Date.now(),historical=false,online=true,lastContact=null}){
 await ensureRestSessions(db);
 const row=await db.prepare('SELECT * FROM pejlo_rest_sessions WHERE identifier=? AND owner_uid=? AND profile_id=? AND source=? AND ended_at IS NULL').bind(identifier,owner,profile.id,source).first();
 const scheduled=await observeScheduledRest({db,identifier,owner,profile,source,samples,now,online,lastContact});
 if(scheduled)return;
 if(row?.origin==='scheduled'){await updateScheduledRest({db,row,identifier,profile,samples,now,online,lastContact});return;}
 if(!row){await observeAutomaticRest({db,identifier,owner,profile,source,samples,now,online,lastContact});return;}
 if(row.origin==='auto'){await updateAutomaticRest({db,row,identifier,profile,samples,now,online,lastContact});return;}
 const attachment=cleanAttachment(profile.attachment,identifier,now),current=restSamples(samples,now).filter(p=>p.timestamp>row.started_at&&(historical||now-p.timestamp<=900000));
 let previous=[];try{previous=JSON.parse(row.samples);}catch{}
 const all=restSamples([...previous,...current],now).filter(p=>p.timestamp>row.started_at),combined=all.filter(p=>now-p.timestamp<=900000).slice(-12);
 // Charging is not evidence that the animal woke up. Start a new movement
 // sequence after the latest charging report; never bridge across the charger.
 const chargingAt=all.filter(p=>p.charging===true).reduce((at,p)=>Math.max(at,p.timestamp),0);
 const move=restMovement(historical?all:combined,Math.max(row.started_at,row.movement_since||0,chargingAt),profile.type,now,historical,restStopDistance(row.distance_metres));
 let oldRadio=[];try{oldRadio=JSON.parse(row.radio_samples);}catch{}
 const radio=indoorSignals(oldRadio,samples,lastContact,now);
 const indoor=indoorRestEvidence(radio,profile,row.started_at,now,online);
 const ignition=ignitionWake(restIgnitionSignals(radio,indoor),Math.max(row.started_at,row.movement_since||0,chargingAt),now);
 const candidates=[];
 const priorIndoor=indoorRestEvidence(oldRadio,profile,row.started_at,now,online);
 if(priorIndoor.fallbackAllowed&&indoor.reason==='wifi_lost'&&indoor.wifiAt>row.started_at)candidates.push({at:indoor.wifiAt,reason:'wifi_lost'});
 if(ignition!==null)candidates.push({at:ignition,reason:'ignition_on'});
 if(!animalType(profile.type)||attachment?.state!=='worn')candidates.push({at:Math.max(row.started_at,Math.min(now,attachment?.since??now)),reason:'removed'});
 if(move)candidates.push({at:move.at,reason:'movement'});
 const first=candidates.sort((a,b)=>a.at-b.at)[0],end=first?.at??null,reason=first?.reason||'';
 if(end!==null)await db.prepare("UPDATE pejlo_rest_sessions SET ended_at=?,reason=?,checked_at=?,last_fix=?,samples='[]',radio_samples=? WHERE id=? AND ended_at IS NULL AND distance_metres=? AND movement_since=?").bind(end,reason,now,move?.confirmedAt??null,JSON.stringify(radio),row.id,row.distance_metres,row.movement_since).run();
 else await db.prepare('UPDATE pejlo_rest_sessions SET checked_at=?,last_fix=?,samples=?,radio_samples=? WHERE id=? AND ended_at IS NULL AND samples=? AND distance_metres=? AND movement_since=?').bind(now,combined.filter(p=>p.valid).at(-1)?.timestamp??null,JSON.stringify(combined),JSON.stringify(radio),row.id,row.samples,row.distance_metres,row.movement_since).run();
}
// Uses ordinary Traccar reads. It never wakes the tracker or changes its interval.
export async function runRestSessions(env,fetcher,base,now=Date.now()){
 if(!env.DB||!env.TRACCAR_TOKEN||!base)return;
 await ensureRestSessions(env.DB);await ensureFamily(env.DB);
 const source=env.TRACCAR_SOURCE||'environment';
 const rows=await env.DB.prepare('SELECT s.*,p.profile FROM pejlo_rest_sessions s JOIN trackers t ON t.identifier=s.identifier AND t.owner_uid=s.owner_uid JOIN pejlo_profiles p ON p.identifier=s.identifier AND p.owner_uid=s.owner_uid WHERE s.source=? AND s.ended_at IS NULL AND s.checked_at<? ORDER BY s.checked_at LIMIT 8').bind(source,now-45000).all();
 if(rows.results.length<8){
  const idle=await env.DB.prepare(`SELECT t.identifier,t.owner_uid,p.profile,COALESCE(a.checked_at,0) checked_at FROM trackers t JOIN pejlo_profiles p ON p.identifier=t.identifier AND p.owner_uid=t.owner_uid
   LEFT JOIN pejlo_rest_auto_state a ON a.identifier=t.identifier AND a.owner_uid=t.owner_uid AND a.source=? AND a.profile_id=json_extract(p.profile,'$.id')
   WHERE json_extract(p.profile,'$.id') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM pejlo_rest_sessions s WHERE s.identifier=t.identifier AND s.owner_uid=t.owner_uid AND s.profile_id=json_extract(p.profile,'$.id') AND s.source=? AND s.ended_at IS NULL)
   AND COALESCE(a.checked_at,0)<? ORDER BY checked_at LIMIT ?`).bind(source,source,now-45000,8-rows.results.length).all();
  rows.results.push(...idle.results);
 }
 const get=async path=>{const r=await fetcher(base+path,{headers:{Authorization:'Bearer '+env.TRACCAR_TOKEN,Accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Trackerstatus kunne ikke læses.');return r.json();};
 for(const row of rows.results){
  const profile=JSON.parse(row.profile);if(!profile.id)continue;if(row.profile_id&&profile.id!==row.profile_id)continue;
  if(!animalType(profile.type)||cleanAttachment(profile.attachment,row.identifier,now)?.state!=='worn'){
   if(!row.id){await observeRestSession({db:env.DB,identifier:row.identifier,owner:row.owner_uid,profile,source,samples:[],now});continue;}
  }
  const device=(await get('/api/devices?uniqueId='+encodeURIComponent(row.identifier))).find(d=>d.uniqueId===row.identifier);
  if(!Number.isSafeInteger(device?.id))continue;
  const positions=device?.status==='online'&&device.positionId?await get('/api/positions?id='+encodeURIComponent(device.positionId)):[];
  const raw=positions.find(p=>p.deviceId===device.id&&p.id===device.positionId),p=raw?restObservation(raw):null;
  await observeRestSession({db:env.DB,identifier:row.identifier,owner:row.owner_uid,profile,source,samples:p?[p]:[],now,online:device.status==='online',lastContact:Date.parse(device.lastUpdate)});
  if(!row.id||row.origin==='auto'||row.origin==='scheduled')continue;
  const claimed=await env.DB.prepare('UPDATE pejlo_rest_sessions SET history_checked_at=? WHERE id=? AND ended_at IS NULL AND history_checked_at<=? RETURNING reviewed_until').bind(now,row.id,now-300000).first();
  if(claimed){
   const from=Math.max(row.started_at,row.movement_since||0,(claimed.reviewed_until||row.started_at)-15*60000),to=Math.min(now,from+86400000);
   // Bounded recovery of missed checks, using stored positions, never a query
   // command to the device. Only advance the cursor after a complete response.
   const history=await get('/api/reports/route?'+new URLSearchParams({deviceId:String(device.id),from:new Date(from).toISOString(),to:new Date(to).toISOString()}));
   if(Array.isArray(history)&&history.length<10000){
    const samples=history.filter(p=>p.deviceId===device.id&&Date.parse(p.fixTime)>=from&&Date.parse(p.fixTime)<=to).map(restObservation).filter(Boolean);
    await observeRestSession({db:env.DB,identifier:row.identifier,owner:row.owner_uid,profile,source,samples,now,historical:true});
    await env.DB.prepare('UPDATE pejlo_rest_sessions SET reviewed_until=? WHERE id=? AND reviewed_until=?').bind(to,row.id,claimed.reviewed_until).run();
   }
  }
 }
}
