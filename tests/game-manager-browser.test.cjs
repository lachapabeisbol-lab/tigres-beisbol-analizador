const assert=require("node:assert/strict");
const fs=require("node:fs"),http=require("node:http"),path=require("node:path");
const {chromium}=require("playwright");
const root=process.cwd(),mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".png":"image/png"};
const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);const file=path.resolve(root,"."+pathname);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end("Not found: "+pathname);return;}res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream","cache-control":"no-store"});res.end(data);});});
(async()=>{await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const address=server.address();const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});try{
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
await page.goto("http://127.0.0.1:"+address.port+"/tests/fixtures/game-manager-nuevo-juego.html");
let creado=null,iniciado=null,abierto=null;
await page.evaluate(()=>{const equipos=[{id:"tigres-marianao",nombre:"TIGRES DE MARIANAO BC"},{id:"halcones",nombre:"HALCONES"}];window.TigresGameManager.mount(document.querySelector("#app"),{equipos,jugadores:[],partidos:[],nuevoId:()=>"gm-e2e",crearPartido:p=>(window.__creado=p,true),guardarPartido:()=>true,comenzarPartido:p=>(window.__iniciado=p,true),abrirAnotacion:p=>window.__abierto=p});});
await page.locator("#gm-add").tap();await page.locator("#gm-form-wrap").waitFor({state:"visible"});
assert.equal(await page.locator("#gm-form-wrap h3").innerText(),"Crear partido");
assert.equal(await page.locator("#gm-innings").inputValue(),"7");
assert.equal(await page.locator("#gm-visitor").isVisible(),true);
assert.equal(await page.locator("#gm-local").inputValue(),"tigres-marianao");
assert.equal(await page.locator("#gm-variant option").count(),4);
assert.equal(await page.locator("#gm-tiebreak").isChecked(),true);
const geometry=await page.evaluate(()=>({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,formWidth:Math.round(document.querySelector("#gm-form-wrap").getBoundingClientRect().width),shellWidth:Math.round(document.querySelector(".gm-shell").getBoundingClientRect().width),leftBrand:document.querySelector(".gm-brand-left").innerText.replace(/\\s+/g," ").trim(),rightBrand:document.querySelector(".gm-brand-right").innerText.trim(),leftBrandVisible:!!document.querySelector(".gm-brand-left").getClientRects().length,rightBrandVisible:!!document.querySelector(".gm-brand-right").getClientRects().length,visitorWidth:Math.round(document.querySelector("#gm-visitor").getBoundingClientRect().width),localWidth:Math.round(document.querySelector("#gm-local").getBoundingClientRect().width)}));
assert.ok(geometry.documentWidth<=geometry.viewport+1,"Game Manager no debe desbordarse horizontalmente en móvil");
assert.ok(geometry.leftBrand.includes("TIGRES DE")&&geometry.leftBrand.includes("MARIANAO BC")&&geometry.leftBrandVisible,"Debe verse TIGRES DE MARIANAO BC en el lado izquierdo.");
assert.ok(geometry.rightBrand.includes("By Ewy.D")&&geometry.rightBrandVisible,"Debe verse By Ewy.D en el lado derecho.");
assert.ok(geometry.visitorWidth<geometry.viewport*.48&&geometry.localWidth<geometry.viewport*.48,"Los selectores deben quedar contenidos en sus columnas.");
fs.mkdirSync("artifacts",{recursive:true});await page.screenshot({path:"artifacts/game-manager-nuevo-juego-390x844.png",fullPage:true});
await page.locator("#gm-visitor").selectOption("halcones");await page.locator("#gm-name").fill("Prueba móvil Game Manager");await page.locator("#gm-variant").selectOption("10-bd-ba");
await page.locator("#gm-form").evaluate(f=>f.requestSubmit());
await page.locator("#gm-lineup-wrap").waitFor({state:"visible"});
creado=await page.evaluate(()=>window.__creado);
assert.equal(creado.id,"gm-e2e");assert.equal(creado.visitanteNombre,"HALCONES");assert.equal(creado.localNombre,"TIGRES DE MARIANAO BC");assert.equal(creado.entradas,7);assert.equal(creado.desempate,true);assert.equal(creado.varianteAlineacion,"10-bd-ba");assert.equal(creado.configuracionAlineacion.bd,true);assert.equal(creado.configuracionAlineacion.ba,true);
async function completarAlineacion(){
const posiciones=["P","2","3","4","5","6","7","8","BD","BA"];
for(let i=0;i<10;i++){await page.locator('[data-name="'+i+'"]').fill("Jugador "+(i+1));await page.locator('[data-pos="'+i+'"]').selectOption(posiciones[i]);}
await page.locator("#gm-validate").tap();
assert.ok((await page.locator("#gm-validation-note").innerText()).includes("validada"),"La alineación debe validarse correctamente.");
}
await completarAlineacion();await page.locator('[data-side="local"]').tap();await completarAlineacion();
assert.equal(await page.locator("#gm-start").isDisabled(),false,"No debe habilitar el inicio hasta validar ambos equipos.");
await page.locator("#gm-start").tap();
iniciado=await page.evaluate(()=>window.__iniciado);abierto=await page.evaluate(()=>window.__abierto);
assert.equal(iniciado.estado,"en_curso");assert.equal(iniciado.alineacionesValidadas,true);assert.ok(abierto&&abierto.id==="gm-e2e","Debe abrir el anotador con el partido validado.");
assert.deepEqual(errors,[],"No deben aparecer errores JavaScript");
console.log("OK GAME MANAGER BROWSER: diseño móvil, creación, 7 entradas, equipos, 4 variantes, desempate, dos alineaciones validadas e inicio.");
console.log("LAYOUT:",JSON.stringify(geometry));await context.close();
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}})().catch(e=>{console.error(e);process.exitCode=1;});
