/* Motor estadístico de Tigres de Marianao BC.
 * Funciones puras: no accede a localStorage ni modifica datos.
 */
(function (root) {
  "use strict";

  const n = value => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };
  const ratio = (a, b) => b > 0 ? a / b : null;
  const round3 = value => value == null ? null : Math.round(value * 1000) / 1000;

  // Excel TIGRES_Plantilla_Limpia.xlsx: TB=(H-2B-3B-HR)+2*2B+3*3B+4*HR.
  function bateo(x = {}) {
    const H = n(x.H), dobles = n(x["2B"]), triples = n(x["3B"]), HR = n(x.HR);
    const VB = n(x.VB), SF = n(x.SF), SH = n(x.SH);
    const DB = n(x.DB), BB = n(x.BB), IO = n(x.IO);
    const CB = x.CB == null ? VB + SF + SH + DB + BB + IO : n(x.CB);
    const TB = (H - dobles - triples - HR) + dobles * 2 + triples * 3 + HR * 4;
    const AVE = ratio(H, VB);
    const SLU = ratio(TB, VB);
    // IO registra bases intencionales por separado en el Excel; también cuentan para OBP.
    const OBP = ratio(H + DB + BB + IO, CB);
    return { CB, TB, AVE: round3(AVE), SLU: round3(SLU), OBP: round3(OBP),
      OPS: OBP == null || SLU == null ? null : round3(OBP + SLU) };
  }

  // Excel: TL=O+A+E; PFLD.=(TL-E)/TL.
  function fildeo(x = {}) {
    const O = n(x.O), A = n(x.A), E = n(x.E);
    const TL = x.TL == null ? O + A + E : n(x.TL);
    return { TL, PFLD: round3(ratio(TL - E, TL)) };
  }

  // Acepta 5.2 como 5 entradas y 2/3 (no 5.2 entradas decimales).
  function convertirEntradas(valor) {
    if (typeof valor === "string" && /^\d+(\.\d{1,2})?$/.test(valor.trim())) {
      const [inn, outs = "0"] = valor.trim().split(".");
      const tercios = Number(outs);
      if (tercios > 2) return null;
      return Number(inn) + tercios / 3;
    }
    const v = Number(valor);
    return Number.isFinite(v) && v >= 0 ? v : null;
  }

  // Outs del lanzador: ponches, putouts y outs faltantes en DP/TP, sin duplicar la misma jugada.
  function outsLanzador(eventos = [], lanzadorId) {
    if(!lanzadorId)return 0;
    const tiposPitcheo=new Set(["pitch_strikeout","pitch_hit","pitch_double","pitch_triple","pitch_home_run","pitch_walk","intentional_walk_allowed","earned_run_allowed","unearned_run_allowed","rival_run_scored","pitching_out","scoreless_inning","pitch_win","pitch_loss"]);
    const clave=(ev,i)=>ev.narracionId?String(ev.narracionId):String(ev.id||i);
    const cantidad=ev=>ev.multiplicar?Math.max(0,ev.cantidad==null?1:n(ev.cantidad)):1;
    const putouts=new Map(),ponches=new Set();
    eventos.forEach((ev,i)=>{
      const pid=ev.lanzadorId||(tiposPitcheo.has(ev.tipo)?ev.jugadorId:null);
      if(pid!==lanzadorId)return;
      const k=clave(ev,i);
      if(ev.tipo==="putout")putouts.set(k,(putouts.get(k)||0)+cantidad(ev));
      if(ev.tipo==="pitch_strikeout")ponches.add(k);
    });
    let outsSinEntrada=0;
    const outsPorEntrada=new Map(),minimoPorEntrada=new Map();
    const sumar=(ev,q)=>{
      const entrada=Number(ev.inning);
      if(Number.isInteger(entrada)&&entrada>0)outsPorEntrada.set(entrada,(outsPorEntrada.get(entrada)||0)+q);
      else outsSinEntrada+=q;
    };
    eventos.forEach((ev,i)=>{
      const pid=ev.lanzadorId||(tiposPitcheo.has(ev.tipo)?ev.jugadorId:null);
      if(pid!==lanzadorId)return;
      const k=clave(ev,i),q=cantidad(ev);
      if(ev.tipo==="pitch_strikeout")sumar(ev,q);
      else if(ev.tipo==="putout"&&!ponches.has(k))sumar(ev,q);
      else if(ev.tipo==="pitching_out"&&!putouts.has(k)&&!ponches.has(k))sumar(ev,q);
      else if(ev.tipo==="double_play"&&ev.area==="defensiva")sumar(ev,Math.max(0,q*2-(putouts.get(k)||0)));
      else if(ev.tipo==="triple_play"&&ev.area==="defensiva")sumar(ev,Math.max(0,q*3-(putouts.get(k)||0)));
      if(ev.tipo==="scoreless_inning"&&Number.isInteger(Number(ev.inning))&&Number(ev.inning)>0){
        const entrada=Number(ev.inning);
        minimoPorEntrada.set(entrada,Math.max(minimoPorEntrada.get(entrada)||0,3*q));
      }
    });
    const entradas=new Set([...outsPorEntrada.keys(),...minimoPorEntrada.keys()]);
    return outsSinEntrada+[...entradas].reduce((total,entrada)=>total+Math.max(outsPorEntrada.get(entrada)||0,minimoPorEntrada.get(entrada)||0),0);
  }

  function pitcheoPorEntrada(eventos = [], lanzadorId) {
    if(!lanzadorId)return [];
    const tiposPitcheo=new Set(["pitch_strikeout","pitch_hit","pitch_double","pitch_triple","pitch_home_run","pitch_walk","intentional_walk_allowed","earned_run_allowed","unearned_run_allowed","rival_run_scored","pitching_out","scoreless_inning","pitch_win","pitch_loss"]);
    const grupos=new Map();
    eventos.forEach(ev=>{
      const pid=ev.lanzadorId||(tiposPitcheo.has(ev.tipo)?ev.jugadorId:null);
      if(["pitch_win","pitch_loss"].includes(ev.tipo))return;
      const inning=Number(ev.inning);
      if(pid!==lanzadorId||!Number.isInteger(inning)||inning<1)return;
      const q=ev.multiplicar?Math.max(0,ev.cantidad==null?1:n(ev.cantidad)):1;
      if(q===0)return;
      if(!grupos.has(inning))grupos.set(inning,{inning,C:0,CL:0,CS:0,H:0,"2B":0,"3B":0,HR:0,BB:0,BBI:0,K:0,I0:0});
      const g=grupos.get(inning);
      if(ev.tipo==="rival_run_scored")g.C+=q;
      if(ev.tipo==="earned_run_allowed")g.CL+=q;
      if(ev.tipo==="unearned_run_allowed")g.CS+=q;
      if(ev.tipo==="pitch_hit")g.H+=q;
      if(ev.tipo==="pitch_double"){g.H+=q;g["2B"]+=q;}
      if(ev.tipo==="pitch_triple"){g.H+=q;g["3B"]+=q;}
      if(ev.tipo==="pitch_home_run"){g.H+=q;g.HR+=q;}
      if(ev.tipo==="pitch_walk")g.BB+=q;
      if(ev.tipo==="intentional_walk_allowed"){g.BB+=q;g.BBI+=q;}
      if(ev.tipo==="pitch_strikeout")g.K+=q;
      if(ev.tipo==="scoreless_inning")g.I0+=q;
    });
    return [...grupos.values()].sort((a,b)=>a.inning-b.inning).map(g=>{
      const delInning=eventos.filter(ev=>Number(ev.inning)===g.inning);
      const outs=outsLanzador(delInning,lanzadorId);
      return {...g,outs,EL:Math.floor(outs/3)+"."+outs%3};
    });
  }

  // Fórmulas estándar propuestas anteriormente; no están incluidas en el Excel.
  function pitcheo(x = {}) {
    const entradas = convertirEntradas(x.EL);
    const CL = n(x.CL), H = n(x.H), BB = n(x.BB);
    const G = n(x.G), P = n(x.P);
    return {
      EL: entradas,
      PCL: entradas > 0 ? round3(CL * 7 / entradas) : null,
      WHIP: entradas > 0 ? round3((H + BB) / entradas) : null,
      PRO: G + P > 0 ? round3(G / (G + P)) : null
    };
  }

  // Puntuación MVP del torneo. Los eventos no incluidos conservan 0 puntos.
  const puntosMVP = {
    hit: 1, single: 1, double: 1, triple: 1, home_run: 1, rbi: 1,
    stolen_base: 1, sacrifice_fly: 1, productive_out: 1, sacrifice_bunt: 1,
    walk: 2, intentional_walk: 1, hit_by_pitch: 1, caught_stealing: -3,
    caught_reaching: -1, advance_authorized: 1, fielders_choice: -1, double_play: -1, triple_play: -1,
    strikeout_looking: -1, strikeout_swinging: -1, error_mental: -1, interference: -1,
    run_scored: 1, rival_run_scored: -1, putout: 1, assist: 1,
    pitching_out: 1, pitch_hit: -1, pitch_double: -1, pitch_triple: -1, pitch_home_run: -1,
    pitch_walk: -1, intentional_walk_allowed: -1, unearned_run_allowed: -1, pitch_strikeout: 2,
    pitch_win: 2, pitch_loss: -1, scoreless_inning: 1,
    strikeout: -1, fielding_error: -1, baserunning_out: -1,
    earned_run_allowed: -1
  };
  const eventosDeLanzador = new Set([
    "earned_run_allowed", "unearned_run_allowed", "rival_run_scored", "pitching_out", "pitch_hit",
    "pitch_double", "pitch_triple", "pitch_home_run", "pitch_walk", "intentional_walk_allowed",
    "pitch_strikeout", "pitch_win", "pitch_loss", "scoreless_inning"
  ]);

  function calcularMVP(eventos = [], ajustes = [], participantes = []) {
    const tabla = new Map();
    const obtener = id => {
      if (!id) return null;
      if (!tabla.has(id)) tabla.set(id, {
        jugadorId: id, positivos: 0, negativos: 0, ajustesDT: 0,
        total: 0, partidosJugados: 0
      });
      return tabla.get(id);
    };

    participantes.forEach(id => {
      const fila = obtener(id);
      if (fila) fila.partidosJugados = 1;
    });

    eventos.forEach(evento => {
      const tipo = evento.tipo;
      const id = eventosDeLanzador.has(tipo)
        ? (evento.lanzadorId || evento.jugadorId)
        : evento.jugadorId;
      const fila = obtener(id);
      if (!fila) return;
      let puntos = n(puntosMVP[tipo]);
      if(evento.origen==="narrador-relacionado"&&["rival_run_scored","earned_run_allowed","unearned_run_allowed"].includes(tipo))puntos=0;
      if((tipo==="double_play"||tipo==="triple_play")&&evento.area==="defensiva")puntos=1;
      const cantidad = Math.max(0, evento.cantidad == null ? 1 : n(evento.cantidad));
      const multiplicador = evento.multiplicar ? cantidad : (["rbi", "run_scored", "rival_run_scored"].includes(tipo) ? cantidad : 1);
      let total = puntos * multiplicador;
      if (tipo === "plate_appearance") {
        const lanzamientos = n(evento.lanzamientos);
        if (lanzamientos > 6) total += 2;
        if (n(evento.bolas) === 3 && n(evento.strikes) === 2) total += 1;
        if (lanzamientos === 1 && !evento.exencionPrimerLanzamiento) total -= 1;
      }
      if (total > 0) fila.positivos += total;
      if (total < 0) fila.negativos += Math.abs(total);
    });

    ajustes.forEach(ajuste => {
      const fila = obtener(ajuste.jugadorId);
      if (fila) fila.ajustesDT += n(ajuste.puntos);
    });

    const filas = [...tabla.values()].map(fila => ({
      ...fila, total: fila.positivos - fila.negativos + fila.ajustesDT
    })).sort((a, b) => b.total - a.total || b.positivos - a.positivos);

    const maximo = filas.length ? filas[0].total : null;
    return { tabla: filas, mvp: maximo == null ? [] :
      filas.filter(fila => fila.total === maximo) };
  }

  function calcularMVPTemporada(partidos = []) {
    const acumulado = new Map();
    partidos.filter(p => p && p.estado === "finalizado" && p.esPrueba!==true && !["prueba","amistoso","pretemporada"].includes(p.tipoPartido) && p.incluirEstadisticasEvento!==false).forEach(partido => {
      const resultado = calcularMVP(
        Array.isArray(partido.eventos) ? partido.eventos : [],
        Array.isArray(partido.ajustesDT) ? partido.ajustesDT : [],
        Array.isArray(partido.participantesTigres) ? partido.participantesTigres : []
      );
      resultado.tabla.forEach(fila => {
        if (!acumulado.has(fila.jugadorId)) acumulado.set(fila.jugadorId, {
          jugadorId: fila.jugadorId, partidosJugados: 0, positivos: 0,
          negativos: 0, ajustesDT: 0, total: 0
        });
        const total = acumulado.get(fila.jugadorId);
        total.partidosJugados += fila.partidosJugados;
        total.positivos += fila.positivos;
        total.negativos += fila.negativos;
        total.ajustesDT += fila.ajustesDT;
        total.total += fila.total;
      });
    });
    const tabla = [...acumulado.values()].sort((a, b) =>
      b.total - a.total || b.positivos - a.positivos
    );
    return tabla.map((fila, i) => ({ ...fila, posicion: i + 1 }));
  }

  root.TigresStats = { bateo, fildeo, pitcheo, convertirEntradas, outsLanzador, pitcheoPorEntrada,
    calcularMVP, calcularMVPTemporada };
})(typeof window !== "undefined" ? window : globalThis);
