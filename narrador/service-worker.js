const CACHE="tigres-narrador-v31";
const CORE=[
  "./","./index.html","./styles.css","./app.js","./manifest.json","./icono-narrador.svg",
  "../styles.css","../assets/tigres-presentacion(2).webp","../assets/tigres-neon-icon.webp"
];

self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    for(const file of CORE){
      try{await cache.add(file);}catch(error){console.warn("No se pudo precargar:",file,error);}
    }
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
  event.respondWith((async()=>{
    const cached=await caches.match(event.request);
    if(cached)return cached;
    try{
      const response=await fetch(event.request);
      if(response.ok){
        const cache=await caches.open(CACHE);
        await cache.put(event.request,response.clone());
      }
      return response;
    }catch(error){
      if(event.request.mode==="navigate"){
        return (await caches.match("./index.html"))||Response.error();
      }
      return Response.error();
    }
  })());
});
