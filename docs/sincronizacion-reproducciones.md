# Sincronización de reproducciones del Analizador — prueba aislada

## Rama
`publicacion-reproducciones-prueba` (no modifica main ni la base local existente).

## Flujo
1. El partido debe estar finalizado, no marcado como prueba, tener jugadas y marcador no empatado.
2. El DT pulsa **Validar y encolar reproducción** y confirma que revisó el partido.
3. Se crea un paquete v1 compatible con `receive-analizador-replay`; no incluye ajustesDT ni estadísticas individuales.
4. El paquete se guarda en IndexedDB independiente `tigres-replay-outbox-v1` / `queue`.
5. Con sesión administradora válida, se envía con Bearer token al receptor. La contraseña no se guarda.
6. Si no hay conexión, la sesión expiró o falla el servidor, el paquete queda pendiente. Se reintenta al recuperar conexión, volver a la aplicación o pulsar sincronizar.

## Protección
- No se modifica `tigres_beisbol_datos_v3` ni se borra ni reescribe ningún partido.
- No se transmiten partidos marcados `esPrueba === true`.
- El servidor comprueba usuario administrador activo, fecha y rival en el calendario, torneo y secuencia.
- El cliente usa únicamente la clave pública publishable; la service-role key permanece en el servidor.
- La publicación es una acción explícita del DT; no se publican automáticamente partidos solo por finalizarse.

## Límites de prueba
- El receptor requiere que el rival y la fecha coincidan con una única fila del calendario oficial.
- El torneo debe estar publicado para que la función pública de consulta muestre los paquetes.
- La cuenta administradora debe existir y estar activa.
- La prueba final requiere iniciar sesión y validar un partido real autorizado. No se crea un resultado ficticio para probar la publicación.


## Estado actual del torneo en Supabase
La consulta de control del 14 de diciembre de 2026 encontró el torneo `wilmer-chadi-2026-2027` en estado `draft`, con 67 encuentros programados y 0 paquetes de reproducción. La función pública de consulta filtra por torneos con estado `published`; por tanto, los paquetes enviados no aparecerán aún en la biblioteca pública de Torneos+ hasta que el torneo se publique mediante la decisión administrativa correspondiente. No se cambia el estado del torneo desde esta rama.


## Revisión de la fase — 15 de diciembre de 2026

### Validaciones estáticas realizadas
- Sintaxis JavaScript comprobada para `app.js`, `reproduccion-sync.js` y `service-worker.js` en la rama de prueba.
- Orden de carga: SDK de Supabase antes del módulo de sincronización.
- El módulo de sincronización y el SDK quedan incluidos en la estrategia de caché del service worker, para que el formulario/cola se pueda abrir sin conexión después de la primera instalación online.
- Se comprueba que el flujo exija partido finalizado, no marcado como prueba, con eventos y marcador no empatado; además solicita confirmación expresa del DT.
- La cola IndexedDB no modifica `tigres_beisbol_datos_v3`; el paquete omite ajustes del DT y estadísticas individuales.
- Reintentos previstos al recuperar conexión, al volver a la aplicación y mediante botón manual.

### Estado de integración real
Las Edge Functions `receive-analizador-replay` (ACTIVE, JWT obligatorio) y `list-published-game-replays` (ACTIVE, lectura pública filtrada) están activas. El receptor valida administrador activo, fecha/rival contra calendario oficial y secuencia de eventos. El listado público solo devuelve paquetes cuando el torneo tiene estado `published`.

La consulta del 15-12-2026 encuentra el torneo `wilmer-chadi-2026-2027` en estado `draft`, 67 encuentros programados y 0 paquetes. Los partidos de Tigres en el calendario siguen como `draft`. No se alteró el estado del torneo ni se fabricó un partido para probar una publicación. Por eso no se puede declarar aprobada la prueba extremo a extremo.

### Dictamen
- Fase de implementación del emisor/cola: aprobada en revisión estática.
- Fase de integración extremo a extremo: pendiente de publicación autorizada en un partido real coincidente con calendario y de verificar su descarga en Torneos+.
- Reproducción offline: estructura local y reproductor implementados; queda pendiente la prueba en navegador/Android con un paquete real descargado.
- No construir APK hasta superar esas pruebas.
