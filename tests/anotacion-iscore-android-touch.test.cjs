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
    const context=await browser.newContext({viewport:{width:390,height:512},deviceScaleFactor:2,isMobile:true,hasTouch:true});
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
    const pitchCountDiag=await page.locator("#ia-pitch-count").evaluate(el=>({rect:el.getBoundingClientRect().toJSON(),display:getComputedStyle(el).display,visibility:getComputedStyle(el).visibility,opacity:getComputedStyle(el).opacity,parent:el.parentElement?.getBoundingClientRect().toJSON(),grandparent:el.parentElement?.parentElement?.getBoundingClientRect().toJSON(),ancestors:(()=>{const a=[];for(let n=el;n&&a.length<7;n=n.parentElement)a.push({tag:n.tagName,className:n.className,display:getComputedStyle(n).display,visibility:getComputedStyle(n).visibility,rect:n.getBoundingClientRect().toJSON()});return a;})()}));
    console.log("PITCH COUNT VISIBILITY:",JSON.stringify(pitchCountDiag));
    assert.equal((await page.locator("#ia-pitch-count").textContent()).trim(),"1 Pitches","BALL debe sumar un lanzamiento en el contador del lanzador");
    assert.equal(await page.locator("#ia-pitch-count").isVisible(),true,"El contador de lanzamientos debe permanecer visible en Android");
    assert.equal(await page.locator(".ia-player-strip").evaluate(el=>el.closest("details.ia-tools")===null),true,"El panel de jugadores debe quedar fuera de las herramientas plegables.");
    assert.equal(await page.locator(".ia-player-strip").isVisible(),true,"El panel de lanzador y bateador debe permanecer visible en Android.");

    const hit=page.locator('[data-tab="HIT"]');
    await hit.tap();
    assert.equal(await hit.getAttribute("aria-pressed"),"true","HIT debe quedar seleccionada por toque");
    // Marcar el punto del batazo y su tipo/fuerza antes de registrar la jugada.
    // Tocar el diamante con coordenadas táctiles reales de viewport, evitando overlays.
    const fieldTap=await page.evaluate(()=>{
      const field=document.querySelector("#ia-field");
      if(!field)return null;
      const r=field.getBoundingClientRect();
      const blocked="button,[data-base],.ia-homeplate,.ia-contact-tools,#ia-runner-panel";
      for(const fy of [.12,.18,.24,.30,.36,.42,.48,.54,.60,.66,.72,.78,.84,.90]){
        for(const fx of [.08,.14,.20,.26,.32,.38,.44,.50,.56,.62,.68,.74,.80,.86,.92]){
          const x=r.left+r.width*fx,y=r.top+r.height*fy,hit=document.elementFromPoint(x,y);
          if(hit&&(hit===field||field.contains(hit))&&!hit.closest(blocked))return{x,y,fx,fy,tag:hit.tagName};
        }
      }
      return null;
    });
    assert.ok(fieldTap,"Debe existir una zona táctil libre dentro del diamante.");
    await page.touchscreen.tap(fieldTap.x,fieldTap.y);
    await page.locator("#ia-contact").selectOption("elevado");
    await page.locator("#ia-hardness").selectOption("dura");
    const selectedPoint=await page.evaluate(()=>JSON.parse(localStorage.getItem("tigres_iscore_analizador_prueba_v1_android-touch-e2e_android-touch-e2e-001")));
    assert.ok(selectedPoint.puntoBatazo&&selectedPoint.puntoBatazo.x>0,"El toque en el terreno debe guardar las coordenadas del batazo.");
    assert.equal(selectedPoint.contactType,"elevado","El tipo de contacto debe persistir antes de registrar.");
    assert.equal(selectedPoint.hardness,"dura","La fuerza debe persistir antes de registrar.");
    fs.mkdirSync("artifacts",{recursive:true});
    await page.screenshot({path:"artifacts/iscore-diamond-contact.png",fullPage:true});
    await page.locator('[data-action="double"]').tap();
    assert.equal(await page.locator("#ia-second").getAttribute("class").then(x=>x.includes("occupied")),true,"DOUBLE debe colocar al primer bateador en segunda");
    const afterDouble=await page.evaluate(()=>JSON.parse(localStorage.getItem("tigres_iscore_analizador_prueba_v1_android-touch-e2e_android-touch-e2e-001")));
    assert.equal(afterDouble.jugadas[0].accion.pitchCount,1,"La primera comparecencia debe conservar su lanzamiento.");
    assert.ok(afterDouble.jugadas[0].puntoBatazo&&afterDouble.jugadas[0].puntoBatazo.x>0,"La jugada debe conservar el punto exacto del batazo.");
    assert.equal(afterDouble.jugadas[0].accion.contactType,"elevado","La jugada debe conservar el tipo de contacto.");
    assert.equal(afterDouble.jugadas[0].accion.hardness,"dura","La jugada debe conservar la fuerza del batazo.");
    assert.equal(afterDouble.jugadas[0].eventoCanonico.contacto.tipo,"elevado","El evento canónico debe conservar el tipo de contacto.");
    assert.equal(afterDouble.jugadas[0].eventoCanonico.contacto.calidad,"fuerte","El evento canónico normaliza la fuerza dura como fuerte.");
    assert.ok(afterDouble.jugadas[0].eventoCanonico.contacto.punto,"El evento canónico debe conservar el punto del batazo.");
    assert.equal(afterDouble.puntoBatazo,null,"El nuevo turno debe empezar sin heredar el punto anterior.");
    assert.equal(afterDouble.contactType,"linea","El nuevo turno debe restablecer el contacto.");
    assert.equal(afterDouble.hardness,"","El nuevo turno debe restablecer la fuerza.");
    assert.equal(await page.locator("#ia-contact").inputValue(),"linea","El selector de contacto debe volver al valor inicial.");
    assert.equal(await page.locator("#ia-hardness").inputValue(),"","El selector de fuerza debe quedar limpio.");
    assert.equal(await page.locator("#ia-dot").getAttribute("cx"),"160","El marcador visual debe volver al centro inicial tras guardar la jugada.");
    assert.equal(await page.locator("#ia-dot").getAttribute("cy"),"105","El marcador visual debe volver al centro inicial tras guardar la jugada.");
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

    // Volver al inicio antes de medir la primera vista, tras las interacciones de prueba.
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForTimeout(100);
    const layout=await page.evaluate(()=>({
      viewport:window.innerWidth,
      documentWidth:document.documentElement.scrollWidth,
      tabWidths:[...document.querySelectorAll(".ia-tabs button")].map(x=>Math.round(x.getBoundingClientRect().width)),
      actionWidths:[...document.querySelectorAll("#ia-actions button")].map(x=>Math.round(x.getBoundingClientRect().width)),
      touchTargets:[...document.querySelectorAll(".ia-tabs button,#ia-actions button,.ia-bottom-actions button")].map(x=>Math.round(x.getBoundingClientRect().height))
    }));
    const visual=await page.evaluate(()=>{
      const rect=s=>{const r=document.querySelector(s)?.getBoundingClientRect();return r?{x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height),bottom:Math.round(r.bottom)}:null;};
      return {diamond:rect(".ia-diamond"),contact:rect(".ia-contact-tools"),tabs:rect(".ia-tabs"),actions:rect("#ia-actions"),brand:rect(".ia-brandbar"),board:rect(".ia-scoreboard")};
    });
    console.log("ANDROID VISUAL LAYOUT BEFORE ASSERT:",JSON.stringify(visual));
    assert.ok(visual.diamond&&visual.diamond.width>=210&&visual.diamond.width<=340,`En Android el terreno debe conservar un tamaño compacto y cuadrado; medido=${JSON.stringify(visual.diamond)} viewport=${layout.viewport}.`);
    assert.ok(visual.contact&&visual.contact.x>=visual.diamond.x+visual.diamond.width*.48,"El panel Contacto/Fuerza debe quedar anclado en la mitad derecha del diamante.");
    assert.ok(visual.contact.width<=140,"El recuadro Contacto/Fuerza debe ser compacto en Android.");
    assert.ok(visual.contact.y<=visual.diamond.y+30&&visual.contact.bottom<visual.diamond.y+visual.diamond.height*.48,"El panel Contacto/Fuerza debe quedar en la franja superior derecha y despejar homeplate.");
    const baseRects=await page.locator(".ia-diamond>[data-base]").evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom};}));
    assert.ok(baseRects.every(b=>b.right<=visual.contact.x||b.x>=visual.contact.x+visual.contact.width||b.bottom<=visual.contact.y||b.y>=visual.contact.bottom),"El panel Contacto/Fuerza no debe cubrir visualmente ninguna base.");
    assert.ok(visual.contact.bottom<=visual.tabs.y+1,"El panel de ubicación debe quedar antes de las pestañas PITCH/HIT/EXTRA.");
    assert.ok(visual.tabs.y>=visual.diamond.bottom-2,"Las pestañas PITCH/HIT/EXTRA deben quedar debajo del terreno.");
    assert.ok(visual.actions.y>=visual.tabs.bottom-2,"Los botones de anotación deben quedar debajo de las pestañas.");
    assert.ok(visual.brand&&visual.brand.height<=60,"La cabecera debe mantenerse compacta en la primera vista Android.");
    assert.ok(visual.board&&visual.board.height<=82,"La pizarra debe dejar espacio útil al terreno.");
    assert.ok(visual.tabs.bottom<=512,"Las pestañas PITCH/HIT/EXTRA deben quedar visibles sin desplazamiento en la primera pantalla Android.");
    console.log("ANDROID VISUAL LAYOUT:",JSON.stringify(visual));
    assert.ok(layout.tabWidths.length===3&&layout.tabWidths.every(w=>w>=90),"PITCH, HIT y EXTRA deben ocupar tres espacios táctiles visibles y completos.");
    assert.ok(layout.touchTargets.slice(0,3).every(h=>h>=44),"Las pestañas PITCH, HIT y EXTRA deben conservar altura táctil suficiente.");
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
