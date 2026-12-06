"use strict";
const KEY="tigres_narrador_borradores_v1";
let paquete=null, jugadas=leer(), reconocimiento=null;
function leer(){try{const x=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(x)?x:[]}catch{return[]}}
function guardar(){localStorage.setItem(KEY,JSON.stringify(jugadas));}
const $=id=>document.getElementById(id);
function descargar(nombre,obj){const blob=new Blob([JSON.stringify(obj,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function normalizar(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();}
function contarEventos(texto,patron){
 const re=new RegExp("(?:^|[,;|.!])\\s*(?:(\\d+)\\s*)?"+patron+"(?:\\s*(\\d+))?(?=$|[\\s,;|.!])","giu");
 let total=0,m;
 while((m=re.exec(texto))!==null)total+=Number(m[1]||m[2]||1);
 return total;
}
function extraerResumenBateador(relato){
 const limpio=String(relato||"").trim();
 const cabecera=limpio.match(/^\s*(.*?)\s*(?:\r?\n\s*|\s+)(\d+)\s*[-–]\s*(\d+)\b/i);
 if(!cabecera)return null;
 let nombre=cabecera[1].replace(/^(?:al\s+bate|bateador(?:\s+es)?|jugador)\s+/i,"").trim();
 if(!nombre||/^(?:el|la|un|una)$/i.test(nombre))return null;
 const detalle=limpio.slice(cabecera.index+cabecera[0].length).trim().replace(/^[|:;,.-]+\s*/,"");
 const t=detalle.replace(/\r?\n+/g,". ").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9,;|.! ]/g," ").replace(/\s+/g," ").trim();
 const contar=(p)=>contarEventos(t,p);
 const sencillos=contar("(?:hit|hits|imparable|imparables|sencillo|sencillos)");
 const dobles=contar("(?:doble|dobles|2b)");
 const triples=contar("(?:triple|triples|3b)");
 const jonrones=contar("(?:jonron|jonrones|cuadrangular|cuadrangulares|vuelacerca)");
 const hitsDetalle=sencillos+dobles+triples+jonrones;
 const flies=contar("(?:fly|flies|elevado|elevados|globo|globos)");
 const ponches=contar("(?:ponche|ponches|strikeout|strikeouts)");
 const outsExplicitos=contar("(?:out|outs|retirado|retirados|puesto\\s+out)");
 const outs=ponches+outsExplicitos;
 const bb=contar("(?:bb|base\\s+por\\s+bolas|bases\\s+por\\s+bolas|boleto|boletos)");
 const pelotazos=contar("(?:pelotazo|pelotazos|golpeado\\s+por\\s+(?:el\\s+)?lanzador)");
 const asistencias=contar("(?:asistencia|asistencias|ast)");
 const errores=contar("(?:error|errores)");
 const vecesAlBate=Number(cabecera[2]), hitsDeclarados=Number(cabecera[3]);
 const comparecencias=vecesAlBate+bb+pelotazos;
 const avisos=[];
 if(hitsDeclarados>vecesAlBate)avisos.push("Los hits declarados superan las veces al bate.");
 if(hitsDetalle!==hitsDeclarados)avisos.push("El detalle describe "+hitsDetalle+" hit(s), pero el resumen declara "+hitsDeclarados+".");
 if(hitsDetalle+outs>vecesAlBate)avisos.push("Los hits y outs detallados superan las veces al bate.");
 if(hitsDetalle+outs<vecesAlBate)avisos.push("Faltan "+(vecesAlBate-hitsDetalle-outs)+" turno(s) al bate por describir.");
 return {jugadorNombre:nombre,vecesAlBate,hitsDeclarados,hitsDetalle,sencillos,dobles,triples,jonrones,outs,flies,ponches,bb,pelotazos,comparecencias,asistencias,errores,detalle,avisos,coincide:avisos.length===0};
}

function extraerCarreras(relato,jugador){
 const t=normalizar(relato), nums={una:1,uno:1,un:1,dos:2,tres:3,cuatro:4,cinco:5};
 let impulsadas=0, anotadas=0, anotadores=[], impulsorNombre="";
 const cantidad=m=>m?(nums[m[1]]||Number(m[1])||1):1;
 const valido=n=>!!n&&!/^(una|uno|un|dos|tres|cuatro|cinco|carrera|carreras|el|la|los|las|a|por|y|con|en|es|hit)$/i.test(n.trim());
 const nombre=re=>{const m=t.match(re);return m&&m[1]?m[1].trim():"";};
 let m=t.match(/(?:impulsa|impulso|impulsan|remolca|remolco|remolcan|produce|produjo|empuja)\s+(?:(\d+|una|uno|un|dos|tres|cuatro|cinco)\s+)?(?:la\s+)?carreras?/i);
 if(m) impulsadas=cantidad(m);
 const destino=nombre(/carreras?\s+impulsadas?\s+a\s+([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*)?)(?=\s+(?:y|con|por|en|gracias)|[,;.]|$)/i);
 const por=nombre(/(?:impulsadas?|remolcadas?)\s+por\s+([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*)?)(?=\s+(?:y|con|en|gracias)|[,;.]|$)/i);
 if(destino){impulsadas=Math.max(impulsadas,1);anotadores.push(destino);}
 if(por){impulsadas=Math.max(impulsadas,1);impulsorNombre=por;}
 const porVerbo=t.match(/\b([a-z][a-z'-]*)\s+(?:impulsa|impulso|remolca|remolco)\s+a\s+([a-z][a-z'-]*)\b/i);
 if(porVerbo){impulsadas=Math.max(impulsadas,1);impulsorNombre=porVerbo[1];anotadores.push(porVerbo[2]);}
 const ci=t.match(/\bci\s*[:=]?\s*(\d+)/i);if(ci)impulsadas=Number(ci[1]);
 if(!impulsadas&&/carreras?\s+impulsadas?\s+(?:a|por)\s+[a-z]/i.test(t))impulsadas=1;
 if(impulsadas&&!impulsorNombre&&jugador)impulsorNombre=jugador;
 const anotaDespues=nombre(/\b([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*)?)\s+anota(?:n|do|da|ron)?\b/i);
 const anotaAntes=nombre(/\banota(?:n|do|da|ron)?\s+([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*)?)\b/i);
 const anotadaPor=nombre(/carreras?\s+anotadas?\s+por\s+([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*)?)(?=\s+(?:y|con|en)|[,;.]|$)/i);
 const quien=anotadaPor||anotaDespues||anotaAntes;
 if(quien&&valido(quien)){anotadores.push(quien);anotadas=1;}
 m=t.match(/(?:anota|anotan|anoto|anotaron|cruza el home|llega al home)\s+(?:(\d+|una|uno|un|dos|tres)\s+)?(?:la\s+)?carreras?/i);
 if(m)anotadas=Math.max(anotadas,cantidad(m));
 const ca=t.match(/\bca\s*[:=]?\s*(\d+)/i);if(ca)anotadas=Number(ca[1]);
 const jonron=/(?:jonron|cuadrangular|vuelacerca)/i.test(t);
 const bateadorAnota=/(?:el bateador|el propio jugador|el mismo|ella misma)\s+(?:anota|anoto|anot[aó]|cruza el home|llega al home)/i.test(t)||jonron;
 if(bateadorAnota)anotadas=Math.max(anotadas,1);
 anotadores=[...new Set(anotadores.filter(valido))];
 return {carrerasImpulsadas:impulsadas,carrerasAnotadas:anotadas,impulsorNombre,anotadores,anotaJugador:!!((jugador&&anotadores.some(n=>normalizar(n)===normalizar(jugador)))||bateadorAnota)};
}
function interpretar(relato){
 const resumen=extraerResumenBateador(relato);
 const t=normalizar(relato), p={tipo:"",jugadorNombre:"",tipoBatazo:"",dureza:"",direccion:"",resultado:"",observaciones:"",metodo:"reglas-offline",carrerasImpulsadas:0,carrerasAnotadas:0,impulsorNombre:"",anotadores:[],anotaJugador:false};
 if(resumen){
   const roster=(paquete?.jugadores||[]);
   const exact=roster.find(j=>normalizar(j.nombre)===normalizar(resumen.jugadorNombre));
   const parcial=roster.find(j=>normalizar(j.nombre).startsWith(normalizar(resumen.jugadorNombre))||normalizar(resumen.jugadorNombre).startsWith(normalizar(j.nombre)));
   resumen.jugadorNombre=(exact||parcial)?.nombre||resumen.jugadorNombre;
   p.tipo="resumen_bateador";p.jugadorNombre=resumen.jugadorNombre;p.resultado="Resumen ofensivo";p.resumenBateador=resumen;Object.assign(p,extraerCarreras(relato,resumen.jugadorNombre));
   p.observaciones=resumen.avisos.length?"Revisión necesaria: "+resumen.avisos.join(" "):"Resumen y detalle coinciden. Propuesta pendiente de validación del DT.";
   return p;
 }
 const bateador=String(relato).match(/(?:al\s+bate|bateador(?:\s+es)?|batea)\s+([\p{L}][\p{L}'’-]*(?:\s+[\p{L}][\p{L}'’-]*){0,2})/iu);
 if(bateador){let nombre=bateador[1].trim().replace(/\s+(conecta|pega|da|bate|recibe|se|falla).*$/i,"").trim();const roster=(paquete?.jugadores||[]);const exact=roster.find(j=>normalizar(j.nombre)===normalizar(nombre));const parcial=roster.find(j=>normalizar(j.nombre).startsWith(normalizar(nombre))||normalizar(nombre).startsWith(normalizar(j.nombre)));p.jugadorNombre=(exact||parcial)?.nombre||nombre;}
 if(/roletazo|rolling|rodado/.test(t))p.tipoBatazo="Roletazo";
 else if(/linea|lineazo/.test(t))p.tipoBatazo="Línea";
 else if(/\\bfly\\b|elevado|globo/.test(t))p.tipoBatazo="Fly";
 if(/dur[oa]|fuerte|solido|con fuerza/.test(t))p.dureza="Dura";
 else if(/suave|despacio|debil/.test(t))p.dureza="Suave";
 if(/jardin derecho|right field|\\brf\\b|hacia primera/.test(t))p.direccion="RF";
 else if(/jardin central|centro|\\bcf\\b/.test(t))p.direccion="CF";
 else if(/jardin izquierdo|\\blf\\b/.test(t))p.direccion="LF";
 else if(/tercera base|\\b3b\\b/.test(t))p.direccion="3B";
 else if(/shortstop|paracorto|\\bss\\b/.test(t))p.direccion="SS";
 else if(/segunda base|\\b2b\\b/.test(t))p.direccion="2B";
 else if(/primera base|\\b1b\\b/.test(t))p.direccion="1B";
 if(/jonron|cuadrangular|vuelacerca/.test(t)){p.tipo="home_run";p.resultado="Jonrón";}
 else if(/doble/.test(t)){p.tipo="double";p.resultado="Hit";}
 else if(/triple/.test(t)){p.tipo="triple";p.resultado="Hit";}
 else if(/base por bolas|boleto|recibe base|\\bbb\\b/.test(t)){p.tipo="walk";p.resultado="Base por bolas";}
 else if(/pelotazo|golpeado por/.test(t)){p.tipo="hit_by_pitch";p.resultado="Pelotazo";}
 else if(/ponche|strikeout/.test(t)){p.tipo="strikeout";p.resultado="Out";}
 else if(/error defensivo|por error|comete error|error del/.test(t)){p.tipo="fielding_error";p.resultado="Error";}
 else if(/hit|imparable|sencillo|conecta de hit/.test(t)){p.tipo="single";p.resultado="Hit";}
 else if(/out|puesto out|es retirado|lo retiran|capturado/.test(t)){p.tipo="out";p.resultado="Out";}
 else if(/roba|base robada/.test(t)){p.tipo="stolen_base";p.resultado="Otro";}
 if(p.tipoBatazo&&!p.resultado&&/hit|imparable/.test(t)){p.tipo="single";p.resultado="Hit";}
 Object.assign(p,extraerCarreras(relato,p.jugadorNombre));
 const faltan=[];if(!p.jugadorNombre)faltan.push("jugador");if(!p.tipo)faltan.push("acción o resultado");if(p.tipoBatazo&&!p.direccion)faltan.push("dirección");
 p.observaciones=faltan.length?"Revisión necesaria: no se pudo identificar "+faltan.join(", ")+".":"Interpretación automática inicial; requiere revisión del DT.";
 return p;
}
function pintarPartido(){if(!paquete){$("datosPartido").innerHTML="<p>Aún no hay un partido seleccionado.</p>";$("panelNarracion").hidden=true;return;}
 $("datosPartido").innerHTML="<p><b>Tigres vs. "+esc(paquete.partido.rival)+"</b><br>"+esc(paquete.partido.fecha)+" · "+esc(paquete.partido.id)+"</p><p>Jugadores disponibles: "+(paquete.jugadores||[]).length+"</p>";$("panelNarracion").hidden=false;}

function actualizarJugadores(){const dl=$("listaJugadores");if(dl)dl.innerHTML=(paquete?.jugadores||[]).map(j=>'<option value="'+esc(j.nombre)+'"></option>').join("");}
function accionesDelPartido(){return jugadas.filter(j=>j.partidoId===paquete?.partido?.id);}
function pintarMapas(){
 const cont=$("mapasJugador");if(!cont)return;
 const nombre=$("jugadorRegistro")?.value.trim();
 const registros=accionesDelPartido().filter(j=>!nombre||normalizar(j.jugadorNombre||j.propuesta?.jugadorNombre)===normalizar(nombre));
 const ofensivas=registros.filter(j=>j.area==="ofensiva"), defensivas=registros.filter(j=>j.area==="defensiva");
 const bloque=(titulo,items)=>'<article class="jugada"><h3>'+titulo+'</h3><p>Acciones registradas: <b>'+items.length+'</b></p>'+(items.length?'<ul>'+items.map(j=>'<li>'+esc(j.propuesta?.resultado||j.propuesta?.tipo||"Acción narrada")+' · '+esc(j.zona||j.propuesta?.direccion||"Zona no especificada")+' — '+esc(j.relatoOriginal)+'</li>').join("")+'</ul>':"<p>Sin acciones todavía.</p>")+'</article>';
 cont.innerHTML='<p><b>'+(nombre?esc(nombre):"Todos los jugadores registrados")+'</b></p>'+bloque("Mapa ofensivo · comparecencias al bate",ofensivas)+bloque("Mapa defensivo · intervenciones",defensivas);
}
$("jugadorRegistro").addEventListener("input",pintarMapas);
function pintarInterpretacion(){
 const relato=$("relato").value.trim(),p=interpretar(relato),r=p.resumenBateador;
 if(!relato){$("propuestaAutomatica").textContent="Escribe o dicta una jugada para generar su interpretación automáticamente.";return;}
 if(r){
  const filas=[["Veces al bate",r.vecesAlBate],["Hits declarados",r.hitsDeclarados],["Hits identificados en el detalle",r.hitsDetalle],["Sencillos",r.sencillos],["Dobles",r.dobles],["Triples",r.triples],["Jonrones",r.jonrones],["Outs detallados",r.outs],["Fly / elevados",r.flies],["Bases por bolas (BB)",r.bb],["Pelotazos",r.pelotazos],["Comparecencias al bate",r.comparecencias],["Asistencias",r.asistencias],["Errores",r.errores],["Carreras impulsadas en este relato",p.carrerasImpulsadas],["Carreras anotadas en este relato",p.carrerasAnotadas],["Impulsor identificado (CI)",p.impulsorNombre||"No indicado"],["Anotador identificado (CA)",p.anotadores.join(", ")||"No indicado"]];
  $("propuestaAutomatica").innerHTML='<b>Resumen ofensivo · '+esc(r.jugadorNombre)+'</b><ul>'+filas.map(x=>'<li>'+esc(x[0])+': <b>'+esc(x[1])+'</b></li>').join("")+'</ul><small>'+esc(r.coincide?"El resumen y el detalle coinciden.":r.avisos.join(" "))+'</small><p><small>BB y pelotazos suman comparecencias, pero no veces al bate. Asistencias y errores son registros defensivos separados.</small></p>';
  return;
 }
 $("propuestaAutomatica").innerHTML='<b>Interpretación automática:</b><ul><li>Jugador: '+esc(p.jugadorNombre||"No identificado")+'</li><li>Acción: '+esc(p.tipo||"No identificada")+'</li><li>Batazo: '+esc(p.tipoBatazo||"No indicado")+'</li><li>Dureza: '+esc(p.dureza||"No indicada")+'</li><li>Dirección: '+esc(p.direccion||"No indicada")+'</li><li>Resultado: '+esc(p.resultado||"No identificado")+'</li></ul><small>'+esc(p.observaciones)+'</small>';
 $("propuestaAutomatica").innerHTML+='<p><b>Carreras impulsadas:</b> '+esc(p.carrerasImpulsadas)+' · <b>Carreras anotadas:</b> '+esc(p.carrerasAnotadas)+' · <b>Anotó:</b> '+esc(p.anotadores.join(", ")||(p.anotaJugador?p.jugadorNombre:"No identificado"))+'</p>';
}
$("importarPartido").onclick=()=>$("archivoPartido").click();
$("archivoPartido").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(x.formato!=="tigres-partido-narrador-v1"||!x.partido?.id)throw Error("Formato no reconocido");paquete=x;pintarPartido();actualizarJugadores();pintarInterpretacion();pintarMapas();}catch(err){alert("No se pudo abrir el paquete de partido: "+err.message);}e.target.value="";};
$("nuevoPartido").onclick=()=>{const rival=prompt("Nombre del rival:");if(!rival)return;const fecha=prompt("Fecha del partido (AAAA-MM-DD):",new Date().toISOString().slice(0,10));if(!fecha)return;paquete={formato:"tigres-partido-narrador-v1",partido:{id:"manual-"+Date.now(),rival,fecha},jugadores:[]};pintarPartido();actualizarJugadores();pintarMapas();};
$("relato").addEventListener("input",pintarInterpretacion);
$("guardarJugada").onclick=()=>{if(!paquete)return;const relato=$("relato").value.trim();if(!relato){alert("Escribe o dicta la narración antes de guardar.");return;}const propuesta=interpretar(relato);const area=$("areaRegistro").value;const jugadorNombre=$("jugadorRegistro").value.trim()||propuesta.jugadorNombre||"";const zona=(relato.match(/\b(?:CF|LF|RF|SS|2B|3B|1B|P|C)\b/i)||[])[0]||propuesta.direccion||"";if(!jugadorNombre){alert("Indica el jugador antes de guardar la acción.");return;}const j={id:"nar-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),partidoId:paquete.partido.id,area,jugadorNombre,zona,narrador:$("narrador").value.trim(),relatoOriginal:relato,propuesta,estado:"pendiente",creado:new Date().toISOString()};jugadas.push(j);guardar();$("relato").value="";pintarInterpretacion();pintarJugadas();pintarMapas();};
function guardarAnotacionRapida(){
 if(!paquete){alert("Importa o crea primero la ficha del partido.");return;}
 const accion=$("accionRapida").value, jugador=$("jugadorRapido").value.trim(), ci=$("impulsorRapido").value.trim(), ca=$("anotadorRapido").value.trim();
 if(!jugador){alert("Indica el jugador relacionado con la acción.");return;}
 const nombres={single:"Hit sencillo",double:"Doble",triple:"Triple",home_run:"Jonrón",walk:"Base por bolas (BB)",hit_by_pitch:"Pelotazo",strikeout:"Ponche",out:"Out",ca:"Carrera anotada (CA)",ci:"Carrera impulsada (CI)",caci:"Carrera anotada e impulsada (CA+CI)"};
 const esCA=["ca","caci"].includes(accion), esCI=["ci","caci"].includes(accion);
 if(esCI&&!ci){alert("Indica quién impulsó la carrera (CI).");return;}
 if(esCA&&!ca){alert("Indica quién anotó la carrera (CA).");return;}
 const propuesta={tipo:accion,jugadorNombre:jugador,resultado:nombres[accion],carrerasImpulsadas:esCI?1:0,carrerasAnotadas:esCA?1:0,impulsorNombre:esCI?ci:"",anotadores:esCA?[ca]:[],anotaJugador:esCA&&normalizar(ca)===normalizar(jugador),observaciones:"Anotación rápida guardada como borrador; pendiente de validación del DT.",metodo:"anotacion-rapida"};
 const relato="Anotación rápida: "+nombres[accion]+". Jugador: "+jugador+(esCI?". CI impulsada por: "+ci:"")+(esCA?". CA anotada por: "+ca:"");
 jugadas.push({id:"nar-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),partidoId:paquete.partido.id,area:"ofensiva",jugadorNombre:jugador,zona:"",narrador:$("narrador").value.trim(),relatoOriginal:relato,propuesta,estado:"pendiente",creado:new Date().toISOString()});
 guardar();pintarJugadas();pintarMapas();$("jugadorRapido").value="";$("impulsorRapido").value="";$("anotadorRapido").value="";
}
$("guardarRapido").onclick=guardarAnotacionRapida;
function pintarJugadas(){let migradas=false;jugadas.forEach(j=>{if(!j.propuesta?.resumenBateador&&extraerResumenBateador(j.relatoOriginal)){j.propuesta=interpretar(j.relatoOriginal);migradas=true;}});if(migradas)guardar();$("contador").textContent=jugadas.length+" borrador(es) guardado(s)";$("listaJugadas").innerHTML=jugadas.length?jugadas.map(j=>{const r=j.propuesta?.resumenBateador;const resumen=r?"VB "+r.vecesAlBate+" · H "+r.hitsDeclarados+" · CA "+r.comparecencias+" · BB "+r.bb+" · Pelotazos "+r.pelotazos+" · AST "+r.asistencias+" · E "+r.errores:[j.propuesta.tipoBatazo,j.propuesta.dureza,j.propuesta.direccion,j.propuesta.resultado].filter(Boolean).join(" / ");return '<article class="jugada"><small>'+esc(j.area||"sin área")+' · '+esc(j.jugadorNombre||j.propuesta.jugadorNombre||"sin jugador")+' · '+esc(j.estado)+' · '+esc(new Date(j.creado).toLocaleString())+'</small><p><b>Relato original:</b><br>'+esc(j.relatoOriginal)+'</p><p><b>Interpretación automática:</b> '+esc(j.propuesta.tipo||"Acción no identificada")+' · '+esc(j.propuesta.jugadorNombre||"Jugador no identificado")+' · '+esc(resumen)+'</p><p><b>CI:</b> '+esc(j.propuesta.carrerasImpulsadas||0)+' · <b>Impulsor CI:</b> '+esc(j.propuesta.impulsorNombre||"No identificado")+' · <b>CA:</b> '+esc(j.propuesta.carrerasAnotadas||0)+' · <b>Anotador CA:</b> '+esc((j.propuesta.anotadores||[]).join(", ")||(j.propuesta.anotaJugador?j.jugadorNombre:"No identificado"))+'</p><p>'+esc(j.propuesta.observaciones)+'</p><button data-eliminar="'+esc(j.id)+'">Eliminar borrador</button></article>';}).join(""):"<p>No hay jugadas guardadas.</p>";document.querySelectorAll("[data-eliminar]").forEach(b=>b.onclick=()=>{jugadas=jugadas.filter(j=>j.id!==b.dataset.eliminar);guardar();pintarJugadas();pintarMapas();});}
$("exportar").onclick=()=>{if(!paquete){alert("Importa o crea primero la ficha del partido.");return;}const lista=jugadas.filter(j=>j.partidoId===paquete.partido.id).map(j=>{if(!j.propuesta?.metodo){j.propuesta=interpretar(j.relatoOriginal||"");}return j;});guardar();if(!lista.length){alert("No hay jugadas para transferir de este partido.");return;}const ahora=new Date();const dos=n=>String(n).padStart(2,"0");const fecha=String(paquete.partido.fecha||ahora.getFullYear()+"-"+dos(ahora.getMonth()+1)+"-"+dos(ahora.getDate())).replace(/[^0-9-]/g,"");const hora=dos(ahora.getHours())+"-"+dos(ahora.getMinutes());const rival=String(paquete.partido.rival||"Rival").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_|_$/g,"");const nombre="Tigres_vs_"+(rival||"Rival")+"_"+fecha+"_"+hora+".json";descargar(nombre,{formato:"tigres-narraciones-transferencia-v1",partido:paquete.partido,narraciones:lista,exportado:ahora.toISOString(),archivo:nombre});};
$("borrarTodo").onclick=()=>{if(confirm("¿Borrar todos los borradores guardados en este dispositivo? Esta acción no se puede deshacer.")){jugadas=[];guardar();pintarJugadas();}};
let vozActiva=false, reinicioVoz=null, intentosVoz=0;
let voskModel=null, voskRecognizer=null, voskStream=null, voskAudioContext=null, voskProcessor=null, voskSource=null, voskGain=null, voskCargando=null;
let vozTest={modo:"",inicio:0,fragmentos:0,propuestas:0,reinicios:0}, vozTestTimer=null;
function actualizarEstadoVoz(mensaje){$("estadoVoz").textContent=mensaje;}
function pintarPruebaVoz(){
 const s=Math.max(0,Math.floor((Date.now()-vozTest.inicio)/1000)), mm=String(Math.floor(s/60)).padStart(2,"0"), ss=String(s%60).padStart(2,"0");
 const etiqueta=vozTest.modo||"Sin prueba";
 $("estadisticaVoz").textContent=etiqueta+" · "+mm+":"+ss+" · Fragmentos: "+vozTest.fragmentos+" · Propuestas: "+vozTest.propuestas+" · Reinicios online: "+vozTest.reinicios+(s>=300&&vozTest.fragmentos>0&&vozTest.propuestas>0?" · PRUEBA DE 5 MINUTOS CUMPLIDA":"");
}
function iniciarPruebaVoz(modo){if(vozTestTimer)clearInterval(vozTestTimer);vozTest={modo,inicio:Date.now(),fragmentos:0,propuestas:0,reinicios:0};pintarPruebaVoz();vozTestTimer=setInterval(pintarPruebaVoz,1000);}
function registrarTextoVoz(texto){
 texto=String(texto||"").trim();if(!texto)return;
 const campo=$("relato");campo.value=(campo.value.trim()+" "+texto).trim();campo.dispatchEvent(new Event("input",{bubbles:true}));pintarInterpretacion();
 vozTest.fragmentos++;vozTest.propuestas++;pintarPruebaVoz();
}
function detenerReconocimientoInterno(){
 vozActiva=false;if(reinicioVoz){clearTimeout(reinicioVoz);reinicioVoz=null;}
 if(reconocimiento){const sesion=reconocimiento;reconocimiento=null;try{sesion.onresult=null;sesion.onerror=null;sesion.onend=null;sesion.onstart=null;sesion.abort();}catch(e){try{sesion.stop();}catch(e2){}}}
 $("iniciarVoz").disabled=false;$("detenerVoz").disabled=true;
}
function iniciarSesionChrome(){
 if(!vozActiva)return;
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){actualizarEstadoVoz("Este navegador no ofrece reconocimiento online.");detenerReconocimientoInterno();return;}
 const sesion=new SR();reconocimiento=sesion;sesion.lang="es-ES";sesion.continuous=true;sesion.interimResults=false;sesion.maxAlternatives=1;
 sesion.onresult=e=>{let texto="";for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)texto+=(e.results[i][0].transcript||"").trim()+" ";if(texto){registrarTextoVoz(texto);actualizarEstadoVoz("Online: transcripción activa.");}};
 sesion.onerror=e=>{if(reconocimiento!==sesion||!vozActiva)return;const fatal=["not-allowed","service-not-allowed","audio-capture"].includes(e.error);actualizarEstadoVoz("Online: "+e.error+(fatal?". Revisa permisos y micrófono.":". Reintentando reconocimiento online…"));if(fatal)detenerReconocimientoInterno();};
 sesion.onend=()=>{if(reconocimiento===sesion)reconocimiento=null;if(!vozActiva)return;intentosVoz++;vozTest.reinicios++;pintarPruebaVoz();const espera=Math.min(2500,350+intentosVoz*250);actualizarEstadoVoz("Chrome cerró la sesión; reinicio automático…");reinicioVoz=setTimeout(()=>{reinicioVoz=null;if(vozActiva)iniciarSesionChrome();},espera);};
 try{sesion.start();intentosVoz=0;actualizarEstadoVoz("Online: escuchando y transcribiendo en español…");}
 catch(err){intentosVoz++;const espera=Math.min(3000,500*intentosVoz);actualizarEstadoVoz("Reinicio online pendiente: "+err.message);reinicioVoz=setTimeout(()=>{reinicioVoz=null;if(vozActiva)iniciarSesionChrome();},espera);}
}
$("iniciarVoz").onclick=async()=>{if(vozActiva)return;await detenerVosk();vozActiva=true;intentosVoz=0;iniciarPruebaVoz("ONLINE · Chrome");$("iniciarVoz").disabled=true;$("detenerVoz").disabled=false;iniciarSesionChrome();};
$("detenerVoz").onclick=()=>{detenerReconocimientoInterno();actualizarEstadoVoz("Dictado online detenido por el usuario.");};
async function cargarModeloVosk(){
 if(voskModel)return voskModel;if(voskCargando)return voskCargando;
 voskCargando=(async()=>{
   if(!window.Vosk||typeof window.Vosk.createModel!=="function")throw new Error("No se cargó el motor local Vosk (vendor/vosk.js).");
   actualizarEstadoVoz("Offline: cargando modelo español local (primera carga puede tardar)…");
   const modelo=await window.Vosk.createModel("./model/vosk-model-small-es-0.42.tar.gz");modelo.setLogLevel(-2);voskModel=modelo;return modelo;
 })();
 try{return await voskCargando;}finally{voskCargando=null;}
}
async function detenerVosk(){
 $("iniciarVosk").disabled=false;$("detenerVosk").disabled=true;
 if(voskProcessor){voskProcessor.onaudioprocess=null;try{voskProcessor.disconnect();}catch(e){}voskProcessor=null;}
 if(voskSource){try{voskSource.disconnect();}catch(e){}voskSource=null;}
 if(voskGain){try{voskGain.disconnect();}catch(e){}voskGain=null;}
 if(voskStream){voskStream.getTracks().forEach(t=>t.stop());voskStream=null;}
 if(voskAudioContext){try{await voskAudioContext.close();}catch(e){}voskAudioContext=null;}
 if(voskRecognizer){try{voskRecognizer.remove();}catch(e){}voskRecognizer=null;}
}
$("iniciarVosk").onclick=async()=>{
 detenerReconocimientoInterno();$("iniciarVosk").disabled=true;
 try{
   if(!navigator.mediaDevices?.getUserMedia)throw new Error("El navegador no permite acceso al micrófono. Abre la app mediante HTTPS.");
   const modelo=await cargarModeloVosk();
   voskStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1,sampleRate:16000},video:false});
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error("AudioContext no está disponible.");
   voskAudioContext=new AC();await voskAudioContext.resume();
   voskRecognizer=new modelo.KaldiRecognizer();
   voskRecognizer.on("result",m=>{const t=m?.result?.text||"";if(t){registrarTextoVoz(t);actualizarEstadoVoz("Offline Vosk: transcripción local activa.");}});
   voskRecognizer.on("partialresult",m=>{const t=m?.result?.partial||"";if(t)actualizarEstadoVoz("Offline Vosk escuchando: "+t);});
   voskSource=voskAudioContext.createMediaStreamSource(voskStream);
   voskProcessor=voskAudioContext.createScriptProcessor(4096,1,1);
   voskGain=voskAudioContext.createGain();voskGain.gain.value=0;
   voskProcessor.onaudioprocess=e=>{if(!voskRecognizer)return;try{voskRecognizer.acceptWaveform(e.inputBuffer);}catch(err){actualizarEstadoVoz("Error procesando audio Vosk: "+err.message);}};
   voskSource.connect(voskProcessor);voskProcessor.connect(voskGain);voskGain.connect(voskAudioContext.destination);
   iniciarPruebaVoz("OFFLINE · Vosk español");$("detenerVosk").disabled=false;actualizarEstadoVoz("Offline: Vosk español cargado; micrófono conectado. Habla para comprobar la transcripción.");
 }catch(err){await detenerVosk();actualizarEstadoVoz("No se pudo iniciar Vosk: "+err.message);$("iniciarVosk").disabled=false;}
};
$("detenerVosk").onclick=async()=>{await detenerVosk();actualizarEstadoVoz("Dictado offline detenido por el usuario.");};

if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js",{updateViaCache:"none"}).then(reg=>reg.update()).catch(()=>{}));
$("estadoConexion").textContent=navigator.onLine?"Interpretación automática local disponible; conexión actual detectada.":"Sin Internet: narración e interpretación automática disponibles en este dispositivo.";
window.addEventListener("online",()=>{$("estadoConexion").textContent="Conexión disponible; la interpretación sigue funcionando localmente.";});window.addEventListener("offline",()=>{$("estadoConexion").textContent="Sin Internet: narración e interpretación automática disponibles.";});
pintarPartido();actualizarJugadores();pintarInterpretacion();pintarJugadas();pintarMapas();
