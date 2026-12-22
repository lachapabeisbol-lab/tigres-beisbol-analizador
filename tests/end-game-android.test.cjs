"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{execFileSync}=require("node:child_process"),WebSocket=require("ws");
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const adb=(...a)=>execFileSync("adb",a,{encoding:"utf8",stdio:["ignore","pipe","pipe"],timeout:15000}).trim();
const shot=p=>fs.writeFileSync(p,execFileSync("adb",["exec-out","screencap","-p"],{stdio:["ignore","pipe","pipe"],maxBuffer:16*1024*1024,timeout:15000}));
let ws,n=0;const pending=new Map();
async function connect(){try{if(ws){ws.removeAllListeners();ws.close()}}catch{}try{adb("forward","--remove","tcp:9223")}catch{}const u=adb("shell","cat","/proc/net/unix"),ids=[...u.matchAll(/webview_devtools_remote_(\d+)/g)].map(x=>x[1]);if(!ids.length)throw Error("No hay socket DevTools del WebView.");adb("forward","tcp:9223","localabstract:webview_devtools_remote_"+ids[ids.length-1]);let t=null;for(let i=0;i<30&&!t;i++){try{t=(await fetch("http://127.0.0.1:9223/json/list").then(r=>r.json())).find(x=>x.type==="page"&&x.webSocketDebuggerUrl)}catch{}if(!t)await wait(300)}if(!t)throw Error("WebView no expuso DevTools.");ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((a,b)=>{ws.once("open",a);ws.once("error",b)});ws.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch{return}if(m.id&&pending.has(m.id)){let p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}})}
function call(method,params={}){return new Promise((resolve,reject)=>{const id=++n,t=setTimeout(()=>{pending.delete(id);reject(Error("Timeout "+method))},12000);pending.set(id,{resolve:v=>{clearTimeout(t);resolve(v)},reject:e=>{clearTimeout(t);reject(e)}});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression){const r=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
async function tap(selector){const r=await ev("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");if(!e)return null;e.scrollIntoView({block:\"center\"});const b=e.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2,d:devicePixelRatio}})()");if(!r)throw Error("No se encontró "+selector);const size=adb("shell","wm","size").match(/(\d+)x(\d+)/),x=Math.round(r.x*r.d),y=Math.round(r.y*r.d);if(!size||x<0||y<0||x>=+size[1]||y>=+size[2])throw Error("Control fuera de pantalla");adb("shell","input","tap",String(x),String(y));await wait(700)}
function data(ended){const id="android-endgame-40-fixture",jugadas=Array.from({length:40},(_,i)=>({id:"play-"+(i+1),secuencia:i+1,inning:Math.floor(i/6)+1,mitad:i%2?"baja":"alta",bateador:"Bateador "+(i+1),resultado:i===39?"home_run":"out",carreras:i===39?1:0}));return {key:"tigres_iscore_analizador_prueba_v1_analizador_"+id,state:{id,partidoId:id,rival:"Rival prueba",fecha:"2026-12-22",mitad:"baja",firstBattingTeam:"Rival",team:"Tigres",variant:"9_con_L_al_turno",inning:7,outs:0,conteo:{b:0,s:0},bases:{first:null,second:null,third:null},marcador:{Tigres:1,Rival:0},lineScore:{Tigres:{7:1},Rival:{7:0}},jugadas,undo:[],batter:"Bateador 1",batterId:"p1",activePlayers:[{id:"p1",name:"Bateador 1",position:"8",order:1}],substitutions:[],pitchCount:0,fieldingActions:[],gameEnded:ended,endedAt:ended?"2026-12-22T10:00:00Z":null},partido:{id,rival:"Rival prueba",fecha:"2026-12-22",estado:"en_curso",visitanteNombre:"TIGRES DE MARIANAO BC",localNombre:"Rival prueba",alineaciones:{visitante:[{jugadorId:"p1",nombre:"Bateador 1",posicion:"CF",orden:1}],local:[]}}}}
async function mount(d,seed=true){const exp="(()=>{const s="+JSON.stringify(d.state)+",p=(" + (seed ? JSON.stringify(d.partido) : "JSON.parse(localStorage.getItem(\"tigres_endgame_android_fixture\")).partido") + "),k="+JSON.stringify(d.key)+";if("+seed+"){localStorage.setItem(k,JSON.stringify(s));localStorage.setItem(\"tigres_endgame_android_fixture\",JSON.stringify({partido:p}));}const c=document.createElement(\"div\");document.body.innerHTML=\"\";document.body.appendChild(c);window.TigresAnotacionIScoreAnalizador.mount(c,p,[{id:\"p1\",nombre:\"Bateador 1\"}],()=>{},()=>{window.__validationCount=(window.__validationCount||0)+1;return true;},{role:\"analizador\",storageNamespace:\"analizador\",onFinalize:r=>{const x=JSON.parse(localStorage.getItem(\"tigres_endgame_android_fixture\"));x.partido.estado=r.estado;localStorage.setItem(\"tigres_endgame_android_fixture\",JSON.stringify(x));return true}})})()";await ev(exp)}
async function verify(key){return ev("(()=>{const s=JSON.parse(localStorage.getItem("+JSON.stringify(key)+")),p=JSON.parse(localStorage.getItem(\"tigres_endgame_android_fixture\")).partido;return{ended:s.gameEnded,status:p.estado,count:s.jugadas.length,unique:new Set(s.jugadas.map(x=>x.id)).size,score:s.marcador,button:document.querySelector(\"#ia-finalize-game\")?.textContent,disabled:document.querySelector(\"#ia-finalize-game\")?.disabled}})()").then(v=>{assert.equal(v.ended,true);assert.equal(v.status,"finalizado");assert.equal(v.count,40);assert.equal(v.unique,40);assert.deepEqual(v.score,{Tigres:1,Rival:0});return v})}
(async()=>{fs.mkdirSync("dist",{recursive:true});await connect();const d=data(false);console.log("Android: tocar END GAME con 40 jugadas y marcador 1-0");await mount(d);await tap("#ia-finalize-game");let v=await verify(d.key);assert.equal(v.button,"PARTIDO FINALIZADO");assert.equal(v.disabled,true);shot("dist/endgame-android-despues-toque.png");console.log("OK toque real "+JSON.stringify(v));
console.log("Android: exportar copia JSON a Descargas mediante el puente nativo");
await ev('document.querySelector("#ia-export").closest("details").open=true');
await tap("#ia-export");
const exportName="Tigres_vs_Rival_prueba_2026-12-22_anotacion_prueba.json";
let listing="",found=false;
for(let attempt=0;attempt<20;attempt++){
 try{listing=adb("shell","ls","-1","/sdcard/Download");found=listing.includes(exportName);}catch{}
 if(found)break;
 await wait(500);
}
assert.equal(found,true,"El botón EXPORTAR COPIA JSON debe guardar el archivo en Descargas Android.");
const exportedBytes=execFileSync("adb",["exec-out","cat","/sdcard/Download/"+exportName],{stdio:["ignore","pipe","pipe"],maxBuffer:8*1024*1024,timeout:15000});
const exported=JSON.parse(exportedBytes.toString("utf8"));
assert.equal(exported.formato,"tigres-iscore-analizador-prueba-v1");
assert.equal(exported.partido.jugadas.length,40);
assert.deepEqual(exported.partido.marcador,{Tigres:1,Rival:0});
fs.writeFileSync("dist/android-export-json-verificado.json",JSON.stringify(exported,null,2));
shot("dist/endgame-android-export-json.png");
console.log("OK exportación nativa "+JSON.stringify({archivo:exportName,jugadas:exported.partido.jugadas.length,marcador:exported.partido.marcador}));
console.log("Android: validar todas las jugadas pendientes con un solo toque");
const validationId="android-validation-bulk-fixture";
const validationState={id:validationId,partidoId:validationId,rival:"Rival prueba",fecha:"2026-12-22",mitad:"alta",firstBattingTeam:"Rival",team:"Tigres",variant:"9_con_L_al_turno",inning:1,outs:0,conteo:{b:0,s:0},bases:{first:null,second:null,third:null},marcador:{Tigres:0,Rival:0},lineScore:{Tigres:{},Rival:{}},jugadas:Array.from({length:3},(_,i)=>({id:"pending-"+(i+1),bateador:"Bateador "+(i+1),resultado:"single",carreras:0,outs:0,ca:0,ci:0,cl:0,cs:0,validado:false,eventoCanonico:{partidoId:validationId,secuencia:i+1,bateador:{id:"p"+(i+1),nombre:"Bateador "+(i+1)}}})),undo:[],batter:"Bateador 1",batterId:"p1",activePlayers:[{id:"p1",name:"Bateador 1"}],substitutions:[],pitchCount:0,fieldingActions:[],gameEnded:false};
const validationPartido={id:validationId,rival:"Rival prueba",fecha:"2026-12-22",estado:"en_curso",visitanteNombre:"TIGRES DE MARIANAO BC",localNombre:"Rival prueba",alineaciones:{visitante:[{jugadorId:"p1",nombre:"Bateador 1",posicion:"CF",orden:1}],local:[]}};
const validationKey="tigres_iscore_analizador_prueba_v1_analizador_"+validationId;
await mount({state:validationState,partido:validationPartido,key:validationKey},true);
await ev('document.querySelector("#ia-validate").closest("details").open=true');
await tap("#ia-validate");
const validationResult=await ev("(()=>{const s=JSON.parse(localStorage.getItem("+JSON.stringify(validationKey)+"));return{count:s.jugadas.length,validated:s.jugadas.filter(j=>j.validado).length,feedback:document.querySelector('#ia-feedback')?.textContent,countCallback:window.__validationCount}})()");
console.log("DIAGNÓSTICO validación masiva:",JSON.stringify(validationResult));
assert.equal(validationResult.count,3);
assert.equal(validationResult.validated,3,"Un toque debe validar todas las jugadas pendientes.");
assert.equal(validationResult.countCallback,3,"El Analizador debe recibir las tres jugadas en la misma acción.");
assert.match(validationResult.feedback,/VALIDACIÓN COMPLETA: 3 jugadas/);
shot("dist/validacion-masiva-android-un-toque.png");
console.log("OK validación masiva "+JSON.stringify(validationResult));
console.log("Android: cierre y reapertura");adb("shell","am","force-stop","com.tigresbeisbol.analizador.prueba213");await wait(1000);adb("shell","monkey","-p","com.tigresbeisbol.analizador.prueba213","-c","android.intent.category.LAUNCHER","1");await wait(2500);await connect();await wait(1200);v=await verify(d.key);shot("dist/endgame-android-despues-reapertura.png");console.log("OK reapertura "+JSON.stringify(v));console.log("Android: reconciliar legado gameEnded=true / estado en_curso");const legacy=data(true);await mount(legacy);v=await verify(legacy.key);assert.equal(v.disabled,true);console.log("OK legado "+JSON.stringify(v));ws.close();console.log("END GAME ANDROID E2E PASS: 40 jugadas, IDs únicos, marcador 1-0, cierre, reapertura y reconciliación.")})().catch(e=>{console.error(e);try{if(ws){ws.removeAllListeners();ws.close();}}catch{}try{adb("forward","--remove","tcp:9223");}catch{}process.exitCode=1});
