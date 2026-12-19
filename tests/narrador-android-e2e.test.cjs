"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const CDP = require("chrome-remote-interface");

const pkg = "com.tigresbeisbol.narrador.prueba213";
const gameId = "android-e2e-transfer-20261219";
const storageKey = "tigres_iscore_analizador_prueba_v1_narrador_" + gameId;
const fixturePath = "dist/paquete-e2e-narrador.json";
fs.mkdirSync("dist", { recursive: true });

const state = {
  id: gameId, partidoId: gameId, rival: "Varona", fecha: "2026-12-19",
  mitad: "alta", firstBattingTeam: "Tigres", team: "Tigres",
  variant: "9_con_L_al_turno", inning: 4, outs: 1,
  conteo: { b: 2, s: 1 },
  bases: { first: "Corredor E2E", second: null, third: null },
  marcador: { Tigres: 4, Rival: 2 },
  lineScore: { Tigres: { 1: 1, 2: 0, 3: 2, 4: 1 }, Rival: { 1: 0, 2: 1, 3: 0, 4: 1 } },
  batter: "Jugador E2E", batterId: "j-e2e",
  activePlayers: [{ id: "j-e2e", name: "Jugador E2E", position: "8", order: 1 }],
  jugadas: [{
    id: "play-e2e-001", bateador: "Jugador E2E", bateadorId: "j-e2e",
    resultado: "SINGLE", carreras: 1, outs: 0,
    puntoBatazo: { x: 214, y: 86 },
    contacto: { tipo: "linea", calidad: "dura" },
    recorridos: [{
      corredorId: "c-e2e", nombre: "Corredor E2E", desde: "1B", hasta: "home",
      ruta: [{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }]
    }],
    destinosCorredores: { first: "home" },
    eventoCanonico: { partidoId: gameId, bateador: { id: "j-e2e", nombre: "Jugador E2E" } }
  }],
  undo: [], substitutions: [], pitchCount: 12,
  puntoBatazo: { x: 214, y: 86 }, contactType: "linea", hardness: "dura",
  fieldingActions: []
};
const packageData = {
  formato: "tigres-partido-narrador-v1",
  partido: {
    id: gameId, rival: "Varona", visitanteNombre: "Tigres",
    localNombre: "Varona", fecha: "2026-12-19",
    carrerasTigres: 4, carrerasRival: 2
  },
  jugadores: [{ id: "j-e2e", nombre: "Jugador E2E" }],
  jugadas: [],
  anotacionIScore: state
};
const packageJson = JSON.stringify(packageData);
fs.writeFileSync(fixturePath, JSON.stringify(packageData, null, 2));

