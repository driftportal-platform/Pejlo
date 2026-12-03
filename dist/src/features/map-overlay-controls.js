import {cleanOverlayOptions,trailPeriodLabel} from '../shared/map-overlays.js';
const KEY='pejlo-map-overlays';
export function loadOverlayOptions(storage){try{return cleanOverlayOptions(JSON.parse((storage??globalThis.localStorage)?.getItem(KEY)||'{}'));}catch{return cleanOverlayOptions();}}
export function createMapOverlayControls({root=document,changed=()=>{}}={}){
 const period=root.querySelector('#trail-period'),color=root.querySelector('#trail-color'),status=root.querySelector('#map-overlay-status');if(!period||!color||!status)return null;
 const saved=loadOverlayOptions();period.value=String(saved.trailMinutes);color.value=saved.trailColor;
 const options=()=>cleanOverlayOptions({trailMinutes:Number(period.value),trailColor:color.value});
 const update=()=>{try{localStorage.setItem(KEY,JSON.stringify(options()));}catch{}changed();};
 period.addEventListener('change',update);color.addEventListener('change',update);
 return {options,status(result,data,{showRoute,showHeatmap}){
  status.hidden=!showRoute&&!showHeatmap;if(status.hidden){status.textContent='';return;}
  const parts=[data.source==='demo'?'Eksempeldata':trailPeriodLabel(options().trailMinutes)];
  if(data.historyAvailable===false)parts.push('Historik kunne ikke hentes');
  else if(showHeatmap)parts.push(result?.heat?.pairs?`GPS-ophold · ca. ${Math.round(result.heat.seconds/60)} min. · grøn → rød`:'Ingen sammenhængende GPS-ophold');
  else parts.push(result?.analysis?.points.length?result.analysis.points.length+' GPS-punkter':'Ingen GPS-punkter');
  if(data.historyTruncated)parts.push('Begrænset historik');
  const text=parts.join(' · ');if(status.textContent!==text)status.textContent=text;
 }};
}
