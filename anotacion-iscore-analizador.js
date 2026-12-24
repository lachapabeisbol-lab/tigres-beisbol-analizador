(function(root){
"use strict";
const KEY="tigres_iscore_analizador_prueba_v1";
let lastState=null;
const $=(s,r)=>{const el=r?.querySelector(s);if(!el)throw new Error("Falta el elemento requerido del panel iScore: "+s);return el;};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const assetBase=(()=>{try{return new URL("assets/",document.currentScript?.src||location.href).href}catch{return "assets/"}})();
const fresh=(p)=>{const visitanteEsTigres=/tigres/i.test(p.visitanteNombre||p.rival||"");const rival=p.visitanteNombre||p.localNombre?(visitanteEsTigres?(p.localNombre||p.rival||"Rival"):(p.visitanteNombre||p.rival||"Rival")):(p.rival||"Rival");return {id:p.id,partidoId:p.id,rival,fecha:p.fecha||"",mitad:"alta",firstBattingTeam:visitanteEsTigres?"Tigres":"Rival",team:visitanteEsTigres?"Tigres":"Rival",variant:p.varianteAlineacionCanonica||"9_con_L_al_turno",inning:1,outs:0,conteo:{b:0,s:0},bases:{first:null,second:null,third:null},marcador:{Tigres:Number(p.carrerasTigres)||0,Rival:Number(p.carrerasRival)||0},lineScore:{Tigres:{},Rival:{}},jugadas:[],undo:[],batter:"",pitcher:"",puntoBatazo:null,contactType:"linea",hardness:"",fieldingActions:[],inningTransitions:[]};};
function loadStoredState(p,raw){try{const saved=raw?JSON.parse(raw):null;return saved&&saved.partidoId===p.id?saved:fresh(p)}catch{return fresh(p)}}
function persistState(storage,key,state){try{storage.setItem(key,JSON.stringify(state));return true}catch{return false}}
function mount(c,p,players,onBack,onValidate,options={}){
 const role=options.role||"analizador";
 const namespace=options.storageNamespace||role;
 const storeKey=KEY+"_"+namespace+"_"+String(p.id).replace(/[^a-z0-9_-]/gi,"_");
 let state=loadStoredState(p,localStorage.getItem(storeKey));
 lastState=state;
 let tab="PITCH",pending=null;
 const save=()=>{const ok=persistState(localStorage,storeKey,state);if(!ok)$("#ia-feedback",c).textContent="No hay espacio para guardar esta copia de prueba. La acción no se confirmó; libera espacio e inténtalo de nuevo.";return ok};
 const tigresNames=(players||[]).map(x=>({id:String(x.id),name:x.nombre||x.name||String(x)}));
 const visitanteEsTigres=/tigres/i.test(p.visitanteNombre||p.rival||"");
 const lineupFor=team=>{const side=team==="Tigres"?(visitanteEsTigres?"visitante":"local"):(visitanteEsTigres?"local":"visitante");return (Array.isArray(p.alineaciones?.[side])?p.alineaciones[side]:[]).map((x,i)=>({id:x.jugadorId||("lineup-"+side+"-"+i),name:x.nombre||x.posicion||("Turno "+(i+1)),position:(()=>{const v=String(x.posicion||x.position||"").toUpperCase();return ({P:"1",L:"1",C:"2","1B":"3","2B":"4","3B":"5",SS:"6",LF:"7",CF:"8",RF:"9"})[v]||v})(),order:Number(x.orden||i+1)}));};
 state.variant=state.variant||p.varianteAlineacionCanonica||"9_con_L_al_turno";
 if(!state.jugadas?.length){state.mitad="alta";state.team=visitanteEsTigres?"Tigres":"Rival";state.activePlayers=lineupFor(state.team);}
 state.firstBattingTeam=state.firstBattingTeam||(visitanteEsTigres?"Tigres":"Rival");
 let fieldingRoster=[];
 let names=lineupFor(state.team||state.firstBattingTeam);if(!names.length)names=state.team==="Tigres"?tigresNames:[{id:"rival-unknown",name:"Jugador rival por identificar"}];
 if(!state.activePlayers?.length)state.activePlayers=names.slice(0,10);
 state.batterOrderByTeam=state.batterOrderByTeam||{};
 for(const teamName of ["Tigres","Rival"]){if(!Number.isInteger(state.batterOrderByTeam[teamName]))state.batterOrderByTeam[teamName]=teamName===(state.team||state.firstBattingTeam)?Math.max(0,state.activePlayers.findIndex(x=>x.id===state.batterId)):0;}
 let loadedRosterTeam=state.team||state.firstBattingTeam;
 const fieldersFor=team=>{const fielding=team==="Tigres"?"Rival":"Tigres";const roster=lineupFor(fielding);return roster.length?roster:(fielding==="Tigres"?tigresNames:[]);};
 let fielders=fieldersFor(state.team||state.firstBattingTeam);
 if(!state.substitutions?.length&&state.activePlayers.length>10)state.activePlayers=state.activePlayers.slice(0,10);
 state.substitutions=Array.isArray(state.substitutions)?state.substitutions:[];
 c.innerHTML=`<section class="ia-score" aria-label="Anotación iScore de prueba">
 <header class="ia-head"><div><small>TIGRES DE MARIANAO BC</small><h2>Anotación de partido</h2><p>${esc(p.fecha)} · ${esc(p.rival)}</p></div><span class="ia-test">COPIA DE PRUEBA</span></header>
 <div class="ia-brandbar" aria-label="Identidad Tigres de Marianao BC"><div class="ia-brand-wordmark"><strong>TIGRES</strong><span>de Marianao BC</span></div><img class="ia-brand-center" src="${assetBase}tigres-icono-512(2).webp" alt="Emblema Tigres Analizador"><div class="ia-brand-signature"><div class="ia-brand-mascot"><img src="${assetBase}tigres-neon-icon.webp" alt="Tigre neón"><b>TM</b></div><strong>By Ewy.D</strong></div></div>
 <section class="ia-scoreboard">
  <div class="ia-team-score"><small id="ia-away-label">RIVAL</small><strong id="ia-away">0</strong></div>
  <div class="ia-center-score"><div class="ia-inning-line"><span id="ia-half">▲</span><b id="ia-inning">1</b><span>▼</span></div><div class="ia-count-line"><span data-counter="ball"><i></i><i></i><i></i><small>BALLS</small></span><span data-counter="strike"><i></i><i></i><small>STRIKES</small></span><span data-counter="outs"><i></i><i></i><small>OUTS</small></span></div><b class="ia-count-value" id="ia-count">0-0</b><b class="ia-outs-value" id="ia-outs">0 OUT</b></div>
  <div class="ia-team-score"><small id="ia-home-label">LOCAL</small><strong id="ia-home">0</strong></div>
 </section>
 <div class="ia-game-meta"><span>ENTRADA <b id="ia-meta-inning">1</b></span><span id="ia-meta-half">ALTA</span><span>OUTS <b id="ia-meta-outs">0</b></span><span>B-S <b id="ia-meta-count">0-0</b></span></div>
 <div class="ia-diamond" aria-label="Diamante de anotación y ubicación del batazo"><svg id="ia-field" class="ia-field-map" viewBox="0 0 320 250" preserveAspectRatio="none" role="img" aria-label="Toca el terreno para marcar donde fue el batazo">
 <defs>
  <clipPath id="ia-outfield-clip"><path d="M160 238 L15 91 Q160 -28 305 91 Z"/></clipPath>
  <clipPath id="ia-infield-clip"><path d="M160 216 L63 119 L160 35 L257 119 Z"/></clipPath>
  <pattern id="ia-grass-stripes" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="14" height="28" fill="#3d8b4c"/><rect x="14" width="14" height="28" fill="#2d773e"/></pattern>
 </defs>
 <path d="M160 238 L15 91 Q160 -28 305 91 Z" fill="#286d3c" stroke="#d9b17a" stroke-width="5"/>
 <g clip-path="url(#ia-outfield-clip)"><rect x="0" y="0" width="320" height="250" fill="url(#ia-grass-stripes)"/></g>
 <path d="M160 216 L63 119 L160 35 L257 119 Z" fill="#bd8751" stroke="#f4d5a3" stroke-width="2.5"/>
 <path d="M160 216 L91 147 L160 80 L229 147 Z" fill="#3d8546" stroke="#f6e2bd" stroke-width="1.5"/>
 <path d="M160 238 L15 91 M160 238 L305 91" stroke="#fff3d7" stroke-width="2"/>
 <path d="M160 238 L160 35 M63 119 L257 119" stroke="#f7e4c1" stroke-width="1.2" opacity=".75"/>
 <circle cx="160" cy="156" r="15" fill="#c58d56" stroke="#f2d3a0" stroke-width="1.5"/>
 <circle cx="160" cy="156" r="5" fill="#e9c18b"/>
 <path d="M153 230 L167 230 L167 237 L160 243 L153 237 Z" fill="#fff" stroke="#d7dce5" stroke-width="1"/>
 <rect x="56" y="112" width="8" height="8" transform="rotate(45 60 116)" fill="#fff"/>
 <rect x="156" y="31" width="8" height="8" transform="rotate(45 160 35)" fill="#fff"/>
 <rect x="256" y="112" width="8" height="8" transform="rotate(45 260 116)" fill="#fff"/>
 <circle id="ia-dot" cx="160" cy="105" r="7" fill="#ffe45c" stroke="#101827" stroke-width="2"/>
</svg><button data-base="third" id="ia-third">3B · Vacía</button><button data-base="second" id="ia-second">2B · Vacía</button><button data-base="first" id="ia-first">1B · Vacía</button><div class="ia-homeplate">HOME</div><div class="ia-contact-tools"><strong>UBICACIÓN DEL BATAZO</strong><label>Contacto<select id="ia-contact"><option value="linea">Línea</option><option value="rodado">Rodado</option><option value="elevado">Elevado</option><option value="toque">Toque</option></select></label><label>Fuerza<select id="ia-hardness"><option value="">Sin indicar</option><option value="suave">Suave</option><option value="dura">Dura</option></select></label><p id="ia-point" aria-live="polite">Toca el terreno para señalar el contacto.</p></div></div>
 <div class="ia-on-deck"><small>◉ ON DECK</small><b id="ia-on-deck">Siguiente bateador</b></div>
 <section class="ia-player-strip">
  <div class="ia-player-card ia-pitcher-card"><small><b>P</b> PITCHING</small><select id="ia-pitcher"><option value="">Seleccionar lanzador</option>${tigresNames.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("")}</select><span id="ia-pitch-count">0 Pitches</span></div>
  <div class="ia-player-card ia-batter-card"><small>AT BAT <b>AB</b></small><select id="ia-batter">${names.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("")}</select><span id="ia-batter-order">#1 · 1</span></div>
 </section>
 <details class="ia-tools"><summary>Opciones de jugada y sustituciones</summary><div class="ia-batter-row ia-game-options"><label>ALINEACIÓN<select id="ia-variant"><option value="9_con_L_al_turno">9 con L al turno</option><option value="9_sin_L_con_BD">9 sin L con BD</option><option value="10_con_L_y_BA">10 con L y BA</option><option value="10_con_BA_y_BD">10 con BA y BD</option></select></label><label>EQUIPO AL BATE<select id="ia-team"><option value="Tigres">Tigres</option><option value="Rival">Rival</option></select></label></div><div class="ia-field-tools"><label>Corredor para robo<select id="ia-steal-base"><option value="first">Corredor en 1B</option><option value="second">Corredor en 2B</option><option value="third">Corredor en 3B</option></select></label></div><div class="ia-field-tools"><label><span id="ia-fielder-label">Defensor Tigres</span><select id="ia-fielder"><option value="">Sin asignar</option>${names.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("")}</select></label><label>Posición defensiva<select id="ia-fielder-position"><option value="1">1 · P</option><option value="2">2 · C</option><option value="3">3 · 1B</option><option value="4">4 · 2B</option><option value="5">5 · 3B</option><option value="6">6 · SS</option><option value="7">7 · LF</option><option value="8">8 · CF</option><option value="9">9 · RF</option></select></label><label>Intervención<select id="ia-fielding-role"><option value="assist">Asistencia</option><option value="putout">Out realizado</option><option value="error">Error</option></select></label></div>
 <section class="ia-sub-panel" data-admin-only><h3>Sustituciones</h3><div class="ia-field-tools"><label>Sale<select id="ia-sub-out"></select></label><label>Entra<select id="ia-sub-in"></select></label><label>Posición nueva<select id="ia-sub-pos"><option>P</option><option>C</option><option>1B</option><option>2B</option><option>3B</option><option>SS</option><option>LF</option><option>CF</option><option>RF</option><option>BD</option><option>BA</option></select></label></div><button id="ia-sub-add">REGISTRAR CAMBIO</button><ol id="ia-sub-list"></ol></section>
</details>
 <section class="ia-runner-panel" id="ia-runner-panel"><h3>Avance de corredores</h3><p>Confirma si cada corredor se queda, avanza, anota o es puesto out.</p><div class="ia-runner-controls" id="ia-runner-controls"></div></section>\n <div class="ia-finalize-bar"><button type="button" id="ia-finalize-game">FINALIZAR PARTIDO</button></div>
 <nav class="ia-tabs" aria-label="Tipo de anotación"><button data-tab="PITCH" class="active">PITCH</button><button data-tab="HIT">HIT</button><button data-tab="EXTRA">EXTRA</button></nav>
 <section id="ia-actions" class="ia-actions"></section>
 <details class="ia-tools"><summary>Ubicación del batazo, historial y herramientas del DT</summary>
 <div class="ia-bottom-actions"><button id="ia-undo">DESHACER</button><button id="ia-export">EXPORTAR COPIA JSON</button><button id="ia-validate" data-admin-only>VALIDAR JUGADAS PENDIENTES</button><button id="ia-back">VOLVER</button></div>
 <section class="ia-history" data-admin-only><h3>Revisión del director técnico</h3><ol id="ia-review-list"></ol></section><section class="ia-history"><h3>Secuencia de jugadas</h3><ol id="ia-history-list"></ol></section><p id="ia-feedback" aria-live="polite"></p>
 <p class="ia-warning">Las jugadas pendientes no modifican estadísticas oficiales.</p></details></section>`;

 const setupTools=c.querySelector('details.ia-tools');
 const playerStrip=c.querySelector('.ia-player-strip');
 if(setupTools&&playerStrip)setupTools.querySelector('summary').after(playerStrip);
 function render(){
  if(state.gameEnded)$("#ia-feedback",c).textContent="PARTIDO FINALIZADO · "+(state.marcador.Tigres||0)+"–"+(state.marcador.Rival||0)+". La anotación quedó guardada.";
  if(state.team!==loadedRosterTeam){loadedRosterTeam=state.team;names=lineupFor(state.team);if(!names.length)names=state.team==="Tigres"?tigresNames:[{id:"rival-unknown",name:"Jugador rival por identificar"}];state.activePlayers=names.slice(0,10);fielders=fieldersFor(state.team);const savedOrder=Number(state.batterOrderByTeam?.[state.team]||0);state.batterId=state.activePlayers[savedOrder]?.id||state.activePlayers[0]?.id||"";}
  c.querySelectorAll("[data-admin-only]").forEach(el=>el.hidden=role!=="analizador");
  $("#ia-variant",c).value=state.variant||"9_con_L_al_turno";
  const batterSelect=$("#ia-batter",c),previousBatter=state.batterId||batterSelect.value||"";
  batterSelect.innerHTML=state.activePlayers.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("");
  if(state.activePlayers.some(x=>x.id===previousBatter))batterSelect.value=previousBatter;
  else if(state.activePlayers.length)batterSelect.value=state.activePlayers[0].id;
  state.batterId=batterSelect.value||"";
   if(role==="analizador")$("#ia-sub-out",c).innerHTML=state.activePlayers.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("");
  const fieldingSide=state.team==="Tigres"?"Rival":"Tigres";const listedFielders=lineupFor(fieldingSide).filter(x=>/^[1-9]$/.test(x.position));fieldingRoster=listedFielders.length?listedFielders:(fieldingSide==="Tigres"&&tigresNames.length?tigresNames.map((x,i)=>({...x,position:String(i+1)})):[{id:"defensor-no-identificado",name:"Defensor por identificar",position:""}]);
  $("#ia-fielder",c).innerHTML="<option value=\"\">Sin asignar</option>"+fieldingRoster.map(x=>"<option value=\""+esc(x.id)+"\">"+esc(x.name)+"</option>").join("");
  $("#ia-fielder-label",c).textContent=state.team==="Rival"?"Defensor Tigres":"Defensor rival";
  const pitcherSelect=$("#ia-pitcher",c);
  const currentPitcher=state.pitcherId||pitcherSelect.value||"";
  const pitcherRoster=fieldingSide==="Tigres"&&tigresNames.length?tigresNames:fieldingRoster;
  pitcherSelect.innerHTML='<option value="">Seleccionar lanzador de la nómina</option>'+pitcherRoster.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("");
  pitcherSelect.value=pitcherRoster.some(x=>x.id===currentPitcher)?currentPitcher:"";
  $("#ia-pitch-count",c).textContent=Number(state.pitchCount||0)+" Pitches";
  $("#ia-contact",c).value=state.contactType||"linea";
  $("#ia-hardness",c).value=state.hardness||"";
  const point=state.puntoBatazo;
  if(point&&Number.isFinite(Number(point.x))&&Number.isFinite(Number(point.y))){
   $("#ia-dot",c).setAttribute("cx",Math.max(0,Math.min(320,Number(point.x)/800*320)));
   $("#ia-dot",c).setAttribute("cy",Math.max(0,Math.min(250,Number(point.y)/700*250)));
   const contactLabels={linea:"Línea",rodado:"Rodado",elevado:"Elevado",toque:"Toque"};
   const hardnessLabels={suave:"Suave",dura:"Dura"};
   $("#ia-point",c).textContent="Punto del batazo marcado: "+point.x+", "+point.y+" · Contacto: "+(contactLabels[state.contactType]||"Sin indicar")+" · Fuerza: "+(hardnessLabels[state.hardness]||"Sin indicar")+".";
   $("#ia-field",c).setAttribute("aria-label","Punto de contacto guardado: "+point.x+", "+point.y);
  }else{
   $("#ia-dot",c).setAttribute("cx",160);
   $("#ia-dot",c).setAttribute("cy",105);
   $("#ia-point",c).textContent="Toca el terreno para señalar el contacto.";
   $("#ia-field",c).setAttribute("aria-label","Toca el terreno para marcar donde fue el batazo");
  }
   if(role==="analizador"){$("#ia-sub-in",c).innerHTML=names.filter(x=>!state.activePlayers.some(a=>a.id===x.id)).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("");
  $("#ia-sub-list",c).innerHTML=state.substitutions.map(x=>"<li>"+esc(x.saleName)+" → "+esc(x.enterName)+" · "+esc(x.position)+"</li>").join("");
    $("#ia-review-list",c).innerHTML=state.jugadas.map(j=>'<li>'+esc(j.bateador||"Bateador")+' · '+esc(j.resultado)+' · CA <input type="number" min="0" data-ca="'+esc(j.id)+'" value="'+Number(j.ca||0)+'" '+(j.validado?"disabled":"")+' > CI <input type="number" min="0" data-ci="'+esc(j.id)+'" value="'+Number(j.ci||0)+'" '+(j.validado?"disabled":"")+' > CL <input type="number" min="0" data-cl="'+esc(j.id)+'" value="'+Number(j.cl||0)+'" '+(j.validado?"disabled":"")+' > CS <input type="number" min="0" data-cs="'+esc(j.id)+'" value="'+Number(j.cs||0)+'" '+(j.validado?"disabled":"")+' > · '+(j.validado?"VALIDADA":'<button data-validate="'+esc(j.id)+'">Validar y pasar a estadísticas</button>')+'</li>').join("")||"<li>Sin jugadas pendientes.</li>";
  $("#ia-review-list",c).innerHTML=state.jugadas.map(j=>'<li>'+esc(j.bateador||"Bateador")+' · '+esc(j.resultado)+' · CA <input type="number" min="0" data-ca="'+esc(j.id)+'" value="'+Number(j.ca||0)+'" '+(j.validado?"disabled":"")+' > CI <input type="number" min="0" data-ci="'+esc(j.id)+'" value="'+Number(j.ci||0)+'" '+(j.validado?"disabled":"")+' > CL <input type="number" min="0" data-cl="'+esc(j.id)+'" value="'+Number(j.cl||0)+'" '+(j.validado?"disabled":"")+' > CS <input type="number" min="0" data-cs="'+esc(j.id)+'" value="'+Number(j.cs||0)+'" '+(j.validado?"disabled":"")+' > · '+(j.validado?"VALIDADA":'<button data-validate="'+esc(j.id)+'">Validar y pasar a estadísticas</button>')+'</li>').join("")||"<li>Sin jugadas pendientes.</li>";
   }
  $("#ia-runner-panel",c).hidden=!["first","second","third"].some(k=>!!state.bases[k]);
  $("#ia-runner-controls",c).innerHTML=["third","second","first"].filter(k=>state.bases[k]).map(k=>'<label>Corredor en '+({third:"3B",second:"2B",first:"1B"}[k])+' · '+esc(state.bases[k])+'<select data-runner="'+k+'"><option value="auto">Automático</option><option value="hold">Se queda</option><option value="1B">A 1B</option><option value="2B">A 2B</option><option value="3B">A 3B</option><option value="home">Anota</option><option value="out">Out</option></select></label>').join("");
  const visitorIsTigres=visitanteEsTigres;
  $("#ia-away",c).textContent=visitorIsTigres?(state.marcador.Tigres||0):(state.marcador.Rival||0);
  $("#ia-home",c).textContent=visitorIsTigres?(state.marcador.Rival||0):(state.marcador.Tigres||0);
  $("#ia-away-label",c).textContent=(visitorIsTigres?"TIGRES":state.rival).toUpperCase();
  $("#ia-home-label",c).textContent=(visitorIsTigres?state.rival:"TIGRES MARIANAO").toUpperCase();
  $("#ia-inning",c).textContent=state.inning;
  $("#ia-meta-inning",c).textContent=state.inning;
  $("#ia-meta-half",c).textContent=state.mitad.toUpperCase();
  $("#ia-half",c).textContent=state.mitad.toUpperCase();
  $("#ia-half",c).textContent=state.mitad==="alta"?"▲":"▼";
  [["ball",state.conteo.b||0],["strike",state.conteo.s||0],["outs",state.outs||0]].forEach(([key,value])=>c.querySelectorAll('[data-counter="'+key+'"] i').forEach((dot,index)=>dot.classList.toggle("active",index<value)));
  $("#ia-outs",c).textContent=state.outs;
  $("#ia-meta-outs",c).textContent=state.outs;
  $("#ia-team",c).value=state.team||state.firstBattingTeam;
  $("#ia-count",c).textContent=(state.conteo.b||0)+"-"+(state.conteo.s||0);
  $("#ia-meta-count",c).textContent=(state.conteo.b||0)+"-"+(state.conteo.s||0);
  $("#ia-outs",c).textContent=state.outs+" OUT";
  const activeBatter=$("#ia-batter",c).selectedOptions[0]?.textContent||state.activePlayers[0]?.name||"Bateador";
  const activeIndex=Math.max(0,state.activePlayers.findIndex(x=>x.id===$("#ia-batter",c).value));
  $("#ia-batter-order",c).textContent="#"+(activeIndex+1)+" · "+(activeIndex+1);
  $("#ia-on-deck",c).textContent=state.activePlayers[(activeIndex+1)%Math.max(1,state.activePlayers.length)]?.name||"—";
  $("#ia-pitch-count",c).textContent=Number(state.pitchCount||0)+" Pitches";
  $(".ia-diamond",c)?.setAttribute("data-batter",activeBatter);
  const onDeckIndex=Math.max(0,state.activePlayers.findIndex(x=>x.id===$("#ia-batter",c)?.value));$("#ia-on-deck",c).textContent=state.activePlayers[(onDeckIndex+1)%Math.max(1,state.activePlayers.length)]?.name||"—";
  $(".ia-diamond",c)?.setAttribute("data-batter",$("#ia-batter",c)?.selectedOptions[0]?.textContent||"BATEADOR");
  const bi=Math.max(0,state.activePlayers.findIndex(x=>x.id===$("#ia-batter",c)?.value));$("#ia-on-deck",c).textContent=state.activePlayers[(bi+1)%Math.max(1,state.activePlayers.length)]?.name||"—";
  ["first","second","third"].forEach(k=>{const b=$("#ia-"+k,c);b.classList.toggle("occupied",!!state.bases[k]);b.textContent=state.bases[k]?"●":({first:"1",second:"2",third:"3"}[k]);});
  $("#ia-history-list",c).innerHTML=state.jugadas.slice().reverse().map(j=>{const rutas=(j.recorridos||[]).map(r=>(r.nombre||"Corredor")+": "+(r.desde||"origen")+" → "+(r.hasta||"destino")+" ("+(Array.isArray(r.ruta)?r.ruta.length:0)+" puntos)").join("; ");const tipo=j.accion?.contactType||j.contacto||"";const fuerza=j.accion?.hardness||j.dureza||"";const punto=j.puntoBatazo?" · Punto ("+j.puntoBatazo.x+", "+j.puntoBatazo.y+")":"";const contacto=tipo?" · "+esc(tipo)+" / "+esc(fuerza||"fuerza s/i"):"";return "<li><b>"+esc(j.bateador||"Bateador")+"</b> · "+esc(j.resultado)+" · "+j.carreras+" CA · "+j.outs+" outs"+contacto+punto+(rutas?" · Trayectorias: "+esc(rutas):"")+"</li>";}).join("")||"<li>Sin jugadas registradas.</li>";
  c.querySelectorAll("[data-ca],[data-ci],[data-cl],[data-cs]").forEach(input=>input.onchange=()=>{const id=input.dataset.ca||input.dataset.ci||input.dataset.cl||input.dataset.cs;const j=state.jugadas.find(x=>x.id===id);if(!j||j.validado)return;const key=input.dataset.ca?"ca":input.dataset.ci?"ci":input.dataset.cl?"cl":"cs";j[key]=Math.max(0,Number(input.value)||0);if((key==="ca"||key==="ci")&&j.eventoCanonico)j.eventoCanonico[key]=j[key];save();});
  if(role==="analizador")c.querySelectorAll("[data-validate]").forEach(b=>b.onclick=()=>{const j=state.jugadas.find(x=>x.id===b.dataset.validate);if(!j||j.validado)return;const previous={validado:j.validado,validadoEn:j.validadoEn};try{if(!j.eventoCanonico||j.eventoCanonico.partidoId!==p.id)throw Error("La jugada pertenece a otro partido.");j.validado=true;j.validadoEn=new Date().toISOString();if(!save()){j.validado=previous.validado;j.validadoEn=previous.validadoEn;throw Error("No se guardó la copia local; la jugada no fue validada.");}if(!onValidate||onValidate(j,state.substitutions||[])===false){j.validado=previous.validado;j.validadoEn=previous.validadoEn;save();throw Error("El Analizador no confirmó la jugada.");}render();$("#ia-feedback",c).textContent="Jugada validada.";}catch(e){$("#ia-feedback",c).textContent="No se pudo validar: "+e.message;}});
  if(state.gameEnded){const finish=$("#ia-finalize-game",c);if(finish){finish.disabled=true;finish.textContent="PARTIDO FINALIZADO";}c.querySelectorAll("#ia-batter,#ia-pitcher,#ia-team,#ia-variant,#ia-steal-base,#ia-fielder,#ia-fielder-position,#ia-fielding-role,#ia-sub-add,#ia-out-confirm,#ia-undo,#ia-validate,[data-base],[data-runner]").forEach(el=>{if("disabled" in el)el.disabled=true;else el.setAttribute("aria-disabled","true");});$("#ia-field",c).setAttribute("aria-disabled","true");}
 }
 function syncFinalizedRecord(){
  const previousStatus=p.estado;
  if(previousStatus==="finalizado")return true;
  p.estado="finalizado";
  if(typeof options.onFinalize==="function" && options.onFinalize(p)===false){
   p.estado=previousStatus;
   return false;
  }
  return true;
 }
 function finalizeGame(){
  if(state.gameEnded){
   if(!syncFinalizedRecord()){$("#ia-feedback",c).textContent="El anotador está finalizado, pero no se pudo actualizar el registro general. No cierres esta pantalla e inténtalo de nuevo.";return false;}
   $("#ia-feedback",c).textContent="El partido ya estaba finalizado y el registro general quedó sincronizado.";
   return true;
  }
  const previous=state,previousStatus=p.estado;
  try{state=root.TigresAnotacionJuegoPrueba.endGame(state);}
  catch(error){state=previous;$("#ia-feedback",c).textContent="No se pudo finalizar el partido: "+error.message;return false;}
  if(!save()){state=previous;return false;}
  if(!syncFinalizedRecord()){
   state=previous;
   p.estado=previousStatus;
   save();
   $("#ia-feedback",c).textContent="No se pudo guardar la finalización del partido. La anotación anterior se conservó; inténtalo de nuevo.";
   return false;
  }
  lastState=state;
  render();
  renderActions();
  $("#ia-feedback",c).textContent="PARTIDO FINALIZADO · "+(state.marcador.Tigres||0)+"–"+(state.marcador.Rival||0)+". Marcador y jugadas guardados; estado general sincronizado.";
  return true;
 }
 function renderActions(){
 const groups={
  PITCH:[["ball","BALL"],["strike","STRIKE"],["foul","FOUL"],["out","OUT"]],
  HIT:[["single","SINGLE"],["double","DOUBLE"],["triple","TRIPLE"],["hr","HR"],["hbp","HBP"],["stolen_base","STEAL"],["error","ERROR"]],
  EXTRA:[["substitute","SUBSTITUTE"],["playbyplay","PLAY-BY-PLAY"],["undo","UNDO"],["lineup","LINEUP"],["pitches","PITCHES"],["balk","BALK"],["mic","MIC"],["pause","PAUSE"],["endinning","END INNING"],["endgame","END GAME"]]
 };
 const actionPanel=$("#ia-actions",c);actionPanel.dataset.screen="actions";actionPanel.innerHTML=groups[tab].map(([k,label])=>'<button data-action="'+k+'" aria-label="'+label+'">'+label+'</button>').join("");
 if(state.gameEnded)actionPanel.querySelectorAll("button").forEach(button=>button.disabled=true);
 c.querySelectorAll("[data-action]").forEach(b=>b.onclick=()=>{
  const k=b.dataset.action;
  if(tab==="EXTRA"){
   if(k==="undo")$("#ia-undo",c).click();
   else if(k==="substitute"||k==="lineup"){$(".ia-tools",c).open=true;$("#ia-sub-panel",c)?.scrollIntoView({behavior:"smooth",block:"center"});}
   else if(k==="playbyplay"||k==="pitches"){$(".ia-tools:last-of-type",c).open=true;$("#ia-history-list",c).scrollIntoView({behavior:"smooth",block:"center"});}
   else if(k==="pause"){state.paused=!state.paused;save();$("#ia-feedback",c).textContent=state.paused?"Partido en pausa.":"Partido reanudado.";}
   else if(k==="endinning"){if(state.gameEnded){$("#ia-feedback",c).textContent="El partido ya está finalizado.";return;}const previous=state;state=root.TigresAnotacionJuegoPrueba.advanceHalf(state);if(!save()){state=previous;return;}lastState=state;render();renderActions();$("#ia-feedback",c).textContent="Continuación: "+state.inning+"ª entrada · "+state.mitad.toUpperCase()+". Puedes seguir anotando.";}
   else if(k==="endgame"){finalizeGame();}
   else $("#ia-feedback",c).textContent="Esta acción requiere completar su integración con el motor de reglas.";
   return;
  }
  if(k==="ball"||k==="strike"||k==="foul"){pitch(k);return;}
  if(k==="out"){showOutEntry();return;}pending=k;commit(k);
 });
 }
 function pitch(k){if(state.gameEnded){$("#ia-feedback",c).textContent="El partido está finalizado. No se pueden registrar más acciones.";return;}if(state.paused){$("#ia-feedback",c).textContent="El partido está en pausa.";return;}state.pitchCount=(Number(state.pitchCount)||0)+1;if(k==="ball")state.conteo.b++;if(k==="strike")state.conteo.s++;if(k==="foul"&&state.conteo.s<2)state.conteo.s++;if(state.conteo.b>=4){commit("walk");return;}if(state.conteo.s>=3){commit("k");return;}save();render();}
 function showOutEntry(){
  const actionPanel=$("#ia-actions",c);actionPanel.dataset.screen="out-entry";actionPanel.setAttribute("aria-live","polite");
  actionPanel.innerHTML='<div class="ia-out-entry" role="group" aria-label="Registro de out"><label>Tipo de out<select id="ia-out-kind"><option value="out">Out sencillo</option><option value="dp">Doble play</option><option value="triple_play">Triple play</option></select></label><label>Secuencia defensiva<input id="ia-out-sequence" data-testid="ia-out-sequence" aria-label="Secuencia defensiva" inputmode="text" placeholder="Ej. 6-4-3, F7 o L9"></label><p>Usa posiciones de la alineación defensiva: 1=P, 2=C, 3=1B, 4=2B, 5=3B, 6=SS, 7=LF, 8=CF, 9=RF.</p><button type="button" id="ia-out-confirm">CONFIRMAR OUT</button><button type="button" id="ia-out-cancel">CANCELAR</button></div>';
  $("#ia-out-cancel",c).onclick=renderActions;
  $("#ia-out-confirm",c).onclick=()=>{const sequence=$("#ia-out-sequence",c).value.trim().toUpperCase().replace(/\\s+/g,"");const selectedKind=$("#ia-out-kind",c).value;let positions=[];if(/^[FL][1-9]$/.test(sequence))positions=[sequence.slice(1)];else if(/^[1-9](?:-[1-9]){1,3}$/.test(sequence))positions=sequence.split("-");else{$("#ia-feedback",c).textContent="Escribe una secuencia válida: 6-4-3, F7 o L9.";return;}if(selectedKind==="dp"&&positions.length<2){$("#ia-feedback",c).textContent="El doble play necesita identificar al menos dos defensores.";return;}if(selectedKind==="triple_play"&&positions.length<2){$("#ia-feedback",c).textContent="El triple play necesita identificar la secuencia defensiva.";return;}const actions=positions.map((position,index)=>{const defender=fieldingRoster.find(x=>String(x.position)===position);return {defensor:position,defensorId:defender?.id||"",modo:"numero",rol:index===positions.length-1?"putout":"assist"};});const type=selectedKind==="out"&&positions.length>=3?"dp":selectedKind;commit(type,{fieldingActions:actions,description:"OUT · "+sequence,defensiveSequence:sequence});};
 }
 function commit(kind,extra={}){if(state.gameEnded){$("#ia-feedback",c).textContent="El partido está finalizado. No se pueden registrar más jugadas.";return;}if(state.paused){$("#ia-feedback",c).textContent="El partido está en pausa.";return;}const selectedBatter=$("#ia-batter",c).selectedOptions[0];const runnerBase=$("#ia-steal-base",c)?.value||"first";const isSteal=kind==="stolen_base"||kind==="caught_stealing";const runnerName=state.bases?.[runnerBase]||"";const batter=isSteal?runnerName:(selectedBatter?.textContent||"Bateador");const destinations={};c.querySelectorAll("[data-runner]").forEach(e=>destinations[e.dataset.runner]=e.value);const fielder=$("#ia-fielder",c).value;const role=$("#ia-fielding-role",c).value;const batterOption=$("#ia-batter",c).selectedOptions[0];const runnerId=names.find(x=>x.name===runnerName)?.id||"";const play={kind,batter,batterId:isSteal?runnerId:(batterOption?.value||""),runnerBase,order:Math.max(1,state.activePlayers.findIndex(x=>x.id===batterOption?.value)+1),team:$("#ia-team",c).value,pitcher:$("#ia-pitcher",c).selectedOptions[0]?.textContent||"",pitcherId:$("#ia-pitcher",c).value,pitchCount:Number(state.pitchCount)||0,balls:Number(state.conteo?.b)||0,strikes:Number(state.conteo?.s)||0,contactType:$("#ia-contact",c).value,hardness:$("#ia-hardness",c).value,puntoBatazo:state.puntoBatazo,description:extra.description||kind.toUpperCase(),runnerDestinations:destinations,fieldingActions:extra.fieldingActions||(fielder?[{defensor:$("#ia-fielder-position",c).value,defensorId:fielder,modo:"numero",rol:role}]:[]),defensiveSequence:extra.defensiveSequence||""};try{const previous=state;const battingTeam=play.team;const currentIndex=Math.max(0,state.activePlayers.findIndex(x=>x.id===batterOption?.value));const result=root.TigresAnotacionJuegoPrueba.resolve(state,play);state=result.state;state.puntoBatazo=null;state.contactType="linea";state.hardness="";if(!isSteal){const nextIndex=(currentIndex+1)%Math.max(1,previous.activePlayers.length);state.batterOrderByTeam=state.batterOrderByTeam||{};state.batterOrderByTeam[battingTeam]=nextIndex;const nextPlayer=previous.activePlayers[nextIndex];state.batterId=state.team===battingTeam?(nextPlayer?.id||""):"";state.conteo={b:0,s:0};state.pitchCount=0;}if(!save()){state=previous;lastState=state;return;}lastState=state;pending=null;render();renderActions();$("#ia-feedback",c).textContent="Jugada registrada en la copia de prueba.";}catch(e){$("#ia-feedback",c).textContent="No se pudo registrar: "+e.message;}}
 c.querySelectorAll("[data-base]").forEach(b=>b.onclick=()=>{const base=b.dataset.base;if(state.bases[base])state.bases[base]=null;else state.bases[base]=$("#ia-batter",c).selectedOptions[0]?.textContent||"Corredor";save();render();});
 c.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;c.querySelectorAll("[data-tab]").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b));});renderActions();});
 $("#ia-contact",c).onchange=e=>{state.contactType=e.target.value;save();};$("#ia-hardness",c).onchange=e=>{state.hardness=e.target.value;save();};
 $("#ia-field",c).onclick=e=>{const r=e.currentTarget.getBoundingClientRect();state.puntoBatazo={x:Math.round((e.clientX-r.left)/r.width*800),y:Math.round((e.clientY-r.top)/r.height*700)};const sx=(e.clientX-r.left)/r.width*320,sy=(e.clientY-r.top)/r.height*250;$("#ia-dot",c).setAttribute("cx",sx);$("#ia-dot",c).setAttribute("cy",sy);$("#ia-point",c).textContent="Punto del batazo marcado.";save();};
 c.querySelectorAll("[data-validate]").forEach(b=>b.onclick=()=>{const j=state.jugadas.find(x=>x.id===b.dataset.validate);if(!j||j.validado)return;try{j.ca=Number(c.querySelector('[data-ca="'+j.id+'"]')?.value)||0;j.ci=Number(c.querySelector('[data-ci="'+j.id+'"]')?.value)||0;j.cl=Number(c.querySelector('[data-cl="'+j.id+'"]')?.value)||0;j.cs=Number(c.querySelector('[data-cs="'+j.id+'"]')?.value)||0;if(j.cl+j.cs>j.carreras)throw Error("CL y CS no pueden superar las carreras anotadas.");if(!onValidate||onValidate(j,state.substitutions||[])===false)throw Error("El Analizador no confirmó la jugada.");j.validado=true;j.validadoEn=new Date().toISOString();save();render();$("#ia-feedback",c).textContent="Jugada validada.";}catch(e){$("#ia-feedback",c).textContent="No se pudo validar: "+e.message;}});
 if(role==="analizador")$("#ia-sub-add",c).onclick=()=>{const sale=$("#ia-sub-out",c).value,entra=$("#ia-sub-in",c).value,pos=$("#ia-sub-pos",c).value,idx=state.activePlayers.findIndex(x=>x.id===sale),replacement=names.find(x=>x.id===entra);if(idx<0||!replacement||state.activePlayers.some(x=>x.id===entra)){$("#ia-feedback",c).textContent="Selecciona un jugador activo y otro de la banca.";return;}const outgoing=state.activePlayers[idx];state.activePlayers[idx]=replacement;state.substitutions.push({id:"sub-"+Date.now(),saleId:sale,enterId:entra,saleName:outgoing.name,enterName:replacement.name,position:pos,orden:idx+1,despuesDeJugada:state.jugadas.length});save();render();$("#ia-feedback",c).textContent="Sustitución registrada en la copia de anotación."};
 $("#ia-undo",c).onclick=()=>{if(state.jugadas?.[state.jugadas.length-1]?.validado){$("#ia-feedback",c).textContent="La última jugada ya está validada y no puede borrarse aquí. Solicita una corrección al DT.";return;}if(!state.undo?.length){$("#ia-feedback",c).textContent="No hay jugadas para deshacer.";return;}state=root.TigresAnotacionJuegoPrueba.undo(state);lastState=state;save();render();$("#ia-feedback",c).textContent="Última jugada deshecha.";};
 $("#ia-export",c).onclick=()=>{
  const nombre="Tigres_vs_"+String(state.rival||"Rival").replace(/[^a-z0-9_-]/gi,"_")+"_"+(state.fecha||new Date().toISOString().slice(0,10))+"_anotacion_prueba.json";
  const contenido=JSON.stringify({formato:"tigres-iscore-analizador-prueba-v1",partido:state},null,2);
  try{
   if(window.TigresAndroid&&typeof window.TigresAndroid.guardarArchivo==="function"){
    const base64=btoa(unescape(encodeURIComponent(contenido)));
    window.TigresAndroid.guardarArchivo(nombre,"application/json",base64);
    $("#ia-feedback",c).textContent="Copia JSON enviada a Descargas del dispositivo: "+nombre;
    return;
   }
   const blob=new Blob([contenido],{type:"application/json;charset=utf-8"});
   const url=URL.createObjectURL(blob),link=document.createElement("a");
   link.href=url;link.download=nombre;link.style.display="none";
   document.body.appendChild(link);link.click();
   setTimeout(()=>{link.remove();URL.revokeObjectURL(url);},1500);
   $("#ia-feedback",c).textContent="Descarga JSON iniciada: "+nombre;
  }catch(error){$("#ia-feedback",c).textContent="No se pudo exportar la copia JSON: "+error.message;}
 };
 if(role==="analizador")$("#ia-validate",c).onclick=()=>{
  const pendientes=state.jugadas.filter(j=>!j.validado);
  if(!pendientes.length){$("#ia-feedback",c).textContent="No hay jugadas pendientes.";return;}
  // Leer y comprobar TODAS las correcciones antes de pasar la primera jugada a estadísticas.
  try{
   pendientes.forEach(j=>{
    for(const key of ["ca","ci","cl","cs"]){
     const input=c.querySelector('[data-'+key+'="'+j.id+'"]');
     if(input)j[key]=Math.max(0,Number(input.value)||0);
     if(j.eventoCanonico)j.eventoCanonico[key]=Number(j[key]||0);
    }
    if(Number(j.cl||0)+Number(j.cs||0)>Number(j.carreras||0))throw Error("CL y CS no pueden superar las carreras de "+(j.bateador||"una jugada")+".");
    if(!j.eventoCanonico||j.eventoCanonico.partidoId!==p.id||(!j.eventoCanonico.bateador?.nombre&&!j.eventoCanonico.bateador?.id))throw Error("Hay una jugada incompleta o perteneciente a otro partido. Revisa "+(j.bateador||"el bateador")+".");
   });
  }catch(error){$("#ia-feedback",c).textContent="No se validó ninguna jugada: "+error.message;return;}
  if(!save()){$("#ia-feedback",c).textContent="No se pudieron guardar las correcciones; no se validó ninguna jugada.";return;}
  let total=0;
  for(const j of pendientes){
   const anterior={validado:j.validado,validadoEn:j.validadoEn};
   j.validado=true;j.validadoEn=new Date().toISOString();
   if(!save()){j.validado=anterior.validado;j.validadoEn=anterior.validadoEn;$("#ia-feedback",c).textContent="La validación se detuvo en la jugada "+(total+1)+". Se conservaron las anteriores; libera espacio e inténtalo de nuevo.";return;}
   if(!onValidate||onValidate(j,state.substitutions||[])===false){
    j.validado=anterior.validado;j.validadoEn=anterior.validadoEn;save();
    $("#ia-feedback",c).textContent="La validación se detuvo en la jugada "+(total+1)+". Las "+total+" anteriores quedaron confirmadas; revisa el partido.";
    render();return;
   }
   total++;
  }
  lastState=state;render();
  $("#ia-feedback",c).textContent="VALIDACIÓN COMPLETA: "+total+" jugadas procesadas y pasadas a las estadísticas.";
};$("#ia-batter",c).onchange=()=>{state.batterId=$("#ia-batter",c).value;state.batterOrderByTeam=state.batterOrderByTeam||{};const index=state.activePlayers.findIndex(x=>x.id===state.batterId);if(index>=0)state.batterOrderByTeam[state.team]=index;save();render();};$("#ia-pitcher",c).onchange=()=>{const next=$("#ia-pitcher",c).value;if(next!==state.pitcherId){state.pitcherId=next;state.pitcher=$("#ia-pitcher",c).selectedOptions[0]?.textContent||"";state.pitchCount=0;save();render();}};$("#ia-variant",c).onchange=()=>{state.variant=$("#ia-variant",c).value;const n=state.variant.startsWith("10_")?10:9;while(state.activePlayers.length<n){const suplente=names.find(x=>!state.activePlayers.some(a=>a.id===x.id));if(!suplente)break;state.activePlayers.push(suplente);}if(state.activePlayers.length>n)state.activePlayers=state.activePlayers.slice(0,n);save();render();};$("#ia-team",c).value=state.team||"Tigres";$("#ia-team",c).onchange=()=>{state.team=$("#ia-team",c).value;state.mitad=state.team===(visitanteEsTigres?"Tigres":"Rival")?"alta":"baja";const side=state.team==="Tigres"?(visitanteEsTigres?"visitante":"local"):(visitanteEsTigres?"local":"visitante");const roster=(p.alineaciones?.[side]||[]).map((x,i)=>({id:x.jugadorId||("lineup-"+side+"-"+i),name:x.nombre||x.posicion||("Turno "+(i+1))}));state.activePlayers=roster.length?roster.slice(0,10):tigresNames.slice(0,10);names=roster.length?roster:tigresNames;save();render();}; $("#ia-finalize-game",c).onclick=finalizeGame;
 $("#ia-back",c).onclick=()=>onBack?.();
 if(role!=="analizador"){c.querySelectorAll("[data-admin-only]").forEach(el=>el.remove());c.querySelector("#ia-validate")?.remove();$("#ia-export",c).textContent="GUARDAR COPIA LOCAL";$("#ia-export",c).onclick=()=>{save();$("#ia-feedback",c).textContent="Anotación guardada en este dispositivo. Usa Exportar partido para transferir el JSON al Analizador.";};}
 if(state.gameEnded && p.estado!=="finalizado")syncFinalizedRecord();
 render();renderActions();
}
function exportAll(){const out={};try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key&&key.startsWith(KEY+"_")){const value=localStorage.getItem(key);if(value){const parsed=JSON.parse(value);if(parsed&&parsed.partidoId)out[key]=parsed;}}}}catch(e){throw new Error("No se pudieron leer todas las anotaciones iScore: "+e.message);}return out;}
function exportForGame(partidoId){const id=String(partidoId),key=KEY+"_analizador_"+id.replace(/[^a-z0-9_-]/gi,"_");const raw=localStorage.getItem(key);if(!raw)return null;const parsed=JSON.parse(raw);if(parsed.partidoId!==id)throw new Error("La anotación guardada no corresponde al partido.");return parsed;}
function validateAll(snapshot){if(!snapshot||typeof snapshot!=="object"||Array.isArray(snapshot))return false;for(const [key,state] of Object.entries(snapshot)){if(!key.startsWith(KEY+"_")||!state||typeof state!=="object"||!state.partidoId)return false;const expected=KEY+"_analizador_"+String(state.partidoId).replace(/[^a-z0-9_-]/gi,"_");if(key!==expected&&key!==KEY+"_narrador_"+String(state.partidoId).replace(/[^a-z0-9_-]/gi,"_"))return false;}return true;}
function importAll(snapshot){if(!validateAll(snapshot))return false;const before={};try{for(const key of Object.keys(snapshot)){before[key]=localStorage.getItem(key);}for(const [key,state] of Object.entries(snapshot)){localStorage.setItem(key,JSON.stringify(state));}return true;}catch(e){for(const key of Object.keys(before)){try{if(before[key]===null)localStorage.removeItem(key);else localStorage.setItem(key,before[key]);}catch(_){}}return false;}}
function importForGame(partidoId,state,namespace="analizador"){const id=String(partidoId),ns=String(namespace);if(!["analizador","narrador"].includes(ns)||!state||state.partidoId!==id||!Array.isArray(state.jugadas)||!state.marcador||!state.bases)return false;const key=KEY+"_"+ns+"_"+id.replace(/[^a-z0-9_-]/gi,"_");return persistState(localStorage,key,state);}
root.TigresAnotacionIScoreAnalizador={mount,read:()=>lastState?JSON.parse(JSON.stringify(lastState)):null,exportAll,exportForGame,importAll,importForGame,validateAll,testHooks:{loadStoredState,persistState}};
})(window);
