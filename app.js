
const DB_KEY = "tigres_beisbol_datos_v3";

const NOMINA_TIGRES = [
  "Eduardo R. Rodríguez Betancourt",
  "Víctor Machín Aranzola",
  "José A Estrada Ramírez",
  "Yadel Ferrales Pérez",
  "Óscar Martínez Mendoza",
  "Yubiskyi Cabrera Espinoza",
  "Hilier Cutiño Perdomo",
  "Orlando Marrero García",
  "Leonel Romero Vazquez",
  "Yusnier Blanco Espinosa",
  "Juan C García Velázquez",
  "Keiber Ramírez Pérez",
  "Yoilan Sánchez Hechavarría",
  "Leonardo J Leonard Cedeño",
  "Matius González Araujo",
  "Maykol Hernández Garcés",
  "Siomelis Calderin Veliz",
  "Abel A Jauregui Cue",
  "Misael Milan Martines",
  "Carlos Enrique Gonzalez Serrano"
];

const BASE = {
  equipos: [],
  jugadores: [],
  partidos: [],
  anotaciones: [],
  lanzadores: [],
  reglamentos: [],
  calendarioTorneo: [],
  version: 1
};

let errorCargaDatos = false;

function cargarDatos() {
  const guardado = localStorage.getItem(DB_KEY);
  let datos;

  if (guardado) {
    try {
      const leido = JSON.parse(guardado);
      if (!leido || typeof leido !== "object" || Array.isArray(leido)) {
        throw new Error("Formato de respaldo inválido");
      }
      datos = { ...BASE, ...leido };
      for (const clave of Object.keys(BASE)) {
        if (clave !== "version" && !Array.isArray(datos[clave])) {
          throw new Error("Estructura inválida en " + clave);
        }
      }
    } catch (error) {
      // Protección: nunca reemplazar automáticamente datos existentes dañados.
      errorCargaDatos = true;
      return {
        ...BASE,
        equipos: [{
          id: "tigres-marianao",
          nombre: "TIGRES DE MARIANAO BC",
          localidad: "Marianao"
        }],
        jugadores: NOMINA_TIGRES.map((nombre, i) => ({
          id: "tigres-" + (i + 1), nombre,
          equipoId: "tigres-marianao", numero: "", posicion: ""
        }))
      };
    }
  } else {
    datos = { ...BASE };
  }

  for (const clave of Object.keys(BASE)) {
    if (clave !== "version" && !Array.isArray(datos[clave])) {
      datos[clave] = [];
    }
  }

  if (datos.equipos.length === 0) {
    datos.equipos.push({
      id: "tigres-marianao",
      nombre: "TIGRES DE MARIANAO BC",
      localidad: "Marianao"
    });
  }

  if (datos.jugadores.length === 0) {
    datos.jugadores = NOMINA_TIGRES.map((nombre, i) => ({
      id: "tigres-" + (i + 1),
      nombre,
      equipoId: "tigres-marianao",
      numero: "",
      posicion: ""
    }));
  }

  if (!errorCargaDatos) {
    localStorage.setItem(DB_KEY, JSON.stringify(datos));
  }
  return datos;
}

let datos = cargarDatos();
let editandoEquipo = null;
let editandoJugador = null;

function guardarDatos() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(datos));
    errorCargaDatos = false;
    return true;
  } catch (error) {
    alert("No se pudieron guardar los datos.");
    return false;
  }
}

function escapar(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, letra => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[letra]);
}

function nuevoId() {
  return "id-" + Date.now() + "-" +
    Math.random().toString(36).slice(2, 7);
}

function nombreEquipo(id) {
  const encontrado = datos.equipos.find(e => e.id === id);
  return encontrado ? encontrado.nombre : "Sin equipo";
}


function jugadoresTigres() {
  return datos.jugadores.filter(j => {
    const e = datos.equipos.find(x => x.id === j.equipoId);
    return j.equipoId === "tigres-marianao" || (e && /tigres/i.test(e.nombre));
  });
}
function textoJugador(id) {
  const j = datos.jugadores.find(x => x.id === id);
  return j ? j.nombre : "Jugador no encontrado";
}
function mostrarPartidos(c) {
  const js = jugadoresTigres();
  const pruebas = datos.partidos.filter(p => p.esPrueba === true);
  c.innerHTML = "<h2>Partidos</h2>" +
    '<form id="formPartido"><label>Rival <input id="rivalPartido" required></label>' +
    '<label>Fecha <input id="fechaPartido" type="date" required></label>' +
    '<label>Entradas <input id="entradasPartido" type="number" min="1" max="20" value="9"></label>' +
    '<label class="aviso-prueba"><input id="nuevoEsPrueba" type="checkbox"> Crear como partido de PRUEBA</label>' +
    "<fieldset><legend>Participantes Tigres</legend>" +
    js.map(j => '<label><input type="checkbox" name="participantes" value="' + escapar(j.id) + '" checked> ' + escapar(j.nombre) + "</label>").join("") +
    '</fieldset><button type="submit">Crear partido</button></form>' +
    '<section class="gestion-pruebas"><h3>Partidos de prueba</h3><p>Solo se borrarán los partidos que estén marcados expresamente como prueba. Los partidos originales quedan protegidos.</p><p><b>' + pruebas.length + '</b> partido(s) marcado(s) como prueba.</p><button type="button" id="borrarPartidosPrueba" ' + (pruebas.length ? "" : "disabled") + '>Borrar partidos de prueba</button></section>' +
    '<h3>Partidos registrados</h3>' +
    datos.partidos.map(p => '<article><b>Tigres vs. ' + escapar(p.rival) + '</b> ' + (p.esPrueba ? '<strong class="etiqueta-prueba">PRUEBA</strong>' : '<strong class="etiqueta-original">ORIGINAL</strong>') +
      '<p>' + escapar(p.fecha) + ' · ' + (p.estado==="finalizado"?"Finalizado":"En curso") + '</p><p>Marcador: ' + (p.carrerasTigres||0) + " - " + (p.carrerasRival||0) + '</p>' +
      '<label><input type="checkbox" data-marcar-prueba="' + escapar(p.id) + '" ' + (p.esPrueba ? "checked" : "") + '> Marcar como partido de prueba</label><br>' +
      '<button data-abrir-partido="' + escapar(p.id) + '">Abrir</button> <button class="boton-anotacion-rapida" data-anotar-partido="' + escapar(p.id) + '">⚾ Anotación rápida</button>' +
      (p.estado==="finalizado"?"":' <button data-finalizar-partido="' + escapar(p.id) + '">Finalizar</button>') + "</article>").join("") || "<p>Aún no hay partidos.</p>";
  document.getElementById("fechaPartido").value = new Date().toISOString().slice(0,10);
  document.getElementById("formPartido").onsubmit = ev => {
    ev.preventDefault();
    const p={id:nuevoId(),rival:document.getElementById("rivalPartido").value.trim(),fecha:document.getElementById("fechaPartido").value,
      entradas:Number(document.getElementById("entradasPartido").value)||9,estado:"en_curso",
      esPrueba:document.getElementById("nuevoEsPrueba").checked,
      carrerasTigres:0,carrerasRival:0,
      participantesTigres:[...c.querySelectorAll('[name="participantes"]:checked')].map(x=>x.value),eventos:[],ajustesDT:[]};
    if(!p.rival)return; datos.partidos.push(p); if(guardarDatos())mostrarPartidos(c);
  };
  c.querySelectorAll("[data-marcar-prueba]").forEach(ch=>ch.onchange=()=>{
    const p=datos.partidos.find(x=>x.id===ch.dataset.marcarPrueba);
    if(!p)return;
    if(ch.checked && !confirm("¿Marcar este partido como PRUEBA? Solo así podrá incluirse al borrado de pruebas.")){mostrarPartidos(c);return;}
    p.esPrueba=ch.checked;
    if(guardarDatos())mostrarPartidos(c);
  });
  const borrar=document.getElementById("borrarPartidosPrueba");
  if(borrar)borrar.onclick=()=>{
    const ids=datos.partidos.filter(p=>p.esPrueba===true).map(p=>p.id);
    if(!ids.length)return;
    if(!confirm("Se borrarán "+ids.length+" partido(s) marcados como PRUEBA y sus acciones asociadas. Los partidos originales no se tocarán. ¿Continuar?"))return;
    datos.partidos=datos.partidos.filter(p=>p.esPrueba!==true);
    if(guardarDatos())mostrarPartidos(c);
  };
  c.querySelectorAll("[data-abrir-partido]").forEach(b=>b.onclick=()=>mostrarDetallePartido(c,datos.partidos.find(p=>p.id===b.dataset.abrirPartido)));
  c.querySelectorAll("[data-anotar-partido]").forEach(b=>b.onclick=()=>mostrarAnotacion(c,b.dataset.anotarPartido));
  c.querySelectorAll("[data-finalizar-partido]").forEach(b=>b.onclick=()=>{
    const p=datos.partidos.find(x=>x.id===b.dataset.finalizarPartido);
    if(p&&confirm("¿Finalizar el partido?")){p.estado="finalizado";if(guardarDatos())mostrarPartidos(c);}
  });
}
function mostrarDetallePartido(c,p) {
  if(!p)return;
  const m=window.TigresStats.calcularMVP(p.eventos||[],p.ajustesDT||[],p.participantesTigres||[]);
  c.innerHTML="<h2>Tigres vs. "+escapar(p.rival)+"</h2><p>"+escapar(p.fecha)+" · "+p.estado+"</p>"+
    '<form id="formMarcador"><label>Carreras Tigres <input id="ct" type="number" min="0" value="'+(p.carrerasTigres||0)+'"></label><label>Carreras rival <input id="cr" type="number" min="0" value="'+(p.carrerasRival||0)+'"></label><button>Guardar marcador</button></form>'+
    "<h3>MVP del partido</h3><p>"+(m.mvp.map(x=>escapar(textoJugador(x.jugadorId))+" ("+x.total+")").join(", ")||"Sin acciones anotadas")+"</p>"+
    "<ol>"+m.tabla.map(x=>"<li>"+escapar(textoJugador(x.jugadorId))+": "+x.total+" puntos; +"+x.positivos+" / -"+x.negativos+" / DT "+x.ajustesDT+"</li>").join("")+"</ol>"+
    "<h3>Lanzamientos recibidos por CB · este partido</h3><ul>"+(p.eventos||[]).filter(ev=>ev.tipo==="plate_appearance").map(ev=>"<li>"+escapar(textoJugador(ev.jugadorId))+": "+(Number(ev.lanzamientos)||0)+" lanzamientos · conteo "+(Number(ev.bolas)||0)+"-"+(Number(ev.strikes)||0)+"</li>").join("")+"</ul>"+"<section class=\"panel\"><h3>Secuencia del partido · jugada por jugada</h3><ol class=\"tigres-play-by-play\">"+(p.eventos||[]).map((ev,i)=>"<li><b>"+(i+1)+".</b> "+escapar((TIPOS_EVENTO.find(t=>t[0]===ev.tipo)||[ev.tipo,ev.tipo])[1])+" · "+escapar(textoJugador(ev.jugadorId||ev.lanzadorId))+(ev.codigoBatazo?" · "+escapar(ev.codigoBatazo):"")+(ev.direccion?" · dirección "+escapar(ev.direccion):"")+"</li>").join("")+"</ol><h3>Mapas del partido</h3><div id=\"mapasPartido\"></div></section>"+
    '<h3>Ajuste del director técnico</h3><form id="formAjuste"><select id="ajJugador">'+(p.participantesTigres||[]).map(id=>'<option value="'+escapar(id)+'">'+escapar(textoJugador(id))+"</option>").join("")+'</select><input id="ajPuntos" type="number" step="1" placeholder="Puntos +/-" required><input id="ajMotivo" placeholder="Justificación" required><button>Guardar ajuste</button></form>'+
    "<ul>"+(p.ajustesDT||[]).map(a=>"<li>"+escapar(textoJugador(a.jugadorId))+": "+a.puntos+" — "+escapar(a.motivo)+"</li>").join("")+"</ul>"+
    '<button id="detalleAnotar" class="boton-anotacion-rapida">⚾ ABRIR ANOTACIÓN RÁPIDA</button> <button id="volverPartidos">Volver</button>';
  document.getElementById("formMarcador").onsubmit=ev=>{ev.preventDefault();p.carrerasTigres=Number(document.getElementById("ct").value)||0;p.carrerasRival=Number(document.getElementById("cr").value)||0;if(guardarDatos())mostrarDetallePartido(c,p);};
  document.getElementById("formAjuste").onsubmit=ev=>{ev.preventDefault();p.ajustesDT=p.ajustesDT||[];p.ajustesDT.push({id:nuevoId(),jugadorId:document.getElementById("ajJugador").value,puntos:Number(document.getElementById("ajPuntos").value),motivo:document.getElementById("ajMotivo").value.trim()});if(guardarDatos())mostrarDetallePartido(c,p);};
  document.getElementById("detalleAnotar").onclick=()=>mostrarAnotacion(c,p.id);
  document.getElementById("volverPartidos").onclick=()=>mostrarPartidos(c);
  if(window.TigresMapas)window.TigresMapas.renderizar(document.getElementById("mapasPartido"),(p.eventos||[]).filter(ev=>ev.area!=="defensiva"&&(["single","double","triple","home_run","fielding_error","out","productive_out","strikeout"].includes(ev.tipo)||ev.batazos?.length)),(p.eventos||[]).filter(ev=>ev.area==="defensa"||ev.area==="defensiva"||["putout","assist","fielding_error","double_play","triple_play"].includes(ev.tipo)),datos.jugadores);
}
const TIPOS_EVENTO=[
 ["plate_appearance","Comparecencia · conteo y lanzamientos (MVP automático)"],["single","Hit sencillo (+1 MVP)"],["double","Doble (+1 MVP)"],["triple","Triple (+1 MVP)"],["home_run","Jonrón (+1 MVP)"],
 ["walk","Base por bolas (+2 MVP)"],["intentional_walk","Base intencional (+1 MVP)"],["hit_by_pitch","Golpeado (+1 MVP)"],["strikeout","Ponche (-1 MVP)"],
 ["out","Out normal (0 MVP)"],["productive_out","Out productivo (+1 MVP)"],["sacrifice_fly","Fly sacrificio (+1 MVP)"],
 ["sacrifice_bunt","Toque sacrificio (+1 MVP)"],["stolen_base","Base robada (+1 MVP)"],["caught_stealing","Cogido robando (-3 MVP)"],
 ["fielding_error","Error defensivo (-1 MVP)"],["baserunning_out","Out por descuido (-1 MVP)"],
 ["earned_run_allowed","Carrera limpia permitida (-1 MVP)"],["run_scored","Carrera anotada por Tigres (+1 MVP)"],["rival_run_scored","Carrera anotada por rival (-1 MVP)"],["rbi","Carrera impulsada (+1 por carrera)"],
 ["putout","Out de fildeo (+1 MVP)"],["assist","Asistencia (+1 MVP)"],["pitching_out","Out de lanzador (+1 MVP)"],["pitch_hit","Hit permitido (-1 MVP)"],
 ["pitch_walk","Base por bolas permitida (-1 MVP)"],["pitch_strikeout","Ponche propinado (+2 MVP)"],["pitch_win","Victoria del lanzador (+2 MVP)"],["pitch_loss","Derrota del lanzador (-1 MVP)"],["scoreless_inning","Inning sin carreras (+1 MVP)"]
];

