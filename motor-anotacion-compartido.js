/* Motor común de anotación Tigres BC. Compartido por Analizador y Narrador.
   No contiene puntuación MVP: esa responsabilidad pertenece exclusivamente al Analizador. */
(function (root) {
  "use strict";

  const DICCIONARIO = Object.freeze({
    ofensiva: {
      VB:{nombre:"Veces al bate"}, H:{nombre:"Hit o sencillo",mvp:1},
      "2B":{nombre:"Doble",mvp:1}, "3B":{nombre:"Triple",mvp:1},
      HR:{nombre:"Home Run o jonrón",mvp:1}, CI:{nombre:"Carrera impulsada",mvp:1},
      CA:{nombre:"Carrera anotada",mvp:1}, BB:{nombre:"Base por bolas",mvp:2},
      IBB:{nombre:"Base por bolas intencional",mvp:1}, DB:{nombre:"Pelotazo",mvp:2},
      SF:{nombre:"Fly de sacrificio",mvp:1}, KL:{nombre:"Ponche mirando",mvp:-2},
      KS:{nombre:"Ponche con swing",mvp:-1}, IIDP:{nombre:"Batazo para doble play",mvp:-2},
      OP:{nombre:"Out productivo",mvp:2}, CR:{nombre:"Cogido alcanzando otra base",mvp:-1},
      CRM:{nombre:"Cogido alcanzando sin autorización",mvp:-3}, APK:{nombre:"Avance autorizado",mvp:1},
      FC:{nombre:"Fielder's Choice",mvp:-1}, ITP:{nombre:"Triple play",mvp:-3}
    },
    defensa: {
      A:{nombre:"Asistencia",mvp:1}, PO:{nombre:"Putout / out realizado",mvp:1},
      E:{nombre:"Error",mvp:-1}, EM:{nombre:"Error mental",mvp:-3},
      DP:{nombre:"Doble play",mvp:2}, TP:{nombre:"Triple play",mvp:2}, INT:{nombre:"Interferencia",mvp:-2}
    },
    pitcheo: {
      K:{nombre:"Ponche propinado",mvp:5}, BB:{nombre:"Base por bolas permitida",mvp:-1},
      BBI:{nombre:"Base intencional permitida",mvp:1}, HL:{nombre:"Hit permitido",mvp:-1},
      DL:{nombre:"Doble permitido",mvp:-1}, TL:{nombre:"Triple permitido",mvp:-1},
      HRL:{nombre:"Jonrón permitido",mvp:-1}, CLP:{nombre:"Carrera limpia permitida",mvp:"-1 por carrera"},
      CSP:{nombre:"Carrera sucia permitida",mvp:"1 por carrera"}, I0:{nombre:"Inning sin carreras",mvp:3}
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

  root.TigresAnotacion = Object.freeze({
    version:"1.0.0",
    diccionario:DICCIONARIO,
    coordenadas:COORDENADAS,
    interpretarCodigoBatazo,
    extraerCodigosBatazo,
    normalizar
  });
})(typeof window !== "undefined" ? window : globalThis);
