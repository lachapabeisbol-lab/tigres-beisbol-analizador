/* Motor común de anotación Tigres BC. Compartido por Analizador y Narrador.
   No contiene puntuación MVP: esa responsabilidad pertenece exclusivamente al Analizador. */
(function (root) {
  "use strict";

  const DICCIONARIO = Object.freeze({
    ofensiva: {
      VB:{nombre:"Veces al bate"}, H:{nombre:"Hit o sencillo"},
      "2B":{nombre:"Doble",alias:["D"]}, "3B":{nombre:"Triple",alias:["T"]},
      HR:{nombre:"Home Run o jonrón"}, CI:{nombre:"Carrera impulsada",alias:["RBI"]},
      R:{nombre:"Carrera anotada (CA)",alias:["CA"]}, CA:{nombre:"Carrera anotada (alias)"}, BB:{nombre:"Base por bolas"},
      IBB:{nombre:"Base por bolas intencional"}, DB:{nombre:"Pelotazo"},
      SF:{nombre:"Fly de sacrificio"}, KL:{nombre:"Ponche mirando"},
      KS:{nombre:"Ponche con swing"}, IIDP:{nombre:"Batazo para doble play"},
      OP:{nombre:"Out productivo"}, CR:{nombre:"Cogido alcanzando otra base"},
      CRM:{nombre:"Cogido alcanzando sin autorización"}, APK:{nombre:"Avance autorizado"},
      FC:{nombre:"Fielder's Choice"}, ITP:{nombre:"Triple play"}
    },
    defensa: {
      A:{nombre:"Asistencia",alias:["AS"]}, PO:{nombre:"Putout / out realizado"},
      E:{nombre:"Error"}, EM:{nombre:"Error mental"},
      DP:{nombre:"Doble play"}, TP:{nombre:"Triple play"}, INT:{nombre:"Interferencia"}
    },
    pitcheo: {
      K:{nombre:"Ponche propinado",alias:["SO"]}, BB:{nombre:"Base por bolas permitida"},
      BBI:{nombre:"Base intencional permitida"}, HL:{nombre:"Hit permitido"},
      DL:{nombre:"Doble permitido"}, TL:{nombre:"Triple permitido"},
      HRL:{nombre:"Jonrón permitido"}, CLP:{nombre:"Carrera limpia permitida"},
      CSP:{nombre:"Carrera sucia permitida"}, I0:{nombre:"Inning sin carreras"}
    },
    posiciones: {
      "1":"Lanzador","2":"Receptor","3":"Primera base","4":"Segunda base","5":"Tercera base",
      "6":"Campocorto","7":"Jardinero izquierdo","8":"Jardinero central","9":"Jardinero derecho",
      DH:"Bateador designado",BA:"Bateador asignado"
    },
    batazos: {
      RS:{nombre:"Rodado suave",color:"#ef7777"},
      RD:{nombre:"Rodado duro",color:"#8b0000"},
      LS:{nombre:"Línea suave",color:"#79d8ff"},
      LD:{nombre:"Línea dura",color:"#075bd8"},
      FS:{nombre:"Fly suave",color:"#c7c7c7"},
      FF:{nombre:"Fly duro",color:"#555b63",alias:["FD"]}
    }
  });

  const COORDENADAS = Object.freeze({
    "1":{x:400,y:430},"2":{x:400,y:650},"3":{x:580,y:430},
    "4":{x:470,y:340},"5":{x:220,y:430},"6":{x:330,y:340},
    "7":{x:130,y:220},"8":{x:400,y:100},"9":{x:670,y:220}
  });

  function normalizar(texto) {
    return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().trim();
  }

  function interpretarCodigoBatazo(texto) {
    const m = normalizar(texto).match(/\b(RS|RD|LS|LD|FS|FF|FD)\s*[-–/]\s*(1|2|3|4|5|6|7|8|9)\b/);
    if (!m) return null;
    const codigo = m[1] === "FD" ? "FF" : m[1];
    const def = DICCIONARIO.batazos[codigo];
    const posicion = m[2];
    const punto = COORDENADAS[posicion];
    return {
      codigo: m[1] + "-" + posicion,
      codigoExcel: codigo,
      tipoBatazo: codigo,
      nombreBatazo: def.nombre,
      posicionDestino: posicion,
      nombreDestino: DICCIONARIO.posiciones[posicion],
      color: codigo === "RD" ? "#8b0000" : def.color,
      x: punto.x, y: punto.y,
      origen:{x:400,y:620}
    };
  }

  function extraerCodigosBatazo(texto) {
    const encontrados = [];
    const re = /\b(?:RS|RD|LS|LD|FS|FF|FD)\s*[-–/]\s*[1-9]\b/gi;
    let m;
    while ((m = re.exec(String(texto || ""))) !== null) {
      const item = interpretarCodigoBatazo(m[0]);
      if (item) encontrados.push(item);
    }
    return encontrados;
  }


  function interpretarJugada(texto, roster = []) {
    const t = normalizar(texto);
    const codigos = extraerCodigosBatazo(texto);
    let codigo = codigos[0] || null;
    if (!codigo) {
      const dureza = /\b(SUAVE|DESPACIO|DEBIL)\b/.test(t) ? "S" :
        /\b(DURO|DURA|FUERTE|SOLIDO)\b/.test(t) ? "D" : "";
      const tipo = /\b(LINEA|LINEAZO)\b/.test(t) ? "L" :
        /\b(RODADO|ROLETADO)\b/.test(t) ? "R" :
        /\b(FLY|ELEVADO|GLOBO)\b/.test(t) ? "F" : "";
      const destinos = [
        [/\b(9|RF|JARDIN DERECHO)\b/,"9"], [/\b(8|CF|JARDIN CENTRAL|CENTRO)\b/,"8"],
        [/\b(7|LF|JARDIN IZQUIERDO)\b/,"7"], [/\b(6|SS|SHORTSTOP|CAMPOCORTO|PARACORTO)\b/,"6"],
        [/\b(5|3B|TERCERA BASE)\b/,"5"], [/\b(4|2B|SEGUNDA BASE)\b/,"4"],
        [/\b(3|1B|PRIMERA BASE)\b/,"3"], [/\b(1|P|LANZADOR)\b/,"1"],
        [/\b(2|C|RECEPTOR)\b/,"2"]
      ];
      const destino = destinos.find(x => x[0].test(t));
      if (tipo && dureza && destino) codigo = interpretarCodigoBatazo(tipo + dureza + "-" + destino[1]);
    }
    const jugador=roster.find(j=>normalizar(j.nombre)&&t.includes(normalizar(j.nombre)))||null;
    const coincidenciaJugador=String(texto||"").match(/(?:al\s+bate|bateador(?:\s+es)?|batea)\s+([\p{L}][\p{L}'’-]*(?:\s+[\p{L}][\p{L}'’-]*){0,2}?)(?=\s+(?:conecta|pega|da|batea|recibe|falla|anota|impulsa)\b)/iu);
    const nombreDetectado=jugador?.nombre||(coincidenciaJugador?coincidenciaJugador[1].trim():"");
    const tipoAccion =
      /\b(PONCHE PROPINADO|K PROPINADO|SO PROPINADO)\b/.test(t) ? "pitch_strikeout" :
      /\b(HIT PERMITIDO|HL)\b/.test(t) ? "pitch_hit" :
      /\b(DOBLE PERMITIDO|DL)\b/.test(t) ? "pitch_double" :
      /\b(TRIPLE PERMITIDO|TL)\b/.test(t) ? "pitch_triple" :
      /\b(JONRON PERMITIDO|CUADRANGULAR PERMITIDO|HRL)\b/.test(t) ? "pitch_home_run" :
      /\b(BASES? POR BOLAS INTENCIONAL(?:ES)? PERMITIDA(?:S)?|BOLETOS? INTENCIONAL(?:ES)? PERMITIDO(?:S)?|BBI)\b/.test(t) ? "intentional_walk_allowed" :
      /\b(BASE POR BOLAS PERMITIDA|BOLETO PERMITIDO|BB PERMITIDA)\b/.test(t) ? "pitch_walk" :
      /\b(CARRERA LIMPIA PERMITIDA|CLP)\b/.test(t) ? "earned_run_allowed" :
      /\b(CARRERA SUCIA PERMITIDA|CSP)\b/.test(t) ? "unearned_run_allowed" :
      /\b(INNING EN 0|INNING EN CERO|I0)\b/.test(t) ? "scoreless_inning" :
      /\b(OUT DEL LANZADOR|PITCHING OUT)\b/.test(t) ? "pitching_out" :
      /\b(VICTORIA DEL LANZADOR|PITCH WIN)\b/.test(t) ? "pitch_win" :
      /\b(DERROTA DEL LANZADOR|PITCH LOSS)\b/.test(t) ? "pitch_loss" :
      /\b(COGIDO ALCANZANDO OTRA BASE|CR)\b/.test(t) ? "caught_reaching" :
      /\b(COGIDO ROBANDO|COGIDO ALCANZANDO SIN AUTORIZACION|CRM)\b/.test(t) ? "caught_stealing" :
      /\b(AVANCE AUTORIZADO|APK)\b/.test(t) ? "advance_authorized" :
      /\b(CARRERAS? RIVAL(?:ES)?|ANOTA(?:N)? EL RIVAL|RIVAL RUN SCORED)\b/.test(t) ? "rival_run_scored" :
      /\b(JONRON(?:ES)?|CUADRANGULAR(?:ES)?|VUELACERCA|HOME RUNS?)\b/.test(t) ? "home_run" :
      /\b(TRIPLE PLAY|TRIPLE MATANZA|ITP)\b/.test(t) ? "triple_play" :
      /\b(DOBLE PLAY|DOBLE MATANZA|IIDP)\b/.test(t) ? "double_play" :
      /\b(BASES? POR BOLAS INTENCIONAL(?:ES)?|BOLETOS? INTENCIONAL(?:ES)?|IBB)\b/.test(t) ? "intentional_walk" :
      /\b(BASES? POR BOLAS|BOLETOS?|BB)\b/.test(t) ? "walk" :
      /\b(PELOTAZO|GOLPEADO)\b/.test(t) ? "hit_by_pitch" :
      /\b(FLY DE SACRIFICIO|ELEVADO DE SACRIFICIO|SACRIFICIO DE AIRE|SF)\b/.test(t) ? "sacrifice_fly" :
      /\b(OUT PRODUCTIVO|OP)\b/.test(t) ? "productive_out" :
      /\b(FIELDER.?S CHOICE|JUGADA DE SELECCION|FC)\b/.test(t) ? "fielders_choice" :
      /\b(PONCHES? MIRANDO|KL)\b/.test(t) ? "strikeout_looking" :
      /\b(PONCHES? CON SWING|KS)\b/.test(t) ? "strikeout_swinging" :
      /\b(PONCHES?|PONCHADOS?|PONCHADAS?|PONCHO|PONCHARON|STRIKEOUTS?|SO)\b/.test(t) ? "strikeout" :
      /\b(ERROR MENTAL|EM)\b/.test(t) ? "error_mental" :
      /\b(INTERFERENCIA|INT)\b/.test(t) ? "interference" :
      /\b(ASISTENCIA|AS)\b/.test(t) ? "assist" :
      /\b(PUTOUT|OUT REALIZADO|PO)\b/.test(t) ? "putout" :
      /\b(ERRORES?|ERROR)\b/.test(t) ? "fielding_error" :
      /\b(TRIPLES?)\b/.test(t) ? "triple" :
      /\b(DOBLES?)\b/.test(t) ? "double" :
      /\b(HITS?|IMPARABLES?|SENCILLOS?)\b/.test(t) ? "single" :
      /\b(OUT POR DESCUIDO|BASERUNNING OUT)\b/.test(t) ? "baserunning_out" :
      /\b(OUTS?|RETIRADOS?)\b/.test(t) ? "out" :
      /\b(CARRERAS? IMPULSADAS?|IMPULSA(?:N)?|IMPULSO|REMOLCA(?:N)?|REMOLCO|REMOLCAN|PRODUCE|PRODUJO|RBI|CI)\b/.test(t) ? "rbi" :
      /\b(CARRERAS? ANOTADAS?|ANOTA(?:N|RON)?|ANOTO|CRUZA(?:N)? EL HOME|LLEGA(?:N)? AL HOME|CA)\b/.test(t) ? "run_scored" : "";
    return {
      tipo: tipoAccion,
      jugadorNombre: jugador?.nombre || nombreDetectado,
      resultado: ({home_run:"Jonrón",double:"Doble",triple:"Triple",single:"Hit",walk:"Base por bolas",intentional_walk:"Base por bolas intencional",intentional_walk_allowed:"Base intencional permitida",pitch_walk:"Base por bolas permitida",hit_by_pitch:"Pelotazo",sacrifice_fly:"Fly de sacrificio",productive_out:"Out productivo",fielders_choice:"Jugada de selección",double_play:"Doble play",triple_play:"Triple play",strikeout:"Ponche",strikeout_looking:"Ponche mirando",strikeout_swinging:"Ponche con swing",pitch_strikeout:"Ponche propinado",pitch_hit:"Hit permitido",pitch_double:"Doble permitido",pitch_triple:"Triple permitido",pitch_home_run:"Jonrón permitido",earned_run_allowed:"Carrera limpia permitida",unearned_run_allowed:"Carrera sucia permitida",scoreless_inning:"Inning en 0",pitching_out:"Out del lanzador",pitch_win:"Victoria del lanzador",pitch_loss:"Derrota del lanzador",rbi:"Carrera impulsada",run_scored:"Carrera anotada",rival_run_scored:"Carrera rival",caught_reaching:"Cogido alcanzando otra base",caught_stealing:"Cogido sin autorización",advance_authorized:"Avance autorizado",assist:"Asistencia",putout:"Out realizado",error_mental:"Error mental",interference:"Interferencia",out:"Out",fielding_error:"Error",baserunning_out:"Out por descuido"})[tipoAccion]||"",
      codigoBatazo: codigo ? codigo.codigo : "",
      codigoExcel: codigo ? codigo.codigoExcel : "",
      tipoBatazo: codigo ? codigo.tipoBatazo : "",
      dureza: codigo ? (codigo.tipoBatazo.endsWith("D") || codigo.tipoBatazo === "RD" || codigo.tipoBatazo === "LD" || codigo.tipoBatazo === "FF" ? "Dura" : "Suave") : "",
      direccion: codigo ? codigo.posicionDestino : "",
      posicionDestino: codigo ? codigo.posicionDestino : "",
      colorBatazo: codigo ? codigo.color : "",
      batazos: codigos.length ? codigos : (codigo ? [codigo] : []),
      observaciones: !nombreDetectado ? "Revisión necesaria: identifica el jugador." : (!tipoAccion ? "Revisión necesaria: no se identificó el resultado." : "")
    };
  }


  const CODIGOS_EVENTO = Object.freeze({
    ofensiva: {
      single:"H", double:"2B", triple:"3B", home_run:"HR", rbi:"CI",
      run_scored:"R", walk:"BB", intentional_walk:"IBB", hit_by_pitch:"DB",
      sacrifice_fly:"SF", strikeout_looking:"KL", strikeout_swinging:"KS", productive_out:"OP",
      caught_stealing:"CRM", caught_reaching:"CR", advance_authorized:"APK", fielders_choice:"FC",
      double_play:"IIDP", triple_play:"ITP"
    },
    defensa: {
      assist:"A", putout:"PO", fielding_error:"E", error_mental:"EM",
      double_play:"DP", triple_play:"TP", interference:"INT"
    },
    pitcheo: {
      pitch_strikeout:"K", pitch_walk:"BB", intentional_walk_allowed:"BBI",
      pitch_hit:"HL", pitch_double:"DL", pitch_triple:"TL", pitch_home_run:"HRL",
      earned_run_allowed:"CLP", unearned_run_allowed:"CSP", scoreless_inning:"I0"
    }
  });

  function codigoEvento(categoria, tipo) {
    const codigo = CODIGOS_EVENTO[categoria]?.[tipo];
    const definicion = codigo ? DICCIONARIO[categoria]?.[codigo] : null;
    const vinculoExcel=codigo?root.TigresExcel?.resolverCodigo(codigo,categoria):null;
    return codigo ? {categoria, codigo, nombre:definicion?.nombre || codigo,
      campoExcel:vinculoExcel?.campoExcel??null,columnaExcel:vinculoExcel?.columnaExcel??null,puntosMVPExcel:vinculoExcel?.puntosMVP??null,requiereDetalleExcel:vinculoExcel?.requiereDetalle??true} : null;
  }
  const ALIASES_CODIGO = Object.freeze({
    ofensiva:{D:"2B",T:"3B",RBI:"CI",CA:"R",KL:"KL",KS:"KS"},
    defensa:{AS:"A"},
    pitcheo:{SO:"K",HRL:"HRL"}
  });
  function eventoDesdeCodigo(categoria, codigo) {
    const original = normalizar(codigo).replace(/\s+/g,"");
    const buscado = ALIASES_CODIGO[categoria]?.[original] || original;
    const tipo = Object.keys(CODIGOS_EVENTO[categoria] || {}).find(
      key => CODIGOS_EVENTO[categoria][key] === buscado
    );
    return tipo ? {categoria, codigo:buscado, tipo, nombre:DICCIONARIO[categoria]?.[buscado]?.nombre || buscado} : null;
  }

  function eventosDesdeResumenBateador(resumen, jugadorId, batazos = []) {
    if(!resumen||!resumen.coincide||!jugadorId)return [];
    const eventos=[];
    const agregar=(tipo,cantidad)=>{
      const q=Math.max(0,Number(cantidad)||0);
      if(q>0)eventos.push({tipo,jugadorId,cantidad:q,area:"ofensiva"});
    };
    agregar("single",resumen.sencillos);
    agregar("double",resumen.dobles);
    agregar("triple",resumen.triples);
    agregar("home_run",resumen.jonrones);
    agregar("strikeout",resumen.ponches);
    agregar("out",Math.max(0,(Number(resumen.outs)||0)-(Number(resumen.ponches)||0)));
    agregar("walk",resumen.bb);
    agregar("intentional_walk",resumen.bbIntencional);
    agregar("hit_by_pitch",resumen.pelotazos);
    const contacto=eventos.find(ev=>["single","double","triple","home_run"].includes(ev.tipo));
    if(contacto&&Array.isArray(batazos)&&batazos.length){
      contacto.batazos=batazos;
      contacto.codigoBatazo=batazos[0].codigo||"";
      contacto.codigoExcel=batazos[0].codigoExcel||"";
      contacto.tipoBatazo=batazos[0].tipoBatazo||"";
      contacto.dureza=batazos[0].dureza||"";
      contacto.direccion=batazos[0].posicionDestino||"";
      contacto.posicionDestino=batazos[0].posicionDestino||"";
      contacto.colorBatazo=batazos[0].color||"";
    }
    return eventos;
  }

  function validarPaqueteTransferencia(pack) {
    if(!pack || pack.formato!=="tigres-narraciones-transferencia-v1")
      return {ok:false,mensaje:"El archivo no corresponde a Tigres Narrador."};
    if(!pack.partido || !pack.partido.id || !Array.isArray(pack.narraciones))
      return {ok:false,mensaje:"El archivo no contiene un partido y una lista válida de narraciones."};
    if(pack.narraciones.some(n=>!n || !n.id || typeof n.id!=="string"))
      return {ok:false,mensaje:"Hay una narración sin identificador. No se importó el archivo."};
    return {ok:true};
  }

  function crearPaqueteTransferencia(partido, narraciones, exportado = new Date().toISOString(), archivo = "") {
    const pack = {
      formato:"tigres-narraciones-transferencia-v1",
      partido:partido ? {...partido} : null,
      narraciones:Array.isArray(narraciones) ? narraciones.map(n=>({...n})) : [],
      exportado
    };
    if(archivo)pack.archivo=archivo;
    const validacion=validarPaqueteTransferencia(pack);
    if(!validacion.ok)throw new Error(validacion.mensaje);
    return pack;
  }

  function fusionarNarraciones(items, pack) {
    const validacion=validarPaqueteTransferencia(pack);
    if(!validacion.ok)return {...validacion,items:Array.isArray(items)?items:[],added:0,updated:0};
    const salida=Array.isArray(items)?items.slice():[];
    let added=0,updated=0;
    pack.narraciones.forEach(n=>{
      const indice=salida.findIndex(x=>x.id===n.id);
      if(indice>=0){
        const existente=salida[indice];
        if(existente.estado==="pendiente"&&n.propuesta?.metodo){
          salida[indice]={...existente,propuesta:n.propuesta,
            relatoOriginal:n.relatoOriginal||existente.relatoOriginal,
            narrador:n.narrador||existente.narrador};
          updated++;
        }
        return;
      }
      salida.push({...n,rival:pack.partido.rival||"",fecha:pack.partido.fecha||"",estado:"pendiente"});
      added++;
    });
    return {ok:true,items:salida,added,updated};
  }

  root.TigresAnotacion = Object.freeze({
    version:"1.0.0",
    diccionario:DICCIONARIO,
    coordenadas:COORDENADAS,
    interpretarCodigoBatazo,
    extraerCodigosBatazo,
    interpretarJugada,
    codigoEvento,
    eventoDesdeCodigo,
    eventosDesdeResumenBateador,
    validarPaqueteTransferencia,
    crearPaqueteTransferencia,
    fusionarNarraciones,
    normalizar
  });
})(typeof window !== "undefined" ? window : globalThis);
