"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{execFileSync}=require("node:child_process"),WebSocket=require("ws");
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const adb=(...a)=>execFileSync("adb",a,{encoding:"utf8",stdio:["ignore","pipe","pipe"],timeout:20000}).trim();
const bytes=(...a)=>execFileSync("adb",a,{stdio:["ignore","pipe","pipe"],maxBuffer:16*1024*1024,timeout:20000});
const shot=p=>fs.writeFileSync(p,bytes("exec-out","screencap","-p"));
let ws,seq=0;const pending=new Map(),runtimeErrors=[];
async function connect(){
 // Android puede publicar el socket DevTools unos segundos después de iniciar WebView.
 // Esperar a que exista el socket en vez de fallar con una única lectura temprana.
 const deadline=Date.now()+60000;
 let ids=[],lastTargets=[],lastSocketTable="";
 while(Date.now()<deadline&&!ids.length){
  lastSocketTable=adb("shell","cat","/proc/net/unix");
  ids=[...new Set([...lastSocketTable.matchAll(/webview_devtools_remote_(\d+)/g)].map(x=>x[1]))];
  if(!ids.length)await wait(500);
 }
 if(!ids.length)throw Error("No apareció el socket DevTools del WebView tras 60s. Tabla /proc/net/unix: "+lastSocketTable.slice(-5000));
 let target=null;
 for(const id of ids){
  try{adb("forward","--remove","tcp:9224")}catch{}
  adb("forward","tcp:9224","localabstract:webview_devtools_remote_"+id);
  for(let i=0;i<40&&!target;i++){
   try{
    lastTargets=await fetch("http://127.0.0.1:9224/json/list").then(r=>r.json());
    target=lastTargets.find(x=>x.type==="page"&&x.webSocketDebuggerUrl&&/android-pitcher-test\.html/i.test(x.url||""))
      ||lastTargets.find(x=>x.type==="page"&&x.webSocketDebuggerUrl&&/Game Manager Tigres/i.test(x.title||""));
   }catch{}
   if(!target)await wait(250);
  }
  if(target)break;
 }
 if(!target)throw Error("Socket DevTools encontrado, pero no apareció la pestaña fixture Android. IDs: "+ids.join(",")+"; targets: "+JSON.stringify(lastTargets.map(x=>({title:x.title,url:x.url,type:x.type}))));
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((a,b)=>{ws.once("open",a);ws.once("error",b)});
 ws.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch{return}
  if(m.method==="Runtime.exceptionThrown"){const d=m.params?.exceptionDetails;runtimeErrors.push(d?.exception?.description||d?.text||"Excepción JavaScript");}
  if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}
 });
 await call("Runtime.enable");
}
function call(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{pending.delete(id);reject(Error("Timeout "+method))},15000);pending.set(id,{resolve:v=>{clearTimeout(t);resolve(v)},reject:e=>{clearTimeout(t);reject(e)}});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression){const r=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
async function waitFor(expression,description,timeout=20000){const end=Date.now()+timeout;let last;while(Date.now()<end){try{last=await ev(expression);if(last)return last}catch{}await wait(300)}throw Error("Timeout esperando "+description+"; último valor: "+JSON.stringify(last))}
async function tap(selector){
 const r=await ev("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});const b=e.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2,d:devicePixelRatio,w:b.width,h:b.height}})()");
 if(!r||r.w<=0||r.h<=0)throw Error("No visible: "+selector);
 const size=adb("shell","wm","size").match(/(\d+)x(\d+)/);const x=Math.round(r.x*r.d),y=Math.round(r.y*r.d);
 if(!size||x<0||y<0||x>=+size[1]||y>=+size[2])throw Error("Fuera de pantalla "+selector+" "+JSON.stringify(r));
 adb("shell","input","tap",String(x),String(y));await wait(500);
}
async function setValue(selector,value){
 const ok=await ev("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");if(!e)return false;const proto=e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,"+JSON.stringify(value)+");e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
 if(!ok)throw Error("No se encontró control "+selector);
}
async function main(){
 fs.mkdirSync("dist",{recursive:true});await connect();
 await waitFor("!!document.querySelector('#gm-add')","Game Manager visible");
 assert.match(await ev("document.title"),/Game Manager/);
 shot("dist/game-manager-android-inicio.png");
 await tap("#gm-add");
 await waitFor("!document.querySelector('#gm-form-wrap').hidden","formulario Nuevo partido");
 await setValue("#gm-visitor","halcones");
 await setValue("#gm-local","tigres-marianao");
 await setValue("#gm-variant","10-bd-ba");
 await setValue("#gm-name","Prueba Android Game Manager");
 await ev("document.querySelector('#gm-form').requestSubmit()");
 await waitFor("!!document.querySelector('#gm-lineup-wrap')&&!document.querySelector('#gm-lineup-wrap').hidden","alineación del visitante");
 const positions=["P","2","3","4","5","6","7","8","BD","BA"];
 async function fillSide(side){
  if(side==="local")await tap('.gm-lineup-tabs [data-side="local"]');
  await waitFor("document.querySelector('.gm-lineup-tabs button.active')?.dataset.side==="+JSON.stringify(side),"pestaña "+side);
  for(let i=0;i<10;i++){
   await setValue('[data-player="'+i+'"]',(side==="local"?"tg":"ha")+(i+1));
   await setValue('[data-pos="'+i+'"]',positions[i]);
  }
  const note=await ev("document.querySelector('#gm-validation-note')?.textContent||''");
  if(!/validada/i.test(note)){await tap("#gm-validate");await waitFor("/validada/i.test(document.querySelector('#gm-validation-note')?.textContent||'')","validación "+side)}
 }
 await fillSide("visitante");
 shot("dist/game-manager-android-alineacion-visitante.png");
 await fillSide("local");
 shot("dist/game-manager-android-alineacion-local.png");
 await waitFor("!document.querySelector('#gm-start').disabled","botón Iniciar partido habilitado");
 await tap("#gm-start");
 shot("dist/game-manager-android-despues-iniciar.png");
 await waitFor("!!document.querySelector('#ia-field')||!!window.__gmOpenError","montaje de pantalla iScore o diagnóstico de error",30000);
 const mountError=await ev("window.__gmOpenError||window.__gmLastError||null");
 if(mountError)throw Error("Falló el montaje de iScore: "+mountError+" · errores runtime: "+JSON.stringify(runtimeErrors));
 const game=await ev("window.__gmStarted");
 assert.ok(game,"El Game Manager debe abrir el anotador con el partido creado.");
 assert.equal(game.visitanteNombre,"HALCONES");assert.match(game.localNombre,/TIGRES/i);assert.equal(game.entradas,7);
 shot("dist/game-manager-android-anotador.png");
  await ev("document.querySelector('#ia-field')?.scrollIntoView({block:'center',inline:'center',behavior:'instant'})");await wait(350);
 const controls=await ev("(()=>{const f=document.querySelector('#ia-field'),c=document.querySelector('#ia-contact'),h=document.querySelector('#ia-hardness');if(!f||!c||!h)return null;const a=f.getBoundingClientRect(),b=c.getBoundingClientRect(),d=h.getBoundingClientRect();return{viewport:{w:innerWidth,h:innerHeight},field:{x:a.x,y:a.y,w:a.width,h:a.height},contact:{x:b.x,y:b.y,w:b.width,h:b.height},hardness:{x:d.x,y:d.y,w:d.width,h:d.height},visible:a.width>0&&a.height>0&&b.width>0&&d.width>0}})()");
 assert.ok(controls?.visible,"El terreno, Contacto y Fuerza deben estar visibles en Android.");
  const tapPoint=await ev("(()=>{const e=document.querySelector('#ia-field'),b=e.getBoundingClientRect();for(const fy of [.12,.18,.24,.30,.36,.42,.48,.54,.60,.66,.72,.78,.84])for(const fx of [.12,.18,.24,.30,.36,.42,.48,.54,.60,.66,.72,.78,.84,.90]){const x=b.left+b.width*fx,y=b.top+b.height*fy,h=document.elementFromPoint(x,y);if(h&&(h===e||e.contains(h))&&!h.closest?.('button,[data-base],.ia-homeplate,.ia-contact-tools'))return{x,y,d:devicePixelRatio,fx,fy,hit:h.tagName}}return null})()");
 assert.ok(tapPoint,"Debe encontrarse una zona libre del terreno, sin botones de bases ni paneles superpuestos.");
 const screen=adb("shell","wm","size").match(/(\d+)x(\d+)/),px=Math.round(tapPoint.x*tapPoint.d),py=Math.round(tapPoint.y*tapPoint.d);
 assert.ok(screen&&px>=0&&py>=0&&px<+screen[1]&&py<+screen[2],"El punto táctil del campo debe quedar dentro de la pantalla Android.");
 adb("shell","input","tap",String(px),String(py));await wait(400);
 await setValue("#ia-contact","elevado");await setValue("#ia-hardness","dura");
 shot("dist/game-manager-android-contacto-fuerza.png");
 const state=await ev("(()=>{const k='tigres_iscore_analizador_prueba_v1_android-game-manager-fixture_'+String("+JSON.stringify(game.id)+").replace(/[^a-z0-9_-]/gi,'_');const v=JSON.parse(localStorage.getItem(k));return v?{key:k,state:v}:null})()");
 assert.ok(state,"El panel debe guardar el estado de anotación en el almacenamiento local de prueba.");
 const field=state.state.puntoBatazo;
 assert.ok(field&&Number(field.x)>0,"El toque Android debe registrar coordenadas del batazo.");
 assert.equal(state.state.contactType,"elevado");assert.equal(state.state.hardness,"dura");
 await tap('[data-tab="HIT"]');
 await tap('[data-action="double"]');
 const saved=await ev("(()=>{const v=JSON.parse(localStorage.getItem("+JSON.stringify(state.key)+"));return{plays:v.jugadas,point:v.puntoBatazo,contact:v.contactType,hardness:v.hardness,batter:v.batter}})()");
 assert.equal(saved.plays.length,1,"La jugada debe guardarse una sola vez.");
 assert.ok(saved.plays[0].puntoBatazo&&Number(saved.plays[0].puntoBatazo.x)>0,"La jugada debe conservar el punto exacto.");
 assert.equal(saved.plays[0].accion.contactType,"elevado","La jugada debe conservar el tipo de contacto.");
 assert.equal(saved.plays[0].accion.hardness,"dura","La jugada debe conservar la fuerza.");
 assert.equal(saved.point,null,"El siguiente turno debe limpiar el punto anterior.");
 assert.equal(saved.hardness,"","La fuerza debe limpiarse al cambiar de bateador.");
 shot("dist/game-manager-android-jugada-guardada.png");
 // Verificar lanzador suplente fuera de la alineación: Tigres pasa a fildear.
 await setValue("#ia-team","Rival");
 await ev("document.querySelector('#ia-team').dispatchEvent(new Event('change',{bubbles:true}))");
 await wait(300);
 const reserveOption=await ev("(()=>{const s=document.querySelector('#ia-pitcher');return [...s.options].some(o=>o.value==='tg-reserva'&&o.textContent==='PITCHER-RESERVA')})()");
 assert.equal(reserveOption,true,"El selector de pitcher debe incluir la nómina completa, incluso PITCHER-RESERVA fuera del lineup.");
 await setValue("#ia-pitcher","tg-reserva");
 await ev("document.querySelector('#ia-pitcher').dispatchEvent(new Event('change',{bubbles:true}))");
 const reserveState=await ev("(()=>{const k='tigres_iscore_analizador_prueba_v1_android-game-manager-fixture_'+String("+JSON.stringify(game.id)+").replace(/[^a-z0-9_-]/gi,'_');return JSON.parse(localStorage.getItem(k))})()");
 assert.equal(reserveState.pitcherId,"tg-reserva","Debe guardar el pitcher suplente seleccionado.");
 shot("dist/game-manager-android-pitcher-reserva.png");
 // Recorrer cuatro cambios de mitad para confirmar el paso hasta la tercera entrada.
 await tap('[data-tab="EXTRA"]');
 for(let i=0;i<4;i++) await tap('[data-action="endinning"]');
 const inningState=await ev("(()=>{const k='tigres_iscore_analizador_prueba_v1_android-game-manager-fixture_'+String("+JSON.stringify(game.id)+").replace(/[^a-z0-9_-]/gi,'_');const s=JSON.parse(localStorage.getItem(k));return{inning:s.inning,half:s.mitad}})()");
 assert.equal(inningState.inning,3,"El partido debe avanzar hasta la tercera entrada tras cuatro cambios de mitad.");
 shot("dist/game-manager-android-tercera-entrada.png");
 fs.writeFileSync("dist/game-manager-android-result.json",JSON.stringify({ok:true,partido:{id:game.id,visitante:game.visitanteNombre,local:game.localNombre,entradas:game.entradas},controls,tap:{x:px,y:py},jugada:saved.plays[0]},null,2));
 console.log("OK ANDROID GAME MANAGER: creación de partido, alineaciones, apertura iScore, controles visibles, toque real del terreno, contacto/fuerza y persistencia de jugada.");
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{try{ws?.close()}catch{}});
