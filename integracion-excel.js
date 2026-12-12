/* Correspondencia comprobada contra:
   TIGRES_Plantilla_Limpia_CORREGIDA.xlsx (cabeceras bateo/fildeo fila 4; pitcheo fila 48)
   Abreviaturas_Beisbol.xlsx (abreviaturas y puntuación MVP, filas 4-5).
   Los libros fuente permanecen intactos. */
(function(root){
"use strict";
const CAMPOS={
 bateo:{fila:4,columnas:{CB:"I",VB:"J",C:"K",H:"L","2B":"M","3B":"N",HR:"O",TB:"P",CI:"Q",BR:"R",CR:"S",SF:"T",SH:"U",DB:"V",BB:"W",K:"X",BD:"Y",IO:"Z",AVE:"AA",SLU:"AB",OBP:"AC",OPS:"AD"}},
 fildeo:{fila:4,columnas:{"PFLD.":"A",TL:"B",O:"C",A:"D",E:"E",POS:"F","Nº":"G",NOMBRE:"H"}},
 pitcheo:{fila:48,columnas:{JL:"I",JI:"J",JR:"K",JC:"L",G:"M",P:"N",PRO:"O",S:"P",L:"Q",EL:"R",VB:"S",BE:"T",H:"U",AVE:"V",C:"W",CL:"X",K:"Y",BB:"Z",DB:"AA","2B":"AB","3B":"AC",HR:"AD",SH:"AE",SF:"AF",PCL:"AG"}}
};
const EVENTOS={
 ofensiva:{VB:"VB",H:"H","2B (D)":"2B","3B (T)":"3B",HR:"HR","CI (RBI)":"CI","R (CA)":"C",BB:"BB",IBB:"BB",DB:"DB",SF:"SF",KL:"K",KS:"K",IIDP:null,OP:null,CR:null,CRM:null,APK:null,FC:null,ITP:null},
 defensa:{"A (AS)":"A",PO:"O",E:"E",EM:null,DP:null,TP:null,INT:null},
 pitcheo:{"K (SO)":"K",BB:"BB",BBI:"BB",HL:"H",DL:"2B",TL:"3B",HRL:"HR",CLP:"CL",CSP:"C",I0:null}
};
const BATAZOS={
 RS:{nombre:"Rodado suave",color:"#ef7777",tipo:"rodado",dureza:"suave"},
 RD:{nombre:"Rodado duro",color:"#8b0000",tipo:"rodado",dureza:"duro"},
 LS:{nombre:"Línea suave",color:"#79d8ff",tipo:"línea",dureza:"suave"},
 LD:{nombre:"Línea dura",color:"#075bd8",tipo:"línea",dureza:"duro"},
 FS:{nombre:"Fly suave",color:"#c7c7c7",tipo:"fly",dureza:"suave"},
 FF:{nombre:"Fly duro",color:"#555b63",tipo:"fly",dureza:"duro",alias:["FD"]}
};
const POSICIONES={"1":"Lanzador","2":"Receptor","3":"Primera Base","4":"Segunda Base","5":"Tercera Base","6":"Campocorto","7":"Jardinero Izquierdo","8":"Jardinero Central","9":"Jardinero Derecho",DH:"Bateador Designado",BA:"Bateador Asignado"};
const MVP={H:1,"2B (D)":1,"3B (T)":1,HR:1,"CI (RBI)":1,"R (CA)":1,BB:2,IBB:1,DB:2,SF:1,KL:-2,KS:-1,IIDP:-2,OP:2,CR:-1,CRM:-3,APK:1,FC:-1,ITP:-3,"A (AS)":1,PO:1,E:-1,EM:-3,DP:2,TP:2,INT:-2,"K (SO)":5,BBI:1,HL:-1,DL:-1,TL:-1,HRL:-1,CLP:"-1 x (cp)",CSP:"1x(csp)",I0:3};
function normalizar(s){return String(s??"").trim().toUpperCase().replace(/\s+/g," ");}
function resolverCodigo(codigo,categoria){
 const c=normalizar(codigo),alias={ofensiva:{"2B":"2B (D)","3B":"3B (T)",CI:"CI (RBI)",R:"R (CA)"},defensa:{A:"A (AS)"},pitcheo:{K:"K (SO)"}};
 const secciones=categoria?[categoria]:Object.keys(EVENTOS);
 for(const seccion of secciones){
  const clave=alias[seccion]?.[c]||c;
  if(Object.prototype.hasOwnProperty.call(EVENTOS[seccion],clave)){
   const campo=EVENTOS[seccion][clave];
   const bloque=CAMPOS[seccion==="defensa"?"fildeo":seccion==="ofensiva"?"bateo":seccion];
   const columna=campo?bloque.columnas[campo]||null:null;
   return {seccion,codigo:clave,campoExcel:campo,columnaExcel:columna,filaCabeceraExcel:bloque.fila,
    puntosMVP:MVP[clave]??0,requiereDetalle:!campo};
  }
 }
 return null;
}
function resolverBatazo(codigo){
 const c=normalizar(codigo).replace(/-.*$/,""),clave=c==="FD"?"FF":c;
 return BATAZOS[clave]?{codigo:clave,...BATAZOS[clave]}:null;
}
root.TigresExcel={version:"1.1.0",campos:CAMPOS,eventos:EVENTOS,batazos:BATAZOS,posiciones:POSICIONES,resolverCodigo,resolverBatazo};
})(typeof window!=="undefined"?window:globalThis);
