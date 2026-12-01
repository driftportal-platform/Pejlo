import {cleanRestSchedule,WEEKDAYS} from '../shared/rest-schedule.js';
const results={started:'Hvile startet',active:'Sprunget over: aktivitet',charging:'Sprunget over: opladning',offline:'Sprunget over: manglende kontakt',unknown:'Sprunget over: ukendt eller gammel status',removed:'Sprunget over: trackeren er ikke påsat',already_active:'En hvileperiode var allerede aktiv',already_stopped:'Sprunget over: hvile er allerede afsluttet efter tidspunktet',pending:'Start behandles'};
export function createRestSchedule(form,save){
 if(!form)return {update(){},clear(){}};
 const doc=form.ownerDocument,enabled=form.querySelector('[data-schedule-enabled]'),rows=form.querySelector('[data-schedule-days]'),button=form.querySelector('[data-schedule-save]'),note=form.querySelector('[data-schedule-note]');
 let dirty=false,revision=0,baseRevision=0;
 const controls=WEEKDAYS.map((name,day)=>{
  const row=doc.createElement('div');row.className='rest-schedule-day';
  const label=doc.createElement('label');label.className='remember';
  const check=doc.createElement('input');check.type='checkbox';check.setAttribute('aria-label',name);
  label.append(check,doc.createTextNode(' '+name));
  const time=doc.createElement('input');time.type='time';time.required=true;time.value='22:00';time.setAttribute('aria-label','Start hvile '+name.toLowerCase());
  row.append(label,time);rows.append(row);return {day,check,time};
 });
 form.addEventListener('input',()=>{if(!dirty)baseRevision=revision;dirty=true;button.disabled=false;});
 form.onsubmit=event=>{event.preventDefault();if(!dirty||button.disabled)return;void save({enabled:enabled.checked,days:controls.map(({day,check,time})=>({day,enabled:check.checked,time:time.value}))},baseRevision,()=>{dirty=false;});};
 return {clear(){dirty=false;},update(model,busy){
  revision=model?.settings?.revision??0;const schedule=cleanRestSchedule(model?.settings?.schedule),disabled=busy||!model?.canEdit;
  if(!dirty){enabled.checked=schedule.enabled;for(const c of controls){c.check.checked=schedule.days[c.day].enabled;c.time.value=schedule.days[c.day].time;}}
  enabled.disabled=disabled;for(const c of controls){c.check.disabled=disabled;c.time.disabled=disabled;}
  button.disabled=disabled||!dirty;
  const last=model?.lastSchedule;
  note.textContent=last?(results[last.result]||'Seneste plankontrol')+' · '+new Date(last.at).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen'}):schedule.enabled?'Ugeplanen er slået til. Starter ved næste valgte ugedag og tidspunkt.':'Ugeplanen er slået fra.';
 }};
}
