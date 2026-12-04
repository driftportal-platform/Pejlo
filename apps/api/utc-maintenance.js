import {once} from './schema.js';
import {danishDate} from '../../packages/shared/history.js';

// F142=00 was physically verified on this Q8_H on 2026-12-04. Do not
// generalise a manufacturer's custom parameter to other tracker models.
export const utcTracker='080608317309';
export const utcCommand='7e810300070806083173090000010000f14201007b7e';
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Copenhagen',hour:'2-digit',hourCycle:'h23'});
export const utcDue=(row,now)=>Number(clock.format(now))>=4&&(!row?.attempted_day||row.attempted_day<danishDate(now))&&(!row?.attempted_at||now-row.attempted_at>=86400000);
export const ensureUtcMaintenance=db=>once(db,'utc-maintenance',()=>db.prepare(`CREATE TABLE IF NOT EXISTS pejlo_utc_maintenance(
 source TEXT NOT NULL,identifier TEXT NOT NULL,owner_uid TEXT NOT NULL,checked_at INTEGER NOT NULL DEFAULT 0,
 attempted_day TEXT NOT NULL DEFAULT '',attempted_at INTEGER NOT NULL DEFAULT 0,result TEXT NOT NULL DEFAULT 'waiting',
 PRIMARY KEY(source,identifier))`).run());

export async function runUtcMaintenance(env,fetcher=fetch,base,now=Date.now()){
 if(!env.DB||!env.TRACCAR_TOKEN||!base||!String(env.PEJLO_UTC_DEVICES||'').split(',').map(s=>s.trim()).includes(utcTracker)||Number(clock.format(now))<4)return;
 const db=env.DB,source=(env.TRACCAR_SOURCE||'environment')+':'+base;
 await ensureUtcMaintenance(db);
 // Require a current owner and profile; sharing alone cannot activate commands.
 const owner=await db.prepare('SELECT t.owner_uid FROM trackers t JOIN pejlo_profiles p ON p.identifier=t.identifier AND p.owner_uid=t.owner_uid WHERE t.identifier=? AND t.owner_uid IS NOT NULL').bind(utcTracker).first();
 if(!owner)return;
 await db.prepare('INSERT OR IGNORE INTO pejlo_utc_maintenance(source,identifier,owner_uid) VALUES(?,?,?)').bind(source,utcTracker,owner.owner_uid).run();
 const row=await db.prepare('SELECT * FROM pejlo_utc_maintenance WHERE source=? AND identifier=?').bind(source,utcTracker).first();
 if(!utcDue(row,now)||row.checked_at>now-900000)return;
 // Throttle offline/error lookups; overlapping cron invocations share this claim.
 const check=await db.prepare('UPDATE pejlo_utc_maintenance SET checked_at=? WHERE source=? AND identifier=? AND checked_at<=? RETURNING identifier').bind(now,source,utcTracker,now-900000).first();
 if(!check)return;
 const request=(path,options={})=>fetcher(base+path,{...options,headers:{Authorization:'Bearer '+env.TRACCAR_TOKEN,Accept:'application/json',...(options.body?{'Content-Type':'application/json'}:{})},redirect:'manual',signal:AbortSignal.timeout(10000)});
 const get=async path=>{const r=await request(path);if(!r.ok)throw Error('upstream');return r.json();};
 let result='error',attempted=false;
 try{
  const devices=await get('/api/devices?uniqueId='+utcTracker);
  const device=Array.isArray(devices)?devices.find(d=>d.uniqueId===utcTracker&&Number.isSafeInteger(d.id)):null;
  if(!device){result='missing';return;}
  if(device.status!=='online'){result='offline';return;}
  // Changing the tracker's own clock while the decoder uses Shanghai would
  // break time again. Only the verified UTC/UTC pair is eligible.
  if(device.attributes?.['decoder.timezone']!=='UTC'){result='decoder_not_utc';return;}
  const types=await get('/api/commands/types?deviceId='+device.id+'&textChannel=false');
  if(!Array.isArray(types)||!types.some(t=>t.type==='custom')){result='unsupported';return;}
  const day=danishDate(now);
  // Reserve before POST. Crashes, timeouts and 202 responses consume the day;
  // retrying an uncertain dispatch could send a second hardware command.
  const reserved=await db.prepare(`UPDATE pejlo_utc_maintenance SET owner_uid=?,attempted_day=?,attempted_at=?,result='uncertain'
   WHERE source=? AND identifier=? AND attempted_day<? AND attempted_at<=?
   AND EXISTS(SELECT 1 FROM trackers t JOIN pejlo_profiles p ON p.identifier=t.identifier AND p.owner_uid=t.owner_uid WHERE t.identifier=? AND t.owner_uid=?) RETURNING identifier`).bind(owner.owner_uid,day,now,source,utcTracker,day,now-86400000,utcTracker,owner.owner_uid).first();
  if(!reserved)return;
  attempted=true;result='uncertain';
  const response=await request('/api/commands/send',{method:'POST',body:JSON.stringify({deviceId:device.id,type:'custom',textChannel:false,attributes:{data:utcCommand,noQueue:true}})});
  result=response.status===202?'queued_unconfirmed':response.ok?'sent':[400,401,403,404,422].includes(response.status)?'rejected':'uncertain';
 }catch{
  // Persist the original reservation even when the response is lost.
  result=attempted?'uncertain':'error';
 }finally{
  await db.prepare('UPDATE pejlo_utc_maintenance SET result=? WHERE source=? AND identifier=? AND checked_at=?').bind(result,source,utcTracker,now).run();
  if(attempted)console.info('pejlo.utc-maintenance',JSON.stringify({identifier:utcTracker,day:danishDate(now),attemptedAt:now,result}));
 }
}
