import {createMapCompass} from './map-compass.js';

const svg=path=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
export function createMapFullscreen({root=document,win=window,resized=()=>{},notice=()=>{}}={}){
 const card=root.querySelector('#kort .map-card'),bar=root.querySelector('.profile-bar'),page=root.querySelector('#kort'),app=root.querySelector('.app');
 if(!card||!bar||!page||!app)return null;
 const doc=card.ownerDocument,top=card.querySelector('.map-top'),quick=card.querySelector('.map-quick-actions');
 const button=doc.createElement('button');button.type='button';button.id='map-fullscreen-open';button.className='map-fullscreen-open';button.title='Vis kort i fuldskærm';button.setAttribute('aria-label',button.title);button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','map-fullscreen-sheet');
 button.innerHTML=svg('<path d="M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5"/>');card.append(button);
 const exit=doc.createElement('button');exit.type='button';exit.className='map-fullscreen-exit';exit.setAttribute('aria-label','Luk fuldskærm');exit.title='Luk fuldskærm';exit.innerHTML=svg('<path d="m6 6 12 12M18 6 6 18"/>');exit.hidden=true;card.append(exit);
 const sheet=doc.createElement('section');sheet.id='map-fullscreen-sheet';sheet.className='map-fullscreen-sheet';sheet.setAttribute('aria-label','Valgt profil og kortfunktioner');sheet.hidden=true;
 const minimize=doc.createElement('button');minimize.type='button';minimize.className='map-sheet-minimize';minimize.setAttribute('aria-controls','map-fullscreen-content');minimize.setAttribute('aria-expanded','true');minimize.setAttribute('aria-label','Minimér infopanel');minimize.innerHTML='<span>Minimér info</span>'+svg('<path d="m6 9 6 6 6-6"/>');
 const content=doc.createElement('div');content.id='map-fullscreen-content';content.className='map-fullscreen-content';
 const more=doc.createElement('button');more.type='button';more.className='map-sheet-toggle';more.textContent='Flere oplysninger';more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls','map-fullscreen-details');
 const details=doc.createElement('div');details.id='map-fullscreen-details';details.className='map-fullscreen-details';details.hidden=true;
 const note=doc.createElement('p');note.className='hint';note.textContent='Tryk på et statusikon for detaljer. Skift profil ved at trykke på navnet.';details.append(note);
 for(const [id,label] of [['map-fence','Hjemmeområde'],['map-trips','Ture og historik']]){
  const b=doc.createElement('button');b.type='button';b.className='outline-button';b.textContent=label;b.addEventListener('click',()=>{close();root.querySelector('#'+id)?.click();});details.append(b);
 }
 content.append(more,details);sheet.append(minimize,content);card.append(sheet);
 const compass=createMapCompass({root:card,win,notice});compass.element.hidden=true;card.append(compass.element);
 let opened=false,minimized=false,focusBefore=null,scroll=0,restore=[],inert=[],frame=0;
 const stash=node=>{if(!node)return;const marker=doc.createComment('fullscreen return');node.before(marker);restore.push(()=>{marker.replaceWith(node);});};
 function fit(){
  if(!opened)return;
  const viewport=win.visualViewport;
  card.style.setProperty('--fullscreen-height',(viewport?.height||win.innerHeight)+'px');
  card.style.setProperty('--fullscreen-top',(viewport?.offsetTop||0)+'px');
  card.style.setProperty('--fullscreen-left',(viewport?.offsetLeft||0)+'px');
  card.style.setProperty('--fullscreen-width',(viewport?.width||win.innerWidth)+'px');
  const clearance=card.getBoundingClientRect().bottom-sheet.getBoundingClientRect().top;
  card.style.setProperty('--fullscreen-sheet-clearance',Math.ceil(clearance)+'px');
  resized();
 }
 const schedule=()=>{if(!frame)frame=win.requestAnimationFrame(()=>{frame=0;fit();});};
 function open(){
  if(opened||page.hidden||card.classList.contains('tab-hidden')||bar.hidden||app.hidden)return;
  opened=true;focusBefore=doc.activeElement;scroll=win.scrollY;
  setMinimized(true);stash(bar);content.prepend(bar);if(quick){stash(quick);content.insertBefore(quick,more);}
  // Inert siblings up to the body while retaining the real map and its handlers.
  for(let branch=card;branch&&branch!==doc.body;branch=branch.parentElement)for(const e of branch.parentElement?.children||[]){if(e!==branch&&e.tagName!=='DIALOG'&&!e.inert){inert.push(e);e.inert=true;}}
  doc.body.classList.add('map-fullscreen-active');card.classList.add('is-fullscreen');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label','Kort i fuldskærm');
  sheet.hidden=false;exit.hidden=false;compass.element.hidden=false;button.hidden=true;button.setAttribute('aria-expanded','true');compass.start();fit();exit.focus({preventScroll:true});
 }
 function close({focus=true}={}){
  if(!opened)return;opened=false;setMinimized(false);compass.stop();for(const e of inert)e.inert=false;inert=[];
  for(const fn of restore.reverse())fn();restore=[];
  doc.body.classList.remove('map-fullscreen-active');card.classList.remove('is-fullscreen');for(const a of ['role','aria-modal','aria-label'])card.removeAttribute(a);
  sheet.hidden=true;exit.hidden=true;compass.element.hidden=true;button.hidden=false;button.setAttribute('aria-expanded','false');details.hidden=true;more.textContent='Flere oplysninger';more.setAttribute('aria-expanded','false');
  for(const name of ['height','top','left','width','sheet-clearance'])card.style.removeProperty('--fullscreen-'+name);
  win.scrollTo({top:scroll,behavior:'instant'});if(focus)(focusBefore?.isConnected&&focusBefore.getClientRects().length?focusBefore:button).focus({preventScroll:true});resized();
 }
 function setMinimized(value){
  minimized=value;content.hidden=value;sheet.classList.toggle('is-minimized',value);
  minimize.setAttribute('aria-expanded',String(!value));minimize.setAttribute('aria-label',value?'Vis infopanel':'Minimér infopanel');
  minimize.innerHTML='<span>'+(value?'Vis info':'Minimér info')+'</span>'+svg(value?'<path d="m6 15 6-6 6 6"/>':'<path d="m6 9 6 6 6-6"/>');
  if(value){details.hidden=true;more.textContent='Flere oplysninger';more.setAttribute('aria-expanded','false');sheet.scrollTop=0;}
  schedule();
 }
 minimize.addEventListener('click',()=>{if(opened)setMinimized(!minimized);});
 button.addEventListener('click',open);exit.addEventListener('click',()=>close());
 more.addEventListener('click',()=>{details.hidden=!details.hidden;more.setAttribute('aria-expanded',String(!details.hidden));more.textContent=details.hidden?'Flere oplysninger':'Færre oplysninger';schedule();});
 function keydown(e){
  if(!opened||doc.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){e.preventDefault();close();return;}
  if(e.key!=='Tab')return;
  const items=[...card.querySelectorAll('button:not([disabled]),select:not([disabled]),a[href],input:not([disabled]),[tabindex="0"]')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]'));
  const first=items[0],last=items.at(-1);
  if(e.shiftKey&&(doc.activeElement===first||!card.contains(doc.activeElement))){e.preventDefault();last?.focus();}
  else if(!e.shiftKey&&(doc.activeElement===last||!card.contains(doc.activeElement))){e.preventDefault();first?.focus();}
 }
 doc.addEventListener('keydown',keydown);
 const observer=new win.ResizeObserver(schedule);observer.observe(sheet);
 const visibility=new win.MutationObserver(()=>{if(opened&&(page.hidden||app.hidden||bar.hidden||card.classList.contains('tab-hidden')))close({focus:false});});
 for(const e of [page,app,bar,card])visibility.observe(e,{attributes:true,attributeFilter:['hidden','class']});
 win.addEventListener('resize',schedule);win.visualViewport?.addEventListener('resize',schedule);win.visualViewport?.addEventListener('scroll',schedule);
 return {open,close,get active(){return opened;},destroy(){close();compass.destroy();observer.disconnect();visibility.disconnect();doc.removeEventListener('keydown',keydown);win.removeEventListener('resize',schedule);win.visualViewport?.removeEventListener('resize',schedule);win.visualViewport?.removeEventListener('scroll',schedule);if(frame)win.cancelAnimationFrame(frame);button.remove();exit.remove();sheet.remove();compass.element.remove();}};
}
