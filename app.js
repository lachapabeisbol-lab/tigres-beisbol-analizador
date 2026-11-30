
const DB_KEY = "tigres_beisbol_datos_v3";

const NOMINA_TIGRES = [
  "Eduardo R. Rodríguez Betancourt",
  "Víctor Machín Aranzola",
  "José A Estrada Ramírez",
  "Yadel Ferrales Pérez",
  "Óscar Martínez Mendoza",
  "Yubiskyi Cabrera Espinoza",
  "Hilier Cutiño Perdomo",
  "Orlando Marrero García",
  "Leonel Romero Vazquez",
  "Yusnier Blanco Espinosa",
  "Juan C García Velázquez",
  "Keiber Ramírez Pérez",
  "Yoilan Sánchez Hechavarría",
  "Leonardo J Leonard Cedeño",
  "Matius González Araujo",
  "Maykol Hernández Garcés",
  "Siomelis Calderin Veliz",
  "Abel A Jauregui Cue",
  "Misael Milan Martines",
  "Carlos Enrique Gonzalez Serrano"
];

const BASE = {
  equipos: [],
  jugadores: [],
  partidos: [],
  anotaciones: [],
  lanzadores: [],
  reglamentos: [],
  version: 1
};

let errorCargaDatos = false;

function cargarDatos() {
  const guardado = localStorage.getItem(DB_KEY);
  let datos;

  if (guardado) {
    try {
      const leido = JSON.parse(guardado);
      if (!leido || typeof leido !== "object" || Array.isArray(leido)) {
        throw new Error("Formato de respaldo inválido");
      }
      datos = { ...BASE, ...leido };
      for (const clave of Object.keys(BASE)) {
        if (clave !== "version" && !Array.isArray(datos[clave])) {
          throw new Error("Estructura inválida en " + clave);
        }
      }
    } catch (error) {
      // Protección: nunca reemplazar automáticamente datos existentes dañados.
      errorCargaDatos = true;
      return {
        ...BASE,
        equipos: [{
          id: "tigres-marianao",
          nombre: "TIGRES DE MARIANAO BC",
          localidad: "Marianao"
        }],
        jugadores: NOMINA_TIGRES.map((nombre, i) => ({
          id: "tigres-" + (i + 1), nombre,
          equipoId: "tigres-marianao", numero: "", posicion: ""
        }))
      };
    }
  } else {
    datos = { ...BASE };
  }

  for (const clave of Object.keys(BASE)) {
    if (clave !== "version" && !Array.isArray(datos[clave])) {
      datos[clave] = [];
    }
  }

  if (datos.equipos.length === 0) {
    datos.equipos.push({
      id: "tigres-marianao",
      nombre: "TIGRES DE MARIANAO BC",
      localidad: "Marianao"
    });
  }

  if (datos.jugadores.length === 0) {
    datos.jugadores = NOMINA_TIGRES.map((nombre, i) => ({
      id: "tigres-" + (i + 1),
      nombre,
      equipoId: "tigres-marianao",
      numero: "",
      posicion: ""
    }));
  }

  if (!errorCargaDatos) {
    localStorage.setItem(DB_KEY, JSON.stringify(datos));
  }
  return datos;
}

let datos = cargarDatos();
let editandoEquipo = null;
let editandoJugador = null;

function guardarDatos() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(datos));
    errorCargaDatos = false;
    return true;
  } catch (error) {
    alert("No se pudieron guardar los datos.");
    return false;
  }
}

function escapar(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, letra => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[letra]);
}

function nuevoId() {
  return "id-" + Date.now() + "-" +
    Math.random().toString(36).slice(2, 7);
}

function nombreEquipo(id) {
  const encontrado = datos.equipos.find(e => e.id === id);
  return encontrado ? encontrado.nombre : "Sin equipo";
}

function mostrarModulo(nombre) {
  const contenido = document.getElementById("contenido");
  if (!contenido) return;

  if (errorCargaDatos && nombre !== "respaldo") {
    contenido.innerHTML = `
      <h2>Protección de datos activada</h2>
      <p>La información guardada no pudo leerse correctamente. No se ha borrado ni reemplazado.</p>
      <p>Entra en Respaldo de datos e importa una copia JSON válida para recuperar el funcionamiento.</p>
      <button id="abrirRespaldoSeguro">Abrir recuperación</button>
    `;
    document.getElementById("abrirRespaldoSeguro").onclick =
      () => mostrarModulo("respaldo");
    return;
  }

  if (nombre === "equipos") {
    mostrarEquipos(contenido);
  } else if (nombre === "jugadores") {
    mostrarJugadores(contenido);
  } else if (nombre === "respaldo") {
    mostrarRespaldo(contenido);
  } else {
    const titulos = {
      partidos: "Partidos",
      anotacion: "Anotación",
      estadisticas: "Estadísticas",
      lanzadores: "Lanzadores",
      reglamentos: "Reglamentos"
    };
    contenido.innerHTML =
      "<h2>" + (titulos[nombre] || "Módulo") +
      "</h2><p>Este módulo se desarrollará en la siguiente etapa.</p>";
  }
}