function interpretarTextoPartido(relato, roster) {
  const original=String(relato||"").trim(), limpio=original.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const resumen=original.match(/^\s*(.*?)\s+(\d+)\s*[-–]\s*(\d+)\b/i);
  const nombreJugador=(original.match(/^\s*(.*?)\s+(?:\d+\s*[-–]\s*\d+|al\s+bate|conecta|pega|batea)/i)||[])[1]||"";
  const jugador=(roster||[]).find(j=>j.nombre&&nombreJugador&&j.nombre.toLowerCase().includes(nombreJugador.toLowerCase()))?.nombre||(resumen?resumen[1].replace(/[,;:|]+$/,"").trim():nombreJugador.trim());
  const bb=(limpio.match(/\b(?:bb|base por bolas|boleto)\b/g)||[]).length,pel=(limpio.match(/\bpelotazos?\b/g)||[]).length,hits=(limpio.match(/\b(?:hit|imparable|sencillo|doble|triple|jonron|cuadrangular)\b/g)||[]).length,outs=(limpio.match(/\b(?:out|ponche|strikeout|retirado)\b/g)||[]).length;
  let accion="No identificada";if(/jonron|cuadrangular|vuelacerca/.test(limpio))accion="Jonrón";else if(/doble/.test(limpio))accion="Doble";else if(/triple/.test(limpio))accion="Triple";else if(/base por bolas|\bbb\b|boleto/.test(limpio))accion="Base por bolas";else if(/pelotazo|golpeado por/.test(limpio))accion="Pelotazo";else if(/ponche|strikeout/.test(limpio))accion="Ponche";else if(/error/.test(limpio))accion="Error";else if(/hit|imparable|sencillo/.test(limpio))accion="Hit sencillo";else if(/roba|base robada/.test(limpio))accion="Base robada";else if(/out|retirado/.test(limpio))accion="Out";
  let ci=Number((limpio.match(/\bci\s*[:=]?\s*(\d+)/)||[])[1]||0),ca=Number((limpio.match(/\bca\s*[:=]?\s*(\d+)/)||[])[1]||0);
  const mci=limpio.match(/(?:impulsa|impulso|remolca|remolco)\s+(?:(\d+)\s+)?(?:la\s+)?carreras?/);if(mci)ci=Math.max(ci,Number(mci[1]||1));
  const mca=limpio.match(/(?:anota|anotan|anoto|anotaron|cruza el home|llega al home)\s+(?:(\d+)\s+)?(?:la\s+)?carreras?/);if(mca)ca=Math.max(ca,Number(mca[1]||1));
  const impulsor=(original.match(/(?:impulsada?s? por|remolcada?s? por|impulsor(?:a)?[: ]+)\s*([\p{L}][\p{L}\x27’-]*(?:\s+[\p{L}][\p{L}\x27’-]*)?)/iu)||[])[1]||"",anotador=(original.match(/(?:anotada?s? por|anotador(?:a)?[: ]+|anota\s+)\s*([\p{L}][\p{L}\x27’-]*(?:\s+[\p{L}][\p{L}\x27’-]*)?)/iu)||[])[1]||"";
  return {jugador,accion,vecesAlBate:resumen?Number(resumen[2]):null,hitsDeclarados:resumen?Number(resumen[3]):null,hits,outs,flies,bb,pelotazos:pel,ci,ca,impulsor:impulsor.trim(),anotador:anotador.trim(),nota:resumen?"BB y pelotazos son comparecencias, no veces al bate.":"Interpretación automática inicial; revisar antes de validar."};
}
function mostrarAnotacion(c,partidoId) {
  const p=datos.partidos.find(x=>x.id===partidoId)||datos.partidos.find(x=>x.estado!=="finalizado");
  if(!p){c.innerHTML='<h2>Anotación rápida</h2><p>Primero crea un partido.</p><button id="irPartidos">Ir a Partidos</button>';document.getElementById("irPartidos").onclick=()=>mostrarPartidos(c);return;}
  const idsParticipantes = Array.isArray(p.participantesTigres) && p.participantesTigres.length
    ? p.participantesTigres
    : jugadoresTigres().map(j => j.id);
  const js = idsParticipantes.map(id => datos.jugadores.find(j => j.id === id)).filter(Boolean);
  const acciones=[
    ["Bateo",[
      ["single","Hit sencillo",1],["double","Doble",1],["triple","Triple",1],["home_run","Jonrón",1],
      ["walk","Base por bolas",2],["intentional_walk","Base intencional",1],["hit_by_pitch","Golpeado",1],
      ["strikeout","Ponche recibido",-1],["out","Out normal",0],["productive_out","Out productivo",1],
      ["sacrifice_fly","Fly de sacrificio",1],["sacrifice_bunt","Toque de sacrificio",1],
      ["stolen_base","Base robada",1],["caught_stealing","Cogido robando",-3],
      ["run_scored","Carrera anotada",1],["rbi","Carrera impulsada",1]
    ]],
    ["Defensa",[
      ["putout","Out de fildeo",1],["assist","Asistencia",1],["fielding_error","Error defensivo",-1],
      ["baserunning_out","Out por descuido",-1]
    ]],
    ["Pitcheo",[
      ["pitching_out","Out del lanzador",1],["scoreless_inning","Inning sin carreras",1],
      ["pitch_strikeout","Ponche propinado",2],["pitch_hit","Hit permitido",-1],
      ["pitch_walk","Base por bolas permitida",-1],["earned_run_allowed","Carrera limpia permitida",-1],
      ["rival_run_scored","Carrera del rival", -1],["pitch_win","Victoria del lanzador",2],
      ["pitch_loss","Derrota del lanzador",-1]
    ]]
  ];
  let grupo="Bateo", cantidad=1, personaId="", buscar="", accionPendiente=null, editorTerreno=null;
  const porGrupo=()=>acciones.find(x=>x[0]===grupo)[1];
  function pintar(){
    const m=window.TigresStats.calcularMVP(p.eventos||[],p.ajustesDT||[],p.participantesTigres||[]);
    const persona=js.find(j=>j.id===personaId);
    const opciones=js.filter(j=>!buscar||j.nombre.toLowerCase().includes(buscar.toLowerCase()));
    c.innerHTML='<div class="gc-topline"><span>ANOTACIÓN EN VIVO · TIGRES BC</span><span>PRUEBA</span></div><h2>Marcador y control del partido</h2><p><b>Tigres vs. '+escapar(p.rival)+'</b> · '+escapar(p.fecha)+' · '+escapar(p.estado)+'</p><section class="gc-score"><div><small>TIGRES</small><strong>'+(p.carrerasTigres||0)+'</strong></div><div class="gc-versus">—</div><div><small>RIVAL</small><strong>'+(p.carrerasRival||0)+'</strong></div></section><div id="partidoPortatilAnalizador" class="gc-lineup-manager"></div>'+'<label>Partido <select id="selPartido">'+datos.partidos.filter(x=>x.estado!=="finalizado").map(x=>'<option value="'+escapar(x.id)+'" '+(x.id===p.id?"selected":"")+'>'+escapar(x.fecha+" vs. "+x.rival)+"</option>").join("")+"</select></label>"+
      (p.estado==="finalizado"?"<p>Partido finalizado: no admite nuevas acciones.</p>":
      '<section class="gc-card"><h3>1 · BATEADOR / JUGADOR EN ACCIÓN</h3><label>Buscar jugador o lanzador <input id="buscarAccion" type="search" placeholder="Escribe el nombre" value="'+escapar(buscar)+'"></label>'+
      '<label>Seleccionar jugador o lanzador <select id="personaAccion"><option value="">Selecciona un nombre</option>'+opciones.map(j=>'<option value="'+escapar(j.id)+'" '+(j.id===personaId?"selected":"")+'>'+escapar(j.nombre)+"</option>").join("")+'</select></label>'+
      '<label>Código del batazo (ofensiva) <input id="codigoBatazoAccion" placeholder="LS-9, RD-6 o FD-8"></label><div id="editorTerreno"></div><label>Posición del defensor (si corresponde) <select id="posicionDefensivaAccion"><option value="">No especificada</option><option value="1">1 · Lanzador</option><option value="2">2 · Receptor</option><option value="3">3 · Primera base</option><option value="4">4 · Segunda base</option><option value="5">5 · Tercera base</option><option value="6">6 · Campocorto</option><option value="7">7 · Jardín izquierdo</option><option value="8">8 · Jardín central</option><option value="9">9 · Jardín derecho</option></select></label>'+
      '<label><b>Lanzador activo</b> <select id="lanzadorActivo"><option value="">Selecciona el lanzador que está en el montículo</option>'+js.map(j=>'<option value="'+escapar(j.id)+'" '+(j.id===p.lanzadorActivoId?"selected":"")+'>'+escapar(j.nombre)+"</option>").join("")+'</select></label>'+
      '<p><small>Al cambiar de lanzador, los próximos outs defensivos y ponches se acreditarán al nuevo lanzador.</small></p>'+
      '<section class="tg-live-panel"><h3>Situación del partido · en vivo</h3><div id="marcadorVivo">'+(window.TigresMarcadorVivo?window.TigresMarcadorVivo.render(p.estadoJuego||{}):"")+'</div><button type="button" id="guardarSituacion">GUARDAR SITUACIÓN DEL JUEGO</button></section>'+
      '<h3>2 · TIPO DE JUGADA</h3><div class="acciones-grupo gc-tabs">'+acciones.map(x=>'<button type="button" data-grupo="'+x[0]+'" '+(grupo===x[0]?'aria-pressed="true"':'')+'>'+x[0]+'</button>').join(" ")+'</div>'+
      '<div class="contador-cantidad"><b>Cantidad de acciones</b><button type="button" id="cantidadMenos">−</button><output>'+cantidad+'</output><button type="button" id="cantidadMas">+</button></div>'+
      '<h3>3 · SELECCIONA EL RESULTADO · '+grupo+'</h3><div class="acciones-botones gc-actions">'+porGrupo().map(x=>'<button type="button" data-accion="'+x[0]+'" '+(accionPendiente===x[0]?'aria-pressed="true"':'')+'>'+x[1]+' <small>('+((x[2]>0?"+":"")+x[2]+' MVP por unidad')+')</small></button>').join("")+'</div>'+
      '<section class="registro-cb"><h3>Conteo de la comparecencia</h3><div class="campos-cb"><label>Bolas <input id="conteoBolas" type="number" min="0" max="4" value="0"></label><label>Strikes <input id="conteoStrikes" type="number" min="0" max="3" value="0"></label><label>Lanzamientos recibidos <input id="lanzamientosCB" type="number" min="1" max="99" value="1"></label></div><button type="button" id="guardarConteoCB">Guardar conteo y lanzamientos</button></section>'+
      '<button type="button" class="boton-anotacion-rapida gc-save" id="confirmarAccion">REGISTRAR JUGADA</button></section>'+
      '<p>Seleccionado: <b>'+(persona?escapar(persona.nombre):"Ninguno")+'</b></p>')+
      '<section class="gc-card"><h3>SECUENCIA Y RESUMEN DEL PARTIDO</h3><p>Marcador: Tigres '+(p.carrerasTigres||0)+' — '+(p.carrerasRival||0)+' Rival</p>'+
      "<h3>Resumen MVP del partido</h3><ol>"+m.tabla.map(x=>"<li>"+escapar(textoJugador(x.jugadorId))+": "+x.total+" puntos (+"+x.positivos+" / -"+x.negativos+" / DT "+x.ajustesDT+")</li>").join("")+"</ol>"+
      "<h3>Acciones registradas</h3><ol>"+(p.eventos||[]).map(ev=>'<li>'+escapar((TIPOS_EVENTO.find(t=>t[0]===ev.tipo)||[ev.tipo,ev.tipo])[1])+" × "+(Number(ev.cantidad)||1)+" — "+escapar(textoJugador(ev.jugadorId||ev.lanzadorId))+' <button data-quitar="'+escapar(ev.id)+'">Quitar</button></li>').join("")+"</ol></section>"+
      '<button id="verMvp">Volver al resumen del partido</button>';
    editorTerreno=window.TigresTerreno?.mount(document.getElementById("editorTerreno"))||null;
    window.TigresPartidoPortatil?.mount(document.getElementById("partidoPortatilAnalizador"),"analizador");
    const selPartido=document.getElementById("selPartido");
    if(selPartido)selPartido.onchange=ev=>mostrarAnotacion(c,ev.target.value);
    const buscador=document.getElementById("buscarAccion");
    if(buscador)buscador.oninput=ev=>{buscar=ev.target.value;const sel=document.getElementById("personaAccion");const actual=personaId;sel.innerHTML='<option value="">Selecciona un nombre</option>'+js.filter(j=>!buscar||j.nombre.toLowerCase().includes(buscar.toLowerCase())).map(j=>'<option value="'+escapar(j.id)+'" '+(j.id===actual?"selected":"")+'>'+escapar(j.nombre)+"</option>").join("");};
    const selector=document.getElementById("personaAccion");
    if(selector)selector.onchange=ev=>{personaId=ev.target.value;pintar();};
    const selectorLanzador=document.getElementById("lanzadorActivo");
    if(selectorLanzador)selectorLanzador.onchange=ev=>{
      const nuevo=ev.target.value;
      if(nuevo===(p.lanzadorActivoId||""))return;
      const anterior=p.lanzadorActivoId||null;
      p.lanzadorActivoId=nuevo||null;
      p.eventos=p.eventos||[];
      if(nuevo)p.eventos.push({id:nuevoId(),tipo:"pitcher_change",lanzadorId:nuevo,lanzadorAnteriorId:anterior,cantidad:1,multiplicar:false});
      if(!guardarDatos())p.lanzadorActivoId=anterior;
      pintar();
    };
    const guardarSituacion=document.getElementById("guardarSituacion");
    if(guardarSituacion)guardarSituacion.onclick=()=>{
      p.estadoJuego=window.TigresMarcadorVivo.read(document.getElementById("marcadorVivo"),p.estadoJuego||{});
      if(guardarDatos())pintar();
    };
    c.querySelectorAll("[data-grupo]").forEach(b=>b.onclick=()=>{grupo=b.dataset.grupo;accionPendiente=null;pintar();});
    document.getElementById("cantidadMenos").onclick=()=>{cantidad=Math.max(1,cantidad-1);pintar();};
    document.getElementById("cantidadMas").onclick=()=>{cantidad=Math.min(99,cantidad+1);pintar();};
    c.querySelectorAll("[data-accion]").forEach(b=>b.onclick=()=>{accionPendiente=b.dataset.accion;pintar();});
    document.getElementById("guardarConteoCB").onclick=()=>{
      if(!personaId){alert("Selecciona primero al bateador.");return;}
      const bolas=Math.max(0,Math.min(4,Number(document.getElementById("conteoBolas").value)||0));
      const strikes=Math.max(0,Math.min(3,Number(document.getElementById("conteoStrikes").value)||0));
      const lanzamientos=Math.max(1,Math.min(99,Number(document.getElementById("lanzamientosCB").value)||1));
      const exencionPrimerLanzamiento=false;
      p.eventos=p.eventos||[];p.participantesTigres=p.participantesTigres||[];
      p.estadoJuego=window.TigresMarcadorVivo.read(document.getElementById("marcadorVivo"),p.estadoJuego||{});
      p.eventos.push({id:nuevoId(),tipo:"plate_appearance",jugadorId:personaId,cantidad:1,multiplicar:false,bolas,strikes,lanzamientos,exencionPrimerLanzamiento,estadoJuego:{...p.estadoJuego,bases:{...p.estadoJuego.bases}}});
      if(!p.participantesTigres.includes(personaId))p.participantesTigres.push(personaId);
      if(guardarDatos()){cantidad=1;pintar();}
    };
    document.getElementById("confirmarAccion").onclick=()=>{
      const tipo=accionPendiente;if(!tipo){alert("Selecciona una acción antes de confirmar.");return;}
      const esPitcheo=["earned_run_allowed","pitching_out","pitch_hit","pitch_walk","pitch_strikeout","pitch_win","pitch_loss","rival_run_scored","scoreless_inning"].includes(tipo);
      if((esPitcheo||tipo==="putout")&&!p.lanzadorActivoId){alert("Selecciona primero el lanzador activo para registrar esta acción.");return;}
      if(!esPitcheo&&!personaId){alert("Busca y selecciona primero el jugador que realizó la acción.");return;}
      const codigoTexto=document.getElementById("codigoBatazoAccion")?.value.trim()||"";const batazo=window.TigresAnotacion?.interpretarJugada(codigoTexto)||{};
      p.estadoJuego=window.TigresMarcadorVivo.read(document.getElementById("marcadorVivo"),p.estadoJuego||{});
      let estadoMotor=p.estadoMotor||window.TigresEstadoPartido?.fresh(p.local||"Tigres");
      if(estadoMotor&&window.TigresEstadoPartido){
        if(!p.estadoMotor)estadoMotor.score={tigres:Number(p.carrerasTigres)||0,rival:Number(p.carrerasRival)||0};
        const M=window.TigresEstadoPartido;
        estadoMotor.local=p.local||"Tigres";
        estadoMotor.inning=p.estadoJuego.inning||1;
        estadoMotor.half=((p.estadoJuego.half==="Tigres batea")!==(estadoMotor.local==="Rival"))?"baja":"alta";
        estadoMotor.outs=p.estadoJuego.outs||0;
        estadoMotor.balls=p.estadoJuego.balls||0;estadoMotor.strikes=p.estadoJuego.strikes||0;
        estadoMotor.bases={first:p.estadoJuego.bases.first||null,second:p.estadoJuego.bases.second||null,third:p.estadoJuego.bases.third||null};
        const tipos={single:"single",double:"double",triple:"triple",home_run:"home_run",walk:"walk",intentional_walk:"intentional_walk",hit_by_pitch:"hit_by_pitch",strikeout:"strikeout",out:"out",productive_out:"productive_out",sacrifice_fly:"sacrifice_fly",double_play:"double_play",triple_play:"triple_play",fielders_choice:"fielders_choice",baserunning_out:"baserunning_out",run_scored:"run_scored",rival_run_scored:"run_scored",earned_run_allowed:"run_scored",unearned_run_allowed:"run_scored",fielding_error:"error",putout:"out",pitching_out:"out",pitch_strikeout:"strikeout"};
        if(tipos[tipo])estadoMotor=M.apply(estadoMotor,{kind:tipos[tipo],batter:persona?persona.nombre:"",description:tipo});
        if(estadoMotor.outs>=3)estadoMotor=M.nextHalf(estadoMotor);
        p.estadoMotor=estadoMotor;p.carrerasTigres=estadoMotor.score.tigres;p.carrerasRival=estadoMotor.score.rival;
        p.estadoJuego={inning:estadoMotor.inning,half:((estadoMotor.half==="baja")!==(estadoMotor.local==="Rival"))?"Tigres batea":"Rival batea",outs:estadoMotor.outs,balls:estadoMotor.balls,strikes:estadoMotor.strikes,bases:{first:estadoMotor.bases.first||"",second:estadoMotor.bases.second||"",third:estadoMotor.bases.third||""}};
      }
      const categoriaExcel=grupo==="Defensa"?"defensa":grupo==="Pitcheo"?"pitcheo":"ofensiva";const terreno=editorTerreno?.read()||{};const evento={id:nuevoId(),estadoMotor:p.estadoMotor?JSON.parse(JSON.stringify(p.estadoMotor)):null,estadoJuego:{...p.estadoJuego,bases:{...p.estadoJuego.bases}},area:categoriaExcel,posicionDefensiva:document.getElementById("posicionDefensivaAccion")?.value||"",x:terreno.batazo?.x??null,y:terreno.batazo?.y??null,batazo:terreno.batazo||null,ubicacionDefensiva:terreno.ubicacionDefensiva||null,recorridosCorredores:terreno.recorridosCorredores||[],codigoEventoExcel:window.TigresAnotacion?.codigoEvento(categoriaExcel,tipo)?.codigo||"",campoEstadisticoExcel:window.TigresAnotacion?.codigoEvento(categoriaExcel,tipo)?.campoExcel??null,columnaEstadisticaExcel:window.TigresAnotacion?.codigoEvento(categoriaExcel,tipo)?.columnaExcel??null,requiereDetalleExcel:window.TigresAnotacion?.codigoEvento(categoriaExcel,tipo)?.requiereDetalleExcel??true,jugadorId:esPitcheo?null:personaId,lanzadorId:esPitcheo?p.lanzadorActivoId:(tipo==="putout"?p.lanzadorActivoId:null),cantidad,multiplicar:true,tipoBatazo:batazo.tipoBatazo||"",dureza:batazo.dureza||"",direccion:batazo.direccion||"",codigoBatazo:batazo.codigoBatazo||"",codigoExcel:batazo.codigoExcel||"",posicionDestino:batazo.posicionDestino||"",colorBatazo:batazo.colorBatazo||"",batazos:batazo.batazos||[]};
      p.participantesTigres=p.participantesTigres||[];if(personaId&&!p.participantesTigres.includes(personaId))p.participantesTigres.push(personaId);
      p.eventos=p.eventos||[];p.eventos.push(evento);
      if(guardarDatos()){cantidad=1;accionPendiente=null;pintar();}
    };
    c.querySelectorAll("[data-quitar]").forEach(b=>b.onclick=()=>{
      if(!confirm("¿Quitar esta acción?"))return;
      const ev=p.eventos.find(x=>x.id===b.dataset.quitar);
      if(ev&&ev.tipo==="run_scored")p.carrerasTigres=Math.max(0,(Number(p.carrerasTigres)||0)-(Number(ev.cantidad)||1));
      if(ev&&ev.tipo==="rival_run_scored")p.carrerasRival=Math.max(0,(Number(p.carrerasRival)||0)-(Number(ev.cantidad)||1));
      p.eventos=p.eventos.filter(x=>x.id!==b.dataset.quitar);
      if(guardarDatos())pintar();
    });
    const volver=document.getElementById("verMvp");
    if(volver)volver.onclick=()=>mostrarDetallePartido(c,p);
  }
  pintar();
}
function calcularEstadisticasTigres() {
  const mapa=new Map();
  const get=id=>{
    if(!id)return null;
    if(!mapa.has(id))mapa.set(id,{jugadorId:id,PJ:0,bateo:{},fildeo:{},pitcheo:{}});
    return mapa.get(id);
  };
  datos.partidos.forEach(partido=>{
    (partido.participantesTigres||[]).forEach(id=>{const f=get(id);if(f)f.PJ++;});
    const eventos=Array.isArray(partido.eventos)?partido.eventos:[];
    const tiposPitcheo=["pitch_strikeout","pitch_hit","pitch_double","pitch_triple","pitch_home_run","pitch_walk","intentional_walk_allowed","earned_run_allowed","unearned_run_allowed","rival_run_scored","pitching_out","scoreless_inning","pitch_win","pitch_loss"];
    const add=(obj,key,value=1)=>obj[key]=(Number(obj[key])||0)+value;
    eventos.forEach((ev,indiceEvento)=>{
      const tipo=ev.tipo;
      const id=ev.jugadorId;
      const q=ev.multiplicar?Math.max(0,ev.cantidad==null?1:(Number(ev.cantidad)||0)):1;
      if(q===0)return;
      if(id){
        const f=get(id),b=f.bateo,d=f.fildeo;
        if(["single","double","triple","home_run"].includes(tipo)){
          add(b,"CB",q);add(b,"VB",q);add(b,"H",q);
          if(tipo==="double")add(b,"2B",q);
          if(tipo==="triple")add(b,"3B",q);
          if(tipo==="home_run")add(b,"HR",q);
        }else if(["out","strikeout","strikeout_looking","strikeout_swinging","productive_out","fielders_choice","double_play","triple_play"].includes(tipo)){
          if(ev.area==="defensiva"){
            if(tipo==="double_play")add(d,"DP",q);
            if(tipo==="triple_play")add(d,"TP",q);
          }else{
            add(b,"CB",q);add(b,"VB",q);
            if(["strikeout","strikeout_looking","strikeout_swinging"].includes(tipo))add(b,"K",q);
        if(tipo==="strikeout_looking")add(b,"KL",q);
        if(tipo==="strikeout_swinging")add(b,"KS",q);
            if(tipo==="productive_out")add(b,"OP",q);
            if(tipo==="fielders_choice")add(b,"FC",q);
            if(tipo==="double_play")add(b,"IIDP",q);
            if(tipo==="triple_play")add(b,"ITP",q);
          }
        }else if(tipo==="walk"){add(b,"CB",q);add(b,"BB",q);}
        else if(tipo==="intentional_walk"){add(b,"CB",q);add(b,"IO",q);}
        else if(tipo==="hit_by_pitch"){add(b,"CB",q);add(b,"DB",q);}
        else if(tipo==="sacrifice_fly"){add(b,"CB",q);add(b,"SF",q);}
        else if(tipo==="sacrifice_bunt"){add(b,"CB",q);add(b,"SH",q);}
        else if(tipo==="stolen_base")add(b,"BR",q);
        else if(tipo==="caught_stealing")add(b,"CRM",q);
        else if(tipo==="caught_reaching")add(b,"CR",q);
        else if(tipo==="advance_authorized")add(b,"APK",q);
        else if(tipo==="rbi")add(b,"CI",q);
        else if(tipo==="run_scored")add(b,"C",q);
        else if(tipo==="plate_appearance")add(b,"lanzamientosCB",Math.max(0,Number(ev.lanzamientos)||0));
        else if(tipo==="putout")add(d,"O",q);
        else if(tipo==="assist")add(d,"A",q);
        else if(tipo==="fielding_error"){if(ev.area==="defensiva")add(d,"E",q);else{add(b,"CB",q);add(b,"VB",q);}}
        else if(tipo==="error_mental")add(d,"EM",q);
        else if(tipo==="interference")add(d,"INT",q);
      }
      const pid=ev.lanzadorId||(tiposPitcheo.includes(tipo)?ev.jugadorId:null);
      if(pid){
        const pit=get(pid).pitcheo;
        if(tipo==="earned_run_allowed")add(pit,"CL",q);
        if(tipo==="unearned_run_allowed")add(pit,"CS",q);
        if(tipo==="rival_run_scored")add(pit,"C",q);
        if(tipo==="pitch_hit")add(pit,"H",q);
        if(tipo==="pitch_double"){add(pit,"H",q);add(pit,"2B",q);}
        if(tipo==="pitch_triple"){add(pit,"H",q);add(pit,"3B",q);}
        if(tipo==="pitch_home_run"){add(pit,"H",q);add(pit,"HR",q);}
        if(tipo==="pitch_walk")add(pit,"BB",q);
        if(tipo==="intentional_walk_allowed"){add(pit,"BB",q);add(pit,"BBI",q);}
        if(tipo==="pitch_strikeout")add(pit,"K",q);
        if(tipo==="pitch_win")add(pit,"G",q);
        if(tipo==="pitch_loss")add(pit,"P",q);
        if(tipo==="scoreless_inning")add(pit,"I0",q);
      }
    });
    const lanzadores=new Set(eventos.map(ev=>ev.lanzadorId||(tiposPitcheo.includes(ev.tipo)?ev.jugadorId:null)).filter(Boolean));
    lanzadores.forEach(pid=>{
      const f=get(pid);
      add(f.pitcheo,"outs",window.TigresStats.outsLanzador(eventos,pid));
      const entradas=window.TigresStats.pitcheoPorEntrada(eventos,pid).map(e=>({...e,partidoId:partido.id,fecha:partido.fecha,rival:partido.rival}));
      if(entradas.length)f.pitcheo.entradas=[...(f.pitcheo.entradas||[]),...entradas];
    });
  });
  return [...mapa.values()].map(f=>{
    const outs=f.pitcheo.outs||0;
    f.pitcheo.EL=Math.floor(outs/3)+"."+outs%3;
    f.calcB=window.TigresStats.bateo(f.bateo);
    f.calcF=window.TigresStats.fildeo(f.fildeo);
    f.calcP=window.TigresStats.pitcheo(f.pitcheo);
    return f;
  });
}
function batazosDeJugador(jugadorId, partidoId) {
  const salida=[];
  (datos.partidos||[]).filter(p=>!partidoId||p.id===partidoId).forEach(p=>{
    (p.eventos||[]).filter(ev=>ev.jugadorId===jugadorId).forEach(ev=>{
      const lista=Array.isArray(ev.batazos)&&ev.batazos.length?ev.batazos:
        (ev.codigoBatazo&&window.TigresAnotacion?window.TigresAnotacion.extraerCodigosBatazo(ev.codigoBatazo):[]);
      lista.forEach(b=>salida.push({...b,partidoId:p.id,fecha:p.fecha,rival:p.rival}));
    });
  });
  return salida;
}
function svgMapaJugador(jugadorId, partidoId) {
  const puntos=batazosDeJugador(jugadorId,partidoId), nombre=textoJugador(jugadorId);
  const lineas=puntos.map((b,i)=>'<line x1="400" y1="620" x2="'+Number(b.x||400)+'" y2="'+Number(b.y||300)+'" stroke="'+escapar(b.color||"#79d8ff")+'" stroke-width="'+(/^(RD|LD|FD|FF)/.test(b.codigo||"")?8:3)+'" stroke-linecap="round" opacity=".86"/><circle cx="'+Number(b.x||400)+'" cy="'+Number(b.y||300)+'" r="7" fill="'+escapar(b.color||"#79d8ff")+'" stroke="#fff" stroke-width="1.5"><title>'+escapar(b.codigo||b.codigoExcel||"Batazo "+(i+1))+'</title></circle>').join("");
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 700" role="img" aria-label="Mapa de batazos de '+escapar(nombre)+'"><rect width="800" height="700" rx="24" fill="#101010"/><path d="M400 620 L95 300 Q400 -90 705 300 Z" fill="#174b28" stroke="#d6c18b" stroke-width="5"/><path d="M400 620 L220 440 L400 260 L580 440 Z" fill="#b68b55" stroke="#f2d7a1" stroke-width="4"/><path d="M220 440 L400 260 L580 440" fill="none" stroke="#fff" stroke-width="3"/><path d="M400 620 L400 260" stroke="#fff" stroke-width="2" opacity=".5"/><path d="M400 620 L95 300 M400 620 L705 300" stroke="#fff" stroke-width="3" opacity=".7"/><circle cx="400" cy="620" r="10" fill="#fff"/>'+lineas+'<text x="400" y="48" fill="#fff" text-anchor="middle" font-size="26" font-weight="bold">'+escapar(nombre)+'</text><text x="400" y="680" fill="#fff" text-anchor="middle" font-size="17">'+puntos.length+' batazo(s) registrados</text></svg>';
}

