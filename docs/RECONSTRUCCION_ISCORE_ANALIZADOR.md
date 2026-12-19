# Reconstrucción de anotación tipo iScore — Analizador

## Objetivo
Reconstruir desde cero la pantalla de anotación del Analizador tomando como referencia el vídeo aportado el 16-12-2026. No se trata de retocar el formulario actual: se construirá una pantalla de juego en vivo, táctil y operativa, y después se adaptará el mismo núcleo visual y de interacción al Narrador y a Torneos+.

## Orden obligatorio
1. Analizador: pantalla completa de anotación, funcional y validada.
2. Narrador: reutilizar el mismo diseño y motor, adaptando captura por voz/texto y exportación del partido.
3. Torneos+: reutilizar el modelo de partido para mostrar juegos en seguimiento/reproducción, sin permitir que el visor altere las estadísticas oficiales.

## Pantalla de anotación del Analizador
- Encabezado persistente: equipos, marcador, entrada/mitad, outs y conteo.
- Diamante interactivo con corredores en 1B, 2B y 3B; selección/avance manual y automático.
- Bateador y lanzador actuales; alineación y posiciones, sustituciones y cambios defensivos.
- Pestañas de captura rápida: PITCH, HIT y EXTRA.
- Acciones de lanzamiento: bola, strike, foul, bola en juego y deshacer.
- Acciones ofensivas: sencillo, doble, triple, jonrón, BB, BB intencional, HBP, toque/sacrificio, bola ocupada, error y outs.
- Acciones defensivas: selección de defensor por posición 1–9 o nombre, asistencia, out realizado, error, secuencias como 6-3, 6-4-3, doble y triple play.
- Confirmación de jugada con resumen previo, carreras, impulsadas, outs y destino de cada corredor.
- Mapa táctil del terreno: punto de contacto/caída, tipo de batazo (rodado/línea/elevado/toque), dureza (suave/media/dura), zona defensiva y rutas de corredores.
- Historial de jugadas con edición/corrección y deshacer seguro.
- Revisión del DT y validación antes de aplicar estadísticas oficiales.

## Reglas de integridad
- No borrar ni sobrescribir partidos, estadísticas, nóminas ni respaldos existentes.
- La base local del Analizador `tigres_beisbol_datos_v3` permanece intacta; el nuevo módulo debe trabajar con un adaptador y migraciones explícitas, nunca reinicializarla.
- Los partidos de prueba se mantienen separados de los partidos oficiales.
- Conservar identificador estable de partido, bateador real, lanzador, evento, defensores, punto del batazo y rutas de corredores en exportación/importación JSON.
- Estadísticas oficiales y MVP se calculan exclusivamente en el Analizador después de validación del DT.
- El Narrador y Torneos+ no escriben directamente en la base estadística oficial.

## Criterios de aceptación
- Todas las acciones actualizan de forma coherente conteo, outs, bases, entrada, marcador e historial.
- Deshacer revierte el estado completo de la última jugada, incluyendo rutas y metadatos.
- Doble/triple play y sustituciones conservan la secuencia de participantes.
- La pantalla es usable en Android vertical con botones grandes y sin desplazamiento horizontal.
- Funciona sin conexión después de instalar/actualizar la aplicación.
- Las pruebas automáticas cubren el motor y el montaje; además se exige prueba manual en Android antes de publicar.
- La nueva pantalla se mantiene en esta rama de trabajo hasta validar; no se modifica la versión estable ni la rama principal.

## Evidencia de referencia
Vídeo: `Screen_Recording_20261216_174302.mp4` (aportado por el usuario). En el vídeo se ven ficha del partido, marcador, entradas, outs, bateador, identificación de defensores, bases, resultado, intervenciones defensivas, mapa táctil, rutas automáticas, historial, revisión y transferencia JSON.


## Estado de implementación · 16-12-2026
- Implementada la pantalla iScore de prueba y conectada al flujo de anotación del Analizador.
- Controles disponibles: PITCH/HIT/EXTRA, bases, avance de corredores, robo, outs, doble/triple play, defensores y sustituciones cronológicas.
- Revisión DT con CA/CI y carreras limpias/sucias editables; la integración estadística ocurre únicamente al validar.
- Persistencia de prueba separada; la aprobación usa el ID del partido y evita duplicar eventos.
- Caché offline actualizada e inclusión de los archivos en el empaquetado Android del Analizador.
- Validaciones automáticas de sintaxis, motor, transferencia y flujo Narrador→Analizador completadas con éxito en la rama.
- Pendiente: compilación APK de esta revisión, prueba visual y funcional en Android físico, y verificación de casos reales de alineación/sustitución antes de integrar a estable.

## Rama limpia de verificación

Esta rama se reconstruyó directamente sobre `main` y conserva el estado final de los 57 archivos de la reconstrucción iScore, evitando arrastrar el historial extenso de la rama anterior. La rama original y el PR #3 se mantienen separados como referencia. La verificación automatizada debe ejecutarse antes de preparar cualquier integración.
