const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

vm.runInThisContext(fs.readFileSync("motor-anotacion-compartido.js", "utf8"));
const motor = globalThis.TigresAnotacion;
assert.ok(motor, "El motor compartido debe inicializarse");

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
assert.equal(motor.interpretarJugada("LS-9").tipo, "single");
assert.equal(motor.interpretarJugada("Al bate Eduardo Rodríguez conecta una línea suave al jardín derecho", [{nombre:"Eduardo Rodríguez"}]).jugadorNombre, "Eduardo Rodríguez");
assert.equal(motor.codigoEvento("ofensiva", "walk").codigo, "BB");
assert.equal(motor.codigoEvento("ofensiva", "run_scored").codigo, "R");
assert.equal(motor.codigoEvento("ofensiva", "advance_authorized").codigo, "APK");
assert.equal(motor.codigoEvento("defensa", "assist").codigo, "A");
assert.equal(motor.codigoEvento("pitcheo", "pitch_strikeout").codigo, "K");
assert.equal(motor.eventoDesdeCodigo("ofensiva", "2B").tipo, "double");
assert.equal(Object.hasOwn(motor.diccionario.ofensiva.H, "mvp"), false, "El motor compartido no debe incluir puntos MVP.");

console.log("OK: LS-9, RD-6, FD-8/FF y reconocimiento natural de batazos.");
