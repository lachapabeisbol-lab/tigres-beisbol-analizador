const fs=require("fs"),assert=require("assert");
const js=fs.readFileSync("panel-anotacion-juego-prueba.js","utf8");
const motor=fs.readFileSync("motor-anotacion-juego-prueba.js","utf8");
assert(motor.includes("posicionDefensiva"),"El motor debe guardar la posición defensiva");
const html=fs.readFileSync("index.html","utf8"),narrador=fs.readFileSync("narrador/index.html","utf8"),narradorApp=fs.readFileSync("narrador/app.js","utf8");
for(const token of ["Alineación inicial","Bateador actual","Confirmar el destino de cada corredor","Recorridos automáticos de corredores","Mapas del terreno","Exportar partido JSON","usaBD","tg-confirm-play","tg-undo","tg-sub-confirm","Registrar sustitución","tg-import-file","Identificar defensor","tg-rival-id-mode","tg-rival-fielder","tg-rival-fielder-name","tg-add-fielding","tg-action-role","fieldingActions","intervencionesDefensivas","fielderMode","tg-fielding-summary","Resumen de intervenciones defensivas"])assert(js.includes(token),"Falta componente: "+token);
assert(html.includes("panel-anotacion-juego-prueba.js")&&!narrador.includes("../panel-anotacion-juego-prueba.js")&&narrador.includes("../anotacion-iscore-analizador.js"),"Analizador conserva su panel de prueba y Narrador carga la nueva pantalla compartida");
assert(narradorApp.includes("anotacionJuegoPrueba"),"El Narrador debe incluir el estado del panel en la transferencia JSON");
assert(js.includes("tigres_panel_anotacion_nuevo_prueba_v1")&&js.includes("_narrador")&&js.includes("_analizador"),"Narrador y Analizador deben mantener borradores separados");
assert(!js.includes("tigres_beisbol_datos_v3"),"El panel no debe escribir la base estable");
console.log("Panel nuevo: estructura, integración doble y aislamiento de datos verificados.");

assert(js.includes("function editPlay"),"El historial debe permitir revisar y editar una jugada");
assert(js.includes("estadoInicial"),"El panel debe conservar el estado inicial para reconstrucción");
assert(js.includes("No se puede validar"),"La validación debe bloquear archivos sin datos reproducibles");
assert(js.includes("historialCorrecciones"),"Las correcciones del DT deben quedar registradas");

assert(js.includes("function rebuildFromActions"),"La validación debe reconstruir el partido completo");
assert(js.includes("archivoNarradorOriginal"),"La importación debe preservar una copia del archivo original del Narrador");

assert(js.includes("despuesDeJugada"),"Las sustituciones deben guardar su posición en la secuencia");
assert(js.includes("engine.replay"),"La revisión debe usar el motor cronológico para reproducir sustituciones");
assert(!js.includes('data-remove'),"El historial no debe presentar quitar como mecanismo de corrección");
assert(js.includes("Revisar / editar"),"El historial debe ofrecer revisión y edición de jugadas");

assert(js.includes("tigres-anotacion-prueba-v2"),"La exportación debe usar el formato de transferencia v2");
assert(js.includes("archivoNarradorOriginal"),"La transferencia debe preservar el archivo original del Narrador");
assert(js.includes("Tigres_vs_"),"El nombre exportado debe identificar Tigres frente al rival");
assert(js.includes("pad(now.getHours())"),"El nombre exportado debe incluir hora y minuto");

assert(motor.includes("tigres-narraciones-transferencia-v1")&&motor.includes("function readTransfer"),"El motor debe aceptar el paquete que exporta el Narrador");
assert(motor.includes("pack.archivoNarradorOriginal||data.archivoNarradorOriginal||pack"),"La copia original debe conservar el paquete completo recibido");
const sw=fs.readFileSync("service-worker.js","utf8"),narradorSW=fs.readFileSync("narrador/service-worker.js","utf8");
const cacheAnalizador=sw.match(/const CACHE_NAME\s*=\s*["\'](tigres-bc-v\d+)["\']/);\nassert(cacheAnalizador&&sw.includes("panel-anotacion-juego-prueba.js")&&sw.includes("motor-anotacion-juego-prueba.js"),"El Analizador debe precargar el panel y el motor de revisión en su caché offline versionada");
assert(narradorSW.includes("tigres-narrador-v65")&&narradorSW.includes("../anotacion-iscore-analizador.js")&&narradorSW.includes("../anotacion-iscore-analizador.css")&&narradorSW.includes("../motor-anotacion-juego-prueba.js"),"El Narrador debe precargar el motor de revisión en la caché offline nueva");

assert(js.includes("tg-original-json")&&js.includes("solo lectura"),"El DT debe poder consultar el original del Narrador sin modificarlo");

assert(narradorApp.includes("dos(ahora.getSeconds())"),"El Narrador debe incluir segundos para evitar nombres repetidos en la misma hora");
assert(js.includes("pad(now.getSeconds())"),"La exportación del panel debe incluir segundos en el nombre");

assert(js.includes("Quitar intervención"),"Las intervenciones no confirmadas deben indicar que se pueden quitar, no editar jugadas");
