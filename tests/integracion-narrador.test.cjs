const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const store = new Map();
const initial = {
  equipos:[{id:"tigres-marianao",nombre:"TIGRES DE MARIANAO BC"}],
  jugadores:[
    {id:"P1",nombre:"Bateador Uno",equipoId:"tigres-marianao"},
    {id:"P2",nombre:"Corredor Dos",equipoId:"tigres-marianao"},
    {id:"P3",nombre:"Lanzador Tres",equipoId:"tigres-marianao"},
    {id:"P4",nombre:"Receptor Cuatro",equipoId:"tigres-marianao"}
  ],
  partidos:[{
    id:"G1",rival:"Varona",fecha:"2026-12-09",estado:"en curso",
    participantesTigres:["P1","P2","P3","P4"],eventos:[],
    carrerasTigres:0,carrerasRival:0
  }],
  anotaciones:[],lanzadores:[],reglamentos:[],calendarioTorneo:[],version:1
};
store.set("tigres_beisbol_datos_v3",JSON.stringify(initial));

const document = {
  querySelectorAll:()=>[],
  getElementById:()=>null,
  addEventListener:()=>{}
};
const window = {addEventListener:()=>{}};
const context = {
  window,document,navigator:{},console,
  localStorage:{
    getItem:key=>store.has(key)?store.get(key):null,
    setItem:(key,value)=>store.set(key,String(value))
  },
  alert:()=>{},confirm:()=>true,
  Date,Math,Map,Set,Array,Object,String,Number,JSON,RegExp,Error
};
vm.createContext(context);
for(const file of ["motor-anotacion-compartido.js","motor-estadisticas.js","app.js"]){
  vm.runInContext(fs.readFileSync(file,"utf8"),context,{filename:file});
}
const api=window.TigresNarraciones;
assert.ok(api,"La aplicación debe exponer el puente de validación Narrador→Analizador");

const ls=window.TigresAnotacion.interpretarCodigoBatazo("LS-9");
const transferencia={
  formato:"tigres-narraciones-transferencia-v1",
  partido:{id:"G1",rival:"Varona",fecha:"2026-12-09"},
  narraciones:[{
    id:"N-HIT-1",partidoId:"G1",area:"ofensiva",
    jugadorNombre:"Bateador Uno",relatoOriginal:"Bateador Uno conecta línea suave LS-9",
    propuesta:{
      tipo:"single",jugadorNombre:"Bateador Uno",cantidad:1,
      codigoBatazo:ls.codigo,codigoExcel:ls.codigoExcel,
      tipoBatazo:ls.tipoBatazo,posicionDestino:ls.posicionDestino,
      colorBatazo:ls.color,batazos:[ls],lanzamientos:7,bolas:3,strikes:2,
      carrerasImpulsadas:1,impulsorNombre:"Bateador Uno",
      carrerasAnotadas:1,anotadores:["Corredor Dos"]
    }
  }]
};
assert.equal(transferencia.formato,"tigres-narraciones-transferencia-v1");
const n=transferencia.narraciones[0];
const batterResult=api.prepararEvento("G1","single","P1",null,n.id,"",{
  ...n.propuesta,relatoOriginal:n.relatoOriginal,area:n.area,
  eventosRelacionados:[
    {tipo:"rbi",jugadorId:"P1",cantidad:1},
    {tipo:"run_scored",jugadorId:"P2",cantidad:1}
  ]
});
assert.equal(batterResult.ok,true,"El DT debe poder validar el hit transferido");
assert.equal(batterResult.duplicado,undefined);
const game=api.partidos().find(p=>p.id==="G1");
assert.equal(game.eventos.filter(e=>e.narracionId==="N-HIT-1").length,4,
  "Hit, CI, CA y comparecencia deben quedar asociados a la misma narración");
assert.equal(game.carrerasTigres,0,"La carrera anotada por Tigres no altera la puntuación local de forma automática");
assert.equal(game.eventos.find(e=>e.tipo==="single").codigoBatazo,"LS-9");
assert.equal(game.eventos.find(e=>e.tipo==="single").batazos[0].x,ls.x);

const beforeDuplicate=game.eventos.length;
const duplicate=api.prepararEvento("G1","single","P1",null,n.id,"",{
  ...n.propuesta,relatoOriginal:n.relatoOriginal,area:n.area
});
assert.equal(duplicate.ok,true);
assert.equal(duplicate.duplicado,true,"La misma narración no puede incorporarse dos veces");
assert.equal(game.eventos.length,beforeDuplicate);

const strikeout=api.prepararEvento("G1","pitch_strikeout",null,"P3","N-K-1","",{
  area:"pitcheo",inning:1,cantidad:1,receptorId:"P4"
});
assert.equal(strikeout.ok,true,"Debe validar ponche con lanzador y receptor");
assert.ok(game.eventos.some(e=>e.tipo==="assist"&&e.jugadorId==="P4"&&e.area==="defensiva"),
  "El receptor recibe la asistencia defensiva por el ponche");

const otherOuts=api.prepararEvento("G1","pitching_out",null,"P3","N-OUT-1","",{
  area:"pitcheo",inning:1,cantidad:2
});
assert.equal(otherOuts.ok,true);
const earned=api.prepararEvento("G1","earned_run_allowed",null,"P3","N-ER-1","",{
  area:"pitcheo",inning:2,cantidad:1
});
assert.equal(earned.ok,true);
assert.equal(game.eventos.filter(e=>e.narracionId==="N-ER-1").length,2,
  "Carrera limpia y carrera rival deben registrarse juntas sin duplicar");
assert.equal(game.carrerasRival,1);

const stats=context.calcularEstadisticasTigres();
const batter=stats.find(x=>x.jugadorId==="P1");
const runner=stats.find(x=>x.jugadorId==="P2");
const pitcher=stats.find(x=>x.jugadorId==="P3");
const catcher=stats.find(x=>x.jugadorId==="P4");
assert.equal(batter.bateo.H,1);
assert.equal(batter.bateo.CI,1);
assert.equal(batter.bateo.VB,1);
assert.equal(runner.bateo.C,1);
assert.equal(pitcher.pitcheo.K,1);
assert.equal(pitcher.pitcheo.CL,1);
assert.equal(pitcher.pitcheo.C,1);
assert.equal(pitcher.pitcheo.EL,"1.0","Tres outs deben producir una entrada completa");
assert.equal(pitcher.calcP.PCL,7);
assert.equal(catcher.fildeo.A,1,"La asistencia del receptor debe entrar al fildeo");

const map=vm.runInContext("batazosDeJugador('P1','G1')",context);
assert.equal(map.length,1,"El batazo transferido debe llegar al mapa individual");
assert.equal(map[0].codigo,"LS-9");
assert.equal(map[0].x,ls.x);
assert.equal(map[0].y,ls.y);

const mvp=window.TigresStats.calcularMVP(game.eventos,[],game.participantesTigres);
assert.ok(mvp.tabla.some(x=>x.jugadorId==="P1"&&x.total>0),
  "Las acciones validadas deben alimentar el MVP solo del Analizador");

const persisted=JSON.parse(store.get("tigres_beisbol_datos_v3"));
assert.equal(persisted.partidos[0].eventos.length,game.eventos.length,
  "La validación debe persistir en la base existente del Analizador");
console.log("OK: transferencia, validación DT, ant duplicados, estadísticas, pitcheo, fildeo, MVP y mapa.");
