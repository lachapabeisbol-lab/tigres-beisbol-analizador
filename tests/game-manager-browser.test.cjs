const assert=require("node:assert/strict");
const fs=require("node:fs"),http=require("node:http"),path=require("node:path");
const {chromium}=require("playwright");
const root=process.cwd(),mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".png":"image/png"};
const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);const file=path.resolve(root,"."+pathname);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end("Not found: "+pathname);return;}res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream","cache-control":"no-store"});res.end(data);});});
(async()=>{await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const address=server.address();const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});try{
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
await page.goto("http://127.0.0.1:"+address.port+"/tests/fixtures/game-manager-nuevo-juego.html");
let creado=null,iniciado=null,abierto=null;
await page.evaluate(()=>{const equipos=[{id:"tigres-marianao",nombre:"TIGRES DE MARIANAO BC"},{id:"halcones",nombre:"HALCONES"},{id:"la-union",nombre:"La Unión"}];const jugadores=[...Array.from({length:10},(_,i)=>({id:"tg"+(i+1),nombre:"Tigre "+(i+1),equipoId:"tigres-marianao"})),...Array.from({length:10},(_,i)=>({id:"ha"+(i+1),nombre:"Halcon "+(i+1),equipoId:"halcones"})),...Array.from({length:10},(_,i)=>({id:"lu"+(i+1),nombre:"Unionista "+(i+1),equipoId:"la-union"}))];window.__partidos=[];const calendario=[{id:"cal-2026-12-20-1",fecha:"2026-12-20",local:"Tigres",visitante:"La Unión"}];window.TigresGameManager.mount(document.querySelector("#app"),{equipos,jugadores,partidos:window.__partidos,calendario,nuevoId:()=>"gm-e2e-"+(window.__partidos.length+1),crearPartido:p=>{window.__creado=p;window.__partidos.push(p);return true;},eliminarPartido:p=>{const i=window.__partidos.indexOf(p);if(i<0)return false;window.__partidos.splice(i,1);return true;},guardarPartido:()=>true,comenzarPartido:p=>(window.__iniciado=p,true),abrirAnotacion:p=>window.__abierto=p});});
await page.locator("#gm-add").tap();await page.locator("#gm-form-wrap").waitFor({state:"visible"});
assert.equal(await page.locator("#gm-form-wrap h3").innerText(),"Crear partido");
assert.equal(await page.locator("#gm-innings").inputValue(),"7");
assert.equal(await page.locator("#gm-visitor").isVisible(),true);
assert.equal(await page.locator("#gm-local").inputValue(),"","La localía no debe quedar fijada automáticamente en Tigres.");
assert.equal(await page.locator("#gm-visitor-name").isVisible(),false,"El campo de nombre manual debe permanecer oculto mientras se elige un equipo de la lista.");
await page.locator("#gm-visitor").selectOption("__manual__");
assert.equal(await page.locator("#gm-visitor-name").isVisible(),true,"El campo manual debe mostrarse al elegir Otro equipo.");
await page.locator("#gm-visitor").selectOption("");
assert.equal(await page.locator("#gm-visitor-name").isVisible(),false,"El campo manual debe volver a ocultarse al cancelar la opción manual.");
assert.equal(await page.locator("#gm-variant option").count(),4);
assert.equal(await page.locator("#gm-tiebreak").isChecked(),true);
const geometry=await page.evaluate(()=>({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,formWidth:Math.round(document.querySelector("#gm-form-wrap").getBoundingClientRect().width),shellWidth:Math.round(document.querySelector(".gm-shell").getBoundingClientRect().width),leftBrand:document.querySelector(".gm-brand-left").innerText.replace(/\\s+/g," ").trim(),rightBrand:document.querySelector(".gm-brand-right").innerText.trim(),leftBrandVisible:!!document.querySelector(".gm-brand-left").getClientRects().length,rightBrandVisible:!!document.querySelector(".gm-brand-right").getClientRects().length,visitorWidth:Math.round(document.querySelector("#gm-visitor").getBoundingClientRect().width),localWidth:Math.round(document.querySelector("#gm-local").getBoundingClientRect().width)}));
assert.ok(geometry.documentWidth<=geometry.viewport+1,"Game Manager no debe desbordarse horizontalmente en móvil");
assert.ok(geometry.leftBrand.includes("TIGRES DE")&&geometry.leftBrand.includes("MARIANAO BC")&&geometry.leftBrandVisible,"Debe verse TIGRES DE MARIANAO BC en el lado izquierdo.");
assert.ok(geometry.rightBrand.includes("By Ewy.D")&&geometry.rightBrandVisible,"Debe verse By Ewy.D en el lado derecho.");
assert.ok(geometry.visitorWidth<geometry.viewport*.48&&geometry.localWidth<geometry.viewport*.48,"Los selectores deben quedar contenidos en sus columnas.");
const teamLabels=await page.locator(".gm-teams>label>span").evaluateAll(es=>es.map(e=>Math.round(e.getBoundingClientRect().top)));
assert.ok(Math.abs(teamLabels[0]-teamLabels[1])<=2,"Los títulos Visitante y Local deben quedar alineados en la misma fila.");
fs.mkdirSync("artifacts",{recursive:true});await page.screenshot({path:"artifacts/game-manager-nuevo-juego-390x844.png",fullPage:true});
await page.locator("#gm-type").selectOption("pretemporada");await page.locator("#gm-visitor").selectOption("halcones");await page.locator("#gm-local").selectOption("tigres-marianao");await page.locator("#gm-innings").fill("5");await page.locator("#gm-name").fill("Pretemporada móvil Game Manager");await page.locator("#gm-variant").selectOption("10-bd-ba");
await page.locator("#gm-form").evaluate(f=>f.requestSubmit());
await page.locator("#gm-lineup-wrap").waitFor({state:"visible"});
creado=await page.evaluate(()=>window.__creado);
assert.equal(creado.id,"gm-e2e-1");assert.equal(creado.visitanteNombre,"HALCONES");assert.equal(creado.localNombre,"TIGRES DE MARIANAO BC");assert.equal(creado.entradas,5);assert.equal(creado.tipoPartido,"pretemporada");assert.equal(creado.esPrueba,false);assert.equal(creado.incluirEstadisticasEvento,false);assert.equal(creado.desempate,false);assert.equal(creado.varianteAlineacion,"10-bd-ba");assert.equal(creado.configuracionAlineacion.bd,true);assert.equal(creado.configuracionAlineacion.ba,true);
async function completarAlineacion(){
const posiciones=["P","2","3","4","5","6","7","8","BD","BA"];
const side=await page.locator(".gm-lineup-tabs button.active").getAttribute("data-side");for(let i=0;i<10;i++){if(side==="local"){const player=page.locator('[data-player="'+i+'"]');if(await player.count())await player.selectOption("tg"+(i+1));else await page.locator('[data-name="'+i+'"]').fill("Jugador "+(i+1));}await page.locator('[data-pos="'+i+'"]').selectOption(posiciones[i]);}
if(side==="visitante"){assert.ok((await page.locator("#gm-validation-note").innerText()).includes("validada"),"La alineación amistosa del rival debe validarse automáticamente con solo asignar las posiciones de campo.");assert.ok(await page.locator('[data-name]').evaluateAll(xs=>xs.every(x=>!!x.value.trim())),"Las posiciones deben generar identificadores suficientes para guardar la alineación rival sin nombres.");}else{if(!(await page.locator("#gm-validation-note").innerText()).includes("validada"))await page.locator("#gm-validate").tap();assert.ok((await page.locator("#gm-validation-note").innerText()).includes("validada"),"La alineación Tigres debe validarse con jugadores de su nómina.");}
}
await completarAlineacion();await page.screenshot({path:"artifacts/game-manager-alineacion-visitante-390x844.png",fullPage:true});await page.locator('[data-side="local"]').tap();await completarAlineacion();await page.screenshot({path:"artifacts/game-manager-alineacion-local-390x844.png",fullPage:true});
assert.equal(await page.locator("#gm-start").isDisabled(),false,"No debe habilitar el inicio hasta validar ambos equipos.");
await page.locator("#gm-start").tap();
iniciado=await page.evaluate(()=>window.__iniciado);abierto=await page.evaluate(()=>window.__abierto);
assert.equal(iniciado.estado,"en_curso");assert.equal(iniciado.alineacionesValidadas,true);assert.equal(iniciado.participantesTigres.length,10,"La alineación Tigres debe conservar los IDs de su nómina.");assert.ok(abierto&&abierto.id==="gm-e2e-1","Debe abrir el anotador con el partido validado.");
assert.deepEqual(errors,[],"No deben aparecer errores JavaScript");
await page.locator("#gm-add").tap();await page.locator("#gm-type").selectOption("oficial");await page.locator("#gm-calendar-match").selectOption("cal-2026-12-20-1");await page.locator("#gm-tigres-side").selectOption("visitante");await page.locator("#gm-date").fill("2026-12-21");await page.locator("#gm-form").evaluate(f=>f.requestSubmit());
const oficial=await page.evaluate(()=>window.__creado);assert.equal(oficial.tipoPartido,"oficial");assert.equal(oficial.entradas,7);assert.equal(oficial.visitanteId,"tigres-marianao");assert.equal(oficial.localId,"la-union");assert.equal(oficial.calendarioPartidoId,"cal-2026-12-20-1");assert.equal(oficial.fechaCalendarioOriginal,"2026-12-20");assert.equal(oficial.fecha,"2026-12-21");assert.equal(oficial.incluirEstadisticasEvento,true);await page.locator(".gm-rescheduled").waitFor();assert.ok((await page.locator(".gm-rescheduled").innerText()).includes("2026-12-20"),"Debe mostrar la fecha original del calendario al reprogramar.");
await page.locator("#gm-validate").tap();assert.ok(!(await page.locator("#gm-validation-note").innerText()).includes("validada"),"Un oficial no debe validar una alineación escrita manualmente.");
const pos9=["P","2","3","4","5","6","7","8","9"];
async function completarOficial(ids){for(let i=0;i<9;i++){await page.locator('[data-player="'+i+'"]').selectOption(ids[i]);await page.locator('[data-pos="'+i+'"]').selectOption(pos9[i]);}await page.locator("#gm-validate").tap();assert.ok((await page.locator("#gm-validation-note").innerText()).includes("validada"),"La alineación oficial debe validarse con la nómina.");}
await completarOficial(Array.from({length:9},(_,i)=>"tg"+(i+1)));await page.locator('[data-side="local"]').tap();await completarOficial(Array.from({length:9},(_,i)=>"lu"+(i+1)));
await page.locator("#gm-add").tap();await page.locator("#gm-type").selectOption("prueba");await page.locator("#gm-visitor").selectOption("halcones");await page.locator("#gm-local").selectOption("tigres-marianao");await page.locator("#gm-form").evaluate(f=>f.requestSubmit());await page.locator("[data-delete-test]").waitFor();page.once("dialog",d=>d.accept());await page.locator("[data-delete-test]").last().tap();await page.waitForFunction(()=>window.__partidos.every(p=>p.tipoPartido!=="prueba"));
console.log("OK GAME MANAGER BROWSER: pretemporada 3–7 entradas, oficial desde calendario con cambio de localía/fecha y prueba borrable.");
console.log("LAYOUT:",JSON.stringify(geometry));await context.close();
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}})().catch(e=>{console.error(e);process.exitCode=1;});
