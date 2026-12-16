const fs=require("fs"),vm=require("vm"),assert=require("assert");
const src=fs.readFileSync("partido-portatil.js","utf8");
assert(src.includes('schema:"tigres-partido-v1"'));
assert(src.includes("alineacion"));
assert(src.includes("cambios"));
assert(src.includes("jugadas"));
assert(src.includes("JSON.stringify(actual,null,2)"));
assert(src.includes('localStorage.setItem(KEY'));
assert(src.includes('TigresPartidoPortatil'));
console.log("OK: módulo portátil contiene alineación, historial de cambios, jugadas y exportación JSON offline.");
// Compilación de instaladores de prueba solicitada tras integrar el módulo.

assert(src.includes("desdeAnotacionPrueba"));
assert(src.includes('formato==="tigres-anotacion-prueba-v2"'));
assert(src.includes("anotacionJuegoPrueba"));
assert(src.includes("const panelSeq"));
assert(src.includes("Recorrido:"));
const sandbox={window:{},localStorage:{getItem:()=>null,setItem:()=>{}},Date,Math,JSON};
vm.runInNewContext(src,sandbox);
const converted=sandbox.window.TigresPartidoPortatil.desdeAnotacionPrueba({
 rival:"Varona",fecha:"2026-12-15",marcador:{Tigres:3,Rival:2},turno:2,inning:4,mitad:"baja",outs:1,
 bases:{first:"Corredor A",second:null,third:null},
 alineacion:[{orden:1,nombre:"Ana",posicion:"SS"}],
 jugadas:[{bateador:"Ana",resultado:"single"}]
},"partido-estable-1");
assert.equal(converted.id,"partido-estable-1","la recreación debe conservar el identificador del paquete original cuando exista");
assert.equal(converted.marcador.tigres,3);
assert.equal(converted.estadoJuego.bases.first,"Corredor A");
assert.equal(converted.alineacion[0].jugador,"Ana");
assert.equal(converted.anotacionJuegoPrueba.jugadas.length,1);
console.log("OK: el visor portátil importa anotaciones revisadas y conserva marcador, alineación y secuencia.");
