/* Manual compartido de anotación Tigres · Narrador y Analizador */
(function(){
  "use strict";
  const secciones = [
    {titulo:"Regla principal: ofensiva y defensa son independientes",texto:"El mismo jugador puede tener registros ofensivos y defensivos, pero nunca se mezclan. La posición que ocupa el jugador en defensa no es la dirección hacia donde batea la pelota. Ejemplo: Jadel defiende en 8 (jardín central), conecta una línea dura al jardín derecho y produce un hit: posición defensiva 8; ofensiva LD – RF – H. La carrera impulsada se registra aparte como CI."},
    {titulo:"Ofensiva: abreviaturas",texto:"VB = Veces al bate. H = Hit o sencillo. 2B = Doble. 3B = Triple. HR = Home Run o jonrón. CI = Carrera impulsada. R o CA = Carrera anotada. BB = Base por bolas. IBB = Base por bolas intencional. DB = Pelotazo. SF = Fly de sacrificio. KL = Ponche mirando. KS = Ponche con swing. IIDP = Batazo para doble play. OP = Out productivo. CR = Cogido alcanzando otra base. CRM = Cogido alcanzando sin autorización. APK = Avance autorizado. FC = Fielder's Choice. ITP = Into Triple Play."},
    {titulo:"Conexión y dirección del batazo",texto:"La dirección del batazo se registra en el área ofensiva y no cambia la posición defensiva del bateador. Se pueden anotar varias zonas en el orden en que intervienen o se describe la conexión, por ejemplo RF – CF – SS. RF = jardín derecho; CF = jardín central; LF = jardín izquierdo; 3B = tercera base; SS = campocorto; 2B = segunda base; 1B = primera base. La interpretación conserva la secuencia completa, sin reducirla a una sola zona."},
    {titulo:"Tipo y dureza del contacto",texto:"RS = Rodado suave. RD = Rodado duro. LS = Línea suave. LD = Línea dura. FS = Fly suave. FF = Fly duro. Ejemplo: línea dura al jardín derecho = LD – RF. Estos códigos describen el contacto y la dirección; no indican por sí solos si el resultado fue hit, out o error."},
    {titulo:"Conexión de foul: código F",texto:"F identifica una conexión en territorio foul. F describe el contacto o la zona de foul; no sustituye el resultado de la jugada. Puede combinarse con el resultado ofensivo y con las acciones defensivas que correspondan. El relato debe permitir distinguir si la pelota fue capturada, cayó al suelo, produjo un out o permitió un avance. No se deben crear carreras, outs ni impulsadas automáticamente solo por encontrar la letra F."},
    {titulo:"Foul capturado y PO",texto:"Cuando un defensor captura una pelota de foul y esa captura completa un out, se registra el PO del jugador que realizó la captura y el out correspondiente al bateador. Ejemplo: F – PO – OUT. Si después de una captura válida un corredor avanza o anota, se registra esa acción por separado y se valida según la jugada y las reglas aplicables. Una carrera anotada (CA) y una carrera impulsada (CI) son datos distintos: no se deben confundir ni duplicar."},
    {titulo:"Defensa: abreviaturas",texto:"A o AS = Asistencia. PO = Putout (out realizado). E = Error. EM = Error mental. DP = Doble play. TP = Triple play. INT = Interferencia. El PO se asigna al defensor que realiza el out; las asistencias se anotan a los jugadores que intervienen conforme a la jugada. Los outs en zona foul también se registran en defensa."},
    {titulo:"Posiciones defensivas",texto:"1 = Lanzador. 2 = Receptor. 3 = Primera base. 4 = Segunda base. 5 = Tercera base. 6 = Campocorto. 7 = Jardinero izquierdo. 8 = Jardinero central. 9 = Jardinero derecho. DH = Bateador designado. BA = Bateador asignado. La posición defensiva es independiente de la dirección del batazo."},
    {titulo:"Cambios de posición y sustituciones",texto:"Se guarda el historial de posiciones por jugador y por momento del partido. Ejemplo: 8–6 significa que el jugador pasó de jardín central (8) a campocorto (6). Si vuelve a cambiar, se añade el nuevo movimiento. Cada jugada conserva la posición que el jugador tenía cuando ocurrió; los cambios posteriores no reescriben jugadas anteriores. El jugador que entra como sustituto puede ocupar la misma posición u otra."},
    {titulo:"Pitcheo: abreviaturas",texto:"K o SO = Ponche propinado. BB = Base por bolas permitida. BBI = Base por bolas intencional permitida. HL = Hit permitido. DL = Doble permitido. TL = Triple permitido. HrL = Home Run permitido. CLP = Carrera limpia permitida. CSP = Carrera sucia permitida. I0 = Inning en cero. Los registros de pitcheo se mantienen separados de la ofensiva y la defensa de los jugadores de campo."},
    {titulo:"Carreras anotadas (CA) e impulsadas (CI)",texto:"CA identifica al corredor que cruza el home y anota. CI identifica al bateador responsable de impulsar la carrera cuando corresponde. Una misma jugada puede contener varios datos: hit, out, CA o CI, pero cada uno debe registrarse en su categoría y para el jugador correcto. Si el relato no permite identificar quién anotó o quién impulsó, la interpretación debe marcarlo para revisión del anotador/DT en lugar de adivinar."},
    {titulo:"Validación y correcciones",texto:"El relato original se conserva. La interpretación automática es una propuesta, no una estadística oficial. El anotador o DT revisa jugador, área (ofensiva/defensiva/pitcheo), posición, secuencia de zonas, resultado, CA, CI, PO y asistencias. Solo las acciones aceptadas pasan a las estadísticas oficiales. Una corrección debe conservar el historial y no borrar silenciosamente el relato original."},
    {titulo:"Ejemplos completos",texto:"1) Jadel, posición defensiva 8; relato: “Línea dura al jardín derecho, hit, carrera impulsada por Jadel”. Interpretación: defensa 8; ofensiva LD – RF – H; CI se registra por separado y queda pendiente de validación. 2) Jugador cambia de 8 a 6: historial defensivo 8–6; no modifica sus jugadas anteriores. 3) Elevado de foul capturado por el receptor: F – PO – OUT; el receptor recibe el PO y el bateador queda out. 4) Conexión por varias zonas: RF – CF – SS; se conserva el orden completo."}
  ];
  function escapar(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
  function mostrarManualAnotacion(contenedor){
    if(!contenedor)return;
    contenedor.innerHTML='<section class="manual-anotacion"><h2>📖 Reglas de anotación</h2><p>Guía común para Narrador y Analizador. Consulta disponible sin conexión. Los códigos orientan la anotación; las jugadas dudosas deben validarse antes de incorporarse a las estadísticas oficiales.</p><label for="buscarManualAnotacion">Buscar una regla o abreviatura</label><input id="buscarManualAnotacion" type="search" placeholder="Ej.: F, PO, CI, 8–6, RF – CF – SS"><p id="estadoManualAnotacion" aria-live="polite"></p><div id="seccionesManualAnotacion">'+secciones.map((s,i)=>'<article class="jugada" data-manual-item="'+i+'"><h3>'+escapar(s.titulo)+'</h3><p>'+escapar(s.texto)+'</p></article>').join("")+'</div></section>';
    const campo=contenedor.querySelector("#buscarManualAnotacion"),estado=contenedor.querySelector("#estadoManualAnotacion"),items=[...contenedor.querySelectorAll("[data-manual-item]")];
    campo.addEventListener("input",()=>{
      const q=campo.value.trim().toLocaleLowerCase("es");
      let visibles=0;
      items.forEach((el,i)=>{const ok=!q||(secciones[i].titulo+" "+secciones[i].texto).toLocaleLowerCase("es").includes(q);el.hidden=!ok;if(ok)visibles++;});
      estado.textContent=q?visibles+" sección(es) encontrada(s).":"Mostrando todas las reglas.";
    });
    estado.textContent="Mostrando todas las reglas.";
  }
  window.mostrarManualAnotacion=mostrarManualAnotacion;
  const abrir=document.getElementById("abrirManualAnotacion");
  if(abrir){
    abrir.addEventListener("click",()=>{
      const panel=document.getElementById("manualAnotacionNarrador");
      const destino=document.getElementById("contenidoManualAnotacion");
      if(panel&&destino){panel.hidden=false;mostrarManualAnotacion(destino);panel.scrollIntoView({behavior:"smooth",block:"start"});}
    });
    const cerrar=document.getElementById("cerrarManualAnotacion");
    if(cerrar)cerrar.addEventListener("click",()=>{const panel=document.getElementById("manualAnotacionNarrador");if(panel)panel.hidden=true;});
  }
})();
