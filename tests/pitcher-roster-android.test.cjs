"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{execFileSync}=require("node:child_process"),WebSocket=require("ws");
const out="dist";
const adb=(...a)=>{
 const label=a.join(" "); const started=Date.now();
 console.log("[ADB START] "+label);
 try {
  const result=execFileSync("adb",a,{encoding:"utf8",stdio:["ignore","pipe","pipe"],timeout:12000});
  console.log("[ADB OK +"+(Date.now()-started)+"ms] "+label);
  return result.trim();
 } catch(e) {
  console.error("[ADB FAIL +"+(Date.now()-started)+"ms] "+label+" status="+e.status+" signal="+e.signal+" message="+e.message);
  throw e;
 }
};
const bytes=(...a)=>{
 const label=a.join(" "); const started=Date.now();
 console.log("[ADB-BYTES START] "+label);
 try {
  const result=execFileSync("adb",a,{stdio:["ignore","pipe","pipe"],timeout:15000});
  console.log("[ADB-BYTES OK +"+(Date.now()-started)+"ms] "+label);
  return result;
 } catch(e) {
  console.error("[ADB-BYTES FAIL +"+(Date.now()-started)+"ms] "+label+" status="+e.status+" signal="+e.signal+" message="+e.message);
  throw e;
 }
};
let cdp=null,cdpId=0;
const cdpPending=new Map();
async function connectWebViewCDP(){
 console.log("[CDP] buscando socket DevTools del WebView");
 const unix=adb("shell","cat","/proc/net/unix");
 const pids=[...unix.matchAll(/webview_devtools_remote_(\d+)/g)].map(m=>m[1]);
 if(!pids.length)throw Error("No apareció el socket DevTools del WebView de la APK debug.");
 const pid=pids[pids.length-1];
 adb("forward","tcp:9222","localabstract:webview_devtools_remote_"+pid);
 let target=null;
 for(let i=0;i<30&&!target;i++){try{const list=await fetch("http://127.0.0.1:9222/json/list").then(r=>r.json());target=list.find(x=>x.type==="page"&&x.webSocketDebuggerUrl);}catch(_){}if(!target)await wait(300);}
 if(!target)throw Error("DevTools no publicó una página WebView para la prueba Android.");
 cdp=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error("WebSocket DevTools no abrió en 12s.")),12000);
  cdp.once("open",()=>{clearTimeout(timer);console.log("[CDP] WebSocket abierto");resolve();});
  cdp.once("error",error=>{clearTimeout(timer);reject(error);});
 });
 cdp.on("message",raw=>{let msg;try{msg=JSON.parse(raw.toString())}catch{return;}if(msg.id&&cdpPending.has(msg.id)){const p=cdpPending.get(msg.id);cdpPending.delete(msg.id);msg.error?p.reject(Error(msg.error.message)):p.resolve(msg.result);}});
}
function cdpCall(method,params={}){
 return new Promise((resolve,reject)=>{
  const id=++cdpId, started=Date.now();
  const timer=setTimeout(()=>{
   cdpPending.delete(id);
   console.error("[CDP TIMEOUT +"+(Date.now()-started)+"ms] "+method+" id="+id);
   reject(Error("DevTools agotó 12s en "+method+" (id="+id+")."));
  },12000);
  cdpPending.set(id,{
   resolve:value=>{clearTimeout(timer);console.log("[CDP OK +"+(Date.now()-started)+"ms] "+method+" id="+id);resolve(value);},
   reject:error=>{clearTimeout(timer);reject(error);}
  });
  try { cdp.send(JSON.stringify({id,method,params}),error=>{
   if(error){clearTimeout(timer);cdpPending.delete(id);reject(error);}
  }); } catch(error) {clearTimeout(timer);cdpPending.delete(id);reject(error);}
 });
}
async function evaluate(expression){const response=await cdpCall("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(response.exceptionDetails)throw Error(response.exceptionDetails.text||"Error al evaluar DOM del WebView.");return response.result?.value;}
async function tapDom(selector){
 console.log("[DOM TAP START] "+selector);
 const rect=await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)return null;el.scrollIntoView({block:"center",inline:"center"});const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,dpr:window.devicePixelRatio,width:window.innerWidth,height:window.innerHeight}})()`);
 if(!rect)throw Error("No existe el control WebView: "+selector);
 await wait(250);
 const x=Math.round(rect.x*rect.dpr),y=Math.round(rect.y*rect.dpr);
 const size=adb("shell","wm","size").match(/(\d+)x(\d+)/);
 if(!size||x<0||y<0||x>=Number(size[1])||y>=Number(size[2]))throw Error("Coordenadas WebView fuera de pantalla para "+selector+": "+JSON.stringify({x,y,rect,size:size?.[0]}));
 adb("shell","input","tap",String(x),String(y));await wait(650);return {x,y,rect};
}
async function readScoreboard(){return evaluate(`(()=>({inning:document.querySelector("#ia-inning")?.textContent?.trim(),half:document.querySelector("#ia-half")?.textContent?.trim(),outs:document.querySelector("#ia-outs")?.textContent?.trim(),actions:!!document.querySelector('button[data-action="out"]'),screen:document.querySelector("#ia-actions")?.dataset.screen,sequence:!!document.querySelector("#ia-out-sequence")}))()`);}

const wait=ms=>new Promise(r=>setTimeout(r,ms));
function dump(){adb("shell","uiautomator","dump","--compressed","/sdcard/pitcher-test.xml");return adb("shell","cat","/sdcard/pitcher-test.xml");}
function nodes(xml){return [...xml.matchAll(/<node[^>]*>/g)].map(m=>{const a={};for(const p of m[0].matchAll(/([a-zA-Z0-9_:-]+)="([^"]*)"/g))a[p[1]]=p[2].replace(/&amp;/g,"&").replace(/&quot;/g,'"');return a;});}
function bounds(b){const m=(b||"").match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);return m?m.slice(1).map(Number):null;}
function center(b){const m=bounds(b);return m?[Math.round((m[0]+m[2])/2),Math.round((m[1]+m[3])/2)]:null;}
async function waitFor(re,ms=15000){const end=Date.now()+ms;let xml="";while(Date.now()<end){xml=dump();if(re.test(xml))return xml;await wait(400);}throw Error("No apareció "+re+"; XML="+xml.slice(0,4000));}
async function tap(re){const end=Date.now()+12000;while(Date.now()<end){const xml=dump(),n=nodes(xml).find(x=>re.test(x.text||"")||re.test(x["content-desc"]||""));if(n){const p=center(n.bounds);if(p){adb("shell","input","tap",String(p[0]),String(p[1]));await wait(700);return;}}await wait(300);}throw Error("No se encontró control tocable "+re);}
async function tapButtonExact(label){const end=Date.now()+12000;while(Date.now()<end){const xml=dump(),n=nodes(xml).find(x=>x.class==="android.widget.Button"&&x.clickable==="true"&&(x.text||"").trim()===label&&x.enabled==="true");if(n){const p=center(n.bounds);if(!p)throw Error("El botón "+label+" no tiene coordenadas");adb("shell","input","tap",String(p[0]),String(p[1]));await wait(900);return dump();}await wait(300);}throw Error("No se encontró botón Android exacto "+label);}
async function revealText(re,ms=12000){const end=Date.now()+ms;while(Date.now()<end){const xml=dump();if(re.test(xml))return xml;const web=nodes(xml).find(x=>x.class==="android.webkit.WebView"&&x.scrollable==="true");const box=bounds(web?.bounds);if(box){const x=Math.round((box[0]+box[2])/2),y1=Math.round(box[1]+(box[3]-box[1])*0.82),y2=Math.round(box[1]+(box[3]-box[1])*0.28);adb("shell","input","swipe",String(x),String(y1),String(x),String(y2),"500");}await wait(500);}const xml=dump();fs.writeFileSync(out+"/pitcher-android-out-controls.xml",xml);fs.writeFileSync(out+"/pitcher-android-out-controls.png",bytes("exec-out","screencap","-p"));throw Error("El control no quedó visible tras desplazar la pantalla Android: "+xml.slice(-3500));}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 let xml=await waitFor(/Seleccionar lanzador de la nómina/);
 fs.writeFileSync(out+"/pitcher-android-antes-seleccion.png",bytes("exec-out","screencap","-p"));
 await tap(/Seleccionar lanzador de la nómina/);
 let reserve=null;
 const end=Date.now()+15000;
 while(Date.now()<end){
   xml=dump();
   reserve=nodes(xml).find(x=>(x.text||"").includes("PITCHER FUERA DE ALINEACIÓN"));
   if(reserve)break;
   const list=nodes(xml).find(x=>x.class==="android.widget.ListView"&&x.scrollable==="true");
   const box=bounds(list?.bounds);
   if(box){
     const x=Math.round((box[0]+box[2])/2);
     const y1=Math.round(box[1]+(box[3]-box[1])*0.75);
     const y2=Math.max(box[1]+30,y1-250);
     adb("shell","input","swipe",String(x),String(y1),String(x),String(y2),"450");
   }
   await wait(450);
 }
 if(!reserve)throw Error("El lanzador de reserva no apareció tras desplazar el selector: "+xml.slice(-2500));
 assert.match(xml,/Titular Tigres 1/,"El selector debe incluir la alineación defensiva de Tigres.");
 const pos=center(reserve.bounds);
 if(!pos)throw Error("La opción de reserva no tiene límites táctiles.");
 adb("shell","input","tap",String(pos[0]),String(pos[1])); await wait(900);
 xml=await waitFor(/SELECCIONADO: PITCHER FUERA DE ALINEACIÓN/);
 assert.match(xml,/SELECCIONADO: PITCHER FUERA DE ALINEACIÓN/);
 fs.writeFileSync(out+"/pitcher-android-seleccionado.png",bytes("exec-out","screencap","-p"));
 // Reproducir outs reales mediante los controles visibles de la pantalla.
 // UIAutomator no expone siempre los resource-id internos del WebView: se usa
 // la etiqueta visible y el EditText real que aparece junto a ella.
 await connectWebViewCDP();
 await tapDom('button[data-tab="PITCH"]');
 async function recordOut(index){
   console.log("[OUT "+index+"/12] abrir acción OUT");
   await tapDom('button[data-action="out"]');
   let ui=await readScoreboard();
   if(!ui.sequence||ui.screen!=="out-entry")throw Error("El toque Android real no abrió la transición «Secuencia defensiva»: "+JSON.stringify(ui));
   console.log("[OUT "+index+"/12] completar Secuencia defensiva");
   await tapDom("#ia-out-sequence");
   adb("shell","input","text","F7");
   console.log("[OUT "+index+"/12] confirmar OUT");
   await tapDom("#ia-out-confirm");
   await wait(500);
   ui=await readScoreboard();
   if(ui.sequence||ui.screen!=="actions"){const feedback=await evaluate(`document.querySelector("#ia-feedback")?.textContent?.trim()||""`);throw Error("El formulario OUT no regresó a los controles de anotación tras confirmar: "+JSON.stringify({ui,feedback}));}
   console.log("[OUT "+index+"/12] confirmado: "+JSON.stringify(ui));
   return ui;
 }
 for(let i=0;i<12;i++){
   await recordOut(i+1);
   if(i===5){
     const ui=await readScoreboard();
     if(ui.inning!=="2"||ui.half!=="▲")throw Error("Tras seis outs no se pudo continuar en la alta de la segunda entrada: "+JSON.stringify(ui));
     fs.writeFileSync(out+"/inning-android-segunda-entrada.png",bytes("exec-out","screencap","-p"));
   }
   if(i===8){
     const ui=await readScoreboard();
     if(ui.inning!=="2"||ui.half!=="▼")throw Error("No se pudo continuar en la baja de la segunda entrada: "+JSON.stringify(ui));
     fs.writeFileSync(out+"/inning-android-segunda-baja.png",bytes("exec-out","screencap","-p"));
   }
 }
 const finalUi=await readScoreboard();
 if(finalUi.inning!=="3"||finalUi.half!=="▲"||!finalUi.actions)throw Error("La anotación no avanzó a la alta de la tercera entrada o perdió el control OUT: "+JSON.stringify(finalUi));
 fs.writeFileSync(out+"/inning-android-tercera-entrada.png",bytes("exec-out","screencap","-p"));
 cdp?.close();
 console.log("OK Android UIAutomator: lanzador fuera de alineación seleccionado y doce outs registrados hasta la alta de la tercera entrada.");
})().catch(e=>{console.error(e);process.exitCode=1;});
