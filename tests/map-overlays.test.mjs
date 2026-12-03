import {test} from 'node:test';
import assert from 'node:assert/strict';
import {overlayRoute,heatmapAnalysis,cleanOverlayOptions,TRAIL_COLORS} from '../packages/shared/map-overlays.js';
import {loadOverlayOptions,createMapOverlayControls} from '../dist/src/features/map-overlay-controls.js';
const now=Date.parse('2026-12-03T11:00:00Z');
const point=(minute,extra={})=>({lat:56.5564,lon:8.3298,timestamp:now+minute*60000,valid:true,satellites:12,charging:false,speedKph:0,...extra});
test('trail window uses report time, bounds today in Danish time and excludes future reports',()=>{
 const points=[point(-180),point(-31),point(-30),point(-10),point(0),point(1)];
 assert.deepEqual(overlayRoute(points,{now,trailMinutes:30}).points.map(p=>p.timestamp),[-30,-10,0].map(m=>now+m*60000));
 const afterMidnight=Date.parse('2026-12-03T23:10:00Z');
 assert.equal(overlayRoute([point(0),{...point(0),timestamp:afterMidnight-5*60000}],{now:afterMidnight}).points.length,1);
 assert.equal(overlayRoute([point(-1440),point(-1439)],{now,history:true}).points.length,2);
});
test('GPS-only trail keeps gaps and barriers rather than connecting Wi-Fi estimates or invalid fixes',()=>{
 for(const extra of [{approximate:true},{valid:false},{satellites:0},{locationSource:'homeWifi'},{lat:999}]){
  const analysis=overlayRoute([point(-4),point(-3,extra),point(-2)],{now});assert.equal(analysis.points.length,2);assert.equal(analysis.segments.length,2,JSON.stringify(extra));
 }
 assert.equal(overlayRoute([point(-30),point(-2)],{now}).segments.length,2);
});
test('duplicate and unordered reports cannot inflate residence time',()=>{
 const analysis=overlayRoute([point(-1),point(-3),point(-2),point(-2),point(-1)],{now});
 const heat=heatmapAnalysis(analysis.points);assert.equal(heat.seconds,120);assert.equal(heat.pairs,2);assert.ok(heat.cells.length);
 assert.equal(heatmapAnalysis(overlayRoute(Array.from({length:20},()=>point(-2)),{now}).points).seconds,0);
});
test('dwell weighting stays stable with different reporting intervals',()=>{
 const dense=Array.from({length:11},(_,i)=>point(-10+i)),sparse=[point(-10),point(-5),point(0)];
 assert.equal(heatmapAnalysis(dense).seconds,600);assert.equal(heatmapAnalysis(sparse).seconds,600);
 assert.equal(heatmapAnalysis([point(-10),point(0)]).seconds,300,'a pair never fills more than five minutes');
});
test('missing reports, charging, route breaks and displacement do not invent GPS dwell',()=>{
 for(const extra of [{timestamp:now+60*60000},{charging:true},{breakBefore:true},{lat:56.5574},{speedKph:3},{approximate:true},{satellites:0}]){
  assert.equal(heatmapAnalysis([point(-1),point(0,extra)]).seconds,0,JSON.stringify(extra));
 }
 assert.equal(heatmapAnalysis([point(-60)]).seconds,0);
});
test('map preferences validate stored values and work without storage access',()=>{
 assert.deepEqual(cleanOverlayOptions({trailMinutes:-1,trailColor:'javascript:bad'}),{trailMinutes:30,trailColor:TRAIL_COLORS.orange});
 assert.deepEqual(loadOverlayOptions({getItem:()=>'{broken'}),cleanOverlayOptions());
 assert.deepEqual(loadOverlayOptions({getItem:()=>'{"trailMinutes":10,"trailColor":"#347bd1"}'}),{trailMinutes:10,trailColor:TRAIL_COLORS.blue});
 assert.deepEqual(loadOverlayOptions({getItem(){throw Error();}}),cleanOverlayOptions());
});
test('heatmap hides the overview banner, and route-only mode restores its status',()=>{
 const field=()=>({value:'',listeners:{},addEventListener(k,v){this.listeners[k]=v;}}),period=field(),color=field(),status={textContent:'',hidden:true};
 const controls=createMapOverlayControls({root:{querySelector:s=>({'#trail-period':period,'#trail-color':color,'#map-overlay-status':status}[s])}});
 const data={source:'traccar'};
 const result={analysis:{points:[point(-1),point(0)]},heat:{pairs:1,seconds:60}};
 controls.status(result,data,{showRoute:true});
 assert.equal(status.hidden,false);
 assert.match(status.textContent,/2 GPS-punkter/);
 for(const showRoute of [true,false]){
  controls.status(result,data,{showRoute,showHeatmap:true});
  assert.equal(status.hidden,true);
  assert.equal(status.textContent,'');
 }
 controls.status(null,{...data,historyAvailable:false},{showRoute:true});
 assert.equal(status.hidden,false);
 assert.match(status.textContent,/kunne ikke hentes/);
 controls.status(null,{source:'demo',historyTruncated:true},{showRoute:true});
 assert.match(status.textContent,/Eksempeldata.*Ingen.*Begrænset/);
 controls.status(null,{},{});assert.equal(status.hidden,true);assert.equal(status.textContent,'');
});
