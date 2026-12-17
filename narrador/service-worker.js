const CACHE = "tigres-narrador-v61";
const BASE = self.registration.scope;
const CORE = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "../motor-estado-partido.js",
  "../manual-anotacion.js",
  "../integracion-excel.js","../motor-anotacion-compartido.js",
  "../mapas-partido.js",
  "../interaccion-terreno.js",
  "../partido-portatil.js",
  "../panel-anotacion-juego-prueba.js",
  "../motor-anotacion-juego-prueba.js",
  "../modelo-jugadas-iscore.js",
  "../panel-anotacion-juego-prueba.css",
  "../anotacion-iscore-analizador.js",
  "../anotacion-iscore-analizador.css",
  "./manifest.json",
  "./icono-narrador.svg",
  "../styles.css",
  "../assets/tigres-presentacion(2).webp",
  "../assets/tigres-neon-icon.webp"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // No activar una versión incompleta: todos los archivos esenciales deben quedar guardados.
    await cache.addAll(CORE.map(path => new URL(path, BASE).href));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("tigres-narrador-") && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Ignora parámetros como ?source=standalone al buscar una página ya almacenada.
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;

    try {
      const response = await fetch(request);
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      if (request.mode === "navigate") {
        const page = new URL("./index.html", BASE).href;
        return (await cache.match(page)) || Response.error();
      }
      return Response.error();
    }
  })());
});
