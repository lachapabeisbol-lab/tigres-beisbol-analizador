const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const source = fs.readFileSync("anotacion-iscore-analizador.js", "utf8");
const values = new Map();
const storage = {
  get length() { return values.size; },
  key(index) { return [...values.keys()][index] ?? null; },
  getItem(key) { return values.has(key) ? values.get(key) : null; },
  setItem(key, value) {
    if (storage.failWrites) throw new Error("quota");
    if (storage.failOnWrite !== null) {
      if (storage.failOnWrite === 0) {
        storage.failOnWrite = null; // fallo único: permite que el rollback posterior escriba
        throw new Error("quota");
      }
      storage.failOnWrite--;
    }
    values.set(String(key), String(value));
  },
  removeItem(key) { values.delete(key); },
  failWrites: false,
  failOnWrite: null
};
function loadModule() {
  const window = {};
  vm.runInNewContext(source, { window, localStorage: storage, JSON, Date, Math });
  return window.TigresAnotacionIScoreAnalizador;
}
const api = loadModule();
const gameId = "game-recovery-001";
const state = {
  id: gameId, partidoId: gameId, rival: "Varona", fecha: "2026-12-19",
  marcador: { Tigres: 3, Rival: 2 }, bases: { first: "Jugador 1", second: null, third: "Jugador 3" },
  jugadas: [{
    id: "play-1", bateador: "Jugador 1", resultado: "single",
    puntoBatazo: { x: 670, y: 220 }, contacto: { tipo: "linea", calidad: "fuerte" },
    corredoresAntes: { first: null, second: "Jugador 3" },
    destinosCorredores: { second: "home", first: "third" },
    recorridos: [{ corredorId: "J3", desde: "2B", hasta: "home", ruta: [{ x: 2, y: 2 }, { x: 8, y: 9 }] }],
    eventoCanonico: { partidoId: gameId, bateador: { id: "J1", nombre: "Jugador 1" } }
  }],
  undo: [], substitutions: [], inning: 5, mitad: "baja", outs: 1,
  conteo: { b: 2, s: 1 }, activePlayers: [{ id: "J1", name: "Jugador 1" }]
};
const key = "tigres_iscore_analizador_prueba_v1_analizador_" + gameId;
assert.equal(api.testHooks.persistState(storage, key, state), true);
const exported = api.exportAll();
assert.deepEqual(JSON.parse(JSON.stringify(exported[key])), state,
  "El respaldo debe contener cada campo de la anotación completa");

// Simula cierre de la app: se crea otra instancia y se recupera desde el mismo almacenamiento.
const afterRestart = loadModule();
assert.deepEqual(JSON.parse(JSON.stringify(afterRestart.exportForGame(gameId))), state,
  "Cerrar y reabrir debe recuperar marcador, corredores, trayectorias y punto de contacto");

// Simula restauración en un almacenamiento limpio a partir del respaldo exportado.
values.clear();
const restored = loadModule();
assert.equal(restored.validateAll(exported), true);
assert.equal(restored.importAll(exported), true);
assert.deepEqual(JSON.parse(JSON.stringify(restored.exportForGame(gameId))), state,
  "Importar respaldo debe reconstruir exactamente la anotación original");

// La importación rechaza estados cruzados y claves ajenas sin tocar los datos.
assert.equal(restored.importForGame("otro-partido", state), false);
assert.equal(restored.importForGame(gameId, state, "narrador"), true,
  "Narrador debe restaurar el estado bajo su propio namespace y conservar el ID");
const narradorKey = "tigres_iscore_analizador_prueba_v1_narrador_" + gameId;
assert.equal(JSON.stringify(JSON.parse(values.get(narradorKey))), JSON.stringify(state),
  "El estado importado por Narrador debe conservar todas las jugadas y trayectorias");
// Simula cerrar y volver a abrir Narrador: mount() usa este mismo cargador y namespace.
const reopenedNarrador = loadModule();
const reopenedState = reopenedNarrador.testHooks.loadStoredState(
  { id: gameId }, values.get(narradorKey)
);
assert.equal(JSON.stringify(reopenedState), JSON.stringify(state),
  "La primera reapertura debe recuperar el estado guardado");
// Reimporta el mismo paquete en la instancia ya reabierta y vuelve a cargar desde storage.
assert.equal(reopenedNarrador.importForGame(gameId, state, "narrador"), true,
  "Narrador debe aceptar la reimportación del mismo paquete");
const afterReimportNarrador = loadModule();
const reimportedState = afterReimportNarrador.testHooks.loadStoredState(
  { id: gameId }, values.get(narradorKey)
);
assert.equal(JSON.stringify(reimportedState), JSON.stringify(state),
  "Al reabrir Narrador, mount debe recuperar la anotación iScore del mismo partido");
assert.equal(reimportedState.marcador.Tigres, 3, "El marcador debe conservarse al reabrir Narrador");
assert.equal(reimportedState.jugadas.length, 1, "La jugada debe aparecer una sola vez tras reimportar");
assert.equal(reimportedState.jugadas[0].bateador, "Jugador 1", "Debe conservarse el bateador real");
assert.equal(JSON.stringify(reimportedState.jugadas[0].contacto), JSON.stringify(state.jugadas[0].contacto),
  "Debe conservarse tipo y calidad de contacto");
assert.equal(JSON.stringify(reimportedState.jugadas[0].puntoBatazo), JSON.stringify({ x: 670, y: 220 }),
  "Debe conservarse el punto de contacto");
assert.equal(JSON.stringify(reimportedState.jugadas[0].recorridos), JSON.stringify(state.jugadas[0].recorridos),
  "Deben conservarse las trayectorias de los corredores");
assert.equal(restored.importForGame(gameId, { ...state, partidoId: "otro-partido" }, "narrador"), false,
  "Narrador debe rechazar anotaciones con un ID distinto");
assert.equal(restored.validateAll({ "tigres_beisbol_datos_v3": state }), false);

// Un fallo en la segunda escritura debe revertir la primera y conservar ambos namespaces.
const beforeFailure = JSON.parse(JSON.stringify(restored.exportAll()));
const rollbackSnapshot = { [key]: state, [narradorKey]: state };
storage.failOnWrite = 1; // primera escritura correcta; segunda falla una sola vez
assert.equal(restored.importAll(rollbackSnapshot), false,
  "La restauración debe informar del fallo de almacenamiento");
assert.equal(JSON.stringify(restored.exportAll()), JSON.stringify(beforeFailure),
  "El rollback debe devolver todas las claves al estado previo, sin escrituras parciales");

console.log("OK recuperación iScore: persistencia tras reinicio, exportación/restauración completa, identidad del partido y rollback ante fallo de almacenamiento.");
