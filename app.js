
/* TIGRES DE MARIANAO BC
   Motor principal de la aplicación
*/

const DB_KEY = "tigres_beisbol_datos_v1";

const datosIniciales = {
  equipos: [],
  jugadores: [],
  partidos: [],
  anotaciones: [],
  lanzadores: [],
  reglamentos: [],
  version: 1
};

function cargarDatos() {
  try {
    const guardados = localStorage.getItem(DB_KEY);
    return guardados
      ? { ...datosIniciales, ...JSON.parse(guardados) }
      : structuredClone(datosIniciales);
  } catch (error) {
    console.error("Error al cargar datos:", error);
    return structuredClone(datosIniciales);
  }
}

let datos = cargarDatos();

function guardarDatos() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(datos));
    return true;
  } catch (error) {
    alert("No se pudieron guardar los datos.");
    return false;
  }
}

const modulos = {
  equipos: {
    titulo: "Equipos",
    descripcion: "Registro y consulta de equipos."
  },
  jugadores: {
    titulo: "Jugadores",
    descripcion: "Gestión de jugadores y nóminas."
  },
  partidos: {
    titulo: "Partidos",
    descripcion: "Creación y registro de encuentros."
  },
  anotacion: {
    titulo: "Anotación",
    descripcion: "Registro de jugadas y acciones del partido."
  },
  estadisticas: {
    titulo: "Estadísticas",
    descripcion: "Análisis individual y colectivo."
  },
  lanzadores: {
    titulo: "Lanzadores",
    descripcion: "Control del trabajo de los pitchers."
  },
  reglamentos: {
    titulo: "Reglamentos",
    descripcion: "Consulta de reglas MLB y torneo."
  },
  respaldo: {
    titulo: "Respaldo de datos",
    descripcion: "Exportar e importar la información."
  }
};

function mostrarModulo(nombre) {
  const modulo = modulos[nombre];
  const contenido = document.getElementById("contenido");

  if (!modulo || !contenido) return;

  const cantidades = {
    equipos: datos.equipos.length,
    jugadores: datos.jugadores.length,
    partidos: datos.partidos.length,
    anotacion: datos.anotaciones.length,
    estadisticas: datos.anotaciones.length,
    lanzadores: datos.lanzadores.length,
    reglamentos: datos.reglamentos.length
  };

  if (nombre === "respaldo") {
    contenido.innerHTML = `
      <h2>Respaldo de datos</h2>
      <p>Guarda una copia de la información de tu aplicación.</p>
      <button id="exportar">Exportar respaldo JSON</button>
      <button id="importar">Importar respaldo JSON</button>
      <input type="file" id="archivoJSON"
        accept=".json,application/json" hidden>
    `;

    document.getElementById("exportar")
      .addEventListener("click", exportarDatos);

    document.getElementById("importar")
      .addEventListener("click", () => {
        document.getElementById("archivoJSON").click();
      });

    document.getElementById("archivoJSON")
      .addEventListener("change", importarDatos);

    return;
  }

  contenido.innerHTML = `
    <h2>${modulo.titulo}</h2>
    <p>${modulo.descripcion}</p>
    <p>Registros guardados:
      <strong>${cantidades[nombre]}</strong>
    </p>
    <p>Este módulo está preparado para desarrollar
    sus funciones de gestión y análisis.</p>
  `;
}

function exportarDatos() {
  const archivo = new Blob(
    [JSON.stringify(datos, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement("a");

  enlace.href = url;
  enlace.download = "tigres-respaldo.json";
  enlace.click();

  URL.revokeObjectURL(url);
}

function importarDatos(evento) {
  const archivo = evento.target.files[0];
  if (!archivo) return;

  const lector = new FileReader();

  lector.onload = () => {
    try {
      const nuevos = JSON.parse(lector.result);

      if (!nuevos || typeof nuevos !== "object" ||
          Array.isArray(nuevos)) {
        throw new Error("Formato incorrecto");
      }

      const colecciones = [
        "equipos",
        "jugadores",
        "partidos",
        "anotaciones",
        "lanzadores",
        "reglamentos"
      ];

      for (const clave of colecciones) {
        if (!Array.isArray(nuevos[clave])) {
          throw new Error("Respaldo incompatible");
        }
      }

      if (confirm("¿Deseas reemplazar los datos actuales?")) {
        datos = { ...datosIniciales, ...nuevos };

        if (guardarDatos()) {
          alert("Respaldo restaurado correctamente.");
          location.reload();
        }
      }
    } catch (error) {
      alert("El archivo no es un respaldo válido de Tigres.");
    }

    evento.target.value = "";
  };

  lector.readAsText(archivo);
}

document.querySelectorAll("[data-module]").forEach(boton => {
  boton.addEventListener("click", () => {
    mostrarModulo(boton.dataset.module);
  });
});

console.log("Tigres de Marianao BC: sistema iniciado.");
console.log("Almacenamiento local preparado.");
    
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .then(() => console.log("Tigres: modo offline preparado"))
      .catch(error => console.error("Error offline:", error));
  });
}

