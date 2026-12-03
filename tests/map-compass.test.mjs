import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compassDirection,createMapCompass} from '../apps/web/src/features/map-compass.js';
function fixture({permission=async()=>true}={}){
 const element=()=>({attrs:{},dataset:{},listeners:{},textContent:'',setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,v){this.listeners[k]=v;}});
 const button=element(),needle=element(),value=element(),caption=element();button.querySelector=s=>({'.compass-needle':needle,'.compass-value':value,'.compass-caption':caption}[s]);
 const doc={hidden:false,listeners:{},createElement:()=>button,addEventListener(k,v){this.listeners[k]=v;},removeEventListener(k){delete this.listeners[k];}};
 const timers=new Set(),win={setInterval(fn){timers.add(fn);return fn;},clearInterval(fn){timers.delete(fn);}};let heading,stops=0,requests=0;
 const compass=createMapCompass({root:doc,win,sensor:(p,e,h)=>{heading=h;return {compass(){requests++;return permission(e);},stop(){stops++;}};}});
 return {compass,button,needle,value,caption,doc,timers,heading:h=>heading(h),click:()=>button.listeners.click(),get stops(){return stops;},get requests(){return requests;}};
}
test('compass handles headings across north and Danish cardinal directions',()=>{
 for(const [h,label] of [[0,'N'],[359,'N'],[360,'N'],[-90,'V'],[45,'NØ'],[90,'Ø'],[180,'S'],[270,'V']])assert.equal(compassDirection(h),label);
});
test('map compass asks only on a press and shows measured phone direction with the map north-up',async()=>{
 const f=fixture();f.compass.start();assert.equal(f.requests,0);assert.equal(f.value.textContent,'Nord op');
 await f.click();f.heading(90);assert.equal(f.value.textContent,'Ø · 90°');assert.equal(f.needle.attrs.transform,'rotate(90 60 60)');assert.match(f.button.attrs['aria-label'],/Kortet har nord op/);
 await f.click();assert.equal(f.value.textContent,'Nord op');assert.equal(f.button.attrs['aria-pressed'],'false');assert.ok(f.stops>0);
});
test('denied permission and expired sensor readings keep a clear north-up fallback',async()=>{
 const denied=fixture({permission:async error=>{error('afvist');return false;}});denied.compass.start();await denied.click();denied.heading(90);assert.equal(denied.value.textContent,'Nord op');
 const f=fixture();f.compass.start();await f.click();f.heading(180);assert.equal(f.value.textContent,'S · 180°');
 const original=Date.now;try{const later=Date.now()+11000;Date.now=()=>later;for(const tick of f.timers)tick();assert.equal(f.value.textContent,'Nord op');assert.equal(f.button.dataset.live,'false');}finally{Date.now=original;}
});
test('closing while a permission dialog is pending stops a late sensor subscription',async()=>{
 let resolve;const f=fixture({permission:()=>new Promise(r=>resolve=r)});f.compass.start();const pending=f.click();f.compass.stop();resolve(true);await pending;
 assert.equal(f.button.attrs['aria-pressed'],'false');assert.equal(f.value.textContent,'Nord op');assert.equal(f.timers.size,0);assert.ok(f.stops>=2);
});
test('hiding the app stops direction collection; returning does not restart without a press',async()=>{
 const f=fixture();f.compass.start();await f.click();f.heading(180);f.doc.hidden=true;f.doc.listeners.visibilitychange();f.heading(90);
 assert.equal(f.value.textContent,'Nord op');assert.equal(f.button.attrs['aria-pressed'],'false');assert.equal(f.requests,1);
 f.compass.destroy();assert.equal(f.timers.size,0);assert.equal(f.doc.listeners.visibilitychange,undefined);
});
