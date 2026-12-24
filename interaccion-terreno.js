/* Interacción táctil del terreno: punto de caída y recorridos de corredores.
   Datos adicionales opcionales; no modifica estadísticas ni registros anteriores. */
(function(root){
"use strict";
const BASES={home:{x:400,y:620,label:"Home"},1:{x:535,y:475,label:"1B"},2:{x:400,y:330,label:"2B"},3:{x:265,y:475,label:"3B"}};
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function campo(){return '<svg class="tg-interactive-field" viewBox="0 0 800 700" role="img" aria-label="Toca el terreno para marcar dónde cayó la pelota"><rect width="800" height="700" rx="18" fill="#14251a"/><path d="M400 620 L110 330 Q400 -40 690 330 Z" fill="#315d35" stroke="#d5bd83" stroke-width="4"/><path d="M400 620 L210 430 L400 240 L590 430 Z" fill="#bd8a51" stroke="#f0d7a3" stroke-width="4"/><path d="M400 620 L400 240 M400 620 L110 330 M400 620 L690 330" stroke="#fff" stroke-width="2" opacity=".5"/><circle cx="400" cy="420" r="28" fill="#d3b17c"/><path d="M390 620 L400 610 L410 620 L400 630 Z" fill="#fff"/><g class="tg-ball-point"></g><g class="tg-runner-paths"></g></svg>';}
function mount(el,initial){
 if(!el)return null;
 let ball=initial?.batazo?{...initial.batazo}:null;
 let defense=initial?.ubicacionDefensiva?{...initial.ubicacionDefensiva}:null;
 let mode="pelota";
 let routes=Array.isArray(initial?.recorridosCorredores)?initial.recorridosCorredores.map(x=>({...x})): [];
 el.innerHTML='<div class="tg-terreno-editor"><p><b>1. Selecciona la ubicación que vas a marcar.</b></p><div class="tg-terrain-modes"><button type="button" class="tg-mode-ball" aria-pressed="true">Punto de la pelota</button><button type="button" class="tg-mode-defense" aria-pressed="false">Lugar del defensor</button></div>'+campo()+'<p class="tg-terreno-status" aria-live="polite">Sin punto marcado.</p><div class="tg-runner-editor"><b>2. Recorrido de corredores</b><label>Corredor <input class="tg-runner-name" placeholder="Nombre del corredor"></label><label>Sale de <select class="tg-runner-from"><option value="home">Home</option><option value="1">1B</option><option value="2">2B</option><option value="3">3B</option></select></label><label>Llega a <select class="tg-runner-to"><option value="1">1B</option><option value="2">2B</option><option value="3">3B</option><option value="home">Home</option><option value="out">Out</option></select></label><button type="button" class="tg-add-route">Marcar recorrido</button><ul class="tg-route-list"></ul></div><button type="button" class="tg-clear-terrain">Limpiar selección de esta jugada</button></div>';
 const svg=el.querySelector("svg"),point=el.querySelector(".tg-ball-point"),paths=el.querySelector(".tg-runner-paths");
 function paint(){
  point.innerHTML=(ball?'<circle cx="'+ball.x+'" cy="'+ball.y+'" r="12" fill="#ffdf55" stroke="#fff" stroke-width="4"><title>Punto de la pelota</title></circle>':"")+(defense?'<circle cx="'+defense.x+'" cy="'+defense.y+'" r="13" fill="#ff9b45" stroke="#fff" stroke-width="4"><title>Ubicación defensiva</title></circle>':"");
  paths.innerHTML=routes.map(r=>{const a=BASES[r.desde],b=r.hasta==="out"?{x:620,y:610}:BASES[r.hasta];return '<path d="M'+a.x+' '+a.y+' L'+b.x+' '+b.y+'" fill="none" stroke="#8ee7ff" stroke-width="8" stroke-linecap="round" stroke-dasharray="12 7"/><circle cx="'+b.x+'" cy="'+b.y+'" r="10" fill="#8ee7ff" stroke="#fff" stroke-width="2"/>';}).join("");
  el.querySelector(".tg-terreno-status").textContent=(ball?"Pelota marcada. ":"")+(defense?"Defensor marcado. ":"")+(!ball&&!defense?"Sin ubicaciones marcadas.":"");
  el.querySelector(".tg-route-list").innerHTML=routes.map((r,i)=>'<li>'+esc(r.jugador)+': '+BASES[r.desde].label+' → '+(r.hasta==="out"?"Out":BASES[r.hasta].label)+' <button type="button" data-remove-route="'+i+'">Quitar</button></li>').join("")||"<li>Sin recorridos registrados.</li>";
  el.querySelectorAll("[data-remove-route]").forEach(b=>b.onclick=()=>{routes.splice(Number(b.dataset.removeRoute),1);paint();});
 }
 el.querySelector(".tg-mode-ball").onclick=()=>{mode="pelota";el.querySelector(".tg-mode-ball").setAttribute("aria-pressed","true");el.querySelector(".tg-mode-defense").setAttribute("aria-pressed","false");};
 el.querySelector(".tg-mode-defense").onclick=()=>{mode="defensa";el.querySelector(".tg-mode-ball").setAttribute("aria-pressed","false");el.querySelector(".tg-mode-defense").setAttribute("aria-pressed","true");};
 svg.addEventListener("click",ev=>{
  const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;
  const m=p.matrixTransform(svg.getScreenCTM().inverse());
  const punto={x:Math.round(Math.max(25,Math.min(775,m.x))),y:Math.round(Math.max(25,Math.min(660,m.y)))};
  if(mode==="defensa")defense=punto;else ball=punto;
  paint();
 });
 el.querySelector(".tg-add-route").onclick=()=>{
  const jugador=el.querySelector(".tg-runner-name").value.trim(),desde=el.querySelector(".tg-runner-from").value,hasta=el.querySelector(".tg-runner-to").value;
  if(!jugador){alert("Escribe o selecciona el nombre del corredor.");return;}
  if(desde===hasta){alert("El corredor debe avanzar a otra base o quedar out.");return;}
  routes.push({jugador,desde,hasta});el.querySelector(".tg-runner-name").value="";paint();
 };
 el.querySelector(".tg-clear-terrain").onclick=()=>{ball=null;defense=null;routes=[];paint();};
 paint();
 return {read:()=>({batazo:ball?{...ball}:null,ubicacionDefensiva:defense?{...defense}:null,recorridosCorredores:routes.map(x=>({...x}))}),clear:()=>{ball=null;defense=null;routes=[];paint();}};
}
root.TigresTerreno={mount};
})(typeof window!=="undefined"?window:globalThis);