function mostrarEquipos(c) {
  c.innerHTML = `
    <h2>Equipos</h2>
    <form id="formEquipo">
      <label>Nombre del equipo
        <input id="nombreEquipo" required>
      </label>
      <label>Localidad
        <input id="localidadEquipo">
      </label>
      <button type="submit">Guardar equipo</button>
      <button type="button" id="cancelarEquipo">Cancelar</button>
    </form>
    <p>Equipos registrados: ${datos.equipos.length}</p>
    <div id="listaEquipos">
      ${datos.equipos.map(e => `
        <article>
          <b>${escapar(e.nombre)}</b>
          <p>${escapar(e.localidad || "")}</p>
          <button data-editar-equipo="${escapar(e.id)}">Editar</button>
          <button data-borrar-equipo="${escapar(e.id)}">Eliminar</button>
        </article>
      `).join("")}
    </div>
  `;

  const nombre = document.getElementById("nombreEquipo");
  const localidad = document.getElementById("localidadEquipo");

  if (editandoEquipo) {
    const e = datos.equipos.find(x => x.id === editandoEquipo);
    if (e) {
      nombre.value = e.nombre;
      localidad.value = e.localidad || "";
    }
  }

  document.getElementById("formEquipo").onsubmit = evento => {
    evento.preventDefault();
    const nuevoNombre = nombre.value.trim();
    const nuevaLocalidad = localidad.value.trim();

    if (!nuevoNombre) return;

    if (datos.equipos.some(e =>
      e.nombre.toLowerCase() === nuevoNombre.toLowerCase() &&
      e.id !== editandoEquipo
    )) {
      alert("Ese equipo ya está registrado.");
      return;
    }

    if (editandoEquipo) {
      const e = datos.equipos.find(x => x.id === editandoEquipo);
      Object.assign(e, {
        nombre: nuevoNombre,
        localidad: nuevaLocalidad
      });
    } else {
      datos.equipos.push({
        id: nuevoId(),
        nombre: nuevoNombre,
        localidad: nuevaLocalidad
      });
    }

    editandoEquipo = null;
    if (guardarDatos()) mostrarEquipos(c);
  };

  document.getElementById("cancelarEquipo").onclick = () => {
    editandoEquipo = null;
    mostrarEquipos(c);
  };

  c.querySelectorAll("[data-editar-equipo]").forEach(boton => {
    boton.onclick = () => {
      editandoEquipo = boton.dataset.editarEquipo;
      mostrarEquipos(c);
    };
  });

  c.querySelectorAll("[data-borrar-equipo]").forEach(boton => {
    boton.onclick = () => {
      const id = boton.dataset.borrarEquipo;

      if (datos.jugadores.some(j => j.equipoId === id)) {
        alert("No se puede eliminar: tiene jugadores asociados.");
        return;
      }

      if (confirm("¿Eliminar este equipo?")) {
        datos.equipos = datos.equipos.filter(e => e.id !== id);
        if (guardarDatos()) mostrarEquipos(c);
      }
    };
  });
}

