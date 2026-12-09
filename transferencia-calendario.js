/* Exportación unidireccional del calendario: Analizador -> Torneos+.
   Este módulo solo LEE datos.calendarioTorneo. No modifica localStorage,
   partidos, resultados, nóminas, estadísticas ni realiza llamadas de red. */
(function () {
  "use strict";

  const GRUPOS = {
    A: ["Varona", "Carlos P.S", "Calle 13", "Tigres", "Habana Vieja", "Santa Fe", "La Unión", "Guardianes", "La Familia", "Piratas"],
    B: ["Royals", "Guerreros", "Titanes", "Swing Habana", "Juveniles", "La Farándula", "Tiburones", "Indios", "Hermandad"]
  };

  function normalizar(valor) {
    return String(valor || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
  }

  function grupoEquipo(nombre) {
    const n = normalizar(nombre);
    for (const grupo of ["A", "B"]) {
      if (GRUPOS[grupo].some(equipo => normalizar(equipo) === n)) return grupo;
    }
    return "";
  }

  function horaPartido(valor) {
    const partes = String(valor || "").match(/(\d{1,2}:\d{2})\s*(?:-|–|a)\s*(\d{1,2}:\d{2})/i);
    if (partes) return { start_time: partes[1].padStart(5, "0"), end_time: partes[2].padStart(5, "0") };
    const inicio = String(valor || "").match(/\d{1,2}:\d{2}/);
    return { start_time: inicio ? inicio[0].padStart(5, "0") : null, end_time: null };
  }

  function prepararCalendario() {
    if (typeof datos === "undefined" || !datos || !Array.isArray(datos.calendarioTorneo)) {
      throw new Error("No se encontró el calendario local del Analizador.");
    }

    const origen = datos.calendarioTorneo.filter(p =>
      p && p.tipo !== "evento" && p.tipo !== "descanso" && p.fecha && p.local && p.visitante
    );

    if (!origen.length) throw new Error("El calendario no contiene encuentros para exportar.");

    const exportedAt = new Date().toISOString();
    const matches = origen.map(p => {
      const grupoLocal = grupoEquipo(p.local);
      const grupoVisitante = grupoEquipo(p.visitante);
      const groupName = grupoLocal && grupoLocal === grupoVisitante
        ? grupoLocal
        : (p.grupo === "A" || p.grupo === "B" ? p.grupo : "");
      if (!groupName) throw new Error("No se pudo determinar el grupo de: " + p.local + " vs " + p.visitante);

      const horas = horaPartido(p.hora);
      return {
        source_match_id: String(p.id),
        match_date: String(p.fecha),
        start_time: horas.start_time,
        end_time: horas.end_time,
        group_name: groupName,
        home_team_name: String(p.local),
        away_team_name: String(p.visitante),
        schedule_status: "draft",
        payload: {
          source_app: "tigres-beisbol-analizador",
          source_match_id: String(p.id),
          original_group: p.grupo || null,
          exported_at: exportedAt
        }
      };
    });

    return {
      format: "tigres-analizador-calendar-transfer",
      schema_version: 1,
      direction: "analizador-to-torneos-plus",
      source_app: "Tigres de Marianao BC Analizador",
      tournament: {
        name: "11.º Torneo Wilmer Chadi 2026–2027",
        slug: "wilmer-chadi-2026-2027"
      },
      exported_at: exportedAt,
      match_count: matches.length,
      matches
    };
  }

  function descargarCalendario() {
    try {
      const paquete = prepararCalendario();
      const ahora = new Date();
      const pad = n => String(n).padStart(2, "0");
      const nombre = "Tigres_Analizador_Calendario_" +
        ahora.getFullYear() + "-" + pad(ahora.getMonth() + 1) + "-" + pad(ahora.getDate()) +
        "_" + pad(ahora.getHours()) + "-" + pad(ahora.getMinutes()) + ".json";
      const blob = new Blob([JSON.stringify(paquete, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = nombre;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      URL.revokeObjectURL(url);
      alert("Calendario exportado: " + paquete.match_count + " encuentros.\n\nEl archivo contiene únicamente la programación; no incluye nóminas, estadísticas ni resultados.");
    } catch (error) {
      alert("No se pudo exportar el calendario. " + (error && error.message ? error.message : ""));
    }
  }

  window.exportarCalendarioParaTorneosPlus = descargarCalendario;

  function insertarBoton() {
    const acciones = document.querySelector("#contenido .acciones-grupo");
    if (!acciones || acciones.querySelector("#exportarCalendarioTorneosPlus")) return;
    const boton = document.createElement("button");
    boton.id = "exportarCalendarioTorneosPlus";
    boton.type = "button";
    boton.textContent = "Exportar calendario para Torneos+";
    boton.addEventListener("click", descargarCalendario);
    acciones.appendChild(boton);
  }

  const contenido = document.getElementById("contenido");
  if (contenido) {
    new MutationObserver(insertarBoton).observe(contenido, { childList: true, subtree: true });
    insertarBoton();
  }
})();
