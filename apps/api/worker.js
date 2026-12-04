import {trackerWifiScans} from './wifi-observations.js';
import {restSessionAPI,observeRestSession} from './rest-session.js';
import {restObservation} from './rest-observation.js';
import {receiveReportState,readReportState,applyReportCharging} from './report-state.js';
import {chargingHistory} from '../../packages/shared/charging-history.js';
import {accountStateAPI,legacyAccount} from './account-state.js';
import {activityGpsAPI} from './activity-gps.js';
import {activityAPI} from './activity.js';
import {sendPositionRequest} from './position-request.js';
import {positionRefreshAPI} from './position-refresh.js';
import {getBatteryHistory} from './battery-history.js';
import {managedBattery} from './battery-management.js';
import {locationEnabled} from './location-access.js';

import {serverConfigAPI,resolveTraccarEnv} from './server-config.js';

import {traccarOrigin} from './traccar-url.js';

import {configuredTrackerActions,sendTrackerAction} from './tracker-actions.js';

import {billingWebhook,startBilling} from './billing.js';

import {ensureSubscriptions} from './subscriptions.js';


import {handoffAPI,handoffHistory} from './handoffs.js';

import {validPoint} from '../../packages/shared/geo.js';

import {trustedGps,gpsPoint,trackerTelemetry,approximatePoint} from './gps.js';

import {filterGps} from '../../packages/shared/gps-filter.js';

import {adminStatus} from './operations.js';

import {customerSubscription,adminSubscriptionRequests} from './subscriptions.js';

import {adminUsers} from './admin-users.js';

import {adminUsage} from './usage.js';

import {snoozeUntil,setSnooze} from './snooze.js';

import {listAlarms} from './archive.js';

import {mailReady,reserveInvitationMail,sendInvitationMail} from './mail.js';

import {ensureFamily,trackerAccess,familyAPI} from './family.js';

import {cleanAlerts} from '../../packages/shared/alerts.js';

import {historyRange,danishDate} from '../../packages/shared/history.js';

import {ensureNotifications,pushReady,validSubscription,validHome,sendPush,runNotifications} from './notifications.js';

import {firebaseConfig} from '../web/src/config/firebase.js';

const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});

class Failure extends Error { constructor(status,message){super(message);this.status=status;} }

async function checkedJSON(response){

 if(response.ok)return response.json();

 const status=response.status;

 const message=status===401||status===403

  ? 'Traccar afviste adgangen. Kontrollér tokenet og kontoens rettigheder.'

  : 'Traccar returnerede en fejl. Prøv at hente trackerdata igen.';

 throw Object.assign(new Failure(502,'Traccar HTTP '+status+'. '+message),{upstreamStatus:status});

}

export const point=gpsPoint;

const identifierOK=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{4,100}$/.test(value);

export async function codeHash(code){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code.trim().toUpperCase()))),x=>x.toString(16).padStart(2,'0')).join('');}

async function body(request,limit=12000){if(Number(request.headers.get('content-length')||0)>limit)throw new Failure(400,'For mange oplysninger.');const text=await request.text();if(text.length>limit)throw new Failure(400,'For mange oplysninger.');try{return JSON.parse(text);}catch{throw new Failure(400,'Oplysningerne kunne ikke læses.');}}

