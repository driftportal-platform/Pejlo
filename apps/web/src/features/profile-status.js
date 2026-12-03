import {petActivityStatus} from '../shared/rest-observation.js';
import {icon} from '../components/icons.js';
import {reportStatus} from '../shared/report-status.js';
import {homeWifiPosition,displayPosition,approximateText} from '../shared/location-display.js';
import {homeWifiStatus} from '../shared/home-wifi.js';
import {signalStatus} from './signal-bar.js';
import {indoorSignals,ignitionStatus} from '../shared/indoor-rest.js';
import {gpsStatus} from '../shared/gps-status.js';

const fresh=(at,now,age=300000)=>Number.isFinite(at)&&at<=now+10000&&now-at<=age;
export function profileStatuses(data,profile,now=Date.now()){
 const item=(key,symbol,label,tone='unknown',detail='Ukendt')=>({key,symbol,label,tone,detail});
 const items=[item('sleep','moon','Hvile'),item('ignition','motion','Trackeraktivitet'),item('active','pulse','Bevægelse'),item('gps','satellite','GPS'),item('mobile','mobile','Mobilnet'),item('wifi','wifi','Wi-Fi'),item('battery','battery','Batteri'),item('charging','charge','Opladning')];
 if(!profile?.trackerId||data?.source!=='traccar'||data?.device?.identifier!==profile.trackerId)return items;
 const [sleep,ignition,active,gps,mobile,wifi,battery,charging]=items,t=data.telemetry,offline=data.device.status==='offline',mode=reportStatus(data,now);
 const activity=petActivityStatus(data,profile,now);
 sleep.detail=activity.detail+' '+mode.note;
 if(activity.state==='rest')sleep.tone='good';
 if(offline){active.tone='bad';active.detail='Tracker offline; aktivitet ukendt.';}
 else{active.tone=activity.state==='moving'?'good':'unknown';active.detail=activity.state==='active'?'GPS-bevægelse er ikke bekræftet. Trackerens ignitionOn vises i playikonet.':activity.label+'. '+activity.detail;}
 const radio=ignitionStatus(indoorSignals([],data.restSamples||[],null,now),now);
 const radioAge=radio?now-radio.at:null;
 const radioAgeLabel=radioAge===null?'':radioAge<60000?Math.floor(radioAge/1000)+' sek.':Math.floor(radioAge/60000)+' min.';
 if(offline)ignition.detail='Tracker offline; aktivitet ukendt.';
 else if(t?.charging===true&&fresh(t.chargingMeasuredAt??t.receivedAt,now)||radio?.charging===true)ignition.detail='Trackeren oplader; aktivitet vurderes ikke.';
 else if(radio&&!radio.conflict&&radioAge>=0&&radioAge<3600000){
  ignition.state=radio.ignition?'on':'off';
  ignition.tone=radioAge<=300000?(radio.ignition?'good':'calm'):'stale';
  ignition.detail=(radioAge<=300000?'':'Sidst registreret: ')+(radio.ignition?'Aktivitet (ignitionOn)':'Ro (ignitionOff)')+' · målt '+radioAgeLabel+' siden. Vejledende trackersignal.';
  if(radioAge>300000)ignition.ageLabel=radioAgeLabel;
 }else ignition.detail='Aktivitet ukendt; afventer en ny ignition-status fra trackeren.';
 if(activity.indoorContext&&radio?.ignition===true){ignition.tone='unknown';ignition.detail+=' Hjemmets Wi-Fi er registreret, og GPS mangler. On alene tolkes derfor ikke som bevægelse; indendørs hvile vurderes særskilt.';}
 const signals=signalStatus(data,now);
 mobile.level=signals.mobile.level;
 mobile.detail=signals.mobile.value+' · '+signals.mobile.note;
 if(!offline&&signals.mobile.tone!=='unknown')mobile.tone=signals.mobile.tone==='poor'?'bad':'good';
 gps.detail=signals.satellite.value+' · '+gpsStatus(data,now).label;
 if(signals.satellite.tone==='unknown')gps.detail+='. Der er ingen frisk måling af satellitantal. En gemt GPS-position bekræfter ikke satellitkontakt nu.';
 const shown=displayPosition(data,now,profile);if(shown?.approximate&&shown.locationSource!=='homeWifi')gps.detail+='. '+approximateText(shown);
 if(!offline&&fresh(t?.receivedAt,now)){
  const p=data.position;
  if(t?.satellites===0||t?.gpsClockAhead||data.gpsUncertain||data.gpsProvisional)gps.tone='bad';
  else if(signals.satellite.tone!=='unknown'&&Number.isInteger(t?.satellites)&&t.satellites>=4&&p&&fresh(p.timestamp,now)&&p.valid!==false&&!p.approximate&&!gpsStatus(data,now).waiting)gps.tone='good';
 }
 const w=homeWifiStatus(data,profile.homeWifi,now),strongest=w.points[0];
 const age=Number.isFinite(w.at)?now-w.at:null,dated=!offline&&!w.fresh&&strongest&&age>=0&&age<3600000;
 const ageLabel=age===null?'':age<60000?Math.floor(age/1000)+' sek.':Math.floor(age/60000)+' min.';
 wifi.level=(w.fresh||dated)&&strongest?(strongest.rssi>=-50?3:strongest.rssi>=-75?2:1):0;
 wifi.detail=!w.config.macs.length?'Hjemmets Wi-Fi er ikke sat op':dated?'Sidst målt: '+strongest.rssi+' dBm · '+ageLabel+' siden · afventer ny scanning':!w.fresh?'Ingen frisk Wi-Fi-måling'+(strongest&&age!==null?' · sidst målt '+strongest.rssi+' dBm, '+ageLabel+' siden':''):strongest?strongest.rssi+' dBm · hjemmets Wi-Fi registreret':'Hjemmets Wi-Fi ikke set i seneste scanning; det beviser ikke, at trackeren er udenfor.';
 if(homeWifiPosition(data,profile,now))wifi.detail+='. Placeringen er anslået ved hjemmet. Cirkelradius 20 m er valgt til visningen og er ikke en målt præcision.';
 if(dated){wifi.tone='stale';wifi.ageLabel=ageLabel;}
 else if(w.config.macs.length&&w.fresh)wifi.tone=strongest&&strongest.rssi>=-75?'good':'bad';
 if(!offline&&fresh(t?.batteryMeasuredAt??t?.receivedAt,now,900000)&&Number.isFinite(t?.battery)&&t.battery>=0&&t.battery<=100){battery.tone=t.battery>20?'good':'bad';battery.detail=t.battery+' %';battery.percent=t.battery;}
 else battery.detail='Batteristatus ukendt eller for gammel';
 if(!offline&&fresh(t?.chargingMeasuredAt??t?.receivedAt,now)&&typeof t?.charging==='boolean'){charging.tone=t.charging?'good':'bad';charging.detail=t.charging?'Oplader':'Oplader ikke';}
 else charging.detail='Opladningsstatus ukendt eller for gammel';
 battery.charging=data.device.status==='online'&&charging.tone==='good';
 if(battery.charging)battery.tone='good';
 if(charging.tone!=='unknown')battery.detail+=' · '+charging.detail;
 return items;
}
function statusIcon(s){
 const svg=paths=>'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
 if(s.key==='ignition')return svg('<circle cx="12" cy="12" r="9"/>'+(s.state==='on'?'<path d="M10 7.5 16 12l-6 4.5Z" fill="currentColor" stroke="none"/>':s.state==='off'?'<path d="M9 8v8M15 8v8"/>':'<path d="M8 12h8"/>'));
 if(s.key==='battery')return svg('<rect x="1" y="6" width="19" height="12" rx="3"/><path d="M23 10v4"/>'+(s.charging&&s.percent!==100?[0,1,2].map(i=>'<rect class="battery-charge-step battery-charge-step-'+i+'" x="'+(3+i*5.2)+'" y="8" width="4" height="8" rx=".7" fill="currentColor" stroke="none"/>').join(''):Number.isFinite(s.percent)?'<rect x="3" y="8" width="'+Math.max(0,Math.min(100,s.percent))*15/100+'" height="8" rx="1" fill="currentColor" stroke="none"/>':'<path d="M7 12h7" opacity=".4"/>'));
 if(s.key==='mobile')return svg([0,1,2,3].map(i=>'<path d="M'+(3+i*6)+' 20v-'+(3+i*5)+'" stroke-width="3.5" opacity="'+(s.tone!=='unknown'&&i<(s.level||0)?1:.22)+'"/>').join(''));
 if(s.key==='wifi')return svg(['<circle cx="12" cy="20" r="1" fill="currentColor" stroke="none"/>','<path d="M8.5 16a5.5 5.5 0 0 1 7 0"/>','<path d="M5 12a11 11 0 0 1 14 0"/>','<path d="M2 8a16 16 0 0 1 20 0"/>'].map((path,i)=>'<g opacity="'+(s.tone!=='unknown'&&i<=(s.level||0)?1:.22)+'">'+path+'</g>').join(''));
 return icon(s.symbol,21);
}
export const statusHelp={
 ignition:'Trackeraktivitet bruger ignitionOn som tegn på aktivitet og ignitionOff som tegn på ro, også uden GPS. Grønt playtegn betyder et On-signal, som bruges til aktivitet. Gråt playtegn med hjemme-Wi-Fi uden GPS betyder, at On ikke bekræfter bevægelse; indendørs ro vurderes særskilt. Blåt pausesymbol betyder ro. Efter fem minutter vises sidste status dæmpet gult med alder; efter en time, ved konflikt, offline eller opladning er aktiviteten ukendt. Det er et vejledende signal fra trackeren og beviser ikke, at Loui går eller sover.',

 sleep:'Månen viser mulig hvile ud fra mindst 15 minutters lav GPS-hastighed og positioner inden for 25 meter. Trackeren skal være markeret som påsat og må ikke oplade. Grøn betyder et frisk estimat – ikke målt søvn. Grå betyder, at hvile ikke kan vurderes. En gammel dvalerapport beviser ikke aktuel hvile. Uden hjemme-Wi-Fi-alternativet har ignitionOn forrang. Ved løbende hjemme-Wi-Fi uden GPS nulstiller On alene ikke hvile.',
 active:'Pulsen viser GPS-vurderet bevægelse. Grøn kræver to friske målinger med hastighed og forskydning. Grå betyder, at bevægelse ikke kan bekræftes; det beviser ikke hvile. Rød betyder offline. At trackeren sender rapporter, er ikke i sig selv bevægelse.',
 gps:'Satellitten viser, om appen har en frisk, godkendt GPS-position. Grøn er en brugbar position. Rød kan betyde nul satellitter, tidsfejl eller en position, der afventer godkendelse. Antallet af satellitter er ikke i sig selv et mål for præcision.',
 mobile:'Stregerne viser trackerens mobilnet, ikke telefonens. Grøn betyder et brugbart rapporteret signal, rød et svagt signal. Antallet af streger følger RSSI. Manglende, gammel eller ukendt signalskala vises grå.',
 wifi:'Buerne viser styrken af hjemmets valgte Wi-Fi-punkter i trackerens seneste scanning. Grøn betyder mindst ét punkt med signal på mindst −75 dBm. Rød betyder svagere signal eller ingen af hjemmets punkter i en frisk scanning. Det beviser ikke, at trackeren er udenfor. Dæmpet gul med alder viser sidste kendte signal i op til en time, mens vi afventer ny scanning. Grå betyder manglende opsætning, en manglende måling, en måling på mindst en time eller en offline tracker. Den daterede måling beviser ikke aktuel Wi-Fi-dækning.',
 battery:'Under opladning fyldes batteriets streger i en animation. Animationen viser opladning, ikke en målt stigning i procent. Ved 100 % vises et fuldt batteri uden bevægelse. Ellers følger batteriets fyld den målte procent. Grøn betyder opladning eller over 20 %. Uden opladning betyder rød 20 % eller derunder. Grå betyder, at målingen mangler, er gammel eller at trackeren er offline.',
 charging:'Lynet viser opladning. Grøn betyder oplader. Rød betyder oplader ikke — det er normalt, når trackeren er på dyret eller genstanden, og er ikke i sig selv en fejl. Grå betyder ukendt eller gammel oplysning.'
};
export function createProfileStatusHelp(doc){
 const dialog=doc.createElement('dialog');dialog.className='sheet profile-status-help';dialog.setAttribute('aria-labelledby','profile-status-help-title');
 const head=doc.createElement('div');head.className='sheet-head';
 const title=doc.createElement('h2');title.id='profile-status-help-title';
 const close=doc.createElement('button');close.type='button';close.className='icon-button';close.setAttribute('aria-label','Luk forklaring');close.textContent='×';
 const current=doc.createElement('p');current.className='profile-status-current';current.setAttribute('aria-live','polite');
 const explanation=doc.createElement('p'),legend=doc.createElement('p');legend.className='hint';legend.textContent='Farven gælder dette symbol. Grå betyder ukendt eller for gammel måling.';
 head.append(title,close);dialog.append(head,current,explanation,legend);doc.body.append(dialog);
 close.onclick=()=>dialog.close();dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 let key=null,profileId=null;
 function fill(status,profile){title.textContent=profile.name+' · '+status.label;current.textContent='Aktuelt: '+status.detail;current.dataset.tone=status.tone;explanation.textContent=statusHelp[status.key];}
 return {show(status,profile){key=status.key;profileId=profile.id;fill(status,profile);if(!dialog.open)dialog.showModal();},update(data,profile){if(!dialog.open)return;if(!profile||profile.id!==profileId){dialog.close();return;}const s=profileStatuses(data,profile).find(s=>s.key===key);if(s)fill(s,profile);},close(){if(dialog.open)dialog.close();}};
}
export function renderProfileStatus(root,data,profile,now=Date.now(),onExplain=null){
 const statuses=profileStatuses(data,profile,now).filter(s=>s.key!=='charging'),doc=root.ownerDocument;
 const previous=Array.from(root.children||[]);
 const elements=statuses.map((s,i)=>{
  const el=previous[i]||doc.createElement('button');el.type='button';el.className='profile-status-icon';el.dataset.tone=s.tone;el.dataset.charging=s.charging?'true':'false';
  el.setAttribute('aria-label',s.label+': '+s.detail+'. Vis forklaring');el.setAttribute('aria-haspopup','dialog');el.title=s.label+': '+s.detail;
  const markup=statusIcon(s)+(s.ageLabel?'<span class="profile-status-age">'+s.ageLabel+'</span>':'');if(el._statusMarkup!==markup){el.innerHTML=markup;el._statusMarkup=markup;}
  el.onclick=()=>onExplain?.(s,profile);return el;
 });
 // The age clock runs every second. Preserve SVG nodes so charging animations
 // can finish their cycle and keyboard focus stays on the selected icon.
 if(previous.length!==elements.length)root.replaceChildren(...elements);
 root.hidden=!profile?.trackerId;
}
