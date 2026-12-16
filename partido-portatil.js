(function(){
"use strict";
const KEY="tigres_recreacion_partidos_prueba_v1";
const POS=[["P","1 · Lanzador"],["C","2 · Receptor"],["1B","3 · Primera base"],["2B","4 · Segunda base"],["3B","5 · Tercera base"],["SS","6 · Campocorto"],["LF","7 · Jardín izquierdo"],["CF","8 · Jardín central"],["RF","9 · Jardín derecho"],["BD","BD · Bateador designado"],["BA","BA · Bateador asignado"]];
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const read=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(x)?x:[]}catch{return[]}};
const write=x=>localStorage.setItem(KEY,JSON.stringify(x));
const id=()=>"rp-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);

/* PANEL ANOTACIÓN COMPLETA · PRUEBA 464. Motor de resolución de jugadas del panel completo. Cada corredor tiene una
   decisión explícita; los recorridos y el marcador se derivan del resultado. */
function simularJugada(estado, jugada){
 const s=JSON.parse(JSON.stringify(estado||{}));
 s.bases=s.bases||{first:null,second:null,third:null};
 s.marcador=s.marcador||{tigres:0,rival:0};
 s.estadisticas=s.estadisticas||{hits:0,errores:0,outs:0};
 const antes={...s.bases}, despues={first:null,second:null,third:null};
 const outsAntes=Number(s.outs)||0, outsStatsAntes=Number(s.estadisticas.outs)||0;
 const destinos={first:jugada.corredores?.first||"",second:jugada.corredores?.second||"",third:jugada.corredores?.third||""};
 const team=jugada.equipoBateador==="Rival"?"rival":"tigres";
 const rutas=[];
 const baseLabel={first:"1B",second:"2B",third:"3B"};
 const mover=(nombre,desde,destino)=>{
  if(!nombre)return;
  if(destino==="home"){s.marcador[team]=(Number(s.marcador[team])||0)+1;rutas.push({jugador:nombre,desde,hasta:"home",anota:true});return;}
  if(destino==="out"){s.estadisticas.outs++;rutas.push({jugador:nombre,desde,hasta:"out"});return;}
  const key=({"1B":"first","2B":"second","3B":"third","first":"first","second":"second","third":"third","hold":desde})[destino];
  if(key){if(despues[key])throw Error("Dos corredores no pueden ocupar la misma base. Revisa los avances.");despues[key]=nombre;rutas.push({jugador:nombre,desde,hasta:key==="first"?"1B":key==="second"?"2B":"3B"});}
 };
 const tipo=jugada.tipo;
 if(tipo==="double_play"&&!antes.first&&!antes.second&&!antes.third)throw Error("No hay corredores para completar una doble matanza.");
 if(tipo==="triple_play"&&[antes.first,antes.second,antes.third].filter(Boolean).length<2)throw Error("Una triple matanza requiere al menos dos corredores en base.");
 const defaults={
  single:{third:"home",second:"3B",first:"2B",batter:"1B"},
  double:{third:"home",second:"home",first:"3B",batter:"2B"},
  triple:{third:"home",second:"home",first:"home",batter:"3B"},
  home_run:{third:"home",second:"home",first:"home",batter:"home"},
  walk:{third:"hold",second:"hold",first:"2B",batter:"1B"},
  hit_by_pitch:{third:"hold",second:"hold",first:"2B",batter:"1B"},
  error:{third:"home",second:"3B",first:"2B",batter:"1B"},
  out:{third:"hold",second:"hold",first:"hold",batter:"out"},
  strikeout:{third:"hold",second:"hold",first:"hold",batter:"out"},
  sacrifice_fly:{third:"home",second:"hold",first:"hold",batter:"out"},
  productive_out:{third:"home",second:"hold",first:"hold",batter:"out"}
 };
 const d={...(defaults[tipo]||defaults.out)};
 if(tipo==="walk"||tipo==="hit_by_pitch"){d.third=antes.third?"home":"hold";d.second=antes.second?(antes.third?"3B":"hold"):"hold";d.first=antes.first?"2B":"hold";}
 if(tipo==="double_play"){d.batter="out";if(antes.first)d.first="out";else if(antes.second)d.second="out";else if(antes.third)d.third="out";}
 if(tipo==="triple_play"){d.batter="out";if(antes.first)d.first="out";if(antes.second)d.second="out";if(antes.third)d.third="out";}
 for(const key of ["third","second","first"])mover(antes[key],key,destinos[key]||d[key]);
 const batter=jugada.bateador||"Bateador";
 mover(batter,"home",jugada.destinoBateador||d.batter);
 if(["single","double","triple","home_run"].includes(tipo))s.estadisticas.hits++;
 if(tipo==="error")s.estadisticas.errores++;
 s.outs=outsAntes+(Number(s.estadisticas.outs)||0)-outsStatsAntes;
 s.bases=despues;
 return {estado:s,rutas,antes,despues:{...despues},carreras: s.marcador[team]-(Number(estado?.marcador?.[team])||0),hits:s.estadisticas.hits-(Number(estado?.estadisticas?.hits)||0),errores:s.estadisticas.errores-(Number(estado?.estadisticas?.errores)||0)};
}

