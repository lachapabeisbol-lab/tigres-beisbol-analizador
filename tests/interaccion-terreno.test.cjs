const assert=require("node:assert/strict");
const fs=require("node:fs");
const s=fs.readFileSync("interaccion-terreno.js","utf8");
assert.match(s,/getScreenCTM\(\)\.inverse\(\)/);
assert.match(s,/recorridosCorredores/);
assert.match(s,/desde,hasta/);
assert.match(s,/tg-ball-point/);
console.log("Interacción táctil del terreno: comprobaciones estáticas correctas.");