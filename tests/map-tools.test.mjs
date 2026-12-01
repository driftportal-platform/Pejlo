import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindMapTools,createMapTools} from '../apps/web/src/features/map-tools.js';
function fixture(){
 const element=()=>({attrs:{},handlers:[],setAttribute(k,v){this.attrs[k]=v;},addEventListener(type,fn,capture=false){this.handlers.push({type,fn,capture});},fire(type,event={},capture=false){for(const h of this.handlers)if(h.type===type&&h.capture===capture)h.fn(event);}});
 const button=element(),dialog=element(),closeButton=element();dialog.open=false;dialog.showModal=()=>dialog.open=true;dialog.close=()=>{dialog.open=false;dialog.fire('close');};
 const tools=bindMapTools({button,dialog,closeButton});return {button,dialog,closeButton,tools};
}
test('map tools open and close with accessible state, backdrop and native dialog close events',()=>{
 const f=fixture();assert.equal(f.button.attrs['aria-expanded'],'false');f.button.fire('click');assert.equal(f.dialog.open,true);assert.equal(f.button.attrs['aria-expanded'],'true');
 f.closeButton.fire('click');assert.equal(f.dialog.open,false);assert.equal(f.button.attrs['aria-expanded'],'false');
 f.button.fire('click');f.dialog.fire('click',{target:f.dialog});assert.equal(f.dialog.open,false);
 f.button.fire('click');f.tools.close();assert.equal(f.button.attrs['aria-expanded'],'false');
});
test('map actions close before existing handlers while position requests and view controls remain open',()=>{
 for(const id of ['center-loui','map-fence','map-trips','map-pause','fit-route','set-map-home']){
  const f=fixture();f.button.fire('click');const target={closest:()=>({id})};f.dialog.fire('click',{target},true);assert.equal(f.dialog.open,false,id+' must reveal the map or next dialog before its handler');
 }
 for(const id of ['', 'show-route','show-home','follow-tracker']){const f=fixture();f.button.fire('click');f.dialog.fire('click',{target:{closest:()=>({id})}},true);assert.equal(f.dialog.open,true);}
});

test('map menu reuses rest settings while the existing toggle moves below Find',()=>{
 const doc={createElement(tag){return {tag,children:[],handlers:{},attrs:{},className:'',classList:{add(){}},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,v){this.handlers[k]=v;},append(...nodes){for(const node of nodes){node.parent?.children.splice(node.parent.children.indexOf(node),1);node.parent=this;this.children.push(node);}},prepend(node){this.append(node);this.children.unshift(this.children.pop());},insertBefore(node,before){this.append(node);this.children.pop();this.children.splice(this.children.indexOf(before),0,node);}};}};
 doc.body=doc.createElement('body');
 const page=doc.createElement('section');page.ownerDocument=doc;
 const map=doc.createElement('div'),top=doc.createElement('div'),find=doc.createElement('button'),fit=doc.createElement('button'),rest=doc.createElement('section'),toggle=doc.createElement('button');rest.hidden=false;
 const handler=()=>{};toggle.onclick=handler;toggle.disabled=true;rest.append(toggle);top.append(find,fit);map.append(top);page.append(map,rest);
 const follow=doc.createElement('label'),input={closest:()=>follow},actions=doc.createElement('div'),bottom=doc.createElement('div'),options=doc.createElement('details');
 const selectors={'.map-card':map,'.map-actions':actions,'.map-bottom':bottom,'.map-options':options,'#follow-tracker':input,'#manual-rest':rest};
 page.querySelector=s=>selectors[s];map.querySelector=s=>({'.map-top':top,'#find':find}[s]);rest.querySelector=s=>s==='[data-rest-toggle]'?toggle:null;
 const tools=createMapTools({querySelector:()=>page});assert.ok(tools);
 const dialog=doc.body.children[0],quick=top.children[0];
 assert.equal(quick.className,'map-quick-actions');assert.deepEqual(quick.children,[find,toggle]);assert.equal(toggle.onclick,handler);assert.equal(toggle.disabled,true);
 assert.equal(rest.parent,dialog);assert.ok(!page.children.includes(rest));assert.equal(rest.children[0].textContent,'Hvile');assert.equal(toggle.hidden,false);
});