const base=()=>({schema:"tigres-partido-v1",id:id(),rival:"",fecha:new Date().toISOString().slice(0,10),local:"Tigres",entradas:9,marcador:{tigres:0,rival:0},alineacion:[],lanzadorInicial:"",cambios:[],jugadas:[],creado:new Date().toISOString()});
function desdeAnotacionPrueba(data,sourceId){
 const score=data.marcador||{},stableId=data.id||sourceId||("panel-"+String(data.rival||"Rival").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9]+/gi,"-").toLowerCase()+"-"+(data.fecha||"sin-fecha"));
 return {schema:"tigres-partido-v1",id:stableId,rival:data.rival||"Rival",fecha:data.fecha||new Date().toISOString().slice(0,10),local:data.local||"Tigres",entradas:data.entradas||9,marcador:{tigres:Number(score.Tigres)||0,rival:Number(score.Rival)||0},estadoJuego:{inning:data.inning||1,half:data.mitad||"alta",outs:data.outs||0,bases:data.bases||{first:null,second:null,third:null},marcador:{tigres:Number(score.Tigres)||0,rival:Number(score.Rival)||0},estadisticas:{hits:0,errores:0,outs:0}},turnoBateo:data.turno||1,usaBD:data.usaBD!==false,alineacion:(data.alineacion||[]).map(p=>({orden:p.orden,jugador:p.nombre||"",posicion:p.posicion||""})),lanzadorInicial:data.lanzador||"",cambios:data.cambios||[],jugadas:[],anotacionJuegoPrueba:JSON.parse(JSON.stringify(data)),creado:new Date().toISOString()};
}
let partidos=read(),actual=null,indice=0;
function mount(root,modo){
 if(!root)return;
 root.innerHTML='<section class="panel" style="border:1px solid #d18a34;border-radius:12px;padding:14px;margin:12px 0"><h2>Partido portátil · '+(modo==="narrador"?"Narrador":"Analizador")+'</h2><p>Registro y recreación local. Los datos se guardan en un archivo JSON independiente; no modifica la base estadística de Tigres.</p><div id="rpFicha"></div><div id="rpAcciones"></div><div id="rpLista"></div><div id="rpReplay"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button id="rpExport">Exportar partido JSON</button><button id="rpImport">Importar JSON</button><input id="rpFile" type="file" accept=".json,application/json" hidden></div></section>';
 const $=s=>root.querySelector(s);
 function save(){if(!actual)return;const i=partidos.findIndex(p=>p.id===actual.id);if(i<0)partidos.push(actual);else partidos[i]=actual;write(partidos);render();}
 function select(idv){actual=partidos.find(p=>p.id===idv)||null;indice=0;render();}
 function render(){
  const f=$("#rpFicha"),a=$("#rpAcciones"),l=$("#rpLista"),r=$("#rpReplay");
  f.innerHTML='<label>Rival <input id="rpRival" value="'+esc(actual?.rival||"")+'" placeholder="Nombre del equipo rival"></label><label>Fecha <input id="rpFecha" type="date" value="'+esc(actual?.fecha||new Date().toISOString().slice(0,10))+'"></label><label>Equipo local <select id="rpLocal"><option '+(actual?.local==="Tigres"?"selected":"")+' value="Tigres">Tigres local</option><option '+(actual?.local==="Rival"?"selected":"")+' value="Rival">Tigres visitante</option></select></label><label>Entradas <input id="rpEntradas" type="number" min="1" max="20" value="'+esc(actual?.entradas||9)+'"></label><button id="rpCrear">Crear / guardar ficha</button> <select id="rpSelect"><option value="">Abrir partido guardado…</option>'+partidos.map(p=>'<option value="'+esc(p.id)+'" '+(actual?.id===p.id?"selected":"")+'>'+esc(p.fecha+" · "+(p.rival||"Sin rival"))+'</option>').join("")+'</select>';
  $("#rpCrear").onclick=()=>{if(!actual)actual=base();actual.rival=$("#rpRival").value.trim();actual.fecha=$("#rpFecha").value;actual.local=$("#rpLocal").value;actual.entradas=Math.max(1,Math.min(20,Number($("#rpEntradas").value)||9));save();};
  $("#rpSelect").onchange=e=>select(e.target.value);
  if(!actual){a.innerHTML="<p>Crea una ficha o importa un partido JSON.</p>";l.innerHTML="";r.innerHTML="";return;}
  if(!actual.alineacion.length)actual.alineacion=Array.from({length:9},(_,i)=>({orden:i+1,jugador:"",posicion:["CF","SS","LF","1B","3B","RF","2B","C","BD"][i]}));
  a.innerHTML='<h3>Alineación inicial</h3><p>Completa los nueve puestos y el pitcher. Los cambios posteriores se guardan en el historial y no borran la alineación original.</p><div style="display:grid;grid-template-columns:42px 1fr minmax(110px, .8fr);gap:6px">'+actual.alineacion.map((x,i)=>'<b>'+x.orden+'</b><input data-rpj="'+i+'" value="'+esc(x.jugador)+'" placeholder="Nombre del bateador"><select data-rpp="'+i+'">'+POS.map(p=>'<option value="'+p[0]+'" '+(x.posicion===p[0]?"selected":"")+'>'+p[1]+'</option>').join("")+'</select>').join("")+'</div><label>Pitcher inicial <input id="rpPitcher" value="'+esc(actual.lanzadorInicial)+'" placeholder="Nombre del lanzador"></label><button id="rpLineup">Guardar alineación</button><h3>Cambios de jugadores / posiciones</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px"><label>Entrada <input id="rpChIn" type="number" min="1" max="20" value="1"></label><label>Sale <input id="rpSale" placeholder="Jugador que sale"></label><label>Entra <input id="rpEntra" placeholder="Jugador que entra"></label><label>Orden al bate <input id="rpOrden" type="number" min="1" max="9" placeholder="1–9"></label><label>Posición nueva <select id="rpPos">'+POS.map(p=>'<option value="'+p[0]+'">'+p[1]+'</option>').join("")+'</select></label><label>Motivo / detalle <input id="rpMotivo" placeholder="Cambio o movimiento"></label></div><button id="rpCambio">Registrar cambio</button><h3>Registrar jugada breve</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px"><label>Entrada <input id="rpIn" type="number" min="1" max="20" value="1"></label><label>Parte <select id="rpMitad"><option value="alta">Alta</option><option value="baja">Baja</option></select></label><label>Equipo al bate <select id="rpBatea"><option value="Rival">'+esc(actual.rival||"Rival")+'</option><option value="Tigres">Tigres</option></select></label><label>Bateador <input id="rpBateador" placeholder="Nombre"></label><label>Jugada <select id="rpTipo"><option value="out">Out</option><option value="single">Hit</option><option value="double">Doble</option><option value="triple">Triple</option><option value="home_run">Jonrón</option><option value="walk">BB</option><option value="error">Error</option><option value="sacrifice_fly">Fly sacrificio</option><option value="double_play">Doble play</option><option value="other">Otra</option></select></label><label>Descripción / conteo <input id="rpDesc" placeholder="Rodado duro 6-3, 2-2"></label><label>Corredores / carreras <input id="rpCorr" placeholder="Mora a 2B; CA Paredes"></label></div><button id="rpJugada">Guardar jugada</button>';

  /* Panel de anotación de campo: turno, bases, decisiones y resultado automático. */
  a.insertAdjacentHTML("beforeend",'<section class="rp-live-panel"><h3>Panel completo de anotación</h3><p>El turno se toma de la alineación. Al registrar un batazo se resuelven por separado los avances de los corredores.</p><div class="rp-live-grid"><label>Turno al bate <select id="rpTurno"></select></label><label>Equipo al bate <select id="rpEquipo"><option value="Tigres">Tigres</option><option value="Rival">'+esc(actual.rival||"Rival")+'</option></select></label><label>Entrada <input id="rpLiveInning" type="number" min="1" value="1"></label><label>Mitad <select id="rpLiveHalf"><option value="alta">Alta</option><option value="baja">Baja</option></select></label><label>Outs <select id="rpLiveOuts"><option>0</option><option>1</option><option>2</option></select></label></div><div class="rp-diamond"><div><small>3B</small><b id="rpBaseThird">Vacía</b></div><div><small>2B</small><b id="rpBaseSecond">Vacía</b></div><div><small>1B</small><b id="rpBaseFirst">Vacía</b></div><div><small>HOME</small><b id="rpHomeBatter">Al bate</b></div></div><div class="rp-live-grid"><label>Resultado del bateador <select id="rpLiveType"><option value="single">Hit sencillo</option><option value="double">Doble</option><option value="triple">Triple</option><option value="home_run">Jonrón</option><option value="walk">Base por bolas</option><option value="hit_by_pitch">Pelotazo</option><option value="error">Alcanza por error</option><option value="out">Out</option><option value="strikeout">Ponche</option><option value="sacrifice_fly">Fly de sacrificio</option><option value="productive_out">Out productivo</option><option value="double_play">Doble play</option><option value="triple_play">Triple play</option></select></label><label>Destino del bateador <select id="rpBatterDest"><option value="">Automático según resultado</option><option value="1B">Primera base</option><option value="2B">Segunda base</option><option value="3B">Tercera base</option><option value="home">Anota</option><option value="out">Out</option></select></label></div><h4>Decisión de cada corredor</h4><div id="rpRunnerChoices" class="rp-live-grid"></div><h4>Ubicación de la conexión y defensa</h4><div id="rpPlayField"></div><button id="rpApplyPlay" type="button" class="rp-confirm">CONFIRMAR JUGADA Y ACTUALIZAR MARCADOR</button><p id="rpLiveSummary" aria-live="polite"></p><div id="rpLiveHistory"></div></section>');
  actual.estadoJuego=actual.estadoJuego||{inning:1,half:"alta",outs:0,bases:{first:null,second:null,third:null},marcador:{tigres:0,rival:0},estadisticas:{hits:0,errores:0,outs:0}};
  
  const baseNames={first:"Primera base",second:"Segunda base",third:"Tercera base"};
  let playField=window.TigresTerreno?.mount($("#rpPlayField"),actual.terrenoActivo||{})||null;
  const getLineup=()=>actual.alineacion.filter(x=>x.jugador);
  const renderLive=()=>{
   const lineup=getLineup();if(!actual.turnoBateo)actual.turnoBateo=1;
   const turn=$("#rpTurno");turn.innerHTML=lineup.map(x=>'<option value="'+x.orden+'" '+(Number(actual.turnoBateo)===Number(x.orden)?"selected":"")+'>'+x.orden+'. '+esc(x.jugador)+' · '+esc(x.posicion)+'</option>').join("")||'<option value="">Guarda primero la alineación</option>';
   const st=actual.estadoJuego;
   $("#rpLiveInning").value=st.inning||1;$("#rpLiveHalf").value=st.half||"alta";$("#rpLiveOuts").value=st.outs||0;
   $("#rpBaseFirst").textContent=st.bases.first||"Vacía";$("#rpBaseSecond").textContent=st.bases.second||"Vacía";$("#rpBaseThird").textContent=st.bases.third||"Vacía";
   $("#rpHomeBatter").textContent=lineup.find(x=>Number(x.orden)===Number(actual.turnoBateo))?.jugador||"Al bate";
   const choices=$("#rpRunnerChoices");choices.innerHTML=["third","second","first"].filter(k=>st.bases[k]).map(k=>'<label>'+baseNames[k]+' · '+esc(st.bases[k])+'<select data-runner="'+k+'"><option value="">Automático</option><option value="hold">Se queda</option><option value="1B">Avanza a 1B</option><option value="2B">Avanza a 2B</option><option value="3B">Avanza a 3B</option><option value="home">Llega a Home y anota</option><option value="out">Es Out</option></select></label>').join("")||"<p>No hay corredores en base.</p>";
   $("#rpLiveSummary").textContent="Marcador: Tigres "+(st.marcador.tigres||0)+" — "+(st.marcador.rival||0)+" "+esc(actual.rival||"Rival")+" · Hits "+(st.estadisticas.hits||0)+" · Errores "+(st.estadisticas.errores||0)+" · Outs "+(st.outs||0);
   $("#rpLiveHistory").innerHTML='<h4>Jugadas del panel</h4><ol>'+actual.jugadas.filter(x=>x.panelCompleto).map(x=>'<li>Entrada '+x.entrada+' · '+esc(x.bateador)+' · '+esc(x.tipo)+' · '+(x.carreras||0)+' carrera(s) · '+esc(x.recorridos.map(r=>r.jugador+': '+r.desde+' → '+r.hasta).join('; '))+'</li>').join("")+'</ol>';
  };
  $("#rpApplyPlay").onclick=()=>{
   const batter=getLineup().find(x=>Number(x.orden)===Number($("#rpTurno").value))?.jugador;
   if(!batter){alert("Completa y guarda la alineación antes de anotar.");return;}
   const st=actual.estadoJuego;st.inning=Math.max(1,Number($("#rpLiveInning").value)||1);st.half=$("#rpLiveHalf").value;st.outs=Number($("#rpLiveOuts").value)||0;
   const corredores={};$("#rpRunnerChoices").querySelectorAll("[data-runner]").forEach(el=>{corredores[el.dataset.runner]=el.value;});
   let sim;try{sim=simularJugada(st,{tipo:$("#rpLiveType").value,bateador:batter,equipoBateador:$("#rpEquipo").value,corredores,destinoBateador:$("#rpBatterDest").value});}catch(err){alert(err.message);return;}
   const terreno=playField?.read()||{};
   actual.estadoJuego=sim.estado;actual.marcador={...sim.estado.marcador};actual.terrenoActivo={};
   const evento={id:id(),panelCompleto:true,entrada:st.inning,mitad:st.half,equipoBateador:$("#rpEquipo").value,bateador:batter,orden:Number($("#rpTurno").value),tipo:$("#rpLiveType").value,carreras:sim.carreras,hits:sim.hits,errores:sim.errores,recorridos:sim.rutas,basesAntes:sim.antes,basesDespues:sim.despues,marcador:{...sim.estado.marcador},batazo:terreno.batazo||null,ubicacionDefensiva:terreno.ubicacionDefensiva||null,recorridosCorredores:sim.rutas.map(r=>({jugador:r.jugador,desde:({home:"home",first:"1",second:"2",third:"3"})[r.desde]||r.desde,hasta:({home:"home","1B":"1","2B":"2","3B":"3",out:"out"})[r.hasta]||r.hasta})),terrenoRecorridos:terreno.recorridosCorredores||[],creado:new Date().toISOString()};
   actual.jugadas.push(evento);
   const lineup=getLineup(),idx=lineup.findIndex(x=>Number(x.orden)===Number($("#rpTurno").value));actual.turnoBateo=lineup[(idx+1)%lineup.length]?.orden||1;
   if(sim.estado.outs>=3){sim.estado.outs=0;sim.estado.bases={first:null,second:null,third:null};sim.estado.half=sim.estado.half==="alta"?"baja":"alta";if(sim.estado.half==="alta")sim.estado.inning++;}
   save();renderLive();
  };
  renderLive();


  a.insertAdjacentHTML("beforeend",'<div class="rp-live-grid"><label>Cantidad de bateadores<select id="rpBattersCount"><option value="9">9 bateadores</option><option value="10">10 bateadores</option></select></label><label>Uso del BD / lanzador<select id="rpDhMode"><option value="bd">Con bateador designado</option><option value="pitcher">El lanzador ocupa turno al bate</option></select></label><button id="rpApplyLineupMode" type="button">Aplicar configuración de alineación</button></div>');
  $("#rpBattersCount").value=String(actual.alineacion.length===10?10:9);
  $("#rpDhMode").value=actual.usaBD===false?"pitcher":"bd";
  $("#rpApplyLineupMode").onclick=()=>{
   const n=Number($("#rpBattersCount").value)||9, useDH=$("#rpDhMode").value==="bd";
   while(actual.alineacion.length<n)actual.alineacion.push({orden:actual.alineacion.length+1,jugador:"",posicion:actual.alineacion.length===9?"BA":"P"});
   actual.alineacion=actual.alineacion.slice(0,n).map((x,i)=>({...x,orden:i+1}));
   actual.usaBD=useDH;
   if(!useDH){const bd=actual.alineacion.find(x=>x.posicion==="BD");if(bd)bd.posicion="P";}
   else if(!actual.alineacion.some(x=>x.posicion==="BD"))actual.alineacion[actual.alineacion.length-1].posicion="BD";
   save();
  };

  $("#rpLineup").onclick=()=>{root.querySelectorAll("[data-rpj]").forEach(n=>actual.alineacion[Number(n.dataset.rpj)].jugador=n.value.trim());root.querySelectorAll("[data-rpp]").forEach(n=>actual.alineacion[Number(n.dataset.rpp)].posicion=n.value);actual.lanzadorInicial=$("#rpPitcher").value.trim();if(actual.usaBD===false){const filaP=actual.alineacion.find(x=>x.posicion==="P");if(filaP&&actual.lanzadorInicial)filaP.jugador=actual.lanzadorInicial;}save();};
  $("#rpCambio").onclick=()=>{actual.cambios.push({id:id(),entrada:Number($("#rpChIn").value)||1,sale:$("#rpSale").value.trim(),entra:$("#rpEntra").value.trim(),orden:Number($("#rpOrden").value)||null,posicion:$("#rpPos").value,motivo:$("#rpMotivo").value.trim(),fecha:new Date().toISOString()});save();};
  $("#rpJugada").onclick=()=>{const desc=$("#rpDesc").value.trim();actual.jugadas.push({id:id(),entrada:Number($("#rpIn").value)||1,mitad:$("#rpMitad").value,equipoBateador:$("#rpBatea").value,bateador:$("#rpBateador").value.trim(),tipo:$("#rpTipo").value,descripcion:desc,corredores:$("#rpCorr").value.trim(),texto:[$("#rpTipo").selectedOptions[0].text,desc,$("#rpCorr").value.trim()].filter(Boolean).join(" · "),creado:new Date().toISOString()});save();};
  l.innerHTML='<h3>Secuencia guardada</h3><p><b>Cambios:</b> '+actual.cambios.length+' · <b>Jugadas:</b> '+actual.jugadas.length+'</p><ol>'+actual.cambios.map(c=>'<li>Entrada '+c.entrada+': '+esc(c.sale||"")+' → '+esc(c.entra||"")+" · "+esc(c.posicion||"")+" "+esc(c.motivo||"")+'</li>').join("")+actual.jugadas.map(j=>'<li>Entrada '+j.entrada+' '+esc(j.mitad)+' · '+esc(j.equipoBateador)+' · '+esc(j.bateador)+': '+esc(j.texto)+'</li>').join("")+'</ol>';
  r.innerHTML='<h3>Recrear partido sin conexión</h3><p>Avanza y retrocede por cada jugada guardada. El contenido del JSON es suficiente para estudiar la secuencia offline.</p><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button id="rpPrev">Anterior</button><button id="rpNext">Siguiente</button><span id="rpPaso"></span></div><article id="rpFrame" style="padding:12px;border:1px solid #888;border-radius:8px;margin-top:8px"></article><div id="rpMaps"></div>';
  const panelState=actual.anotacionJuegoPrueba;const panelRecords=Array.isArray(panelState?.jugadas)?panelState.jugadas:[];const panelSeq=panelRecords.map((j,i)=>({id:j.id||"panel-"+i,entrada:j.entrada||1,mitad:j.mitad||"alta",equipoBateador:j.equipo||"Tigres",bateador:j.bateador||"",tipo:j.resultado||"",texto:j.descripcion||j.resultado||"",carreras:j.carreras||0,outs:j.outs||0,rutas:j.rutas||[],puntoBatazo:j.puntoBatazo||null,zona:j.zona||"",contacto:j.contacto||"",dureza:j.dureza||"",intervencionesDefensivas:j.intervencionesDefensivas||[]}));const seq=(panelSeq.length?panelSeq:actual.jugadas.slice()).sort((x,y)=>x.entrada-y.entrada||((x.mitad==="alta"?0:1)-(y.mitad==="alta"?0:1)));
  const show=()=>{const j=seq[indice];$("#rpPaso").textContent=(seq.length?indice+1:0)+" / "+seq.length;const routes=(j?.rutas||[]).map(x=>(x.nombre||x.jugador||"Corredor")+": "+(x.de||x.desde||"")+" → "+(x.a||x.hasta||"")).join("; ");const score=panelState?.marcador?"Marcador final: Tigres "+(panelState.marcador.Tigres||0)+" — "+(panelState.marcador.Rival||0)+" "+(actual.rival||"Rival"):"";const field=j?.puntoBatazo?"Punto de batazo: "+j.puntoBatazo.x+", "+j.puntoBatazo.y:"";const defense=(j?.intervencionesDefensivas||[]).map(x=>x.defensor+" ("+x.rol+")").join(", ");$("#rpFrame").textContent=j?["Entrada "+j.entrada+" "+j.mitad+" · "+j.equipoBateador+" al bate","Bateador: "+j.bateador,"Jugada: "+(j.tipo||"")+" · "+(j.texto||""),"Carreras: "+(j.carreras||0)+" · Outs: "+(j.outs||0),routes?"Recorrido: "+routes:"",field,defense?"Defensa: "+defense:"",score].filter(Boolean).join("\\n"):"No hay jugadas guardadas para recrear.";};
  $("#rpPrev").onclick=()=>{indice=Math.max(0,indice-1);show();};$("#rpNext").onclick=()=>{indice=Math.min(Math.max(0,seq.length-1),indice+1);show();};show();if(window.TigresMapas){const source=panelSeq.length?panelSeq:actual.jugadas;const items=source.map(j=>({jugadorNombre:j.bateador,area:j.equipoBateador==="Tigres"?"ofensiva":"defensiva",propuesta:j.propuesta||{jugadorNombre:j.bateador,batazo:j.puntoBatazo||j.batazo,ubicacionDefensiva:j.ubicacionDefensiva,codigoBatazo:j.codigoBatazo,zona:j.zona,recorridosCorredores:j.rutas||[]}}));window.TigresMapas.renderizar($("#rpMaps"),items.filter(j=>j.area==="ofensiva"),items.filter(j=>j.area==="defensiva"),actual.alineacion.map(a=>({nombre:a.jugador,posicion:a.posicion})));}
 }
 $("#rpExport").onclick=()=>{if(!actual){alert("Crea o abre un partido primero.");return;}actual.exportadoEn=new Date().toISOString();const blob=new Blob([JSON.stringify(actual,null,2)],{type:"application/json"});const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=(actual.rival||"Rival").replace(/[^a-z0-9_-]/gi,"_")+"_partido_"+actual.fecha+".json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
 $("#rpImport").onclick=()=>$("#rpFile").click();
 $("#rpFile").onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{const x=JSON.parse(await file.text());let pack=x;if(x?.formato==="tigres-anotacion-prueba-v2"&&x.partido&&Array.isArray(x.partido.jugadas)){pack=desdeAnotacionPrueba(x.partido,x.archivoNarradorOriginal?.partido?.id||x.partido?.transferencia?.partidoId);pack.archivoNarradorOriginal=x.archivoNarradorOriginal||null;}else if(x?.formato==="tigres-narraciones-transferencia-v1"&&x.partido&&Array.isArray(x.narraciones)){const p=x.partido;pack={schema:"tigres-partido-v1",id:p.id||id(),rival:p.rival||"Rival",fecha:p.fecha||new Date().toISOString().slice(0,10),local:p.local||"Tigres",entradas:p.entradas||9,marcador:p.marcador||{tigres:p.carrerasTigres||0,rival:p.carrerasRival||0},estadoJuego:p.estadoJuego||null,turnoBateo:p.turnoBateo||1,usaBD:p.usaBD!==false,alineacion:Array.isArray(p.alineacion)?p.alineacion:[],lanzadorInicial:p.lanzadorInicial||"",cambios:Array.isArray(p.cambios)?p.cambios:[],jugadas:[...(Array.isArray(p.jugadasPortatiles)?p.jugadasPortatiles:[]),...(x.narraciones||[]).map(n=>({id:n.id||id(),entrada:n.propuesta?.entrada||n.propuesta?.inning||n.entrada||n.inning||1,mitad:n.propuesta?.mitad||"baja",equipoBateador:n.area==="ofensiva"?"Tigres":"Rival",bateador:n.jugadorNombre||n.propuesta?.jugadorNombre||"",tipo:n.propuesta?.tipo||"other",descripcion:n.relatoOriginal||n.propuesta?.resultado||"",corredores:(n.propuesta?.recorridosCorredores||[]).map(r=>r.jugador+": "+r.desde+" a "+r.hasta).join("; "),batazo:n.propuesta?.batazo||null,ubicacionDefensiva:n.propuesta?.ubicacionDefensiva||null,codigoBatazo:n.propuesta?.codigoBatazo||"",propuesta:n.propuesta,texto:n.relatoOriginal||n.propuesta?.resultado||"Jugada importada"}))],anotacionJuegoPrueba:p.anotacionJuegoPrueba||null,narracionesOriginales:x.narraciones,formatoOrigen:x.formato};}if(!pack||pack.schema!=="tigres-partido-v1"||!Array.isArray(pack.jugadas)||!Array.isArray(pack.alineacion))throw new Error("El archivo no tiene el formato de partido Tigres, Narrador o anotación de prueba.");actual=pack;const i=partidos.findIndex(p=>p.id===pack.id);if(i<0)partidos.push(pack);else partidos[i]=pack;write(partidos);indice=0;render();}catch(err){alert("No se pudo importar: "+err.message);}e.target.value="";};
 render();
}
window.TigresPartidoPortatil={mount,read,simularJugada,desdeAnotacionPrueba};
})();