const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

vm.runInThisContext(fs.readFileSync("motor-anotacion-compartido.js", "utf8"));
vm.runInThisContext(fs.readFileSync("motor-estadisticas.js", "utf8"));
const motor = globalThis.TigresAnotacion;
const stats = globalThis.TigresStats;
assert.ok(motor && stats, "Deben cargar los dos motores compartidos");

const app = fs.readFileSync("app.js", "utf8");
const apiMatch = app.match(/window\.TigresNarraciones = \{([\s\S]*?)\n\};\n\ndocument\.querySelectorAll/);
assert.ok(apiMatch, "El Analizador debe exponer su API de recepción de Narrador");

let sequence = 0;
let saves = 0;
const partido = {
  id:"E2E-2026-01", fecha:"2026-12-09", rival:"Varona",
  estado:"en curso", carrerasTigres:0, carrerasRival:0,
  participantesTigres:[], eventos:[]
};
const datos = {
  jugadores:[
    {id:"J1",nombre:"Jorge Prueba"},
    {id:"L1",nombre:"Lanzador Prueba"},
    {id:"C1",nombre:"Receptor Prueba"},
    {id:"J2",nombre:"Bateador Resumen"}
  ],
  partidos:[partido]
};
const sandbox = {
  datos,
  window:{TigresAnotacion:motor,TigresStats:stats},
  guardarDatos:()=>{saves++;return true;},
  nuevoId:()=>"e2e-"+(++sequence),
  textoJugador:id=>datos.jugadores.find(p=>p.id===id)?.nombre||id,
  escapar:s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))
};
vm.createContext(sandbox);
// El cálculo aislado comparte la misma regla de inclusión del Analizador: solo partidos oficiales.
sandbox.esPartidoEventoPrincipal = partido => !!partido && partido.esPrueba!==true && !["prueba","amistoso","pretemporada"].includes(partido.tipoPartido) && partido.incluirEstadisticasEvento!==false;
vm.runInContext("window.TigresNarraciones = {"+apiMatch[1]+"\n};", sandbox);
const api = sandbox.window.TigresNarraciones;
assert.ok(api, "La API de Analizador debe estar disponible");

function loadAppFunction(start, end, exportName, globalName) {
  const a = app.indexOf(start);
  assert.notEqual(a, -1, "No se encontró "+start);
  const b = app.indexOf(end, a);
  assert.notEqual(b, -1, "No se encontró el final "+end);
  const source = app.slice(a, b).trim();
  vm.runInContext(source+"\nthis."+globalName+"="+exportName+";", sandbox);
}
loadAppFunction("function esPartidoEventoPrincipal(partido) {", "\nfunction batazosDeJugador", "calcularEstadisticasTigres", "__calcular");
loadAppFunction("function batazosDeJugador(jugadorId, partidoId) {", "\nfunction svgMapaJugador", "batazosDeJugador", "__batazos");
loadAppFunction("function svgMapaJugador(jugadorId, partidoId) {", "\nfunction svgInformeJugador", "svgMapaJugador", "__mapa");

function estadistica(id) {
  return sandbox.__calcular().find(f=>f.jugadorId===id);
}

// 1. Narrador interpreta un hit y conserva el código de contacto.
const relato = "Jorge Prueba conecta hit LS-9";
const interpretacion = motor.interpretarJugada(relato, datos.jugadores);
assert.equal(interpretacion.tipo, "single");
assert.equal(interpretacion.jugadorNombre, "Jorge Prueba");
assert.equal(interpretacion.codigoBatazo, "LS-9");
assert.equal(interpretacion.codigoExcel, "LS");
assert.equal(interpretacion.posicionDestino, "9");

// 2. Exportación/importación: solo crea borrador; no altera estadísticas.
const narracion = {
  id:"nar-e2e-hit-1", partidoId:partido.id, area:"ofensiva",
  jugadorNombre:"Jorge Prueba", relatoOriginal:relato, estado:"pendiente",
  propuesta:{...interpretacion,cantidad:1,codigoEventoExcel:"H",metodo:"motor-compartido"}
};
const paquete = motor.crearPaqueteTransferencia(
  {id:partido.id,rival:partido.rival,fecha:partido.fecha},
  [narracion],"2026-12-09T21:00:00.000Z","Tigres_vs_Varona_e2e.json"
);
assert.equal(motor.validarPaqueteTransferencia(paquete).ok,true);
const fusion = motor.fusionarNarraciones([],paquete);
assert.equal(fusion.ok,true);
assert.equal(fusion.added,1);
assert.equal(fusion.items[0].estado,"pendiente");
assert.equal(partido.eventos.length,0,"Importar no debe aplicar estadísticas");

