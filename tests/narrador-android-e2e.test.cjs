"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const pkg = "com.tigresbeisbol.narrador.prueba213";
const gameId = "android-e2e-transfer-20261219";
const fixturePath = "dist/paquete-e2e-narrador.json";
const fileName = "Tigres_vs_Varona_2026-12-19_E2E.json";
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
function adb(...args) { return execFileSync("adb", args, { encoding:"utf8", stdio:["ignore","pipe","pipe"] }).trim(); }
function adbBytes(...args) { return execFileSync("adb", args, { stdio:["ignore","pipe","pipe"] }); }
const sleep = ms => new Promise(r=>setTimeout(r,ms));
function uiDump(){
 const dumpPath="/sdcard/tigres-window.xml";
 let lastError=null;
 // En algunos emuladores AOSP, uiautomator termina con código 137 DESPUÉS
 // de escribir correctamente el XML. No descartamos ese volcado válido.
 for(let attempt=1;attempt<=3;attempt++){
  try{
   adb("shell","uiautomator","dump","--compressed",dumpPath);
  }catch(e){
   const output=Buffer.isBuffer(e.stdout)?e.stdout.toString():String(e.stdout||"");
   const completed=/UI hier(?:c|a)hary dumped to:/i.test(output);
   if(e.status!==137||!completed) lastError=e;
   else console.warn("UIAutomator devolvió 137 después de escribir el XML; se comprobará el archivo (intento "+attempt+").");
  }
  try{
   const xml=adb("shell","cat",dumpPath);
   if(xml.includes("<hierarchy")) { fs.writeFileSync("dist/narrador-android-picker-latest.xml",xml); return xml; }
   lastError=new Error("El volcado UIAutomator no contiene <hierarchy>.");
  }catch(e){lastError=e;}
  if(attempt<3) adb("shell","sleep","1");
 }
 throw new Error("No se pudo recuperar el XML de UIAutomator tras 3 intentos: "+(lastError?.message||"sin detalle"));
}
function decodeXml(s){ return s.replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&"); }
function nodes(xml){ return [...xml.matchAll(/<node\b([^>]*)\/>/g)].map(m=>{const a={};for(const p of m[1].matchAll(/([\w:-]+)="([^"]*)"/g))a[p[1]]=decodeXml(p[2]);return a;}); }
function center(bounds){const m=bounds?.match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);return m?[Math.round((+m[1]+ +m[3])/2),Math.round((+m[2]+ +m[4])/2)]:null;}
function findNode(xml,re){
 // Para controles genéricos se admite texto o content-desc.
 return nodes(xml).find(n=>re.test((n.text||"").trim())||re.test((n["content-desc"]||"").trim()));
}
function findTextNode(xml,re){
 // DocumentsUI también incluye el nombre en el content-desc del icono preview.
 // Para seleccionar el archivo, exigir android:id/title y coincidencia en text.
 return nodes(xml).find(n=>n["resource-id"]==="android:id/title" && re.test((n.text||"").trim()));
}
async function tapExactFileText(re,timeout=15000){
 const end=Date.now()+timeout;let lastNode=null;
 while(Date.now()<end){
  const xml=uiDump();const node=findTextNode(xml,re);lastNode=node;
  if(!node){await sleep(400);continue;}
  const p=center(node.bounds);const b=node.bounds?.match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
  if(!p||!b)throw Error("Texto de archivo sin bounds: "+JSON.stringify(node));
  if(Number(b[1])===0&&Number(b[2])===0&&Number(b[3])===0&&Number(b[4])===0){console.log('Elemento fuera del viewport; desplazando hacia su zona: '+re);adb('shell','input','swipe','540','1660','540','520','500');await sleep(600);continue;}
  const top=Number(b[2]),bottom=Number(b[4]);
  if(bottom>1800||p[1]>1780){adb("shell","input","swipe","540","1680","540","650","450");await sleep(500);continue;}
  if(top<75||p[1]<95){adb("shell","input","swipe","540","500","540","1450","450");await sleep(500);continue;}
  console.log("Tocando texto exacto del archivo "+node.text+" en "+p.join(",")+"; bounds="+node.bounds);
  adb("shell","input","tap",String(p[0]),String(p[1]));await sleep(1000);return;
 }
 throw Error("No se pudo tocar el texto exacto del archivo "+re+"; último nodo: "+JSON.stringify(lastNode));
}
async function waitNode(re,timeout=20000){const end=Date.now()+timeout;let last="";while(Date.now()<end){try{last=uiDump();const n=findNode(last,re);if(n)return{xml:last,node:n};}catch{}await sleep(500);}throw Error("No apareció "+re+". Jerarquía: "+last.slice(0,3500));}
async function tapNode(re,timeout=20000){
 const end=Date.now()+timeout;let lastNode=null;
 while(Date.now()<end){
  const xml=uiDump();const node=findNode(xml,re);lastNode=node;
  if(!node){await sleep(400);continue;}
  const p=center(node.bounds);const b=node.bounds?.match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
  if(!p||!b)throw Error("Elemento sin bounds: "+JSON.stringify(node));
  // En WebView, UIAutomator conserva el nodo accesible pero devuelve [0,0][0,0]
  // cuando el summary está fuera del viewport. Hay que desplazar el WebView
  // varias veces hasta que el summary tenga coordenadas reales; nunca tocar 0,0.
  if(b.slice(1).every(v=>Number(v)===0)){
   console.log("Control detectado fuera del viewport; desplazando WebView para hacerlo visible: "+re);
   adb("shell","input","swipe","540","1660","540","520","500");
   await sleep(700);continue;
  }
  const top=Number(b[2]),bottom=Number(b[4]);
  // El encabezado gráfico del Narrador desplaza el botón Importar fuera del
  // área visible. UIAutomator aún puede devolver sus bounds; tocar ahí no
  // activa el control. Desplazamos el WebView hasta que el botón quede visible.
  if(bottom>1800||p[1]>1780){
   console.log("Desplazando pantalla para hacer visible "+re+"; bounds="+node.bounds);
   adb("shell","input","swipe","540","1680","540","650","450");
   await sleep(600);continue;
  }
  if(top<75||p[1]<95){
   adb("shell","input","swipe","540","500","540","1450","450");
   await sleep(600);continue;
  }
  console.log("Tocando "+re+" en "+p.join(",")+"; bounds="+node.bounds);
  adb("shell","input","tap",String(p[0]),String(p[1]));
  await sleep(800);return;
 }
 throw Error("No se pudo tocar "+re+"; último nodo: "+JSON.stringify(lastNode));
}
function escapeRe(s){return s.split(".").join("\\.");}
function countText(xml,re){return nodes(xml).filter(n=>re.test(n.text||"")).length;}
function screenshot(path){fs.writeFileSync(path,adbBytes("exec-out","screencap","-p"));}
async function importSamePackage(){
 await tapNode(/Importar partido de Administración/i);
 const filenameRe=new RegExp(escapeRe(fileName));
 // DocumentsUI cambia el rótulo de navegación entre versiones de Android.
 // Primero detectamos si el archivo ya está visible; si no, abrimos las ubicaciones.
 try { await waitNode(filenameRe,3000); }
 catch {
  // En AOSP DocumentsUI, la pantalla Recent puede mostrar el botón de menú
  // como icono sin etiqueta accesible. Abrimos el cajón por su zona táctil y
  // buscamos la carpeta Downloads/Descargas; conservamos dumps para diagnóstico.
  let current=uiDump();
  let hasDownloads=!!findNode(current,/Downloads|Descargas/i);
  if(!hasDownloads) {
   const navNode=findNode(current,/Show roots|Mostrar raíces|Browse|Examinar/i);
   if(navNode) {
    const p=center(navNode.bounds);
    if(p) adb("shell","input","tap",String(p[0]),String(p[1]));
   } else {
    adb("shell","input","tap","54","105");
   }
   await sleep(700);
   current=uiDump();
   fs.writeFileSync("dist/narrador-android-picker-roots.xml",current);
   console.log("Jerarquía DocumentsUI después de abrir ubicaciones:");
   console.log(JSON.stringify(nodes(current).map(n=>({text:n.text,desc:n["content-desc"],resourceId:n["resource-id"],class:n.class,bounds:n.bounds,clickable:n.clickable})),null,2));
  }
  let folder=findNode(current,/^Downloads$|^Descargas$/i);
  if(!folder) {
   try {
    const dump=await waitNode(/Downloads|Descargas/i,10000);
    current=dump.xml; folder=dump.node;
   } catch (e) {
    current=uiDump();
    fs.writeFileSync("dist/narrador-android-picker-fallo.xml",current);
    const visible=nodes(current).map(n=>({text:n.text,desc:n["content-desc"],resourceId:n["resource-id"],class:n.class,bounds:n.bounds,clickable:n.clickable}));
    console.error("No se encontró la ubicación de descargas. Nodos visibles:",JSON.stringify(visible,null,2));
    throw Error("DocumentsUI no mostró Downloads/Descargas; XML real guardado en dist/narrador-android-picker-fallo.xml. "+e.message);
   }
  }
  if(folder) await tapNode(/^Downloads$|^Descargas$/i,10000);
  else throw Error("DocumentsUI no mostró Downloads/Descargas. XML: "+current.slice(0,8000));
 }
 await tapExactFileText(filenameRe,15000);
 await waitNode(/Tigres vs\.? Varona/i,30000);
 try{await tapNode(/Opciones de jugada y sustituciones/i,5000);}catch{}
 await tapNode(/Ubicación del batazo, historial y herramientas del DT/i,30000);
 const visible=await waitNode(/Jugador E2E/i,15000);
 assert.equal(countText(visible.xml,/SINGLE/g),1,"La secuencia debe mostrar exactamente una jugada SINGLE.");
 assert.match(visible.xml,/Jugador E2E/);
 assert.match(visible.xml,/TIGRES/i);
 assert.match(visible.xml,/VARONA/i);
 assert.match(visible.xml,/Corredor E2E/,"Debe restaurar el corredor y su ubicación.");
 assert.match(visible.xml,/Trayectorias: Corredor E2E: 1B → home \(3 puntos\)/,"Debe mostrar la trayectoria del corredor sin perder puntos.");
 assert.match(visible.xml,/Punto del batazo marcado: 214, 86/,"Debe restaurar visualmente las coordenadas del punto de contacto.");
 assert.match(visible.xml,/Contacto: Línea/,"Debe restaurar el tipo de contacto.");
 assert.match(visible.xml,/Fuerza: Dura/,"Debe restaurar la calidad del contacto.");
 return visible.xml;
}
(async()=>{
 adb("push",fixturePath,"/sdcard/Download/"+fileName);
 assert.ok(adb("shell","pidof",pkg),"Narrador debe estar abierto.");
 console.log("Importando paquete mediante el selector nativo Android...");
 await importSamePackage();
 screenshot("dist/narrador-android-e2e-antes-cierre.png");
 console.log("Cerrando Narrador...");
 adb("shell","am","force-stop",pkg); await sleep(1500);
 adb("shell","monkey","-p",pkg,"-c","android.intent.category.LAUNCHER","1");
 await waitNode(/Importar partido de Administración/i,30000);
 console.log("Reabierto. Reimportando el mismo paquete JSON...");
 await importSamePackage();
 screenshot("dist/narrador-android-e2e-despues-reapertura.png");
 console.log("OK Android UIAutomator: importación, cierre, reapertura y reimportación; una sola jugada visible.");
})().catch(e=>{console.error(e);process.exitCode=1;});