function adb(...args) {
  return execFileSync("adb", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitForPid() {
  for (let i = 0; i < 60; i++) {
    try {
      const pid = adb("shell", "pidof", pkg).split(/\s+/)[0];
      if (pid) return pid;
    } catch {}
    await sleep(1000);
  }
  throw new Error("Narrador no inició en el emulador.");
}
async function connectWebView() {
  const appPid = await waitForPid();
  const diagnostics = [];
  const socketPattern = /\\b(localabstract:)?(webview_devtools_remote(?:_\\d+)?)\\b/g;
  let candidates = [];
  for (let attempt = 0; attempt < 60 && candidates.length === 0; attempt++) {
    try {
      const unix = adb("shell", "cat", "/proc/net/unix");
      candidates = [...new Set([...unix.matchAll(socketPattern)].map(match => match[2]))];
    } catch (error) {
      diagnostics.push("No se pudo leer /proc/net/unix: " + error.message);
    }
    if (candidates.length === 0) await sleep(1000);
  }
  // Algunas imágenes Android publican el socket por PID aunque /proc/net/unix
  // no lo enumere en la primera lectura. Se prueba como candidato secundario.
  candidates = [...new Set([...candidates, "webview_devtools_remote_" + appPid])];
  for (const socket of candidates) {
    try { adb("forward", "--remove", "tcp:9222"); } catch {}
    try {
      adb("forward", "tcp:9222", "localabstract:" + socket);
      for (let attempt = 0; attempt < 12; attempt++) {
        try {
          const targets = await CDP.List({ host: "127.0.0.1", port: 9222 });
          const pages = targets.filter(target => target.type === "page");
          for (const target of pages) {
            let client;
            try {
              client = await CDP({ target, host: "127.0.0.1", port: 9222, local: true });
              await client.Page.enable();
              await client.Runtime.enable();
              console.log("WebView CDP conectado mediante " + socket + " (PID app " + appPid + ").");
              return client;
            } catch (error) {
              diagnostics.push(socket + " / " + (target.url || target.id) + ": " + error.message);
              if (client) try { await client.close(); } catch {}
            }
          }
          if (pages.length === 0) diagnostics.push(socket + ": no hay targets tipo page.");
        } catch (error) {
          diagnostics.push(socket + ": " + error.message);
        }
        await sleep(1000);
      }
    } catch (error) {
      diagnostics.push(socket + ": fallo al crear adb forward: " + error.message);
    }
  }
  try {
    const unix = adb("shell", "cat", "/proc/net/unix");
    fs.writeFileSync("dist/narrador-webview-sockets.txt", unix);
  } catch {}
  throw new Error("No se pudo establecer CDP con el WebView. Diagnóstico: " + diagnostics.slice(-20).join(" | "));
}
async function evaluate(client, expression) {
  const out = await client.Runtime.evaluate({ expression, returnByValue: true, awaitPromise: true });
  if (out.exceptionDetails) throw new Error(out.exceptionDetails.text || "Error JavaScript en WebView");
  return out.result.value;
}
async function screenshot(client, path) {
  const shot = await client.Page.captureScreenshot({ format: "png", captureBeyondViewport: true });
  fs.writeFileSync(path, Buffer.from(shot.data, "base64"));
}
async function importSamePackage(client) {
  const expression = "(async()=>{const input=document.querySelector('#archivoPartido');if(!input)throw new Error('No existe #archivoPartido');const file=new File([" +
    JSON.stringify(packageJson) +
    "],'Tigres_vs_Varona_2026-12-19_E2E.json',{type:'application/json'});Object.defineProperty(input,'files',{configurable:true,value:[file]});input.dispatchEvent(new Event('change',{bubbles:true}));for(let i=0;i<80;i++){if(!document.querySelector('#panelComunNarrador')?.hidden&&document.querySelector('#ia-history-list li'))break;await new Promise(r=>setTimeout(r,250));}const history=[...document.querySelectorAll('#ia-history-list li')].map(x=>x.innerText);const api=window.TigresAnotacionIScoreAnalizador?.read?.();const raw=localStorage.getItem(" +
    JSON.stringify(storageKey) +
    ");const details=[...document.querySelectorAll('details.ia-tools')];if(details.length)details[details.length-1].open=true;return{visible:!document.querySelector('#panelComunNarrador')?.hidden,title:document.querySelector('#datosPartido')?.innerText||'',history,away:document.querySelector('#ia-away')?.innerText||'',home:document.querySelector('#ia-home')?.innerText||'',stored:raw?JSON.parse(raw):null,mounted:api||null};})()";
  const result = await evaluate(client, expression);
  assert.equal(result.visible, true, "La pantalla común de anotación debe abrirse.");
  assert.match(result.title, /Tigres vs\. Varona/);
  assert.equal(result.history.length, 1, "La secuencia debe mostrar exactamente una jugada.");
  assert.match(result.history[0], /Jugador E2E/);
  assert.match(result.history[0], /SINGLE/);
  assert.equal(result.away, "4", "Marcador visitante Tigres.");
  assert.equal(result.home, "2", "Marcador local Varona.");
  assert.ok(result.stored, "El estado debe quedar guardado en el namespace Narrador.");
  assert.equal(result.stored.partidoId, gameId);
  assert.equal(result.stored.marcador.Tigres, 4);
  assert.equal(result.stored.marcador.Rival, 2);
  assert.equal(result.stored.jugadas.length, 1);
  assert.equal(result.stored.jugadas[0].bateador, "Jugador E2E");
  assert.deepEqual(result.stored.jugadas[0].puntoBatazo, { x: 214, y: 86 });
  assert.deepEqual(result.stored.jugadas[0].contacto, { tipo: "linea", calidad: "dura" });
  assert.equal(result.stored.jugadas[0].recorridos.length, 1);
  assert.equal(result.stored.jugadas[0].recorridos[0].hasta, "home");
  assert.equal(new Set(result.stored.jugadas.map(j => j.id)).size, 1, "No debe haber IDs duplicados.");
  assert.equal(result.mounted.jugadas.length, 1, "El panel montado no debe duplicar jugadas.");
  await new Promise(r => setTimeout(r, 700));
  return result.stored;
}

(async () => {
  let client = await connectWebView();
  await importSamePackage(client);
  await screenshot(client, "dist/narrador-android-e2e-antes-cierre.png");
  await client.close();

  adb("shell", "am", "force-stop", pkg);
  await sleep(1500);
  adb("shell", "monkey", "-p", pkg, "-c", "android.intent.category.LAUNCHER", "1");
  await sleep(3000);

  client = await connectWebView();
  const recovered = await importSamePackage(client);
  await screenshot(client, "dist/narrador-android-e2e-despues-reapertura.png");
  assert.equal(recovered.jugadas.length, 1);
  assert.equal(recovered.jugadas[0].id, "play-e2e-001");
  assert.equal(recovered.jugadas[0].bateador, "Jugador E2E");
  console.log("OK Android E2E: importar, cerrar proceso, reabrir, reimportar el mismo paquete; marcador, jugada, bateador, contacto y recorrido intactos, sin duplicaciones.");
  await client.close();
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
