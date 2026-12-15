# Sincronización del calendario y las nóminas con Torneos+

## Flujo de publicación

1. El administrador revisa el calendario y las nóminas en el Analizador.
2. Desde **Equipos** o **Calendario del torneo**, pulsa **PUBLICAR CALENDARIO Y NÓMINAS EN TORNEOS+**.
3. El Analizador prepara una copia de consulta y solicita confirmación expresa.
4. El paquete se guarda primero en una cola local IndexedDB. Si no hay conexión, se conserva y se reintenta al recuperar Internet.
5. El receptor de Supabase valida la cuenta administradora y la estructura, y publica una única versión vigente del catálogo.
6. Torneos+ consulta la nueva versión automáticamente mientras está abierto y la guarda localmente para consultas posteriores sin conexión.

## Datos incluidos

- Equipos de los grupos A y B.
- Nóminas: nombre del jugador y, cuando existan en la nómina de Tigres, número y posición.
- Calendario: fecha, grupo, equipos, hora, estado y marcador cuando esté finalizado; también eventos y descansos.

No se envían números de identidad, estadísticas individuales, ajustes de MVP ni datos de anotación de partidos.

## Protección de datos

- La fuente local del Analizador sigue siendo `tigres_beisbol_datos_v3`.
- La sincronización lee los datos; no reemplaza ni borra la base local.
- El receptor requiere sesión y perfil de administrador activo.
- Las lecturas públicas solo ven la última publicación marcada como publicada.
- La cola offline usa una base IndexedDB independiente.
- La versión de catálogo más antigua que la ya recibida se rechaza.

## Prueba pendiente

La función y la tabla están preparadas. Falta una publicación real autorizada desde el Analizador para comprobar de extremo a extremo el envío, la visualización en Torneos+ y la copia offline. No se ha creado ni publicado un catálogo de prueba.
