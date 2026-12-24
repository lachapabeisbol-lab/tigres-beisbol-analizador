const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const context = { Date, Math, JSON, Object, Array, String, Number, Boolean, Error };
context.window = context;
context.globalThis = context;
vm.createContext(context);
for (const file of ["modelo-jugadas-iscore.js", "motor-anotacion-juego-prueba.js"]) {
  vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file });
}
const modelo = context.TigresModeloAnotacion;
const motor = context.TigresAnotacionJuegoPrueba;

test("cada jugada conserva partido, bateador, punto y recorridos tras exportar/importar JSON", () => {
  const event = modelo.crearEvento({
    id: "evt-ficticio-01",
    partidoId: "partido-ficticio-2026-12-16",
    secuencia: 1,
    bateador: { id: "jugador-01", nombre: "Bateador de Prueba", orden: 1 },
    resultado: "double",
    contacto: { tipo: "linea", calidad: "fuerte", punto: { x: 670, y: 220 }, direccion: "jardin derecho" },
    corredoresAntes: { first: "Corredor Dos", second: null, third: null },
    destinosCorredores: { first: "3B" },
    recorridos: [
      { nombre: "Corredor Dos", de: "1B", a: "3B" },
      { nombre: "Bateador de Prueba", de: "Home", a: "2B" }
    ]
  });
  assert.equal(modelo.validarEvento(event).ok, true);
  const exported = JSON.parse(JSON.stringify({
    formato: "tigres-anotacion-prueba-v2",
    partido: { id: event.partidoId, anotacionJuegoPrueba: {
      id: event.partidoId, partidoId: event.partidoId, inning: 1, mitad: "alta",
      jugadas: [{ id: event.id, partidoId: event.partidoId, bateador: event.bateador.nombre,
        puntoBatazo: event.contacto.punto, rutas: event.recorridos, eventoCanonico: event }]
    } }
  }));
  const imported = motor.readTransfer(exported, "partido-ficticio.json").state.jugadas[0];
  assert.equal(imported.partidoId, event.partidoId);
  assert.equal(imported.eventoCanonico.partidoId, event.partidoId);
  assert.equal(imported.bateador, "Bateador de Prueba");
  assert.deepEqual(JSON.parse(JSON.stringify(imported.puntoBatazo)), { x: 670, y: 220 });
  assert.deepEqual(JSON.parse(JSON.stringify(imported.rutas)), JSON.parse(JSON.stringify(event.recorridos)));
});

test("las cuatro variantes de alineación se validan con su estructura correcta", () => {
  const positions = {
    "9_con_L_al_turno": ["P","C","1B","2B","3B","SS","LF","CF","RF"],
    "9_sin_L_con_BD": ["BD","C","1B","2B","3B","SS","LF","CF","RF"],
    "10_con_L_y_BA": ["P","C","1B","2B","3B","SS","LF","CF","RF","BA"],
    "10_con_BA_y_BD": ["BD","C","1B","2B","3B","SS","LF","CF","RF","BA"]
  };
  for (const [variant, slots] of Object.entries(positions)) {
    const lineup = slots.map((posicion, i) => ({
      orden: i + 1, jugadorId: "jugador-" + (i + 1), nombre: "Jugador " + (i + 1), posicion
    }));
    assert.equal(modelo.validarAlineacion(lineup, variant).ok, true, variant);
  }
});

test("rechaza transferencias sin identificador de partido o sin bateador", () => {
  assert.throws(() => motor.readTransfer({ partido: { anotacionJuegoPrueba: { jugadas: [] } } }), /identificador del partido/);
  assert.throws(() => motor.readTransfer({ partido: { id: "partido-sin-bateador", anotacionJuegoPrueba: { id: "partido-sin-bateador", jugadas: [{ id: "jugada-sin-bateador", bateador: "", accion: {} }] } } }), /no conserva el bateador/);
});
