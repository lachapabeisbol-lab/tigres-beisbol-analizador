const CACHE="tigres-narrador-v30";
const CORE=["./","./index.html","./styles.css","./app.js","./manifest.json","./icono-narrador.svg","../assets/tigres-neon-icon.webp"];

self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    for(const file of CORE){
      try{await cache.add(file);}catch(error){console.warn("No se pudo precargar:",file,error);}
    }
    // El modelo de voz y la imagen auxiliar son opcionales: no deben impedir
    // que se instale una nueva versión de la interfaz.
    try{await cache.add("../assets/tigres-icono-512(2).webp");}catch(error){console.warn("Imagen auxiliar no precargada",error);}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith("tigres-narrador-")&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET")return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  const isInterfaceFile=/\\/(styles\\.css|index\\.html|app\\.js)$/.test(url.pathname);
  if(isInterfaceFile){
    event.respondWith((async()=>{
      try{
        const response=await fetch(event.request,{cache:"no-store"});
        if(response.ok){const cache=await caches.open(CACHE);await cache.put(event.request,response.clone());}
        return response;
      }catch(error){
        return (await caches.match(event.request))||Response.error();
      }
    })());
    return;
  }
  event.respondWith((async()=>{
    const cached=await caches.match(event.request);
    if(cached)return cached;
    try{
      const response=await fetch(event.request);
      if(response.ok){const cache=await caches.open(CACHE);await cache.put(event.request,response.clone());}
      return response;
    }catch(error){
      return (await caches.match("./index.html"))||Response.error();
    }
  })());
});
