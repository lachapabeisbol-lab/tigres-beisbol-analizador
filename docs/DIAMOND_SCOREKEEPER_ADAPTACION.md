# Auditoría de adaptación: Diamond Scorekeeper

Fecha de revisión: 2026-12-30

## Objetivo

Aprovechar ideas y patrones técnicos de Diamond Scorekeeper para terminar el Game Manager de Tigres, manteniendo nuestro proyecto como aplicación principal. Esta auditoría no autoriza copiar código del repositorio externo.

## Archivos revisados

- Diamond Scorekeeper: `js/engine.js` (1353 líneas; SHA `2bf929a213f9c3a4e0ef1b458bd870f2f533235c`).
- Diamond Scorekeeper: `README.md` (SHA `4200b583f1ff8ea2a1972d1ad20bd806d031823a`).
- Tigres: `anotacion-iscore-analizador.js` (SHA `7ad4187e72294c116d1e671345048282acabd670`).
- Tigres: `motor-anotacion-compartido.js` (SHA `ef146cf86b182fd58e96b2d206e850df0ac331cd`).
- Tigres: `game-manager.js` (SHA `fb5b403d5247a796fe64169890fab17c0c516546`).

## Hallazgos confirmados

### Diamond Scorekeeper

- El motor JavaScript utiliza un modelo de eventos: conserva `events` y `redoStack`, y reconstruye el estado mediante `deriveGameState(game)`.
- Expone funciones para crear un juego, localizar jugadores, derivar el estado, calcular reglas de lanzamientos, descanso y formato de entradas lanzadas.
- El README describe tres modalidades de anotación en vivo: pitch-by-pitch, quick at-bat y scoreboard.
- El README describe persistencia local/offline y una aplicación Android nativa con Kotlin, Compose y Room. Estas afirmaciones describen el proyecto externo y no se han validado como parte de nuestra app.

### Proyecto Tigres

- `game-manager.js` administra creación y selección de partidos, variantes de alineación y validación de alineaciones antes de entrar a anotar.
- `anotacion-iscore-analizador.js` mantiene estado por partido: entrada, outs, conteo, bases, marcador, line score, jugadas, undo, acciones defensivas y transiciones de entrada; utiliza una clave de almacenamiento separada por rol y partido.
- `motor-anotacion-compartido.js` interpreta narraciones, traduce códigos de jugada y valida/fusiona paquetes de transferencia de Narrador usando identificadores de narración.
- La integración actual de Tigres tiene reglas y flujo de validación del DT que no deben sustituirse por las reglas genéricas del proyecto externo.

## Matriz de decisión

| Área | Decisión | Motivo / condición |
|---|---|---|
| Modelo de eventos y reconstrucción de estado | Adaptar el patrón, con implementación propia | Puede fortalecer consistencia y auditoría de jugadas; primero mapear los eventos actuales de Tigres. |
| Undo/redo | Adaptar el patrón, con pruebas propias | Debe respetar correcciones y validaciones del DT y no borrar el historial del partido. |
| Movimiento de corredores | Mantener el modelo Tigres y comparar reglas | No importar reglas genéricas que contradigan el torneo. |
| Tres modos de anotación | Evaluar como referencia de UX | No reemplazar la pantalla ni los controles definidos para Tigres. |
| Estadísticas | Mantener cálculos Tigres; comparar fórmulas | Las reglas locales y los criterios de innings/PCL/WHIP deben prevalecer. |
| Persistencia | Mantener almacenamiento por partido/rol | No migrar ni reescribir datos guardados durante esta fase. |
| Android nativo/Room | No integrar ahora | No es requisito para terminar el Game Manager actual y ampliaría el alcance. |
| Código fuente externo | No copiar mientras no exista autorización/licencia clara | La revisión del repositorio no identificó una licencia declarada. |

## Riesgos y salvaguardas

1. No tocar la rama `main`, las nóminas reales ni los partidos guardados.
2. No cambiar claves ni formato de almacenamiento en esta fase.
3. No incorporar directamente código de Diamond Scorekeeper sin permiso o licencia aplicable.
4. Toda adaptación debe mantener compatibilidad con el flujo Analizador ↔ Narrador y la validación del DT.
5. No declarar aprobada la pantalla o el APK sin capturas y pruebas reproducibles.

## Siguiente trabajo técnico

1. Inventariar los tipos de jugada/evento que produce actualmente Tigres y sus transiciones.
2. Comparar cada tipo con las acciones del motor externo, sin copiar su implementación.
3. Definir un adaptador interno que traduzca eventos Tigres al historial reversible, manteniendo IDs estables.
4. Probar primero con datos sintéticos aislados: registrar, deshacer, rehacer, validar y recargar.
5. Sólo después considerar una integración en la rama de trabajo y ejecutar las pruebas Android.

## Estado de autorización

La solicitud pública de autorización está en https://github.com/geisty3-design/diamond-scorekeeper/issues/1. En la última comprobación no había comentarios; por tanto, no existe autorización expresa confirmada.
