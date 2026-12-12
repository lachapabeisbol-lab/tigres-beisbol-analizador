const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

vm.runInThisContext(fs.readFileSync("motor-anotacion-compartido.js", "utf8"));
vm.runInThisContext(fs.readFileSync("motor-estadisticas.js", "utf8"));
const motor = globalThis.TigresAnotacion;
const stats = globalThis.TigresStats;
assert.ok(motor, "El motor compartido debe inicializarse");
assert.ok(stats, "El motor estadístico debe inicializarse");

const ls = motor.interpretarCodigoBatazo("LS-9");
assert.equal(ls.codigo, "LS-9");
assert.equal(ls.color, "#79d8ff");
const rd = motor.interpretarCodigoBatazo("RD-6");
assert.equal(rd.codigo, "RD-6");
assert.equal(rd.color, "#8b0000");
const fd = motor.interpretarCodigoBatazo("FD-8");
assert.equal(fd.codigo, "FD-8");
assert.equal(fd.codigoExcel, "FF");
assert.equal(fd.color, "#555b63");

assert.equal(motor.interpretarJugada("línea suave al jardín derecho").codigoBatazo, "LS-9");
assert.equal(motor.interpretarJugada("rodado duro al campocorto").codigoBatazo, "RD-6");
assert.equal(motor.interpretarJugada("fly duro al jardín central").codigoBatazo, "FD-8");
assert.equal(motor.interpretarJugada("LS-9").tipo, "", "El código de contacto no debe inventar un sencillo");
assert.equal(motor.interpretarJugada("LS-9").codigoBatazo, "LS-9");
assert.equal(motor.interpretarJugada("Jorge conecta hit LS-9").tipo, "single");
assert.equal(motor.interpretarJugada("Bateador Uno conecta hit LS-9, impulsa una carrera; Corredor Dos anota").tipo, "single", "CI y CA secundarios no deben reemplazar el hit");
assert.equal(motor.interpretarJugada("Bateador Uno impulsa una carrera").tipo, "rbi", "CI sigue siendo reconocible si no hay otro resultado principal");
assert.equal(motor.interpretarJugada("Corredor Dos anota una carrera").tipo, "run_scored", "CA sigue siendo reconocible si no hay otro resultado principal");
assert.equal(motor.interpretarJugada("Jorge conecta doble RD-6").tipo, "double");
assert.equal(motor.interpretarJugada("Jorge batea para doble play RD-6").tipo, "double_play");
assert.equal(motor.interpretarJugada("Jorge recibe base por bolas intencional").tipo, "intentional_walk");
assert.equal(motor.interpretarJugada("Jorge conecta fly de sacrificio FS-8").tipo, "sacrifice_fly");
assert.equal(motor.interpretarJugada("Jorge es ponchado").tipo, "strikeout");
assert.equal(motor.interpretarJugada("Jorge se embasa por error RD-6").tipo, "fielding_error");
assert.equal(motor.interpretarJugada("Al bate Eduardo Rodríguez conecta una línea suave al jardín derecho", [{nombre:"Eduardo Rodríguez"}]).jugadorNombre, "Eduardo Rodríguez");

