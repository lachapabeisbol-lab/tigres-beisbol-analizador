# Recorrido de prueba Android — instaladores PRUEBA

Rama: `funcion-nueva-anotacion-prueba`.

## Qué comprueba la automatización
- Los sabores Analizador y Narrador se compilan por separado.
- Ambos conservan identificadores de aplicación de prueba y no sustituyen instalaciones estables.
- Los puntos de entrada se cargan desde los recursos locales incluidos en cada APK.
- El WebView permite JavaScript, almacenamiento local, selección de JSON y guardado de archivos.
- Los recursos JavaScript locales referenciados por las dos páginas existen en el repositorio.
- Los instaladores se publican como artefactos de revisión, no como versión estable.

## Recorrido manual en Android (pendiente de realizar en dispositivo)
1. Instalar **Tigres Analizador Prueba** y **Tigres Narrador PRUEBA**. Confirmar que aparecen como aplicaciones separadas.
2. Abrir el Narrador, crear un partido de prueba Tigres vs. rival y registrar varias acciones, incluyendo un hit, un out y una sustitución si la pantalla lo permite.
3. Exportar el paquete JSON y comprobar que el nombre contiene rival, fecha y hora.
4. Abrir el Analizador, importar el JSON y confirmar que queda como pendiente de revisión.
5. Revisar/editar una jugada y confirmar que el original del Narrador sigue disponible sin cambios.
6. Validar con el DT y comprobar el resultado provisional del partido; no autorizar transferencia definitiva durante esta prueba.
7. Cerrar ambas aplicaciones, activar modo avión y volver a abrirlas. Confirmar que las pantallas y los datos de prueba guardados siguen disponibles.
8. Exportar desde el Analizador, volver a importar el mismo paquete y comprobar que no se duplican jugadas.
9. Confirmar que las estadísticas oficiales y la base existente permanecen intactas.

## Criterio de aprobación
La compilación y los tests automáticos no sustituyen este recorrido físico. La fase Android solo se considera validada cuando se complete la prueba manual en el teléfono y se revise el resultado del JSON de ida y vuelta.

**Protección:** no importar datos reales para esta prueba; usar nombres ficticios. No activar ni ejecutar la transferencia definitiva a estadísticas oficiales.
