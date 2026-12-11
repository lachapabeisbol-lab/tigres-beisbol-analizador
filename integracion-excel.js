/* Correspondencia funcional con TIGRES_Plantilla_Limpia_CORREGIDA.xlsx
   y Abreviaturas_Beisbol.xlsx. No modifica ni reescribe los libros fuente. */
(function(root){
"use strict";
const CAMPOS={
 bateo:["CB","VB","C","H","2B","3B","HR","TB","CI","BR","CR","SF","SH","DB","BB","K","BD","IO","AVE","SLU","OBP","OPS"],
 fildeo:["PFLD.","TL","O","A","E","POS","Nº","NOMBRE"],
 pitcheo:["JL","JI","JR","JC","G","P","PRO","S","L","EL","VB","BE","H","AVE","C","CL","K","BB","DB","2B","3B","HR","SH","SF","PCL"]
};
const EVENTOS={
 ofensiva:{VB:"VB",H:"H","2B (D)":"2B","3B (T)":"3B",HR:"HR","CI (RBI)":"CI","R (CA)":"C",BB:"BB",IBB:"BBI",DB:"DB",SF:"SF",KL:"KL",KS:"KS",IIDP:"DBL_PLAY",OP:"OUT_PRODUCTIVO",CR:"CR",CRM:"CRM",APK:"APK",FC:"FC",ITP:"TP"},
 defensa:{"A (AS)":"A",PO:"O",E:"E",EM:"EM",DP:"DP",TP:"TP",INT:"INT"},
 pitcheo:{"K (SO)":"K",BB:"BB",BBI:"BBI",HL:"H",DL:"2B",TL:"3B",HRL:"HR",CLP:"CL",CSP:"CS",I0:"I0"}
};
const BATAZOS={
 RS:{nombre:"Rodado suave",color:"#ef7777",tipo:"rodado",dureza:"suave"},
 RD:{nombre:"Rodado duro",color:"#8b0000",tipo:"rodado",dureza:"duro"},
 LS:{nombre:"Línea suave",color:"#79d8ff",tipo:"línea",dureza:"suave"},
 LD:{nombre:"Línea dura",color:"#075bd8",tipo:"línea",dureza:"duro"},
 FS:{nombre:"Fly suave",color:"#c7c7c7",tipo:"fly",dureza:"suave"},
 FF:{nombre:"Fly duro",color:"#555b63",tipo:"fly",dureza:"duro",alias:["FD"]}
};
const POSICIONES={"1":"Lanzador","2":"Receptor","3":"Primera base","4":"Segunda base","5":"Tercera base","6":"Campocorto","7":"Jardinero izquierdo","8":"Jardinero central","9":"Jardinero derecho",DH:"Bateador designado",BA:"Bateador asignado"};
const MVP={H:1,"2B (D)":1,"3B (T)":1,HR:1,"CI (RBI)":1,"R (CA)":1,BB:2,IBB:1,DB:2,SF:1,KL:-2,KS:-1,IIDP:-2,OP:2,CR:-1,CRM:-3,APK:1,FC:-1,ITP:-3,"A (AS)":1,PO:1,E:-1,EM:-3,DP:2,TP:2,INT:-2,"K (SO)":5,BBI:1,HL:-1,DL:-1,TL:-1,HRL:-1,I0:3};
function normalizar(s){return String(s??"").trim().toUpperCase().replace(/\s+/g," ");}
function resolverCodigo(codigo,categoria){
 const c=normalizar(codigo);
 const alias={
  ofensiva:{"2B":"2B (D)","3B":"3B (T)","CI":"CI (RBI)","R":"R (CA)"},
  defensa:{A:"A (AS)"},
  pitcheo:{K:"K (SO)",HRL:"HRL"}
 };
 const secciones=categoria?[categoria]:Object.keys(EVENTOS);
 for(const seccion of secciones){
  const clave=alias[seccion]?.[c]||c;
  if(Object.prototype.hasOwnProperty.call(EVENTOS[seccion],clave))return {seccion,codigo:clave,campo:EVENTOS[seccion][clave],puntosMVP:MVP[clave]??0};
 }
 return null;
}
function resolverBatazo(codigo){
 const c=normalizar(codigo).replace(/-.*$/,""),clave=c==="FD"?"FF":c;
 return BATAZOS[clave]?{codigo:clave,...BATAZOS[clave]}:null;
}
root.TigresExcel={version:"1.0.0",campos:CAMPOS,eventos:EVENTOS,batazos:BATAZOS,posiciones:POSICIONES,resolverCodigo,resolverBatazo};
})(typeof window!=="undefined"?window:globalThis);