function mostrarJugadores(c) {
  c.innerHTML = `
    <h2>Jugadores</h2>
    <p>Nómina de Tigres. No se guardan números de identidad.</p>
    <form id="formJugador">
      <label>Nombre completo
        <input id="nombreJugador" required>
      </label>
      <label>Equipo
        <select id="equipoJugador">
          ${datos.equipos.map(e => `
            <option value="${escapar(e.id)}">${escapar(e.nombre)}</option>
          `).join("")}
        </select>
      </label>
      <label>Número de camiseta
        <input id="numeroJugador">
      </label>
      <label>Posición
        <input id="posicionJugador">
      </label>
      <button type="submit">Guardar jugador</button>
      <button type="button" id="cancelarJugador">Cancelar</button>
    </form>

    <label>Buscar jugador
      <input id="buscarJugador" placeholder="Nombre, número o posición">
    </label>
    <p>Jugadores registrados: ${datos.jugadores.length}</p>
    <div id="listaJugadores"></div>
  `;

  const campoNombre = document.getElementById("nombreJugador");
  const campoEquipo = document.getElementById("equipoJugador");
  const campoNumero = document.getElementById("numeroJugador");
  const campoPosicion = document.getElementById("posicionJugador");
  const busqueda = document.getElementById("buscarJugador");
  const lista = document.getElementById("listaJugadores");

  function pintar(filtro = "") {
    const encontrados = datos.jugadores.filter(j =>
      (j.nombre + " " + (j.numero || "") + " " +
      (j.posicion || "")).toLowerCase().includes(filtro.toLowerCase())
    );

    lista.innerHTML = encontrados.map(j => `
      <article>
        <b>${escapar(j.nombre)}</b>
        <p>${escapar(nombreEquipo(j.equipoId))}</p>
        <p>Número: ${escapar(j.numero || "Sin número")}</p>
        <p>Posición: ${escapar(j.posicion || "Sin posición")}</p>
        <button data-editar-jugador="${escapar(j.id)}">Editar</button>
        <button data-borrar-jugador="${escapar(j.id)}">Eliminar</button>
      </article>
    `).join("") || "<p>No hay jugadores que coincidan.</p>";

    lista.querySelectorAll("[data-editar-jugador]").forEach(boton => {
      boton.onclick = () => {
        editandoJugador = boton.dataset.editarJugador;
        const j = datos.jugadores.find(x => x.id === editandoJugador);
        campoNombre.value = j.nombre;
        campoEquipo.value = j.equipoId;
        campoNumero.value = j.numero || "";
        campoPosicion.value = j.posicion || "";
      };
    });

    lista.querySelectorAll("[data-borrar-jugador]").forEach(boton => {
      boton.onclick = () => {
        if (confirm("¿Eliminar este jugador?")) {
          datos.jugadores = datos.jugadores.filter(
            j => j.id !== boton.dataset.borrarJugador
          );
          if (guardarDatos()) pintar(busqueda.value);
        }
      };
    });
  }

  busqueda.oninput = () => pintar(busqueda.value);

  document.getElementById("formJugador").onsubmit = evento => {
    evento.preventDefault();

    const jugador = {
      nombre: campoNombre.value.trim(),
      equipoId: campoEquipo.value,
      numero: campoNumero.value.trim(),
      posicion: campoPosicion.value.trim()
    };

    if (!jugador.nombre) return;

    if (editandoJugador) {
      const existente = datos.jugadores.find(
        j => j.id === editandoJugador
      );
      Object.assign(existente, jugador);
    } else {
      datos.jugadores.push({
        id: nuevoId(),
        ...jugador
      });
    }

    editandoJugador = null;
    if (guardarDatos()) mostrarJugadores(c);
  };

  document.getElementById("cancelarJugador").onclick = () => {
    editandoJugador = null;
    mostrarJugadores(c);
  };

  pintar();
}

function mostrarRespaldo(c) {
  c.innerHTML = `
    <h2>Respaldo de datos</h2>
    ${errorCargaDatos ? "<p role='alert'>Modo recuperación: los datos originales permanecen intactos hasta importar un respaldo válido.</p>" : ""}
    <button id="exportarDatos">Exportar respaldo JSON</button>
    <button id="importarDatos">Importar respaldo JSON</button>
    <input id="archivoJSON" type="file"
      accept=".json,application/json" hidden>
  `;

  document.getElementById("exportarDatos").onclick = () => {
    const contenidoRespaldo = errorCargaDatos
      ? (localStorage.getItem(DB_KEY) || "")
      : JSON.stringify(datos, null, 2);
    const archivo = new Blob(
      [contenidoRespaldo],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");
    enlace.href = url;
    const ahora = new Date();
const dos = numero => String(numero).padStart(2, "0");

const fecha = ahora.getFullYear() + "-" +
  dos(ahora.getMonth() + 1) + "-" +
  dos(ahora.getDate());

const hora = dos(ahora.getHours()) + "-" +
  dos(ahora.getMinutes());

enlace.download = (errorCargaDatos ? "Tigres_BC_Respaldo_Original_" : "Tigres_BC_Respaldo_") +
  fecha + "_" + hora + ".json";
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  document.getElementById("importarDatos").onclick = () => {
    document.getElementById("archivoJSON").click();
  };

  document.getElementById("archivoJSON").onchange = evento => {
    const archivo = evento.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = () => {
      try {
        const nuevos = JSON.parse(lector.result);
        for (const clave of [
          "equipos", "jugadores", "partidos",
          "anotaciones", "lanzadores", "reglamentos"
        ]) {
          if (!Array.isArray(nuevos[clave])) throw new Error();
        }

        if (confirm("¿Reemplazar los datos actuales?")) {
          datos = { ...BASE, ...nuevos };
          if (guardarDatos()) mostrarModulo("equipos");
        }
      } catch (error) {
        alert("El archivo no es un respaldo válido.");
      }
    };
    lector.readAsText(archivo);
  };
}

document.querySelectorAll("[data-module]").forEach(boton => {
  boton.addEventListener("click", () => {
    editandoEquipo = null;
    editandoJugador = null;
    mostrarModulo(boton.dataset.module);
  });
});

mostrarModulo("equipos");

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => console.error("Error offline:", error));
  });
       }
            
