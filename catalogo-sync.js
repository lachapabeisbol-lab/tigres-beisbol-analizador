(function(){
"use strict";
const ENDPOINT="https://fgtjlevdnzqsxpkhmzkk.supabase.co/functions/v1/receive-analizador-catalog";
const API_KEY="sb_publishable_mXRgR5kgaMdbiw_AmAQcWA_CwqSa5XV";
const DB_NAME="tigres-catalog-outbox-v1",STORE="queue",VERSION=1;
let dbPromise=null,preparedPayload=null;
function client(){
 if(!window.TigresReplaySync||!window.TigresReplaySync.obtenerCliente)throw new Error("El módulo de publicación no está preparado.");
 return window.TigresReplaySync.obtenerCliente();
}
function db(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise((resolve,reject)=>{
  const r=indexedDB.open(DB_NAME,VERSION);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:"publicationId"})};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||new Error("No se pudo abrir la cola de publicación."));
 });
 return dbPromise;
}
async function all(){
 const d=await db();return new Promise((resolve,reject)=>{
  const q=d.transaction(STORE,"readonly").objectStore(STORE).getAll();
  q.onsuccess=()=>resolve(q.result||[]);q.onerror=()=>reject(q.error);
 });
}
async function put(item){
 const d=await db();return new Promise((resolve,reject)=>{
  const q=d.transaction(STORE,"readwrite").objectStore(STORE).put(item);
  q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
 });
}
function uuid(){
 if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();
 return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)});
}
function packageNow(){
 if(typeof window.TigresCatalogoFuente!=="function")throw new Error("No se encontró la información de calendario y nóminas del Analizador.");
 const source=window.TigresCatalogoFuente();
 if(!source.teams||!source.teams.length)throw new Error("No hay nóminas disponibles para publicar.");
 if(!source.calendar||!source.calendar.length)throw new Error("No se encontró el calendario del torneo.");
 const teams=source.teams.map(t=>({name:String(t.name||"").trim(),group:t.group,roster:(t.roster||[]).map(p=>({name:String(p.name||"").trim(),...(p.number?{number:String(p.number)}:{}),...(p.position?{position:String(p.position)}:{})})).filter(p=>p.name)}));
 const calendar=source.calendar.map(p=>({...p}));
 if(teams.some(t=>!t.name||!["A","B"].includes(t.group)||!t.roster.length))throw new Error("Hay equipos sin nombre, grupo o nómina. Corrige el catálogo antes de crear la vista previa.");
 if(calendar.some(p=>!p.id||!/^\\d{4}-\\d{2}-\\d{2}$/.test(p.date)||!["A","B","Especial"].includes(p.group)||!["match","event","rest"].includes(p.type)))throw new Error("Hay elementos del calendario con datos incompletos o inválidos.");
 return {schemaVersion:1,source:"tigres-analizador",tournamentSlug:"wilmer-chadi-2026-2027",publicationId:uuid(),sourceUpdatedAt:new Date().toISOString(),teams,calendar};
}
async function enqueue(payload){
 const item={publicationId:payload.publicationId,payload,status:"pending",attempts:0,createdAt:new Date().toISOString(),lastError:""};
 await put(item);return item;
}
async function syncQueue(){
 if(!navigator.onLine)return {sent:0,pending:(await all()).filter(x=>x.status==="pending").length,offline:true};
 const c=await client(),sessionResult=await c.auth.getSession(),session=sessionResult.data&&sessionResult.data.session;
 if(!session)return {sent:0,pending:(await all()).filter(x=>x.status==="pending").length,loginRequired:true};
 const queue=(await all()).filter(x=>x.status==="pending").sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 let sent=0;
 for(const item of queue){
  try{
   const fresh=await c.auth.getSession(),token=fresh.data&&fresh.data.session&&fresh.data.session.access_token;
   if(!token)return {sent,pending:(await all()).filter(x=>x.status==="pending").length,loginRequired:true};
   const response=await fetch(ENDPOINT,{method:"POST",headers:{apikey:API_KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(item.payload)});
   const body=await response.json().catch(()=>({}));
   if(!response.ok||body.ok!==true)throw new Error(body.error||("Error HTTP "+response.status));
   item.status="sent";item.sentAt=new Date().toISOString();item.lastError="";item.serverResponse=body;
   await put(item);sent++;
  }catch(error){
   item.attempts=(item.attempts||0)+1;item.lastError=error.message||"Error de sincronización";
   item.lastAttemptAt=new Date().toISOString();await put(item);break;
  }
 }
 return {sent,pending:(await all()).filter(x=>x.status==="pending").length};
}
function node(tag,text,className){
 const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;
}
async function paintAuth(area,status){
 area.replaceChildren();
 try{
  const c=await client(),result=await c.auth.getSession(),session=result.data&&result.data.session;
  if(session){
   area.append(node("p","Sesión iniciada: "+(session.user.email||"")+" · El servidor verificará los permisos de publicación."));
   const logout=node("button","Cerrar sesión de publicación","back-btn");logout.type="button";
   logout.onclick=async()=>{await c.auth.signOut();await paintAuth(area,status);};
   area.append(logout);return;
  }
  const form=node("form",undefined,"replay-login-form");
  const email=node("input"),pass=node("input"),submit=node("button","Iniciar sesión administradora");
  email.type="email";email.required=true;email.autocomplete="username";email.placeholder="Correo de la cuenta administradora";
  pass.type="password";pass.required=true;pass.autocomplete="current-password";pass.placeholder="Contraseña de Supabase";
  submit.type="submit";form.append(email,pass,submit);
  form.onsubmit=async event=>{
   event.preventDefault();submit.disabled=true;
   try{
    const result=await c.auth.signInWithPassword({email:email.value.trim(),password:pass.value});
    if(result.error)throw result.error;
    pass.value="";status.textContent="Sesión iniciada. La autorización seguirá siendo necesaria para enviar la vista previa.";
    await paintAuth(area,status);
   }catch(error){status.textContent=error.message||"No se pudo iniciar sesión.";}
   finally{submit.disabled=false;pass.value="";}
  };
  area.append(form);
 }catch(error){area.append(node("p",error.message||"No se pudo comprobar la sesión."));}
}
function renderPreview(host,payload){
 host.replaceChildren();
 const summary=node("div",undefined,"catalog-preview-summary");
 const total=payload.teams.reduce((n,t)=>n+t.roster.length,0);
 const matches=payload.calendar.filter(x=>x.type==="match").length;
 const events=payload.calendar.filter(x=>x.type==="event").length;
 const rests=payload.calendar.filter(x=>x.type==="rest").length;
 summary.append(node("p",payload.teams.length+" equipos · "+total+" jugadores · "+matches+" encuentros · "+events+" eventos · "+rests+" descansos"));
 host.append(summary);
 const teamHeading=node("h4","Equipos y nóminas");
 host.append(teamHeading);
 const teamList=node("div",undefined,"catalog-preview-list");
 payload.teams.forEach(team=>{
  const card=node("article",undefined,"catalog-preview-card");
  card.append(node("b",team.name+" · Grupo "+team.group));
  card.append(node("p",team.roster.map(p=>p.name+(p.number?" · #"+p.number:"")+(p.position?" · "+p.position:"")).join(" | ")));
  teamList.append(card);
 });
 host.append(teamList);
 host.append(node("h4","Calendario completo"));
 const calendarList=node("div",undefined,"catalog-preview-list");
 payload.calendar.forEach(item=>{
  let label;
  if(item.type==="match")label=item.date+" · "+(item.time?item.time+" · ":"")+"Grupo "+item.group+" · "+item.homeTeam+" vs. "+item.awayTeam+(item.homeScore!==undefined?" · "+item.homeScore+" - "+item.awayScore:"")+" · "+item.status;
  else if(item.type==="event")label=item.date+" · "+(item.event||"Evento especial");
  else label=item.date+" · Descansa: "+(item.restingTeam||"Equipo no indicado");
  calendarList.append(node("p",label));
 });
 host.append(calendarList);
}
function renderizarPanel(root){
 if(!root||root.querySelector("#publicarCatalogoTorneos"))return;
 const panel=node("section",undefined,"replay-publication-panel");
 panel.id="publicarCatalogoTorneos";
 panel.append(node("h3","Sincronización con Torneos+ By TIGRES"));
 panel.append(node("p","Prepara una vista previa del calendario del torneo y las nóminas de los equipos. Solo se comparten nombres, equipo y, cuando existan, número y posición. No se envían números de identidad, estadísticas ni puntuación del MVP."));
 const auth=node("div",undefined,"catalog-auth-area"),status=node("p","Preparando conexión…");
 status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 const previewButton=node("button","CREAR VISTA PREVIA","replay-action");previewButton.type="button";
 const preview=node("div",undefined,"catalog-preview");preview.hidden=true;
 const authorize=node("button","AUTORIZAR Y ENVIAR A TORNEOS+","replay-action catalog-authorize");authorize.type="button";authorize.hidden=true;
 const cancel=node("button","CANCELAR VISTA PREVIA","back-btn");cancel.type="button";cancel.hidden=true;
 previewButton.onclick=()=>{
  try{
   preparedPayload=packageNow();
   renderPreview(preview,preparedPayload);
   preview.hidden=false;authorize.hidden=false;cancel.hidden=false;
   status.textContent="Vista previa creada. Todavía no se ha enviado ni publicado nada. Revisa los equipos, las nóminas y el calendario.";
  }catch(error){preparedPayload=null;preview.hidden=true;authorize.hidden=true;cancel.hidden=true;status.textContent=error.message||"No se pudo crear la vista previa.";}
 };
 cancel.onclick=()=>{
  preparedPayload=null;preview.replaceChildren();preview.hidden=true;authorize.hidden=true;cancel.hidden=true;
  status.textContent="Vista previa cancelada. No se envió información.";
 };
 authorize.onclick=async()=>{
  if(!preparedPayload){status.textContent="Primero crea la vista previa.";return;}
  authorize.disabled=true;
  try{
   const total=preparedPayload.teams.reduce((n,t)=>n+t.roster.length,0);
   const summary=preparedPayload.teams.length+" equipos, "+total+" jugadores y "+preparedPayload.calendar.length+" elementos de calendario";
   if(!confirm("AUTORIZACIÓN DE PUBLICACIÓN\n\nSe enviarán a Torneos+ By TIGRES: "+summary+".\nNo se enviarán estadísticas, MVP ni números de identidad.\nLos datos originales del Analizador no se modificarán.\n\n¿Confirmas la publicación?"))return;
   const approved=preparedPayload;
   await enqueue(approved);
   preparedPayload=null;authorize.hidden=true;previewButton.textContent="CREAR OTRA VISTA PREVIA";
   status.textContent="Autorización registrada. La publicación quedó en la cola local; comprobando conexión…";
   const result=await syncQueue();
   status.textContent=result.offline?"Sin conexión: publicación autorizada y guardada. Se enviará al recuperar Internet.":
    result.loginRequired?"Publicación autorizada y en cola. Inicia sesión con la cuenta administradora para enviarla.":
    "Enviadas: "+result.sent+" · Pendientes: "+result.pending;
  }catch(error){status.textContent=error.message||"No se pudo encolar la publicación.";}
  finally{authorize.disabled=false;}
 };
 panel.append(auth,previewButton,authorize,cancel,preview,status);root.append(panel);
 paintAuth(auth,status);
 all().then(items=>{const pending=items.filter(x=>x.status==="pending").length;if(pending)status.textContent="Hay "+pending+" publicación(es) previamente autorizadas pendientes de sincronizar.";}).catch(()=>{});
}
async function retry(){
 try{const result=await syncQueue();if(result.sent)window.dispatchEvent(new CustomEvent("tigres-catalogo-publicado",{detail:result}));}
 catch(error){console.warn("Sincronización de calendario y nóminas:",error.message);}
}
window.addEventListener("online",retry);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&navigator.onLine)retry();});
window.TigresCatalogoSync={renderizarPanel,packageNow,sincronizar:syncQueue,listar:all};
window.addEventListener("load",()=>{const root=document.getElementById("contenido");if(root)renderizarPanel(root);retry();});
})();