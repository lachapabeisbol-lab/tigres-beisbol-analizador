/* Lector PDF MLB offline para Tigres Beisbol Manager.
   PDF.js se cachea con el service worker. El PDF y el texto quedan en IndexedDB separada. */
(() => {
  "use strict";
  const DB_NAME = "tigres_reglamentos_pdf_v1";
  const DB_VERSION = 1;
  const DOC_ID = "mlb_espanol";
  const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  function abrirBase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("documentos")) db.createObjectStore("documentos", { keyPath: "id" });
        if (!db.objectStoreNames.contains("paginas")) {
          const paginas = db.createObjectStore("paginas", { keyPath: "id" });
          paginas.createIndex("documento", "documento", { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function normalizar(texto) {
    return String(texto || "").toLocaleLowerCase("es").normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
  }

  function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
  }

  function guardarImportacion(db, archivo, paginas) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(["documentos", "paginas"], "readwrite");
      const docs = tx.objectStore("documentos");
      const storePaginas = tx.objectStore("paginas");
      storePaginas.clear();
      paginas.forEach(p => storePaginas.put({
        id: DOC_ID + ":" + p.numero, documento: DOC_ID, numero: p.numero, texto: p.texto
      }));
      docs.put({
        id: DOC_ID, nombre: archivo.name, tamano: archivo.size,
        tipo: archivo.type || "application/pdf", blob: archivo,
        paginas: paginas.length, importado: new Date().toISOString()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("No se pudo guardar el documento."));
    });
  }

  function obtenerDatos(db) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(["documentos", "paginas"], "readonly");
      const docReq = tx.objectStore("documentos").get(DOC_ID);
      const pagReq = tx.objectStore("paginas").index("documento").getAll(DOC_ID);
      tx.oncomplete = () => resolve({ documento: docReq.result || null, paginas: pagReq.result || [] });
      tx.onerror = () => reject(tx.error);
    });
  }

  function inicializar(c) {
    if (c.querySelector("#lectorPdfMLB")) return;
    const seccion = document.createElement("section");
    seccion.id = "lectorPdfMLB";
    seccion.innerHTML =
      "<hr><h3>Reglamento MLB completo en español — buscador offline</h3>" +
      "<p>Selecciona el PDF MLB en español guardado en tu dispositivo. La aplicación extraerá el texto de sus páginas y lo conservará localmente para futuras consultas sin Internet.</p>" +
      "<label for='archivoReglamentoMLB'><b>Seleccionar PDF de MLB:</b></label>" +
      "<input id='archivoReglamentoMLB' type='file' accept='application/pdf,.pdf'>" +
      "<div class='acciones-reglamento'><button type='button' id='importarReglamentoMLB'>Importar y preparar buscador</button></div>" +
      "<p id='estadoImportacionMLB' aria-live='polite'>Comprobando el almacenamiento local…</p>" +
      "<div id='busquedaTextoMLB' hidden>" +
      "<label for='consultaTextoMLB'><b>Buscar en el reglamento completo:</b></label>" +
      "<input id='consultaTextoMLB' type='search' placeholder='Ej.: balk, interferencia, corredor, regla 6.02'>" +
      "<div class='acciones-reglamento'><button type='button' id='ejecutarTextoMLB'>Buscar en el PDF</button>" +
      "<button type='button' id='limpiarTextoMLB'>Limpiar búsqueda</button></div>" +
      "<p id='estadoBusquedaTextoMLB' aria-live='polite'></p><div id='resultadosTextoMLB'></div></div>";
    c.appendChild(seccion);

    const selector = seccion.querySelector("#archivoReglamentoMLB");
    const importar = seccion.querySelector("#importarReglamentoMLB");
    const estado = seccion.querySelector("#estadoImportacionMLB");
    const panelBusqueda = seccion.querySelector("#busquedaTextoMLB");
    const consulta = seccion.querySelector("#consultaTextoMLB");
    const estadoBusqueda = seccion.querySelector("#estadoBusquedaTextoMLB");
    const resultados = seccion.querySelector("#resultadosTextoMLB");
    let dbActual = null;
    let paginasActuales = [];

    function pintarResultados(filtro) {
      const q = normalizar(filtro);
      if (!q) {
        estadoBusqueda.textContent = "Escribe una palabra, frase o número de regla.";
        resultados.innerHTML = "";
        return;
      }
      const terminos = q.split(" ").filter(Boolean);
      const encontrados = paginasActuales.filter(p => {
        const base = normalizar(p.texto);
        return base.includes(q) || terminos.every(t => base.includes(t));
      });
      estadoBusqueda.textContent = encontrados.length
        ? encontrados.length + (encontrados.length === 1 ? " página encontrada." : " páginas encontradas.")
        : "No se encontraron coincidencias. Prueba con otra palabra o expresión.";
      resultados.innerHTML = encontrados.slice(0, 100).map(p => {
        const base = normalizar(p.texto);
        const indice = base.indexOf(terminos[0]);
        const inicio = Math.max(0, indice - 110);
        const fragmento = p.texto.slice(inicio, inicio + 260);
        return "<article class='resultado-reglamento'><h4>Página " + p.numero +
          "</h4><p>" + escapar(fragmento) + (inicio + 260 < p.texto.length ? "…" : "") +
          "</p></article>";
      }).join("");
      if (encontrados.length > 100) estadoBusqueda.textContent += " Se muestran las primeras 100 páginas coincidentes.";
    }

    async function cargarEstado() {
      try {
        dbActual = await abrirBase();
        const datos = await obtenerDatos(dbActual);
        paginasActuales = datos.paginas.sort((a, b) => a.numero - b.numero);
        if (datos.documento && paginasActuales.length) {
          panelBusqueda.hidden = false;
          estado.textContent = "PDF preparado: " + datos.documento.nombre + " · " +
            datos.documento.paginas + " páginas guardadas. Buscador disponible sin conexión.";
        } else {
          estado.textContent = "Todavía no hay un PDF importado. Selecciona el archivo para prepararlo.";
        }
      } catch (error) {
        estado.textContent = "No se pudo abrir el almacenamiento local: " + error.message;
      }
    }

    importar.addEventListener("click", async () => {
      const archivo = selector.files && selector.files[0];
      if (!archivo) {
        estado.textContent = "Primero selecciona el PDF MLB desde la carpeta de tu dispositivo.";
        return;
      }
      if (!/\.pdf$/i.test(archivo.name) && archivo.type !== "application/pdf") {
        estado.textContent = "El archivo seleccionado no parece ser un PDF.";
        return;
      }
      if (!window.pdfjsLib) {
        estado.textContent = "El lector PDF todavía no está disponible. Conéctate a Internet, recarga la aplicación y vuelve a intentarlo; después quedará preparado para uso offline.";
        return;
      }
      importar.disabled = true;
      selector.disabled = true;
      panelBusqueda.hidden = true;
      estado.textContent = "Abriendo el PDF…";
      try {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        const bytes = new Uint8Array(await archivo.arrayBuffer());
        const pdf = await window.pdfjsLib.getDocument({ data: bytes }).promise;
        const paginas = [];
        for (let numero = 1; numero <= pdf.numPages; numero++) {
          const pagina = await pdf.getPage(numero);
          const contenido = await pagina.getTextContent();
          const texto = contenido.items.map(item => item.str || "").join(" ").replace(/\s+/g, " ").trim();
          paginas.push({ numero, texto });
          estado.textContent = "Leyendo página " + numero + " de " + pdf.numPages + "…";
          if (numero % 5 === 0) await new Promise(resolve => setTimeout(resolve, 0));
        }
        const paginasConTexto = paginas.filter(p => p.texto.length > 0).length;
        if (!paginasConTexto) throw new Error("Este PDF no contiene texto seleccionable. Haría falta OCR para reconocer sus páginas.");
        dbActual = dbActual || await abrirBase();
        await guardarImportacion(dbActual, archivo, paginas);
        paginasActuales = paginas;
        panelBusqueda.hidden = false;
        estado.textContent = "Importación terminada: " + archivo.name + " · " + pdf.numPages +
          " páginas. " + paginasConTexto + " páginas contienen texto. Ya puedes buscar sin conexión.";
        estadoBusqueda.textContent = "Escribe una palabra, frase o número de regla.";
      } catch (error) {
        console.error("Error al importar PDF MLB:", error);
        estado.textContent = "No se pudo completar la importación: " + (error.message || "error desconocido");
      } finally {
        importar.disabled = false;
        selector.disabled = false;
      }
    });

    seccion.querySelector("#ejecutarTextoMLB").addEventListener("click", () => pintarResultados(consulta.value));
    seccion.querySelector("#limpiarTextoMLB").addEventListener("click", () => {
      consulta.value = "";
      resultados.innerHTML = "";
      estadoBusqueda.textContent = "Escribe una palabra, frase o número de regla.";
    });
    consulta.addEventListener("keydown", evento => {
      if (evento.key === "Enter") pintarResultados(consulta.value);
    });
    cargarEstado();
  }

  // Detecta el momento en que el usuario abre el módulo Reglamentos.
  // Así no dependemos de que la función del módulo esté expuesta en window.
  function buscarModuloReglamentos() {
    const contenedor = document.getElementById("contenido");
    if (contenedor && contenedor.querySelector("#resultadosReglasMLB")) {
      inicializar(contenedor);
    }
  }

  function activarObservador() {
    buscarModuloReglamentos();
    const contenedor = document.getElementById("contenido");
    if (!contenedor) {
      document.addEventListener("DOMContentLoaded", activarObservador, { once: true });
      return;
    }
    const observador = new MutationObserver(() => buscarModuloReglamentos());
    observador.observe(contenedor, { childList: true, subtree: true });
  }

  activarObservador();
})();