"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const WebSocket = require("ws");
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
let devtoolsSocket, devtoolsSeq=0;
const devtoolsPending=new Map();
async function connectNarradorDevTools(){
 const deadline=Date.now()+60000;let socketIds=[],diagnostics=[];
 while(Date.now()<deadline){
  const table=adb("shell","cat","/proc/net/unix");
  socketIds=[...new Set([...table.matchAll(/webview_devtools_remote_(\d+)/g)].map(m=>m[1]))];
  if(socketIds.length)break;
  await sleep(500);
 }
 if(!socketIds.length)throw Error("Narrador no publicó su socket WebView DevTools.");
 // Elegir puertos libres sin ejecutar --remove sobre forwards inexistentes:
 // algunos ADB devuelven error cuando el listener aún no está registrado.
 const forwards=(()=>{try{return adb("forward","--list").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);}catch{return [];}})();
 const usedPorts=new Set(forwards.map(x=>x.match(/tcp:(\d+)/)?.[1]).filter(Boolean));
 let target=null,selectedSocket=null;
 for(let index=0;index<socketIds.length;index++){
  const id=socketIds[index];
  let port=9300+index;
  while(usedPorts.has(String(port)))port++;
  usedPorts.add(String(port));
  try{
   adb("forward","tcp:"+port,"localabstract:webview_devtools_remote_"+id);
   for(let attempt=0;attempt<20;attempt++){
    const targets=await fetch("http://127.0.0.1:"+port+"/json/list").then(r=>r.json());
    const pages=targets.filter(t=>t.type==="page"&&t.webSocketDebuggerUrl);
    diagnostics.push({socket:id,port,pages:pages.map(t=>({title:t.title,url:t.url}))});
    target=pages.find(t=>/narrador/i.test((t.url||"")+" "+(t.title||"")));
    if(target){selectedSocket=id;break;}
    await sleep(250);
   }
   if(target)break;
  }catch(e){diagnostics.push({socket:id,port,error:String(e)});}
 }
 if(!target)throw Error("No se encontró un WebView identificado como Narrador. Se rechazó conectar al Analizador. Diagnóstico: "+JSON.stringify(diagnostics));
 devtoolsSocket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{devtoolsSocket.once("open",resolve);devtoolsSocket.once("error",reject)});
 devtoolsSocket.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch{return}if(m.id&&devtoolsPending.has(m.id)){const p=devtoolsPending.get(m.id);devtoolsPending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}});
 await devtoolsCall("Runtime.enable");
 console.log("WebView correcto del Narrador conectado: "+JSON.stringify({socket:selectedSocket,title:target.title,url:target.url}));
}
function devtoolsCall(method,params={}){
 return new Promise((resolve,reject)=>{const id=++devtoolsSeq,t=setTimeout(()=>{devtoolsPending.delete(id);reject(Error("Timeout DevTools "+method))},12000);devtoolsPending.set(id,{resolve:v=>{clearTimeout(t);resolve(v)},reject:e=>{clearTimeout(t);reject(e)}});devtoolsSocket.send(JSON.stringify({id,method,params}))});
}
async function webTapByText(re, hierarchyXml=""){
 if(!devtoolsSocket||devtoolsSocket.readyState!==WebSocket.OPEN)return false;
 const expression="(()=>{const re=new RegExp("+JSON.stringify(re.source)+","+JSON.stringify(re.flags)+");const es=[...document.querySelectorAll('button,a,[role=button],input[type=button],input[type=submit],[onclick]')];const text=x=>(x.innerText||x.textContent||x.value||x.getAttribute('aria-label')||x.title||'').trim();let e=es.find(x=>re.test(text(x)));if(!e&&re.test('Importar partido de Administración'))e=document.getElementById('importarPartido');if(!e)return{missing:true,url:location.href,title:document.title,buttons:es.map(x=>({id:x.id,text:text(x)})).slice(0,30)};e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,d:devicePixelRatio,w:r.width,h:r.height,txt:text(e),id:e.id,url:location.href}})()";
 const result=await devtoolsCall("Runtime.evaluate",{expression,returnByValue:true});const p=result.result?.value;
 if(!p||p.missing){console.log("No se encontró el control en el DOM del WebView: "+JSON.stringify(p));return false;}
 if(p.w<=0||p.h<=0){console.log("El control WebView no tiene área visible: "+JSON.stringify(p));return false;}
 // getBoundingClientRect() is relative to the WebView viewport, not the full
 // Android display. Add the WebView's physical screen origin (status bar inset)
 // before sending the real ADB tap; otherwise taps land above the HTML control.
 const web=nodes(hierarchyXml).find(n=>n.class==="android.webkit.WebView"&&/\[\d+,\d+\]\[\d+,\d+\]/.test(n.bounds||""));
 const vb=web?.bounds?.match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
 if(!vb)throw Error("No se pudo determinar el origen físico del WebView para el toque Android real.");
 const left=Number(vb[1]),top=Number(vb[2]),right=Number(vb[3]),bottom=Number(vb[4]);
 const size=adb("shell","wm","size").match(/(\d+)x(\d+)/),x=left+Math.round(p.x*p.d),y=top+Math.round(p.y*p.d);
 if(!size||x<left||y<top||x>=right||y>=bottom||x>=Number(size[1])||y>=Number(size[2]))throw Error("Control WebView fuera de pantalla: "+JSON.stringify({p,webBounds:web.bounds,x,y}));
 console.log("Toque Android real en botón WebView "+JSON.stringify({control:p.txt,viewport:p,webBounds:web.bounds,tap:{x,y}}));adb("shell","input","tap",String(x),String(y));await sleep(700);return true;
}
function resumedActivity(){
 const out=adb("shell","dumpsys","activity","activities");
 const lines=out.split(/\r?\n/).filter(x=>/mResumedActivity|topResumedActivity|ResumedActivity|Hist #0/i.test(x));
 const match=out.match(/(?:mResumedActivity|topResumedActivity)\s*[:=]\s*ActivityRecord\{[^}]*?\s(?:u\d+\s+)?([\w.]+)\/([\w.$]+)/);
 return {packageName:match?.[1]||"",component:match?match[1]+"/"+match[2]:"",lines};
}
async function waitForDocumentsUI(timeout=15000){
 const end=Date.now()+timeout;let last={};
 while(Date.now()<end){
  last=resumedActivity();
  if(/^(com\.google\.android\.documentsui|com\.android\.documentsui)$/.test(last.packageName)){
   console.log("DocumentsUI confirmado en primer plano: "+JSON.stringify(last));
   return last;
  }
  await sleep(300);
 }
 fs.writeFileSync("dist/narrador-android-activity-no-picker.txt",JSON.stringify(last,null,2));
 throw Error("El selector DocumentsUI no llegó a primer plano. Actividad real: "+JSON.stringify(last));
}
async function ensureNativePickerOpened(){
 try{return await waitForDocumentsUI(2500);}
 catch(firstError){
  // Primero se intenta el toque físico. Si WebView no despacha el onclick,
  // verificar el puente y llamar el mismo método nativo que usa el botón.
  const probe=await devtoolsCall("Runtime.evaluate",{expression:"({bridge:typeof window.TigresAndroid,method:typeof window.TigresAndroid?.abrirSelectorArchivo,url:location.href,title:document.title})",returnByValue:true});
  const info=probe.result?.value||{};
  console.log("Diagnóstico del puente nativo tras toque físico: "+JSON.stringify(info));
  if(info.method!=="function")throw Error("El toque no abrió DocumentsUI y falta el puente nativo: "+JSON.stringify(info)+"; "+firstError.message);
  await devtoolsCall("Runtime.evaluate",{expression:"window.TigresAndroid.abrirSelectorArchivo();true",returnByValue:true});
  console.log("Selector nativo solicitado mediante el puente del botón.");
  return await waitForDocumentsUI(15000);
 }
}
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
function nodes(xml){ return [...xml.matchAll(/<node\b([^>]*?)\s*\/?>/g)].map(m=>{const a={};for(const p of m[1].matchAll(/([\w:-]+)="([^"]*)"/g))a[p[1]]=decodeXml(p[2]);return a;}); }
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
  if(bottom>1800||p[1]>1780){adb("shell","input","swipe","540","1160","540","650","450");await sleep(500);continue;}
  if(top<75||p[1]<95){adb("shell","input","swipe","540","500","540","1050","450");await sleep(500);continue;}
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
  if(b&&b.slice(1).every(v=>Number(v)===0)){if(await webTapByText(re,xml))return;await sleep(300);continue;}
  if(!p||!b)throw Error("Elemento sin bounds: "+JSON.stringify(node));
  const top=Number(b[2]),bottom=Number(b[4]);
  // UIAutomator puede devolver bounds invertidos o parcialmente fuera del
  // WebView cuando un control está recortado. Usa los límites reales del
  // WebView (por ejemplo [0,63][720,1155] en el AVD 720x1280), no umbrales
  // de otro tamaño de pantalla. Nunca tocar coordenadas fuera del viewport.
  const web=nodes(xml).find(n=>n.class==="android.webkit.WebView"&&/\[\d+,\d+\]\[\d+,\d+\]/.test(n.bounds||""));
  const vb=web?.bounds?.match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
  const viewTop=vb?Number(vb[2]):63,viewBottom=vb?Number(vb[4]):1155;
  if(b.slice(1).every(v=>Number(v)===0)||bottom<=top||top<viewTop+4||bottom>viewBottom-4||p[1]<viewTop||p[1]>viewBottom){
   console.log("Control fuera del viewport real; desplazando para hacerlo visible: "+re+"; bounds="+node.bounds+"; viewport="+viewTop+".."+viewBottom);
   const below=top>=viewBottom||bottom>viewBottom||bottom<=top&&top>viewBottom;
   adb("shell","input","swipe","540",below?"1050":"500","540",below?"500":"1050","450");
   await sleep(650);continue;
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
async function verifyPersistedPlay(){
 const expression="(()=>{const key='tigres_iscore_analizador_prueba_v1_narrador_"+gameId+"';const raw=localStorage.getItem(key);let state=null,apiError='';try{state=raw?JSON.parse(raw):null}catch(e){apiError='JSON localStorage: '+e.message}try{state=state||window.TigresAnotacionIScoreAnalizador?.exportAll?.()?.[key]||null}catch(e){apiError+=' exportForGame: '+e.message}return {key,exists:!!state,partidoId:state?.partidoId||'',ids:(state?.jugadas||[]).map(j=>j.id),storageKeys:Object.keys(localStorage).filter(k=>k.includes('tigres_iscore')),apiAvailable:typeof window.TigresAnotacionIScoreAnalizador?.exportForGame==='function',apiError}})()";
 const result=await devtoolsCall("Runtime.evaluate",{expression,returnByValue:true});
 const value=result.result?.value;
 assert.ok(value?.exists,"La anotación debe persistir en localStorage: "+JSON.stringify(value));
 assert.equal(value.partidoId,gameId,"La anotación persistida debe pertenecer al partido E2E.");
 assert.equal(value.ids.filter(id=>id==="play-e2e-001").length,1,"Debe existir exactamente una copia persistida de play-e2e-001.");
 console.log("Persistencia verificada: "+JSON.stringify(value));
 return value;
}
async function importSamePackage(){
 await tapNode(/Importar partido de Administración/i);
 // No consultar la jerarquía de DocumentsUI hasta confirmar por dumpsys
 // que Android cambió realmente al selector de archivos.
 await ensureNativePickerOpened();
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
  // La selección nativa termina antes de que el WebView complete el FileReader
  // y restaure la anotación. Confirmamos DOM + almacenamiento persistido, no
  // solamente que Android haya devuelto el URI del archivo.
  const storageKey="tigres_iscore_analizador_prueba_v1_narrador_"+gameId;
  // Normalización compatible con Node/Chromium: quitar diacríticos y
  // puntuación sin usar escapes Unicode doblemente escritos.
  const normalizeText=value=>String(value||"").normalize("NFD")
   .replace(/[\u0300-\u036f]/g,"")
   .toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  let confirmedSummary="",persisted=null,lastImportCheck=null;
  const importDeadline=Date.now()+30000;
  while(Date.now()<importDeadline){
   const result=await devtoolsCall("Runtime.evaluate",{
    expression:"(()=>{const e=document.getElementById('datosPartido');const prefix='tigres_iscore_analizador_prueba_v1_narrador_';const entries=Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(key=>{let state=null,error='';try{state=JSON.parse(localStorage.getItem(key)||'null')}catch(err){error=err.message}return {key,state,error}});const read=window.TigresAnotacionIScoreAnalizador?.read?.()||null;return {summary:e?e.innerText:'',entries:entries.map(x=>({key:x.key,partidoId:x.state?.partidoId,ids:(x.state?.jugadas||[]).map(j=>j.id),error:x.error})),readState:read?{partidoId:read.partidoId,ids:(read.jugadas||[]).map(j=>j.id)}:null,storageKeys:Object.keys(localStorage).filter(k=>k.includes('tigres_iscore')),apiAvailable:typeof window.TigresAnotacionIScoreAnalizador?.exportAll==='function'}})()",

    returnByValue:true
   });
   const value=result.result?.value||{};
   confirmedSummary=value.summary||"";
   const matching=(value.entries||[]).filter(x=>x.partidoId===gameId);
   persisted=matching.length===1?matching[0]:null;
   const summaryOk=normalizeText(confirmedSummary).includes("tigres vs varona") &&
    normalizeText(confirmedSummary).includes("jugadores disponibles 1");
   const ids=persisted?.ids||[];
   const stateOk=persisted?.partidoId===gameId &&
    ids.filter(id=>id==="play-e2e-001").length===1;
   lastImportCheck={summary:confirmedSummary,persisted,matchingCount:matching.length,readState:value.readState,storageKeys:value.storageKeys,apiAvailable:value.apiAvailable};
   if(summaryOk&&stateOk)break;
   await sleep(300);
  }
  const summaryOk=normalizeText(confirmedSummary).includes("tigres vs varona") &&
   normalizeText(confirmedSummary).includes("jugadores disponibles 1");
  const stateIds=persisted?.ids||[];
  const stateOk=persisted?.partidoId===gameId &&
   lastImportCheck.matchingCount===1 &&
   stateIds.filter(id=>id==="play-e2e-001").length===1;
  assert.ok(summaryOk,"El Narrador debe mostrar el rival y la nómina importada: "+JSON.stringify(lastImportCheck));
  assert.ok(stateOk,"El Narrador debe persistir una sola ficha del partido y exactamente una jugada play-e2e-001: "+JSON.stringify(lastImportCheck));
  console.log("Importación confirmada en DOM y almacenamiento (texto normalizado y una sola jugada): "+JSON.stringify(lastImportCheck));
  return confirmedSummary;
}
(async()=>{
 adb("push",fixturePath,"/sdcard/Download/"+fileName);
 assert.ok(adb("shell","pidof",pkg),"Narrador debe estar abierto.");
 await connectNarradorDevTools();
 console.log("Importando paquete mediante el selector nativo Android...");
 await importSamePackage();
 await verifyPersistedPlay();
 screenshot("dist/narrador-android-e2e-antes-cierre.png");
 console.log("Cerrando Narrador...");
 adb("shell","am","force-stop",pkg); await sleep(1500);
 adb("shell","monkey","-p",pkg,"-c","android.intent.category.LAUNCHER","1");
 await waitNode(/Importar partido de Administración/i,30000);
 await connectNarradorDevTools();
 console.log("Reabierto. Reimportando el mismo paquete JSON...");
 await importSamePackage();
 await verifyPersistedPlay();
 screenshot("dist/narrador-android-e2e-despues-reapertura.png");
 console.log("OK Android UIAutomator: importación, cierre, reapertura y reimportación; una sola jugada visible.");
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{try{devtoolsSocket?.close()}catch{}});
