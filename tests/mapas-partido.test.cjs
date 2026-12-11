const assert=require("node:assert/strict");
require("../mapas-partido.js");
const api=globalThis.TigresMapas;
assert.ok(api&&typeof api.renderizar==="function");
const root={innerHTML:""};
api.renderizar(root,[{tipo:"single",x:200,y:180,codigoBatazo:"LS-7",jugadorNombre:"Bateador"}],[{area:"defensa",posicionDefensiva:"6",x:310,y:340,jugadorNombre:"Campocorto"}],[]);
assert.match(root.innerHTML,/OFENSIVA/);
assert.match(root.innerHTML,/DEFENSA/);
assert.match(root.innerHTML,/Bateador/);
assert.match(root.innerHTML,/Campocorto/);
assert.match(root.innerHTML,/200/);
api.renderizar(root,[],[{area:"defensa",jugadorNombre:"Sin posición"}],[]);
assert.match(root.innerHTML,/Sin posición defensiva registrada/);
console.log("Mapas de terreno: pruebas correctas");

api.renderizar(root,[{tipo:"single",area:"ofensiva",jugadorId:"b1",batazo:{x:240,y:210},recorridosCorredores:[{jugador:"Corredor",desde:"home",hasta:"1"}]}],[{area:"defensa",jugadorId:"d1",ubicacionDefensiva:{x:300,y:300}}],[{id:"b1",nombre:"Bateador"},{id:"d1",nombre:"Defensor"}]);
assert.match(root.innerHTML,/Punto marcado/);
assert.match(root.innerHTML,/Defensor/);
assert.match(root.innerHTML,/stroke-dasharray="10 7"/);