export async function handleAPI(request,env,fetcher=fetch){

 try{

  const url=new URL(request.url),path=url.pathname;

  if(path==='/api/tracker/report-state')return json(await receiveReportState(request,env));

  if(path==='/api/stripe/webhook'){

   if(request.method!=='POST')return json({error:'Metoden er ikke tilladt.'},405);

   return json(await billingWebhook(env,request,fetcher));

  }

  const routes={'/api/rest-session':'GETPOST','/api/account/state':'GETPOST','/api/activity/gps':'GET','/api/activity':'GETPOST','/api/position-refresh':'GETPOST','/api/battery/history':'GET','/api/battery':'GETPOST','/api/health':'GET','/api/admin/server':'GETPOST','/api/subscription':'GETPOST','/api/billing':'POST','/api/admin/subscription-requests':'GETPOST','/api/admin/access':'GET','/api/admin/users':'GETPOST','/api/admin/status':'GET','/api/admin/usage':'GET','/api/handoff':'GETPOST','/api/snooze':'GETPOST','/api/alarms':'GET','/api/family':'GETPOST','/api/alerts':'GETPOST','/api/fence':'POST','/api/push/config':'GET','/api/push/subscribe':'POST','/api/push/remove':'POST','/api/push/test':'POST','/api/tracker':'GET','/api/tracker/position':'POST','/api/tracker/action':'POST','/api/trackers':'GET','/api/trackers/claim':'POST','/api/admin/trackers':'POST'};

  if(!routes[path])return json({error:'Ikke fundet.'},404);

  if(!(routes[path]==='GETPOST'?['GET','POST'].includes(request.method):request.method===routes[path]))return json({error:'Metoden er ikke tilladt.'},405);

  if(request.headers.get('Origin')&&request.headers.get('Origin')!==url.origin)return json({error:'Adgang afvist.'},403);

  const token=request.headers.get('Authorization')?.match(/^Bearer ([^\s]+)$/)?.[1];

  if(!token||token.length>12000)return json({error:'Log ind igen.'},401);

  let lookup;

  try{lookup=await fetcher(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),redirect:'manual',signal:AbortSignal.timeout(10000)});}catch{throw new Failure(503,'Loginserveren kunne ikke kontaktes. Prøv igen.');}

  if(!lookup.ok){if(lookup.status>=300&&lookup.status<400)throw new Failure(503,'Loginserveren svarede med en uventet viderestilling.');if(lookup.status>=500)throw new Failure(503,'Loginserveren er midlertidigt utilgængelig.');throw new Failure(401,'Log ind igen.');}

  const account=(await lookup.json()).users?.[0];

  if(!account?.localId||account.disabled||account.emailVerified!==true)throw new Failure(403,'Bekræft din e-mail, og log ind igen.');

  const uid=account.localId,isAdmin=!!env.TRACCAR_ADMIN_UID&&uid===env.TRACCAR_ADMIN_UID;

  if(path==='/api/admin/access'){

   if(!isAdmin)throw new Failure(403,'Denne side er kun for Pejlos systemadmin.');

   return json({allowed:true});

  }

  if(path==='/api/admin/usage'){

   if(!isAdmin)throw new Failure(403,'Kun administratoren kan se forbruget.');

   return json(await adminUsage(env,fetcher));

  }

  if(!env.DB)throw new Failure(503,'Trackerregisteret mangler opsætning i Cloudflare.');
  if(path==='/api/account/state'){
   const value=await accountStateAPI({db:env.DB,uid,input:request.method==='POST'?await body(request,2000000):null,loadLegacy:()=>legacyAccount({uid,token,projectId:firebaseConfig.projectId,fetcher})});
   const serialized=JSON.stringify(value),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(serialized))),b=>b.toString(16).padStart(2,'0')).join('');
   const etag='"'+hash+'"',headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','ETag':etag};
   if(request.method==='GET'&&request.headers.get('If-None-Match')===etag)return new Response(null,{status:304,headers});
   return new Response(serialized,{headers:{...headers,'Content-Type':'application/json'}});
  }
  if(path==='/api/rest-session')return json(await restSessionAPI({db:env.DB,uid,source:(await resolveTraccarEnv(env)).TRACCAR_SOURCE||'environment',query:Object.fromEntries(url.searchParams),input:request.method==='POST'?await body(request):null}));
  if(path==='/api/activity')return json(await activityAPI({db:env.DB,uid,source:(await resolveTraccarEnv(env)).TRACCAR_SOURCE,query:Object.fromEntries(url.searchParams),input:request.method==='POST'?await body(request):null}));

  if(path==='/api/admin/server'){

   if(!isAdmin)throw new Failure(403,'Kun systemadmin kan ændre Traccar-server.');

   return json(await serverConfigAPI(env,request.method==='GET'?null:await body(request),fetcher));

  }

  if(path==='/api/billing'){

   await ensureSubscriptions(env.DB);

   return json(await startBilling(env,fetcher,account,url.origin,await body(request)));

  }

  if(path==='/api/subscription'){

   const input=request.method==='GET'?null:(await body(request))??{};

   return json(await customerSubscription(env.DB,account,input,env));

  }

  if(path==='/api/admin/subscription-requests'){

   if(!isAdmin)throw new Failure(403,'Kun systemadmin kan behandle abonnementsanmodninger.');

   const input=request.method==='GET'?null:(await body(request))??{};

   return json(await adminSubscriptionRequests(env.DB,input));

  }

  if(path==='/api/admin/users'){

   if(!isAdmin)throw new Failure(403,'Kun systemadmin kan administrere brugere.');

   return json(await adminUsers(env,uid,url.searchParams,request.method==='GET'?null:(await body(request))??{},fetcher));

  }

  if(path==='/api/admin/status'){

   if(!isAdmin)throw new Failure(403,'Kun administratoren kan se driftsstatus.');

   await ensureNotifications(env.DB);return json(await adminStatus(await resolveTraccarEnv(env)));

  }

  if(path==='/api/handoff'){

   const input=request.method==='POST'?(await body(request))??{}:null;

   const identifier=input?input.identifier:url.searchParams.get('identifier');

   const access=identifierOK(identifier)&&await trackerAccess(env.DB,identifier,uid);

   if(!access)throw new Failure(403,'Du har ikke adgang til denne tracker.');

   if(input){

    if(!['start','stop'].includes(input.action))throw new Failure(400,'Vælg en gyldig handling.');

    if(input.action==='start'&&!access.owner&&access.role!=='editor')throw new Failure(403,'Kun ejeren og redaktører kan tage en fælles alarm.');

    if(input.action==='stop'&&!Number.isSafeInteger(input.id))throw new Failure(400,'Hent status og prøv igen.');

    const p=input.position;

    input.position=validPoint(p)&&Number.isSafeInteger(p.timestamp)?{lat:p.lat,lon:p.lon,timestamp:p.timestamp}:null;

   }

   return json(await handoffAPI(env.DB,identifier,account,access,input));

  }

  if(path==='/api/snooze'){

   const input=request.method==='GET'?{identifier:url.searchParams.get('identifier')}:await body(request);

   if(!identifierOK(input.identifier)||!await trackerAccess(env.DB,input.identifier,uid))throw new Failure(403,'Du har ikke adgang til denne tracker.');

   const until=request.method==='POST'?await setSnooze(env.DB,input.identifier,uid,input.hours):await snoozeUntil(env.DB,input.identifier,uid);

   return json({until,serverTime:Date.now()});

  }

  if(path==='/api/alarms'){

   const identifier=url.searchParams.get('identifier');

   if(!identifierOK(identifier)||!await trackerAccess(env.DB,identifier,uid))throw new Failure(403,'Du har ikke adgang til denne tracker.');

   const before=url.searchParams.has('before')?Number(url.searchParams.get('before')):Date.now()+1,beforeId=url.searchParams.get('beforeId')||'~';

   if(!Number.isSafeInteger(before)||before<0||beforeId.length>400)throw new Failure(400,'Ugyldig side i alarmarkivet.');

   const alarms=await listAlarms(env.DB,identifier,uid,before,beforeId);

   if(!url.searchParams.has('before'))alarms.handoffs=await handoffHistory(env.DB,identifier);

   return json(alarms);

  }

  if(path==='/api/family'){

   await ensureNotifications(env.DB);const input=request.method==='GET'?null:await body(request,120000);

   if(input?.action==='invite'){

    if(!mailReady(env))throw new Failure(503,'Invitationsmail mangler opsætning. Tilføj RESEND_API_KEY og MAIL_FROM i Cloudflare.');

    const access=await trackerAccess(env.DB,input.identifier,uid);if(!access?.owner)throw new Failure(403,'Kun ejeren kan invitere.');

    await reserveInvitationMail(env.DB,uid,Date.now(),typeof input.email==='string'?input.email.trim().toLowerCase():'');

   }

   const result=await familyAPI(env.DB,account,input,codeHash);

   if(input?.action==='invite'){

    const row=await env.DB.prepare('SELECT profile FROM pejlo_profiles WHERE identifier=?').bind(input.identifier).first();

    try{await sendInvitationMail({email:input.email.trim().toLowerCase(),code:result.code,name:JSON.parse(row.profile).name,inviter:account.displayName||account.email,role:result.role},env,fetcher);return json({...result,mailSent:true});}

    catch{return json({...result,mailSent:false,message:'Invitationen er oprettet, men mailen kunne ikke bekræftes sendt. Du kan give koden til modtageren eller prøve igen om et minut.'});}

   }

   return json(result);

  }

  if(path==='/api/alerts'){

   await ensureNotifications(env.DB);const input=request.method==='GET'?{identifier:url.searchParams.get('identifier')}:await body(request);

   if(!identifierOK(input.identifier)||!await trackerAccess(env.DB,input.identifier,uid))throw new Failure(403,'Du har ikke adgang til denne tracker.');

   if(request.method==='POST'){

    const requested=cleanAlerts(input.config);

    const areaUpdate=Object.hasOwn(input,'areaId');

    let savedIds=[];

    if(areaUpdate){

     await ensureFamily(env.DB);

     const profileRow=await env.DB.prepare('SELECT profile FROM pejlo_profiles WHERE identifier=?').bind(input.identifier).first();

     savedIds=JSON.parse(profileRow?.profile||'{}').fencePresets?.map(area=>area.id)||[];

     if(!savedIds.includes(input.areaId)||typeof input.config?.enter!=='boolean'||typeof input.config?.exit!=='boolean')throw new Failure(400,'Vælg et gemt område og prøv igen.');

    }

    for(let attempt=0;attempt<4;attempt++){

     const row=await env.DB.prepare('SELECT config FROM pejlo_alerts WHERE identifier=? AND uid=?').bind(input.identifier,uid).first();

     const previous=cleanAlerts(row?JSON.parse(row.config):null);

     const config=areaUpdate?{...previous}:requested;

     delete config.areas;

     const areas=areaUpdate?Object.fromEntries(savedIds.filter(id=>Object.hasOwn(previous.areas||{},id)).map(id=>[id,previous.areas[id]])):previous.areas;

     if(areaUpdate)config.areas={...areas,[input.areaId]:{enter:requested.enter,exit:requested.exit}};

     else if(areas)config.areas=areas;

     const serialized=JSON.stringify(config),started=JSON.stringify({started:Date.now()});

     const saved=row

      ?await env.DB.prepare('UPDATE pejlo_alerts SET config=?,state=CASE WHEN ? THEN state ELSE ? END WHERE identifier=? AND uid=? AND config=? RETURNING identifier').bind(serialized,areaUpdate?1:0,started,input.identifier,uid,row.config).first()

      :await env.DB.prepare('INSERT OR IGNORE INTO pejlo_alerts(identifier,uid,config,state) VALUES(?,?,?,?) RETURNING identifier').bind(input.identifier,uid,serialized,started).first();

     if(saved)return json({saved:true,config});

    }

    throw new Failure(409,'Beskedindstillingerne blev ændret samtidigt. Prøv igen.');

   }

   const row=await env.DB.prepare('SELECT config FROM pejlo_alerts WHERE identifier=? AND uid=?').bind(input.identifier,uid).first();return json({config:cleanAlerts(row?JSON.parse(row.config):null)});

  }

  if(path.startsWith('/api/push/')||path==='/api/fence'){

   await ensureNotifications(env.DB);

   if(path==='/api/push/config')return json({ready:pushReady(env),publicKey:pushReady(env)?env.VAPID_PUBLIC_KEY:null});

   const input=await body(request);

   if(path==='/api/fence'){

    if(!identifierOK(input.identifier)||!validHome(input.home)||typeof input.name!=='string'||input.name.length>40||typeof input.enabled!=='boolean')throw new Failure(400,'Kontrollér hjemmeområdet.');

    const access=await trackerAccess(env.DB,input.identifier,uid);

    if(!access)throw new Failure(403,'Trackeren er ikke tilknyttet din konto.');

    if(!access.owner&&access.role==='viewer')throw new Failure(403,'Du har kun læseadgang til denne profil.');

    const trackerOwner=await env.DB.prepare('SELECT owner_uid FROM trackers WHERE identifier=?').bind(input.identifier).first();

    await ensureFamily(env.DB);if(await env.DB.prepare('SELECT identifier FROM pejlo_profiles WHERE identifier=?').bind(input.identifier).first())throw new Failure(409,'Gem området gennem den fælles profil.');

    const home={lat:input.home.lat,lon:input.home.lon,radius:input.home.radius,buffer:input.home.buffer??5,shape:input.home.shape,...(input.home.shape==='polygon'?{points:input.home.points.map(p=>({lat:p.lat,lon:p.lon}))}:{})};

    await env.DB.prepare("INSERT INTO pejlo_fences(identifier,owner_uid,name,config,enabled) VALUES(?,?,?,?,?) ON CONFLICT(identifier) DO UPDATE SET owner_uid=excluded.owner_uid,name=excluded.name,config=excluded.config,enabled=excluded.enabled,state='{}',checked_at=0").bind(input.identifier,trackerOwner.owner_uid,input.name,JSON.stringify(home),input.enabled?1:0).run();

    return json({saved:true});

   }

   if(!validSubscription(input.subscription))throw new Failure(400,'Browserens pushabonnement kunne ikke bruges.');

   const sub=input.subscription;

   if(path==='/api/push/remove'){await env.DB.prepare('DELETE FROM pejlo_push WHERE endpoint=? AND owner_uid=?').bind(sub.endpoint,uid).run();return json({removed:true});}

   if(!pushReady(env))throw new Failure(503,'Push mangler engangsopsætningen hos Pejlo.');

   if(path==='/api/push/test'){

    if(!await env.DB.prepare('SELECT endpoint FROM pejlo_push WHERE endpoint=? AND owner_uid=?').bind(sub.endpoint,uid).first())throw new Failure(403,'Aktivér først beskeder på denne enhed.');

    const result=await sendPush(sub,{title:'Pejlo',body:'Pushbeskeder virker på denne enhed.',tag:'pejlo-test',url:'/#indstillinger'},env,fetcher);

    if(!result.ok)throw new Failure(502,'Testbeskeden kunne ikke afleveres. Prøv at aktivere beskeder igen.');return json({sent:true});

   }

   const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM pejlo_push WHERE owner_uid=?').bind(uid).first();

   const existing=await env.DB.prepare('SELECT owner_uid FROM pejlo_push WHERE endpoint=?').bind(sub.endpoint).first();

   if(existing&&existing.owner_uid!==uid)throw new Failure(409,'Slå beskeder fra på den tidligere konto på denne enhed først.');

   if(!existing&&count.n>=5)throw new Failure(400,'Der er allerede fem enheder med beskeder på kontoen.');

   await env.DB.prepare('INSERT INTO pejlo_push(endpoint,owner_uid,subscription) VALUES(?,?,?) ON CONFLICT(endpoint) DO UPDATE SET subscription=excluded.subscription WHERE owner_uid=excluded.owner_uid').bind(sub.endpoint,uid,JSON.stringify(sub)).run();return json({saved:true});

  }

  if(path==='/api/trackers'){

   await ensureFamily(env.DB);

   const rows=await env.DB.prepare('SELECT t.identifier,t.name,CASE WHEN t.owner_uid=? THEN 1 ELSE 0 END AS is_owner FROM trackers t WHERE t.owner_uid=? OR EXISTS(SELECT 1 FROM pejlo_members m JOIN pejlo_profiles p ON p.identifier=m.identifier AND p.owner_uid=t.owner_uid WHERE m.identifier=t.identifier AND m.uid=?) ORDER BY t.name').bind(uid,uid,uid).all();

   return json({trackers:rows.results,isAdmin,uid,mobileLocationEnabled:await locationEnabled(env.DB,uid)});

  }

  // Claiming is atomic: the database assigns one tracker to exactly one account.

  if(path==='/api/trackers/claim'){

   const input=await body(request);

   if(!identifierOK(input.identifier)||typeof input.code!=='string'||!/^[A-Z0-9-]{16,80}$/i.test(input.code))throw new Failure(400,'Kontrollér tracker-ID og parringskode.');

   const hash=await codeHash(input.code);

   const result=await env.DB.prepare('UPDATE trackers SET owner_uid = ?, claimed_at = CURRENT_TIMESTAMP WHERE identifier = ? AND code_hash = ? AND (owner_uid IS NULL OR owner_uid = ?) RETURNING identifier, name').bind(uid,input.identifier,hash,uid).first();

   if(!result)throw new Failure(400,'ID eller parringskode er forkert, eller trackeren er allerede tilknyttet en anden konto.');

   return json({tracker:result});

  }

  if(path==='/api/admin/trackers'&&!isAdmin)throw new Failure(403,'Kun administratoren kan oprette parringskoder.');

  env=await resolveTraccarEnv(env);

  if(!env.TRACCAR_TOKEN)throw new Failure(503,'Traccar-adgangsnøglen mangler i Cloudflare.');

  const base=traccarOrigin(env);

  if(!base)throw new Failure(503,'TRACCAR_URL skal være Traccar-serverens HTTPS-adresse uden sti.');

  const traccarFetch=(path,options={})=>fetcher(base+path,{...options,headers:{Authorization:`Bearer ${env.TRACCAR_TOKEN}`,Accept:'application/json',...(options.body?{'Content-Type':'application/json'}:{})},redirect:'manual',signal:AbortSignal.timeout(12000)});

  const traccar=async(path,options)=>checkedJSON(await traccarFetch(path,options));

  if(path==='/api/health'){

   const server={url:base,source:env.TRACCAR_SOURCE?'admin':'environment'};
   try{const response=await traccarFetch('/api/server');const result=response.ok?await response.json():null;return json({online:!!result&&typeof result==='object'&&!Array.isArray(result),checkedAt:Date.now(),server});}

   catch{return json({online:false,checkedAt:Date.now(),server});}

  }

  if(path==='/api/admin/trackers'){

   const input=await body(request);

   if(!identifierOK(input.identifier)||typeof input.name!=='string'||!input.name.trim()||input.name.length>60)throw new Failure(400,'Skriv tracker-ID og et navn på højst 60 tegn.');

   if(await env.DB.prepare('SELECT identifier FROM trackers WHERE identifier = ?').bind(input.identifier).first())throw new Failure(409,'Trackeren er allerede oprettet. Den eksisterende parringskode beholdes.');

   const devices=await traccar('/api/devices?uniqueId='+encodeURIComponent(input.identifier));

   let device=Array.isArray(devices)?devices.find(d=>d.uniqueId===input.identifier):null;

   if(!device)device=await traccar('/api/devices',{method:'POST',body:JSON.stringify({name:input.name.trim(),uniqueId:input.identifier})});

   if(!Number.isSafeInteger(device?.id))throw new Failure(502,'Trackeren kunne ikke oprettes i Traccar.');

   const code=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();

   try{await env.DB.prepare('INSERT INTO trackers (identifier, name, code_hash) VALUES (?, ?, ?)').bind(input.identifier,input.name.trim(),await codeHash(code)).run();}catch{throw new Failure(409,'Trackeren kunne ikke oprettes i registeret. Den kan allerede være oprettet.');}

   return json({identifier:input.identifier,code},201);

  }

  const batteryHistoryRequest=path==='/api/battery/history';
  const positionRefreshRequest=path==='/api/position-refresh';
  const requestBattery=path==='/api/battery'||batteryHistoryRequest||positionRefreshRequest;
  const batteryWrite=requestBattery&&request.method==='POST';
  const requestPosition=path==='/api/tracker/position';

  const requestAction=path==='/api/tracker/action';

  const input=requestPosition||requestAction||batteryWrite?await body(request):null;

  const identifier=requestPosition||requestAction||batteryWrite?input?.identifier:url.searchParams.get('identifier');

  if(!identifierOK(identifier))throw new Failure(400,'Vælg en tilknyttet tracker.');

  const owned=await trackerAccess(env.DB,identifier,uid);

  if(!owned)throw new Failure(403,'Trackeren er ikke tilknyttet din konto.');

  if(requestBattery&&!batteryHistoryRequest&&!owned.owner){if(batteryWrite)throw new Failure(403,'Kun ejeren kan ændre batteriindstillinger.');return json({enabled:false});}
  if(requestPosition&&!owned.owner)throw new Failure(403,'Kun ejeren kan bede trackeren om en ny position.');

  if(requestAction&&!owned.owner)throw new Failure(403,'Kun ejeren kan styre trackeren.');

  if(requestAction&&!['find','sound'].includes(input?.action))throw new Failure(400,'Vælg en gyldig trackerhandling.');

  const actions=owned.owner?configuredTrackerActions(env,identifier):{};

  const devices=await traccar('/api/devices?uniqueId='+encodeURIComponent(identifier));

  const device=Array.isArray(devices)?devices.find(d=>d.uniqueId===identifier):null;

  if(!device||!Number.isSafeInteger(device.id))throw new Failure(404,'Trackeren findes ikke på Traccar-kontoen.');

  if(path==='/api/activity/gps')return json(await activityGpsAPI({db:env.DB,uid,query:Object.fromEntries(url.searchParams),device,traccar,source:(env.TRACCAR_SOURCE||'environment')+':'+base,reportSource:env.TRACCAR_SOURCE||'environment',now:Date.now()}));
  if(positionRefreshRequest)return json(await positionRefreshAPI({env,identifier,uid,input}));
  if(batteryHistoryRequest)return json(await getBatteryHistory({env,identifier,device,traccar,days:Number(url.searchParams.get('days')||1)}));
  if(requestBattery)return json(await managedBattery({env,identifier,uid,device,input,traccar,traccarFetch}));
  if(requestAction)return json(await sendTrackerAction({db:env.DB,identifier,device,action:input.action,command:actions[input.action],traccar,traccarFetch}));

  if(requestPosition){

   return json(await sendPositionRequest({db:env.DB,identifier,device,traccar,traccarFetch}));
  }

  let positions=[],positionLookupFailed=false;

  if(device.positionId){

   try{

    positions=await traccar('/api/positions?id='+encodeURIComponent(device.positionId));

    if(!Array.isArray(positions))positionLookupFailed=true;

   }catch(error){

    if(error.upstreamStatus===401||error.upstreamStatus===403)throw error;

    positionLookupFailed=true;

   }

  }

  const raw=Array.isArray(positions)?positions.find(p=>p.deviceId===device.id&&p.id===device.positionId):null;

  positionLookupFailed ||= !!device.positionId&&!raw;

  const latestPosition=point(raw);

  const now=new Date();let range;try{range=historyRange(url.searchParams.get('from')||danishDate(),url.searchParams.get('to')||url.searchParams.get('from')||danishDate());}catch(e){throw new Failure(400,e.message);}const from=new Date(range.from),to=new Date(range.to);

  let route=[],chargingReports=[],restSamples=[],sessionSamples=[],wifiScans=[],historyAvailable=true,historyTruncated=false;

  if(url.searchParams.get('live')!=='1')try{

   const points=await traccar('/api/reports/route?'+new URLSearchParams({deviceId:String(device.id),from:from.toISOString(),to:to.toISOString()}));

   if(!Array.isArray(points))throw new Error();

   wifiScans=trackerWifiScans(points,device.id);
   sessionSamples=points.length<10000?points.filter(p=>p.deviceId===device.id&&Date.parse(p.fixTime)>=from.getTime()&&Date.parse(p.fixTime)<=to.getTime()).map(restObservation).filter(Boolean):[];
   restSamples=points.filter(p=>p.deviceId===device.id).map(restObservation).filter(p=>p&&p.timestamp>=Date.now()-20*60000&&p.timestamp<=Date.now()).slice(-2000);

   chargingReports=points.filter(p=>p.deviceId===device.id&&p.attributes?.charge===true).map(p=>({timestamp:Date.parse(p.fixTime),charging:true})).filter(p=>Number.isFinite(p.timestamp)&&p.timestamp>=from.getTime()&&p.timestamp<=to.getTime());
   route=points.filter(p=>p.deviceId===device.id).map(point).filter(p=>p&&p.timestamp>=from.getTime()&&p.timestamp<=to.getTime()).sort((a,b)=>a.timestamp-b.timestamp);historyTruncated=route.length>10000;route=route.slice(-10000);

  }catch{historyAvailable=false;}

  await ensureFamily(env.DB);

  const profileRow=await env.DB.prepare('SELECT profile,owner_uid FROM pejlo_profiles WHERE identifier=?').bind(identifier).first();

  let profile;try{profile=JSON.parse(profileRow?.profile||'{}');}catch{}

  const type=profile?.type||'object',home=profile?.homeConfirmed===true?profile.home:null;

  const ownerRow=await env.DB.prepare('SELECT owner_uid FROM trackers WHERE identifier=?').bind(identifier).first();

  const filtered=filterGps(route,type,{},home),samples=[...route.filter(p=>p.timestamp>=Date.now()-300000),...(latestPosition?[latestPosition]:[])];

  // Historical queries must never rewind the shared live filter.

  const telemetry=trackerTelemetry(raw);
  if(wifiScans.length)telemetry.wifiScans=wifiScans;

  const gps=await trustedGps(env.DB,identifier,ownerRow.owner_uid,samples,type,home,{

   level:telemetry.battery,timestamp:telemetry.receivedAt??latestPosition?.timestamp

  },env.TRACCAR_SOURCE,telemetry);

  telemetry.lastWifi=gps.lastWifi||null;

  const battery=gps.batteryReading;

  if(telemetry.battery!=null&&battery){

   telemetry.battery=battery.level;

   if(battery.timestamp!==telemetry.receivedAt)telemetry.batteryMeasuredAt=battery.timestamp;

  }else if(positionLookupFailed&&battery){

   telemetry.battery=battery.level;

   telemetry.batteryMeasuredAt=battery.timestamp;

  }

  const position=gps.trusted||null;
  const charging=chargingHistory(filtered.points,type,chargingReports),includeCharging=url.searchParams.get('includeCharging')==='1';
  route=includeCharging?filtered.points:charging.points;

  const mobileLocationEnabled=await locationEnabled(env.DB,uid);

  const approximatePosition=mobileLocationEnabled?approximatePoint(raw):null;

  const observation=restObservation(raw);if(observation&&observation.timestamp>=Date.now()-20*60000&&observation.timestamp<=Date.now())restSamples.push(observation);
  if(profile?.id)await observeRestSession({db:env.DB,identifier,owner:ownerRow.owner_uid,profile,source:env.TRACCAR_SOURCE||'environment',online:device.status==='online',lastContact:Date.parse(device.lastUpdate),samples:[...sessionSamples,...restSamples],historical:sessionSamples.length>0});
  const reportState=await readReportState(env,identifier).catch(()=>null);
  Object.assign(telemetry,applyReportCharging(telemetry,reportState));
  return json({restSamples,reportState,source:'traccar',serverRevision:env.TRACCAR_SOURCE||'environment',device:{identifier,name:String(device.name||'Pejlo'),status:['online','offline','unknown'].includes(device.status)?device.status:'unknown',lastContact:Number.isFinite(Date.parse(device.lastUpdate))&&Date.parse(device.lastUpdate)<=Date.now()+60000?Date.parse(device.lastUpdate):null},actions:{find:!!actions.find,sound:!!actions.sound},position,approximatePosition,mobileLocationEnabled,route,telemetry,positionLookupFailed,gpsUncertain:!!(positionLookupFailed||gps.uncertain||(raw&&!latestPosition)||(position&&!latestPosition)),gpsProvisional:!!(position&&gps.provisional),gpsRejected:filtered.rejected,chargingExcluded:includeCharging?0:charging.excluded,chargingIncluded:includeCharging,historyAvailable,historyTruncated,range:{from:from.toISOString(),to:to.toISOString()},checkedAt:Date.now()});

 }catch(error){return json({error:error.status?error.message:'Trackerdata kunne ikke hentes. Prøv igen.'},error.status||502);}

}

export default {scheduled(event,env,ctx){ctx.waitUntil(runNotifications(env));},fetch(request,env){return new URL(request.url).pathname.startsWith('/api/')?handleAPI(request,env):env.ASSETS.fetch(request);}};

