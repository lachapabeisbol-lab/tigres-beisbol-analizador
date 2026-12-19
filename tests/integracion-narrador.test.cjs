(async()=>{
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const db = new Map();
const initial = {
  equipos:[{id:"tigres-marianao",nombre:"TIGRES DE MARIANAO BC"}],
  jugadores:[
    {id:"P1",nombre:"Bateador Uno",equipoId:"tigres-marianao"},
    {id:"P2",nombre:"Corredor Dos",equipoId:"tigres-marianao"},
    {id:"P3",nombre:"Lanzador Tres",equipoId:"tigres-marianao"},
    {id:"P4",nombre:"Receptor Cuatro",equipoId:"tigres-marianao"}
  ],
  partidos:[{id:"G1",rival:"Varona",fecha:"2026-12-09",estado:"en curso",participantesTigres:["P1","P2","P3","P4"],eventos:[],carrerasTigres:0,carrerasRival:0}],
  anotaciones:[],lanzadores:[],reglamentos:[],calendarioTorneo:[],version:1
};
db.set("tigres_beisbol_datos_v3",JSON.stringify(initial));

const adminDocument={querySelectorAll:()=>[],getElementById:()=>null,addEventListener:()=>{}};
const adminWindow={addEventListener:()=>{}};
const adminContext={
  window:adminWindow,document:adminDocument,navigator:{},console,
  localStorage:{getItem:key=>db.has(key)?db.get(key):null,setItem:(key,value)=>db.set(key,String(value))},
  alert:()=>{},confirm:()=>true,Date,Math,Map,Set,Array,Object,String,Number,JSON,RegExp,Error
};
vm.createContext(adminContext);
for(const file of ["motor-anotacion-compartido.js","motor-estadisticas.js","app.js"])
  vm.runInContext(fs.readFileSync(file,"utf8"),adminContext,{filename:file});
const api=adminWindow.TigresNarraciones;
assert.ok(api,"El Analizador debe exponer el puente de validación Narrador→Analizador");

const elements=new Map();
function element(id){
  if(!elements.has(id))elements.set(id,{id,value:"",textContent:"",innerHTML:"",hidden:false,addEventListener:()=>{},querySelectorAll:()=>[],click:()=>{},setAttribute:()=>{},getAttribute:()=>"",dataset:{}});
  return elements.get(id);
}
let exportedBlob=null;
const narratorDocument={
  getElementById:element,querySelectorAll:()=>[],addEventListener:()=>{},
  createElement:tag=>({tag,href:"",download:"",click:()=>{}})
};
const narratorWindow={TigresAnotacion:adminWindow.TigresAnotacion,addEventListener:()=>{}};
const narradorContext={
  window:narratorWindow,document:narratorDocument,navigator:{onLine:true},
  localStorage:{getItem:()=>null,setItem:()=>{}},Blob,
  URL:{createObjectURL:blob=>{exportedBlob=blob;return "blob:integration-test";},revokeObjectURL:()=>{}},
  setTimeout:()=>0,Date,Math,JSON,String,Number,Array,RegExp,Map,Set,console,alert:()=>{},confirm:()=>true
};
vm.createContext(narradorContext);
vm.runInContext(fs.readFileSync("narrador/app.js","utf8"),narradorContext,{filename:"narrador/app.js"});
const ficha={formato:"tigres-partido-narrador-v1",partido:{id:"G1",rival:"Varona",fecha:"2026-12-09"},jugadores:[
  {id:"P1",nombre:"Bateador Uno"},{id:"P2",nombre:"Corredor Dos"},
  {id:"P3",nombre:"Lanzador Tres"},{id:"P4",nombre:"Receptor Cuatro"}
]};
vm.runInContext("paquete = "+JSON.stringify(ficha),narradorContext);

element("areaRegistro").value="ofensiva";
element("jugadorRegistro").value="Bateador Uno";
element("relato").value="Bateador Uno conecta hit LS-9, impulsa una carrera; Corredor Dos anota";
element("narrador").value="Prueba automática";
element("guardarJugada").onclick();
const propuestaBateo=JSON.parse(vm.runInContext("JSON.stringify(jugadas[0].propuesta)",narradorContext));
assert.equal(propuestaBateo.tipo,"single","El Narrador debe interpretar el hit");
assert.equal(propuestaBateo.codigoBatazo,"LS-9");
assert.equal(propuestaBateo.carrerasImpulsadas,1);
assert.equal(propuestaBateo.carrerasAnotadas,1);
assert.ok(propuestaBateo.anotadores.includes("Corredor Dos"));

element("areaRegistro").value="pitcheo";
element("jugadorRegistro").value="Lanzador Tres";
element("relato").value="Ponche propinado por Lanzador Tres";
element("guardarJugada").onclick();
const propuestaPitcheo=JSON.parse(vm.runInContext("JSON.stringify(jugadas[1].propuesta)",narradorContext));
assert.equal(propuestaPitcheo.tipo,"pitch_strikeout","El Narrador debe interpretar el ponche propinado");
element("areaRegistro").value="ofensiva";
element("jugadorRegistro").value="Bateador Uno";
element("relato").value="Bateador Uno 3-1: sencillo, ponche, out, base por bolas";
element("guardarJugada").onclick();
const propuestaResumen=JSON.parse(vm.runInContext("JSON.stringify(jugadas[2].propuesta)",narradorContext));
assert.equal(propuestaResumen.tipo,"resumen_bateador");
assert.equal(propuestaResumen.resumenBateador.coincide,true,"El resumen debe cuadrar hits, outs y veces al bate");

element("exportar").onclick();
assert.ok(exportedBlob,"El botón de exportar debe generar el archivo JSON");
const transferencia=JSON.parse(await exportedBlob.text());
assert.equal(transferencia.formato,"tigres-narraciones-transferencia-v1");
assert.equal(transferencia.narraciones.length,3);
const bateo=transferencia.narraciones[0],pitcheo=transferencia.narraciones[1],resumen=transferencia.narraciones[2];

const game=api.partidos().find(p=>p.id==="G1");
const uiFields=new Map();
const approveButtons=transferencia.narraciones.map(n=>({dataset:{approve:n.id},onclick:null}));
const adminContainer={
  innerHTML:"",
  querySelectorAll:selector=>selector==="[data-approve]"?approveButtons:[],
  querySelector:selector=>{
    const m=selector.match(/\[data-([a-z-]+)="([^"]+)"\]/);
    if(!m)return null;
    const key=m[1]+":"+m[2];
    return {value:uiFields.get(key)||"",checked:uiFields.get(key)==="checked"};
  }
};
const moduleButton={handler:null,addEventListener:(event,fn)=>{moduleButton.handler=fn;}};
adminDocument.getElementById=id=>id==="contenido"?adminContainer:element(id);
adminDocument.querySelectorAll=selector=>selector==='[data-module="narraciones"]'?[moduleButton]:[];
vm.runInContext(fs.readFileSync("narraciones-admin.js","utf8"),adminContext,{filename:"narraciones-admin.js"});
assert.equal(typeof moduleButton.handler,"function","El módulo de revisión del DT debe registrarse");
moduleButton.handler();
const archivo=element("archivoNarrador");
await archivo.onchange({target:{files:[{text:async()=>JSON.stringify(transferencia)}],value:""}});
assert.equal(game.eventos.length,0,"Importar el JSON no debe modificar estadísticas antes de validar");
const aprobaciones=adminContainer.querySelectorAll("[data-approve]");
assert.equal(aprobaciones.length,3,"El Analizador debe mostrar las tres narraciones pendientes");
for(const n of transferencia.narraciones){
  uiFields.set("game:"+n.id,"G1");
  uiFields.set("type:"+n.id,n.propuesta.tipo);
  uiFields.set("player:"+n.id,n.area==="pitcheo"?"P3":"P1");
  uiFields.set("pitcher:"+n.id,n.area==="pitcheo"?"P3":"");
  uiFields.set("catcher:"+n.id,n.propuesta.tipo==="pitch_strikeout"?"P4":"");
  uiFields.set("inning:"+n.id,n.area==="pitcheo"?"1":"");
  uiFields.set("run-classification:"+n.id,"");
  uiFields.set("correction:"+n.id,"");
  uiFields.set("exencion:"+n.id,"");
  const button=aprobaciones.find(b=>b.dataset.approve===n.id);
  assert.ok(button,"Debe existir botón de validación para "+n.id);
  button.onclick();
}
assert.equal(game.eventos.filter(e=>e.narracionId===transferencia.narraciones[0].id).length,3,
  "Hit, CI y CA deben asociarse a la narración; el relato libre no inventa conteo de lanzamientos");
assert.equal(game.carrerasTigres,1,"La carrera validada debe reflejarse una sola vez en el marcador Tigres");
assert.equal(game.eventos.filter(e=>e.narracionId===transferencia.narraciones[2].id).length,4,
  "El resumen debe generar sencillo, ponche, out y BB sin inventar acciones");
const beforeDuplicate=game.eventos.length;
const duplicate=api.prepararEvento("G1",transferencia.narraciones[0].propuesta.tipo,"P1",null,transferencia.narraciones[0].id,"",{
  ...transferencia.narraciones[0].propuesta,relatoOriginal:transferencia.narraciones[0].relatoOriginal,area:"ofensiva"
});
assert.equal(duplicate.ok,true);
assert.equal(duplicate.duplicado,true,"La misma narración no puede incorporarse dos veces");
assert.equal(game.eventos.length,beforeDuplicate);
assert.ok(game.eventos.some(e=>e.tipo==="assist"&&e.jugadorId==="P4"&&e.area==="defensiva"),
  "La validación del ponche debe crear asistencia para el receptor");
assert.equal(api.prepararEvento("G1","putout","P4","P3","N-PO-1","",{area:"defensiva",inning:1,cantidad:1}).ok,true);
assert.equal(api.prepararEvento("G1","pitching_out",null,"P3","N-OUT-1","",{area:"pitcheo",inning:1,cantidad:1}).ok,true);
assert.equal(api.prepararEvento("G1","pitch_double",null,"P3","N-DBL-1","",{area:"pitcheo",inning:2,cantidad:1}).ok,true);
assert.equal(api.prepararEvento("G1","pitch_walk",null,"P3","N-BB-1","",{area:"pitcheo",inning:2,cantidad:1}).ok,true);
assert.equal(api.prepararEvento("G1","earned_run_allowed",null,"P3","N-ER-1","",{area:"pitcheo",inning:2,cantidad:1}).ok,true);
assert.equal(game.eventos.filter(e=>e.narracionId==="N-ER-1").length,2);
assert.equal(game.carrerasRival,1);

const stats=adminContext.calcularEstadisticasTigres();
const batter=stats.find(x=>x.jugadorId==="P1"),runner=stats.find(x=>x.jugadorId==="P2");
const pitcher=stats.find(x=>x.jugadorId==="P3"),catcher=stats.find(x=>x.jugadorId==="P4");
assert.equal(batter.bateo.H,2);
assert.equal(batter.bateo.CI,1);
assert.equal(batter.bateo.VB,4);
assert.equal(batter.bateo.BB,1);
assert.equal(batter.calcB.AVE,0.5);
assert.equal(batter.calcB.OBP,0.6);
assert.equal(runner.bateo.C,1);
assert.equal(pitcher.pitcheo.K,1);
assert.equal(pitcher.pitcheo.CL,1);
assert.equal(pitcher.pitcheo.C,1);
assert.equal(pitcher.pitcheo.EL,"1.0");
assert.equal(pitcher.pitcheo.H,1);
assert.equal(pitcher.pitcheo["2B"],1);
assert.equal(pitcher.pitcheo.BB,1);
assert.equal(pitcher.calcP.WHIP,2);
assert.equal(pitcher.calcP.PCL,7);
assert.equal(catcher.fildeo.A,1);
assert.equal(catcher.fildeo.O,1);
const map=vm.runInContext("batazosDeJugador('P1','G1')",adminContext);
assert.equal(map.length,1);
assert.equal(map[0].codigo,"LS-9");
assert.equal(map[0].x,adminWindow.TigresAnotacion.coordenadas["9"].x);
assert.equal(map[0].y,adminWindow.TigresAnotacion.coordenadas["9"].y);
const mvp=adminWindow.TigresStats.calcularMVP(game.eventos,[],game.participantesTigres);
assert.ok(mvp.tabla.some(x=>x.jugadorId==="P1"&&x.total>0));
const persisted=JSON.parse(db.get("tigres_beisbol_datos_v3"));
assert.equal(persisted.partidos[0].eventos.length,game.eventos.length);
console.log("OK: Narrador real→JSON→validación DT→antiduplicados→bateo, pitcheo, fildeo, MVP y mapa.");

})().catch(error=>{console.error(error);process.exitCode=1;});
