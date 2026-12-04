export function createServerStatus({element,request,serverAddress,serverNote,doc=document,setTimer=setTimeout,clearTimer=clearTimeout}){
 let generation=0,timer,active=false,busy=false;
 function show(state,text){element.dataset.state=state;element.textContent=text;}
 async function poll(){
  if(!active||doc.hidden||busy)return;
  const gen=generation;busy=true;show('checking','Kontrollerer server');
  try{const result=await request();if(gen!==generation)return;show(result.online?'online':'offline',result.online?'Server online':'Server kan ikke kontaktes');
   if(serverAddress)serverAddress.textContent=result.server?.url||'Serveradressen er ikke oplyst.';
   if(serverNote)serverNote.textContent=(result.server?.source==='admin'?'Valgt i Pejlos administratoropsætning. ':result.server?.source==='environment'?'Valgt i Cloudflare-opsætningen. ':'')+(result.online?'Forbindelsen er kontrolleret.':'Serveren kan ikke kontaktes lige nu.');
  }
  catch{if(gen===generation){show('offline','Server kan ikke kontaktes');if(serverNote)serverNote.textContent='Serveroplysningerne kunne ikke opdateres. Prøver igen automatisk.';}}
  finally{if(gen===generation){busy=false;timer=setTimer(poll,30000);}}
 }
 function visibility(){clearTimer(timer);if(!doc.hidden){if(busy)return;poll();}else show('checking','Serverstatus afventer kontrol');}
 function stop(){active=false;generation++;busy=false;clearTimer(timer);doc.removeEventListener('visibilitychange',visibility);show('checking','Kontrollerer server');if(serverAddress)serverAddress.textContent='Henter serveradresse…';if(serverNote)serverNote.textContent='Kontrollerer forbindelsen.';}
 function start(){stop();active=true;doc.addEventListener('visibilitychange',visibility);poll();}
 return {start,stop};
}
