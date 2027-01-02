// [android-e2e] Verificar continuación de anotación y configuración de equipos en el recorrido Android.
const assert=require("assert");
require("../modelo-jugadas-iscore.js");
require("../motor-anotacion-juego-prueba.js");
const E=globalThis.TigresAnotacionJuegoPrueba;
const base=()=>({id:"partido-test-001",partidoId:"partido-test-001",inning:1,mitad:"alta",outs:0,conteo:{b:0,s:0},bases:{first:"A",second:"B",third:"C"},marcador:{Tigres:0,Rival:0},jugadas:[],undo:[],turno:1,orden:9});
let s=base(),r=E.resolve(s,{kind:"walk",batter:"D",team:"Tigres"});
assert.equal(r.state.marcador.Tigres,1,"bases llenas + boleto debe impulsar una carrera");
assert.equal(r.state.lineScore.Tigres["1"].alta,1,"la carrera debe quedar anotada en la mitad alta indicada por el estado");
assert.deepEqual(r.state.bases,{first:"D",second:"A",third:"B"});

s={...base(),mitad:"baja",bases:{first:null,second:null,third:"Corredor"} };r=E.resolve(s,{kind:"single",batter:"E",team:"Tigres"});
assert.equal(r.state.lineScore.Tigres["1"].baja,1,"la carrera debe quedar anotada en la mitad baja cuando el estado así lo indica");
assert.equal(s.marcador.Tigres,0,"el motor no debe mutar el estado anterior");
s=base();r=E.resolve(s,{kind:"double",batter:"D",team:"Tigres"});
assert.equal(r.record.carreras,2,"doble debe traer a home corredores de tercera y segunda");
assert.equal(r.state.lineScore.Tigres["1"].alta,2,"el marcador por entrada debe acumular carreras en la mitad alta indicada por el estado");
assert.deepEqual(r.state.bases,{first:null,second:"D",third:"A"});
s={...base(),bases:{first:"A",second:"B",third:"C"}};r=E.resolve(s,{kind:"hr",batter:"D",team:"Tigres"});
assert.equal(r.record.carreras,4,"jonrón con bases llenas anota cuatro");
assert.deepEqual(r.state.bases,{first:null,second:null,third:null});
s={...base(),outs:1,bases:{first:"A",second:null,third:null}};r=E.resolve(s,{kind:"dp",batter:"D",team:"Tigres"});
assert.equal(r.state.outs,0,"dos outs deben cerrar media entrada al llegar a tres");
assert.equal(r.state.mitad,"baja");assert.deepEqual(r.state.bases,{first:null,second:null,third:null});
const restored=E.undo(r.state);assert.equal(restored.outs,1);assert.equal(restored.mitad,"alta");assert.equal(restored.bases.first,"A");
s={...base(),outs:2,bases:{first:"A",second:"B",third:null}};r=E.resolve(s,{kind:"triple_play",batter:"D",team:"Tigres"});
assert.equal(r.state.mitad,"baja","triple play debe completar tres outs");assert.equal(r.record.outs,3);
assert.throws(()=>E.resolve(base(),{kind:"single",batter:"D",team:"Tigres",runnerDestinations:{third:"2B",second:"2B"}}),/Dos corredores/);

s={...base(),bases:{first:null,second:null,third:null}};
r=E.resolve(s,{kind:"dp",batter:"D",team:"Rival",fielder:"6",fielderMode:"numero",fieldingActions:[
 {defensor:"6",modo:"numero",rol:"assist"},
 {defensor:"4",modo:"numero",rol:"assist"},
 {defensor:"3",modo:"numero",rol:"putout"}
]});
assert.equal(r.record.intervencionesDefensivas.length,3,"una jugada puede guardar varias intervenciones");
assert.deepEqual(r.record.intervencionesDefensivas.map(x=>x.rol),["assist","assist","putout"]);
assert.equal(r.record.posicionDefensiva,"6","debe conservar el defensor principal por posición");
s={...base(),bases:{first:null,second:null,third:null}};
r=E.resolve(s,{kind:"error",batter:"D",team:"Rival",fielderMode:"numero",fieldingActions:[{defensor:"5",modo:"numero",rol:"error"}]});
assert.deepEqual(r.record.intervencionesDefensivas,[{defensor:"5",modo:"numero",rol:"error"}],"el error debe quedar separado de asistencias y outs");
s={...base(),bases:{first:null,second:null,third:null}};
r=E.resolve(s,{kind:"single",batter:"D",team:"Rival",fielderMode:"nombre",fieldingActions:[{defensor:"Juan",modo:"nombre",rol:"assist"}]});
assert.equal(r.record.intervencionesDefensivas[0].defensor,"Juan","debe admitir identificación por nombre");


