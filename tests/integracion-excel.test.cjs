const assert=require("node:assert/strict");
require("../integracion-excel.js");
const x=globalThis.TigresExcel;
assert.ok(x);
assert.equal(x.resolverCodigo("H").seccion,"ofensiva");
assert.equal(x.resolverCodigo("PO").campo,"O");
assert.equal(x.resolverCodigo("K (SO)").campo,"K");
assert.equal(x.resolverBatazo("LS-9").color,"#79d8ff");
assert.equal(x.resolverBatazo("FD-8").nombre,"Fly duro");
assert.equal(x.posiciones["6"],"Campocorto");
console.log("Integración de los dos Excel: correspondencias correctas.");

assert.equal(x.resolverCodigo("2B","ofensiva").campo,"2B");
assert.equal(x.resolverCodigo("A","defensa").campo,"A");
assert.equal(x.resolverCodigo("K","pitcheo").campo,"K");
