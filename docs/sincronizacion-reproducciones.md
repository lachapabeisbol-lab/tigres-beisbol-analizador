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
