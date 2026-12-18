const assert=require("node:assert/strict");
const fs=require("node:fs");
const http=require("node:http");
const path=require("node:path");
const {chromium}=require("playwright");

const root=process.cwd();
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"};
const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
  const file=path.resolve(root,"."+pathname);
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404).end("Not found");return;}
    res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream","cache-control":"no-store"});
    res.end(data);
  });
});

(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const address=server.address();
  const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto("http://127.0.0.1:"+address.port+"/tests/fixtures/iscore-interaction.html");
    await page.evaluate(()=>{
      const players=[
        {id:"t1",nombre:"Luis Tigre"},
        {id:"t2",nombre:"Carlos Tigre"},
        {id:"t3",nombre:"Misael Tigre"}
      ];
      const game={
        id:"android-touch-e2e-001",
        rival:"Halcones",
        fecha:"2026-12-18",
        visitanteNombre:"Tigres de Marianao BC",
        alineaciones:{
          visitante:players.map(x=>({jugadorId:x.id,nombre:x.nombre})),
          local:[{jugadorId:"r1",nombre:"Rival Uno"}]
        },
        varianteAlineacionCanonica:"9_con_L_al_turno"
      };
      window.TigresAnotacionIScoreAnalizador.mount(
        document.querySelector("#app"),game,players,()=>{},()=>true,
        {role:"analizador",storageNamespace:"android-touch-e2e"}
      );
    });

    const pitch=page.locator('[data-tab="PITCH"]');
    await pitch.tap();
    assert.equal(await pitch.getAttribute("aria-pressed"),"true","PITCH debe quedar seleccionada por toque");
    await page.locator('[data-action="ball"]').tap();
    assert.equal(await page.locator("#ia-count").innerText(),"1-0","BALL debe actualizar el conteo");
    assert.match(await page.locator("#ia-pitch-count").innerText(),/1 Pitches/,"BALL debe sumar un lanzamiento");

    const hit=page.locator('[data-tab="HIT"]');
    await hit.tap();
    assert.equal(await hit.getAttribute("aria-pressed"),"true","HIT debe quedar seleccionada por toque");
    await page.locator('[data-action="single"]').tap();
    assert.equal(await page.locator("#ia-first").getAttribute("class").then(x=>x.includes("occupied")),true,"SINGLE debe ocupar primera base");
    assert.match(await page.locator("#ia-history-list").textContent(),/Luis Tigre.*single/i,"SINGLE debe aparecer en el historial");
    assert.equal(await page.locator("#ia-count").innerText(),"0-0","Registrar una jugada debe reiniciar el conteo");

    await page.locator("#ia-batter").selectOption("t2");
    await page.locator('[data-action="hr"]').tap();
    assert.equal(await page.locator("#ia-away").innerText(),"2","HR con corredor en primera debe actualizar el marcador visitante a dos carreras");
    assert.equal(await page.locator("#ia-first").getAttribute("class").then(x=>x.includes("occupied")),false,"HR debe vaciar las bases");
    assert.match(await page.locator("#ia-history-list").textContent(),/Carlos Tigre.*hr/i,"HR debe agregarse al historial");

    const extra=page.locator('[data-tab="EXTRA"]');
    await extra.tap();
    assert.equal(await extra.getAttribute("aria-pressed"),"true","EXTRA debe quedar seleccionada por toque");
    await page.locator('[data-action="undo"]').tap();
    assert.equal(await page.locator("#ia-away").innerText(),"0","UNDO debe restaurar el marcador anterior");
    assert.equal(await page.locator("#ia-first").getAttribute("class").then(x=>x.includes("occupied")),true,"UNDO debe restaurar al corredor en primera");
    const history=await page.locator("#ia-history-list").textContent();
    assert.match(history,/Luis Tigre.*single/i,"UNDO debe conservar la jugada anterior");
    assert.doesNotMatch(history,/Carlos Tigre.*hr/i,"UNDO debe retirar la última jugada del historial");

    const layout=await page.evaluate(()=>({
      viewport:window.innerWidth,
      documentWidth:document.documentElement.scrollWidth,
      tabWidths:[...document.querySelectorAll(".ia-tabs button")].map(x=>Math.round(x.getBoundingClientRect().width)),
      actionWidths:[...document.querySelectorAll("#ia-actions button")].map(x=>Math.round(x.getBoundingClientRect().width)),
      touchTargets:[...document.querySelectorAll(".ia-tabs button,#ia-actions button,.ia-bottom-actions button")].map(x=>Math.round(x.getBoundingClientRect().height))
    }));
    assert.ok(layout.documentWidth<=layout.viewport+1,"La pantalla no debe desbordarse horizontalmente en 390 px");
    assert.ok(layout.touchTargets.every(h=>h>=36),"Los controles táctiles deben tener al menos 36 px de alto");
    assert.deepEqual(errors,[],"No deben aparecer errores JavaScript durante la interacción");

    fs.mkdirSync("artifacts",{recursive:true});
    await page.screenshot({path:"artifacts/iscore-android-390x844.png",fullPage:true});
    console.log("OK ANDROID TOUCH E2E: PITCH → HIT → SINGLE → HR → EXTRA/UNDO; marcador, diamante, conteo e historial verificados.");
    console.log("LAYOUT:",JSON.stringify(layout));
    await context.close();
  }finally{
    await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
