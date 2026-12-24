const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
vm.runInThisContext(fs.readFileSync("motor-estadisticas.js","utf8"));
const stats=globalThis.TigresStats;
const app=fs.readFileSync("app.js","utf8");
const start=app.indexOf("function confirmarJugadaIScore(");
const end=app.indexOf("\nfunction mostrarAnotacion(",start);
assert.ok(start>=0&&end>start,"Debe existir el puente Game Manager → iScore → partido");
const jugadores=[
 {id:"B1",nombre:"Bateador Tigre"},
 {id:"R1",nombre:"Corredor Tigre"},
 {id:"P1",nombre:"Lanzador Tigre"}
];
let sequence=0,saveOk=true;
const sandbox={
 datos:{jugadores},
 window:{TigresStats:stats},
 nuevoId:()=>"evento-"+(++sequence),
 guardarDatos:()=>saveOk
};
vm.createContext(sandbox);
vm.runInContext(app.slice(start,end)+"\nthis.confirmar=confirmarJugadaIScore;",sandbox);
const game={
 id:"GM-MVP-001",estado:"en_curso",visitanteNombre:"Halcones",
 localNombre:"TIGRES DE MARIANAO BC",eventos:[],ajustesDT:[],
 participantesTigres:["B1","R1","P1"],carrerasTigres:0,carrerasRival:0,
 carrerasVisitante:0,carrerasLocal:0,ultimaJugadaIScore:"anterior"
};
const play={
 id:"play-mvp-001",partidoId:game.id,equipo:"Tigres",bateador:"Bateador Tigre",
 resultado:"single",entrada:1,carreras:1,outs:0,ca:0,ci:1,
 corredoresQueAnotan:["Corredor Tigre"],
 accion:{kind:"single",batterId:"B1",pitcherId:"P1",pitchCount:7,balls:3,strikes:2,fieldingActions:[]},
 eventoCanonico:{partidoId:game.id,secuencia:1,bateador:{id:"B1",nombre:"Bateador Tigre"}}
};
assert.equal(sandbox.confirmar(game,play,[]),true,"La jugada válida debe pasar al partido del Game Manager");
assert.equal(game.eventos.filter(e=>e.iscoreJugadaId===play.id).length,4,
 "Debe crear hit, comparecencia, impulsada y carrera del corredor");
assert.equal(game.eventos.find(e=>e.tipo==="plate_appearance").lanzamientos,7,
 "Debe conservar los lanzamientos de la comparecencia");
assert.equal(game.eventos.find(e=>e.tipo==="plate_appearance").bolas,3);
assert.equal(game.eventos.find(e=>e.tipo==="plate_appearance").strikes,2);
assert.equal(game.carrerasTigres,1);
assert.equal(game.carrerasLocal,1);
const batterMvp=stats.calcularMVP(game.eventos,game.ajustesDT,game.participantesTigres).tabla.find(x=>x.jugadorId==="B1");
assert.equal(batterMvp.total,5,"Hit + impulsada + bonus por 7 lanzamientos y conteo 3-2 deben sumar 5 MVP");
const runnerMvp=stats.calcularMVP(game.eventos,[],game.participantesTigres).tabla.find(x=>x.jugadorId==="R1");
assert.equal(runnerMvp.total,1,"La carrera debe atribuirse al corredor que anotó");
const beforeDuplicate=game.eventos.length;
assert.equal(sandbox.confirmar(game,play,[]),true,"Revalidar la misma jugada del mismo partido debe ser idempotente");
assert.equal(game.eventos.length,beforeDuplicate,"No debe duplicar estadísticas");
const otherGame={id:"GM-MVP-002",eventos:[],participantesTigres:[],carrerasTigres:0,carrerasRival:0};
assert.equal(sandbox.confirmar(otherGame,play,[]),false,"Una jugada de otro partido debe rechazarse aunque su ID ya exista");
assert.equal(otherGame.eventos.length,0);
const failedGame={...game,id:"GM-MVP-003",eventos:[],carrerasTigres:0,carrerasRival:0,carrerasVisitante:0,carrerasLocal:0,ultimaJugadaIScore:"marca-previa"};
const failedPlay={...play,id:"play-failed",partidoId:failedGame.id,
 eventoCanonico:{...play.eventoCanonico,partidoId:failedGame.id}};
saveOk=false;
assert.equal(sandbox.confirmar(failedGame,failedPlay,[]),false,"Si el guardado falla, no debe aprobarse la jugada");
assert.equal(failedGame.eventos.length,0);
assert.equal(failedGame.carrerasTigres,0);
assert.equal(failedGame.carrerasLocal,0);
assert.equal(failedGame.ultimaJugadaIScore,"marca-previa","El rollback debe restaurar la última jugada");
saveOk=true;
game.estado="finalizado";
const season=stats.calcularMVPTemporada([game]);
assert.equal(season.find(x=>x.jugadorId==="B1").total,5,"El MVP de temporada debe acumular el partido finalizado");
assert.equal(stats.calcularMVPTemporada([{...game,estado:"en_curso"}]).length,0,
 "Un partido no finalizado no debe entrar al MVP de temporada");
const amistoso={...game,id:"GM-FRIENDLY",tipoPartido:"amistoso",estado:"finalizado"};
const pretemporada={...game,id:"GM-PRESEASON",tipoPartido:"pretemporada",estado:"finalizado"};
const prueba={...game,id:"GM-TEST",esPrueba:true,estado:"finalizado"};
const soloOficial=stats.calcularMVPTemporada([game,amistoso,pretemporada,prueba]);
assert.equal(soloOficial.find(x=>x.jugadorId==="B1").total,5,"Amistosos, pretemporada y pruebas no deben sumarse al MVP del evento principal.");
assert.equal(soloOficial.find(x=>x.jugadorId==="B1").partidosJugados,1,"Los juegos no oficiales no deben contar como partidos de temporada.");
assert.match(app,/function esPartidoEventoPrincipal/,"Las estadísticas generales deben filtrar partidos no oficiales.");
console.log("OK Game Manager → iScore → eventos/comparecencia → estadísticas → MVP; duplicados, partido cruzado y rollback verificados.");