function svgInformeJugador(jugadorId, partidoId) {
  const f=calcularEstadisticasTigres().find(x=>x.jugadorId===jugadorId);
  if(!f)return svgMapaJugador(jugadorId);
  const b=f.bateo||{},d=f.fildeo||{},p=f.pitcheo||{},cb=f.calcB||{},cf=f.calcF||{},cp=f.calcP||{};
  const mapa=svgMapaJugador(jugadorId,partidoId).replace(/^<svg[^>]*>/,"").replace("</svg>","");
  const lineas=[
    "PJ: "+f.PJ+"     CB: "+(b.CB||0)+"     VB: "+(b.VB||0)+"     H: "+(b.H||0),
    "2B: "+(b["2B"]||0)+"     3B: "+(b["3B"]||0)+"     HR: "+(b.HR||0)+"     CI: "+(b.CI||0),
    "AVE: "+(cb.AVE??"—")+"     OBP: "+(cb.OBP??"—")+"     SLG: "+(cb.SLU??"—")+"     OPS: "+(cb.OPS??"—"),
    "Fildeo — O: "+(d.O||0)+"  A: "+(d.A||0)+"  E: "+(d.E||0)+"  PFLD: "+(cf.PFLD??"—"),
    "Pitcheo — EL: "+(p.EL||"0.0")+"  CL: "+(p.CL||0)+"  H: "+(p.H||0)+"  BB: "+(p.BB||0)+"  K: "+(p.K||0),
    "PCL: "+(cp.PCL??"—")+"     WHIP: "+(cp.WHIP??"—")+"     PRO: "+(cp.PRO??"—")
  ];
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1450"><rect width="1200" height="1450" fill="#101010"/><text x="600" y="70" fill="#f2c46d" font-size="38" text-anchor="middle" font-weight="bold">TIGRES DE MARIANAO BC</text><text x="600" y="125" fill="#fff" font-size="32" text-anchor="middle">INFORME INDIVIDUAL · '+escapar(textoJugador(jugadorId))+'</text>'+lineas.map((x,i)=>'<text x="65" y="'+(195+i*52)+'" fill="#fff" font-size="25">'+escapar(x)+'</text>').join("")+'<svg x="200" y="520" width="800" height="700" viewBox="0 0 800 700">'+mapa+'</svg><text x="600" y="1370" fill="#ddd" font-size="20" text-anchor="middle">Mapa acumulado de batazos · Datos del Analizador</text></svg>';
}
function descargarMapaJpg(jugadorId, partidoId) {
  const svg=svgInformeJugador(jugadorId,partidoId), blob=new Blob([svg],{type:"image/svg+xml;charset=utf-8"}), url=URL.createObjectURL(blob), img=new Image();
  img.onload=()=>{const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=1450;const ctx=canvas.getContext("2d");ctx.fillStyle="#101010";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);URL.revokeObjectURL(url);const a=document.createElement("a");a.href=canvas.toDataURL("image/jpeg",.94);a.download="Informe_Tigres_"+textoJugador(jugadorId).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9]+/g,"_")+".jpg";a.click();};
  img.onerror=()=>{URL.revokeObjectURL(url);alert("No se pudo generar el JPG del mapa.");};img.src=url;
}
function imprimirMapaPDF(jugadorId, partidoId) {
  const w=window.open("","_blank");if(!w){alert("Permite abrir ventanas para generar el PDF.");return;}
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Informe individual Tigres</title><style>body{font-family:Arial;background:#101010;color:#fff;text-align:center;margin:20px}svg{width:100%;max-height:92vh} @media print{button{display:none}}</style></head><body>'+svgInformeJugador(jugadorId,partidoId)+'<p>Imprimir y seleccionar «Guardar como PDF».</p><button onclick="window.print()">Guardar como PDF</button></body></html>');w.document.close();
}
function mostrarEstadisticas(c) {
  const fs=calcularEstadisticasTigres(),mvp=window.TigresStats.calcularMVPTemporada(datos.partidos);
  c.innerHTML="<h2>Estadísticas de Tigres</h2><p>Solo jugadores Tigres. Las estadísticas se actualizan con las acciones anotadas, incluso durante partidos en curso.</p>"+
    "<h3>Bateo</h3><div class='tabla-responsive'><table><thead><tr><th>Jugador</th><th>PJ</th><th>CB</th><th>VB</th><th>C</th><th>H</th><th>2B</th><th>3B</th><th>HR</th><th>CI</th><th>K</th><th>KL</th><th>KS</th><th>Lanz. CB</th><th>BR</th><th>AVE</th><th>SLU</th><th>OBP</th><th>OPS</th></tr></thead><tbody>"+
    fs.map(f=>{const b=f.bateo,x=f.calcB;return "<tr><td>"+escapar(textoJugador(f.jugadorId))+"</td><td>"+f.PJ+"</td><td>"+(b.CB||0)+"</td><td>"+(b.VB||0)+"</td><td>"+(b.C||0)+"</td><td>"+(b.H||0)+"</td><td>"+(b["2B"]||0)+"</td><td>"+(b["3B"]||0)+"</td><td>"+(b.HR||0)+"</td><td>"+(b.CI||0)+"</td><td>"+(b.K||0)+"</td><td>"+(b.KL||0)+"</td><td>"+(b.KS||0)+"</td><td>"+(b.lanzamientosCB||0)+"</td><td>"+(b.BR||0)+"</td><td>"+(x.AVE??"—")+"</td><td>"+(x.SLU??"—")+"</td><td>"+(x.OBP??"—")+"</td><td>"+(x.OPS??"—")+"</td></tr>";}).join("")+"</tbody></table></div>"+
    "<h3>Fildeo y pitcheo</h3><div class='tabla-responsive'><table><thead><tr><th>Jugador</th><th>O</th><th>A</th><th>E</th><th>TL</th><th>PFLD</th><th>EL</th><th>CL</th><th>K</th><th>BB</th><th>PCL (7 inn.)</th><th>WHIP</th><th>PRO</th></tr></thead><tbody>"+
    fs.map(f=>"<tr><td>"+escapar(textoJugador(f.jugadorId))+"</td><td>"+(f.fildeo.O||0)+"</td><td>"+(f.fildeo.A||0)+"</td><td>"+(f.fildeo.E||0)+"</td><td>"+(f.calcF.TL||0)+"</td><td>"+(f.calcF.PFLD??"—")+"</td><td>"+f.pitcheo.EL+"</td><td>"+(f.pitcheo.CL||0)+"</td><td>"+(f.pitcheo.K||0)+"</td><td>"+(f.pitcheo.BB||0)+"</td><td>"+(f.calcP.PCL??"—")+"</td><td>"+(f.calcP.WHIP??"—")+"</td><td>"+(f.calcP.PRO??"—")+"</td></tr>").join("")+"</tbody></table></div>"+
    "<h3>MVP de temporada</h3><p>Acumulado de partidos finalizados y ajustes DT.</p><div class='tabla-responsive'><table><thead><tr><th>Pos.</th><th>Jugador</th><th>PJ</th><th>Positivos</th><th>Negativos</th><th>Ajustes DT</th><th>Total</th></tr></thead><tbody>"+
    (mvp.map(f=>"<tr><td>"+f.posicion+"</td><td>"+escapar(textoJugador(f.jugadorId))+"</td><td>"+f.partidosJugados+"</td><td>"+f.positivos+"</td><td>"+f.negativos+"</td><td>"+f.ajustesDT+"</td><td>"+f.total+"</td></tr>").join("")||"<tr><td colspan='7'>Todavía no hay partidos finalizados.</td></tr>")+"</tbody></table></div>";
  c.innerHTML+='<h3>Informes individuales y mapas de batazos</h3><p>Elige un partido para filtrar el mapa o deja temporada completa. El informe exporta estadísticas del jugador y su mapa.</p>'+
    '<label>Filtro del mapa <select id="filtroMapaPartido"><option value="">Temporada completa</option>'+datos.partidos.map(p=>'<option value="'+escapar(p.id)+'">'+escapar(p.fecha+" · Tigres vs. "+p.rival)+'</option>').join("")+'</select></label><div id="contenedorMapasJugador"></div>';
  const filtroMapa=c.querySelector("#filtroMapaPartido"), contenedorMapas=c.querySelector("#contenedorMapasJugador");
  function pintarMapasIndividuales(){
    const partidoId=filtroMapa.value||null;
    contenedorMapas.innerHTML=fs.map(f=>'<article class="mapa-batazos-jugador"><h4>'+escapar(textoJugador(f.jugadorId))+'</h4>'+svgMapaJugador(f.jugadorId,partidoId)+'<p>'+batazosDeJugador(f.jugadorId,partidoId).length+' batazo(s) registrados</p><button type="button" data-mapa-jpg="'+escapar(f.jugadorId)+'">Exportar informe JPG</button> <button type="button" data-mapa-pdf="'+escapar(f.jugadorId)+'">Imprimir / Guardar informe PDF</button></article>').join("")||"<p>No hay jugadores disponibles para generar informes.</p>";
    contenedorMapas.querySelectorAll("[data-mapa-jpg]").forEach(b=>b.onclick=()=>descargarMapaJpg(b.dataset.mapaJpg,partidoId));
    contenedorMapas.querySelectorAll("[data-mapa-pdf]").forEach(b=>b.onclick=()=>imprimirMapaPDF(b.dataset.mapaPdf,partidoId));
  }
  filtroMapa.onchange=pintarMapasIndividuales;
  pintarMapasIndividuales();

  c.innerHTML+='<section class="panel"><h3>Consulta avanzada de mapas</h3><p>Consulta ubicaciones y recorridos por bateador, defensor, partido o torneo.</p>'+
    '<label>Tipo de consulta <select id="consultaMapaTipo"><option value="bateador">Bateador · mapa ofensivo</option><option value="defensor">Defensor · mapa defensivo</option><option value="partido">Partido completo</option><option value="torneo">Torneo completo</option></select></label>'+
    '<label>Jugador <select id="consultaMapaJugador"><option value="">Todos</option>'+jugadoresTigres().map(j=>'<option value="'+escapar(j.id)+'">'+escapar(j.nombre)+'</option>').join("")+'</select></label>'+
    '<label>Partido <select id="consultaMapaPartido"><option value="">Todos los partidos</option>'+datos.partidos.map(p=>'<option value="'+escapar(p.id)+'">'+escapar(p.fecha+" · Tigres vs. "+p.rival)+'</option>').join("")+'</select></label><div id="resultadoConsultaMapas"></div></section>';
  const tipoConsulta=c.querySelector("#consultaMapaTipo"), jugadorConsulta=c.querySelector("#consultaMapaJugador"), partidoConsulta=c.querySelector("#consultaMapaPartido"), resultadoConsulta=c.querySelector("#resultadoConsultaMapas");
  function pintarConsultaMapas(){
    const tipo=tipoConsulta.value, jid=jugadorConsulta.value, pid=tipoConsulta.value==="torneo"?"":partidoConsulta.value;
    const partidos=datos.partidos.filter(p=>!pid||p.id===pid);
    const ofensivas=[],defensivas=[];
    partidos.forEach(p=>(p.eventos||[]).forEach(ev=>{
      const defensa=ev.area==="defensa"||ev.area==="defensiva";
      if(tipo==="bateador"&&(!defensa)&&(!jid||ev.jugadorId===jid))ofensivas.push(ev);
      else if(tipo==="defensor"&&defensa&&(!jid||ev.jugadorId===jid))defensivas.push(ev);
      else if((tipo==="partido"||tipo==="torneo")&&(!defensa))ofensivas.push(ev);
      else if((tipo==="partido"||tipo==="torneo")&&defensa)defensivas.push(ev);
    }));
    if(tipo==="bateador"||tipo==="defensor")partidoConsulta.disabled=false;
    jugadorConsulta.disabled=(tipo==="partido"||tipo==="torneo");
    if(tipo==="partido"||tipo==="torneo")partidoConsulta.disabled=tipo==="torneo";
    if(window.TigresMapas)window.TigresMapas.renderizar(resultadoConsulta,ofensivas,defensivas,datos.jugadores);
    else resultadoConsulta.textContent="El módulo de mapas no está disponible.";
  }
  tipoConsulta.onchange=pintarConsultaMapas;jugadorConsulta.onchange=pintarConsultaMapas;partidoConsulta.onchange=pintarConsultaMapas;pintarConsultaMapas();

}
function mostrarLanzadores(c) {
  const fs=calcularEstadisticasTigres();
  const activos=fs.filter(f=>["outs","C","CL","CS","H","BB","BBI","K","G","P","I0","2B","3B","HR"].some(k=>Number(f.pitcheo[k])>0));
  const desglose=fs.filter(f=>f.pitcheo.entradas?.length).map(f=>{
    const filas=f.pitcheo.entradas.map(e=>"<tr><td>"+escapar(e.fecha||"")+"</td><td>"+escapar(e.rival||"")+"</td><td>"+e.inning+"</td><td>"+e.EL+"</td><td>"+e.C+"</td><td>"+e.CL+"</td><td>"+e.CS+"</td><td>"+e.H+"</td><td>"+e["2B"]+"</td><td>"+e["3B"]+"</td><td>"+e.HR+"</td><td>"+e.BB+"</td><td>"+e.BBI+"</td><td>"+e.K+"</td><td>"+e.I0+"</td></tr>").join("");
    return "<details><summary>"+escapar(textoJugador(f.jugadorId))+" · "+f.pitcheo.entradas.length+" entrada(s) registrada(s)</summary><div class='tabla-responsive'><table><thead><tr><th>Fecha</th><th>Rival</th><th>Entrada</th><th>EL</th><th>C</th><th>CL</th><th>CS</th><th>H</th><th>2B</th><th>3B</th><th>HR</th><th>BB</th><th>BBI</th><th>K</th><th>I0</th></tr></thead><tbody>"+filas+"</tbody></table></div></details>";
  }).join("")||"<p>No hay entradas numeradas todavía. Indica la entrada al validar las acciones de pitcheo.</p>";
  c.innerHTML="<h2>Lanzadores Tigres</h2><p>Las entradas lanzadas se calculan por outs: ponches y outs de fildeo, sin duplicar la misma jugada. Cada inning en cero (I0) aporta tres outs mínimos si no están ya registrados. Se registran por separado carreras totales (C), limpias (CL), sucias (CS) e innings en cero (I0). PCL: CL × 7 ÷ entradas lanzadas. 5.2 EL equivale a 5 entradas y 2 outs.</p><div class='tabla-responsive'><table><thead><tr><th>Lanzador</th><th>EL</th><th>C</th><th>CL</th><th>CS</th><th>H</th><th>BB</th><th>BBI</th><th>K</th><th>PCL (7 inn.)</th><th>WHIP</th><th>PRO</th></tr></thead><tbody>"+
    (activos.map(f=>"<tr><td>"+escapar(textoJugador(f.jugadorId))+"</td><td>"+f.pitcheo.EL+"</td><td>"+(f.pitcheo.C||0)+"</td><td>"+(f.pitcheo.CL||0)+"</td><td>"+(f.pitcheo.CS||0)+"</td><td>"+(f.pitcheo.H||0)+"</td><td>"+(f.pitcheo.BB||0)+"</td><td>"+(f.pitcheo.BBI||0)+"</td><td>"+(f.pitcheo.K||0)+"</td><td>"+(f.calcP.PCL??"—")+"</td><td>"+(f.calcP.WHIP??"—")+"</td><td>"+(f.calcP.PRO??"—")+"</td></tr>").join("")||"<tr><td colspan='12'>No hay acciones de pitcheo registradas.</td></tr>")+"</tbody></table></div><h3>Desglose por entrada</h3>"+desglose+"<p>PCL calculado para el formato de 7 entradas del torneo: carreras limpias × 7 ÷ entradas lanzadas.</p>";
}

function normalizarTextoReglamento(valor) {
  return String(valor || "").toLocaleLowerCase("es")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9.]+/g, " ").trim();
}
function pintarBuscadorReglamento(c, reglas, ids, tipo) {
  const campo = c.querySelector("#" + ids.campo);
  const resultados = c.querySelector("#" + ids.resultados);
  const estado = c.querySelector("#" + ids.estado);
  function pintar(filtro) {
    const q = normalizarTextoReglamento(filtro);
    const encontrados = !q ? reglas : reglas.filter(r => {
      const base = normalizarTextoReglamento(
        r.articulo + " " + r.seccion + " " + r.texto + " " + (r.claves || "")
      );
      return base.includes(q) || q.split(" ").filter(Boolean).every(p => base.includes(p));
    });
    estado.textContent = encontrados.length +
      (encontrados.length === 1 ? " resultado encontrado." : " resultados encontrados.");
    resultados.innerHTML = encontrados.map(r => `
      <article class="resultado-reglamento">
        <h3>Regla ${escapar(r.articulo)}</h3>
        <p><b>${escapar(r.seccion)}</b></p>
        <p>${escapar(r.texto)}</p>
      </article>
    `).join("") || "<p>No se encontraron coincidencias. Prueba con otra palabra o número de regla.</p>";
  }
  c.querySelector("#" + ids.buscar).onclick = () => pintar(campo.value);
  c.querySelector("#" + ids.todo).onclick = () => { campo.value = ""; pintar(""); };
  campo.onkeydown = evento => { if (evento.key === "Enter") pintar(campo.value); };
  pintar("");
}
function mostrarReglamentoInterno(c) {
  const reglas = window.REGLAMENTO_INTERNO || [];
  const mlb = window.REGLAS_MLB || [];
  c.innerHTML = `
    <h2>Reglamento interno del torneo</h2>
    <p><b>Edición 2026/2027</b> · Proyecto Comunitario Recreativo de Béisbol a la Chapa Wilmer Chadi In Memoriam</p>
    <p>Busca por palabra, frase o número de artículo. La consulta funciona sin conexión.</p>
    <label for="buscarReglamentoInterno">¿Qué situación quieres consultar?</label>
    <input id="buscarReglamentoInterno" type="search" placeholder="Ej.: pelotazo, nómina, III.3, forfait">
    <div class="acciones-reglamento">
      <button type="button" id="ejecutarBusquedaReglamento">Buscar</button>
      <button type="button" id="mostrarTodoReglamento">Mostrar todo</button>
    </div>
    <p id="estadoBusquedaReglamento" aria-live="polite"></p>
    <div id="resultadosReglamentoInterno"></div>
    <p><small>La redacción se basa en el documento entregado. La regla supletoria indica acudir a las reglas generales del béisbol cuando el reglamento interno no contemple el caso.</small></p>
    <hr>
    <h2>Reglas de la MLB</h2>
    <p>Buscador por palabra, situación de juego o número de regla. El índice de consulta en español queda disponible sin conexión.</p>
    <label for="buscarReglasMLB">¿Qué regla deseas consultar?</label>
    <input id="buscarReglasMLB" type="search" placeholder="Ej.: balk, interferencia, base robada, 5.06">
    <div class="acciones-reglamento">
      <button type="button" id="ejecutarBusquedaMLB">Buscar</button>
      <button type="button" id="mostrarTodoMLB">Mostrar todas</button>
    </div>
    <p id="estadoBusquedaMLB" aria-live="polite"></p>
    <div id="resultadosReglasMLB"></div>
    <h3>Documentos oficiales y ediciones</h3>
    <p><b>MLB — Español:</b> <a href="https://img.mlbstatic.com/milb-images/image/upload/milb/otmwuk6io7g0xwisdl2x.pdf" target="_blank" rel="noopener">Abrir / descargar Reglas Oficiales MLB 2023 en español (PDF)</a></p>
    <p><b>MLB — Edición vigente 2026:</b> <a href="https://mktg.mlbstatic.com/mlb/official-information/2026-official-baseball-rules.pdf" target="_blank" rel="noopener">Abrir Reglas Oficiales MLB 2026 en inglés (PDF)</a></p>
    <p><b>WBSC — Español 2025-2026:</b> <a href="https://static.wbsc.org/uploads/federations/279/documents/7ea3ade8-c4eb-de5e-0659-cdd38fef64f6.pdf" target="_blank" rel="noopener">Abrir / descargar Reglas Oficiales WBSC 2025-2026 en español (PDF)</a></p>
    <p><small>Estado de las fuentes: la edición MLB en español más reciente que se ha podido localizar es 2023; MLB publica la edición 2026 en inglés. La WBSC 2025-2026 sí está en español, pero es un reglamento de otra organización y no debe presentarse como el libro MLB. El buscador MLB de arriba funciona sin conexión con resúmenes y referencias locales. Los PDF enlazados requieren conexión para abrirse o descargarse; no se incorpora el libro completo de MLB al almacenamiento de la PWA sin autorización escrita de sus titulares.</small></p>
  `;
  pintarBuscadorReglamento(c, reglas, {
    campo:"buscarReglamentoInterno", resultados:"resultadosReglamentoInterno",
    estado:"estadoBusquedaReglamento", buscar:"ejecutarBusquedaReglamento",
    todo:"mostrarTodoReglamento"
  }, "interno");
  pintarBuscadorReglamento(c, mlb, {
    campo:"buscarReglasMLB", resultados:"resultadosReglasMLB",
    estado:"estadoBusquedaMLB", buscar:"ejecutarBusquedaMLB", todo:"mostrarTodoMLB"
  }, "mlb");
}

