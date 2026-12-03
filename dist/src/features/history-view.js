import {types} from './profiles.js';
import {danishDate,routeAnalysis} from '../shared/history.js';
import {advanceFence} from '../shared/fence-events.js';
import {formatDistance} from '../shared/geo.js';
import {createMap} from './maps.js';
export function createHistoryView({request,selected,layer,key,notice}){
 const $=s=>document.querySelector(s);let value=null,map=null,timer=null,generation=0;
 const time=stamp=>new Date(stamp).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen'});
 const stop=()=>{clearInterval(timer);timer=null;$('#history-play').textContent='Afspil';};
 function clear(){generation++;stop();value=null;map?.clear();$('#history-charging').checked=false;$('#history-heatmap').checked=false;$('#history-heatmap-status').hidden=true;$('#history-heatmap-status').textContent='';$('#history-charging-wrap').hidden=true;$('#timeline').replaceChildren();$('#history-summary').textContent='';$('#history-transitions').replaceChildren();$('#history-status').textContent='';$('#playback-time').textContent='';$('#history-slider').max=0;}
 function draw(position=null){if(!value)return;const showHeatmap=$('#history-heatmap').checked,result=map?.profile(value.profile,{source:'traccar',position,route:value.analysis.points},{showRoute:true,showHome:true,history:true,showHeatmap});const note=$('#history-heatmap-status');note.hidden=!showHeatmap;note.textContent=showHeatmap?(result?.heat?.pairs?'GPS-ophold: ca. '+Math.round(result.heat.seconds/60)+' minutter understøttet af nærliggende målinger. Grøn → rød viser relativt længere ophold. Datamangler tælles ikke.':'Ingen sammenhængende GPS-ophold i perioden.') : '';}
 function point(){if(!value)return;const p=value.analysis.points[+$('#history-slider').value];draw(p||null);$('#playback-time').textContent=p?time(p.timestamp):'';}
 async function load(){
  stop();const p=selected();if(!p?.trackerId){clear();$('#history-status').textContent='Tilknyt en tracker for at hente historik.';return;}
  const animal=Object.hasOwn(types,p.type)&&types[p.type].category==='dyr';$('#history-charging-wrap').hidden=!animal;
  const gen=++generation,id=p.id;$('#history-status').textContent='Henter historik…';map?.clear();value=null;$('#history-heatmap-status').hidden=true;$('#history-heatmap-status').textContent='';
  try{
   const data=await request('tracker?'+new URLSearchParams({identifier:p.trackerId,from:$('#history-from').value,to:$('#history-to').value,...(animal&&$('#history-charging').checked?{includeCharging:'1'}:{})}));
   if(gen!==generation||selected()?.id!==id)return;
   if(!data.historyAvailable)throw Error('Historikken kunne ikke hentes. Prøv igen.');
   const analysis=routeAnalysis(data.route);value={profile:structuredClone(p),analysis};
   if(!map)map=createMap('history-map',{notice});await map?.layer(layer(),key());if(gen!==generation)return;
   map?.profile(p,{...data,route:analysis.points,position:null},{showRoute:true,showHome:true,history:true,showHeatmap:$('#history-heatmap').checked});map?.fit(p,{...data,route:analysis.points,position:null});
   $('#history-status').textContent=analysis.points.length?'Perioden er hentet i dansk tid.':data.chargingExcluded?'Ingen turpunkter efter udeladelse af opladningspunkter.':'Ingen GPS-punkter i perioden. Testserverens historik kan være begrænset.';
   $('#history-summary').textContent=analysis.points.length+' punkter · '+formatDistance(analysis.meters)+' anslået · '+analysis.gaps.filter(g=>g.reason!=='charging').length+' huller over 10 minutter · '+(analysis.rejected+(data.gpsRejected||0))+' punkter frasorteret · '+(data.chargingExcluded||0)+' opladningspunkter udeladt'+(data.chargingIncluded?' · Kontrolvisning med opladningspunkter; distancen kan omfatte GPS-udsving.':'')+(data.historyTruncated?' · Kun de seneste 10.000 punkter vises.':'');
   $('#history-slider').max=Math.max(0,analysis.points.length-1);$('#history-slider').value=0;
   $('#timeline').replaceChildren();
   for(const gap of analysis.gaps){const el=document.createElement('p');el.className='history-gap';el.textContent=(gap.reason==='charging'?'Ruten er afbrudt hen over opladning: ':'Manglende spor: ')+time(gap.from)+' – '+time(gap.to);$('#timeline').append(el);}
   $('#history-transitions').replaceChildren();
   const text=document.createElement('p');text.className='hint';text.textContent='Passager er anslået ud fra det nu valgte område og de tilgængelige punkter. Området kan have været anderledes dengang. Afspilningen springer huller over. Opladningspunkter for dyreprofiler udelades som standard fra ruten og GPS-kilometer. Manglende data og opladning er ikke målt hvile. Kontrolvisningen medtager punkterne igen i denne rutevisning; motionsoversigten udelader dem fortsat. GPS-udsving under 5 m tælles ikke i afstanden; større drift kan stadig tælle med.';$('#history-transitions').append(text);
   if(p.homeConfirmed){let state={},previous=null;for(const pt of analysis.points){if(pt.breakBefore||(previous&&pt.timestamp-previous>600000))state={};previous=pt.timestamp;const r=advanceFence(p.home,{valid:true,latitude:pt.lat,longitude:pt.lon,fixTime:new Date(pt.timestamp).toISOString()},state,pt.timestamp);state=r.state;if(r.transition){const el=document.createElement('p');el.textContent=time(pt.timestamp)+' · '+(r.transition==='exit'?'Forlod området':'Tilbage i området');$('#history-transitions').append(el);}}}
   point();
  }catch(error){if(gen===generation){value=null;$('#history-status').textContent=error.message;$('#history-summary').textContent='';$('#history-transitions').replaceChildren();$('#timeline').replaceChildren();}}
 }
 $('#history-from').value=$('#history-to').value=danishDate();$('#history-from').max=$('#history-to').max=danishDate();
 $('#history-form').onsubmit=e=>{e.preventDefault();load();};
 $('#history-today').onclick=()=>{$('#history-from').value=$('#history-to').value=danishDate();load();};
 $('#history-yesterday').onclick=()=>{const day=new Date(Date.parse(danishDate())-86400000).toISOString().slice(0,10);$('#history-from').value=$('#history-to').value=day;load();};
 $('#history-charging').onchange=()=>load();
 $('#history-heatmap').onchange=()=>point();
 $('#route-history')?.addEventListener?.('toggle',()=>{if($('#route-history').open&&value){map?.resize?.();map?.fit(value.profile,{route:value.analysis.points,position:null});}});
 $('#history-slider').oninput=()=>{stop();point();};
 $('#history-play').onclick=()=>{if(timer){stop();return;}if(!value?.analysis.points.length)return notice('Hent først en periode med GPS-punkter.');if(+$('#history-slider').value>=+$('#history-slider').max)$('#history-slider').value=0;$('#history-play').textContent='Pause';timer=setInterval(()=>{const n=+$('#history-slider').value+1;if(n>+$('#history-slider').max){stop();return;}$('#history-slider').value=n;point();},500);};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 return {load,clear,stop,resize(){map?.resize?.();}};
}

