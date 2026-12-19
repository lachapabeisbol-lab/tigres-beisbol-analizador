const fs = require("node:fs");
const assert = require("node:assert/strict");

const workflow = fs.readFileSync(".github/workflows/android-apks.yml", "utf8");
const gradle = fs.readFileSync("android/app/build.gradle.kts", "utf8");
const activity = fs.readFileSync("android/app/src/main/java/com/tigresbeisbol/mobile/MainActivity.java", "utf8");
const manifest = fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
const analyst = fs.readFileSync("index.html", "utf8");
const narrator = fs.readFileSync("narrador/index.html", "utf8");

assert.match(gradle, /create\("analizador"\)/);
assert.match(gradle, /create\("narrador"\)/);
assert.match(gradle, /applicationIdSuffix\s*=\s*"\.prueba213"/);
assert.match(gradle, /file:\/\/\/android_asset\/www\/index\.html/);
assert.match(gradle, /file:\/\/\/android_asset\/www\/narrador\/index\.html/);
assert.match(gradle, /Tigres Analizador Prueba/);
assert.match(gradle, /Tigres Narrador PRUEBA/);

assert.match(activity, /setJavaScriptEnabled\(true\)/);
assert.match(activity, /setDomStorageEnabled\(true\)/);
assert.match(activity, /onShowFileChooser/);
assert.match(activity, /guardarArchivo/);
assert.match(manifest, /android\.permission\.INTERNET/);
assert.match(manifest, /android\.permission\.ACCESS_NETWORK_STATE/);

const localScripts = html => [...html.matchAll(/<script\s+src=["']([^"']+)["']/g)]
  .map(match => match[1]).filter(src => !/^https?:/i.test(src));
for (const [label, html, base] of [
  ["Analizador", analyst, "."],
  ["Narrador", narrator, "narrador"]
]) {
  for (const src of localScripts(html)) {
    const clean = src.split(/[?#]/)[0];
    const path = require("node:path").normalize(require("node:path").join(base, clean));
    assert.ok(fs.existsSync(path), label + ": falta recurso local " + src + " (" + path + ")");
  }
}

assert.match(analyst, /game-manager-extension\.js/);
assert.match(workflow, /game-manager-extension\.js/);
assert.match(workflow, /assembleAnalizadorDebug assembleNarradorDebug/);
assert.match(workflow, /Tigres-Analizador-vp0\.0\.10-debug\.apk/);
assert.match(workflow, /Tigres-Narrador-vp0\.1\.2-debug\.apk/);
assert.match(workflow, /Tigres-Instaladores-Prueba-vp0\.0\.10-vp0\.1\.2\.zip/);
assert.match(workflow, /upload-artifact@v4/);
assert.match(workflow, /prerelease: true/);
assert.match(workflow, /tests\/android-empaquetado-prueba\.test\.cjs/);

const analystCopy = workflow.match(/cp index\\.html app\\.js[^\\r\\n]+/);
assert.ok(analystCopy, "Debe copiar la PWA del Analizador al APK");
for (const src of localScripts(analyst)) {
  if (src.startsWith("assets/")) assert.match(workflow, /cp -a assets android\/app\/src\/analizador\/assets\/www\//);
  else assert.ok(analystCopy[0].includes(src.replace(/^\.\//, "")), "No se empaqueta script del Analizador: " + src);
}
assert.match(workflow, /cp -a assets narrador android\/app\/src\/narrador\/assets\/www\//);

console.log("OK Android: dos APK independientes, sufijo PRUEBA, URLs locales, WebView, selector de archivos, descargas y recursos locales verificados.");