function mostrarModulo(nombre) {
  const contenido = document.getElementById("contenido");
  if (!contenido) return;

  if (errorCargaDatos && nombre !== "respaldo" && nombre !== "manual-anotacion") {
    contenido.innerHTML = `
      <h2>Protección de datos activada</h2>
      <p>La información guardada no pudo leerse correctamente. No se ha borrado ni reemplazado.</p>
      <p>Entra en Respaldo de datos e importa una copia JSON válida para recuperar el funcionamiento.</p>
      <button id="abrirRespaldoSeguro">Abrir recuperación</button>
    `;
    document.getElementById("abrirRespaldoSeguro").onclick =
      () => mostrarModulo("respaldo");
    return;
  }

  if (nombre === "equipos") {
    mostrarEquipos(contenido);
  } else if (nombre === "jugadores") {
    mostrarJugadores(contenido);
  } else if (nombre === "partidos") {
    mostrarPartidos(contenido);
  } else if (nombre === "anotacion") {
    contenido.innerHTML = "<h2>Anotación de partido</h2><p>Panel nuevo de prueba. Los registros permanecen separados de las estadísticas oficiales hasta su revisión y validación.</p><div id=\"panelAnotacionNuevoAnalizador\"></div>";
    window.TigresPanelAnotacionNuevo?.mount(document.getElementById("panelAnotacionNuevoAnalizador"));
  } else if (nombre === "recreacion") {
    contenido.innerHTML = "<h2>Recrear partido</h2><div id=\"partidoPortatilAnalizador\"></div>";
    window.TigresPartidoPortatil?.mount(document.getElementById("partidoPortatilAnalizador"), "analizador");
  } else if (nombre === "estadisticas") {
    mostrarEstadisticas(contenido);
  } else if (nombre === "lanzadores") {
    mostrarLanzadores(contenido);
  } else if (nombre === "reglamentos") {
    mostrarReglamentoInterno(contenido);
  } else if (nombre === "manual-anotacion") {
    if (window.mostrarManualAnotacion) window.mostrarManualAnotacion(contenido);
  } else if (nombre === "calendario") {
    if (window.mostrarCalendarioTorneo) window.mostrarCalendarioTorneo(contenido);
  } else if (nombre === "respaldo") {
    mostrarRespaldo(contenido);
  } else {
    const titulos = {
      partidos: "Partidos",
      anotacion: "Anotación",
      estadisticas: "Estadísticas",
      lanzadores: "Lanzadores",
      reglamentos: "Reglamentos"
    };
    contenido.innerHTML =
      "<h2>" + (titulos[nombre] || "Módulo") +
      "</h2><p>Este módulo se desarrollará en la siguiente etapa.</p>";
  }
}

