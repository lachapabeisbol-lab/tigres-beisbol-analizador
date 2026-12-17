const fs=require("fs"),assert=require("assert");
const html=fs.readFileSync("narrador/index.html","utf8");
const app=fs.readFileSync("narrador/app.js","utf8");
const sw=fs.readFileSync("narrador/service-worker.js","utf8");
const workflow=fs.readFileSync(".github/workflows/android-apks.yml","utf8");
assert.match(html,/anotacion-iscore-analizador\.css/,"Narrador debe cargar los estilos de la nueva pantalla.");
assert.match(html,/anotacion-iscore-analizador\.js/,"Narrador debe cargar el módulo iScore compartido.");
assert.doesNotMatch(html,/panel-anotacion-juego-prueba\.js/,"No debe montar el panel anterior en paralelo.");
assert.match(app,/TigresAnotacionIScoreAnalizador\?\.mount/,"La ficha del partido debe montar la pantalla iScore.");
assert.match(app,/TigresAnotacionIScoreAnalizador\?\.read/,"La exportación JSON debe incluir el estado del nuevo panel.");
assert.match(sw,/anotacion-iscore-analizador\.js/,"La pantalla debe estar en caché offline.");
assert.match(sw,/anotacion-iscore-analizador\.css/,"Los estilos deben estar en caché offline.");
assert.match(workflow,/cp styles\.css panel-anotacion-juego-prueba\.css panel-anotacion-juego-prueba\.js anotacion-iscore-analizador\.js anotacion-iscore-analizador\.css/,"El APK Narrador debe empaquetar el módulo y sus estilos.");
console.log("OK: nueva pantalla iScore integrada en Narrador web, offline y APK.");

assert.match(app,/role:\"narrador\"/,"El Narrador debe abrir el mismo módulo en modo independiente.");
assert.match(html,/id=\"panelAnotacionNuevoNarrador\"/,"La pantalla común debe estar presente en la aplicación Narrador.");
assert.match(workflow,/cp styles\.css panel-anotacion-juego-prueba\.css panel-anotacion-juego-prueba\.js anotacion-iscore-analizador\.js anotacion-iscore-analizador\.css/,"El APK Narrador debe empaquetar la pantalla común.");
