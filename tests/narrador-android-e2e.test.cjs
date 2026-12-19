"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");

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
  const pid = await waitForPid();
  try { adb("forward", "--remove", "tcp:9222"); } catch {}
  adb("forward", "tcp:9222", "localabstract:webview_devtools_remote_" + pid);
  for (let i = 0; i < 45; i++) {
    try {
      const targets = await (await fetch("http://127.0.0.1:9222/json")).json();
      if (targets.some(t => t.type === "page")) break;
    } catch {}
    await sleep(1000);
  }
  const browser = await chromium.connectOverCDP("http://127.0.0.1:9222");
  const contexts = browser.contexts();
  const pages = contexts.flatMap(c => c.pages());
  const page = pages.find(p => /narrador/i.test(p.url())) || pages[0];
  if (!page) throw new Error("No se encontró la pantalla WebView de Narrador.");
  await page.waitForLoadState("domcontentloaded").catch(() => {});
  return { browser, page };
}
async function importSamePackage(page) {
  await page.locator("#importarPartido").click();
  await page.locator("#archivoPartido").setInputFiles({
    name: "Tigres_vs_Varona_2026-12-19_E2E.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(packageData))
  });
  await page.locator("#panelComunNarrador").waitFor({ state: "visible", timeout: 20000 });
  await page.locator("#ia-history-list li").first().waitFor({ state: "attached", timeout: 20000 });
  const history = page.locator("#ia-history-list li");
  assert.equal(await history.count(), 1, "La secuencia debe mostrar exactamente una jugada.");
  assert.match(await history.first().innerText(), /Jugador E2E/);
  assert.match(await history.first().innerText(), /SINGLE/);
  assert.equal(await page.locator("#ia-away").innerText(), "4", "Marcador visitante Tigres.");
  assert.equal(await page.locator("#ia-home").innerText(), "2", "Marcador local Varona.");
  const details = page.locator("details.ia-tools").last();
  await details.evaluate(el => { el.open = true; });
  await page.waitForTimeout(500);
  const saved = await page.evaluate(key => {
    const raw = localStorage.getItem(key);
    const api = window.TigresAnotacionIScoreAnalizador?.read?.();
    return { stored: raw ? JSON.parse(raw) : null, mounted: api };
  }, storageKey);
  assert.ok(saved.stored, "El estado debe quedar guardado en el namespace Narrador.");
  assert.equal(saved.stored.partidoId, gameId);
  assert.equal(saved.stored.marcador.Tigres, 4);
  assert.equal(saved.stored.marcador.Rival, 2);
  assert.equal(saved.stored.jugadas.length, 1);
  assert.equal(saved.stored.jugadas[0].bateador, "Jugador E2E");
  assert.deepEqual(saved.stored.jugadas[0].puntoBatazo, { x: 214, y: 86 });
  assert.deepEqual(saved.stored.jugadas[0].contacto, { tipo: "linea", calidad: "dura" });
  assert.equal(saved.stored.jugadas[0].recorridos.length, 1);
  assert.equal(saved.stored.jugadas[0].recorridos[0].hasta, "home");
  assert.equal(new Set(saved.stored.jugadas.map(j => j.id)).size, 1, "No debe haber IDs duplicados.");
  assert.equal(saved.mounted.jugadas.length, 1, "El panel montado no debe duplicar jugadas.");
  return saved.stored;
}

(async () => {
  let session = await connectWebView();
  await importSamePackage(session.page);
  await session.page.screenshot({ path: "dist/narrador-android-e2e-antes-cierre.png", fullPage: true });
  await session.browser.close();

  // Cierre real del proceso Android; el almacenamiento WebView debe sobrevivir.
  adb("shell", "am", "force-stop", pkg);
  await sleep(1500);
  adb("shell", "monkey", "-p", pkg, "-c", "android.intent.category.LAUNCHER", "1");
  await sleep(3000);

  session = await connectWebView();
  // Tras reiniciar, la ficha no vive en memoria: se reimporta el mismo archivo JSON.
  const recovered = await importSamePackage(session.page);
  await session.page.screenshot({ path: "dist/narrador-android-e2e-despues-reapertura.png", fullPage: true });
  assert.equal(recovered.jugadas.length, 1);
  assert.equal(recovered.jugadas[0].id, "play-e2e-001");
  assert.equal(recovered.jugadas[0].bateador, "Jugador E2E");
  console.log("OK Android E2E: importar, cerrar proceso, reabrir, reimportar el mismo paquete; marcador, jugada, bateador, contacto y recorrido intactos, sin duplicaciones.");
  await session.browser.close();
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
