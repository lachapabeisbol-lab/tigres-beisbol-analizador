# Plan de trabajo — lanzamiento Torneo 2027

## Objetivo
Preparar las APK de Narrador, Analizador y Torneos+ By TIGRES para el comienzo del torneo de 2027. La interacción de anotación se rediseñará tomando iScore como referencia funcional y visual, adaptada a las reglas del torneo.

## Decisiones funcionales confirmadas
- La nueva pantalla será la que se abra desde el comando **ANOTACIÓN**.
- Se retiran los flujos anteriores de anotación rápida y los motores experimentales que dupliquen la captura. No se borran los datos históricos ni los partidos guardados.
- Narrador captura el partido; Analizador recibe, revisa, corrige y valida; Torneos+ muestra únicamente contenido autorizado.
- La puntuación MVP y sus ajustes existen exclusivamente en Analizador. Narrador y Torneos+ no deben mostrar ni calcular puntos MVP.
- La ubicación de la conexión y la calidad del contacto son datos distintos y ambos se registran en el mapa.
- La publicación nunca se ejecuta al crear una vista previa: requiere autorización explícita.

## Configuración de alineación
La pantalla inicial debe permitir elegir exactamente una de estas cuatro variantes:
1. 9 con el L al turno.
2. 9 sin L y con BD.
3. 10 con L y BA.
4. 10 con BA y BD.

L = lanzador; BD = bateador designado; BA = bateador adicional. El bateador emergente es una sustitución, no una variante de alineación. Deben poder asignarse orden, posición defensiva, lanzadores y banca, con cambios durante el juego.

## Pantalla de anotación compartida
- Marcador, entrada, mitad, outs, conteo y corredores.
- Bateador, lanzador y defensores implicados.
- Tipos de contacto: rodado, línea y elevado.
- Calidad: fuerte o suave.
- Punto exacto donde cayó o fue controlada la pelota y dirección.
- Resultado de la jugada, secuencia defensiva y avance de cada corredor.
- Registro cronológico editable, con atribución real al jugador y sin entradas genéricas como “Anotación rápida”.
- Los mapas se acumulan por jugador, partido y torneo; diferencian tipo de contacto y calidad.

## Responsabilidades por aplicación
### Narrador
Captura el juego y conserva los eventos completos. No calcula ni presenta puntuación MVP. Exporta un paquete identificable por rival, fecha y hora; debe funcionar sin conexión.

### Analizador
Importa el paquete, verifica que rival, alineación, jugadores y jugadas estén completos, permite correcciones del anotador y del DT, valida y actualiza estadísticas. Solo aquí se calcula MVP, con las reglas ya acordadas. No se transfieren estadísticas oficiales sin validación.

### Torneos+ By TIGRES
Recibe calendario, equipos, nóminas y resultados únicamente después de la vista previa y autorización. Puede presentar reproducción de partidos guardados, con soporte offline; no calcula MVP.

## Fases y criterios de aceptación
1. **Auditoría:** inventario de repositorios, APK de prueba, puntos de entrada, motores y almacenamiento. Identificar dependencias compartidas y datos que no deben tocarse.
2. **Diseño y modelo de eventos:** definir un formato versionado único para alineación, evento, ubicación del contacto, calidad, corredores, resultado y participantes.
3. **Interfaz de anotación:** construir la pantalla iScore-like en rama de prueba; una sola fuente de estado para Narrador y Analizador.
4. **Mapas y lógica de jugadas:** probar ubicaciones, trayectorias, corredores, secuencias defensivas y agregados.
5. **Intercambio y validación:** exportar/importar paquetes completos, detectar datos incompletos y permitir correcciones sin duplicados.
6. **Estadísticas y MVP:** verificar cálculos con partidos ficticios y mantener el motor MVP únicamente en Analizador.
7. **Torneos y reproducción:** vista previa separada de publicación, autorización explícita y reproducción online/offline.
8. **QA y lanzamiento:** pruebas Android, reinstalación/actualización, uso offline, exportación/restauración, rendimiento y guía de operación.

## Reglas de protección
- Trabajar primero en ramas de prueba; no modificar la rama estable ni publicar APK como versión final sin pruebas.
- No borrar ni migrar destructivamente partidos, estadísticas, nóminas, Excel original ni almacenamiento existente.
- Mantener la clave de datos estable `tigres_beisbol_datos_v3` intacta.
- No almacenar ni publicar números de identidad.
- Usar datos ficticios para pruebas de extremo a extremo.
- No habilitar publicación o transferencia oficial automática antes de la validación explícita del DT.

## Riesgos y dependencias
- La interacción de iScore es una referencia; las pantallas y reglas exactas deben verificarse contra los tutoriales disponibles antes de cerrar cada detalle.
- Las APK requieren empaquetado y pruebas en dispositivo Android; un cambio en GitHub Pages no equivale por sí solo a una APK instalada.
- La publicación y sincronización de Torneos+ dependen de configurar y probar el backend real; la documentación o migración SQL por sí solas no significan que exista un servicio activo.
- El lanzamiento de comienzos de 2027 exige reservar tiempo para pruebas con anotaciones reales y correcciones antes de distribuir la versión estable.
