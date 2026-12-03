import {createLocation} from './location.js';

export const compassDirection=heading=>['N','NØ','Ø','SØ','S','SV','V','NV'][Math.round(((heading%360+360)%360)/45)%8];
// The map stays north-up. Only the phone needle turns; no map rotation is implied.
export function createMapCompass({root=document,win=window,notice=()=>{},sensor=createLocation}={}){
 const doc=root.ownerDocument||root,button=doc.createElement('button');
 button.type='button';button.className='map-compass';button.setAttribute('aria-pressed','false');
 const ticks=Array.from({length:36},(_,i)=>`<path d="M60 ${i%3?7:4}v${i%3?4:8}" transform="rotate(${i*10} 60 60)"/>`).join('');
 button.innerHTML=`<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="compass-disc" cx="60" cy="60" r="58"/><g class="compass-ticks">${ticks}</g><g class="compass-letters"><text x="60" y="25" class="compass-north">N</text><text x="97" y="64">Ø</text><text x="60" y="104">S</text><text x="23" y="64">V</text></g><g class="compass-needle"><path d="M60 32 67 63 60 58 53 63Z" class="compass-tip"/><path d="M60 88 53 57 60 62 67 57Z" class="compass-tail"/><circle cx="60" cy="60" r="4"/></g></svg><span class="compass-value">Nord op</span><span class="compass-caption">Tryk for kompas</span>`;
 const needle=button.querySelector('.compass-needle'),value=button.querySelector('.compass-value'),caption=button.querySelector('.compass-caption');
 let active=false,enabled=false,pending=false,at=0,heading=null,timer=null,generation=0;
 function paint(){
  const fresh=active&&enabled&&heading!==null&&Date.now()-at<=10000;
  needle.setAttribute('transform',`rotate(${fresh?heading:0} 60 60)`);
  value.textContent=fresh?`${compassDirection(heading)} · ${Math.round(heading)%360}°`:'Nord op';
  caption.textContent=fresh?'Telefonens retning':pending?'Afventer tilladelse':enabled?'Afventer kompas':'Tryk for kompas';
  button.dataset.live=String(fresh);button.setAttribute('aria-pressed',String(enabled));
  button.setAttribute('aria-label',fresh?`${value.textContent}. Telefonens retning. Kortet har nord op. Tryk for at stoppe kompas.`:enabled?'Kompas afventer frisk retning. Kortet har nord op. Tryk for at stoppe.':'Kortet har nord op. Aktivér telefonens kompas.');
 }
 const service=sensor(()=>{},message=>{caption.textContent='Nord op';notice(message);},h=>{if(active&&enabled&&Number.isFinite(h)){heading=(h%360+360)%360;at=Date.now();paint();}});
 function stop(){generation++;service.stop();enabled=false;pending=false;at=0;heading=null;paint();}
 button.addEventListener('click',async()=>{
  if(!active||pending)return;
  if(enabled){stop();return;}
  const current=++generation;pending=true;paint();
  const ok=await service.compass();
  if(current!==generation||!active){service.stop();return;}
  pending=false;enabled=ok===true;paint();
 });
 function suspend(){if(doc.hidden)stop();}
 doc.addEventListener('visibilitychange',suspend);
 return {element:button,start(){active=true;paint();if(timer===null)timer=win.setInterval(paint,1000);},stop(){active=false;stop();if(timer!==null)win.clearInterval(timer);timer=null;},destroy(){this.stop();doc.removeEventListener('visibilitychange',suspend);}};
}