// 3. DT valida: la acción entra al partido y actualiza bateo.
const hit = api.prepararEvento(partido.id,"single","J1",null,narracion.id,"",
  {...narracion.propuesta,area:"ofensiva",relatoOriginal:relato,cantidad:1,lanzamientos:4});
assert.equal(hit.ok,true);
assert.equal(partido.eventos.length,2,"Hit y registro de comparecencia");
assert.equal(partido.eventos[0].tipo,"single");
assert.equal(partido.eventos[0].codigoBatazo,"LS-9");
assert.equal(partido.eventos[0].batazos[0].x,670);
assert.equal(estadistica("J1").bateo.H,1);
assert.equal(estadistica("J1").bateo.VB,1);
assert.equal(estadistica("J1").bateo.CB,1);
assert.equal(estadistica("J1").calcB.AVE,1);
assert.equal(estadistica("J1").bateo.lanzamientosCB,4);

// 4. Reimportar y volver a validar no duplica el evento ya aprobado.
const fusionDuplicada = motor.fusionarNarraciones(fusion.items,paquete);
assert.equal(fusionDuplicada.added,0);
assert.equal(fusionDuplicada.items.length,1);
assert.equal(api.prepararEvento(partido.id,"single","J1",null,narracion.id,"",
  {...narracion.propuesta,area:"ofensiva",cantidad:1}).duplicado,true);
assert.equal(partido.eventos.length,2,"La segunda validación no debe duplicar hit ni VB");

// 5. Mapa individual: coordenada real del jardín derecho, no punto central de reserva.
const puntos = sandbox.__batazos("J1",partido.id);
assert.equal(puntos.length,1);
assert.equal(puntos[0].codigo,"LS-9");
assert.equal(puntos[0].x,670);
const mapa = sandbox.__mapa("J1",partido.id);
assert.match(mapa,/x2="670" y2="220"/);
assert.match(mapa,/LS-9/);
assert.match(mapa,/1 batazo\(s\) registrados/);

// 6. Ponche: el lanzador recibe K y un out; el receptor recibe asistencia A.
const ponche = api.prepararEvento(partido.id,"pitch_strikeout",null,"L1","nar-e2e-k-1","",
  {area:"pitcheo",inning:1,receptorId:"C1",cantidad:1});
assert.equal(ponche.ok,true);
assert.equal(partido.eventos.filter(e=>e.narracionId==="nar-e2e-k-1").length,2);
const statsL = estadistica("L1");
assert.equal(statsL.pitcheo.K,1);
assert.equal(statsL.pitcheo.EL,"0.1");
assert.equal(statsL.pitcheo.entradas[0].outs,1);
assert.equal(estadistica("C1").fildeo.A,1);
assert.equal(partido.eventos.find(e=>e.tipo==="assist"&&e.narracionId==="nar-e2e-k-1").codigoEventoExcel,"A");

// 7. Carrera rival clasificada: una carrera total y una limpia, sin duplicar C.
const carrera = api.prepararEvento(partido.id,"rival_run_scored",null,"L1","nar-e2e-run-1","",
  {area:"pitcheo",inning:1,cantidad:1,eventosRelacionados:[
    {tipo:"earned_run_allowed",lanzadorId:"L1",area:"pitcheo",inning:1,cantidad:1}
  ]});
assert.equal(carrera.ok,true);
const statsL2 = estadistica("L1");
assert.equal(statsL2.pitcheo.C,1);
assert.equal(statsL2.pitcheo.CL,1);
assert.equal(statsL2.pitcheo.entradas.find(e=>e.inning===1).C,1);
assert.equal(statsL2.pitcheo.entradas.find(e=>e.inning===1).CL,1);
assert.equal(partido.carrerasRival,1);

// 8. Resumen ofensivo completo pasa por la misma API y suma cada evento una vez.
const resumen = {
  coincide:true,sencillos:1,dobles:1,triples:0,jonrones:0,
  outs:2,ponches:1,bb:1,bbIntencional:1,pelotazos:0
};
const eventosResumen = motor.eventosDesdeResumenBateador(resumen,"J2");
const resumenAplicado = api.prepararEvento(partido.id,"","J2",null,"nar-e2e-resumen-1","",
  {area:"ofensiva",eventosRelacionados:eventosResumen});
