import {createRestSchedule} from './rest-schedule.js';
import {animalType} from '../shared/activity.js';
const stamp=at=>new Date(at).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const duration=ms=>{const m=Math.max(0,Math.floor(ms/60000));return Math.floor(m/60)+' t '+m%60+' min';};
const reasons={manual:'Stoppet manuelt',movement:'Automatisk stop: troværdig GPS-bevægelse',charging:'Stoppet: opladning',removed:'Stoppet: trackeren er taget af',ignition_on:'Automatisk stop: ignitionOn fra trackeren',wifi_lost:'Afsluttet: hjemmets Wi-Fi er ikke længere registreret',data_gap:'Afsluttet: utilstrækkelige friske målinger',auto_disabled:'Automatisk registrering slået fra'};
export function createRestSession({root,selected,request,data,notice,scope=()=>''}){
 const doc=root.ownerDocument,button=root.querySelector('[data-rest-toggle]'),status=root.querySelector('[data-rest-status]'),list=root.querySelector('[data-rest-log]');
 const settings=root.querySelector('[data-rest-settings]'),distance=root.querySelector('[data-rest-distance]'),saveSettings=root.querySelector('[data-rest-save]'),settingNote=root.querySelector('[data-rest-setting-note]'),auto=root.querySelector('[data-rest-auto]');
 let key=null,generation=0,model=null,busy=false,loading=false,lastLoad=0,error='',startId=null,settingsDirty=false;
 const schedule=createRestSchedule(root.querySelector('[data-rest-schedule]'),saveSchedule);
 const estimated=r=>r?.origin==='auto'||r?.origin==='scheduled';
 const context=()=>{const p=selected();return p?.trackerId&&animalType(p.type)?JSON.stringify([scope(),p.id,p.trackerId,p.type]):null;};
 const identity=()=>{const p=selected();return {identifier:p.trackerId,profileId:p.id,type:p.type};};
 function render(){
  if(!key){root.hidden=true;button.hidden=true;return;}root.hidden=false;button.hidden=false;
  const active=model?.active,p=selected(),d=data(),charging=d?.device?.identifier===p.trackerId&&d?.telemetry?.charging===true&&Date.now()-d.telemetry.receivedAt<=300000;
  button.textContent=busy?'Gemmer…':active?'Stop hvile':'Start hvile';button.setAttribute('aria-pressed',active?'true':'false');
  button.disabled=busy||loading||!model?.canEdit||(!active&&(p.attachment?.state!=='worn'||charging));
  button.className=(active?'primary rest-session-active':'outline-button')+(button.closest?.('.map-quick-actions')?' map-rest-toggle':'');
  schedule.update(model,busy||loading);
  if(auto){auto.disabled=busy||loading||!model?.canEdit;auto.checked=model?.settings?.autoEnabled!==false;}
  if(distance){distance.disabled=busy||loading||!model?.canEdit;if(!settingsDirty)distance.value=String(model?.settings?.distanceMeters??40);}
  if(saveSettings)saveSettings.disabled=busy||loading||!model?.canEdit||!settingsDirty;
  if(settingNote)settingNote.textContent=active?'Aktiv stopgrænse: '+(active.distanceMeters??40)+' meter. En ændring gælder fra gemningen; tidligere målinger genvurderes ikke.':'Gemt stopgrænse: '+(model?.settings?.distanceMeters??40)+' meter. Gælder for nye hvileperioder.';
  status.textContent=error||(!model?'Henter hvilestatus…':active?(active.origin==='scheduled'?'Planlagt startet · ':active.origin==='auto'?(active.basis==='wifi_indoor'?'Automatisk startet · Estimeret indendørs ro (hjemmets Wi-Fi, GPS mangler) ':active.basis==='wifi_ignition'?'Automatisk startet · Estimeret indendørs hvile (Wi-Fi + ignitionOff) ':'Automatisk startet · Estimeret hvile '):'Manuelt startet ')+stamp(active.startedAt)+' · '+duration((estimated(active)?active.confirmedUntil:Date.now())-active.startedAt)+' · Stopgrænse '+(active.distanceMeters??40)+' m'+(active.basis==='schedule'?' · Planlagt hvile; aktivitet og serverkontakt kontrolleres.':active.basis==='wifi_indoor'?' · IgnitionOn alene afbryder ikke; Wi-Fi og kontakt kontrolleres.':active.basis==='wifi_ignition'?' · Vurderes ud fra Wi-Fi, ignition-status og serverkontakt.':charging?' · Trackeren oplader. Hvile fortsætter som din manuelle registrering; bevægelse kontrolleres igen efter opladning.':Number.isFinite(active.lastFixAt)&&Date.now()-active.lastFixAt<=300000?' · Bevægelse kontrolleres.':' · Mangler friske GPS-målinger; automatisk stop afventer.'):
   charging?'Trackeren oplader. Start hvile, når den er på dyret igen.':p.attachment?.state!=='worn'?'Markér først trackeren som påsat under Indstillinger.':model.canEdit?(model.settings?.autoEnabled!==false?'Automatisk start er slået til: afventer 15 minutters ro ud fra GPS eller hjemmets Wi-Fi (med ignitionOff eller løbende stærkt hjemmenet uden GPS). Du kan også starte hvile manuelt.':'Tryk, når du ved, at '+p.name+' hviler.'):'Du har læseadgang til hvileperioderne.');
 }
 function renderLog(){list.replaceChildren();for(const r of model?.history||[]){const line=doc.createElement('p');line.textContent=stamp(r.startedAt)+' → '+(r.endedAt===null?'I gang':stamp(r.endedAt))+' · '+duration((estimated(r)?Math.min(r.endedAt??Date.now(),r.confirmedUntil):r.endedAt??Date.now())-r.startedAt)+' · '+(r.origin==='scheduled'?'Planlagt hvile · ':r.origin==='auto'?(r.basis==='wifi_indoor'?'Estimeret indendørs ro (Wi-Fi uden GPS) · ':r.basis==='wifi_ignition'?'Estimeret indendørs hvile (Wi-Fi + ignitionOff) · ':'Estimeret hvile · '):'Manuel registrering · ')+(r.endedAt===null?'I gang':reasons[r.reason]||'Registreret hvile')+' · Grænse '+(r.distanceMeters??40)+' m';list.append(line);}if(!model?.history?.length)list.textContent='Ingen registrerede hvileperioder endnu.';}
 function sync(){const next=context();if(next!==key){generation++;key=next;model=null;busy=false;loading=false;lastLoad=0;error='';startId=null;settingsDirty=false;schedule.clear();list.replaceChildren();}render();if(key&&!doc.hidden&&!loading&&!busy&&Date.now()-lastLoad>=15000)void load();}
 async function load(){if(!key||loading||busy)return;const gen=generation,expected=key;loading=true;lastLoad=Date.now();
  try{const result=await request('rest-session?'+new URLSearchParams(identity()));if(gen!==generation||context()!==expected)return;const prior=model?.active?.id;model=result;error='';renderLog();if(!prior&&result.active?.origin==='scheduled')notice('Planlagt hvile er startet.');else if(!prior&&result.active?.origin==='auto')notice('Estimeret hvile er startet automatisk.');if(prior&&!result.active){notice('Hvileperioden er stoppet og gemt i loggen.');}}
  catch(e){if(gen===generation&&context()===expected)error='Hvilestatus kunne ikke hentes. '+e.message;}
  finally{if(gen===generation&&context()===expected){loading=false;render();}}
 }
 async function toggle(){sync();if(busy||loading||!model?.canEdit)return;const gen=generation,expected=key,active=model.active;if(!active&&!startId)startId=crypto.randomUUID();busy=true;error='';render();
  try{const result=await request('rest-session',{...identity(),action:active?'stop':'start',id:active?.id||startId});if(gen!==generation||context()!==expected)return;model=result;startId=null;lastLoad=Date.now();renderLog();notice(active?'Hvileperioden er gemt.':'Hvile startet manuelt.');}
  catch(e){if(gen===generation&&context()===expected){error=e.message;lastLoad=0;notice('Hvile kunne ikke gemmes: '+e.message);}}
  finally{if(gen===generation&&context()===expected){busy=false;render();}}
 }
 async function saveSchedule(value,revision,done){
  if(busy||loading||!model?.canEdit)return;
  const gen=generation,expected=key;busy=true;error='';render();
  try{const result=await request('rest-session',{...identity(),action:'schedule-settings',schedule:value,revision});if(gen!==generation||context()!==expected)return;model=result;lastLoad=Date.now();done();notice('Ugeplan gemt.');}
  catch(e){if(gen===generation&&context()===expected){error=e.message;notice('Ugeplanen kunne ikke gemmes: '+e.message);}}
  finally{if(gen===generation&&context()===expected){busy=false;render();}}
 }
 button.onclick=()=>void toggle();
 if(auto)auto.onchange=async()=>{
  if(busy||loading||!model?.canEdit)return;
  const enabled=auto.checked,gen=generation,expected=key;busy=true;error='';render();
  try{const result=await request('rest-session',{...identity(),action:'auto-settings',autoEnabled:enabled,revision:model.settings?.revision??0});if(gen!==generation||context()!==expected)return;model=result;lastLoad=Date.now();renderLog();notice(enabled?'Automatisk start af estimeret hvile er slået til.':'Automatisk start er slået fra. Manuel hvile er stadig tilgængelig.');}
  catch(e){if(gen===generation&&context()===expected){error=e.message;lastLoad=0;notice('Hvile kunne ikke gemmes: '+e.message);}}
  finally{if(gen===generation&&context()===expected){busy=false;render();}}
 };

 if(distance)distance.onchange=()=>{settingsDirty=true;render();};
 if(settings)settings.onsubmit=async event=>{
  event.preventDefault();if(busy||loading||!model?.canEdit||!settingsDirty)return;
  const gen=generation,expected=key,meters=Number(distance.value),revision=model.settings?.revision??0,activeId=model.active?.id??null;busy=true;error='';render();
  try{const result=await request('rest-session',{...identity(),action:'settings',distanceMeters:meters,revision,activeId});if(gen!==generation||context()!==expected)return;model=result;settingsDirty=false;lastLoad=Date.now();renderLog();notice('Stopgrænse gemt: '+meters+' meter. Ændringen gælder fra nu.');}
  catch(e){if(gen===generation&&context()===expected){error=e.message;lastLoad=0;notice('Hvile kunne ikke gemmes: '+e.message);}}
  finally{if(gen===generation&&context()===expected){busy=false;render();}}
 };
 return {sync,tick(){sync();},clear(){generation++;key=null;model=null;busy=false;loading=false;startId=null;settingsDirty=false;schedule.clear();list.replaceChildren();root.hidden=true;button.hidden=true;}};
}
