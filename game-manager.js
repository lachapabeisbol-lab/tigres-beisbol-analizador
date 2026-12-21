(function(){
"use strict";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const POS=["P","2","3","4","5","6","7","8","9","BD","BA"];
const VARIANTES=[
{id:"9-pitcher",canonical:"9_con_L_al_turno",label:"9 jugadores · lanzador batea",total:9,field:9,bd:0,ba:0},
{id:"9-bd",canonical:"9_sin_L_con_BD",label:"9 jugadores · con BD",total:9,field:8,bd:1,ba:0},
{id:"10-ba",canonical:"10_con_L_y_BA",label:"10 jugadores · lanzador + BA",total:10,field:9,bd:0,ba:1},
{id:"10-bd-ba",canonical:"10_con_BA_y_BD",label:"10 jugadores · BD + BA",total:10,field:8,bd:1,ba:1}
];
function mount(root,ctx){
if(!root||!ctx)return;
const equipos=Array.isArray(ctx.equipos)?ctx.equipos:[],jugadores=Array.isArray(ctx.jugadores)?ctx.jugadores:[];
const partidos=Array.isArray(ctx.partidos)?ctx.partidos:[];
const tigres=equipos.find(e=>/tigres/i.test(e.nombre||""));
const opciones=equipos.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.nombre)+'</option>').join("");
let actual=null,filter="todos",tab="visitante",draft={visitante:[],local:[]},validado={visitante:false,local:false};
root.innerHTML=`
<section class="gm-shell">
<div class="gm-brandbar" aria-label="Identidad Tigres de Marianao BC">
  <div class="gm-brand-left"><span class="gm-brand-overline">TIGRES DE</span><strong>MARIANAO BC</strong><small>ANALIZADOR DE BÉISBOL</small></div>
  <div class="gm-brand-right"><img src="/assets/tigres-neon-icon.webp" alt="Tigre neón TM"><span>By Ewy.D</span></div>
</div>
<div class="gm-intro"><div><span class="gm-kicker">CENTRO DE CONTROL DEL PARTIDO</span><h1>Game Manager</h1><p>Prepara el encuentro, confirma las alineaciones y luego entra al anotador para registrar cada incidencia.</p></div><div class="gm-step"><span>01</span><b>CONFIGURAR</b><small>ANTES DE ANOTAR</small></div></div>
<header class="gm-head"><div><span class="gm-kicker">TIGRES DE MARIANAO BC</span><h2>Partidos registrados</h2><p>Selecciona un encuentro o crea uno nuevo.</p></div><button type="button" class="gm-add" id="gm-add">＋ Nuevo juego</button></header>
<nav class="gm-tabs" aria-label="Estado de partidos"><button type="button" class="active" data-filter="todos">Todos</button><button type="button" data-filter="programado">Programados</button><button type="button" data-filter="en_curso">En curso</button><button type="button" data-filter="finalizado">Finalizados</button></nav>
<div id="gm-list" class="gm-list" aria-live="polite"></div>
<section id="gm-form-wrap" class="gm-form-wrap" hidden>
<div class="gm-form-title"><div><span class="gm-kicker">CONFIGURACIÓN PREVIA</span><h3>Crear partido</h3></div><button type="button" class="gm-close" id="gm-close">×</button></div>
<form id="gm-form">
<div class="gm-teams">
<label><span>VISITANTE · BATEA PRIMERO</span><select id="gm-visitor" required><option value="">Seleccionar visitante</option>${opciones}<option value="__manual__">Otro equipo (escribir nombre)</option></select><input id="gm-visitor-name" placeholder="Nombre del visitante" hidden></label>
<div class="gm-vs">VS</div>
<label><span>LOCAL · FILDEA PRIMERO</span><select id="gm-local" required><option value="">Seleccionar local</option>${opciones}<option value="__manual__">Otro equipo (escribir nombre)</option></select><input id="gm-local-name" placeholder="Nombre del equipo local" hidden></label>
</div>
<label class="gm-field">Nombre del juego <input id="gm-name" placeholder="Ej. Jornada 1 · Tigres vs. rival"></label>
<div class="gm-fields-two"><label class="gm-field">Fecha <input id="gm-date" type="date" required></label><label class="gm-field">Entradas <input id="gm-innings" type="number" min="7" max="7" value="7" readonly></label></div>
<label class="gm-field">Variante de alineación<select id="gm-variant" required>${VARIANTES.map(v=>'<option value="'+v.id+'">'+v.label+'</option>').join("")}</select></label>
<label class="gm-check"><input id="gm-tiebreak" type="checkbox" checked> Aplicar regla de desempate del torneo si termina empatado después de 7 entradas</label>
<div class="gm-form-actions"><button type="button" class="gm-secondary" id="gm-cancel">Cancelar</button><button type="submit" class="gm-primary">Guardar y confeccionar alineaciones</button></div>
</form></section>
<section id="gm-lineup-wrap" class="gm-lineup-wrap" hidden></section>
</section>`;
const $=s=>root.querySelector(s),formWrap=$("#gm-form-wrap"),form=$("#gm-form"),visitor=$("#gm-visitor"),visitorName=$("#gm-visitor-name"),local=$("#gm-local"),localName=$("#gm-local-name"),date=$("#gm-date");
date.value=new Date().toISOString().slice(0,10);if(tigres)local.value=tigres.id;
visitor.addEventListener("change",()=>{visitorName.hidden=visitor.value!=="__manual__";visitorName.required=visitor.value==="__manual__";if(visitor.value==="__manual__"&&local.value==="__manual__"){local.value="";localName.hidden=true;localName.required=false;}if(tigres&&visitor.value===tigres.id&&local.value===tigres.id)local.value="";});
local.addEventListener("change",()=>{localName.hidden=local.value!=="__manual__";localName.required=local.value==="__manual__";if(local.value==="__manual__"&&visitor.value==="__manual__"){visitor.value="";visitorName.hidden=true;visitorName.required=false;}if(tigres&&local.value===tigres.id&&visitor.value===tigres.id)visitor.value="";});
$("#gm-add").onclick=()=>{formWrap.hidden=false;formWrap.scrollIntoView({behavior:"smooth",block:"start"});};
const close=()=>{formWrap.hidden=true;form.reset();date.value=new Date().toISOString().slice(0,10);if(tigres)local.value=tigres.id;visitorName.hidden=true;visitorName.required=false;localName.hidden=true;localName.required=false;};
$("#gm-close").onclick=close;$("#gm-cancel").onclick=close;
function render(filterArg=filter){
filter=filterArg;const list=$("#gm-list");
const filtered=partidos.filter(p=>filter==="todos"||p.estado===filter);
list.innerHTML=filtered.length?filtered.slice().sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||"")).map(p=>{
const home=p.localNombre||equipos.find(e=>e.id===p.localId)?.nombre||"Local",away=p.visitanteNombre||p.rival||"Visitante";
const status=p.estado==="finalizado"?"FINALIZADO":p.estado==="programado"?"PROGRAMADO":"EN CURSO";
return '<article class="gm-game"><div class="gm-game-top"><span class="gm-status gm-'+esc(p.estado||"en_curso")+'">'+status+'</span><time>'+esc(p.fecha||"Sin fecha")+'</time></div><div class="gm-match"><div><b>'+esc(away)+'</b><small>VISITANTE</small></div><strong>VS</strong><div><b>'+esc(home)+'</b><small>LOCAL</small></div></div><div class="gm-game-bottom"><span>7 entradas · '+esc(p.varianteAlineacion||"Alineación pendiente")+'</span><span class="gm-score">'+(Number(p.carrerasVisitante)||0)+' – '+(Number(p.carrerasLocal)||0)+'</span></div><button type="button" class="gm-open-lineup" data-lineup="'+esc(p.id)+'">'+(p.alineacionesValidadas?"Abrir alineaciones / partido":"Completar alineaciones")+'</button>'+(p.estado==="en_curso"?'<button type="button" class="gm-finalize" data-finalize="'+esc(p.id)+'">Finalizar partido</button>':"")+'</article>';
}).join(""):'<div class="gm-empty"><span>⚾</span><b>No hay partidos en esta lista</b><small>Pulsa «Nuevo juego» para configurar el próximo encuentro.</small></div>';
list.querySelectorAll("[data-lineup]").forEach(b=>b.onclick=()=>openLineups(partidos.find(p=>p.id===b.dataset.lineup)));
list.querySelectorAll("[data-finalize]").forEach(b=>b.onclick=()=>{const p=partidos.find(x=>x.id===b.dataset.finalize);if(!p||p.estado==="finalizado")return;if(!confirm("¿Finalizar este partido? Solo entonces se incluirá en el MVP de temporada."))return;const anterior=p.estado;p.estado="finalizado";if(ctx.finalizarPartido?.(p)===false){p.estado=anterior;return;}render();});
}
root.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{root.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("active",x===b));render(b.dataset.filter);});
form.onsubmit=ev=>{
ev.preventDefault();const vId=visitor.value,lId=local.value;
if(!vId||!lId||vId===lId){alert("Selecciona dos equipos diferentes.");return;}
const vt=equipos.find(e=>e.id===vId),lt=equipos.find(e=>e.id===lId),vName=vId==="__manual__"?visitorName.value.trim():(vt?.nombre||""),lName=lId==="__manual__"?localName.value.trim():(lt?.nombre||"");
if(!vName||!lName){alert("Escribe o selecciona los nombres de ambos equipos.");return;}
if(vName.toLocaleLowerCase()===lName.toLocaleLowerCase()){alert("El equipo visitante y el local deben ser diferentes.");return;}
const variant=VARIANTES.find(x=>x.id===$("#gm-variant").value);
const rivalName=/tigres/i.test(vName)?lName:vName;
const p={id:ctx.nuevoId(),nombre:$("#gm-name").value.trim(),rival:rivalName,visitanteId:vId==="__manual__"?null:vId,localId:lId==="__manual__"?null:lId,visitanteNombre:vName,localNombre:lName,fecha:date.value,entradas:7,estado:"programado",desempate:$("#gm-tiebreak").checked,varianteAlineacion:variant.id,varianteAlineacionCanonica:variant.canonical,configuracionAlineacion:{total:variant.total,bd:!!variant.bd,ba:!!variant.ba},alineaciones:{visitante:[],local:[]},alineacionesValidadas:false,participantesTigres:[],carrerasTigres:0,carrerasRival:0,carrerasVisitante:0,carrerasLocal:0,eventos:[],ajustesDT:[]};
if(ctx.crearPartido(p)===false)return;close();openLineups(p);render();
};
function equipoInfo(side,p){
const id=side==="visitante"?p.visitanteId:p.localId;
const name=side==="visitante"?p.visitanteNombre:p.localNombre;
const team=equipos.find(e=>e.id===id);
const esTigres=/tigres/i.test(name||team?.nombre||"");
const roster=jugadores.filter(j=>esTigres?(j.equipoId===id||j.equipoId==="tigres-marianao"||/tigres/i.test(equipos.find(e=>e.id===j.equipoId)?.nombre||"")):j.equipoId===id);
return {id,name,esTigres,roster};
}
function openLineups(p){
if(!p)return;actual=p;
draft={visitante:Array.isArray(p.alineaciones?.visitante)?p.alineaciones.visitante.map(x=>({... (x||{})})):[],local:Array.isArray(p.alineaciones?.local)?p.alineaciones.local.map(x=>({...x||{}})):[]};
validado={visitante:!!p.alineaciones?.visitanteValidada,local:!!p.alineaciones?.localValidada};
if(p.alineacionesValidadas){validado.visitante=true;validado.local=true;}
renderLineups();
}
function renderLineups(){
const wrap=$("#gm-lineup-wrap");wrap.hidden=false;
const variant=VARIANTES.find(x=>x.id===actual.varianteAlineacion)||VARIANTES[0],info=equipoInfo(tab,actual),rows=draft[tab];
wrap.innerHTML=`
<div class="gm-form-title"><div><span class="gm-kicker">PASO OBLIGATORIO · ANTES DE ANOTAR</span><h3>${esc(actual.visitanteNombre)} vs. ${esc(actual.localNombre)}</h3></div><button type="button" class="gm-close" id="gm-lineup-close">×</button></div>
<div class="gm-progress"><span class="${validado.visitante?"done":""}">Visitante ${validado.visitante?"✓":"· pendiente"}</span><span class="${validado.local?"done":""}">Local ${validado.local?"✓":"· pendiente"}</span></div>
<div class="gm-lineup-tabs"><button type="button" data-side="visitante" class="${tab==="visitante"?"active":""}">Visitante · batea primero</button><button type="button" data-side="local" class="${tab==="local"?"active":""}">Local · fildea primero</button></div>
<p class="gm-lineup-help"><b>${esc(info.name)}</b> · ${variant.total} turnos al bate. ${info.roster.length?"Selecciona jugadores de la nómina o escribe un nombre.":"Sin nómina cargada: escribe el nombre o usa 1–9, BD o BA como identificación."}</p>
<div class="gm-lineup-head"><span>#</span><span>BATEADOR / IDENTIFICACIÓN</span><span>POSICIÓN</span></div>
<div class="gm-lineup-rows">${Array.from({length:variant.total},(_,i)=>{
const r=rows[i]||{orden:i+1,nombre:"",jugadorId:"",posicion:""};
const opts=info.roster.map(j=>'<option value="'+esc(j.id)+'" '+(r.jugadorId===j.id?"selected":"")+'>'+esc(j.nombre)+'</option>').join("");
return '<div class="gm-lineup-row"><b>'+String(i+1).padStart(2,"0")+'</b><div class="gm-player-cell">'+(info.roster.length?'<select data-player="'+i+'"><option value="">Seleccionar jugador…</option>'+opts+'<option value="__manual__" '+(!r.jugadorId&&r.nombre?"selected":"")+'>Escribir / posición como identificación</option></select>':'')+'<input data-name="'+i+'" value="'+esc(r.nombre||"")+'" placeholder="Nombre o posición 1–9, BD, BA" '+(info.roster.length&&r.jugadorId?"hidden":"")+'><small class="gm-player-number">'+(r.numero?"#"+esc(r.numero):"")+'</small></div><select data-pos="'+i+'" aria-label="Posición defensiva del turno '+(i+1)+'">'+POS.map(x=>'<option value="'+x+'" '+(r.posicion===x?"selected":"")+'>'+(x==="P"?"1 · Lanzador":x)+'</option>').join("")+'</select></div>';
}).join("")}</div>
<div class="gm-lineup-actions"><button type="button" class="gm-secondary" id="gm-save-draft">Guardar alineación</button><button type="button" class="gm-primary" id="gm-validate">${validado[tab]?"Modificar alineación":"Validar alineación "+tab}</button></div>
<div class="gm-validation-note" id="gm-validation-note">${validado[tab]?"Alineación validada.":""}</div>
<div class="gm-start-wrap"><p>${validado.visitante&&validado.local?"Las dos alineaciones están validadas. Ya se puede iniciar el partido.":"Para comenzar, valida las dos alineaciones."}</p><button type="button" class="gm-primary" id="gm-start" ${validado.visitante&&validado.local?"":"disabled"}>⚾ Comenzar partido y abrir anotación</button></div>`;
$("#gm-lineup-close").onclick=()=>{wrap.hidden=true;actual=null;};
wrap.querySelectorAll("[data-side]").forEach(b=>b.onclick=()=>{captureRows();tab=b.dataset.side;renderLineups();});
wrap.querySelectorAll("[data-player]").forEach(sel=>sel.onchange=()=>{
const i=Number(sel.dataset.player);captureRows(i);const r=rows[i]||{orden:i+1};
if(sel.value==="__manual__"){r.jugadorId="";r.nombre="";r.numero="";rows[i]=r;renderLineups();return;}
const j=info.roster.find(x=>x.id===sel.value);r.jugadorId=j?.id||"";r.nombre=j?.nombre||"";r.numero=j?.numero||"";rows[i]=r;renderLineups();
});
wrap.querySelectorAll("[data-name]").forEach(inp=>inp.oninput=()=>{const i=Number(inp.dataset.name);const valor=inp.value.trim().toUpperCase();const posAuto=valor==="1"?"P":(/^(?:[2-9]|BD|BA)$/.test(valor)?valor:"");rows[i]={...(rows[i]||{orden:i+1}),nombre:inp.value,jugadorId:"",posicion:posAuto||(rows[i]?.posicion||"")};const pos=wrap.querySelector("[data-pos=\""+i+"\"]");if(pos&&posAuto)pos.value=posAuto;});
wrap.querySelectorAll("[data-pos]").forEach(sel=>sel.onchange=()=>{const i=Number(sel.dataset.pos);rows[i]={...(rows[i]||{orden:i+1}),posicion:sel.value||(draft[tab][i]?.posicion||"")};});
$("#gm-save-draft").onclick=()=>{captureRows();if(!saveLineups()){$("#gm-validation-note").textContent="No se pudo guardar. Comprueba el espacio disponible y vuelve a intentar.";return;}$("#gm-validation-note").textContent="Alineación guardada. Aún falta validarla.";};
$("#gm-validate").onclick=()=>{if(validado[tab]){validado[tab]=false;if(!saveLineups()){validado[tab]=true;$("#gm-validation-note").textContent="No se pudo guardar el cambio.";return;}renderLineups();return;}captureRows();const error=validateSide(tab,variant,info,draft[tab]);if(error){$("#gm-validation-note").textContent=error;return;}validado[tab]=true;if(!saveLineups()){validado[tab]=false;$("#gm-validation-note").textContent="No se pudo guardar la validación. Inténtalo otra vez.";return;}renderLineups();};
$("#gm-start").onclick=()=>{if(!(validado.visitante&&validado.local))return;captureRows();if(!saveLineups())return;const estadoAnterior=actual.estado,fechaAnterior=actual.fechaInicio;actual.alineacionesValidadas=true;actual.estado="en_curso";actual.fechaInicio=actual.fechaInicio||new Date().toISOString();const tigresSide=equipoInfo("visitante",actual).esTigres?"visitante":(equipoInfo("local",actual).esTigres?"local":null);if(tigresSide)actual.participantesTigres=draft[tigresSide].map(x=>x?.jugadorId).filter(Boolean);if(ctx.comenzarPartido&&ctx.comenzarPartido(actual)===false){actual.estado=estadoAnterior;actual.fechaInicio=fechaAnterior;return;}wrap.hidden=true;ctx.abrirAnotacion?.(actual);};
}
function captureRows(skipIndex=-1){
if(!actual)return;const info=equipoInfo(tab,actual),els=$("#gm-lineup-wrap");
els.querySelectorAll("[data-name]").forEach(inp=>{if(inp.hidden)return;const i=Number(inp.dataset.name);if(i===skipIndex)return;draft[tab][i]={...(draft[tab][i]||{orden:i+1}),nombre:inp.value.trim(),jugadorId:""};});
els.querySelectorAll("[data-pos]").forEach(sel=>{const i=Number(sel.dataset.pos);draft[tab][i]={...(draft[tab][i]||{orden:i+1}),posicion:sel.value||(draft[tab][i]?.posicion||"")};});
els.querySelectorAll("[data-player]").forEach(sel=>{const i=Number(sel.dataset.player);if(i===skipIndex)return;if(sel.value&&sel.value!=="__manual__"){const j=info.roster.find(x=>x.id===sel.value);draft[tab][i]={...(draft[tab][i]||{orden:i+1}),jugadorId:j?.id||"",nombre:j?.nombre||"",numero:j?.numero||""};}});
}
function validateSide(side,variant,info,rows){
if(rows.length!==variant.total)return "La alineación debe tener exactamente "+variant.total+" turnos.";
const filled=rows.slice(0,variant.total);
if(filled.some(r=>!String(r.nombre||"").trim()))return "Completa el bateador o identificación en todos los turnos.";
const positions=filled.map(r=>r.posicion);
if(positions.some(x=>!POS.includes(x)))return "Selecciona la posición de cada turno.";
const counts=positions.reduce((m,x)=>(m[x]=(m[x]||0)+1,m),{});
if(Object.values(counts).some(n=>n>1))return "No repitas posiciones defensivas ni BD/BA.";
if((counts.BD||0)!==variant.bd||(counts.BA||0)!==variant.ba)return "Esta variante requiere "+variant.field+" posiciones defensivas, "+variant.bd+" BD y "+variant.ba+" BA.";
if(POS.slice(0,9).filter(x=>counts[x]).length!==variant.field)return "Debes cubrir "+variant.field+" posiciones defensivas distintas.";
const ids=filled.map(r=>r.jugadorId).filter(Boolean);if(new Set(ids).size!==ids.length)return "No repitas al mismo jugador en dos turnos.";
return "";
}
function saveLineups(){
const variant=VARIANTES.find(x=>x.id===actual.varianteAlineacion)||VARIANTES[0];const normaliza=side=>Array.from({length:variant.total},(_,i)=>({...({orden:i+1,nombre:"",jugadorId:"",posicion:""}),...(draft[side][i]||{})}));draft.visitante=normaliza("visitante");draft.local=normaliza("local");actual.alineaciones={visitante:draft.visitante.map(x=>({...x})),local:draft.local.map(x=>({...x})),visitanteValidada:validado.visitante,localValidada:validado.local};
actual.alineacionesValidadas=validado.visitante&&validado.local;
if(ctx.guardarPartido&&ctx.guardarPartido(actual)===false)return false;
return true;
}
render();
}
window.TigresGameManager={mount,variantes:VARIANTES};
})();