(function(){
"use strict";
const URL="https://fgtjlevdnzqsxpkhmzkk.supabase.co";
const KEY="sb_publishable_mXRgR5kgaMdbiw_AmAQcWA_CwqSa5XV";
const ENDPOINT=URL+"/functions/v1/receive-analizador-replay";
const DB="tigres-replay-outbox-v1",STORE="queue",VERSION=1;
const AUTH_KEY="tigres-replay-auth-v1";
let clientPromise=null,dbPromise=null;
function client(){
 if(clientPromise)return clientPromise;
 clientPromise=new Promise((resolve,reject)=>{
  const start=()=>{if(!window.supabase||!window.supabase.createClient){reject(new Error("No se pudo cargar el módulo seguro de conexión."));return}
   const c=window.supabase.createClient(URL,KEY,{auth:{storageKey:AUTH_KEY,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
   resolve(c);
  };
  if(window.supabase)start();else{const s=document.querySelector('script[data-tigres-supabase]');if(s){s.addEventListener("load",start,{once:true});s.addEventListener("error",()=>reject(new Error("No se pudo descargar la biblioteca de conexión.")),{once:true});}else reject(new Error("Falta la biblioteca de conexión."));}
 });
 return clientPromise;
}
function db(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise((resolve,reject)=>{
  const r=indexedDB.open(DB,VERSION);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:"replayId"})};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||new Error("No se pudo abrir la cola local."));
 });
 return dbPromise;
}
async function all(){const d=await db();return new Promise((res,rej)=>{const q=d.transaction(STORE,"readonly").objectStore(STORE).getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>rej(q.error)})}
async function put(item){const d=await db();return new Promise((res,rej)=>{const q=d.transaction(STORE,"readwrite").objectStore(STORE).put(item);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
function uid(){if(crypto.randomUUID)return crypto.randomUUID();return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)})}
function crearPaquete(p,jugadores){
 if(!p||p.esPrueba===true)throw new Error("Los partidos marcados como PRUEBA no se publican.");
 if(p.estado!=="finalizado")throw new Error("Primero debe finalizarse el partido.");
 if(!Array.isArray(p.eventos)||!p.eventos.length)throw new Error("El partido todavía no tiene jugadas registradas.");
 if(!p.id||!p.fecha||!p.rival)throw new Error("Faltan el identificador, la fecha o el rival.");
 const tg=Number(p.carrerasTigres)||0,op=Number(p.carrerasRival)||0;
 if(!Number.isInteger(tg)||!Number.isInteger(op)||tg===op)throw new Error("El marcador debe estar completo y no puede terminar empatado.");
 const ids=Array.isArray(p.participantesTigres)?p.participantesTigres:[];
 const players=ids.map(id=>jugadores.find(j=>j&&j.id===id)).filter(Boolean).map(j=>({id:String(j.id),name:String(j.nombre||"").trim()})).filter(x=>x.name);
 const events=p.eventos.map((e,i)=>{
  const type=String(e.tipo||e.type||"").trim();
  if(!/^[A-Za-z0-9_-]{1,80}$/.test(type))throw new Error("Hay una jugada sin tipo válido en la secuencia "+(i+1)+".");
  const quantity=Number(e.cantidad??e.quantity??1);if(!Number.isInteger(quantity)||quantity<1||quantity>99)throw new Error("Cantidad inválida en la jugada "+(i+1)+".");
  const ev={sequence:i+1,sourceEventId:String(e.id||("evento-"+(i+1))),type,quantity};
  const fields={playerId:e.jugadorId,pitcherId:e.lanzadorId,origin:e.origen,narrationId:e.narracionId,originalNarration:e.relatoOriginal,hitType:e.tipoBatazo,hardness:e.dureza,direction:e.direccion,result:e.resultadoBatazo,balls:e.bolas,strikes:e.strikes,pitches:e.lanzamientos};
  for(const [k,v] of Object.entries(fields)){if(v!==undefined&&v!==null&&v!=="")ev[k]=["balls","strikes","pitches"].includes(k)?Number(v):String(v)}
  return ev;
 });
 return {schemaVersion:1,replayId:uid(),source:"tigres-analizador",tournamentSlug:"wilmer-chadi-2026-2027",isTest:false,
  match:{sourceMatchId:String(p.id),date:String(p.fecha),teamTigres:"Tigres de Marianao BC",opponent:String(p.rival).trim(),tigresScore:tg,opponentScore:op,status:"validated",sourceUpdatedAt:new Date().toISOString()},
  players,events};
}
async function encolar(payload){
 const item={replayId:payload.replayId,payload,status:"pending",attempts:0,createdAt:new Date().toISOString(),lastError:""};
 await put(item);return item;
}
async function sincronizar(){
 if(!navigator.onLine)return {sent:0,pending:(await all()).filter(x=>x.status==="pending").length,offline:true};
 const c=await client(),{data:{session}}=await c.auth.getSession();
 if(!session)return {sent:0,pending:(await all()).filter(x=>x.status==="pending").length,loginRequired:true};
 const queue=(await all()).filter(x=>x.status==="pending").sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 let sent=0;
 for(const item of queue){
  try{
   const fresh=await c.auth.getSession(),token=fresh.data.session&&fresh.data.session.access_token;
   if(!token)throw new Error("La sesión expiró. Inicia sesión nuevamente.");
   const res=await fetch(ENDPOINT,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(item.payload)});
   const body=await res.json().catch(()=>({}));
   if(!res.ok||body.ok!==true)throw new Error(body.error||("Error HTTP "+res.status));
   item.status="sent";item.sentAt=new Date().toISOString();item.lastError="";item.serverResponse=body;await put(item);sent++;
  }catch(err){item.attempts=(item.attempts||0)+1;item.lastError=err.message||"Error de sincronización";item.lastAttemptAt=new Date().toISOString();await put(item);break}
 }
 return {sent,pending:(await all()).filter(x=>x.status==="pending").length};
}
async function renderizarAccion(p,root,jugadores){
 if(!root)return;
 root.replaceChildren();
 const h=document.createElement("h3");h.textContent="Reproducción del partido";root.append(h);
 const note=document.createElement("p");note.textContent="Esta acción valida y autoriza únicamente la publicación de la secuencia de jugadas. No transmite estadísticas individuales ni ajustes de MVP.";root.append(note);
 const status=document.createElement("p");status.setAttribute("role","status");root.append(status);
 const sessionArea=document.createElement("div");root.append(sessionArea);
 async function paint(){
  sessionArea.replaceChildren();
  const c=await client(),{data:{session}}=await c.auth.getSession();
  if(session){
   const who=document.createElement("p");who.textContent="Sesión administradora iniciada: "+(session.user.email||"");sessionArea.append(who);
   const logout=document.createElement("button");logout.type="button";logout.textContent="Cerrar sesión de publicación";logout.onclick=async()=>{await c.auth.signOut();paint()};sessionArea.append(logout);
  }else{
   const form=document.createElement("form");form.className="replay-login-form";
   const email=document.createElement("input");email.type="email";email.required=true;email.autocomplete="username";email.placeholder="Correo de la cuenta administradora";
   const pass=document.createElement("input");pass.type="password";pass.required=true;pass.autocomplete="current-password";pass.placeholder="Contraseña de Supabase";
   const login=document.createElement("button");login.type="submit";login.textContent="Iniciar sesión administradora";
   form.append(email,pass,login);form.onsubmit=async ev=>{ev.preventDefault();login.disabled=true;try{const {error}=await c.auth.signInWithPassword({email:email.value.trim(),password:pass.value});if(error)throw error;status.textContent="Sesión iniciada.";await paint();const r=await sincronizar();status.textContent=r.sent?"Sesión iniciada. Enviadas: "+r.sent+" · Pendientes: "+r.pending:"Sesión iniciada. Pendientes: "+r.pending;}catch(e){status.textContent=e.message||"No se pudo iniciar sesión."}finally{login.disabled=false;pass.value=""}};
   sessionArea.append(form);
  }
  const pending=(await all()).filter(x=>x.status==="pending").length;
  const sent=(await all()).filter(x=>x.status==="sent"&&x.payload.match.sourceMatchId===String(p.id)).length;
  status.textContent="Pendientes en este dispositivo: "+pending+(sent?" · Este partido tiene una publicación enviada anteriormente.":"");
 }
 const btn=document.createElement("button");btn.type="button";btn.textContent="VALIDAR Y ENCOLAR REPRODUCCIÓN";
 btn.disabled=p.esPrueba===true||p.estado!=="finalizado";
 btn.onclick=async()=>{
  try{
   const pkg=crearPaquete(p,jugadores);
   if(!confirm("El DT confirma que este partido está revisado y autoriza publicar su secuencia de jugadas para reproducirla en Torneos+. No se enviarán estadísticas individuales ni ajustes de MVP. ¿Continuar?"))return;
   await encolar(pkg);status.textContent="Reproducción guardada en la cola local. Intentando sincronizar…";
   const result=await sincronizar();status.textContent=result.sent?"Reproducción publicada correctamente.":result.loginRequired?"Pendiente: inicia sesión con la cuenta administradora.":result.offline?"Guardada sin conexión; se enviará cuando vuelva Internet.":"Pendiente de envío: "+result.pending;
  }catch(e){status.textContent=e.message||"No se pudo preparar la reproducción."}
 };
 root.append(btn);
 const retry=document.createElement("button");retry.type="button";retry.textContent="SINCRONIZAR PENDIENTES";retry.onclick=async()=>{try{const r=await sincronizar();status.textContent=r.loginRequired?"Inicia sesión administradora.":r.offline?"Sin conexión; la cola se conserva.":"Enviadas: "+r.sent+" · Pendientes: "+r.pending}catch(e){status.textContent=e.message||"Error de sincronización."}};root.append(retry);
 try{await paint()}catch(e){status.textContent=e.message||"No se pudo abrir la cola de sincronización."}
}
async function reintentar(){try{await sincronizar()}catch(e){console.warn("Cola de reproducciones Tigres:",e.message)}}
window.addEventListener("online",reintentar);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&navigator.onLine)reintentar()});
window.addEventListener("load",()=>{if(navigator.onLine)reintentar()});
window.TigresReplaySync={renderizarAccion,crearPaquete,encolar,sincronizar,listar:all,obtenerCliente:client};
})();