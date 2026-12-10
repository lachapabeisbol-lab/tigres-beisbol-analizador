const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const context = {
  console,
  datos: {
    partidos: [
      {id:"g1",fecha:"2026-12-09",rival:"Guardianes",estado:"en_juego",eventos:[],participantesTigres:[],carrerasTigres:0,carrerasRival:0},
      {id:"g2",fecha:"2026-12-10",rival:"Piratas",estado:"programado",eventos:[{id:"keep",tipo:"single",jugadorId:"p9"}],participantesTigres:["p9"]}
    ],
    jugadores: [
      {id:"p1",nombre:"Bateador Uno"},{id:"p2",nombre:"Corredor Dos"},
      {id:"L1",nombre:"Lanzador Uno"},{id:"C1",nombre:"Receptor Uno"},
      {id:"F6",nombre:"Campocorto Uno"},{id:"F4",nombre:"Segunda Base Uno"}
    ]
  },
  _id:0,
  _saves:0,
  nuevoId(){ return "evt-"+(++this._id); },
  guardarDatos(){ this._saves++; return true; },
  jugadoresTigres(){ return this.datos.jugadores; }
};
context.window = context;
vm.createContext(context);

for (const file of ["motor-anotacion-compartido.js","motor-estadisticas.js"]) {
  vm.runInContext(fs.readFileSync(file,"utf8"),context,{filename:file});
}

const app = fs.readFileSync("app.js","utf8");
const apiStart = app.indexOf("window.TigresNarraciones = {");
const apiEnd = app.indexOf("\n};",apiStart);
assert.ok(apiStart>=0 && apiEnd>apiStart,"Debe encontrarse la API real de importación del Analizador");
vm.runInContext(app.slice(apiStart,apiEnd+3),context,{filename:"app.js:TigresNarraciones"});

const statsStart = app.indexOf("function calcularEstadisticasTigres() {");
const statsEnd = app.indexOf("\nfunction batazosDeJugador",statsStart);
assert.ok(statsStart>=0 && statsEnd>statsStart,"Debe encontrarse el cálculo estadístico real del Analizador");
vm.runInContext(app.slice(statsStart,statsEnd),context,{filename:"app.js:calcularEstadisticasTigres"});

const mapStart = app.indexOf("function batazosDeJugador(jugadorId, partidoId) {");
const mapEnd = app.indexOf("\nfunction svgMapaJugador",mapStart);
assert.ok(mapStart>=0 && mapEnd>mapStart,"Debe encontrarse la función real del mapa");
vm.runInContext(app.slice(mapStart,mapEnd),context,{filename:"app.js:batazosDeJugador"});

const api=context.TigresNarraciones, motor=context.TigresAnotacion;
const game=()=>context.datos.partidos.find(p=>p.id==="g1");
const jugador=id=>context.datos.jugadores.find(p=>p.id===id);
const baseCount=game().eventos.length;

// 1) El archivo JSON real se crea, serializa, valida y se incorpora como pendiente.
const ls=motor.interpretarCodigoBatazo("LS-9");
const borrador={id:"nar-001",partidoId:"g1",area:"ofensiva",jugadorNombre:"Bateador Uno",
  relatoOriginal:"Bateador Uno conecta línea suave LS-9; Corredor Dos anota.",
  propuesta:{metodo:"motor-compartido",tipo:"single",jugadorNombre:"Bateador Uno",codigoBatazo:"LS-9",
    codigoExcel:"LS",tipoBatazo:"LS",posicionDestino:"9",colorBatazo:ls.color,batazos:[ls],
    carrerasImpulsadas:1,carrerasAnotadas:1,impulsorNombre:"Bateador Uno",anotadores:["Corredor Dos"]},
  estado:"pendiente"};
const pack=motor.crearPaqueteTransferencia({id:"g1",rival:"Guardianes",fecha:"2026-12-09"},[borrador],"2026-12-09T20:00:00.000Z","Tigres_vs_Guardianes.json");
const roundTrip=JSON.parse(JSON.stringify(pack));
assert.equal(motor.validarPaqueteTransferencia(roundTrip).ok,true);
let inbox=motor.fusionarNarraciones([],roundTrip);
assert.equal(inbox.added,1);
assert.equal(inbox.items[0].estado,"pendiente");
assert.equal(inbox.items[0].rival,"Guardianes");
let repeat=motor.fusionarNarraciones(inbox.items,roundTrip);
assert.equal(repeat.added,0,"Reimportar no crea una segunda narración");
assert.equal(repeat.items.length,1);
inbox.items[0].estado="validada";
const afterApprovedImport=motor.fusionarNarraciones(inbox.items,roundTrip);
assert.equal(afterApprovedImport.updated,0,"Una narración ya validada no se reescribe al reimportar");
assert.equal(motor.validarPaqueteTransferencia({formato:"otro",narraciones:[]}).ok,false);