function mostrarEquipos(c) {
  c.innerHTML = `
    <h2>Equipos</h2>
    <form id="formEquipo">
      <label>Nombre del equipo
        <input id="nombreEquipo" required>
      </label>
      <label>Localidad
        <input id="localidadEquipo">
      </label>
      <button type="submit">Guardar equipo</button>
      <button type="button" id="cancelarEquipo">Cancelar</button>
    </form>
    <p>Equipos registrados: ${datos.equipos.length}</p>
    <div id="listaEquipos">
      ${datos.equipos.map(e => `
        <article>
          <b>${escapar(e.nombre)}</b>
          <p>${escapar(e.localidad || "")}</p>
          <button data-editar-equipo="${escapar(e.id)}">Editar</button>
          <button data-borrar-equipo="${escapar(e.id)}">Eliminar</button>
        </article>
      `).join("")}
    </div>
  `;

  const nombre = document.getElementById("nombreEquipo");
  const localidad = document.getElementById("localidadEquipo");

  if (editandoEquipo) {
    const e = datos.equipos.find(x => x.id === editandoEquipo);
    if (e) {
      nombre.value = e.nombre;
      localidad.value = e.localidad || "";
    }
  }

  document.getElementById("formEquipo").onsubmit = evento => {
    evento.preventDefault();
    const nuevoNombre = nombre.value.trim();
    const nuevaLocalidad = localidad.value.trim();

    if (!nuevoNombre) return;

    if (datos.equipos.some(e =>
      e.nombre.toLowerCase() === nuevoNombre.toLowerCase() &&
      e.id !== editandoEquipo
    )) {
      alert("Ese equipo ya está registrado.");
      return;
    }

    if (editandoEquipo) {
      const e = datos.equipos.find(x => x.id === editandoEquipo);
      Object.assign(e, {
        nombre: nuevoNombre,
        localidad: nuevaLocalidad
      });
    } else {
      datos.equipos.push({
        id: nuevoId(),
        nombre: nuevoNombre,
        localidad: nuevaLocalidad
      });
    }

    editandoEquipo = null;
    if (guardarDatos()) mostrarEquipos(c);
  };

  document.getElementById("cancelarEquipo").onclick = () => {
    editandoEquipo = null;
    mostrarEquipos(c);
  };

  c.querySelectorAll("[data-editar-equipo]").forEach(boton => {
    boton.onclick = () => {
      editandoEquipo = boton.dataset.editarEquipo;
      mostrarEquipos(c);
    };
  });

  c.querySelectorAll("[data-borrar-equipo]").forEach(boton => {
    boton.onclick = () => {
      const id = boton.dataset.borrarEquipo;

      if (datos.jugadores.some(j => j.equipoId === id)) {
        alert("No se puede eliminar: tiene jugadores asociados.");
        return;
      }

      if (confirm("¿Eliminar este equipo?")) {
        datos.equipos = datos.equipos.filter(e => e.id !== id);
        if (guardarDatos()) mostrarEquipos(c);
      }
    };
  });

  // Buscador independiente: no modifica la base principal ni las nóminas registradas.
  if (window.inicializarBuscadorGrupo) window.inicializarBuscadorGrupo(c);
}

