const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const sandbox = {
  localStorage: { getItem(){ return "[]"; }, setItem(){} },
  alert(){}, confirm(){ return true; }, Date, Math, JSON, console
};
sandbox.window = sandbox;
vm.runInNewContext(fs.readFileSync("partido-portatil.js","utf8"),sandbox,{filename:"partido-portatil.js"});
const sim = sandbox.TigresPartidoPortatil.simularJugada;
assert.equal(typeof sim,"function","El panel debe exponer el simulador de jugadas");

let s={bases:{first:"M. Soto",second:"J. Paredes",third:null},marcador:{tigres:0,rival:0},estadisticas:{hits:0,errores:0,outs:0},outs:0};
let r=sim(s,{tipo:"double",bateador:"L. Mora",equipoBateador:"Tigres"});
assert.equal(r.estado.bases.third,"M. Soto");
assert.equal(r.estado.bases.second,"L. Mora");
assert.equal(r.estado.bases.first,null);
assert.equal(r.carreras,1,"El corredor en segunda anota automáticamente en un doble");
assert.equal(r.hits,1);
assert.deepEqual(Array.from(r.rutas).map(x=>x.hasta),["home","3B","2B"]);

s={bases:{first:"M. Soto",second:"J. Paredes",third:"C. Rivas"},marcador:{tigres:0,rival:0},estadisticas:{hits:0,errores:0,outs:0},outs:0};
r=sim(s,{tipo:"walk",bateador:"L. Mora",equipoBateador:"Tigres"});
assert.equal(r.estado.marcador.tigres,1,"La base por bolas con bases llenas fuerza una carrera");
assert.equal(r.estado.bases.first,"L. Mora");
assert.equal(r.estado.bases.second,"M. Soto");
assert.equal(r.estado.bases.third,"J. Paredes");

s={bases:{first:null,second:null,third:null},marcador:{tigres:0,rival:0},estadisticas:{hits:0,errores:0,outs:0},outs:0};
r=sim(s,{tipo:"error",bateador:"M. Soto",equipoBateador:"Tigres"});
assert.equal(r.hits,0,"Llegar por error no se contabiliza como hit");
assert.equal(r.errores,1);

s={bases:{first:"M. Soto",second:null,third:null},marcador:{tigres:0,rival:0},estadisticas:{hits:0,errores:0,outs:0},outs:0};
r=sim(s,{tipo:"out",bateador:"J. Paredes",equipoBateador:"Tigres",corredores:{first:"out"}});
assert.equal(r.estado.outs,2,"El out del bateador y el corredor se cuentan por separado");
console.log("Panel completo: alineación y simulación de corredores OK");