assert.throws(()=>E.resolve({...base(),bases:{first:null,second:null,third:null}},{kind:"out",batter:"D",fieldingActions:[{defensor:"10",modo:"numero",rol:"putout"}]}),/del 1 al 9/,"no debe aceptar posiciones inexistentes");
assert.throws(()=>E.resolve({...base(),bases:{first:null,second:null,third:null}},{kind:"out",batter:"D",fieldingActions:[{defensor:"",modo:"nombre",rol:"assist"}]}),/Falta identificar/,"no debe aceptar defensor vacío");
assert.throws(()=>E.resolve({...base(),bases:{first:null,second:null,third:null}},{kind:"out",batter:"D",fieldingActions:[{defensor:"6",modo:"numero",rol:"unknown"}]}),/Selecciona asistencia/,"no debe aceptar funciones desconocidas");

const firstHalf=E.advanceHalf({...base(),inning:1,mitad:"alta",firstBattingTeam:"Rival",team:"Rival",outs:2,bases:{first:"A",second:null,third:"C"},conteo:{b:3,s:2},pitchCount:8});
assert.equal(firstHalf.inning,1);assert.equal(firstHalf.mitad,"baja");assert.equal(firstHalf.team,"Tigres");assert.equal(firstHalf.outs,0);assert.deepEqual(firstHalf.bases,{first:null,second:null,third:null});assert.deepEqual(firstHalf.conteo,{b:0,s:0});
const secondInning=E.advanceHalf(firstHalf);assert.equal(secondInning.inning,2);assert.equal(secondInning.mitad,"alta");assert.equal(secondInning.team,"Rival");
let continued=secondInning;for(let i=0;i<10;i++)continued=E.advanceHalf(continued);assert.equal(continued.inning,7);assert.equal(continued.mitad,"alta");assert.equal(continued.team,"Rival");
const ended=E.endGame({...base(),inning:14,marcador:{Tigres:5,Rival:4},jugadas:[{id:"hr-14",resultado:"hr"}]});
assert.equal(ended.gameEnded,true,"END GAME debe finalizar también después de innings extra");
assert.ok(ended.endedAt,"END GAME debe guardar fecha de finalización");
assert.equal(ended.inning,14,"END GAME debe conservar el inning final");
assert.deepEqual(ended.marcador,{Tigres:5,Rival:4},"END GAME debe conservar el marcador final");
assert.equal(ended.jugadas[0].id,"hr-14","END GAME debe conservar el historial completo");
assert.equal(E.endGame(ended).endedAt,ended.endedAt,"Finalizar dos veces no debe cambiar la hora del cierre");
assert.equal(ended.gameEnded,true,"La finalización no debe modificar el estado original");
assert.equal(ended.gameEnded,true,"END GAME debe finalizar también después de innings extra");
assert.ok(ended.endedAt,"END GAME debe guardar fecha de finalización");
assert.throws(()=>E.resolve(ended,{kind:"hr",batter:"Bateador",team:"Tigres"}),/finalizado/,"no deben aceptarse jugadas después de END GAME");
assert.throws(()=>E.advanceHalf(ended),/finalizado/,"no debe avanzarse la entrada tras finalizar el partido");
const battingOrderStart={...base(),inning:5,mitad:"alta",outs:2,firstBattingTeam:"Tigres",team:"Tigres",batterId:"Ewy",batterOrderByTeam:{Tigres:1,Rival:0},activePlayers:[{id:"Ewy",name:"Ewy"},{id:"Victor",name:"Victor"}],bases:{first:null,second:null,third:null}};
const finalOut=E.resolve(battingOrderStart,{kind:"out",batter:"Ewy",team:"Tigres"}).state;
assert.equal(finalOut.mitad,"baja","El tercer out debe cambiar a la baja");
assert.equal(finalOut.batterOrderByTeam.Tigres,1,"El índice de Víctor debe quedar guardado para la próxima entrada de Tigres");
const afterRivalOuts=E.resolve(E.resolve(E.resolve({...finalOut,outs:0},{kind:"out",batter:"Rival 1",team:"Rival"}).state,{kind:"out",batter:"Rival 2",team:"Rival"}).state,{kind:"out",batter:"Rival 3",team:"Rival"}).state;
assert.equal(afterRivalOuts.inning,6,"La continuidad debe alcanzar la siguiente entrada");
assert.equal(afterRivalOuts.mitad,"alta");
assert.equal(afterRivalOuts.team,"Tigres");
assert.equal(afterRivalOuts.batterOrderByTeam.Tigres,1,"Al volver a batear Tigres debe mantenerse Víctor, que estaba on deck");
const restoredOrder=E.undo(afterRivalOuts);
assert.equal(restoredOrder.team,"Rival","DESHACER debe restaurar el equipo previo al último OUT");
assert.equal(restoredOrder.batterOrderByTeam.Tigres,1,"DESHACER debe restaurar el orden al bate completo");
console.log("Motor de anotación: boleto forzado, doble, jonrón, doble play, triple play, deshacer y colisiones OK, intervenciones múltiples, error y nombres y validación de entradas incorrectas OK.");

