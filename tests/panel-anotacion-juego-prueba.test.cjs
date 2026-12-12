const fs=require("fs"),assert=require("assert");
const js=fs.readFileSync("panel-anotacion-juego-prueba.js","utf8");
const html=fs.readFileSync("index.html","utf8"),narrador=fs.readFileSync("narrador/index.html","utf8");
for(const token of ["Alineación inicial","Bateador actual","Confirmar el destino de cada corredor","Recorridos automáticos de corredores","Mapas del terreno","Exportar partido JSON","usaBD","tg-confirm-play","tg-undo"])assert(js.includes(token),"Falta componente: "+token);
assert(html.includes("panel-anotacion-juego-prueba.js")&&narrador.includes("../panel-anotacion-juego-prueba.js"),"El panel debe cargarse en Analizador y Narrador");
assert(js.includes("tigres_panel_anotacion_nuevo_prueba_v1"),"El panel debe usar almacenamiento de prueba separado");
assert(!js.includes("tigres_beisbol_datos_v3"),"El panel no debe escribir la base estable");
console.log("Panel nuevo: estructura, integración doble y aislamiento de datos verificados.");
