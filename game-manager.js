(function(){
  "use strict";
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const VARIANTES=[
    {id:"9-pitcher",label:"9 jugadores · lanzador batea",total:9,bd:false,ba:false},
    {id:"9-bd",label:"9 jugadores · con BD",total:9,bd:true,ba:false},
    {id:"10-ba",label:"10 jugadores · lanzador + BA",total:10,bd:false,ba:true},
    {id:"10-bd-ba",label:"10 jugadores · BD + BA",total:10,bd:true,ba:true}
  ];
  function mount(root,ctx){
    if(!root||!ctx)return;
    const equipos=Array.isArray(ctx.equipos)?ctx.equipos:[];
    const partidos=Array.isArray(ctx.partidos)?ctx.partidos:[];
    const tigres=equipos.find(e=>/tigres/i.test(e.nombre||""));
    const opciones=equipos.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.nombre)+'</option>').join("");
    root.innerHTML=`
      <section class="gm-shell">
        <header class="gm-head"><div><span class="gm-kicker">TIGRES DE MARIANAO BC</span><h2>Game Manager</h2><p>Gestión de partidos · modo sin conexión</p></div><button type="button" class="gm-add" id="gm-add">＋ Nuevo juego</button></header>
        <nav class="gm-tabs" aria-label="Estado de partidos"><button type="button" class="active" data-filter="todos">Todos</button><button type="button" data-filter="programado">Programados</button><button type="button" data-filter="en_curso">En curso</button><button type="button" data-filter="finalizado">Finalizados</button></nav>
        <div id="gm-list" class="gm-list" aria-live="polite"></div>
        <section id="gm-form-wrap" class="gm-form-wrap" hidden>
          <div class="gm-form-title"><div><span class="gm-kicker">CONFIGURACIÓN PREVIA</span><h3>Crear partido</h3></div><button type="button" class="gm-close" id="gm-close" aria-label="Cerrar">×</button></div>
          <form id="gm-form">
            <div class="gm-teams">
              <label><span>VISITANTE · BATEA PRIMERO</span><select id="gm-visitor" required><option value="">Seleccionar visitante</option>${opciones}<option value="__manual__">Otro equipo (escribir nombre)</option></select><input id="gm-visitor-name" placeholder="Nombre del visitante" hidden></label>
              <div class="gm-vs">VS</div>
              <label><span>LOCAL · FILDEA PRIMERO</span><select id="gm-local" required><option value="">Seleccionar local</option>${opciones}</select></label>
            </div>
            <label class="gm-field">Nombre del juego <input id="gm-name" placeholder="Ej. Jornada 1 · Tigres vs. rival"></label>
            <div class="gm-fields-two">
              <label class="gm-field">Fecha <input id="gm-date" type="date" required></label>
              <label class="gm-field">Entradas <input id="gm-innings" type="number" min="7" max="7" value="7" readonly></label>
            </div>
            <label class="gm-field">Variante de alineación
              <select id="gm-variant" required>${VARIANTES.map(v=>'<option value="'+v.id+'">'+v.label+'</option>').join("")}</select>
            </label>
            <label class="gm-check"><input id="gm-tiebreak" type="checkbox" checked> Aplicar regla de desempate del torneo si termina empatado después de 7 entradas</label>
            <p class="gm-note">Las dos alineaciones se confeccionarán en el siguiente paso. Si no tienes la nómina visitante, podrás identificar sus bateadores por posición defensiva, BD o BA.</p>
            <div class="gm-form-actions"><button type="button" class="gm-secondary" id="gm-cancel">Cancelar</button><button type="submit" class="gm-primary">Guardar y confeccionar alineaciones</button></div>
          </form>
        </section>
      </section>`;
    const formWrap=root.querySelector("#gm-form-wrap"),form=root.querySelector("#gm-form");
    const visitor=root.querySelector("#gm-visitor"),visitorName=root.querySelector("#gm-visitor-name"),local=root.querySelector("#gm-local");
    const date=root.querySelector("#gm-date");date.value=new Date().toISOString().slice(0,10);
    if(tigres)local.value=tigres.id;
    visitor.addEventListener("change",()=>{visitorName.hidden=visitor.value!=="__manual__";visitorName.required=visitor.value==="__manual__";});
    root.querySelector("#gm-add").onclick=()=>{formWrap.hidden=false;formWrap.scrollIntoView({behavior:"smooth",block:"start"});};
    const close=()=>{formWrap.hidden=true;form.reset();date.value=new Date().toISOString().slice(0,10);if(tigres)local.value=tigres.id;visitorName.hidden=true;};
    root.querySelector("#gm-close").onclick=close;root.querySelector("#gm-cancel").onclick=close;
    function render(filter="todos"){
      const list=root.querySelector("#gm-list");
      const filtered=partidos.filter(p=>filter==="todos"||p.estado===filter);
      list.innerHTML=filtered.length?filtered.slice().sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||"")).map(p=>{
        const home=p.localNombre||equipos.find(e=>e.id===p.localId)?.nombre||"Local";
        const away=p.visitanteNombre||p.rival||"Visitante";
        const status=p.estado==="finalizado"?"FINALIZADO":p.estado==="programado"?"PROGRAMADO":"EN CURSO";
        return '<article class="gm-game"><div class="gm-game-top"><span class="gm-status gm-'+esc(p.estado||"en_curso")+'">'+status+'</span><time>'+esc(p.fecha||"Sin fecha")+'</time></div><div class="gm-match"><div><b>'+esc(away)+'</b><small>VISITANTE</small></div><strong>VS</strong><div><b>'+esc(home)+'</b><small>LOCAL</small></div></div><div class="gm-game-bottom"><span>'+(Number(p.entradas)||7)+' entradas · '+esc(p.varianteAlineacion||"Alineación pendiente")+'</span><span class="gm-score">'+(Number(p.carrerasVisitante)||0)+' – '+(Number(p.carrerasLocal)||0)+'</span></div></article>';
      }).join(""):'<div class="gm-empty"><span>⚾</span><b>No hay partidos en esta lista</b><small>Pulsa «Nuevo juego» para configurar el próximo encuentro.</small></div>';
    }
    root.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{root.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("active",x===b));render(b.dataset.filter);});
    form.onsubmit=ev=>{
      ev.preventDefault();
      const vId=visitor.value,lId=local.value;
      if(!vId||!lId||vId===lId){alert("Selecciona dos equipos diferentes.");return;}
      const vTeam=equipos.find(e=>e.id===vId),lTeam=equipos.find(e=>e.id===lId);
      const vName=vId==="__manual__"?visitorName.value.trim():(vTeam?.nombre||"");
      if(!vName){alert("Escribe el nombre del equipo visitante.");return;}
      const variant=VARIANTES.find(x=>x.id===root.querySelector("#gm-variant").value);
      const p={id:ctx.nuevoId(),nombre:root.querySelector("#gm-name").value.trim(),rival:vName,visitanteId:vId==="__manual__"?null:vId,localId:lId,visitanteNombre:vName,localNombre:lTeam?.nombre||"Local",fecha:date.value,entradas:7,estado:"programado",desempate:root.querySelector("#gm-tiebreak").checked,varianteAlineacion:variant.id,configuracionAlineacion:{total:variant.total,bd:variant.bd,ba:variant.ba},alineaciones:{visitante:[],local:[]},participantesTigres:[],carrerasTigres:0,carrerasRival:0,carrerasVisitante:0,carrerasLocal:0,eventos:[],ajustesDT:[]};
      const saved=ctx.crearPartido(p);
      if(saved===false)return;
      partidos.push(p);close();render();root.dispatchEvent(new CustomEvent("tigres:game-created",{detail:{partido:p}}));
    };
    render();
  }
  window.TigresGameManager={mount,variantes:VARIANTES};
})();