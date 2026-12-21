const CACHE_NAME = "tigres-bc-v82";

const ARCHIVOS = [
  "./", "./index.html", "./motor-estado-partido.js", "./interaccion-terreno.js", "./partido-portatil.js", "./panel-anotacion-juego-prueba.js", "./motor-anotacion-juego-prueba.js", "./modelo-jugadas-iscore.js", "./panel-anotacion-juego-prueba.css", "./anotacion-iscore-analizador.js", "./anotacion-iscore-analizador.css", "./game-manager.js", "./game-manager-extension.js", "./game-manager.css", "./integracion-excel.js", "./motor-anotacion-compartido.js", "./mapas-partido.js", "./marcador-en-vivo.js", "./styles.css", "./app.js", "./manual-anotacion.js", "./narraciones-admin.js",
  "./narrador/", "./narrador/index.html", "./narrador/styles.css", "./narrador/app.js",
  "./narrador/manifest.json", "./narrador/service-worker.js", "./narrador/icono-narrador.svg",
  "./calendario-torneo.js", "./reglamento-interno.js", "./reglas-mlb.js", "./motor-estadisticas.js",
  "./manifest.json", "./lector-pdf.js", "./buscador-jugadores-grupo.js",
  "./assets/tigres-neon-icon.webp", "./assets/tigres-presentacion(2).webp",
  "./assets/tigres-icono-512(2).webp", "./assets/tigres-identidad-fondo.webp"
];
const PDFJS_ARCHIVOS = [
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"
];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
  await cache.addAll(ARCHIVOS);
  await Promise.allSettled(PDFJS_ARCHIVOS.map(url => cache.add(url)));
}).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(
  keys.filter(key => key.startsWith("tigres-bc-") && key !== CACHE_NAME).map(key => caches.delete(key))
)).then(() => self.clients.claim())));
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    if (url.hostname === "cdnjs.cloudflare.com" && url.pathname.startsWith("/ajax/libs/pdf.js/3.11.174/")) {
      event.respondWith(caches.open(CACHE_NAME).then(async cache => {
        const saved = await cache.match(event.request);
        if (saved) return saved;
        const response = await fetch(event.request);
        if (response.ok) await cache.put(event.request, response.clone());
        return response;
      }).catch(() => new Response("", {status:503,statusText:"Lector PDF sin conexión"})));
    }
    return;
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok) { const copy=response.clone(); caches.open(CACHE_NAME).then(cache=>cache.put(event.request,copy)); }
    return response;
  }).catch(() => event.request.mode === "navigate" ? caches.match("./index.html") : new Response("",{status:503,statusText:"Sin conexión"}))));
});