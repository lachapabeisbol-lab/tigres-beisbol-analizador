"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {execFileSync}=require("node:child_process");
const WebSocket=require("ws");
const pkg="com.tigresbeisbol.analizador.prueba213";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function adb(...args){return execFileSync("adb",args,{encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();}
let socket,seq=0;
const pending=new Map();
function call(method,params={}){
 return new Promise((resolve,reject)=>{
  const id=++seq,t=setTimeout(()=>{pending.delete(id);reject(Error("Timeout DevTools "+method));},12000);
  pending.set(id,{resolve:v=>{clearTimeout(t);resolve(v);},reject:e=>{clearTimeout(t);reject(e);}});
  socket.send(JSON.stringify({id,method,params}));
 });
}
async function main(){
 fs.mkdirSync("dist",{recursive:true});
 const pid=adb("shell","pidof",pkg).split(/\s+/)[0];
 assert.ok(pid,"Analizador no está ejecutándose en el emulador.");
 adb("forward","tcp:9337","localabstract:webview_devtools_remote_"+pid);
 let target=null;
 for(let i=0;i<40&&!target;i++){
  try{const pages=await fetch("http://127.0.0.1:9337/json/list").then(r=>r.json());target=pages.find(p=>p.type==="page"&&p.webSocketDebuggerUrl);}catch{}
  if(!target)await sleep(500);
 }
 assert.ok(target,"No se encontró el WebView de Analizador para la prueba visual.");
 socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.once("open",resolve);socket.once("error",reject);});
 socket.on("message",raw=>{let msg;try{msg=JSON.parse(raw);}catch{return;}if(msg.id&&pending.has(msg.id)){const p=pending.get(msg.id);pending.delete(msg.id);msg.error?p.reject(Error(msg.error.message)):p.resolve(msg.result);}});
 await call("Runtime.enable");
 const setup="(()=>{if(!window.TigresAnotacionIScoreAnalizador||typeof window.TigresAnotacionIScoreAnalizador.mount!=='function')return {error:'El módulo iScore no está disponible',url:location.href,title:document.title};let host=document.getElementById('tigres-android-layout-e2e');if(!host){host=document.createElement('div');host.id='tigres-android-layout-e2e';document.body.appendChild(host);}Object.assign(host.style,{position:'fixed',inset:'0',zIndex:'2147483647',width:'100vw',height:'100dvh',overflow:'auto',background:'#080f20'});const positions=['P','C','1B','2B','3B','SS','LF','CF','RF'];const first=['Luis','Carlos','Misael','Jorge','Raul','Pedro','Ivan','Mario','Ernesto'];const tigres=positions.map((p,i)=>({id:'t'+(i+1),nombre:first[i]+' Tigre',posicion:p,orden:i+1}));const rival=positions.map((p,i)=>({id:'r'+(i+1),nombre:'Rival '+p,posicion:p,orden:i+1}));const game={id:'android-layout-only-20261228',rival:'Varona',fecha:'2026-12-28',visitanteNombre:'Tigres de Marianao BC',localNombre:'Varona',alineaciones:{visitante:tigres.map(x=>({jugadorId:x.id,nombre:x.nombre,posicion:x.posicion,orden:x.orden})),local:rival.map(x=>({jugadorId:x.id,nombre:x.nombre,posicion:x.posicion,orden:x.orden}))},varianteAlineacionCanonica:'9_con_L_al_turno',carrerasTigres:3,carrerasRival:2};window.TigresAnotacionIScoreAnalizador.mount(host,game,tigres,()=>{},()=>true,{role:'analizador',storageNamespace:'android-layout-e2e',onFinalize:()=>true});return {ok:true,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},url:location.href,title:document.title};})()";
 const mounted=await call("Runtime.evaluate",{expression:setup,returnByValue:true,awaitPromise:true});
 const setupValue=mounted.result?.value;
 assert.ok(setupValue?.ok,"No se pudo montar la pantalla iScore: "+JSON.stringify(setupValue));
 await sleep(1200);
 const measure="(()=>{const rect=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom,visible:!!(r.width&&r.height&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden')};};const styles=s=>{const e=document.querySelector(s);if(!e)return null;const c=getComputedStyle(e);return {display:c.display,pointerEvents:c.pointerEvents,visibility:c.visibility};};const box=(a,b)=>a&&b&&a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y;const q={viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},score:rect('.ia-score'),diamond:rect('.ia-diamond'),side:rect('.ia-side-panel'),board:rect('.ia-scoreboard'),contact:rect('.ia-contact-tools'),bases:[...document.querySelectorAll('.ia-diamond>[data-base]')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}}),contactInsideDiamond:!!document.querySelector('.ia-contact-tools')?.closest('.ia-diamond'),inning:rect('.ia-inning-line'),tabs:rect('.ia-tabs'),actions:rect('.ia-actions'),ball:rect('[data-action=ball]'),strike:rect('[data-action=strike]'),contactSelect:rect('#ia-contact'),hardnessSelect:rect('#ia-hardness'),inningStyle:styles('.ia-inning-line'),contactStyle:styles('.ia-contact-tools'),labelStyle:styles('.ia-contact-tools label')};q.overlapBoardContact=box(q.board,q.contact);q.diamondSquareRatio=q.diamond?Math.abs(q.diamond.width-q.diamond.height)/Math.max(q.diamond.width,q.diamond.height):1;return q;})()";
 const measured=await call("Runtime.evaluate",{expression:measure,returnByValue:true});
 const q=measured.result?.value;
 fs.writeFileSync("dist/analizador-iscore-android-layout.json",JSON.stringify({mounted:setupValue,layout:q},null,2));
 assert.ok(q?.diamond?.visible&&q.diamond.width>=150,"El terreno no está visible o quedó demasiado pequeño: "+JSON.stringify(q?.diamond));
 assert.ok(q.diamondSquareRatio<0.15,"El terreno perdió su proporción cuadrada: "+q.diamondSquareRatio);
 assert.ok(q.board?.visible&&q.contact?.visible,"La pizarra o el panel Contacto/Fuerza no están visibles.");
 assert.equal(q.contactInsideDiamond,true,"Contacto/Fuerza debe permanecer dentro del terreno.");
 assert.ok(q.contact.x>=q.diamond.x+q.diamond.width*.48&&q.contact.y<=q.diamond.y+q.diamond.height*.30&&q.contact.right<=q.diamond.right+1&&q.contact.bottom<=q.diamond.y+q.diamond.height*.48,"Contacto/Fuerza debe quedar compacto en la franja superior derecha del terreno, despejando las bases.");
 assert.ok(q.contact.width<=140,"El panel Contacto/Fuerza debe conservar tamaño compacto.");
 assert.ok(q.bases.length===3&&q.bases.every(b=>b.right<=q.contact.x||b.x>=q.contact.right||b.bottom<=q.contact.y||b.y>=q.contact.bottom),"Contacto/Fuerza no debe cubrir ninguna de las tres bases.");
 assert.ok(q.board.y<q.contact.y,"La pizarra debe quedar encima del panel Contacto/Fuerza.");
 assert.equal(q.overlapBoardContact,false,"La pizarra y el panel Contacto/Fuerza se superponen.");
 assert.ok(q.inning?.visible&&q.inning.height>0&&q.inningStyle.display!=="none","El número de entrada no está visible.");
 assert.ok(q.contactSelect?.visible&&q.hardnessSelect?.visible,"Los selectores de contacto y fuerza no están visibles.");
 assert.equal(q.contactStyle.pointerEvents,"auto","El panel Contacto/Fuerza no acepta interacción táctil.");
 assert.equal(q.labelStyle.pointerEvents,"auto","Las etiquetas del panel bloquean los controles táctiles.");
 assert.ok(q.tabs?.visible&&q.actions?.visible&&q.ball?.visible&&q.strike?.visible,"Las pestañas o botones BALL/STRIKE no están presentes.");
 assert.ok(q.tabs.bottom<=q.viewport.height-60,"Las pestañas deben quedar completamente dentro del área visible segura de Android: "+JSON.stringify(q.tabs));
 assert.ok(q.ball.bottom<=q.viewport.height-60&&q.strike.bottom<=q.viewport.height-60,"BALL y STRIKE deben quedar completamente visibles sin desplazamiento inicial: "+JSON.stringify({ball:q.ball,strike:q.strike,viewport:q.viewport}));
 execFileSync("adb",["shell","screencap","-p","/sdcard/analizador-iscore-android-layout.png"]);
 execFileSync("adb",["pull","/sdcard/analizador-iscore-android-layout.png","dist/analizador-iscore-android-layout.png"]);
 console.log("OK Android iScore visual: "+JSON.stringify(q));
 socket.close();
}
main().catch(e=>{console.error(e.stack||e);try{socket?.close();}catch{}process.exitCode=1;});
