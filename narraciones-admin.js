"use strict";
(function(){
const KEY="tigres_narraciones_recibidas_v1";
const $=id=>document.getElementById(id);
const tipos=[["","Solo relato / no sumar estadística"],["resumen_bateador","Aplicar resumen ofensivo completo"],["single","Hit sencillo"],["double","Doble"],["triple","Triple"],["home_run","Jonrón"],["walk","Base por bolas"],["intentional_walk","Base por bolas intencional"],["hit_by_pitch","Pelotazo"],["strikeout","Ponche recibido"],["out","Out"],["productive_out","Out productivo"],["fielders_choice","Jugada de selección"],["double_play","Doble play"],["triple_play","Triple play"],["sacrifice_fly","Fly de sacrificio"],["caught_stealing","Cogido alcanzando sin autorización"],["caught_reaching","Cogido alcanzando otra base"],["advance_authorized","Avance autorizado"],["run_scored","Carrera Tigres"],["rbi","Carrera impulsada"],["putout","Out de fildeo"],["assist","Asistencia"],["fielding_error","Error defensivo"],["error_mental","Error mental"],["interference","Interferencia"],["baserunning_out","Out por descuido"],["pitch_strikeout","Ponche propinado"],["pitch_hit","Hit permitido"],["pitch_double","Doble permitido"],["pitch_triple","Triple permitido"],["pitch_home_run","Jonrón permitido"],["pitch_walk","Base por bolas permitida"],["intentional_walk_allowed","Base por bolas intencional permitida"],["earned_run_allowed","Carrera limpia permitida"],["unearned_run_allowed","Carrera sucia permitida"],["rival_run_scored","Carrera rival"],["pitching_out","Out del lanzador"],["scoreless_inning","Inning en 0"],["pitch_win","Victoria del lanzador"],["pitch_loss","Derrota del lanzador"]];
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
 const exactPitcher=n.area==="pitcheo"?players.find(p=>p.nombre.toLocaleLowerCase("es")===String(n.propuesta?.jugadorNombre||"").toLocaleLowerCase("es")):null;
 return '<article class="narracion-pendiente"><p><b>Tigres vs. '+esc(n.rival||game?.rival||"Partido no localizado")+'</b> · '+esc(n.fecha||game?.fecha||"")+'</p><p><b>Narrador:</b> '+esc(n.narrador||"No indicado")+'</p><p><b>Relato original:</b><br>'+esc(n.relatoOriginal)+'</p><p><b>Interpretación automática:</b> Acción: '+esc(tipos.find(t=>t[0]===(n.propuesta?.tipo||""))?.[1]||n.propuesta?.tipo||"No identificada")+' · Jugador: '+esc(n.propuesta?.jugadorNombre||"No identificado")+' · Batazo: '+esc(n.propuesta?.tipoBatazo||"No indicado")+' · Dureza: '+esc(n.propuesta?.dureza||"No indicada")+' · Dirección: '+esc(n.propuesta?.direccion||"No indicada")+' · Código de batazo: '+esc(n.propuesta?.codigoBatazo||"No indicado")+' · Código Excel: '+esc(n.propuesta?.codigoEventoExcel||"No indicado")+' · Resultado: '+esc(n.propuesta?.resultado||"No identificado")+'</p>'+
 (n.propuesta?.resumenBateador?'<p><b>Resumen ofensivo:</b> VB '+Number(n.propuesta.resumenBateador.vecesAlBate||0)+' · H '+Number(n.propuesta.resumenBateador.hitsDeclarados||0)+' · 2B '+Number(n.propuesta.resumenBateador.dobles||0)+' · 3B '+Number(n.propuesta.resumenBateador.triples||0)+' · HR '+Number(n.propuesta.resumenBateador.jonrones||0)+' · Outs '+Number(n.propuesta.resumenBateador.outs||0)+' · K '+Number(n.propuesta.resumenBateador.ponches||0)+' · BB '+Number(n.propuesta.resumenBateador.bb||0)+' · IBB '+Number(n.propuesta.resumenBateador.bbIntencional||0)+' · DB '+Number(n.propuesta.resumenBateador.pelotazos||0)+' · CA '+Number(n.propuesta.carrerasAnotadas||0)+' · CI '+Number(n.propuesta.carrerasImpulsadas||0)+(n.propuesta.resumenBateador.asistencias||n.propuesta.resumenBateador.errores?' · Asistencias/errores defensivos pendientes de identificar por jugador.':'')+(n.propuesta.resumenBateador.coincide?' · Cuadra con VB y H.':' · NO CUADRA: corregir antes de aplicar.')+'</p>':'')+
 '<p>'+esc(n.propuesta?.observaciones||"")+'</p>'+
 '<label>Partido en Administración<select data-game="'+esc(n.id)+'">'+games.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===n.partidoId?"selected":"")+'>'+esc(p.fecha+" · Tigres vs. "+p.rival)+'</option>').join("")+'</select></label>'+
 '<label>Acción corregida / validada<select data-type="'+esc(n.id)+'">'+tipos.map(t=>'<option value="'+t[0]+'" '+(t[0]===(n.propuesta?.tipo||"")?"selected":"")+'>'+t[1]+'</option>').join("")+'</select></label>'+
 '<label>Jugador Tigres<select data-player="'+esc(n.id)+'"><option value="">Seleccionar jugador</option>'+players.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===exact?.id?"selected":"")+'>'+esc(p.nombre)+'</option>').join("")+'</select></label>'+
 '<label>Lanzador responsable (si aplica)<select data-pitcher="'+esc(n.id)+'"><option value="">No indicado</option>'+players.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===exactPitcher?.id?"selected":"")+'">'+esc(p.nombre)+'</option>').join("")+'</select></label>'+
 '<label>Receptor que recibe la asistencia por ponche<select data-catcher="'+esc(n.id)+'"><option value="">No indicado</option>'+players.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.nombre)+'</option>').join("")+'</select></label>'+
 '<label>Entrada del partido (desglose de pitcheo)<input type="number" min="1" max="20" data-inning="'+esc(n.id)+'" placeholder="Ej. 3"></label>'+
 '<label>Si es carrera rival, clasificar<select data-run-classification="'+esc(n.id)+'"><option value="">No indicada</option><option value="earned_run_allowed">Carrera limpia</option><option value="unearned_run_allowed">Carrera sucia</option></select></label>'+
 '<label>Corrección / nota del DT<textarea data-correction="'+esc(n.id)+'" rows="2" placeholder="Escribe la corrección sin borrar el relato original"></textarea></label>'+
 '<label><input type="checkbox" data-exencion="'+esc(n.id)+'"> El DT orientó a batear al primer lanzamiento: retirar el −1 MVP</label>'+
 '<button data-approve="'+esc(n.id)+'">Validar jugada</button> <button data-reject="'+esc(n.id)+'">Rechazar</button></article>';
 }).join("")||"<p>No hay jugadas pendientes de revisión.</p>")+
 '<h3>Historial de decisiones</h3><ul>'+items.filter(x=>x.estado!=="pendiente").map(n=>'<li>'+esc(n.relatoOriginal)+' — '+esc(n.estado)+(n.correccionDT?" · DT: "+esc(n.correccionDT):"")+'</li>').join("")+'</ul>';
 $("exportarPartidoNarrador").onclick=()=>{const p=games.find(x=>x.id===$("narradorPartido").value);if(!p)return;const pack={formato:"tigres-partido-narrador-v1",partido:{id:p.id,rival:p.rival,fecha:p.fecha,entradas:p.entradas,estado:p.estado},jugadores:(p.participantesTigres||[]).map(id=>players.find(j=>j.id===id)).filter(Boolean).map(j=>({id:j.id,nombre:j.nombre,numero:j.numero||"",posicion:j.posicion||""}))};download("Tigres_Partido_"+p.id+"_Narrador.json",pack);};
 $("archivoNarrador").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const pack=JSON.parse(await f.text());if(pack.formato!=="tigres-narraciones-transferencia-v1"||!Array.isArray(pack.narraciones))throw Error("El archivo no corresponde a Tigres Narrador.");let added=0,updated=0;pack.narraciones.forEach(n=>{if(!n.id)return;const existing=items.find(x=>x.id===n.id);if(existing){if(existing.estado==="pendiente"&&n.propuesta?.metodo){existing.propuesta=n.propuesta;existing.relatoOriginal=n.relatoOriginal||existing.relatoOriginal;existing.narrador=n.narrador||existing.narrador;updated++;}return;}items.push({...n,rival:pack.partido?.rival||"",fecha:pack.partido?.fecha||"",estado:"pendiente"});added++;});if(write(items)){alert("Importadas "+added+" narración(es) nuevas y actualizadas "+updated+" pendientes. Todavía no afectan estadísticas.");mount();}}catch(err){alert("No se pudo importar: "+err.message);}e.target.value="";};
 c.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>{const n=items.find(x=>x.id===b.dataset.approve);if(!n)return;const gameId=c.querySelector('[data-game="'+n.id+'"]').value,type=c.querySelector('[data-type="'+n.id+'"]').value,player=c.querySelector('[data-player="'+n.id+'"]').value,pitcher=c.querySelector('[data-pitcher="'+n.id+'"]').value,catcher=c.querySelector('[data-catcher="'+n.id+'"]').value,inning=c.querySelector('[data-inning="'+n.id+'"]').value,runClass=c.querySelector('[data-run-classification="'+n.id+'"]').value,correction=c.querySelector('[data-correction="'+n.id+'"]').value.trim(),exencion=c.querySelector('[data-exencion="'+n.id+'"]').checked;const normaliza=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const buscarId=nombre=>players.find(p=>normaliza(p.nombre)===normaliza(nombre))?.id||"";
const relacionados=[];
if(type==="rival_run_scored"){
 if(!runClass){alert("Clasifica la carrera rival como limpia o sucia para actualizar PCL y carreras permitidas.");return;}
 relacionados.push({tipo:runClass,lanzadorId:pitcher,cantidad:n.propuesta?.cantidad??1,area:"pitcheo",inning:Number(inning)||null});
}
const resumen=n.propuesta?.resumenBateador;
if(type==="resumen_bateador"){
 if(!resumen||!resumen.coincide){alert("El resumen tiene diferencias entre hits, outs y veces al bate. Corrige el resumen antes de incorporarlo.");return;}
 if(!player){alert("Selecciona el jugador Tigres del resumen.");return;}
 const resumenEventos=window.TigresAnotacion?.eventosDesdeResumenBateador(resumen,player,n.propuesta?.batazos)||[];
 relacionados.push(...resumenEventos);
}
const ci=Math.max(0,Number(n.propuesta?.carrerasImpulsadas)||0);
const idImpulsor=buscarId(n.propuesta?.impulsorNombre);
if(type&&ci>0&&idImpulsor&&type!=="rbi")relacionados.push({tipo:"rbi",jugadorId:idImpulsor,cantidad:ci});
const nombresAnotadores=[...(Array.isArray(n.propuesta?.anotadores)?n.propuesta.anotadores:[])];
if(n.propuesta?.anotaJugador&&player){
 const bateador=players.find(p=>p.id===player);
 if(bateador)nombresAnotadores.push(bateador.nombre);
}
const idsAnotadores=[...new Set(nombresAnotadores.map(buscarId).filter(Boolean))];
const ca=Math.max(0,Number(n.propuesta?.carrerasAnotadas)||0);
if(type&&ca>0&&idsAnotadores.length===ca){
 idsAnotadores.forEach(id=>{
  if(type==="run_scored"&&player===id)return;
  relacionados.push({tipo:"run_scored",jugadorId:id,cantidad:1});
 });
}
const categoria= n.area==="pitcheo"?"pitcheo":n.area==="defensiva"?"defensa":"ofensiva";
const codigoCorregido=window.TigresAnotacion?.codigoEvento(categoria,type)?.codigo||n.propuesta?.codigoEventoExcel||"";
const tipoGuardar=type==="resumen_bateador"?"":type;
const result=api.prepararEvento(gameId,tipoGuardar,player,pitcher,n.id,correction,{...n.propuesta,
 relatoOriginal:n.relatoOriginal,area:n.area,receptorId:catcher,inning:Number(inning)||null,cantidad:(type==="rbi"&&ci>0&&player===idImpulsor?ci:type==="run_scored"?1:(n.propuesta?.cantidad??1)),
 codigoEventoExcel:codigoCorregido,eventosRelacionados:relacionados,
 exencionPrimerLanzamiento:exencion||!!n.propuesta?.exencionPrimerLanzamiento
});if(!result.ok){alert(result.mensaje||"No se pudo guardar la jugada.");return;}n.estado="validada";n.validadaEn=new Date().toISOString();n.partidoAdministracionId=gameId;n.eventoOficial=type||null;n.jugadorValidadoId=player||null;n.lanzadorValidadoId=pitcher||null;n.correccionDT=correction;if(write(items)){alert(type?"Jugada validada e incorporada a las estadísticas.":"Relato validado sin sumar estadísticas.");mount();}});
 c.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>{const n=items.find(x=>x.id===b.dataset.reject);if(n&&confirm("¿Rechazar esta jugada?")){n.estado="rechazada";n.rechazadaEn=new Date().toISOString();write(items);mount();}});
}
document.querySelectorAll('[data-module="narraciones"]').forEach(b=>b.addEventListener("click",mount));
document.addEventListener("DOMContentLoaded",()=>{});
})();
