export const WEEKDAYS=['Mandag','Tirsdag','Onsdag','Torsdag','Fredag','Lørdag','Søndag'];
export function cleanRestSchedule(value){
 const rows=Array.isArray(value?.days)?value.days:[];
 return {enabled:value?.enabled===true,days:WEEKDAYS.map((_,day)=>{
  const row=rows.find(r=>r?.day===day);
  return {day,enabled:row?.enabled===true,time:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row?.time)?row.time:'22:00'};
 })};
}
export function validRestSchedule(v){
 return typeof v?.enabled==='boolean'&&Array.isArray(v.days)&&v.days.length===7&&v.days.every((r,i)=>r?.day===i&&typeof r.enabled==='boolean'&&typeof r.time==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(r.time))&&(!v.enabled||v.days.some(r=>r.enabled));
}
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Copenhagen',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
// Occurrences use the Danish calendar, so the repeated autumn hour fires once.
// A missed spring hour is skipped. Never backfill an old or just-edited plan.
export function restScheduleDue(value,now,since=0){
 const schedule=cleanRestSchedule(value);if(!schedule.enabled||!Number.isFinite(now))return null;
 const p=Object.fromEntries(clock.formatToParts(now).map(p=>[p.type,p.value]));
 const day=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(p.weekday),row=schedule.days[day];
 if(!row?.enabled)return null;
 const [h,m]=row.time.split(':').map(Number),delta=Number(p.hour)*60+Number(p.minute)-h*60-m;
 if(delta<0||delta>=10)return null;
 const at=now-(delta*60+Number(p.second))*1000-((now%1000+1000)%1000);
 if(at<since)return null;
 return {key:p.year+'-'+p.month+'-'+p.day+'T'+row.time,at};
}
