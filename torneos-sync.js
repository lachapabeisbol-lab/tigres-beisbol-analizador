import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";

const SUPABASE_URL = "https://fgtjlevdnzqsxpkhmzkk.supabase.co";
const PUBLIC_KEY = "sb_publishable_mXRgR5kgaMdbiw_AmAQcWA_CwqSa5XV";
const TOURNAMENT = "wilmer-chadi-2026-2027";
const ADMIN_EMAIL = "ewyderek@gmail.com";
const RECEIVE_URL = SUPABASE_URL + "/functions/v1/receive-analizador-replay";
const QUEUE_KEY = "tigres_torneos_replay_queue_v1";
const IDS_KEY = "tigres_torneos_replay_ids_v1";
const supabase = createClient(SUPABASE_URL, PUBLIC_KEY);
let loginPromise = null, flushing = false;

function read(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value ?? fallback; }
  catch { return fallback; }
}
function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16);
  });
}
function status(message, kind="pending") {
  const node = document.getElementById("torneosSyncStatus");
  if (node) { node.textContent = message; node.dataset.kind = kind; }
}
function getDialog() {
  let dialog = document.getElementById("torneosSyncLogin");
  if (dialog) return dialog;
  dialog = document.createElement("dialog"); dialog.id = "torneosSyncLogin"; dialog.className = "torneos-sync-dialog";
  const box = document.createElement("div"); box.className = "torneos-sync-box";
  const title = document.createElement("h3"); title.textContent = "Conectar con Torneos+";
  const intro = document.createElement("p"); intro.textContent = "Inicia sesión con la cuenta administradora de Torneos+ para validar y publicar el partido. La contraseña no se guarda en esta aplicación.";
  const form = document.createElement("form"); form.id = "torneosSyncLoginForm";
  const emailLabel = document.createElement("label"); emailLabel.textContent = "Correo electrónico";
  const email = document.createElement("input"); email.type = "email"; email.required = true; email.autocomplete = "username"; email.value = ADMIN_EMAIL;
  const passLabel = document.createElement("label"); passLabel.textContent = "Contraseña";
  const pass = document.createElement("input"); pass.type = "password"; pass.required = true; pass.autocomplete = "current-password";
  const message = document.createElement("p"); message.id = "torneosSyncLoginMessage"; message.setAttribute("role","status");
  const submit = document.createElement("button"); submit.type = "submit"; submit.textContent = "Iniciar sesión y continuar";
  const cancel = document.createElement("button"); cancel.type = "button"; cancel.textContent = "Cancelar"; cancel.className = "torneos-sync-cancel";
  cancel.addEventListener("click",()=>dialog.close());
  form.append(emailLabel,email,passLabel,pass,message,submit,cancel); box.append(title,intro,form); dialog.append(box); document.body.append(dialog);
  form.addEventListener("submit", async event => {
    event.preventDefault(); submit.disabled = true; message.textContent = "Comprobando cuenta…";
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
      if (error) throw error;
      await verifyAdmin();
      pass.value = ""; dialog.close(); status("Cuenta administradora conectada.","success");
      if (dialog._resolve) dialog._resolve(true);
    } catch (error) {
      message.textContent = error.message || "No se pudo iniciar sesión.";
    } finally { submit.disabled = false; }
  });
  return dialog;
}
async function verifyAdmin() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || String(user.email||"").toLowerCase() !== ADMIN_EMAIL) throw new Error("Se requiere la cuenta administradora autorizada de Torneos+.");
  const { data: profile, error: profileError } = await supabase.from("profiles")
    .select("role,account_status").eq("user_id",user.id).maybeSingle();
  if (profileError || profile?.role !== "admin" || profile?.account_status !== "active") throw new Error("La cuenta no tiene el rol de administrador activo.");
  return user;
}
async function requireAdmin() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) { try { await verifyAdmin(); return session; } catch { await supabase.auth.signOut(); } }
  if (loginPromise) await loginPromise;
  else {
    const dialog=getDialog();
    loginPromise=new Promise((resolve,reject)=>{
      dialog._resolve=resolve;
      dialog.addEventListener("close",()=>{if(dialog._resolve){dialog._resolve=null;reject(new Error("Inicio de sesión cancelado."))}},{once:true});
      dialog.showModal();
    }).finally(()=>{loginPromise=null});
    await loginPromise;
  }
  const { data: { session: fresh } } = await supabase.auth.getSession();
  await verifyAdmin();
  if (!fresh) throw new Error("No se pudo establecer la sesión.");
  return fresh;
}
async function findScheduledMatch(partido) {
  const { data, error } = await supabase.from("scheduled_matches")
    .select("source_match_id,match_date,group_name,home_team_name,away_team_name")
    .eq("match_date", partido.fecha)
    .eq("tournaments.slug", TOURNAMENT);
  if (error) throw new Error("No se pudo comprobar el calendario oficial: " + error.message);
  const rival=String(partido.rival||"").trim().toLocaleLowerCase("es");
  const tigres="tigres de marianao bc";
  const matches=(data||[]).filter(row=>{
    const home=String(row.home_team_name||"").trim().toLocaleLowerCase("es");
    const away=String(row.away_team_name||"").trim().toLocaleLowerCase("es");
    return (home===tigres&&away===rival)||(away===tigres&&home===rival);
  });
  if(matches.length!==1) throw new Error(matches.length===0
    ? "No se encontró un encuentro único en el calendario para esa fecha y rival. Revisa que el nombre del rival coincida con el oficial."
    : "Hay más de un encuentro posible en el calendario. No se publicará para evitar asociar el partido equivocado.");
  return matches[0];
}
function buildPackage(partido, scheduled) {
  const events=Array.isArray(partido.eventos)?partido.eventos:[];
  if(partido.estado!=="finalizado") throw new Error("Primero debes finalizar el partido.");
  if(partido.esPrueba===true) throw new Error("Los partidos marcados como PRUEBA nunca se publican.");
  if(!events.length) throw new Error("El partido no tiene jugadas anotadas para reproducir.");
  const isHome=scheduled.home_team_name==="Tigres de Marianao BC";
  const map=read(IDS_KEY,{});
  const replayId=map[partido.id]||uuid();
  map[partido.id]=replayId; write(IDS_KEY,map);
  const playersSource=window.TigresNarraciones.jugadores()||[];
  const pitchersSource=window.TigresNarraciones.lanzadores()||[];
  const ids=new Set();
  events.forEach(ev=>{if(ev.jugadorId)ids.add(ev.jugadorId);if(ev.lanzadorId)ids.add(ev.lanzadorId)});
  const players=[...ids].map(id=>{
    const found=playersSource.find(p=>p.id===id)||pitchersSource.find(p=>p.id===id);
    return found?{id:String(id),name:String(found.nombre||found.name||"")}:null;
  }).filter(p=>p&&p.name);
  const cleanEvents=events.map((ev,index)=>({
    sequence:index+1,sourceEventId:String(ev.id||("event-"+(index+1))),type:String(ev.tipo||"action"),
    playerId:ev.jugadorId?String(ev.jugadorId):null,pitcherId:ev.lanzadorId?String(ev.lanzadorId):null,
    quantity:Math.max(1,Math.min(99,Number(ev.cantidad)||1)),
    origin:ev.origen||undefined,narrationId:ev.narracionId||undefined,
    originalNarration:ev.relatoOriginal||undefined,hitType:ev.tipoBatazo||undefined,
    hardness:ev.dureza||undefined,direction:ev.direccion||undefined,result:ev.resultadoBatazo||undefined,
    balls:ev.bolas==null?undefined:Number(ev.bolas),strikes:ev.strikes==null?undefined:Number(ev.strikes),
    pitches:ev.lanzamientos==null?undefined:Number(ev.lanzamientos)
  }));
  const homeScore=isHome?Number(partido.carrerasTigres)||0:Number(partido.carrerasRival)||0;
  const awayScore=isHome?Number(partido.carrerasRival)||0:Number(partido.carrerasTigres)||0;
  if(homeScore===awayScore) throw new Error("El marcador está empatado. Revisa y valida el resultado antes de publicar.");
  return {
    schemaVersion:1,replayId,source:"tigres-analizador",tournamentSlug:TOURNAMENT,isTest:false,
    match:{
      sourceMatchId:scheduled.source_match_id,date:partido.fecha,group:scheduled.group_name,
      homeTeam:scheduled.home_team_name,awayTeam:scheduled.away_team_name,
      homeScore,awayScore,status:"validated",sourceUpdatedAt:new Date().toISOString()
    },
    players,events:cleanEvents
  };
}
function getQueue(){return read(QUEUE_KEY,[])}
function setQueue(queue){write(QUEUE_KEY,queue)}
async function flushQueue() {
  if(flushing||!navigator.onLine)return;
  const queue=getQueue();if(!queue.length)return;
  let session;
  try{session=await requireAdmin()}catch{return}
  flushing=true;
  try{
    for(const pkg of [...queue]){
      const response=await fetch(RECEIVE_URL,{method:"POST",headers:{
        "Content-Type":"application/json","apikey":PUBLIC_KEY,"Authorization":"Bearer "+session.access_token
      },body:JSON.stringify(pkg)});
      const result=await response.json().catch(()=>({error:"Respuesta inválida del servidor"}));
      if(!response.ok)throw new Error(result.error||("Error HTTP "+response.status));
      setQueue(getQueue().filter(x=>x.replayId!==pkg.replayId));
      status("Partido "+pkg.match.awayTeam+" vs. "+pkg.match.homeTeam+" publicado en Torneos+.","success");
    }
  }catch(error){status("Publicación pendiente. Se reintentará automáticamente al recuperar la conexión: "+error.message,"pending")}
  finally{flushing=false}
}
async function validarYEncolar(partidoId) {
  try{
    const partido=window.TigresNarraciones?.partidos()?.find(p=>p.id===partidoId);
    if(!partido)throw new Error("No se encontró el partido seleccionado.");
    if(!confirm("Vas a validar y publicar la reproducción de Tigres vs. "+partido.rival+". Se enviarán el marcador, los nombres vinculados a las jugadas y la secuencia anotada. No se enviarán estadísticas individuales ni ajustes MVP. ¿Confirmas?"))return;
    status("Comprobando el calendario y preparando el paquete…");
    const scheduled=await findScheduledMatch(partido);
    const pkg=buildPackage(partido,scheduled);
    const queue=getQueue().filter(x=>x.match.sourceMatchId!==pkg.match.sourceMatchId);
    queue.push(pkg);setQueue(queue);
    status(navigator.onLine?"Partido validado. Enviando automáticamente…":"Partido validado y guardado en la cola offline. Se enviará al recuperar Internet.","pending");
    await flushQueue();
  }catch(error){status(error.message||"No se pudo preparar la publicación.","error")}
}
window.TigresTorneosSync={validarYEncolar,flushQueue,pendientes:()=>getQueue().length};
window.addEventListener("online",flushQueue);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&navigator.onLine)flushQueue()});
window.addEventListener("load",()=>{if(navigator.onLine)flushQueue()});