function mostrarJugadores(c) {
  c.innerHTML = `
    <h2>Jugadores</h2>
    <p>Nómina de Tigres. No se guardan números de identidad.</p>
    <form id="formJugador">
      <label>Nombre completo
        <input id="nombreJugador" required>
      </label>
      <label>Equipo
        <select id="equipoJugador">
          ${datos.equipos.map(e => `
            <option value="${escapar(e.id)}">${escapar(e.nombre)}</option>
          `).join("")}
        </select>
      </label>
      <label>Número de camiseta
        <input id="numeroJugador">
      </label>
      <label>Posición
        <input id="posicionJugador">
      </label>
      <button type="submit">Guardar jugador</button>
      <button type="button" id="cancelarJugador">Cancelar</button>
    </form>

    <label>Buscar jugador
      <input id="buscarJugador" placeholder="Nombre, número o posición">
    </label>
    <p>Jugadores registrados: ${datos.jugadores.length}</p>
    <div id="listaJugadores"></div>
  `;

  const campoNombre = document.getElementById("nombreJugador");
  const campoEquipo = document.getElementById("equipoJugador");
  const campoNumero = document.getElementById("numeroJugador");
  const campoPosicion = document.getElementById("posicionJugador");
  const busqueda = document.getElementById("buscarJugador");
  const lista = document.getElementById("listaJugadores");

  function pintar(filtro = "") {
    const encontrados = datos.jugadores.filter(j =>
      (j.nombre + " " + (j.numero || "") + " " +
      (j.posicion || "")).toLowerCase().includes(filtro.toLowerCase())
    );

    lista.innerHTML = encontrados.map(j => `
      <article>
        <b>${escapar(j.nombre)}</b>
        <p>${escapar(nombreEquipo(j.equipoId))}</p>
        <p>Número: ${escapar(j.numero || "Sin número")}</p>
        <p>Posición: ${escapar(j.posicion || "Sin posición")}</p>
        <button data-editar-jugador="${escapar(j.id)}">Editar</button>
        <button data-borrar-jugador="${escapar(j.id)}">Eliminar</button>
      </article>
    `).join("") || "<p>No hay jugadores que coincidan.</p>";

    lista.querySelectorAll("[data-editar-jugador]").forEach(boton => {
      boton.onclick = () => {
        editandoJugador = boton.dataset.editarJugador;
        const j = datos.jugadores.find(x => x.id === editandoJugador);
        campoNombre.value = j.nombre;
        campoEquipo.value = j.equipoId;
        campoNumero.value = j.numero || "";
        campoPosicion.value = j.posicion || "";
      };
    });

    lista.querySelectorAll("[data-borrar-jugador]").forEach(boton => {
      boton.onclick = () => {
        if (confirm("¿Eliminar este jugador?")) {
          datos.jugadores = datos.jugadores.filter(
            j => j.id !== boton.dataset.borrarJugador
          );
          if (guardarDatos()) pintar(busqueda.value);
        }
      };
    });
  }

  busqueda.oninput = () => pintar(busqueda.value);

  document.getElementById("formJugador").onsubmit = evento => {
    evento.preventDefault();

    const jugador = {
      nombre: campoNombre.value.trim(),
      equipoId: campoEquipo.value,
      numero: campoNumero.value.trim(),
      posicion: campoPosicion.value.trim()
    };

    if (!jugador.nombre) return;

    if (editandoJugador) {
      const existente = datos.jugadores.find(
        j => j.id === editandoJugador
      );
      Object.assign(existente, jugador);
    } else {
      datos.jugadores.push({
        id: nuevoId(),
        ...jugador
      });
    }

    editandoJugador = null;
    if (guardarDatos()) mostrarJugadores(c);
  };

  document.getElementById("cancelarJugador").onclick = () => {
    editandoJugador = null;
    mostrarJugadores(c);
  };

  pintar();
}