assert.equal(resumenAplicado.ok,true);
const statsJ2 = estadistica("J2");
assert.equal(statsJ2.bateo.H,2);
assert.equal(statsJ2.bateo["2B"],1);
assert.equal(statsJ2.bateo.K,1);
assert.equal(statsJ2.bateo.BB,1);
assert.equal(statsJ2.bateo.IO,1);
assert.equal(statsJ2.bateo.CB,6);
assert.equal(partido.eventos.filter(e=>e.narracionId==="nar-e2e-resumen-1").length,6);

// 9. Los códigos del mapa permanecen trazables a la posición y a la equivalencia Excel.
for (const [code,excel,x,y] of [["RD-6","RD",330,340],["FD-8","FF",400,100]]) {
  const b=motor.interpretarCodigoBatazo(code);
  assert.equal(b.codigoExcel,excel);
  assert.equal(b.x,x);
  assert.equal(b.y,y);
}

assert.ok(saves>=3,"Cada aprobación debe persistir el partido");
console.log("OK E2E: narración -> paquete -> importación pendiente -> validación DT -> eventos -> bateo/fildeo/pitcheo -> mapa -> deduplicación.");


// 10. Game Manager -> iScore: carreras limpias/sucias del lanzador se contabilizan una sola vez.
const confirmarStart = app.indexOf("function confirmarJugadaIScore(");
assert.notEqual(confirmarStart, -1, "Debe existir el puente de validación iScore -> partido");
const confirmarEnd = app.indexOf("\nfunction mostrarAnotacion(", confirmarStart);
assert.notEqual(confirmarEnd, -1, "Debe encontrarse el final del puente iScore");
vm.runInContext(app.slice(confirmarStart, confirmarEnd) + "\nthis.__confirmarIScore=confirmarJugadaIScore;", sandbox);
const partidoIScore = {
  id:"GM-ISCORE-RUNS", estado:"en curso", eventos:[],
  visitanteNombre:"Varona", localNombre:"TIGRES DE MARIANAO BC",
  carrerasVisitante:0, carrerasLocal:0, carrerasTigres:0, carrerasRival:0, participantesTigres:["L1"]
};
datos.partidos.push(partidoIScore);
const registroRival = {
  id:"jugada-rival-01", partidoId:partidoIScore.id, equipo:"Rival",
  bateador:"Bateador Rival", resultado:"single", entrada:2,
  carreras:2, outs:0, cl:1, cs:1, ca:0, ci:0,
  accion:{pitcherId:"L1",pitcher:"Lanzador Prueba",fieldingActions:[]},
  eventoCanonico:{partidoId:partidoIScore.id,secuencia:1,bateador:{nombre:"Bateador Rival"}}
};
assert.equal(sandbox.__confirmarIScore(partidoIScore,registroRival,[]),true);
assert.equal(partidoIScore.eventos.filter(e=>e.tipo==="earned_run_allowed").length,1,
  "Una jugada debe producir un solo evento de carrera limpia permitida");
assert.equal(partidoIScore.eventos.filter(e=>e.tipo==="unearned_run_allowed").length,1,
  "Una jugada debe producir un solo evento de carrera sucia permitida");
const mvpLanzador = stats.calcularMVP(partidoIScore.eventos,[],["L1"]).tabla.find(x=>x.jugadorId==="L1");
assert.equal(mvpLanzador.total,-5,
  "El MVP debe contar una vez los eventos del lanzador y multiplicar solo las dos carreras permitidas");

// 11. El mismo evento actualiza el marcador visitante/local del Game Manager.
partidoIScore.visitanteNombre="Varona";
partidoIScore.localNombre="TIGRES DE MARIANAO BC";
const registroTigres = {
  id:"jugada-tigres-02", partidoId:partidoIScore.id, equipo:"Tigres",
  bateador:"Jorge Prueba", resultado:"single", entrada:2,
  carreras:1, outs:0, cl:0, cs:0, ca:1, ci:0,
  accion:{batterId:"J1",pitcherId:"L1",pitcher:"Lanzador Prueba",fieldingActions:[]},
  eventoCanonico:{partidoId:partidoIScore.id,secuencia:2,bateador:{nombre:"Jorge Prueba"}}
};
assert.equal(sandbox.__confirmarIScore(partidoIScore,registroTigres,[]),true);
assert.equal(partidoIScore.carrerasVisitante,2,"El rival visitante debe sumar dos carreras");
assert.equal(partidoIScore.carrerasLocal,1,"Tigres local debe sumar una carrera");
assert.equal(partidoIScore.carrerasTigres,1,"El acumulado histórico de Tigres debe conservarse");
assert.equal(partidoIScore.carrerasRival,2,"El acumulado histórico del rival debe conservarse");
