// Verifica que la interfaz nueva sea la entrada principal en ambas APK.
const fs = require("fs");
const assert = require("assert");
const app = fs.readFileSync("app.js", "utf8");
const panel = fs.readFileSync("panel-anotacion-juego-prueba.js", "utf8");
const narrador = fs.readFileSync("narrador/index.html", "utf8");
const workflow = fs.readFileSync(".github/workflows/android-apks.yml", "utf8");

assert(app.includes('id="panelAnotacionNuevoAnalizador"'), "Analizador debe crear el contenedor del panel nuevo");
assert(app.includes('TigresPanelAnotacionNuevo?.mount'), "Analizador debe montar el panel nuevo al abrir Anotación");
assert(panel.includes('"panelAnotacionNuevoAnalizador","panelAnotacionNuevoNarrador"'), "El auto-montaje debe reconocer ambos contenedores principales");
assert(narrador.includes('id="panelAnotacionNuevoNarrador"'), "Narrador debe mostrar el panel nuevo");
assert(narrador.includes('<details class="panel legacy-anotacion" id="panelRapido">'), "El panel anterior debe quedar plegado como respaldo");
assert(narrador.indexOf('id="panelAnotacionNuevoNarrador"') < narrador.indexOf('id="panelRapido"'), "El panel nuevo debe aparecer antes que el respaldo");
assert(workflow.includes("cp index.html app.js styles.css") && workflow.includes("panel-anotacion-juego-prueba.js"), "La APK Analizador debe empaquetar los archivos del panel");
assert(workflow.includes("cp styles.css panel-anotacion-juego-prueba.css panel-anotacion-juego-prueba.js"), "La APK Narrador debe empaquetar los archivos del panel");
console.log("Montaje UI iScore: 8 comprobaciones correctas.");