function descargarArchivoTigres(nombre, texto, mime="application/json"){
  if(window.TigresAndroid&&typeof window.TigresAndroid.guardarArchivo==="function"){
    const base64=btoa(unescape(encodeURIComponent(String(texto))));
    window.TigresAndroid.guardarArchivo(nombre,mime,base64);return true;
  }
  const blob=new Blob([texto],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);return true;
}

function mostrarRespaldo(c) {
  c.innerHTML = `
    <h2>Respaldo de datos</h2>
    ${errorCargaDatos ? "<p role='alert'>Modo recuperación: los datos originales permanecen intactos hasta importar un respaldo válido.</p>" : ""}
    <button id="exportarDatos">Exportar respaldo JSON</button>
    <h3>Exportar partido para Tigres Narrador</h3>
    <p>Genera la ficha del partido seleccionado para abrirla en la aplicación Narrador. No modifica los datos originales.</p>
    <label>Seleccionar partido
      <select id="partidoParaNarrador">${datos.partidos.map(p => '<option value="' + escapar(p.id) + '">' + escapar(p.fecha + " · Tigres vs. " + p.rival) + '</option>').join("") || '<option value="">No hay partidos registrados</option>'}</select>
    </label>
    <button id="exportarPartidoNarrador" ${datos.partidos.length ? "" : "disabled"}>Exportar partido para el Narrador</button>
    <button id="importarDatos">Importar respaldo JSON</button>
    <input id="archivoJSON" type="file" accept=".json,application/json" hidden>
  `;

  document.getElementById("exportarDatos").onclick = () => {
    const contenidoRespaldo = errorCargaDatos
      ? (localStorage.getItem(DB_KEY) || "")
      : JSON.stringify(datos, null, 2);
    const ahora = new Date();
const dos = numero => String(numero).padStart(2, "0");

const fecha = ahora.getFullYear() + "-" +
  dos(ahora.getMonth() + 1) + "-" +
  dos(ahora.getDate());

const hora = dos(ahora.getHours()) + "-" +
  dos(ahora.getMinutes());

const nombre=(errorCargaDatos ? "Tigres_BC_Respaldo_Original_" : "Tigres_BC_Respaldo_") + fecha + "_" + hora + ".json";
    descargarArchivoTigres(nombre,contenidoRespaldo);
  };

  document.getElementById("exportarPartidoNarrador").onclick = () => {
    const partido=datos.partidos.find(p=>p.id===document.getElementById("partidoParaNarrador").value);
    if(!partido){alert("Selecciona un partido registrado.");return;}
    const paquete={formato:"tigres-partido-narrador-v1",partido:{id:partido.id,rival:partido.rival,fecha:partido.fecha,entradas:partido.entradas,estado:partido.estado},jugadores:(partido.participantesTigres||[]).map(id=>datos.jugadores.find(j=>j.id===id)).filter(Boolean).map(j=>({id:j.id,nombre:j.nombre,numero:j.numero||"",posicion:j.posicion||""}))};
    descargarArchivoTigres("Tigres_Partido_"+partido.id+"_Narrador.json",JSON.stringify(paquete,null,2));
  };
  document.getElementById("importarDatos").onclick = () => {
    document.getElementById("archivoJSON").click();
  };

  document.getElementById("archivoJSON").onchange = evento => {
    const archivo = evento.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = () => {
      try {
        const nuevos = JSON.parse(lector.result);
        for (const clave of [
          "equipos", "jugadores", "partidos",
          "anotaciones", "lanzadores", "reglamentos"
        ]) {
          if (!Array.isArray(nuevos[clave])) throw new Error();
        }

        if (!Array.isArray(nuevos.calendarioTorneo)) nuevos.calendarioTorneo = [];

        if (confirm("¿Reemplazar los datos actuales?")) {
          datos = { ...BASE, ...nuevos };
          if (guardarDatos()) mostrarModulo("equipos");
        }
      } catch (error) {
        alert("El archivo no es un respaldo válido.");
      }
    };
    lector.readAsText(archivo);
  };
}

