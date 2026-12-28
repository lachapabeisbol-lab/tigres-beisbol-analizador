const fs=require("fs"),assert=require("assert");
const app=fs.readFileSync("app.js","utf8"),html=fs.readFileSync("index.html","utf8"),screen=fs.readFileSync("anotacion-iscore-analizador.js","utf8"),css=fs.readFileSync("anotacion-iscore-analizador.css","utf8");
assert.match(app,/function mostrarAnotacion\(c,partidoId(?:,[^)]*)?\)[\s\S]*TigresAnotacionIScoreAnalizador\.mount/,"La pantalla nueva debe estar conectada al módulo Anotación.");
assert.match(html,/anotacion-iscore-analizador\.css/,"Falta cargar los estilos iScore.");
assert.match(html,/anotacion-iscore-analizador\.js/,"Falta cargar el módulo iScore.");
for(const id of ["ia-home","ia-away","ia-inning","ia-outs","ia-count","ia-first","ia-second","ia-third","ia-actions","ia-field","ia-undo","ia-export"])assert(screen.includes(id),"Falta control iScore: "+id);
assert.match(screen,/TigresAnotacionJuegoPrueba\.resolve/,"Las jugadas deben pasar por el motor compartido.");
assert.match(screen,/TigresAnotacionJuegoPrueba\.undo/,"Deshacer debe restaurar el estado con el motor.");
assert.match(screen,/COPIA DE PRUEBA/,"Debe advertir que no son estadísticas oficiales.");
assert.match(screen,/persistState\(localStorage,storeKey,state\)/,"La copia de prueba debe usar persistencia aislada y comprobable.");
assert(css.length>500,"Faltan estilos responsivos de la pantalla.");
assert.match(screen,/ia-sub-add/,"Falta el control de sustituciones.");
assert.match(screen,/state.substitutions.push/,"Las sustituciones deben quedar en la secuencia.");
assert.match(screen,/ia-steal-base/,"Falta elegir el corredor para robo o cogido robando.");
assert.match(screen,/ia-fielder-position/,"Falta registrar la posición defensiva.");
assert.match(screen,/j.validado/,"Cada jugada debe conservar el estado de validación DT.");
assert.match(screen,/ya está validada y no puede borrarse/,"No debe permitirse deshacer una jugada oficial.");
assert.match(app,/confirmarJugadaIScore\(partido, registro, sustituciones/,"La aprobación debe conectar con el Analizador.");
console.log("OK: pantalla iScore del Analizador conectada y aislada de estadísticas oficiales.");

assert.match(app,/const roster=jugadoresTigres\(\)/,"iScore debe recibir la nómina completa de Tigres para poder seleccionar lanzadores que no batean.");
assert.doesNotMatch(app,/const ids=Array\.isArray\(p\.participantesTigres\)[\s\S]{0,250}const roster=ids\.map/,"La lista de participantes no debe filtrar el roster usado por el selector de lanzadores.");


assert.match(screen,/data-tab="PITCH"[\s\S]*data-tab="HIT"[\s\S]*data-tab="EXTRA"/,"Las tres pestañas deben estar disponibles en la misma pantalla.");
assert.match(screen,/batterSelect\.value=previousBatter/,"El bateador seleccionado debe conservarse al refrescar la pantalla.");
assert.match(screen,/ia-batter.*onchange/,"Cambiar el bateador debe actualizar el estado.");
assert.match(screen,/x\.setAttribute\("aria-pressed"/,"Las pestañas deben exponer cuál está activa.");
assert.match(screen,/state\.paused/,"La pausa debe impedir registrar lanzamientos y jugadas.");
assert.match(screen,/state\.jugadas\.slice\(\)\.reverse\(\)/,"El historial debe mostrar las jugadas en orden cronológico inverso.");
assert.match(screen,/TigresAnotacionJuegoPrueba\.resolve\(state,play\)/,"Cada acción debe pasar por el motor común.");
assert.match(screen,/<div class="ia-diamond"[^>]*>[\s\S]*?<svg id="ia-field" class="ia-field-map"/,"El mapa del terreno debe estar integrado en el mismo diamante.");
assert.match(screen,/<div class="ia-contact-tools">[\s\S]*?id="ia-contact"/,"Contacto debe estar dentro del diamante.");
assert.match(screen,/<div class="ia-contact-tools">[\s\S]*?id="ia-hardness"/,"Fuerza debe estar dentro del diamante.");
assert.match(screen,/\$\("#ia-contact",c\)\.onchange/,"El tipo de contacto debe guardarse al cambiarlo.");
assert.match(screen,/\$\("#ia-hardness",c\)\.onchange/,"La fuerza del batazo debe guardarse al cambiarla.");
assert.match(screen,/state\.puntoBatazo=null;state\.contactType="linea";state\.hardness=""/,"Los datos de ubicación deben limpiarse para el siguiente turno después de quedar incluidos en la jugada.");
assert.match(screen,/j\.accion\?\.contactType[\s\S]*j\.puntoBatazo/,"El historial debe recuperar contacto, fuerza y punto desde el registro del bateador.");



assert.match(screen,/mitad:"alta"/,"El partido debe comenzar con el visitante bateando en la parte alta.");
assert.match(screen,/firstBattingTeam:visitanteEsTigres\?"Tigres":"Rival"/,"El equipo visitante debe iniciar al bate, tanto si es Tigres como si es el rival.");

assert.match(screen,/lineupFor=team/,"La pantalla debe resolver la alineación del equipo que batea.");
assert.match(screen,/p\.alineaciones\?\./,"La pantalla debe recibir ambas alineaciones del Game Manager.");
assert.match(screen,/options\.role/,"La pantalla compartida debe admitir roles de Narrador y Analizador.");
assert.match(screen,/data-admin-only/,"Los controles del DT deben poder ocultarse en Narrador.");

assert.match(screen,/firstBattingTeam/,"El motor debe conservar qué equipo batea primero.");
assert.match(screen,/tigresNames\.map/,"El lanzador de Tigres debe salir de la nómina de Tigres.");
assert.match(screen,/const pitcherRoster=fieldingSide==="Tigres"&&tigresNames\.length\?tigresNames:fieldingRoster/,"El selector de lanzador debe consultar la nómina completa de Tigres, aunque el jugador no esté en la alineación.");
assert.match(screen,/pitcherRoster\.map/,"El selector debe mostrar todos los jugadores disponibles de la nómina del equipo que defiende.");
assert.match(screen,/GUARDAR COPIA LOCAL/,"El Narrador no debe presentar la copia local como exportación final.");

assert.match(screen,/options\.storageNamespace/,"Cada app debe tener su espacio local independiente.");
assert.match(screen,/role!==\"analizador\"/,"Narrador y Torneos+ no deben mostrar validación administrativa.");
assert.match(screen,/firstBattingTeam/,"El equipo visitante debe iniciar al bate y alternar correctamente.");
assert.match(screen,/advanceHalf\(state\)/,"El control END INNING debe avanzar a la siguiente mitad de entrada.");
assert.match(screen,/Puedes seguir anotando/,"La interfaz debe confirmar que se puede continuar anotando tras avanzar.");

const ids=[...screen.matchAll(/\bid=["']([^"']+)["']/g)].map(x=>x[1]);
assert.equal(new Set(ids).size,ids.length,"La pantalla no debe repetir identificadores HTML.");
assert.match(screen,/ia-meta-inning/,"La línea de metadatos debe tener identificadores propios.");
assert.match(screen,/ia-meta-count/,"El conteo resumido debe tener identificador propio.");
assert.match(screen,/ia-meta-outs/,"Los outs resumidos deben tener identificador propio.");
assert.match(screen,/ia-meta-half/,"La mitad de entrada resumida debe tener identificador propio.");

assert.match(screen,/id="ia-finalize-game"/,"Ambos roles deben mostrar un botón visible para finalizar el partido.");
assert.match(screen,/function finalizeGame\(\)/,"La finalización debe centralizarse en una sola función compartida.");
assert.match(screen,/root\.TigresAnotacionJuegoPrueba\.endGame\(state\)/,"Finalizar debe invocar el motor y no solo cambiar el texto de la interfaz.");
assert.match(screen,/else if\(k==="endgame"\)\{finalizeGame\(\);\}/,"El acceso END GAME de EXTRA debe usar el mismo flujo de finalización.");
assert.match(screen,/finish\.disabled=true;finish\.textContent="PARTIDO FINALIZADO"/,"El botón visible debe quedar bloqueado al finalizar.");
assert.match(screen,/batterOrderByTeam/,"El orden al bate debe conservar el siguiente bateador por equipo entre entradas.");
assert.match(screen,/state\.batterOrderByTeam\[battingTeam\]=nextIndex/,"Al registrar el último OUT debe conservarse el bateador que estaba on deck para la próxima entrada del mismo equipo.");
assert.match(screen,/if\(state\.gameEnded\)actionPanel\.querySelectorAll\("button"\)\.forEach\(button=>button\.disabled=true\)/,"Tras END GAME deben quedar bloqueadas las acciones de anotación.");
assert.match(screen,/c\.querySelectorAll\("#ia-batter/,"Tras END GAME deben bloquearse también los selectores y controles de estado.");

// [android-e2e] Activar compilación y recorrido Android de la versión con bloqueo de END GAME.

// [android-e2e] Ejecutar la validación Android con el botón FINALIZAR PARTIDO en ambos roles.

assert.match(css,/\.ia-contact-tools\{[\s\S]*?pointer-events:none/,"Los controles de ubicación no deben interceptar los toques sobre las bases.");
assert.match(css,/\.ia-contact-tools select\{[\s\S]*?pointer-events:auto/,"Los selectores de contacto y fuerza deben seguir siendo táctiles.");
assert.match(css,/\.ia-diamond>button\[data-base\]\{z-index:8/,"Las bases deben quedar por encima del panel de controles.");
assert.match(screen,/\$\("#ia-dot",c\)\.setAttribute\("cx",160\)/,"El marcador visual debe volver a su posición inicial al limpiar la ubicación.");

assert.match(css,/\.ia-score \.ia-brandbar\{[\s\S]*?min-height:clamp\(230px,29vw,310px\)/,"En pantallas Android anchas el encabezado debe recuperar la escala de la referencia.");
assert.match(css,/\.ia-score \.ia-brand-center\{[\s\S]*?width:clamp\(190px,27vw,285px\)/,"El emblema central debe escalarse para la captura vertical de referencia.");
assert.match(css,/\.ia-score \.ia-diamond\{height:clamp\(560px,68vw,710px\)\}/,"El terreno debe ocupar el alto previsto en pantallas Android anchas.");

console.log("OK: escala visual Android, controles táctiles del diamante y marcador reiniciado.");


// La vista de anotación debe usar escala móvil hasta 759 px y ocultar el menú principal
// mientras está activa, para que el terreno y los controles tengan espacio útil.
assert.match(css,/@media\(max-width:759px\)[\s\S]*?\.ia-score \.ia-diamond\{height:clamp\(400px,112vw,540px\)\}/,"La pantalla Android debe mantener un diamante proporcionado en teléfonos grandes.");
assert.match(css,/body:has\(#contenido \.ia-score\) \.modules\{display:none!important\}/,"El menú principal no debe quedar encima de la pantalla de anotación.");
assert.match(css,/@media\(min-width:760px\)/,"La escala de tablet debe comenzar fuera del ancho de los teléfonos Android.");


// La pizarra y Contacto/Fuerza deben formar una sola columna lateral: no pueden
// compartir la misma celda del grid porque eso provoca solapamiento en Android.
assert.match(screen,/<div class="ia-side-panel">[\\s\\S]*?<section class="ia-scoreboard">[\\s\\S]*?<div class="ia-contact-tools">[\\s\\S]*?<\\/div><\\/div>/,"La pizarra y el panel de contacto deben quedar agrupados en la columna lateral.");
assert.match(css,/\.ia-score>\.ia-side-panel\{[\\s\\S]*?display:flex!important;flex-direction:column!important/,"La columna lateral debe apilar la pizarra y los controles verticalmente.");
assert.match(css,/\.ia-side-panel>\.ia-scoreboard[\\s\\S]*?\.ia-inning-line\{[\\s\\S]*?display:flex!important/,"La entrada debe permanecer visible dentro de la pizarra Android.");
assert.match(css,/\.ia-side-panel>\.ia-contact-tools\{[\\s\\S]*?pointer-events:auto!important/,"El panel de contacto debe aceptar interacción táctil.");
assert.match(css,/\.ia-side-panel>\.ia-contact-tools label\{[\\s\\S]*?pointer-events:auto!important/,"Las etiquetas del panel no deben bloquear los selectores.");
console.log("OK: pizarra y panel lateral sin solapamiento; entrada visible y controles táctiles habilitados.");
