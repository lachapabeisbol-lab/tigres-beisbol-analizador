
const CACHE_NAME = "tigres-bc-v30";

const ARCHIVOS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./narraciones-admin.js",
  "./narrador/",
  "./narrador/index.html",
  "./narrador/styles.css",
  "./narrador/app.js",
  "./narrador/manifest.json",
  "./narrador/service-worker.js",
  "./calendario-torneo.js",
  "./reglamento-interno.js",
  "./reglas-mlb.js",
  "./motor-estadisticas.js",
  "./manifest.json",
  "./lector-pdf.js",
  "./buscador-jugadores-grupo.js",
  "./assets/tigres-neon-icon.webp",
  "./assets/tigres-presentacion(2).webp",
  "./assets/tigres-icono-512(2).webp",
  "./assets/tigres-identidad-fondo.webp"
];

const PDFJS_ARCHIVOS = [
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        await cache.addAll(ARCHIVOS);
        // PDF.js se precarga cuando hay conexión, sin impedir la instalación si el CDN falla.
        await Promise.allSettled(PDFJS_ARCHIVOS.map(url => cache.add(url)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith("tigres-bc-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) {
    if (url.hostname === "cdnjs.cloudflare.com" &&
        url.pathname.startsWith("/ajax/libs/pdf.js/3.11.174/")) {
      event.respondWith(
        caches.open(CACHE_NAME).then(async cache => {
          const guardado = await cache.match(event.request);
          if (guardado) return guardado;
          const respuesta = await fetch(event.request);
          if (respuesta.ok) await cache.put(event.request, respuesta.clone());
          return respuesta;
        }).catch(() => new Response("", {
          status: 503,
          statusText: "Lector PDF sin conexión"
        }))
      );
    }
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request).then(response => {
        if (response.ok) {
          const copia = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put(event.request, copia));
        }
        return response;
      }).catch(() => {
        if (event.request.mode === "navigate") {
          return caches.match("./index.html");
        }
        return new Response("", {
          status: 503,
          statusText: "Sin conexión"
        });
      });
    })
  );
});
