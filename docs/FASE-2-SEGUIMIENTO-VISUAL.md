# Fase 2 — Seguimiento visual del partido

Rama: `funcion-nueva-anotacion-prueba`.

Incluye:
- Panel de situación en vivo: entrada, turno de bateo, outs, bolas y strikes.
- Diamante con ocupación visual de primera, segunda y tercera.
- Nombre de cada corredor en base.
- Estado del juego guardado en el partido y copia de esa situación en cada comparecencia y acción registrada.
- Prueba automatizada del módulo `marcador-en-vivo.js`.
- Caché offline y empaquetado local del módulo dentro del APK Analizador.

Reglas de seguridad:
- No se migra ni reemplaza la base local existente.
- Los partidos antiguos sin `estadoJuego` reciben valores iniciales solo al entrar a la nueva anotación; sus eventos previos no se reescriben.
- No se modifica la rama principal ni la versión estable.

Pendiente de validación física:
- Probar el flujo completo en Android.
- Confirmar visualización y persistencia sin conexión.
- Completar la selección de coordenadas exactas sobre el terreno y los avances automáticos de corredores tras cada jugada.
