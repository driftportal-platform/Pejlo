import {validPoint,distance} from './geo.js';
import {routeAnalysis,danishDate,historyRange} from './history.js';
export const TRAIL_PERIODS=[10,30,60,180,0];
export const TRAIL_COLORS={orange:'#ef7c32',green:'#216d4a',blue:'#347bd1',purple:'#8656ba',red:'#bd4148'};
export const cleanOverlayOptions=value=>({trailMinutes:TRAIL_PERIODS.includes(value?.trailMinutes)?value.trailMinutes:30,trailColor:Object.values(TRAIL_COLORS).includes(value?.trailColor)?value.trailColor:TRAIL_COLORS.orange});
export const trailPeriodLabel=minutes=>({10:'Seneste 10 min.',30:'Seneste 30 min.',60:'Seneste time',180:'Seneste 3 timer',0:'I dag'}[minutes]||'I dag');
// Reports are already filtered by the server. Keep barriers when an explicitly
// invalid/approximate or charging fix occurs; never turn display Wi-Fi into a trail.
export function overlayRoute(points,{trailMinutes=0,now=Date.now(),history=false}={}){
 const from=history?-Infinity:Math.max(historyRange(danishDate(now),danishDate(now),now).from,trailMinutes>0?now-trailMinutes*60000:-Infinity);
 const rows=[...(points||[])].filter(p=>Number.isFinite(p?.timestamp)).sort((a,b)=>a.timestamp-b.timestamp);
 const valid=[];let barrier=false,lastTime=null;
 for(const p of rows){
  if(p.timestamp<from||p.timestamp>now)continue;
  if(!validPoint(p)||p.lat===0&&p.lon===0||p.valid===false||p.approximate||p.locationSource==='homeWifi'||p.satellites===0){barrier=true;continue;}
  if(p.timestamp===lastTime)continue;
  valid.push({...p,...(barrier?{breakBefore:true}:{})});barrier=false;lastTime=p.timestamp;
 }
 return routeAnalysis(valid);
}
// Estimate only time bracketed by nearby GPS fixes, capped at five minutes.
// A missing report, a route break or charging cannot accumulate extra residence.
export function heatmapAnalysis(points){
 const cells=new Map();let seconds=0,pairs=0;
 function add(p,weight){
  const latCell=Math.floor(p.lat*111195/20),lat=(latCell+.5)*20/111195,scale=111195*Math.max(.01,Math.cos(lat*Math.PI/180));
  const lonCell=Math.floor(p.lon*scale/20),key=latCell+':'+lonCell;
  const cell=cells.get(key)||{lat,lon:(lonCell+.5)*20/scale,seconds:0};cell.seconds+=weight;cells.set(key,cell);
 }
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dt=(b.timestamp-a.timestamp)/1000;
  if(!validPoint(a)||!validPoint(b)||a.approximate||b.approximate||a.valid===false||b.valid===false||a.satellites===0||b.satellites===0||a.charging===true||b.charging===true||b.breakBefore||dt<=0||dt>600||distance(a,b)>30||a.speedKph>2||b.speedKph>2)continue;
  const weight=Math.min(dt,300);add(a,weight/2);add(b,weight/2);seconds+=weight;pairs++;
 }
 const values=[...cells.values()];return {cells:values,seconds,pairs,max:Math.max(0,...values.map(c=>c.seconds))};
}
