/* Mapas de partido Tigres: ofensiva y defensa en terrenos separados. */
(function(root){
"use strict";
const POS={
 "1":{x:400,y:405,n:"Lanzador"},"2":{x:400,y:625,n:"Receptor"},
 "3":{x:535,y:475,n:"Primera base"},"4":{x:475,y:345,n:"Segunda base"},
 "5":{x:265,y:475,n:"Tercera base"},"6":{x:325,y:345,n:"Campocorto"},
 "7":{x:170,y:190,n:"Jardín izquierdo"},"8":{x:400,y:125,n:"Jardín central"},
 "9":{x:630,y:190,n:"Jardín derecho"}
};
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function pos(v){
 const s=String(v??"").toUpperCase().trim();
 const aliases={"P":"1","C":"2","1B":"3","2B":"4","3B":"5","SS":"6","LF":"7","CF":"8","RF":"9","DH":"","BA":""};
 return aliases[s]||(/^[1-9]$/.test(s)?s:"");
}
function campo(puntos,titulo,modo,recorridos=[]){
 const lineas=puntos.map((p,i)=>{
  const x=Math.max(25,Math.min(775,Number(p.x)||400)),y=Math.max(25,Math.min(660,Number(p.y)||400));
  const color=p.color|| (modo==="ofensiva"?"#79d8ff":"#ffc45c");
  const etiqueta=esc(p.etiqueta||p.codigo||String(i+1));
  return '<line x1="400" y1="610" x2="'+x+'" y2="'+y+'" stroke="'+color+'" stroke-width="3" opacity=".8"/><circle cx="'+x+'" cy="'+y+'" r="9" fill="'+color+'" stroke="#fff" stroke-width="2"><title>'+etiqueta+'</title></circle>';
 }).join("");
 const rutas=recorridos.map(r=>{const b={home:{x:400,y:610},"1":{x:535,y:475},"2":{x:400,y:345},"3":{x:265,y:475},out:{x:650,y:610}};const a=b[r.desde]||b.home,z=b[r.hasta]||b.out;return '<path d="M'+a.x+' '+a.y+' L'+z.x+' '+z.y+'" stroke="#8ee7ff" stroke-width="7" stroke-dasharray="10 7" fill="none"><title>'+esc(r.jugador||"Corredor")+'</title></path>';}).join("");
 const posiciones=Object.entries(POS).map(([k,v])=>'<text x="'+v.x+'" y="'+(v.y-14)+'" fill="#f4e4c2" font-size="13" text-anchor="middle">'+k+'</text>').join("");
 return '<div class="tigres-field-card"><h4>'+esc(titulo)+'</h4><svg viewBox="0 0 800 700" role="img" aria-label="'+esc(titulo)+'"><rect width="800" height="700" rx="18" fill="#14251a"/><path d="M400 620 L110 330 Q400 -40 690 330 Z" fill="#315d35" stroke="#d5bd83" stroke-width="3"/><path d="M400 620 L210 430 L400 240 L590 430 Z" fill="#bd8a51" stroke="#f0d7a3" stroke-width="3"/><path d="M400 620 L400 240" stroke="#e9d4a7" stroke-width="2" stroke-dasharray="5 7"/><circle cx="400" cy="420" r="28" fill="#d3b17c" stroke="#f5e2bb" stroke-width="2"/><path d="M400 610 L400 240" stroke="#fff" stroke-width="2" opacity=".35"/>'+posiciones+rutas+lineas+'<path d="M390 620 L400 610 L410 620 L400 630 Z" fill="#fff"/></svg><p>'+puntos.length+' ubicación(es) registradas</p></div>';
}
function qName(c){return POS[c]?.n||"";}
function renderizar(contenedor, ofensivas, defensivas, roster=[]){
 if(!contenedor)return;
 const o=[],d=[],sinPos=[],rutas=[];
 (ofensivas||[]).forEach((e)=>{
  const propuesta=e.propuesta||e;
  const arr=Array.isArray(propuesta.batazos)?propuesta.batazos:[];
  if(!propuesta.batazo)arr.forEach(b=>o.push({x:b.x,y:b.y,color:b.color||propuesta.colorBatazo||"#79d8ff",codigo:b.codigo||propuesta.codigoBatazo,etiqueta:(propuesta.jugadorNombre||e.jugadorNombre||(roster||[]).find(j=>j.id===(propuesta.jugadorId||e.jugadorId))?.nombre||"Bateador")+" · "+(b.codigo||propuesta.codigoBatazo||"Conexión")}));
  if(propuesta.batazo&&Number.isFinite(Number(propuesta.batazo.x))&&Number.isFinite(Number(propuesta.batazo.y)))o.push({x:propuesta.batazo.x,y:propuesta.batazo.y,color:propuesta.colorBatazo||"#79d8ff",codigo:propuesta.codigoBatazo,etiqueta:(propuesta.jugadorNombre||e.jugadorNombre||(roster||[]).find(j=>j.id===(propuesta.jugadorId||e.jugadorId))?.nombre||"Bateador")+" · Punto marcado"});
  (propuesta.recorridosCorredores||e.recorridosCorredores||[]).forEach(r=>rutas.push(r));
  if(!arr.length&&!propuesta.batazo){
   const destino=pos(propuesta.posicionDestino||propuesta.direccion);
   if(Number.isFinite(Number(propuesta.x))&&Number.isFinite(Number(propuesta.y))&&propuesta.x!==null&&propuesta.y!==null){o.push({x:propuesta.x,y:propuesta.y,color:propuesta.colorBatazo||"#79d8ff",codigo:propuesta.codigoBatazo,etiqueta:propuesta.jugadorNombre||e.jugadorNombre||"Conexión"});}
   else if(destino){const q=POS[destino];o.push({x:q.x,y:q.y,color:propuesta.colorBatazo||"#79d8ff",codigo:propuesta.codigoBatazo,etiqueta:propuesta.jugadorNombre||e.jugadorNombre||"Conexión"});}
  }
 });
 (defensivas||[]).forEach(e=>{
  const propuesta=e.propuesta||e;
  const nombre=propuesta.jugadorNombre||e.jugadorNombre||(roster||[]).find(j=>j.id===(propuesta.jugadorId||e.jugadorId))?.nombre||"Defensor";
  const jugador=(roster||[]).find(j=>String(j.nombre||"").toLowerCase()===String(nombre).toLowerCase());
  const codigo=pos(propuesta.posicionDefensiva||propuesta.posicion||e.posicionDefensiva||e.posicion||jugador?.posicion);
  const ubicacion=propuesta.ubicacionDefensiva||e.ubicacionDefensiva;
  if(ubicacion&&Number.isFinite(Number(ubicacion.x))&&Number.isFinite(Number(ubicacion.y))){d.push({x:ubicacion.x,y:ubicacion.y,color:"#ffc45c",codigo,etiqueta:nombre+" · "+(qName(codigo)||"Lugar de intervención")});}
  else if(Number.isFinite(Number(propuesta.x))&&Number.isFinite(Number(propuesta.y))&&propuesta.x!==null&&propuesta.y!==null){d.push({x:propuesta.x,y:propuesta.y,color:"#ffc45c",codigo,etiqueta:nombre+" · "+(qName(codigo)||"Ubicación registrada")});}
  else if(codigo){const q=POS[codigo];d.push({x:q.x,y:q.y,color:"#ffc45c",codigo,etiqueta:nombre+" · "+q.n});}
  else sinPos.push(nombre);
 });
 contenedor.innerHTML='<div class="tigres-dual-maps"><div>'+campo(o,"OFENSIVA · dirección de las conexiones","ofensiva",rutas)+'</div><div>'+campo(d,"DEFENSA · intervención de los jugadores","defensiva")+'</div></div>'+
  (sinPos.length?'<p class="tigres-map-note">Sin posición defensiva registrada para: '+esc([...new Set(sinPos)].join(", "))+'. No se colocaron puntos inventados.</p>':"")+
  '<p class="tigres-map-note">Los mapas solo dibujan ubicaciones que estén registradas. Los códigos de conexión se conservan para consulta.</p>';
}
root.TigresMapas={renderizar};
})(typeof window!=="undefined"?window:globalThis);