const start={...base(),bases:{first:"A",second:null,third:null},turno:1,orden:9};
const one=E.resolve(start,{kind:"double",batter:"B",order:1,team:"Tigres",runnerDestinations:{first:"home"}});
assert.equal(one.record.accion.kind,"double","la jugada debe conservar la acción que permite reconstruirla");
const two=E.resolve(one.state,{kind:"single",batter:"C",order:2,team:"Tigres"});
let replay=E.resolve(start,{...one.record.accion,kind:"single"});
replay=E.resolve(replay.state,{...two.record.accion});
assert.equal(replay.state.jugadas.length,2,"la secuencia corregida debe reconstruir todas las jugadas");
assert.equal(replay.state.jugadas[0].resultado,"single","el cambio de resultado debe quedar en la jugada revisada");
assert.equal(replay.state.marcador.Tigres,1,"el marcador debe recalcularse desde el inicio");
assert.throws(()=>E.resolve({...start,bases:{first:"A",second:"B",third:null}},{kind:"single",batter:"B",team:"Tigres",runnerDestinations:{first:"2B",second:"2B"}}),/Dos corredores/,"una reconstrucción inválida debe rechazarse");

const initialSub={...base(),orden:2,turno:1,bases:{first:null,second:null,third:null},alineacion:[
 {orden:1,nombre:"Ana",posicion:"SS"},{orden:2,nombre:"Beto",posicion:"1B"}
],cambios:[]};
const actionsSub=[
 {kind:"single",batter:"Ana",order:1,team:"Tigres"},
 {kind:"out",batter:"Beto",order:2,team:"Tigres"},
 {kind:"single",batter:"Carla",order:1,team:"Tigres"}
];
const changeSub={id:"sub-test",despuesDeJugada:1,orden:1,sale:"Ana",entra:"Carla",posicionAnterior:"SS",posicionNueva:"CF"};
const replaySub=E.replay(initialSub,actionsSub,[changeSub]).state;
assert.equal(replaySub.alineacion[0].nombre,"Carla","la sustitución debe aplicarse al turno correcto");
assert.equal(replaySub.alineacion[0].posicion,"CF","la nueva posición debe reproducirse");
assert.equal(replaySub.jugadas.length,3,"la secuencia completa debe reconstruirse con sustituciones");
assert.equal(replaySub.jugadas[2].bateador,"Carla","la jugada posterior debe aceptar al sustituto");
assert.throws(()=>E.replay(initialSub,actionsSub,[{...changeSub,despuesDeJugada:undefined}]),/posición cronológica/,"no se debe adivinar el momento de sustituciones antiguas");
assert.throws(()=>E.replay(initialSub,[...actionsSub.slice(0,1),{...actionsSub[1]}, {...actionsSub[2],batter:"Ana"}],[changeSub]),/alineación vigente/,"no se debe aceptar un bateador que ya fue sustituido");

