const assert=require("assert/strict");
require("../modelo-jugadas-iscore.js");
require("../motor-anotacion-juego-prueba.js");
const E=globalThis.TigresAnotacionJuegoPrueba;
const initial=()=>({id:"game-steal",partidoId:"game-steal",inning:1,mitad:"baja",outs:0,conteo:{b:0,s:0},bases:{first:"Corredor Uno",second:null,third:null},marcador:{Tigres:0,Rival:0},lineScore:{Tigres:{},Rival:{}},jugadas:[],undo:[],team:"Tigres"});
let r=E.resolve(initial(),{kind:"stolen_base",runnerBase:"first",batter:"Corredor Uno",team:"Tigres"});
assert.equal(r.state.bases.first,null);
assert.equal(r.state.bases.second,"Corredor Uno");
assert.equal(r.record.bateador,"Corredor Uno");
r=E.resolve(initial(),{kind:"caught_stealing",runnerBase:"first",batter:"Corredor Uno",team:"Tigres"});
assert.equal(r.state.outs,1);
assert.equal(r.state.bases.first,null);
const lineup=Array.from({length:9},(_,i)=>({orden:i+1,nombre:"J"+(i+1)}));
const replay=E.replay({...initial(),alineacion:lineup,orden:9},[
 {kind:"single",batter:"J1",order:1,team:"Tigres"},
 {kind:"single",batter:"Relevo",order:1,team:"Tigres"}
],[{id:"sub-1",despuesDeJugada:1,orden:1,sale:"J1",entra:"Relevo",posicionNueva:"LF"}]);
assert.equal(replay.state.alineacion[0].nombre,"Relevo");
assert.equal(replay.state.alineacion[0].posicion,"LF");
console.log("OK: robo, cogido robando y sustitución cronológica.");

const playState={id:"ui-live-check",partidoId:"ui-live-check",inning:1,mitad:"alta",firstBattingTeam:"Rival",team:"Rival",outs:0,conteo:{b:0,s:0},bases:{first:null,second:null,third:null},marcador:{Tigres:0,Rival:0},lineScore:{Tigres:{},Rival:{}},jugadas:[],undo:[]};
let p=E.resolve(playState,{kind:"single",batter:"Bateador A",order:1,team:"Rival"});
assert.equal(p.state.bases.first,"Bateador A","Un sencillo debe colocar al bateador en primera.");
assert.equal(p.state.marcador.Rival,0,"Un sencillo sin corredores no debe anotar carreras.");
assert.equal(p.state.jugadas.length,1,"Cada acción debe quedar en el historial.");
p=E.resolve(p.state,{kind:"double",batter:"Bateador B",order:2,team:"Rival"});
assert.equal(p.state.bases.second,"Bateador B","Un doble debe colocar al bateador en segunda.");
assert.equal(p.state.marcador.Rival,1,"El corredor de primera debe anotar con el doble.");
assert.equal(p.state.jugadas.length,2,"El historial debe conservar la secuencia completa.");
const undone=E.undo(p.state);
assert.equal(undone.jugadas.length,1,"Deshacer debe quitar solo la última jugada.");
assert.equal(undone.marcador.Rival,0,"Deshacer debe restaurar el marcador.");
assert.equal(undone.bases.first,"Bateador A","Deshacer debe restaurar las bases anteriores.");

