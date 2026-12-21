#!/bin/sh
# Ejecutado como un único proceso para conservar set, trap y funciones.
# Verifica los APK versionados vp0.0.10 y vp0.1.2.
set -eu
mkdir -p dist

capture_android_diagnostics() {
  result=$?
  trap - EXIT
  set +e
  adb logcat -b all -d -v threadtime > dist/android-emulator-logcat.txt 2>&1
  adb shell dumpsys activity activities > dist/android-activity-dump.txt 2>&1
  adb shell dumpsys package com.tigresbeisbol.narrador.prueba213 > dist/narrador-package-dump.txt 2>&1
  adb shell pidof com.tigresbeisbol.analizador.prueba213 > dist/analizador-pid.txt 2>&1
  adb shell pidof com.tigresbeisbol.narrador.prueba213 > dist/narrador-pid.txt 2>&1
  printf '%s\n' "$result" > dist/android-test-exit-code.txt
  exit "$result"
}
trap capture_android_diagnostics EXIT

echo "Instalando Analizador..."
adb install dist/Tigres-Analizador-vp0.0.10-debug.apk
echo "Instalando Narrador..."
adb install dist/Tigres-Narrador-vp0.1.2-debug.apk

adb shell pm list packages | grep -F com.tigresbeisbol.analizador.prueba213
adb shell pm list packages | grep -F com.tigresbeisbol.narrador.prueba213

echo "Abriendo Analizador..."
adb shell monkey -p com.tigresbeisbol.analizador.prueba213 -c android.intent.category.LAUNCHER 1 | tee /tmp/analizador-launch.txt
grep -F "Events injected: 1" /tmp/analizador-launch.txt
sleep 5
adb shell pidof com.tigresbeisbol.analizador.prueba213

# Aislar los registros de Narrador para detectar un posible cierre propio.
adb logcat -c
echo "Abriendo pantalla de prueba aislada para lanzador fuera de alineación..."
adb shell am force-stop com.tigresbeisbol.analizador.prueba213
adb shell am start -n com.tigresbeisbol.analizador.prueba213/com.tigresbeisbol.mobile.MainActivity --ez android_pitcher_test true
sleep 3
node tests/pitcher-roster-android.test.cjs
adb shell am force-stop com.tigresbeisbol.analizador.prueba213
adb shell monkey -p com.tigresbeisbol.analizador.prueba213 -c android.intent.category.LAUNCHER 1
sleep 3

echo "Abriendo Narrador..."
adb shell monkey -p com.tigresbeisbol.narrador.prueba213 -c android.intent.category.LAUNCHER 1 | tee /tmp/narrador-launch.txt
grep -F "Events injected: 1" /tmp/narrador-launch.txt
sleep 5
adb shell pidof com.tigresbeisbol.narrador.prueba213

# Recorrido real de transferencia: importar, cerrar proceso, reabrir y reimportar el mismo JSON.
echo "Ejecutando prueba E2E de persistencia y reapertura en Narrador..."
node tests/narrador-android-e2e.test.cjs

echo "Ambas aplicaciones instaladas y el recorrido de Narrador verificado en emulador."
