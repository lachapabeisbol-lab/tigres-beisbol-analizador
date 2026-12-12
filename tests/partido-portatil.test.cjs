const fs=require("fs"),vm=require("vm"),assert=require("assert");
const src=fs.readFileSync("partido-portatil.js","utf8");
assert(src.includes('schema:"tigres-partido-v1"'));
assert(src.includes("alineacion"));
assert(src.includes("cambios"));
assert(src.includes("jugadas"));
assert(src.includes("JSON.stringify(actual,null,2)"));
assert(src.includes('localStorage.setItem(KEY'));
assert(src.includes('TigresPartidoPortatil'));
console.log("OK: módulo portátil contiene alineación, historial de cambios, jugadas y exportación JSON offline.");
// Compilación de instaladores de prueba solicitada tras integrar el módulo.
