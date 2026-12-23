#!/bin/sh
# Ejecutado como un único proceso para conservar set, trap y funciones.
# Verifica los APK versionados vp0.0.10 y vp0.1.2.
# [android-e2e] Tiempo ampliado para completar cierre, exportación y reapertura en emulador.
set -eu
mkdir -p dist

capture_android_diagnostics() {
  result=$?
  trap - EXIT
  set +e
  echo "INICIO $(date -u +%Y-%m-%dT%H:%M:%SZ): diagnósticos finales" >&2
  timeout --foreground 15s adb logcat -b all -d -v threadtime > dist/android-emulator-logcat.txt 2>&1 || echo "WARN logcat no respondió en 15s" >&2
  timeout --foreground 15s adb shell dumpsys activity activities > dist/android-activity-dump.txt 2>&1 || echo "WARN dumpsys activity no respondió en 15s" >&2
  timeout --foreground 15s adb shell dumpsys package com.tigresbeisbol.narrador.prueba213 > dist/narrador-package-dump.txt 2>&1 || echo "WARN dumpsys package no respondió en 15s" >&2
  timeout --foreground 10s adb shell pidof com.tigresbeisbol.analizador.prueba213 > dist/analizador-pid.txt 2>&1 || true
  timeout --foreground 10s adb shell pidof com.tigresbeisbol.narrador.prueba213 > dist/narrador-pid.txt 2>&1 || true
  printf '%s\\n' "$result" > dist/android-test-exit-code.txt
  echo "FIN $(date -u +%Y-%m-%dT%H:%M:%SZ): diagnósticos finales" >&2
  exit "$result"
}
trap capture_android_diagnostics EXIT

stage() {
  label="$1"; limit="$2"; shift 2
  echo "::group::$label"
  echo "INICIO $(date -u +%Y-%m-%dT%H:%M:%SZ): $label"
  if timeout --foreground "${limit}s" "$@"; then
    echo "OK $(date -u +%Y-%m-%dT%H:%M:%SZ): $label"
    echo "::endgroup::"
  else
    code=$?
    echo "::error::Falló o agotó el tiempo ($code): $label"
    echo "DIAGNÓSTICO al fallar: $label"
    timeout --foreground 10s adb devices -l || true
    timeout --foreground 10s adb shell getprop sys.boot_completed || true
    timeout --foreground 15s sh -c 'adb shell dumpsys activity activities | tail -n 100' || true
    echo "::endgroup::"
    return "$code"
  fi
}

stage "ADB: esperar dispositivo" 90 adb wait-for-device
echo "INICIO $(date -u +%Y-%m-%dT%H:%M:%SZ): comprobar arranque Android (máximo 150s)"
if timeout --foreground 150s sh -c 'for attempt in $(seq 1 60); do
  if [ "$(timeout --foreground 5s adb shell getprop sys.boot_completed 2>/dev/null | tr -d "\\r")" = "1" ]; then exit 0; fi
  sleep 2
done
exit 1'; then
  echo "OK $(date -u +%Y-%m-%dT%H:%M:%SZ): comprobar arranque Android"
else
  code=$?
  echo "::error::BOOT_TIMEOUT: comprobación de arranque agotó 150s (código $code)."
  exit 124
fi
stage "Instalar APK Analizador" 120 adb install -r dist/Tigres-Analizador-vp0.0.10-debug.apk
stage "Instalar APK Narrador" 120 adb install -r dist/Tigres-Narrador-vp0.1.2-debug.apk

stage "Comprobar paquete Analizador instalado" 20 sh -c 'adb shell pm list packages | grep -F com.tigresbeisbol.analizador.prueba213'
stage "Comprobar paquete Narrador instalado" 20 sh -c 'adb shell pm list packages | grep -F com.tigresbeisbol.narrador.prueba213'

stage "Abrir Analizador" 45 sh -c 'adb shell monkey -p com.tigresbeisbol.analizador.prueba213 -c android.intent.category.LAUNCHER 1 | tee /tmp/analizador-launch.txt && grep -F "Events injected: 1" /tmp/analizador-launch.txt && sleep 5 && adb shell pidof com.tigresbeisbol.analizador.prueba213'

# Aislar los registros de Narrador para detectar un posible cierre propio.
stage "Limpiar logcat antes de prueba de lanzador" 15 adb logcat -c
echo "Abriendo pantalla de prueba aislada para lanzador fuera de alineación..."
stage "Cerrar Analizador antes de prueba aislada" 20 adb shell am force-stop com.tigresbeisbol.analizador.prueba213
stage "Abrir pantalla aislada de prueba del Analizador" 20 adb shell am start -n com.tigresbeisbol.analizador.prueba213/com.tigresbeisbol.mobile.MainActivity --ez android_pitcher_test true
sleep 3
# El recorrido de lanzador/12 outs usa UIAutomator y agota la memoria del emulador
# cuando se ejecuta junto con las pruebas WebView. Se mantiene en CI de navegador;
# este emulador prioriza END GAME y persistencia tras force-stop; pitcher roster se valida aparte.
echo "Prueba de lanzador fuera de alineación diferida: evitar presión de UIAutomator en el E2E de persistencia."
stage "Prueba Android dedicada: Game Manager, terreno, contacto, fuerza y jugada" 240 node tests/game-manager-android-e2e.test.cjs
stage "Prueba Android: END GAME, 40 jugadas, marcador 1-0 y reapertura" 420 node tests/end-game-android.test.cjs
stage "Cerrar pantalla aislada del Analizador" 20 adb shell am force-stop com.tigresbeisbol.analizador.prueba213
stage "Volver a abrir Analizador" 30 sh -c 'adb shell monkey -p com.tigresbeisbol.analizador.prueba213 -c android.intent.category.LAUNCHER 1'
sleep 3

stage "Abrir Narrador" 45 sh -c 'adb shell monkey -p com.tigresbeisbol.narrador.prueba213 -c android.intent.category.LAUNCHER 1 | tee /tmp/narrador-launch.txt && grep -F "Events injected: 1" /tmp/narrador-launch.txt && sleep 5 && adb shell pidof com.tigresbeisbol.narrador.prueba213'

# Recorrido real de transferencia: importar, cerrar proceso, reabrir y reimportar el mismo JSON.
echo "Ejecutando prueba E2E de persistencia y reapertura en Narrador..."
stage "E2E Narrador: importar, cerrar, reabrir y reimportar" 420 node tests/narrador-android-e2e.test.cjs

echo "Ambas aplicaciones instaladas y el recorrido de Narrador verificado en emulador."
