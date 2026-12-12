const fs=require("fs"),assert=require("assert");
const js=fs.readFileSync("panel-anotacion-juego-prueba.js","utf8");
const html=fs.readFileSync("index.html","utf8"),narrador=fs.readFileSync("narrador/index.html","utf8"),narradorApp=fs.readFileSync("narrador/app.js","utf8");
for(const token of ["Alineación inicial","Bateador actual","Confirmar el destino de cada corredor","Recorridos automáticos de corredores","Mapas del terreno","Exportar partido JSON","usaBD","tg-confirm-play","tg-undo","tg-sub-confirm","Registrar sustitución","tg-import-file","Identificar defensor","tg-rival-id-mode","tg-rival-fielder","tg-rival-fielder-name","tg-add-fielding","tg-action-role","fieldingActions","intervencionesDefensivas","fielderMode","tg-fielding-summary","Resumen de intervenciones defensivas","posicionDefensiva"])assert(js.includes(token),"Falta componente: "+token);
assert(html.includes("panel-anotacion-juego-prueba.js")&&narrador.includes("../panel-anotacion-juego-prueba.js"),"El panel debe cargarse en Analizador y Narrador");
assert(narradorApp.includes("anotacionJuegoPrueba"),"El Narrador debe incluir el estado del panel en la transferencia JSON");
assert(js.includes("tigres_panel_anotacion_nuevo_prueba_v1")&&js.includes("_narrador")&&js.includes("_analizador"),"Narrador y Analizador deben mantener borradores separados");
assert(!js.includes("tigres_beisbol_datos_v3"),"El panel no debe escribir la base estable");
console.log("Panel nuevo: estructura, integración doble y aislamiento de datos verificados.");
