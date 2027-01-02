#!/bin/sh
# Ejecutado como un único proceso para conservar set, trap y funciones.
# Verifica los APK versionados vp0.0.10 y vp0.1.2.
# [android-e2e] Tiempo ampliado para completar cierre, exportación y reapertura en emulador.
set -eu
mkdir -p dist

# Registrar la salida del sistema Android y la salud del proceso emulador durante el E2E.
(adb logcat -b all -v threadtime 2>&1 | tee dist/android-emulator-live-logcat.txt) &
ANDROID_LOGCAT_PID=$!
(
  while :; do
    echo "===== $(date -u +%Y-%m-%dT%H:%M:%SZ) ====="
    free -m
    ps -eo pid,ppid,rss,stat,comm,args | grep -E '[e]mulator|[q]emu-system|[a]db' || true
    sleep 3
  done
) > dist/android-emulator-host-watch.txt 2>&1 &
HOST_WATCH_PID=$!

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
  echo "===== PROCESOS DEL HOST AL FINAL =====" >> dist/android-emulator-host-watch.txt
  free -m >> dist/android-emulator-host-watch.txt 2>&1 || true
  ps -eo pid,ppid,rss,stat,comm,args | grep -E '[e]mulator|[q]emu-system|[a]db' >> dist/android-emulator-host-watch.txt 2>&1 || true
  kill "$ANDROID_LOGCAT_PID" "$HOST_WATCH_PID" 2>/dev/null || true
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
    echo "===== HOST: memoria y emulador ====="
    free -m || true
    ps -eo pid,ppid,rss,stat,comm,args | grep -E '[e]mulator|[q]emu-system|[a]db' || true
    tail -n 80 dist/android-emulator-host-watch.txt 2>/dev/null || true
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
stage "Instalar APK Analizador extraído del ZIP verificado" 120 adb install -r dist/Tigres-Analizador-vp0.0.10-debug.apk
stage "Instalar APK Narrador extraído del ZIP verificado" 120 adb install -r dist/Tigres-Narrador-vp0.1.2-debug.apk

stage "Comprobar paquete Analizador instalado" 20 sh -c 'adb shell pm list packages | grep -F com.tigresbeisbol.analizador.prueba213'
stage "Comprobar paquete Narrador instalado" 20 sh -c 'adb shell pm list packages | grep -F com.tigresbeisbol.narrador.prueba213'

stage "Abrir Analizador" 45 sh -c 'adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p com.tigresbeisbol.analizador.prueba213 && for attempt in $(seq 1 15); do pid=$(adb shell pidof com.tigresbeisbol.analizador.prueba213 | tr -d "\\r"); if [ -n "$pid" ]; then echo "Proceso Analizador activo: $pid"; exit 0; fi; sleep 1; done; echo "Analizador no mantuvo proceso activo"; exit 1'

stage "E2E Android: revisar pantalla iScore, pizarra y controles" 90 node tests/anotacion-iscore-android-e2e.test.cjs

# Aislar los registros de Narrador para detectar un posible cierre propio.
stage "Limpiar logcat antes de prueba de lanzador" 15 adb logcat -c

stage "Abrir Narrador" 45 sh -c 'adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p com.tigresbeisbol.narrador.prueba213 && for attempt in $(seq 1 15); do pid=$(adb shell pidof com.tigresbeisbol.narrador.prueba213 | tr -d "\\r"); if [ -n "$pid" ]; then echo "Proceso Narrador activo: $pid"; exit 0; fi; sleep 1; done; echo "Narrador no mantuvo proceso activo"; exit 1'

# Recorrido real de transferencia: importar, cerrar proceso, reabrir y reimportar el mismo JSON.
echo "Ejecutando prueba E2E de persistencia y reapertura en Narrador..."
stage "E2E Narrador: importar, cerrar, reabrir y reimportar" 420 node tests/narrador-android-e2e.test.cjs

echo "Ambas aplicaciones instaladas y el recorrido de Narrador verificado en emulador."
