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
const narratorContext={
  window:narratorWindow,document:narratorDocument,navigator:{onLine:true},
  localStorage:{getItem:()=>null,setItem:()=>{}},Blob,
  URL:{createObjectURL:blob=>{exportedBlob=blob;return "blob:integration-test";},revokeObjectURL:()=>{}},
  setTimeout:()=>0,Date,Math,JSON,String,Number,Array,RegExp,Map,Set,console,alert:()=>{},confirm:()=>true
};
vm.createContext(narratorContext);
vm.runInContext(fs.readFileSync("narrador/app.js","utf8"),narratorContext,{filename:"narrador/app.js"});
const ficha={formato:"tigres-partido-narrador-v1",partido:{id:"G1",rival:"Varona",fecha:"2026-12-09"},jugadores:[
  {id:"P1",nombre:"Bateador Uno"},{id:"P2",nombre:"Corredor Dos"},
  {id:"P3",nombre:"Lanzador Tres"},{id:"P4",nombre:"Receptor Cuatro"}
]};
vm.runInContext("paquete = "+JSON.stringify(ficha),narratorContext);

element("areaRegistro").value="ofensiva";
element("jugadorRegistro").value="Bateador Uno";
element("relato").value="Bateador Uno conecta hit LS-9, impulsa una carrera; Corredor Dos anota";
element("narrador").value="Prueba automática";
element("guardarJugada").onclick();
const propuestaBateo=JSON.parse(vm.runInContext("JSON.stringify(jugadas[0].propuesta)",narratorContext));
assert.equal(propuestaBateo.tipo,"single","El Narrador debe interpretar el hit");
assert.equal(propuestaBateo.codigoBatazo,"LS-9");
assert.equal(propuestaBateo.carrerasImpulsadas,1);
assert.equal(propuestaBateo.carrerasAnotadas,1);
console.log("DEBUG propuestaBateo",JSON.stringify(propuestaBateo));
assert.ok(propuestaBateo.anotadores.includes("Corredor Dos"));

element("areaRegistro").value="pitcheo";
element("jugadorRegistro").value="Lanzador Tres";
element("relato").value="Ponche propinado por Lanzador Tres";
element("guardarJugada").onclick();
const propuestaPitcheo=JSON.parse(vm.runInContext("JSON.stringify(jugadas[1].propuesta)",narradorContext));
assert.equal(propuestaPitcheo.tipo,"pitch_strikeout","El Narrador debe interpretar el ponche propinado");

element("exportar").onclick();
assert.ok(exportedBlob,"El botón de exportar debe generar el archivo JSON");
const transferencia=JSON.parse(await exportedBlob.text());
assert.equal(transferencia.formato,"tigres-narraciones-transferencia-v1");
assert.equal(transferencia.narraciones.length,2);
const bateo=transferencia.narraciones[0],pitcheo=transferencia.narraciones[1];

const buscarId=nombre=>api.jugadores().find(p=>p.nombre===nombre)?.id||"";
const relacionados=[];
if(bateo.propuesta.carrerasImpulsadas>0)
  relacionados.push({tipo:"rbi",jugadorId:buscarId(bateo.propuesta.impulsorNombre),cantidad:bateo.propuesta.carrerasImpulsadas});
const anotadores=(bateo.propuesta.anotadores||[]).map(buscarId).filter(Boolean);
if(bateo.propuesta.carrerasAnotadas===anotadores.length)
  anotadores.forEach(id=>relacionados.push({tipo:"run_scored",jugadorId:id,cantidad:1}));
const resultBateo=api.prepararEvento("G1",bateo.propuesta.tipo,"P1",null,bateo.id,"",{
  ...bateo.propuesta,relatoOriginal:bateo.relatoOriginal,area:bateo.area,eventosRelacionados:relacionados
});
assert.equal(resultBateo.ok,true,"El DT debe validar la jugada ofensiva transferida");
assert.equal(resultBateo.duplicado,undefined);
const game=api.partidos().find(p=>p.id==="G1");
assert.equal(game.eventos.filter(e=>e.narracionId===bateo.id).length,4,"Hit, CI, CA y comparecencia deben asociarse a la narración");
assert.equal(game.carrerasTigres,1,"La carrera validada debe reflejarse una sola vez en el marcador");

const beforeDuplicate=game.eventos.length;
const duplicate=api.prepararEvento("G1",bateo.propuesta.tipo,"P1",null,bateo.id,"",{
  ...bateo.propuesta,relatoOriginal:bateo.relatoOriginal,area:bateo.area
});
assert.equal(duplicate.ok,true);
assert.equal(duplicate.duplicado,true,"La misma narración no puede incorporarse dos veces");
assert.equal(game.eventos.length,beforeDuplicate);

const resultPonche=api.prepararEvento("G1",pitcheo.propuesta.tipo,null,"P3",pitcheo.id,"",{
  ...pitcheo.propuesta,relatoOriginal:pitcheo.relatoOriginal,area:"pitcheo",inning:1,cantidad:1,receptorId:"P4"
});
assert.equal(resultPonche.ok,true,"El DT debe validar ponche con lanzador y receptor");
assert.ok(game.eventos.some(e=>e.tipo==="assist"&&e.jugadorId==="P4"&&e.area==="defensiva"));
assert.equal(api.prepararEvento("G1","pitching_out",null,"P3","N-OUT-1","",{area:"pitcheo",inning:1,cantidad:2}).ok,true);
assert.equal(api.prepararEvento("G1","earned_run_allowed",null,"P3","N-ER-1","",{area:"pitcheo",inning:2,cantidad:1}).ok,true);
assert.equal(game.eventos.filter(e=>e.narracionId==="N-ER-1").length,2);
assert.equal(game.carrerasRival,1);

const stats=adminContext.calcularEstadisticasTigres();
const batter=stats.find(x=>x.jugadorId==="P1"),runner=stats.find(x=>x.jugadorId==="P2");
const pitcher=stats.find(x=>x.jugadorId==="P3"),catcher=stats.find(x=>x.jugadorId==="P4");
assert.equal(batter.bateo.H,1);
assert.equal(batter.bateo.CI,1);
assert.equal(batter.bateo.VB,1);
assert.equal(runner.bateo.C,1);
assert.equal(pitcher.pitcheo.K,1);
assert.equal(pitcher.pitcheo.CL,1);
assert.equal(pitcher.pitcheo.C,1);
assert.equal(pitcher.pitcheo.EL,"1.0");
assert.equal(pitcher.calcP.PCL,7);
assert.equal(catcher.fildeo.A,1);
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
