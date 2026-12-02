"use strict";
(function(){
const KEY="tigres_narraciones_recibidas_v1";
const $=id=>document.getElementById(id);
const tipos=[["","Solo relato / no sumar estadística"],["single","Hit sencillo"],["double","Doble"],["triple","Triple"],["home_run","Jonrón"],["walk","Base por bolas"],["strikeout","Ponche recibido"],["out","Out"],["productive_out","Out productivo"],["sacrifice_fly","Fly de sacrificio"],["sacrifice_bunt","Toque de sacrificio"],["stolen_base","Base robada"],["caught_stealing","Cogido robando"],["run_scored","Carrera Tigres"],["rbi","Carrera impulsada"],["putout","Out de fildeo"],["assist","Asistencia"],["fielding_error","Error defensivo"],["baserunning_out","Out por descuido"],["pitch_strikeout","Ponche propinado"],["pitch_hit","Hit permitido"],["pitch_walk","Base por bolas permitida"],["earned_run_allowed","Carrera limpia permitida"],["rival_run_scored","Carrera rival"],["pitching_out","Out del lanzador"]];
function read(){try{let x=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(x)?x:[]}catch{return[]}}
function write(x){try{localStorage.setItem(KEY,JSON.stringify(x));return true}catch{alert("No hay espacio para guardar las narraciones.");return false}}
function esc(x){return String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function download(name,obj){const u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function mount(){
 const c=$("contenido");if(!c)return;
 const api=window.TigresNarraciones;if(!api){c.innerHTML="<p>No se pudo cargar el módulo de validación.</p>";return;}
 let items=read(),games=api.partidos(),players=api.jugadores();
 c.innerHTML='<h2>Narraciones y validación del DT</h2><p>Las narraciones importadas son borradores independientes. Solo una validación explícita incorpora una acción al partido y a las estadísticas.</p>'+
 '<section class="panel-narrador"><h3>Preparar partido para Tigres Narrador</h3><label>Seleccionar partido<select id="narradorPartido">'+games.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.fecha+" · Tigres vs. "+p.rival)+'</option>').join("")+'</select></label><button id="exportarPartidoNarrador">Exportar ficha del partido</button></section>'+
 '<section class="panel-narrador"><h3>Recibir archivo de jugadas</h3><input id="archivoNarrador" type="file" accept=".json,application/json"><p>Selecciona el JSON exportado desde Tigres Narrador. Importarlo no cambia estadísticas.</p></section>'+
 '<p><b>'+items.filter(x=>x.estado==="pendiente").length+'</b> pendientes · <b>'+items.filter(x=>x.estado==="validada").length+'</b> validadas · <b>'+items.filter(x=>x.estado==="rechazada").length+'</b> rechazadas</p>'+
 '<h3>Revisión del director técnico</h3>'+
 (items.filter(x=>x.estado==="pendiente").map(n=>{
 const game=games.find(p=>p.id===n.partidoId);
 const exact=players.find(p=>p.nombre.toLocaleLowerCase("es")===String(n.propuesta?.jugadorNombre||"").toLocaleLowerCase("es"));
 return '<article class="narracion-pendiente"><p><b>Tigres vs. '+esc(n.rival||game?.rival||"Partido no localizado")+'</b> · '+esc(n.fecha||game?.fecha||"")+'</p><p><b>Narrador:</b> '+esc(n.narrador||"No indicado")+'</p><p><b>Relato original:</b><br>'+esc(n.relatoOriginal)+'</p><p><b>Propuesta:</b> '+esc([n.propuesta?.tipoBatazo,n.propuesta?.dureza,n.propuesta?.direccion,n.propuesta?.resultado].filter(Boolean).join(" · "))+'</p><p>'+esc(n.propuesta?.observaciones||"")+'</p>'+
 '<label>Partido en Administración<select data-game="'+esc(n.id)+'">'+games.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===n.partidoId?"selected":"")+'>'+esc(p.fecha+" · Tigres vs. "+p.rival)+'</option>').join("")+'</select></label>'+
 '<label>Acción corregida / validada<select data-type="'+esc(n.id)+'">'+tipos.map(t=>'<option value="'+t[0]+'" '+(t[0]===(n.propuesta?.tipo||"")?"selected":"")+'>'+t[1]+'</option>').join("")+'</select></label>'+
 '<label>Jugador Tigres<select data-player="'+esc(n.id)+'"><option value="">Seleccionar jugador</option>'+players.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===exact?.id?"selected":"")+'>'+esc(p.nombre)+'</option>').join("")+'</select></label>'+
 '<label>Lanzador responsable (si aplica)<select data-pitcher="'+esc(n.id)+'"><option value="">No indicado</option>'+players.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.nombre)+'</option>').join("")+'</select></label>'+
 '<label>Corrección / nota del DT<textarea data-correction="'+esc(n.id)+'" rows="2" placeholder="Escribe la corrección sin borrar el relato original"></textarea></label>'+
 '<button data-approve="'+esc(n.id)+'">Validar jugada</button> <button data-reject="'+esc(n.id)+'">Rechazar</button></article>';
 }).join("")||"<p>No hay jugadas pendientes de revisión.</p>")+
 '<h3>Historial de decisiones</h3><ul>'+items.filter(x=>x.estado!=="pendiente").map(n=>'<li>'+esc(n.relatoOriginal)+' — '+esc(n.estado)+(n.correccionDT?" · DT: "+esc(n.correccionDT):"")+'</li>').join("")+'</ul>';
 $("exportarPartidoNarrador").onclick=()=>{const p=games.find(x=>x.id===$("narradorPartido").value);if(!p)return;const pack={formato:"tigres-partido-narrador-v1",partido:{id:p.id,rival:p.rival,fecha:p.fecha,entradas:p.entradas,estado:p.estado},jugadores:(p.participantesTigres||[]).map(id=>players.find(j=>j.id===id)).filter(Boolean).map(j=>({id:j.id,nombre:j.nombre,numero:j.numero||"",posicion:j.posicion||""}))};download("Tigres_Partido_"+p.id+"_Narrador.json",pack);};
 $("archivoNarrador").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const pack=JSON.parse(await f.text());if(pack.formato!=="tigres-narraciones-transferencia-v1"||!Array.isArray(pack.narraciones))throw Error("El archivo no corresponde a Tigres Narrador.");const ids=new Set(items.map(x=>x.id));let added=0;pack.narraciones.forEach(n=>{if(!n.id||ids.has(n.id))return;items.push({...n,rival:pack.partido?.rival||"",fecha:pack.partido?.fecha||"",estado:"pendiente"});ids.add(n.id);added++;});if(write(items)){alert("Importadas "+added+" narración(es). Todavía no afectan estadísticas.");mount();}}catch(err){alert("No se pudo importar: "+err.message);}e.target.value="";};
 c.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>{const n=items.find(x=>x.id===b.dataset.approve);if(!n)return;const gameId=c.querySelector('[data-game="'+n.id+'"]').value,type=c.querySelector('[data-type="'+n.id+'"]').value,player=c.querySelector('[data-player="'+n.id+'"]').value,pitcher=c.querySelector('[data-pitcher="'+n.id+'"]').value,correction=c.querySelector('[data-correction="'+n.id+'"]').value.trim();const result=api.prepararEvento(gameId,type,player,pitcher,n.id,correction);if(!result.ok){alert(result.mensaje||"No se pudo guardar la jugada.");return;}n.estado="validada";n.validadaEn=new Date().toISOString();n.partidoAdministracionId=gameId;n.eventoOficial=type||null;n.jugadorValidadoId=player||null;n.lanzadorValidadoId=pitcher||null;n.correccionDT=correction;if(write(items)){alert(type?"Jugada validada e incorporada a las estadísticas.":"Relato validado sin sumar estadísticas.");mount();}});
 c.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>{const n=items.find(x=>x.id===b.dataset.reject);if(n&&confirm("¿Rechazar esta jugada?")){n.estado="rechazada";n.rechazadaEn=new Date().toISOString();write(items);mount();}});
}
document.querySelectorAll('[data-module="narraciones"]').forEach(b=>b.addEventListener("click",mount));
document.addEventListener("DOMContentLoaded",()=>{});
})();
