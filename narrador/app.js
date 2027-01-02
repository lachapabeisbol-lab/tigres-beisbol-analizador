"use strict";
const KEY="tigres_narrador_borradores_v1";
let paquete=null, jugadas=leer(), reconocimiento=null;
function leer(){try{const x=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(x)?x:[]}catch{return[]}}
function guardar(){localStorage.setItem(KEY,JSON.stringify(jugadas));}
const $=id=>document.getElementById(id);
function descargar(nombre,obj){const texto=JSON.stringify(obj,null,2);if(window.TigresAndroid&&typeof window.TigresAndroid.guardarArchivo==="function"){window.TigresAndroid.guardarArchivo(nombre,"application/json",btoa(unescape(encodeURIComponent(texto))));return;}const blob=new Blob([texto],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function normalizar(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();}
function contarEventos(texto,patron){
 const re=new RegExp("(?:^|[,;|.!])\\s*(?:(\\d+)\\s*)?"+patron+"(?:\\s*(\\d+))?(?=$|[\\s,;|.!])","giu");
 let total=0,m;
 while((m=re.exec(texto))!==null)total+=Number(m[1]||m[2]||1);
 return total;
}
function extraerResumenAccionSimple(relato){
 const limpio=String(relato||"").trim();
 const m=limpio.match(/^([\p{L}][\p{L}'’.-]*(?:\s+[\p{L}][\p{L}'’.-]*){0,4})\s*:\s*(.+)$/u);
 if(!m)return null;
 const nombre=m[1].trim(), detalle=m[2], t=normalizar(detalle);
 const tieneBB=/\b(?:bb|boleto|base por bolas)\b/i.test(t);
 const pelotazo=/\b(?:pelotazo|golpeado)\b/i.test(t);
 const jonron=/\b(?:hr|jonron|cuadrangular|vuelacerca)\b/i.test(t);
 const doble=/\b(?:2b|doble)\b/i.test(t), triple=/\b(?:3b|triple)\b/i.test(t);
 const sencillo=/^\s*(?:h|hit)\b/i.test(detalle)||/\b(?:hit|sencillo|imparable)\b/i.test(t);
 const hit=jonron||doble||triple||sencillo;
 const batted=/\b(?:rodado|roletazo|fly|elevado|linea|línea|foul|out)\b/i.test(detalle);
 const outs=!hit&&!tieneBB&&!pelotazo&&batted?1:0;
 const jonrones=jonron?1:0, dobles=doble&&!jonron?1:0, triples=triple&&!jonron&&!doble?1:0;
 const sencillos=hit&&!jonron&&!doble&&!triple?1:0;
 const hitsDetalle=sencillos+dobles+triples+jonrones;
 const bbIntencional=/\b(?:ibb|intencional)\b/i.test(tieneBB?detalle:"")?1:0;
 const bb=tieneBB&&!bbIntencional?1:0, pelotazosCount=pelotazo?1:0;
 if(!hit&&!outs&&!bb&&!bbIntencional&&!pelotazosCount)return null;
 const conteo=detalle.match(/\b([0-3])\s*[-–]\s*([0-2])\b/);
 return {jugadorNombre:nombre,vecesAlBate:hit||outs?1:0,hitsDeclarados:hitsDetalle,hitsDetalle,sencillos,dobles,triples,jonrones,outs,flies:/\b(?:fly|elevado)\b/i.test(detalle)?1:0,ponches:/\b(?:ponche|strikeout|ks|kl)\b/i.test(t)?1:0,bb,bbIntencional,pelotazos:pelotazosCount,comparecencias:1,asistencias:0,errores:/\b(?:error|e[1-9])\b/i.test(t)?1:0,detalle,conteo:conteo?conteo[0]:"",avisos:[],coincide:true,formato:"jugada_simple"};
}
function extraerResumenBateador(relato){
 const simple=extraerResumenAccionSimple(relato);
 if(simple)return simple;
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
 const bbIntencional=contar("(?:bases?\\s+por\\s+bolas\\s+intencional(?:es)?|boletos?\\s+intencional(?:es)?|ibb)");
 const bb=Math.max(0,contar("(?:bb|base\\s+por\\s+bolas|bases\\s+por\\s+bolas|boleto|boletos)")-bbIntencional);
 const pelotazos=contar("(?:pelotazo|pelotazos|golpeado\\s+por\\s+(?:el\\s+)?lanzador)");
 const asistencias=contar("(?:asistencia|asistencias|ast)");
 const errores=contar("(?:error|errores)");
 const vecesAlBate=Number(cabecera[2]), hitsDeclarados=Number(cabecera[3]);
 const comparecencias=vecesAlBate+bb+bbIntencional+pelotazos;
 const avisos=[];
 if(hitsDeclarados>vecesAlBate)avisos.push("Los hits declarados superan las veces al bate.");
 if(hitsDetalle!==hitsDeclarados)avisos.push("El detalle describe "+hitsDetalle+" hit(s), pero el resumen declara "+hitsDeclarados+".");
 if(hitsDetalle+outs>vecesAlBate)avisos.push("Los hits y outs detallados superan las veces al bate.");
 if(hitsDetalle+outs<vecesAlBate)avisos.push("Faltan "+(vecesAlBate-hitsDetalle-outs)+" turno(s) al bate por describir.");
 return {jugadorNombre:nombre,vecesAlBate,hitsDeclarados,hitsDetalle,sencillos,dobles,triples,jonrones,outs,flies,ponches,bb,bbIntencional,pelotazos,comparecencias,asistencias,errores,detalle,avisos,coincide:avisos.length===0};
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
function normalizarNombresCarreras(carreras,relato,roster){
 const canonico=nombre=>roster.find(j=>normalizar(j.nombre)===normalizar(nombre))?.nombre||nombre;
 const texto=normalizar(relato);
 const mencionados=roster.filter(j=>{
  const nombre=normalizar(j.nombre);
  if(!nombre)return false;
  const i=texto.indexOf(nombre);
  if(i<0)return false;
  const antes=texto.slice(0,i),despues=texto.slice(i+nombre.length);
  return /^\s+anota(?:n|do|da|ron)?\b/.test(despues)||
    /\banota(?:n|do|da|ron)?\s+(?:a\s+)?$/.test(antes);
 }).map(j=>j.nombre);
 carreras.anotadores=[...new Set([...(carreras.anotadores||[]).map(canonico),...mencionados])];
 carreras.impulsorNombre=canonico(carreras.impulsorNombre||"");
 return carreras;
}
function interpretar(relato){
 const resumen=extraerResumenBateador(relato);
 const p={tipo:"",jugadorNombre:"",tipoBatazo:"",dureza:"",direccion:"",resultado:"",observaciones:"",metodo:"motor-compartido",carrerasImpulsadas:0,carrerasAnotadas:0,impulsorNombre:"",anotadores:[],anotaJugador:false};
 const roster=paquete?.jugadores||[];
 if(resumen){
   const exact=roster.find(j=>normalizar(j.nombre)===normalizar(resumen.jugadorNombre));
   const parcial=roster.find(j=>normalizar(j.nombre).startsWith(normalizar(resumen.jugadorNombre))||normalizar(resumen.jugadorNombre).startsWith(normalizar(j.nombre)));
   resumen.jugadorNombre=(exact||parcial)?.nombre||resumen.jugadorNombre;
   p.tipo="resumen_bateador";p.jugadorNombre=resumen.jugadorNombre;p.resultado="Resumen ofensivo";p.resumenBateador=resumen;
   Object.assign(p,normalizarNombresCarreras(extraerCarreras(relato,resumen.jugadorNombre),relato,roster));
   const rbiExplicito=relato.match(/\\b(\\d+)\\s*(?:rbi|ci)\\b/i);
   if(rbiExplicito)p.carrerasImpulsadas=Number(rbiExplicito[1]);
   const caExplicitos=[...relato.matchAll(/\\bca\\s+([\\p{L}][\\p{L}'’-]*)/giu)].map(x=>x[1]);
   if(caExplicitos.length){p.anotadores=[...new Set([...(p.anotadores||[]),...caExplicitos])];p.carrerasAnotadas=Math.max(p.carrerasAnotadas||0,caExplicitos.length);}
   const comun=window.TigresAnotacion?.interpretarJugada(relato,roster)||{};
   Object.assign(p,{codigoBatazo:comun.codigoBatazo||"",codigoExcel:comun.codigoExcel||"",tipoBatazo:comun.tipoBatazo||"",dureza:comun.dureza||"",direccion:comun.direccion||"",posicionDestino:comun.posicionDestino||"",colorBatazo:comun.colorBatazo||"",batazos:comun.batazos||[]});
   p.observaciones=resumen.avisos.length?"Revisión necesaria: "+resumen.avisos.join(" "):"Resumen pendiente de validación del DT.";
   return p;
 }
 const comun=window.TigresAnotacion?.interpretarJugada(relato,roster)||{};
 Object.assign(p,comun);
 const area=$("areaRegistro")?.value||"ofensiva";
 if(area==="pitcheo"){
  const equivalencias={strikeout:"pitch_strikeout",walk:"pitch_walk",intentional_walk:"intentional_walk_allowed",single:"pitch_hit",double:"pitch_double",triple:"pitch_triple",home_run:"pitch_home_run",out:"pitching_out"};
  p.tipo=equivalencias[p.tipo]||p.tipo;
  p.resultado=({pitch_strikeout:"Ponche propinado",pitch_walk:"Base por bolas permitida",intentional_walk_allowed:"Base intencional permitida",pitch_hit:"Hit permitido",pitch_double:"Doble permitido",pitch_triple:"Triple permitido",pitch_home_run:"Jonrón permitido",pitching_out:"Out del lanzador"})[p.tipo]||p.resultado;
 }
 if(!p.jugadorNombre){
   const nombreLibre=String(relato||"").match(/^\s*([\p{L}][\p{L}'’-]*(?:\s+[\p{L}][\p{L}'’-]*){0,2})\s+(?:conecta|pega|bate|recibe|anota)/iu);
   if(nombreLibre)p.jugadorNombre=nombreLibre[1].trim();
 }
 Object.assign(p,normalizarNombresCarreras(extraerCarreras(relato,p.jugadorNombre),relato,roster));
 const faltan=[];if(!p.jugadorNombre)faltan.push("jugador");if(!p.tipo)faltan.push("acción o resultado");if(p.tipoBatazo&&!p.codigoBatazo&&!p.direccion)faltan.push("dirección");
 if(!p.observaciones)p.observaciones=faltan.length?"Revisión necesaria: no se pudo identificar "+faltan.join(", ")+".":"Interpretación compartida; requiere revisión del DT.";
 return p;
}
function pintarPartido(){
 const pantallaComun=$("panelComunNarrador"),datos=$("datosPartido"),panelNarracion=$("panelNarracion");
 if(!paquete){
  if(datos)datos.textContent="Aún no hay un partido seleccionado.";
  if(panelNarracion)panelNarracion.hidden=true;
  if(pantallaComun)pantallaComun.hidden=true;
  return;
 }
 if(!paquete.partido||typeof paquete.partido!=="object")throw new Error("El paquete no contiene una ficha de partido válida.");
 paquete.jugadores=Array.isArray(paquete.jugadores)?paquete.jugadores:[];
 if(pantallaComun)pantallaComun.hidden=false;
 if(datos)datos.innerHTML="<p><b>Tigres vs. "+esc(paquete.partido.rival||"Rival")+"</b><br>"+esc(paquete.partido.fecha||"Fecha no indicada")+" · "+esc(paquete.partido.id||"")+"</p><p>Jugadores disponibles: "+paquete.jugadores.length+"</p>";
 if(panelNarracion)panelNarracion.hidden=false;
 const panel=$("panelAnotacionNuevoNarrador");
 if(!panel)throw new Error("No se encontró el contenedor de anotación del Narrador (panelAnotacionNuevoNarrador).");
 if(!window.TigresAnotacionIScoreAnalizador?.mount)throw new Error("No se cargó el módulo de anotación compartido.");
 try{window.TigresAnotacionIScoreAnalizador.mount(panel,paquete.partido,paquete.jugadores,()=>{},()=>true,{role:"narrador"});}
 catch(error){if(datos)datos.textContent="La ficha se importó, pero no se pudo montar la pantalla de anotación: "+error.message;throw error;}
}
function actualizarJugadores(){const dl=$("listaJugadores");if(dl)dl.innerHTML=(paquete?.jugadores||[]).map(j=>'<option value="'+esc(j.nombre)+'"></option>').join("");}
function accionesDelPartido(){return jugadas.filter(j=>j.partidoId===paquete?.partido?.id);}
function pintarMapas(){
 const cont=$("mapasJugador");if(!cont)return;
 const nombre=$("jugadorRegistro")?.value.trim();
 const registros=accionesDelPartido().filter(j=>!nombre||normalizar(j.jugadorNombre||j.propuesta?.jugadorNombre)===normalizar(nombre));
 const ofensivas=registros.filter(j=>j.area==="ofensiva"), defensivas=registros.filter(j=>j.area==="defensiva");
 if(window.TigresMapas)window.TigresMapas.renderizar(cont,ofensivas,defensivas,paquete?.jugadores||[]);
}
$("jugadorRegistro").addEventListener("input",pintarMapas);
function pintarInterpretacion(){
 const campoRelato=$("relato"),salida=$("propuestaAutomatica");if(!campoRelato||!salida)return;
 const relato=campoRelato.value.trim(),p=interpretar(relato),r=p.resumenBateador;
 if(!relato){salida.textContent="Escribe o dicta una jugada para generar su interpretación automáticamente.";return;}
 if(r){
  const filas=[["Veces al bate",r.vecesAlBate],["Hits declarados",r.hitsDeclarados],["Hits identificados en el detalle",r.hitsDetalle],["Sencillos",r.sencillos],["Dobles",r.dobles],["Triples",r.triples],["Jonrones",r.jonrones],["Outs detallados",r.outs],["Fly / elevados",r.flies],["Bases por bolas (BB)",r.bb],["Pelotazos",r.pelotazos],["Comparecencias al bate",r.comparecencias],["Asistencias",r.asistencias],["Errores",r.errores],["Carreras impulsadas en este relato",p.carrerasImpulsadas],["Carreras anotadas en este relato",p.carrerasAnotadas],["Impulsor identificado (CI)",p.impulsorNombre||"No indicado"],["Anotador identificado (CA)",p.anotadores.join(", ")||"No indicado"]];
  salida.innerHTML='<b>Resumen ofensivo · '+esc(r.jugadorNombre)+'</b><ul>'+filas.map(x=>'<li>'+esc(x[0])+': <b>'+esc(x[1])+'</b></li>').join("")+'</ul><small>'+esc(r.coincide?"El resumen y el detalle coinciden.":r.avisos.join(" "))+'</small><p><small>BB y pelotazos suman comparecencias, pero no veces al bate. Asistencias y errores son registros defensivos separados.</small></p>';
  return;
 }
 salida.innerHTML='<b>Interpretación automática:</b><ul><li>Jugador: '+esc(p.jugadorNombre||"No identificado")+'</li><li>Acción: '+esc(p.tipo||"No identificada")+'</li><li>Batazo: '+esc(p.tipoBatazo||"No indicado")+'</li><li>Dureza: '+esc(p.dureza||"No indicada")+'</li><li>Dirección: '+esc(p.direccion||"No indicada")+'</li><li>Código de batazo: '+esc(p.codigoBatazo||"No indicado")+'</li><li>Código Excel: '+esc(p.codigoEventoExcel||"No indicado")+'</li><li>Resultado: '+esc(p.resultado||"No identificado")+'</li></ul><small>'+esc(p.observaciones)+'</small>';
 $("propuestaAutomatica").innerHTML+='<p><b>Carreras impulsadas:</b> '+esc(p.carrerasImpulsadas)+' · <b>Carreras anotadas:</b> '+esc(p.carrerasAnotadas)+' · <b>Anotó:</b> '+esc(p.anotadores.join(", ")||(p.anotaJugador?p.jugadorNombre:"No identificado"))+'</p>';
}
async function procesarArchivoPartido(f){
 if(!f)return;
 try{
  const x=JSON.parse(await f.text());
  if(x.formato!=="tigres-partido-narrador-v1"||!x.partido||typeof x.partido!=="object"||!x.partido.id)throw Error("Formato no reconocido: falta la ficha tigres-partido-narrador-v1 o su identificador.");
  const partidoId=String(x.partido.id);
  if(x.anotacionIScore!=null){
   if(!window.TigresAnotacionIScoreAnalizador?.importForGame||!window.TigresAnotacionIScoreAnalizador.importForGame(partidoId,x.anotacionIScore,"narrador"))throw Error("La anotación iScore no se pudo validar o restaurar para este partido.");
  }
  paquete={...x,partido:{...x.partido,id:partidoId,rival:x.partido.rival||x.partido.visitanteNombre||"Rival",fecha:x.partido.fecha||""},jugadores:Array.isArray(x.jugadores)?x.jugadores:[]};
  pintarPartido();actualizarJugadores();pintarInterpretacion();pintarMapas();
 }catch(err){
  const datos=$("datosPartido");if(datos)datos.textContent="No se pudo abrir el paquete: "+err.message;
  alert("No se pudo abrir el paquete de partido: "+err.message);
 }
}
window.__tigresArchivoImportado=(nombre,base64)=>{
 try{
  const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
  const archivo=new File([bytes],nombre||"partido.json",{type:"application/json"});
  procesarArchivoPartido(archivo);
 }catch(err){const datos=$("datosPartido");if(datos)datos.textContent="No se pudo recibir el archivo: "+err.message;}
};
$("importarPartido").onclick=()=>{
 if(window.TigresAndroid&&typeof window.TigresAndroid.abrirSelectorArchivo==="function")window.TigresAndroid.abrirSelectorArchivo();
 else $("archivoPartido").click();
};
$("archivoPartido").onchange=e=>{const f=e.target.files?.[0];procesarArchivoPartido(f).finally(()=>{e.target.value="";});};
$("nuevoPartido").onclick=()=>{const rival=prompt("Nombre del rival:");if(!rival)return;const fecha=prompt("Fecha del partido (AAAA-MM-DD):",new Date().toISOString().slice(0,10));if(!fecha)return;paquete={formato:"tigres-partido-narrador-v1",partido:{id:"manual-"+Date.now(),rival,fecha},jugadores:[]};pintarPartido();actualizarJugadores();pintarMapas();};
$("relato").addEventListener("input",pintarInterpretacion);
$("guardarJugada").onclick=()=>{if(!paquete)return;const relato=$("relato").value.trim();if(!relato){alert("Escribe la narración antes de guardar.");return;}const propuesta=interpretar(relato);const area=$("areaRegistro").value;const categoriaExcel=area==="defensiva"?"defensa":area==="pitcheo"?"pitcheo":"ofensiva";propuesta.codigoEventoExcel=window.TigresAnotacion?.codigoEvento(categoriaExcel,propuesta.tipo)?.codigo||"";const jugadorNombre=$("jugadorRegistro").value.trim()||propuesta.jugadorNombre||"";const zona=(relato.match(/\b(?:CF|LF|RF|SS|2B|3B|1B|P|C)\b/i)||[])[0]||propuesta.direccion||"";if(!jugadorNombre){alert("Indica el jugador antes de guardar la acción.");return;}const j={id:"nar-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),partidoId:paquete.partido.id,area,jugadorNombre,zona,narrador:$("narrador").value.trim(),relatoOriginal:relato,propuesta,estado:"pendiente",creado:new Date().toISOString()};jugadas.push(j);guardar();$("relato").value="";pintarInterpretacion();pintarJugadas();pintarMapas();};
const gruposAccionesRapidas={
 Bateo:[["single","Hit sencillo"],["double","Doble"],["triple","Triple"],["home_run","Jonrón"],["walk","Base por bolas"],["intentional_walk","Base intencional"],["hit_by_pitch","Golpeado"],["strikeout","Ponche recibido"],["out","Out normal"],["productive_out","Out productivo"],["sacrifice_fly","Fly de sacrificio"],["fielders_choice","Jugada de selección"],["caught_stealing","Cogido alcanzando sin autorización"],["caught_reaching","Cogido alcanzando otra base"],["advance_authorized","Avance autorizado"],["run_scored","Carrera anotada"],["rbi","Carrera impulsada"]],
 Defensa:[["putout","Out de fildeo"],["assist","Asistencia"],["fielding_error","Error defensivo"],["error_mental","Error mental"],["interference","Interferencia"],["double_play","Doble play defensivo (2 outs)"],["triple_play","Triple play defensivo (3 outs)"],["baserunning_out","Out por descuido"]],
 Pitcheo:[["pitching_out","Out del lanzador"],["scoreless_inning","Inning sin carreras"],["pitch_strikeout","Ponche propinado (1 out; receptor A)"],["pitch_hit","Hit permitido"],["pitch_double","Doble permitido"],["pitch_triple","Triple permitido"],["pitch_home_run","Jonrón permitido"],["pitch_walk","Base por bolas permitida"],["intentional_walk_allowed","Base intencional permitida"],["earned_run_allowed","Carrera limpia permitida"],["unearned_run_allowed","Carrera sucia permitida"],["pitch_win","Victoria del lanzador"],["pitch_loss","Derrota del lanzador"]]
 };
let grupoRapidoActual="Bateo";
function pintarAccionesRapidas(){
 const select=$("accionRapida"),box=$("accionesBotonesRapido");if(!select||!box)return;
 const items=gruposAccionesRapidas[grupoRapidoActual]||[];
 const anterior=select.value;
 select.innerHTML=Object.values(gruposAccionesRapidas).flat().map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join("");
 select.value=items.some(x=>x[0]===anterior)?anterior:(items[0]?.[0]||"");
 box.innerHTML=items.map(x=>'<button type="button" data-accion-rapida="'+x[0]+'" '+(select.value===x[0]?'aria-pressed="true"':'')+'>'+x[1]+'</button>').join("");
 document.querySelectorAll("[data-grupo-rapido]").forEach(b=>b.onclick=()=>{grupoRapidoActual=b.dataset.grupoRapido;document.querySelectorAll("[data-grupo-rapido]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));pintarAccionesRapidas();});
 box.querySelectorAll("[data-accion-rapida]").forEach(b=>b.onclick=()=>{select.value=b.dataset.accionRapida;pintarAccionesRapidas();});
}
pintarAccionesRapidas();
let cantidadRapida=1;
let editorTerrenoNarrador=window.TigresTerreno?.mount($("editorTerrenoNarrador"))||null;
function editarCorredorGC(base){
 if(!paquete?.partido||!window.TigresEstadoPartido)return;
 const M=window.TigresEstadoPartido, s=paquete.partido.estadoMotor||M.fresh(paquete.partido.local||"Tigres");
 const key=({"1":"first","2":"second","3":"third"})[String(base)];
 const actual=s.bases[key]||"";
 const nombre=prompt("Corredor en "+base+"B. Deja vacío para liberar la base:",actual);
 if(nombre===null)return;
 paquete.partido.estadoMotor=M.setRunner(s,key,nombre.trim());localStorage.setItem("tigres_narrador_estado_gc_v1_"+paquete.partido.id,JSON.stringify(paquete.partido.estadoMotor));
 document.querySelectorAll("#panelRapido [data-base]").forEach(el=>{const k=({"1":"first","2":"second","3":"third"})[el.dataset.base];const runner=paquete.partido.estadoMotor.bases[k];el.textContent=el.dataset.base+"B"+(runner?" · "+runner:"");el.classList.toggle("ocupada",!!runner);});
 guardar();
}
document.querySelectorAll("#panelRapido [data-base]").forEach(el=>{el.setAttribute("role","button");el.setAttribute("tabindex","0");el.title="Toca para asignar o liberar corredor";el.addEventListener("click",()=>editarCorredorGC(el.dataset.base));el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();editarCorredorGC(el.dataset.base);}});});

$("cantidadMenosNarrador").onclick=()=>{$("cantidadNarrador").textContent=cantidadRapida=Math.max(1,cantidadRapida-1);};
$("cantidadMasNarrador").onclick=()=>{$("cantidadNarrador").textContent=cantidadRapida=Math.min(99,cantidadRapida+1);};
function actualizarEstadoMotorGC(accion,jugador){
 if(!paquete?.partido||!window.TigresEstadoPartido)return;
 const M=window.TigresEstadoPartido, local=paquete.partido.local||"Tigres";
 let s=paquete.partido.estadoMotor||M.fresh(local);
 s.local=local;
 s.inning=Math.max(1,Number($("gcEntrada")?.value)||s.inning||1);
 s.half=$("gcMitad")?.value||s.half||"alta";
 s.outs=Math.max(0,Math.min(3,Number($("gcOuts")?.value)||0));
 s=M.setCount(s,Number($("bolasRapido")?.value)||0,Number($("strikesRapido")?.value)||0);
 const tipos={single:"single",double:"double",triple:"triple",home_run:"home_run",walk:"walk",intentional_walk:"intentional_walk",hit_by_pitch:"hit_by_pitch",strikeout:"strikeout",out:"out",productive_out:"productive_out",sacrifice_fly:"sacrifice_fly",double_play:"double_play",triple_play:"triple_play",fielders_choice:"fielders_choice",baserunning_out:"baserunning_out",run_scored:"run_scored",rival_run_scored:"run_scored",earned_run_allowed:"run_scored",unearned_run_allowed:"run_scored",fielding_error:"error"};
 const kind=tipos[accion];
 if(kind){s=M.apply(s,{kind,batter:jugador,description:accion});if(s.outs>=3)s=M.nextHalf(s);}
 paquete.partido.estadoMotor=s;localStorage.setItem("tigres_narrador_estado_gc_v1_"+paquete.partido.id,JSON.stringify(s));
 if($("gcEntrada"))$("gcEntrada").value=String(s.inning);
 if($("gcMitad"))$("gcMitad").value=s.half;
 if($("gcOuts"))$("gcOuts").value=String(Math.min(2,s.outs));
 if($("gcMarcadorTigres"))$("gcMarcadorTigres").textContent=String(s.score.tigres);
 if($("gcMarcadorRival"))$("gcMarcadorRival").textContent=String(s.score.rival);
 document.querySelectorAll("#panelRapido [data-base]").forEach(el=>{const k=({"1":"first","2":"second","3":"third"})[el.dataset.base];const runner=s.bases[k];el.textContent=el.dataset.base+"B"+(runner?" · "+runner:"");el.classList.toggle("ocupada",!!runner);});
 guardar();
}
function guardarAnotacionRapida(){
 if(!paquete){alert("Importa o crea primero la ficha del partido.");return;}
 const accion=$("accionRapida").value, jugador=$("jugadorRapido").value.trim(), ci=$("impulsorRapido").value.trim(), ca=$("anotadorRapido").value.trim();
  const bolas=Math.max(0,Math.min(4,Number($("bolasRapido").value)||0)),strikes=Math.max(0,Math.min(3,Number($("strikesRapido").value)||0)),lanzamientos=Math.max(1,Math.min(99,Number($("lanzamientosRapido").value)||1));
 if(!jugador){alert("Indica el jugador relacionado con la acción.");return;}
 const nombres={single:"Hit sencillo",double:"Doble",triple:"Triple",home_run:"Jonrón",walk:"Base por bolas",intentional_walk:"Base intencional",hit_by_pitch:"Golpeado",strikeout:"Ponche recibido",out:"Out normal",productive_out:"Out productivo",sacrifice_fly:"Fly de sacrificio",fielders_choice:"Jugada de selección",double_play:"Doble play",triple_play:"Triple play",error_mental:"Error mental",interference:"Interferencia",caught_stealing:"Cogido alcanzando sin autorización",caught_reaching:"Cogido alcanzando otra base",advance_authorized:"Avance autorizado",run_scored:"Carrera anotada",rbi:"Carrera impulsada",putout:"Out de fildeo",assist:"Asistencia",fielding_error:"Error defensivo",baserunning_out:"Out por descuido",pitching_out:"Out del lanzador",scoreless_inning:"Inning sin carreras",pitch_strikeout:"Ponche propinado",pitch_hit:"Hit permitido",pitch_double:"Doble permitido",pitch_triple:"Triple permitido",pitch_home_run:"Jonrón permitido",pitch_walk:"Base por bolas permitida",intentional_walk_allowed:"Base intencional permitida",earned_run_allowed:"Carrera limpia permitida",unearned_run_allowed:"Carrera sucia permitida",rival_run_scored:"Carrera del rival",pitch_win:"Victoria del lanzador",pitch_loss:"Derrota del lanzador"};
  const esCA=accion==="run_scored", esCI=accion==="rbi";
  if(esCI&&!ci){alert("Indica quién impulsó la carrera (CI).");return;}
  if(esCA&&!ca){alert("Indica quién anotó la carrera (CA).");return;}
  const codigoTexto=$("codigoBatazoRapido")?.value.trim()||"";const datosBatazo=window.TigresAnotacion?.interpretarJugada(codigoTexto)||{};
 const categoriaExcel=["putout","assist","fielding_error","error_mental","interference","double_play","triple_play","baserunning_out"].includes(accion)?"defensa":["pitching_out","scoreless_inning","pitch_strikeout","pitch_hit","pitch_double","pitch_triple","pitch_home_run","pitch_walk","intentional_walk_allowed","earned_run_allowed","unearned_run_allowed","pitch_win","pitch_loss"].includes(accion)?"pitcheo":"ofensiva";const gcSituacion={entrada:Number($("gcEntrada")?.value||1),mitad:$("gcMitad")?.value||"alta",outs:Number($("gcOuts")?.value||0)};const propuesta={entrada:gcSituacion.entrada,mitad:gcSituacion.mitad,outsAntes:gcSituacion.outs,tipo:accion,codigoEventoExcel:window.TigresAnotacion?.codigoEvento(categoriaExcel,accion)?.codigo||"",campoEstadisticoExcel:window.TigresAnotacion?.codigoEvento(categoriaExcel,accion)?.campoExcel??null,columnaEstadisticaExcel:window.TigresAnotacion?.codigoEvento(categoriaExcel,accion)?.columnaExcel??null,requiereDetalleExcel:window.TigresAnotacion?.codigoEvento(categoriaExcel,accion)?.requiereDetalleExcel??true,jugadorNombre:jugador,resultado:nombres[accion]||accion,codigoBatazo:datosBatazo.codigoBatazo||"",codigoExcel:datosBatazo.codigoExcel||"",tipoBatazo:datosBatazo.tipoBatazo||"",dureza:datosBatazo.dureza||"",direccion:datosBatazo.direccion||"",posicionDestino:datosBatazo.posicionDestino||"",posicionDefensiva:$("posicionDefensivaRapido")?.value||"",x:editorTerrenoNarrador?.read().batazo?.x??null,y:editorTerrenoNarrador?.read().batazo?.y??null,batazo:editorTerrenoNarrador?.read().batazo||null,ubicacionDefensiva:editorTerrenoNarrador?.read().ubicacionDefensiva||null,recorridosCorredores:editorTerrenoNarrador?.read().recorridosCorredores||[],colorBatazo:datosBatazo.colorBatazo||"",batazos:datosBatazo.batazos||[],carrerasImpulsadas:esCI?cantidadRapida:0,carrerasAnotadas:esCA?cantidadRapida:0,impulsorNombre:esCI?ci:"",anotadores:esCA?Array(cantidadRapida).fill(ca):[],anotaJugador:esCA&&normalizar(ca)===normalizar(jugador),cantidad:cantidadRapida,bolas,strikes,lanzamientos,exencionPrimerLanzamiento:false,observaciones:"Anotación rápida guardada como borrador; pendiente de validación del DT.",metodo:"panel-gc-prueba",situacion:gcSituacion};
  const relato="Anotación rápida: "+nombres[accion]+". Jugador: "+jugador+(esCI?". CI impulsada por: "+ci:"")+(esCA?". CA anotada por: "+ca:"");
 jugadas.push({id:"nar-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),partidoId:paquete.partido.id,area:["putout","assist","fielding_error","error_mental","interference","double_play","triple_play","baserunning_out"].includes(accion)?"defensiva":["pitching_out","scoreless_inning","pitch_strikeout","pitch_hit","pitch_double","pitch_triple","pitch_home_run","pitch_walk","intentional_walk_allowed","earned_run_allowed","unearned_run_allowed","rival_run_scored","pitch_win","pitch_loss"].includes(accion)?"pitcheo":"ofensiva",jugadorNombre:jugador,zona:"",narrador:$("narrador").value.trim(),relatoOriginal:relato,propuesta,estado:"pendiente",creado:new Date().toISOString()});
 actualizarEstadoMotorGC(accion,jugador);
 guardar();pintarJugadas();pintarMapas();cantidadRapida=1;$("cantidadNarrador").textContent="1";$("jugadorRapido").value="";$("impulsorRapido").value="";$("anotadorRapido").value="";if($("codigoBatazoRapido"))$("codigoBatazoRapido").value="";if($("posicionDefensivaRapido"))$("posicionDefensivaRapido").value="";editorTerrenoNarrador?.clear();
}
$("guardarRapido").onclick=guardarAnotacionRapida;
function actualizarMarcadorGC(){
 let motor=paquete?.partido?.estadoMotor;
 if(!motor&&paquete?.partido?.id){try{motor=JSON.parse(localStorage.getItem("tigres_narrador_estado_gc_v1_"+paquete.partido.id)||"null");if(motor)paquete.partido.estadoMotor=motor;}catch{}}
 if(motor){
  if($("gcMarcadorTigres"))$("gcMarcadorTigres").textContent=String(motor.score.tigres);
  if($("gcMarcadorRival"))$("gcMarcadorRival").textContent=String(motor.score.rival);
  if($("gcEntrada"))$("gcEntrada").value=String(motor.inning);
  if($("gcMitad"))$("gcMitad").value=motor.half;
  if($("gcOuts"))$("gcOuts").value=String(Math.min(2,motor.outs));
  document.querySelectorAll("#panelRapido [data-base]").forEach(el=>{const k=({"1":"first","2":"second","3":"third"})[el.dataset.base];const runner=motor.bases[k];el.textContent=el.dataset.base+"B"+(runner?" · "+runner:"");el.classList.toggle("ocupada",!!runner);});
  return;
 }
 const actual=jugadas.filter(j=>j.partidoId===paquete?.partido?.id);
 const marcador=actual.reduce((m,j)=>{
  const p=j.propuesta||{};
  if(p.tipo==="run_scored"||Number(p.carrerasAnotadas)>0){
   const n=Math.max(Number(p.carrerasAnotadas)||0, p.tipo==="run_scored"?(Number(p.cantidad)||1):0);
   const tigresBatea=(p.mitad==="baja")!==(paquete?.partido?.local==="Rival");
   if(tigresBatea)m.tigres+=n;else m.rival+=n;
  }
  return m;
 },{tigres:0,rival:0});
 if($("gcMarcadorTigres"))$("gcMarcadorTigres").textContent=String(marcador.tigres);
 if($("gcMarcadorRival"))$("gcMarcadorRival").textContent=String(marcador.rival);
}
function pintarJugadas(){actualizarMarcadorGC();let migradas=false;jugadas.forEach(j=>{if(!j.propuesta?.resumenBateador&&extraerResumenBateador(j.relatoOriginal)){j.propuesta=interpretar(j.relatoOriginal);migradas=true;}});if(migradas)guardar();$("contador").textContent=jugadas.length+" borrador(es) guardado(s)";$("listaJugadas").innerHTML=jugadas.length?jugadas.map(j=>{const r=j.propuesta?.resumenBateador;const resumen=r?"VB "+r.vecesAlBate+" · H "+r.hitsDeclarados+" · CB "+r.comparecencias+" · BB "+r.bb+" · IBB "+(r.bbIntencional||0)+" · Pelotazos "+r.pelotazos+" · AST "+r.asistencias+" · E "+r.errores:[j.propuesta.tipoBatazo,j.propuesta.dureza,j.propuesta.direccion,j.propuesta.resultado].filter(Boolean).join(" / ");return '<article class="jugada"><small>'+esc(j.area||"sin área")+' · '+esc(j.jugadorNombre||j.propuesta.jugadorNombre||"sin jugador")+' · '+esc(j.estado)+' · '+esc(new Date(j.creado).toLocaleString())+'</small><p><b>Relato original:</b><br>'+esc(j.relatoOriginal)+'</p><p><b>Interpretación automática:</b> '+esc(j.propuesta.tipo||"Acción no identificada")+' · '+esc(j.propuesta.jugadorNombre||"Jugador no identificado")+' · '+esc(resumen)+'</p><p><b>CI:</b> '+esc(j.propuesta.carrerasImpulsadas||0)+' · <b>Impulsor CI:</b> '+esc(j.propuesta.impulsorNombre||"No identificado")+' · <b>CA:</b> '+esc(j.propuesta.carrerasAnotadas||0)+' · <b>Anotador CA:</b> '+esc((j.propuesta.anotadores||[]).join(", ")||(j.propuesta.anotaJugador?j.jugadorNombre:"No identificado"))+'</p><p>'+esc(j.propuesta.observaciones)+'</p><button data-eliminar="'+esc(j.id)+'">Eliminar borrador</button></article>';}).join(""):"<p>No hay jugadas guardadas.</p>";document.querySelectorAll("[data-eliminar]").forEach(b=>b.onclick=()=>{jugadas=jugadas.filter(j=>j.id!==b.dataset.eliminar);guardar();pintarJugadas();pintarMapas();});}
$("exportar").onclick=()=>{if(!paquete){alert("Importa o crea primero la ficha del partido.");return;}const lista=jugadas.filter(j=>j.partidoId===paquete.partido.id).map(j=>{if(!j.propuesta?.metodo){j.propuesta=interpretar(j.relatoOriginal||"");}return j;});guardar();const anotacionPrueba=window.TigresAnotacionIScoreAnalizador?.read?.();if(!lista.length&&!(anotacionPrueba?.jugadas?.length)){alert("No hay jugadas ni anotaciones del panel para transferir.");return;}const ahora=new Date();const dos=n=>String(n).padStart(2,"0");const fecha=String(paquete.partido.fecha||ahora.getFullYear()+"-"+dos(ahora.getMonth()+1)+"-"+dos(ahora.getDate())).replace(/[^0-9-]/g,"");const hora=dos(ahora.getHours())+"-"+dos(ahora.getMinutes())+"-"+dos(ahora.getSeconds());const rival=String(paquete.partido.rival||"Rival").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_|_$/g,"");const nombre="Tigres_vs_"+(rival||"Rival")+"_"+fecha+"_"+hora+".json";const pack=window.TigresAnotacion?.crearPaqueteTransferencia(paquete.partido,lista,ahora.toISOString(),nombre);
if(pack&&window.TigresPartidoPortatil?.read){
 const portatiles=window.TigresPartidoPortatil.read();
 const normRival=normalizar(paquete.partido.rival),fechaPartido=String(paquete.partido.fecha||"");
 const ficha=portatiles.slice().reverse().find(x=>normalizar(x.rival)===normRival&&String(x.fecha||"")===fechaPartido);
 if(ficha){Object.assign(pack.partido,{alineacion:ficha.alineacion||[],lanzadorInicial:ficha.lanzadorInicial||"",cambios:ficha.cambios||[],marcador:ficha.marcador||null,estadoJuego:ficha.estadoJuego||null,turnoBateo:ficha.turnoBateo||1,usaBD:ficha.usaBD!==false,local:ficha.local||"Tigres",entradas:ficha.entradas||9,jugadasPortatiles:ficha.jugadas||[]});}
}
if(!pack){alert("No se pudo preparar el archivo de transferencia.");return;}if(paquete.partido.estadoMotor)pack.partido.estadoMotor=paquete.partido.estadoMotor;if(anotacionPrueba){pack.partido.anotacionJuegoPrueba=anotacionPrueba;pack.partido.alineacionAnotacionPrueba=anotacionPrueba.alineacion;pack.partido.marcadorAnotacionPrueba=anotacionPrueba.marcador;}descargar(nombre,pack);};
$("borrarTodo").onclick=()=>{if(confirm("¿Borrar todos los borradores guardados en este dispositivo? Esta acción no se puede deshacer.")){jugadas=[];guardar();pintarJugadas();}};
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js",{updateViaCache:"none"}).then(reg=>reg.update()).catch(()=>{}));
$("estadoConexion").textContent=navigator.onLine?"Interpretación automática local disponible; conexión actual detectada.":"Sin Internet: narración e interpretación automática disponibles en este dispositivo.";
window.addEventListener("online",()=>{$("estadoConexion").textContent="Conexión disponible; la interpretación sigue funcionando localmente.";});window.addEventListener("offline",()=>{$("estadoConexion").textContent="Sin Internet: narración e interpretación automática disponibles.";});
pintarPartido();actualizarJugadores();pintarInterpretacion();pintarJugadas();pintarMapas();
window.TigresPartidoPortatil?.mount($("partidoPortatilNarrador"),"narrador");
