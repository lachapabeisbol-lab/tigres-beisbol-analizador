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
          local:["P","C","1B","2B","3B","SS","LF","CF","RF"].map((pos,i)=>({jugadorId:"r"+(i+1),nombre:"Rival "+pos,posicion:pos,orden:i+1}))
        },
        varianteAlineacionCanonica:"9_con_L_al_turno"
      };
      window.TigresAnotacionIScoreAnalizador.mount(
        document.querySelector("#app"),game,players,()=>{},()=>true,
        {role:"analizador",storageNamespace:"android-touch-e2e",onFinalize:()=>{window.__partidoEstado="finalizado";return true;}}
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
    await page.locator('[data-action="double"]').tap();
    assert.equal(await page.locator("#ia-second").getAttribute("class").then(x=>x.includes("occupied")),true,"DOUBLE debe colocar al primer bateador en segunda");
    const afterDouble=await page.evaluate(()=>JSON.parse(localStorage.getItem("tigres_iscore_analizador_prueba_v1_android-touch-e2e_android-touch-e2e-001")));
    assert.equal(afterDouble.jugadas[0].accion.pitchCount,1,"La primera comparecencia debe conservar su lanzamiento.");
    assert.equal(afterDouble.pitchCount,0,"El contador de lanzamientos debe reiniciarse para el siguiente bateador.");
    assert.deepEqual(afterDouble.conteo,{b:0,s:0},"El conteo de bolas y strikes debe reiniciarse tras cerrar la comparecencia.");
    assert.equal(await page.locator("#ia-batter").inputValue(),"t2","El segundo bateador debe pasar automáticamente al turno");
    assert.equal((await page.locator("#ia-on-deck").innerText()).trim(),"Misael Tigre","El tercer bateador debe aparecer automáticamente on deck");
    assert.equal(await page.locator("#ia-runner-panel").isVisible(),true,"Las opciones de avance deben mostrarse cuando hay corredores");

    await page.locator('[data-action="triple"]').tap();
    assert.equal(await page.locator("#ia-away").innerText(),"1","El corredor que estaba en segunda debe anotar con el triple");
    assert.equal(await page.locator("#ia-third").getAttribute("class").then(x=>x.includes("occupied")),true,"El bateador del triple debe quedar en tercera");
    assert.equal(await page.locator("#ia-batter").inputValue(),"t3","El tercer bateador debe pasar al turno automáticamente");
    const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem("tigres_iscore_analizador_prueba_v1_android-touch-e2e_android-touch-e2e-001")));
    assert.equal(stored.jugadas[1].ci,1,"El triple debe acreditar una carrera impulsada al bateador");
    assert.deepEqual(stored.jugadas[1].corredoresQueAnotan,["Luis Tigre"],"La carrera debe atribuirse al corredor que estaba en segunda");

    await page.locator("#ia-first").tap();
    await page.locator('[data-tab="PITCH"]').tap();
    await page.locator('[data-action="out"]').tap();
    await page.locator("#ia-out-kind").selectOption("dp");
    await page.locator("#ia-out-sequence").fill("6-4-3");
    await page.locator("#ia-out-confirm").tap();
    const afterOut=await page.evaluate(()=>JSON.parse(localStorage.getItem("tigres_iscore_analizador_prueba_v1_android-touch-e2e_android-touch-e2e-001")));
    assert.equal(afterOut.jugadas[2].resultado,"dp","La secuencia 6-4-3 debe registrarse como doble play");
    assert.deepEqual(afterOut.jugadas[2].intervencionesDefensivas.map(x=>x.rol),["assist","assist","putout"],"6-4-3 debe registrar dos asistencias y un out realizado");
    assert.deepEqual(afterOut.jugadas[2].intervencionesDefensivas.map(x=>x.jugadorId),["r6","r4","r3"],"Cada intervención debe vincularse con la alineación defensiva previa");
    assert.equal(afterOut.outs,2,"El doble play debe sumar dos outs");

    const extra=page.locator('[data-tab="EXTRA"]');
    await extra.tap();
    assert.equal(await extra.getAttribute("aria-pressed"),"true","EXTRA debe quedar seleccionada por toque");
    await page.locator('[data-action="undo"]').tap();
    assert.equal(await page.locator("#ia-away").innerText(),"1","UNDO del doble play debe conservar la carrera anotada en la jugada anterior");
    assert.equal(await page.locator("#ia-first").getAttribute("class").then(x=>x.includes("occupied")),true,"UNDO debe restaurar al corredor en primera");
    const history=await page.locator("#ia-history-list").textContent();
    assert.match(history,/Luis Tigre.*double/i,"UNDO debe conservar el doble anterior");
    assert.match(history,/Carlos Tigre.*triple/i,"UNDO debe conservar el triple anterior");
    assert.doesNotMatch(history,/Misael Tigre.*dp/i,"UNDO debe retirar el doble play del historial");

    // Finalización visible del Analizador: debe persistir el cierre y bloquear acciones.
    await page.locator("#ia-finalize-game").tap();
    assert.equal(await page.locator("#ia-finalize-game").innerText(),"PARTIDO FINALIZADO");
    assert.equal(await page.locator("#ia-finalize-game").isDisabled(),true);
    assert.match(await page.locator("#ia-feedback").textContent(),/PARTIDO FINALIZADO.*Marcador y jugadas guardados/i);
    const finalizedAnalizador=await page.evaluate(()=>JSON.parse(localStorage.getItem("tigres_iscore_analizador_prueba_v1_android-touch-e2e_android-touch-e2e-001")));
    assert.equal(finalizedAnalizador.gameEnded,true,"El Analizador debe guardar gameEnded en su almacenamiento aislado.");
    assert.equal(finalizedAnalizador.jugadas.length,2,"Finalizar no debe borrar las dos jugadas que quedaron tras DESHACER.");
    assert.equal(finalizedAnalizador.marcador.Tigres,1,"Finalizar no debe alterar el marcador.");
    assert.equal(await page.evaluate(()=>window.__partidoEstado),"finalizado","END GAME debe actualizar también el estado general del partido.");

    // Simular cierre y reapertura: el estado interno finalizado debe reconciliar el registro general.
    await page.evaluate(()=>{
      const players=[{id:"t1",nombre:"Luis Tigre"},{id:"t2",nombre:"Carlos Tigre"}];
      const reopened={id:"android-touch-e2e-001",estado:"en_curso",visitanteNombre:"Tigres",alineaciones:{visitante:players.map(x=>({jugadorId:x.id,nombre:x.nombre})),local:[]}};
      window.__reopenedGame=reopened;
      window.TigresAnotacionIScoreAnalizador.mount(document.querySelector("#app"),reopened,players,()=>{},()=>true,{role:"analizador",storageNamespace:"android-touch-e2e",onFinalize:p=>{p.estado="finalizado";return true;}});
    });
    assert.equal(await page.evaluate(()=>window.__reopenedGame.estado),"finalizado","Al reabrir una copia ya cerrada debe sincronizar el registro general.");
    const afterReopen=await page.evaluate(()=>JSON.parse(localStorage.getItem("tigres_iscore_analizador_prueba_v1_android-touch-e2e_android-touch-e2e-001")));
    assert.equal(afterReopen.jugadas.length,2,"La reapertura no debe duplicar jugadas.");
    assert.equal(afterReopen.marcador.Tigres,1,"La reapertura no debe alterar el marcador.");

    // La misma pantalla se monta en rol Narrador y debe finalizar de forma idéntica.
    await page.evaluate(()=>{
      const players=[{id:"n1",nombre:"Narrador Uno"},{id:"n2",nombre:"Narrador Dos"}];
      const game={id:"android-touch-narrador-final",rival:"Halcones",fecha:"2026-12-18",visitanteNombre:"Tigres",alineaciones:{visitante:players.map(x=>({jugadorId:x.id,nombre:x.nombre})),local:[]}};
      window.TigresAnotacionIScoreAnalizador.mount(document.querySelector("#app"),game,players,()=>{},()=>true,{role:"narrador",storageNamespace:"narrador"});
    });
    await page.locator("#ia-finalize-game").tap();
    assert.equal(await page.locator("#ia-finalize-game").innerText(),"PARTIDO FINALIZADO");
    assert.equal(await page.locator("#ia-finalize-game").isDisabled(),true);
    assert.match(await page.locator("#ia-feedback").textContent(),/PARTIDO FINALIZADO.*Marcador y jugadas guardados/i);
    const finalizedNarrador=await page.evaluate(()=>JSON.parse(localStorage.getItem("tigres_iscore_analizador_prueba_v1_narrador_android-touch-narrador-final")));
    assert.equal(finalizedNarrador.gameEnded,true,"El Narrador debe guardar el cierre en su propio namespace.");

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
    console.log("OK ANDROID TOUCH E2E: PITCH → DOUBLE → TRIPLE → ROTACIÓN → ON DECK → RUNNER PANEL → OUT 6-4-3 → EXTRA/UNDO → FINALIZAR ANALIZADOR Y NARRADOR.");
    console.log("LAYOUT:",JSON.stringify(layout));
    await context.close();
  }finally{
    await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
