/* Calendario del torneo Wilmer Chadi 2026-2027 */
(function(){
"use strict";
const G={A:["Varona","Carlos P.S","Calle 13","Tigres","Habana Vieja","Santa Fe","La Unión","Guardianes","La Familia","Piratas"],B:["Royals","Guerreros","Titanes","Swing Habana","Juveniles","La Farándula","Tiburones","Indios","Hermandad"]};
const H=["09:00 - 10:20","10:30 - 11:50","12:00 - 13:20","13:30 - 14:50","15:00 - 16:20"];
const J=[
["2026-11-07","A",[["Habana Vieja","Varona"],["Santa Fe","Carlos P.S"],["La Unión","Tigres"],["Guardianes","Piratas"],["La Familia","Calle 13"]],""],
["2026-11-08","B",[["Swing Habana","Tiburones"],["Indios","Juveniles"],["Guerreros","La Farándula"],["Hermandad","Royals"],["Piratas","Habana Vieja"]],"Titanes"],
["2026-11-14","B",[["Guerreros","Hermandad"],["Royals","Tiburones"],["Swing Habana","Indios"],["Titanes","Juveniles"],["Varona","Calle 13"]],"La Farándula"],
["2026-11-15","A",[["Piratas","La Familia"],["Calle 13","Tigres"],["Varona","Carlos P.S"],["Guardianes","Habana Vieja"],["Santa Fe","La Unión"]],""],
["2026-11-21","A",[["Varona","Guardianes"],["Carlos P.S","La Unión"],["Calle 13","Santa Fe"],["Tigres","Piratas"],["Habana Vieja","La Familia"]],""],
["2026-11-22","B",[["Royals","Guerreros"],["Titanes","Swing Habana"],["Juveniles","La Farándula"],["Tiburones","Indios"],["Tigres","Carlos P.S"]],"Hermandad"],
["2026-11-28","B",[["Indios","Titanes"],["Tiburones","Guerreros"],["Swing Habana","La Farándula"],["Hermandad","Juveniles"],["La Familia","Santa Fe"]],"Royals"],
["2026-11-29","Especial",[],""],
["2026-12-05","A",[["La Unión","Calle 13"],["Carlos P.S","Guardianes"],["Habana Vieja","Tigres"],["Santa Fe","Piratas"],["La Familia","Varona"]],""],
["2026-12-06","B",[["Royals","Juveniles"],["Titanes","Tiburones"],["La Farándula","Indios"],["Swing Habana","Hermandad"]],"Guerreros"],
["2026-12-12","B",[["Titanes","La Farándula"],["Indios","Hermandad"],["Juveniles","Guerreros"],["Swing Habana","Royals"]],"Tiburones"],
["2026-12-13","A",[["Santa Fe","Habana Vieja"],["Calle 13","Carlos P.S"],["Varona","Tigres"],["Piratas","La Unión"],["Guardianes","La Familia"]],""],
["2026-12-19","A",[["Guardianes","Tigres"],["Carlos P.S","La Familia"],["Calle 13","Piratas"],["La Unión","Habana Vieja"],["Santa Fe","Varona"]],""],
["2026-12-20","B",[["Tiburones","La Farándula"],["Hermandad","Titanes"],["Indios","Royals"],["Guerreros","Swing Habana"]],"Juveniles"],
["2026-12-26","A",[["Carlos P.S","Piratas"],["Habana Vieja","Calle 13"],["La Unión","Varona"],["Guardianes","Santa Fe"],["La Familia","Tigres"]],""]
];
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function ge(n){return G.A.includes(n)?"A":G.B.includes(n)?"B":"";}
function fd(s){let a=s.split("-");return a[2]+"/"+a[1]+"/"+a[0];}
function init(){
 if(!Array.isArray(datos.calendarioTorneo))datos.calendarioTorneo=[];
 let old=new Map(datos.calendarioTorneo.map(p=>[p.id,p])),out=[];
 J.forEach(([f,g,js,desc])=>{
  if(f==="2026-11-29"){out.push(datos.calendarioTorneo.find(p=>p.fecha===f&&p.tipo==="evento")||{id:"allstars-20261129",fecha:f,grupo:"Especial",tipo:"evento",evento:"Juego de las Estrellas",estado:"especial"});return;}
  js.forEach(([l,v],i)=>{let id=f+"-"+(i+1);out.push(old.get(id)||{id,fecha:f,grupo:g,hora:H[i],local:l,visitante:v,estado:"pendiente",carrerasLocal:null,carrerasVisitante:null});});
  if(desc)out.push({id:"descanso-"+f,fecha:f,grupo:ge(desc),tipo:"descanso",equipo:desc,estado:"descanso"});
 });
 datos.calendarioTorneo=out;
}
function stats(g,n){
 let Gs=0,Ps=0,CA=0,CP=0;
 datos.calendarioTorneo.filter(p=>p.estado==="finalizado"&&p.tipo!=="evento"&&ge(p.local)===g&&ge(p.visitante)===g&&(p.local===n||p.visitante===n)).forEach(p=>{
 let loc=p.local===n,f=Number(loc?p.carrerasLocal:p.carrerasVisitante),c=Number(loc?p.carrerasVisitante:p.carrerasLocal);CA+=f;CP+=c;if(f>c)Gs++;else Ps++;
 });
 let JJ=Gs+Ps;return {n,JJ,G:Gs,P:Ps,AVG:JJ?Gs/JJ:0,CA,CP,DIF:CA-CP};
}
function desemp(n,imp){
 let set=new Set(imp),gd=0,ca=0,cp=0;
 datos.calendarioTorneo.filter(p=>p.estado==="finalizado"&&p.tipo!=="evento"&&set.has(p.local)&&set.has(p.visitante)).forEach(p=>{
 if(p.local!==n&&p.visitante!==n)return;let loc=p.local===n,f=Number(loc?p.carrerasLocal:p.carrerasVisitante),c=Number(loc?p.carrerasVisitante:p.carrerasLocal);ca+=f;cp+=c;if(f>c)gd++;
 });
 let t=stats(ge(n),n);return [gd,ca-cp,ca,t.DIF,t.CA];
}
function ranking(g){
 let a=G[g].map(n=>stats(g,n)).sort((x,y)=>y.G-x.G||y.AVG-x.AVG||x.P-y.P),i=0;
 while(i<a.length){let j=i+1;while(j<a.length&&a[j].G===a[i].G&&Math.abs(a[j].AVG-a[i].AVG)<1e-10&&a[j].P===a[i].P)j++;
 if(j-i>1){let names=a.slice(i,j).map(x=>x.n),keys=names.map(n=>desemp(n,names).join("|")),pending=keys.every(k=>k===keys[0]),block=a.slice(i,j).sort((x,y)=>{let a1=desemp(x.n,names),b1=desemp(y.n,names);for(let k=0;k<a1.length;k++)if(a1[k]!==b1[k])return b1[k]-a1[k];return 0;});block.forEach(x=>x.empatePendiente=pending);a.splice(i,j-i,...block);}i=j;
 }return a;
}
function tabla(g){return "<h3>Grupo "+g+"</h3><div class='tabla-responsive'><table><thead><tr><th>Pos.</th><th>Equipo</th><th>JJ</th><th>G</th><th>AVG</th><th>P</th><th>CA</th><th>CP</th><th>DIF</th></tr></thead><tbody>"+ranking(g).map((x,i)=>"<tr><td>"+(i+1)+(x.empatePendiente?"*":"")+"</td><td>"+esc(x.n)+"</td><td>"+x.JJ+"</td><td>"+x.G+"</td><td>"+x.AVG.toFixed(3).replace(/^0/,"")+"</td><td>"+x.P+"</td><td>"+x.CA+"</td><td>"+x.CP+"</td><td>"+(x.DIF>0?"+":"")+x.DIF+"</td></tr>").join("")+"</tbody></table></div>";}
function mostrarCalendarioTorneo(c){
 init();if(!guardarDatos())return;
 c.innerHTML="<h2>⚾ Calendario del Torneo</h2><p>11.º Torneo «Wilmer Chadi» · 2026-2027</p><div class='acciones-grupo'><button id='calLista'>Calendario y resultados</button><button id='calPos'>Tablas de posiciones</button></div><section id='calPanel'></section>";
 if (window.TigresCatalogoSync) window.TigresCatalogoSync.renderizarPanel(c);
 let panel=c.querySelector("#calPanel");
 function lista(){
 panel.innerHTML="<label>Buscar equipo<input id='calBuscar' type='search' placeholder='Tigres, Piratas...'></label><label>Grupo<select id='calGrupo'><option value=''>Todos</option><option>A</option><option>B</option><option>Especial</option></select></label><label>Fecha<input id='calFecha' type='date'></label><div id='calItems'></div>";
 let items=panel.querySelector("#calItems");
 function filtrar(){let q=panel.querySelector("#calBuscar").value.toLocaleLowerCase("es"),g=panel.querySelector("#calGrupo").value,f=panel.querySelector("#calFecha").value;
 let arr=datos.calendarioTorneo.filter(p=>(!q||((p.local||"")+" "+(p.visitante||"")+" "+(p.evento||"")+" "+(p.equipo||"")).toLocaleLowerCase("es").includes(q))&&(!g||p.grupo===g||(g==="A"&&ge(p.local)==="A"&&ge(p.visitante)==="A")||(g==="B"&&ge(p.local)==="B"&&ge(p.visitante)==="B"))&&(!f||p.fecha===f));
 items.innerHTML=arr.map(p=>p.tipo==="evento"?"<article><b>"+fd(p.fecha)+" · "+esc(p.evento)+"</b><p>Evento especial; no cuenta para las posiciones.</p></article>":p.tipo==="descanso"?"<article><b>"+fd(p.fecha)+" · Descansa: "+esc(p.equipo)+"</b></article>":"<article><b>"+fd(p.fecha)+" · "+esc(p.hora)+"</b><p><b>"+esc(p.local)+"</b> vs <b>"+esc(p.visitante)+"</b></p><p>"+(p.estado==="finalizado"?"Resultado: "+p.carrerasLocal+" - "+p.carrerasVisitante:"Pendiente")+"</p><button data-edit='"+esc(p.id)+"'>"+(p.estado==="finalizado"?"Editar resultado":"Agregar resultado")+"</button></article>").join("")||"<p>Sin encuentros para esos filtros.</p>";
 items.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editar(b.dataset.edit));}
 ["calBuscar","calGrupo","calFecha"].forEach(id=>panel.querySelector("#"+id).addEventListener(id==="calBuscar"?"input":"change",filtrar));filtrar();
 }
 function editar(id){let p=datos.calendarioTorneo.find(x=>x.id===id);if(!p)return;
 panel.innerHTML="<h3>"+fd(p.fecha)+" · "+esc(p.local)+" vs "+esc(p.visitante)+"</h3><form id='calForm'><label>Carreras "+esc(p.local)+"<input id='calA' type='number' min='0' step='1' required value='"+(p.carrerasLocal??"")+"'></label><label>Carreras "+esc(p.visitante)+"<input id='calB' type='number' min='0' step='1' required value='"+(p.carrerasVisitante??"")+"'></label><button>Guardar resultado y actualizar posiciones</button><button type='button' id='calCancel'>Cancelar</button></form>";
 panel.querySelector("#calCancel").onclick=lista;
 panel.querySelector("#calForm").onsubmit=e=>{e.preventDefault();let a=Number(panel.querySelector("#calA").value),b=Number(panel.querySelector("#calB").value);if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0){alert("Introduce carreras enteras no negativas.");return;}if(a===b){alert("El marcador final no puede quedar empatado.");return;}p.carrerasLocal=a;p.carrerasVisitante=b;p.estado="finalizado";p.actualizadoEn=new Date().toISOString();if(guardarDatos()){alert("Resultado guardado. Las posiciones se actualizaron automáticamente.");posiciones();}};
 }
 function posiciones(){panel.innerHTML=tabla("A")+tabla("B")+"<p><small>* = empate que continúa después del artículo IX.1 y requiere juego según IX.2. AVG = G ÷ (G + P). DIF = CA − CP. Los partidos entre grupos diferentes y el Juego de las Estrellas no cuentan para las posiciones.</small></p><p><small>Desempates según artículo IX.1: resultados particulares; diferencia de carreras en esos juegos; carreras anotadas en esos juegos; diferencia de carreras en todos los partidos; carreras anotadas en todos los partidos. Si persiste, artículo IX.2: celebrar un juego.</small></p>";}
 c.querySelector("#calLista").onclick=lista;c.querySelector("#calPos").onclick=posiciones;lista();
}
window.TigresCalendarioPublicacion = function(){
 const old = new Map((datos.calendarioTorneo || []).map(p => [p.id, p]));
 const out = [];
 J.forEach(([f,g,js,desc]) => {
  if (f === "2026-11-29") {
   out.push(old.get("allstars-20261129") || {id:"allstars-20261129",fecha:f,grupo:"Especial",tipo:"evento",evento:"Juego de las Estrellas",estado:"especial"});
   return;
  }
  js.forEach(([local,visitante],i) => {
   const id = f + "-" + (i + 1);
   out.push(old.get(id) || {id,fecha:f,grupo:g,hora:H[i],local,visitante,estado:"pendiente",carrerasLocal:null,carrerasVisitante:null});
  });
  if (desc) {
   const id = "descanso-" + f;
   out.push(old.get(id) || {id,fecha:f,grupo:ge(desc),tipo:"descanso",equipo:desc,estado:"descanso"});
  }
 });
 return out.map(p => ({...p}));
};
window.mostrarCalendarioTorneo=mostrarCalendarioTorneo;
})();