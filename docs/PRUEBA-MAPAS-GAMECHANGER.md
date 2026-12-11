# Prueba visual de partido — Tigres

Rama de prueba: `funcion-nueva-anotacion-prueba`.

Primera fase incorporada:
- Secuencia cronológica de eventos en el detalle del partido.
- Mapa ofensivo independiente para las direcciones de conexión registradas.
- Mapa defensivo independiente que solo coloca intervenciones cuando existe una posición defensiva explícita.
- Selección de posición defensiva en los paneles rápidos del Analizador y Narrador.
- Renderizador compartido `mapas-partido.js`, añadido a las cachés offline de ambas aplicaciones.
- Puente Android para guardar exportaciones JSON creadas en memoria desde WebView en Descargas.

Protección de datos:
- No se cambia el esquema ni se reemplaza `tigres_beisbol_datos_v3`.
- Los eventos existentes siguen siendo legibles; si no tienen posición defensiva, el mapa lo indica sin inventar una ubicación.
- No se modifica la rama `main`.

Pendiente de esta fase: instalación y prueba física en Android, además de ampliar la captura jugada por jugada y validar las equivalencias con la plantilla Excel y el documento de abreviaturas.