window.TigresNarraciones = {
  partidos: () => datos.partidos,
  jugadores: () => datos.jugadores,
  prepararEvento: (partidoId, tipo, jugadorId, lanzadorId, narracionId, correccionDT, metadatos) => {
    const p=datos.partidos.find(x=>x.id===partidoId);
    if(!p)return {ok:false,mensaje:"El partido no existe."};
    p.eventos=Array.isArray(p.eventos)?p.eventos:[];
    if(narracionId&&p.eventos.some(ev=>ev.narracionId===narracionId)){
      return {ok:true,duplicado:true,mensaje:"Esta narración ya fue incorporada; no se duplicó."};
    }
    const tiposPitcheo=["pitch_strikeout","pitch_hit","pitch_double","pitch_triple","pitch_home_run","pitch_walk","intentional_walk_allowed","earned_run_allowed","unearned_run_allowed","rival_run_scored","pitching_out","scoreless_inning","pitch_win","pitch_loss"];
    const pitcheo=tiposPitcheo.includes(tipo);
    if(pitcheo&&!lanzadorId)return {ok:false,mensaje:"Selecciona el lanzador Tigres responsable."};
    if(tipo==="pitch_strikeout"&&!metadatos?.receptorId)return {ok:false,mensaje:"Selecciona el receptor Tigres para registrar la asistencia del ponche."};
    const requiereLanzador=pitcheo||(["putout","double_play","triple_play"].includes(tipo)&&metadatos?.area==="defensiva");
    if(requiereLanzador&&!lanzadorId)return {ok:false,mensaje:"Selecciona el lanzador Tigres para calcular las entradas de este out."};
    const requiereEntrada=(pitcheo&&!["pitch_win","pitch_loss"].includes(tipo))||(["putout","double_play","triple_play"].includes(tipo)&&metadatos?.area==="defensiva");
    const entradaMeta=Number(metadatos?.inning);
    if(requiereEntrada&&(!Number.isInteger(entradaMeta)||entradaMeta<1||entradaMeta>20))return {ok:false,mensaje:"Indica una entrada válida (1 a 20) para llevar el desglose de pitcheo."};
    if(tipo&&!pitcheo&&!jugadorId)return {ok:false,mensaje:"Selecciona el jugador Tigres responsable."};
    const eventosNuevos=[];
    const base={
      narracionId:narracionId||null,origen:"narrador",correccionDT:correccionDT||"",inning:(Number.isInteger(Number(metadatos?.inning))&&Number(metadatos?.inning)>=1&&Number(metadatos?.inning)<=20)?Number(metadatos.inning):null,
      relatoOriginal:metadatos?.relatoOriginal||"",area:metadatos?.area||"",
      tipoBatazo:metadatos?.tipoBatazo||"",dureza:metadatos?.dureza||"",
      direccion:metadatos?.direccion||"",resultadoBatazo:metadatos?.resultado||"",
      codigoBatazo:metadatos?.codigoBatazo||"",codigoExcel:metadatos?.codigoExcel||"",
      codigoEventoExcel:metadatos?.codigoEventoExcel||window.TigresAnotacion?.codigoEvento(
        pitcheo?"pitcheo":(metadatos?.area==="defensiva"?"defensa":"ofensiva"),tipo
      )?.codigo||"",
      posicionDestino:metadatos?.posicionDestino||"",colorBatazo:metadatos?.colorBatazo||"",
      batazos:Array.isArray(metadatos?.batazos)?metadatos.batazos:[]
    };
    if(tipo){
      eventosNuevos.push({...base,id:nuevoId(),tipo,jugadorId:pitcheo?null:jugadorId,
        lanzadorId:requiereLanzador?lanzadorId:null,
        cantidad:Math.max(0,metadatos?.cantidad==null?1:(Number(metadatos.cantidad)||0)),multiplicar:true});
    }
    const baseRelacionado={...base,codigoBatazo:"",codigoExcel:"",tipoBatazo:"",dureza:"",direccion:"",resultadoBatazo:"",codigoEventoExcel:"",posicionDestino:"",colorBatazo:"",batazos:[]};
    if(["earned_run_allowed","unearned_run_allowed"].includes(tipo)){
      eventosNuevos.push({...baseRelacionado,id:nuevoId(),tipo:"rival_run_scored",jugadorId:null,lanzadorId,cantidad:metadatos?.cantidad==null?1:Math.max(0,Number(metadatos.cantidad)||0),multiplicar:true,origen:"narrador-relacionado"});
    }
    if(tipo==="pitch_strikeout"&&metadatos?.receptorId){
      eventosNuevos.push({...baseRelacionado,id:nuevoId(),tipo:"assist",area:"defensiva",codigoEventoExcel:window.TigresAnotacion?.codigoEvento("defensa","assist")?.codigo||"A",jugadorId:metadatos.receptorId,lanzadorId:null,cantidad:1,multiplicar:true,origen:"narrador-receptor"});
    }
    const tiposRelacionados=new Set(["single","double","triple","home_run","out","strikeout","strikeout_looking","strikeout_swinging","walk","intentional_walk","hit_by_pitch","productive_out","fielders_choice","double_play","triple_play","rbi","run_scored","putout","assist","fielding_error","error_mental","interference","caught_stealing","caught_reaching","advance_authorized",...tiposPitcheo]);
    for(const rel of (Array.isArray(metadatos?.eventosRelacionados)?metadatos.eventosRelacionados:[])){
      if(!rel||!tiposRelacionados.has(rel.tipo))continue;
      const relEsPitcheo=tiposPitcheo.includes(rel.tipo);
      const relJugadorId=relEsPitcheo?null:rel.jugadorId;
      const cantidadRelacionada=rel.cantidad==null?1:Math.max(0,Number(rel.cantidad)||0);
      const cantidadPrincipal=metadatos?.cantidad==null?1:Math.max(0,Number(metadatos.cantidad)||0);
      const areaRelacionado=rel.area||baseRelacionado.area;
      const relRequiereLanzador=relEsPitcheo||(["putout","double_play","triple_play"].includes(rel.tipo)&&(rel.area||baseRelacionado.area)==="defensiva");
      const relLanzadorId=relRequiereLanzador?(rel.lanzadorId||lanzadorId||null):null;
      if(relRequiereLanzador&&!relLanzadorId)return {ok:false,mensaje:"Selecciona el lanzador Tigres para las acciones de pitcheo o outs defensivos relacionados."};
      const relRequiereEntrada=(relEsPitcheo&&!["pitch_win","pitch_loss"].includes(rel.tipo))||(["putout","double_play","triple_play"].includes(rel.tipo)&&areaRelacionado==="defensiva");
      const entradaRelacionada=Number(rel.inning??metadatos?.inning);
      if(relRequiereEntrada&&(!Number.isInteger(entradaRelacionada)||entradaRelacionada<1||entradaRelacionada>20))return {ok:false,mensaje:"Indica una entrada válida para las acciones de pitcheo relacionadas."};
      if(!relEsPitcheo&&!relJugadorId)continue;
      const categoriaRelacionada=relEsPitcheo?"pitcheo":areaRelacionado==="defensiva"?"defensa":"ofensiva";
      const datosRelacionados={...baseRelacionado,area:areaRelacionado,inning:(Number.isInteger(entradaRelacionada)&&entradaRelacionada>=1&&entradaRelacionada<=20)?entradaRelacionada:null,
        codigoEventoExcel:rel.codigoEventoExcel||window.TigresAnotacion?.codigoEvento(categoriaRelacionada,rel.tipo)?.codigo||"",
        codigoBatazo:rel.codigoBatazo||"",codigoExcel:rel.codigoExcel||"",
        tipoBatazo:rel.tipoBatazo||"",dureza:rel.dureza||"",direccion:rel.direccion||"",
        posicionDestino:rel.posicionDestino||"",colorBatazo:rel.colorBatazo||"",
        batazos:Array.isArray(rel.batazos)?rel.batazos:[]};
      if(!relEsPitcheo&&tipo===rel.tipo&&jugadorId===relJugadorId){
        const extra=Math.max(0,cantidadRelacionada-cantidadPrincipal);
        if(extra>0)eventosNuevos.push({...datosRelacionados,id:nuevoId(),tipo:rel.tipo,jugadorId:relJugadorId,lanzadorId:relLanzadorId,cantidad:extra,multiplicar:true,origen:"narrador-relacionado"});
      }else{
        eventosNuevos.push({...datosRelacionados,id:nuevoId(),tipo:rel.tipo,jugadorId:relJugadorId,lanzadorId:relLanzadorId,cantidad:cantidadRelacionada,multiplicar:true,origen:"narrador-relacionado"});
      }
    }
    if(tipo&&!pitcheo&&metadatos?.lanzamientos!=null&&metadatos?.area!=="defensiva"&&jugadorId&&
      !["rbi","run_scored"].includes(tipo)){
      eventosNuevos.push({id:nuevoId(),tipo:"plate_appearance",jugadorId,cantidad:1,multiplicar:false,
        bolas:Number(metadatos.bolas)||0,strikes:Number(metadatos.strikes)||0,
        lanzamientos:Number(metadatos.lanzamientos)||0,
        exencionPrimerLanzamiento:!!metadatos.exencionPrimerLanzamiento,
        narracionId:narracionId||null,origen:"narrador"});
    }
    if(!eventosNuevos.length)return {ok:true,mensaje:"Relato validado sin sumar estadísticas."};
    const eventosAnteriores=p.eventos.slice();
    const participantesAnteriores=(p.participantesTigres||[]).slice();
    const carrerasAnteriores=p.carrerasTigres, carrerasRivalAnteriores=p.carrerasRival;
    p.eventos.push(...eventosNuevos);
    p.participantesTigres=Array.isArray(p.participantesTigres)?p.participantesTigres:[];
    [jugadorId,...eventosNuevos.flatMap(ev=>[ev.jugadorId,ev.lanzadorId])].filter(Boolean).forEach(id=>{
      if(!p.participantesTigres.includes(id))p.participantesTigres.push(id);
    });
    eventosNuevos.forEach(ev=>{
      if(ev.tipo==="run_scored")p.carrerasTigres=(Number(p.carrerasTigres)||0)+Math.max(0,Number(ev.cantidad)||0);
      if(ev.tipo==="rival_run_scored")p.carrerasRival=(Number(p.carrerasRival)||0)+Math.max(0,Number(ev.cantidad)||0);
    });
    if(!guardarDatos()){
      p.eventos=eventosAnteriores;p.participantesTigres=participantesAnteriores;
      p.carrerasTigres=carrerasAnteriores;p.carrerasRival=carrerasRivalAnteriores;
      return {ok:false,mensaje:"No se pudo guardar la jugada. No se marcó como validada."};
    }
    return {ok:true,mensaje:""};
  }
};

document.querySelectorAll("[data-module]").forEach(boton => {
  boton.addEventListener("click", () => {
    editandoEquipo = null;
    editandoJugador = null;
    mostrarModulo(boton.dataset.module);
  });
});

mostrarModulo("equipos");

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => console.error("Error offline:", error));
  });
       }
            