assert.equal(motor.codigoEvento("ofensiva", "walk").codigo, "BB");
assert.equal(motor.codigoEvento("ofensiva", "run_scored").codigo, "R");
assert.equal(motor.codigoEvento("ofensiva", "advance_authorized").codigo, "APK");
assert.equal(motor.codigoEvento("ofensiva", "strikeout_looking").codigo, "KL");
assert.equal(motor.codigoEvento("ofensiva", "strikeout_swinging").codigo, "KS");
assert.equal(motor.eventoDesdeCodigo("ofensiva", "KL").tipo, "strikeout_looking");
assert.equal(motor.eventoDesdeCodigo("ofensiva", "KS").tipo, "strikeout_swinging");
assert.equal(motor.codigoEvento("ofensiva", "strikeout"), null);
assert.equal(motor.codigoEvento("defensa", "assist").codigo, "A");
assert.equal(motor.codigoEvento("pitcheo", "pitch_strikeout").codigo, "K");
assert.equal(motor.codigoEvento("pitcheo", "pitch_hit").codigo, "HL");
assert.equal(motor.codigoEvento("pitcheo", "pitch_double").codigo, "DL");
assert.equal(motor.codigoEvento("pitcheo", "pitch_triple").codigo, "TL");
assert.equal(motor.codigoEvento("pitcheo", "pitch_home_run").codigo, "HRL");
assert.equal(motor.codigoEvento("pitcheo", "intentional_walk_allowed").codigo, "BBI");
assert.equal(motor.codigoEvento("pitcheo", "earned_run_allowed").codigo, "CLP");
assert.equal(motor.codigoEvento("pitcheo", "unearned_run_allowed").codigo, "CSP");
assert.equal(motor.codigoEvento("defensa", "double_play").codigo, "DP");
assert.equal(motor.codigoEvento("defensa", "triple_play").codigo, "TP");
assert.equal(motor.eventoDesdeCodigo("ofensiva", "2B").tipo, "double");
assert.equal(motor.eventoDesdeCodigo("ofensiva", "D").tipo, "double");
assert.equal(motor.eventoDesdeCodigo("ofensiva", "T").tipo, "triple");
assert.equal(motor.eventoDesdeCodigo("ofensiva", "RBI").tipo, "rbi");
assert.equal(motor.eventoDesdeCodigo("ofensiva", "CA").tipo, "run_scored");
assert.equal(motor.eventoDesdeCodigo("defensa", "AS").tipo, "assist");
assert.equal(motor.eventoDesdeCodigo("pitcheo", "SO").tipo, "pitch_strikeout");
assert.equal(motor.interpretarJugada("Carrera rival").tipo, "rival_run_scored");
const resumenEventos = motor.eventosDesdeResumenBateador({
  coincide:true,sencillos:1,dobles:1,triples:0,jonrones:0,outs:2,ponches:1,bb:1,bbIntencional:1,pelotazos:0
}, "p4", [ls]);
assert.deepEqual(resumenEventos.map(e=>[e.tipo,e.cantidad]), [
  ["single",1],["double",1],["strikeout",1],["out",1],["walk",1],["intentional_walk",1]
]);
assert.equal(resumenEventos[0].batazos[0].codigo, "LS-9");
assert.deepEqual(motor.eventosDesdeResumenBateador({coincide:false,sencillos:1}, "p4"), []);
assert.equal(Object.hasOwn(motor.diccionario.ofensiva.H, "mvp"), false, "El motor compartido no debe incluir puntos MVP");

