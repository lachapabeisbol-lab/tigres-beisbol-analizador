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
    const OBP = ratio(H + DB + BB, CB);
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

  // Fórmulas estándar propuestas anteriormente; no están incluidas en el Excel.
  function pitcheo(x = {}) {
    const entradas = convertirEntradas(x.EL);
    const CL = n(x.CL), H = n(x.H), BB = n(x.BB);
    const G = n(x.G), P = n(x.P);
    return {
      EL: entradas,
      PCL: entradas > 0 ? round3(CL * 9 / entradas) : null,
      WHIP: entradas > 0 ? round3((H + BB) / entradas) : null,
      PRO: G + P > 0 ? round3(G / (G + P)) : null
    };
  }

  const positivas = new Set([
    "hit", "single", "double", "triple", "home_run", "rbi", "stolen_base",
    "sacrifice_fly", "productive_out", "sacrifice_bunt"
  ]);
  const negativas = new Set([
    "strikeout", "fielding_error", "baserunning_out", "earned_run_allowed"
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
      const id = tipo === "earned_run_allowed"
        ? (evento.lanzadorId || evento.jugadorId)
        : evento.jugadorId;
      const fila = obtener(id);
      if (!fila) return;
      if (positivas.has(tipo)) fila.positivos += tipo === "rbi"
        ? Math.max(1, n(evento.cantidad)) : 1;
      if (negativas.has(tipo)) fila.negativos += 1;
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
    partidos.filter(p => p && p.estado === "finalizado").forEach(partido => {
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

  root.TigresStats = { bateo, fildeo, pitcheo, convertirEntradas,
    calcularMVP, calcularMVPTemporada };
})(typeof window !== "undefined" ? window : globalThis);
