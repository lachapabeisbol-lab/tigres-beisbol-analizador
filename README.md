const DB_KEY = "tigres_beisbol_datos_v1";

const EQUIPOS_INICIALES = [
  { nombre: "La Unión", grupo: "A" },
  { nombre: "Habana Vieja", grupo: "A" },
  { nombre: "Varona", grupo: "A" },
  { nombre: "La Familia", grupo: "A" },
  { nombre: "Carlos por.", grupo: "A" },
  { nombre: "Siempre", grupo: "A" },
  { nombre: "Tigres de Marianao BC", grupo: "A" },
  { nombre: "Guardianes", grupo: "A" },
  { nombre: "Calle 13", grupo: "A" },
  { nombre: "Piratas", grupo: "A" },
  { nombre: "Santa Felicia", grupo: "A" },
  { nombre: "La Farándula", grupo: "B" },
  { nombre: "Tiburones", grupo: "B" },
  { nombre: "Guerreros", grupo: "B" },
  { nombre: "Indios", grupo: "B" },
  { nombre: "Royals", grupo: "B" },
  { nombre: "Juveniles", grupo: "B" },
  { nombre: "Titanes", grupo: "B" },
  { nombre: "Swing Habana", grupo: "B" },
  { nombre: "La Hermandad", grupo: "B" }
];

const JUGADORES_TIGRES = [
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
const datosIniciales = {
  equipos: [],
  jugadores: [],
  partidos: [],
  anotaciones: [],
  lanzadores: [],
  reglamentos: [],
  version: 1
};

let datos = {};

function cargarDatos() {
  try {
    const guardados = localStorage.getItem(DB_KEY);
    return guardados
      ? { ...datosIniciales, ...JSON.parse(guardados) }
      : { ...datosIniciales };
  } catch (error) {
    return { ...datosIniciales };
  }
}

function guardarDatos() {
  localStorage.setItem(DB_KEY, JSON.stringify(datos));
}

function prepararDatosIniciales() {
  if (!Array.isArray(datos.equipos)) datos.equipos = [];
  if (!Array.isArray(datos.jugadores)) datos.jugadores = [];

  EQUIPOS_INICIALES.forEach(equipo => {
    const existe = datos.equipos.some(e =>
      (typeof e === "string" ? e : e.nombre)?.toLowerCase()
      === equipo.nombre.toLowerCase()
    );
    if (!existe) datos.equipos.push({ ...equipo });
  });

  JUGADORES_TIGRES.forEach(nombre => {
    const existe = datos.jugadores.some(j =>
      (typeof j === "string" ? j : j.nombre)?.toLowerCase()
      === nombre.toLowerCase()
    );

    if (!existe) {
      datos.jugadores.push({
        nombre,
        equipo: "Tigres de Marianao BC",
        activo: true
      });
    }
  });

  guardarDatos();
}

datos = cargarDatos();
prepararDatosIniciales();
function escaparHTML(valor) {
  return String(valor).replace(/[&<>"']/g, caracter => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caracter]);
}

function mostrarModulo(nombre) {
  const contenido = document.getElementById("contenido");
  if (!contenido) return;

  if (nombre === "equipos") {
    contenido.innerHTML = `
      <h2>Equipos del torneo</h2>
      <h3>Grupo A</h3>
      <ol>
        ${datos.equipos.filter(e => e.grupo === "A")
          .map(e => `<li>${escaparHTML(e.nombre)}</li>`).join("")}
      </ol>
      <h3>Grupo B</h3>
      <ol>
        ${datos.equipos.filter(e => e.grupo === "B")
          .map(e => `<li>${escaparHTML(e.nombre)}</li>`).join("")}
      </ol>
      <p>Total: ${datos.equipos.length} equipos</p>
    `;
    return;
  }

  if (nombre === "jugadores") {
    const jugadores = datos.jugadores.filter(j =>
      j.equipo === "Tigres de Marianao BC"
    );

    contenido.innerHTML = `
      <h2>Nómina de Tigres de Marianao BC</h2>
      <ol>
        ${jugadores.map(j =>
          `<li>${escaparHTML(j.nombre)}</li>`
        ).join("")}
      </ol>
      <p>Total: ${jugadores.length} jugadores</p>
      <small>Los números de identidad no se muestran.</small>
    `;
    return;
  }

  contenido.innerHTML = `
    <h2>${escaparHTML(nombre)}</h2>
    <p>Este módulo está pendiente de desarrollo.</p>
  `;
}
function exportarDatos() {
  const archivo = new Blob(
    [JSON.stringify(datos, null, 2)],
    { type: "application/json" }
  );

  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = "respaldo-tigres.json";
  enlace.click();

  URL.revokeObjectURL(enlace.href);
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-module]").forEach(boton => {
    boton.addEventListener("click", () => {
      mostrarModulo(boton.dataset.module);
    });
  });

  const exportar = document.getElementById("exportar");
  if (exportar) {
    exportar.addEventListener("click", exportarDatos);
  }

  mostrarModulo("equipos");

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => console.log("Error offline:", error));
  }
});