const bateo = stats.bateo({H:4,"2B":1,"3B":0,HR:0,VB:10,CB:13,BB:1,IO:1,DB:1});
assert.equal(bateo.OBP, 0.538);
assert.equal(bateo.AVE, 0.4);
assert.equal(bateo.SLU, 0.5);
assert.equal(stats.convertirEntradas("5.2"), 5 + 2/3);
assert.equal(stats.convertirEntradas("5.3"), null);
const pitcheo = stats.pitcheo({EL:"5.2",CL:2,H:4,BB:1,G:0,P:0});
assert.equal(pitcheo.PCL, 2.471);
assert.equal(pitcheo.WHIP, 0.882);
assert.equal(stats.outsLanzador([
  {tipo:"pitch_strikeout",lanzadorId:"L1",narracionId:"N1",cantidad:1,multiplicar:true},
  {tipo:"putout",jugadorId:"R1",lanzadorId:"L1",narracionId:"N1",cantidad:1,multiplicar:true}
], "L1"), 1, "El ponche y el putout del mismo relato cuentan un solo out");
assert.equal(stats.outsLanzador([
  {tipo:"double_play",jugadorId:"F6",lanzadorId:"L2",area:"defensiva",narracionId:"N2",cantidad:1,multiplicar:true},
  {tipo:"putout",jugadorId:"F4",lanzadorId:"L2",narracionId:"N2",cantidad:1,multiplicar:true}
], "L2"), 2, "El doble play completa dos outs aunque solo se haya detallado un putout");
assert.equal(stats.outsLanzador([
  {tipo:"pitching_out",lanzadorId:"L3",cantidad:3,multiplicar:true}
], "L3"), 3);
assert.equal(stats.outsLanzador([
  {tipo:"scoreless_inning",lanzadorId:"L5",inning:2,cantidad:1,multiplicar:true}
], "L5"), 3, "Un inning completo sin carreras aporta tres outs mínimos");
assert.equal(stats.outsLanzador([
  {tipo:"scoreless_inning",lanzadorId:"L6",inning:2,cantidad:1,multiplicar:true},
  {tipo:"putout",lanzadorId:"L6",inning:2,id:"O1",cantidad:1,multiplicar:true},
  {tipo:"putout",lanzadorId:"L6",inning:2,id:"O2",cantidad:1,multiplicar:true},
  {tipo:"putout",lanzadorId:"L6",inning:2,id:"O3",cantidad:1,multiplicar:true}
], "L6"), 3, "El inning blanco no duplica los outs ya registrados");
const porEntrada = stats.pitcheoPorEntrada([
  {tipo:"pitch_strikeout",lanzadorId:"L4",inning:1,narracionId:"N4",cantidad:1,multiplicar:true},
  {tipo:"putout",jugadorId:"C4",lanzadorId:"L4",inning:1,narracionId:"N4",cantidad:1,multiplicar:true},
  {tipo:"pitch_double",lanzadorId:"L4",inning:1,cantidad:1,multiplicar:true},
  {tipo:"earned_run_allowed",lanzadorId:"L4",inning:1,cantidad:1,multiplicar:true},
  {tipo:"rival_run_scored",lanzadorId:"L4",inning:1,cantidad:1,multiplicar:true},
  {tipo:"intentional_walk_allowed",lanzadorId:"L4",inning:1,cantidad:1,multiplicar:true},
  {tipo:"pitching_out",lanzadorId:"L4",inning:1,cantidad:2,multiplicar:true},
  {tipo:"scoreless_inning",lanzadorId:"L4",inning:2,cantidad:1,multiplicar:true},
  {tipo:"pitching_out",lanzadorId:"L4",inning:2,cantidad:3,multiplicar:true},
  {tipo:"unearned_run_allowed",lanzadorId:"L4",inning:3,cantidad:1,multiplicar:true},
  {tipo:"rival_run_scored",lanzadorId:"L4",inning:3,cantidad:1,multiplicar:true}
], "L4");
assert.deepEqual(porEntrada.map(e=>[e.inning,e.EL,e.C,e.CL,e.CS,e.H,e["2B"],e.BB,e.BBI,e.K,e.I0]), [
  [1,"1.0",1,1,0,1,1,1,1,1,0],
  [2,"1.0",0,0,0,0,0,0,0,0,1],
  [3,"0.0",1,0,1,0,0,0,0,0,0]
]);

const mvp = stats.calcularMVP([
  {tipo:"walk",jugadorId:"p1",cantidad:1,multiplicar:true},
  {tipo:"intentional_walk",jugadorId:"p1",cantidad:1,multiplicar:true},
  {tipo:"hit_by_pitch",jugadorId:"p1",cantidad:1,multiplicar:true},
  {tipo:"rbi",jugadorId:"p1",cantidad:1,multiplicar:true},
  {tipo:"run_scored",jugadorId:"p1",cantidad:1,multiplicar:true}
], [], ["p1"]);
assert.equal(mvp.tabla[0].total, 6, "BB +2 y las otras acciones positivas +1");
const cantidadCero = stats.calcularMVP([
  {tipo:"walk",jugadorId:"p2",cantidad:0,multiplicar:true}
], [], []);
assert.equal(cantidadCero.tabla[0].total, 0, "La cantidad mínima de MVP es cero");
const pitcherMvp = stats.calcularMVP([
  {tipo:"pitch_double",lanzadorId:"p3",cantidad:1,multiplicar:true}
], [], []);
assert.equal(pitcherMvp.tabla[0].total, -1);
const carreraMvp = stats.calcularMVP([
  {tipo:"earned_run_allowed",lanzadorId:"p5",cantidad:1,multiplicar:true},
  {tipo:"rival_run_scored",lanzadorId:"p5",cantidad:1,multiplicar:true,origen:"narrador-relacionado"}
], [], []);
assert.equal(carreraMvp.tabla[0].total, -1, "La carrera limpia no penaliza dos veces al lanzador");

console.log("OK: interpretación de jugadas, códigos Excel y fórmulas estadísticas.");