// 2) El DT valida la acción real con CI, CA y coordenadas del mapa.
const applied=api.prepararEvento("g1","single","p1",null,"nar-001","",{
  area:"ofensiva",cantidad:1,relatoOriginal:borrador.relatoOriginal,codigoBatazo:"LS-9",
  codigoExcel:"LS",tipoBatazo:"LS",posicionDestino:"9",colorBatazo:ls.color,batazos:[ls],
  eventosRelacionados:[
    {tipo:"rbi",jugadorId:"p1",cantidad:1,area:"ofensiva"},
    {tipo:"run_scored",jugadorId:"p2",cantidad:1,area:"ofensiva"}
  ]
});
assert.equal(applied.ok,true);
assert.equal(game().eventos.length,3);
assert.equal(game().carrerasTigres,1);
assert.ok(game().participantesTigres.includes("p1"));
assert.ok(game().participantesTigres.includes("p2"));
const stats1=context.calcularEstadisticasTigres();
const b1=stats1.find(x=>x.jugadorId==="p1");
const b2=stats1.find(x=>x.jugadorId==="p2");
assert.equal(b1.bateo.H,1);
assert.equal(b1.bateo.VB,1);
assert.equal(b1.bateo.CB,1);
assert.equal(b1.bateo.CI,1);
assert.equal(b2.bateo.C,1);
const map=motor.extraerCodigosBatazo("LS-9");
assert.equal(map[0].x,670);
assert.equal(map[0].y,220);
const mapStored=context.batazosDeJugador("p1","g1");
assert.equal(mapStored.length,1);
assert.equal(mapStored[0].codigo,"LS-9");
assert.equal(mapStored[0].x,670);

// 3) Duplicar el ID de narración no vuelve a sumar ni carreras ni estadísticas.
const duplicate=api.prepararEvento("g1","single","p1",null,"nar-001","",{
  area:"ofensiva",cantidad:1,eventosRelacionados:[{tipo:"rbi",jugadorId:"p1",cantidad:1}]
});
assert.equal(duplicate.ok,true);
assert.equal(duplicate.duplicado,true);
assert.equal(game().eventos.length,3);
assert.equal(game().carrerasTigres,1);
assert.equal(context.calcularEstadisticasTigres().find(x=>x.jugadorId==="p1").bateo.H,1);

// 4) Ponche del lanzador registra K, un out y la asistencia del receptor.
const k=api.prepararEvento("g1","pitch_strikeout",null,"L1","nar-002","",{
  area:"pitcheo",cantidad:1,inning:2,receptorId:"C1",relatoOriginal:"Ponche propinado"
});
assert.equal(k.ok,true);
let current=context.calcularEstadisticasTigres();
assert.equal(current.find(x=>x.jugadorId==="L1").pitcheo.K,1);
assert.equal(current.find(x=>x.jugadorId==="L1").pitcheo.EL,"0.1");
assert.equal(current.find(x=>x.jugadorId==="C1").fildeo.A,1);

// 5) Inning en cero añade tres outs sin duplicar los tres outs detallados.
const i0=api.prepararEvento("g1","scoreless_inning",null,"L1","nar-003","",{
  area:"pitcheo",cantidad:1,inning:3
});
assert.equal(i0.ok,true);
const outs=api.prepararEvento("g1","pitching_out",null,"L1","nar-004","",{
  area:"pitcheo",cantidad:3,inning:3
});
assert.equal(outs.ok,true);
current=context.calcularEstadisticasTigres();
assert.equal(current.find(x=>x.jugadorId==="L1").pitcheo.EL,"1.1");

// 6) Carrera limpia rival actualiza CL y C una sola vez.
const run=api.prepararEvento("g1","earned_run_allowed",null,"L1","nar-005","",{
  area:"pitcheo",cantidad:1,inning:4
});
assert.equal(run.ok,true);
assert.equal(game().carrerasRival,1);
current=context.calcularEstadisticasTigres();
const pitcher=current.find(x=>x.jugadorId==="L1");
assert.equal(pitcher.pitcheo.CL,1);
assert.equal(pitcher.pitcheo.C,1);

// 7) Doble play defensivo + putout relacionado completan dos outs, no uno ni tres.
const dp=api.prepararEvento("g1","double_play","F6","L1","nar-006","",{
  area:"defensiva",cantidad:1,inning:4,
  eventosRelacionados:[{tipo:"putout",jugadorId:"F4",cantidad:1,area:"defensiva",inning:4}]
});
assert.equal(dp.ok,true);
current=context.calcularEstadisticasTigres();
assert.equal(current.find(x=>x.jugadorId==="F6").fildeo.DP,1);
assert.equal(current.find(x=>x.jugadorId==="F4").fildeo.O,1);
assert.equal(current.find(x=>x.jugadorId==="L1").pitcheo.EL,"2.1");

// 8) Ningún dato del segundo partido se modifica durante la transferencia.
const other=context.datos.partidos.find(p=>p.id==="g2");
assert.equal(other.eventos.length,1);
assert.equal(other.eventos[0].id,"keep");
assert.deepEqual(other.participantesTigres,["p9"]);
assert.ok(context._saves>=6,"Cada validación guardada debe persistir el cambio");

console.log("OK: Narrador JSON → importación DT → eventos → bateo/fildeo/pitcheo/MVP-ready/mapa → deduplicación y aislamiento de otros partidos.");