const canonicalStart={...base(),bases:{first:"Corredor Uno",second:null,third:null}};
const canonicalPlay=E.resolve(canonicalStart,{kind:"double",batter:"Bateador Real",order:1,team:"Tigres",puntoBatazo:{x:142,y:88},contact:"Línea",hardness:"Dura",runnerDestinations:{first:"home"}});
assert.equal(canonicalPlay.record.partidoId,"partido-test-001","cada jugada debe conservar el ID del partido");
assert.equal(canonicalPlay.record.eventoCanonico.bateador.nombre,"Bateador Real","debe conservar el nombre real del bateador");
assert.deepEqual(canonicalPlay.record.eventoCanonico.contacto.punto,{x:142,y:88},"debe conservar el punto del batazo");
assert.deepEqual(canonicalPlay.record.eventoCanonico.recorridos,[{nombre:"Corredor Uno",de:"1B",a:"Home"},{nombre:"Bateador Real",de:"Home",a:"2B"}],"debe conservar las rutas de los corredores");
const imported=E.readTransfer({formato:"tigres-anotacion-prueba-v2",partido:{id:"partido-test-001",anotacionJuegoPrueba:canonicalPlay.state}}, "prueba.json","2026-12-16T12:00:00.000Z");
assert.equal(imported.state.jugadas[0].eventoCanonico.partidoId,"partido-test-001","importación conserva ID de partido");
assert.equal(imported.state.jugadas[0].bateador,"Bateador Real","importación conserva bateador");
assert.deepEqual(imported.state.jugadas[0].puntoBatazo,{x:142,y:88},"importación conserva punto del batazo");
assert.deepEqual(imported.state.jugadas[0].rutas,canonicalPlay.record.rutas,"importación conserva recorridos");


const errorRun=E.resolve({...base(),bases:{first:null,second:"Corredor en segunda",third:null}},{kind:"error",batter:"Bateador",team:"Tigres",runnerDestinations:{second:"home"}});
assert.equal(errorRun.record.carreras,1,"el corredor que llega a home por error debe anotar");
assert.deepEqual(errorRun.record.corredoresQueAnotan,["Corredor en segunda"],"la carrera por error debe quedar atribuida al corredor");
assert.equal(errorRun.record.ci,0,"una carrera anotada por error no debe acreditarse como impulsada");
const tripleRun=E.resolve({...base(),bases:{first:null,second:"Corredor en segunda",third:null}},{kind:"triple",batter:"Bateador",team:"Tigres"});
assert.equal(tripleRun.record.carreras,1,"el corredor de segunda debe anotar con el triple");
assert.equal(tripleRun.record.ci,1,"el triple debe acreditar la carrera impulsada al bateador");
assert.deepEqual(tripleRun.record.corredoresQueAnotan,["Corredor en segunda"],"el corredor anotado debe identificarse en el registro");

const storageStart={...base(),bases:{first:null,second:null,third:null},firstBattingTeam:"Tigres",team:"Tigres"};
let storageState=storageStart;
for(let i=0;i<12;i++){
  storageState=E.resolve(storageState,{kind:"out",batter:"Bateador "+(i+1),team:"Tigres",fieldingActions:[{defensor:"7",modo:"numero",rol:"putout"}],description:"OUT · F7"}).state;
  assert.ok(storageState.undo.every(entry=>entry.snapshot&&!Object.prototype.hasOwnProperty.call(entry.snapshot,"undo")),
    "cada snapshot debe omitir la pila undo para evitar duplicación recursiva");
}
const storageBytes=Buffer.byteLength(JSON.stringify(storageState),"utf8");
assert.ok(storageBytes<100000,"doce OUT deben mantenerse muy por debajo de la cuota habitual de localStorage; bytes="+storageBytes);
const undone=E.undo(storageState);
assert.equal(undone.jugadas.length,11,"deshacer debe retirar solo el último OUT");
assert.equal(undone.undo.length,11,"deshacer debe conservar los snapshots anteriores");
console.log("Almacenamiento iScore: 12 OUT sin snapshots recursivos, "+storageBytes+" bytes JSON y deshacer intacto OK.");
