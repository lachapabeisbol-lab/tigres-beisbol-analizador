const assert=require("node:assert/strict");
require("../modelo-jugadas-iscore.js");
require("../motor-anotacion-juego-prueba.js");
const E=globalThis.TigresAnotacionJuegoPrueba;

const initial={
 inning:1,mitad:"alta",outs:0,conteo:{b:0,s:0},
 bases:{first:null,second:null,third:null},marcador:{Tigres:0,Rival:0},
 lineScore:{Tigres:{},Rival:{}},jugadas:[],undo:[],turno:1,orden:2,
 alineacion:[{orden:1,nombre:"Ana",posicion:"SS"},{orden:2,nombre:"Beto",posicion:"1B"}],
 cambios:[]
};
const actions=[
 {kind:"single",batter:"Ana",order:1,team:"Tigres",description:"Hit al central"},
 {kind:"out",batter:"Beto",order:2,team:"Tigres",description:"Rodado"},
 {kind:"single",batter:"Carla",order:1,team:"Tigres",description:"Hit después del cambio"}
];
const substitution={id:"sub-e2e-1",despuesDeJugada:1,orden:1,sale:"Ana",entra:"Carla",posicionAnterior:"SS",posicionNueva:"CF"};
const originalNarrador={formato:"narrador-prueba",partido:{rival:"Varona"},jugadas:actions.map(x=>({...x}))};
const narradorEnvelope={formato:"tigres-narraciones-transferencia-v1",partido:{id:"partido-e2e",rival:"Varona",fecha:"2026-12-15",anotacionJuegoPrueba:{estadoInicial:initial,jugadas:actions.map((a,i)=>({id:"nar-play-"+i,accion:{...a}})),cambios:[substitution]}},narraciones:[{id:"narracion-1",relatoOriginal:"Ana conecta hit",estado:"pendiente"}],exportado:"2026-12-15T15:00:00.000Z"};
const transferRoundTrip=JSON.parse(JSON.stringify(narradorEnvelope));
const importedNarrator=E.readTransfer(narradorEnvelope,"Tigres_vs_Varona_2026-12-15_15-00-00.json","2026-12-15T15:00:01.000Z");
assert.equal(importedNarrator.state.jugadas.length,3,"el lector debe extraer el panel de anotación incluido por el Narrador");
assert.deepEqual(importedNarrator.original,narradorEnvelope,"el original debe conservar el paquete completo sin cambios");
assert.equal(importedNarrator.transferencia.archivo,"Tigres_vs_Varona_2026-12-15_15-00-00.json","debe registrar el nombre del archivo recibido");
assert.throws(()=>E.readTransfer({formato:"desconocido",partido:{jugadas:[]}}),/no es compatible/,"debe rechazar versiones desconocidas");

assert.equal(transferRoundTrip.formato,"tigres-narraciones-transferencia-v1","debe reconocer el formato emitido por el Narrador");
assert.ok(transferRoundTrip.partido.anotacionJuegoPrueba.jugadas.length,"el paquete del Narrador debe transportar el historial completo del panel");
assert.equal(transferRoundTrip.narraciones[0].estado,"pendiente","las narraciones se transfieren como borradores");

const packageV2={formato:"tigres-anotacion-prueba-v2",version:2,archivoNarradorOriginal:originalNarrador,partido:{estadoInicial:initial,jugadas:actions.map((a,i)=>({id:"play-"+i,accion:{...a}})),cambios:[substitution]}};
const imported=JSON.parse(JSON.stringify(packageV2));
const working=imported.partido;
working.jugadas[0].accion={...working.jugadas[0].accion,description:"Corregida por el DT"};
const rebuilt=E.replay(working.estadoInicial,working.jugadas.map(j=>j.accion),working.cambios).state;
assert.equal(rebuilt.jugadas.length,3,"debe reproducir todas las jugadas del archivo");
assert.equal(rebuilt.alineacion[0].nombre,"Carla","debe aplicar la sustitución en su posición cronológica");
assert.equal(rebuilt.alineacion[0].posicion,"CF","debe aplicar la posición del sustituto");
assert.equal(rebuilt.jugadas[2].bateador,"Carla","la jugada posterior debe conservar al sustituto como bateador");
assert.equal(rebuilt.jugadas[0].descripcion,"Corregida por el DT","la corrección debe entrar en el replay");
assert.equal(imported.archivoNarradorOriginal.jugadas[0].description,"Hit al central","el archivo original del Narrador no debe modificarse");
assert.equal(packageV2.archivoNarradorOriginal.jugadas[0].description,"Hit al central","la copia de trabajo no debe alterar el paquete original");

const invalidInitial={...initial,bases:{first:"Corredor A",second:"Corredor B",third:null}};
const invalidAction={kind:"single",batter:"Ana",order:1,team:"Tigres",runnerDestinations:{first:"2B",second:"2B"}};
const before=JSON.stringify(invalidInitial);
assert.throws(()=>E.replay(invalidInitial,[invalidAction],[]),/Dos corredores/,"un replay imposible debe detenerse");
assert.equal(JSON.stringify(invalidInitial),before,"un replay fallido no debe mutar el estado original");
assert.throws(()=>E.replay(initial,actions,[{...substitution,despuesDeJugada:null}]),/posición cronológica/,"no debe adivinar el momento de sustituciones antiguas");
assert.throws(()=>E.replay(initial,[...actions.slice(0,2),{...actions[2],batter:"Ana"}],[substitution]),/alineación vigente/,"no debe aceptar jugadas posteriores con el jugador sustituido");
console.log("OK revisión DT: transferencia v2, original intacto, sustituciones cronológicas, replay corregido y rollback seguro.");

const rivalReplay=E.replay(initial,[{kind:"single",batter:"Bateador rival",order:1,team:"Rival"}],[]).state;
assert.equal(rivalReplay.jugadas[0].bateador,"Bateador rival","la alineación de Tigres no debe bloquear la anotación del rival");
assert.throws(()=>E.replay(initial,[{kind:"single",batter:"Nombre incorrecto",order:1,team:"Tigres"}],[]),/alineación vigente/,"debe detectar un bateador de Tigres que no corresponde al turno");
