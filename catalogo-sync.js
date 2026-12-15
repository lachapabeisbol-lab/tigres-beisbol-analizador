(function(){
"use strict";
const ENDPOINT="https://fgtjlevdnzqsxpkhmzkk.supabase.co/functions/v1/receive-analizador-catalog";
const API_KEY="sb_publishable_mXRgR5kgaMdbiw_AmAQcWA_CwqSa5XV";
const DB_NAME="tigres-catalog-outbox-v1",STORE="queue",VERSION=1;
let dbPromise=null;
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
 return {
  schemaVersion:1,source:"tigres-analizador",tournamentSlug:"wilmer-chadi-2026-2027",
  publicationId:uuid(),sourceUpdatedAt:new Date().toISOString(),
  teams:source.teams,calendar:source.calendar
 };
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
   area.append(node("p","Sesión administradora iniciada: "+(session.user.email||"")));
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
    pass.value="";status.textContent="Sesión iniciada. Revisando publicaciones pendientes…";
    await paintAuth(area,status);const synced=await syncQueue();
    status.textContent="Publicaciones enviadas: "+synced.sent+" · Pendientes: "+synced.pending;
   }catch(error){status.textContent=error.message||"No se pudo iniciar sesión.";}
   finally{submit.disabled=false;pass.value="";}
  };
  area.append(form);
 }catch(error){area.append(node("p",error.message||"No se pudo comprobar la sesión."));}
}
function renderizarPanel(root){
 if(!root||root.querySelector("#publicarCatalogoTorneos"))return;
 const panel=node("section",undefined,"replay-publication-panel");
 panel.id="publicarCatalogoTorneos";
 panel.append(node("h3","Sincronización con Torneos+ By TIGRES"));
 panel.append(node("p","Publica el calendario del torneo y las nóminas de los 19 equipos. Solo se envían nombres, equipo y, cuando existan, número y posición. No se envían números de identidad ni estadísticas."));
 const auth=node("div",undefined,"catalog-auth-area"),status=node("p","Preparando publicación…");
 status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 const button=node("button","PUBLICAR CALENDARIO Y NÓMINAS EN TORNEOS+","replay-action");
 button.type="button";
 button.onclick=async()=>{
  button.disabled=true;
  try{
   const payload=packageNow();
   const total=payload.teams.reduce((n,t)=>n+t.roster.length,0);
   if(!confirm("Se publicarán "+payload.calendar.length+" elementos del calendario y "+payload.teams.length+" equipos con "+total+" jugadores para consulta en Torneos+ By TIGRES. No se modificarán los datos guardados del Analizador. ¿Autorizar la publicación?"))return;
   await enqueue(payload);
   status.textContent="Publicación guardada en la cola. Intentando sincronizar…";
   const result=await syncQueue();
   status.textContent=result.offline?"Sin conexión: publicación guardada y se enviará al recuperar Internet.":
    result.loginRequired?"Publicación en cola: inicia sesión con la cuenta administradora.":
    "Publicación enviada: "+result.sent+" · Pendientes: "+result.pending;
  }catch(error){status.textContent=error.message||"No se pudo preparar la publicación.";}
  finally{button.disabled=false;}
 };
 panel.append(auth,button,status);root.append(panel);
 paintAuth(auth,status);
 all().then(items=>{const pending=items.filter(x=>x.status==="pending").length;if(pending)status.textContent="Hay "+pending+" publicación(es) pendiente(s) de sincronizar.";}).catch(()=>{});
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