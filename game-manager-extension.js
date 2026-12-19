(function(){
"use strict";
const api=window.TigresGameManager;
if(!api||typeof api.mount!=="function")return;
const originalMount=api.mount;
function norm(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
function mount(root,ctx){
  const teams=Array.isArray(ctx.equipos)?ctx.equipos:[];
  const players=Array.isArray(ctx.jugadores)?ctx.jugadores:[];
  const calendar=Array.isArray(ctx.calendario)?ctx.calendario:(window.TigresCalendarioTorneo?.getPartidos?.()||[]);
  const tigres=teams.find(t=>/tigres/i.test(t.nombre||""));
  let gameType="prueba",calendarId="",calendarOriginalDate="",activeGame=null;
  const fixtures=calendar.filter(p=>p&&p.local&&p.visitante&&/tigres/i.test(p.local+" "+p.visitante));
  const aliasGroups=[["carlos p s","carlos por siempre"],["santa fe","santa felicia"],["hermandad","la hermandad"],["varona","atleticos"]];
  function canonical(name){const n=norm(name);const group=aliasGroups.find(g=>g.includes(n));return group?group[0]:n;}
  function teamFor(name){const n=norm(name);if(n.includes("tigres"))return tigres||null;const key=canonical(n);return teams.find(t=>canonical(t.nombre)===key)||null;}
  function setOfficialTeams(updateDate=true){
    const fixture=fixtures.find(p=>p.id===calendarId);if(!fixture)return false;
    const side=root.querySelector("#gm-tigres-side").value;
    const tigresName=tigres?.nombre||"TIGRES DE MARIANAO BC";
    const opponent=/tigres/i.test(fixture.local)?fixture.visitante:fixture.local;
    const visitorName=side==="visitante"?tigresName:opponent;
    const localName=side==="local"?tigresName:opponent;
    const visitorTeam=teamFor(visitorName),localTeam=teamFor(localName);
    if(!visitorTeam||!localTeam||!players.some(p=>p.equipoId===visitorTeam.id)||!players.some(p=>p.equipoId===localTeam.id))return false;
    root.querySelector("#gm-visitor").value=visitorTeam.id;
    root.querySelector("#gm-local").value=localTeam.id;
    if(updateDate)root.querySelector("#gm-date").value=fixture.fecha||root.querySelector("#gm-date").value;
    return true;
  }
  const wrapped={
    ...ctx,
    crearPartido:function(p){
      p.tipoPartido=gameType;
      p.esPrueba=gameType==="prueba";
      p.incluirEstadisticasEvento=gameType==="oficial";
      p.entradas=gameType==="oficial"?7:Number(root.querySelector("#gm-innings").value);
      p.desempate=gameType==="oficial"&&!!p.desempate;
      p.calendarioPartidoId=gameType==="oficial"?calendarId:null;
      p.fechaCalendarioOriginal=gameType==="oficial"?calendarOriginalDate:null;
      p.rival=/tigres/i.test(p.visitanteNombre||"")?p.localNombre:p.visitanteNombre;
      if(gameType==="oficial"&&ctx.partidos.some(x=>x.tipoPartido==="oficial"&&x.calendarioPartidoId===calendarId&&x.estado!=="cancelado")){
        alert("Este encuentro del calendario ya tiene un partido oficial registrado.");return false;
      }
      const result=ctx.crearPartido?ctx.crearPartido(p):true;
      if(result!==false)activeGame=p;
      return result;
    }
  };
  originalMount(root,wrapped);
  const form=root.querySelector("#gm-form");
  const teamsPanel=root.querySelector(".gm-teams");
  const typeLabel=document.createElement("label");
  typeLabel.className="gm-field";
  typeLabel.innerHTML='Tipo de partido<select id="gm-type"><option value="prueba">Prueba · se puede borrar</option><option value="amistoso">Amistoso</option><option value="pretemporada">Amistoso de pretemporada</option><option value="oficial">Oficial · calendario del torneo</option></select>';
  const calendarPanel=document.createElement("div");
  calendarPanel.id="gm-calendar-fields";
  calendarPanel.hidden=true;
  calendarPanel.innerHTML='<label class="gm-field">Encuentro del calendario<select id="gm-calendar-match"><option value="">Seleccionar encuentro oficial</option>'+fixtures.map(p=>'<option value="'+String(p.id).replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'">'+String(p.fecha||"").replace(/&/g,"&amp;")+' · '+String(p.local).replace(/&/g,"&amp;")+' vs '+String(p.visitante).replace(/&/g,"&amp;")+'</option>').join("")+'</select></label><label class="gm-field">Tigres juega como<select id="gm-tigres-side"><option value="local">Local</option><option value="visitante">Visitante</option></select></label><p class="gm-note">Los equipos se cargan desde el calendario. Puedes cambiar la localía y ajustar la fecha real sin modificar el calendario original.</p>';
  form.insertBefore(calendarPanel,teamsPanel);
  form.insertBefore(typeLabel,calendarPanel);
  const localSelect=root.querySelector("#gm-local");
  const visitorSelect=root.querySelector("#gm-visitor");
  const date=root.querySelector("#gm-date"),innings=root.querySelector("#gm-innings");
  innings.removeAttribute("readonly");innings.min="3";innings.max="7";innings.value="7";
  localSelect.value="";visitorSelect.value="";
  const typeSelect=root.querySelector("#gm-type"),calendarSelect=root.querySelector("#gm-calendar-match"),sideSelect=root.querySelector("#gm-tigres-side");
  function updateType(){
    gameType=typeSelect.value;
    const official=gameType==="oficial";
    calendarPanel.hidden=!official;teamsPanel.hidden=official;
    innings.disabled=official;innings.readOnly=official;innings.min=official?"7":"3";innings.max="7";
    if(official){innings.value="7";if(calendarId)setOfficialTeams();}
  }
  typeSelect.addEventListener("change",()=>{
    gameType=typeSelect.value;
    calendarPanel.hidden=gameType!=="oficial";teamsPanel.hidden=gameType==="oficial";
    innings.disabled=gameType==="oficial";innings.readOnly=gameType==="oficial";innings.min=gameType==="oficial"?"7":"3";
    if(gameType==="oficial"){innings.value="7";if(calendarId)setOfficialTeams();}
  });
  calendarSelect.addEventListener("change",()=>{
    calendarId=calendarSelect.value;
    const fixture=fixtures.find(p=>p.id===calendarId);
    calendarOriginalDate=fixture?.fecha||"";
    if(fixture){
      sideSelect.value=/tigres/i.test(fixture.local)?"local":"visitante";
      date.value=fixture.fecha||date.value;
      if(!setOfficialTeams())alert("No se encontró en Equipos la nómina de uno de los equipos de este encuentro. Revisa el registro de equipos.");
    }
  });
  sideSelect.addEventListener("change",()=>{
    if(!setOfficialTeams())alert("No se encontró la nómina de uno de los equipos del calendario.");
  });
  const clearSides=()=>{gameType=typeSelect.value;calendarId="";calendarOriginalDate="";visitorSelect.value="";localSelect.value="";calendarSelect.value="";updateType();};
  root.querySelector("#gm-close").addEventListener("click",()=>setTimeout(clearSides,0));
  root.querySelector("#gm-cancel").addEventListener("click",()=>setTimeout(clearSides,0));
  root.querySelector("#gm-add").addEventListener("click",()=>setTimeout(()=>{gameType=typeSelect.value;calendarId="";calendarOriginalDate="";calendarSelect.value="";visitorSelect.value="";localSelect.value="";updateType();},0));
  form.addEventListener("submit",e=>{
    if(typeSelect.value==="oficial"){
      if(!calendarId||!calendarSelect.value||!setOfficialTeams(false)){
        e.preventDefault();e.stopImmediatePropagation();alert("Selecciona un encuentro oficial del calendario y comprueba que ambos equipos estén registrados.");return;
      }
      calendarOriginalDate=fixtures.find(p=>p.id===calendarId)?.fecha||"";
    }else{
      const n=Number(innings.value);
      if(!Number.isInteger(n)||n<3||n>7){e.preventDefault();e.stopImmediatePropagation();alert("Los partidos de prueba, amistosos y pretemporada deben tener entre 3 y 7 entradas.");}
    }
  },true);
  let lastLineupGameId=null;
  const lineupObserver=new MutationObserver(()=>{if(!activeGame||lastLineupGameId===activeGame.id)return;const wrap=root.querySelector("#gm-lineup-wrap");const button=wrap?.querySelector("[data-side=\"visitante\"]");if(wrap&&!wrap.hidden&&button){lastLineupGameId=activeGame.id;button.click();}});
  lineupObserver.observe(root,{childList:true,subtree:true});
  root.addEventListener("click",e=>{const open=e.target?.closest?.("[data-lineup]");if(open){activeGame=ctx.partidos.find(p=>p.id===open.dataset.lineup)||activeGame;setTimeout(()=>root.querySelector("#gm-lineup-wrap [data-side=\"visitante\"]")?.click(),0);}});
  root.addEventListener("click",e=>{
    if(e.target?.id==="gm-validate"&&activeGame?.tipoPartido==="oficial"){
      const side=root.querySelector(".gm-lineup-tabs button.active")?.dataset.side||"visitante";
      const infoName=side==="visitante"?activeGame.visitanteNombre:activeGame.localNombre;
      const team=teamFor(infoName);
      const expected=activeGame.configuracionAlineacion?.total||9;
      const selectors=[...root.querySelectorAll("[data-player]")];
      if(!team||!players.some(p=>p.equipoId===team.id)||selectors.length!==expected||selectors.some(s=>!s.value||s.value==="__manual__")){
        e.preventDefault();e.stopImmediatePropagation();alert("En un partido oficial debes seleccionar cada jugador desde la nómina del equipo.");return;
      }
    }
  },true);
  root.addEventListener("change",e=>{
    if(!e.target?.matches?.("[data-pos]")||!activeGame||!["amistoso","pretemporada"].includes(activeGame.tipoPartido))return;
    const side=root.querySelector(".gm-lineup-tabs button.active")?.dataset.side||"visitante";
    const teamName=side==="visitante"?activeGame.visitanteNombre:activeGame.localNombre;
    const isTigres=/tigres/i.test(teamName||"");
    if(isTigres)return;
    const total=activeGame.configuracionAlineacion?.total||9;
    const rows=[...root.querySelectorAll("[data-pos]")];
    if(rows.length!==total||rows.some(x=>!x.value)||new Set(rows.map(x=>x.value)).size!==total)return;
    rows.forEach((select,i)=>{
      const input=root.querySelector('[data-name="'+i+'"]');
      if(input&&!input.hidden)input.value="Posición "+select.value;
    });
    const validate=root.querySelector("#gm-validate");
    if(validate&&!validate.disabled)validate.click();
  });
  const list=root.querySelector("#gm-list");
  function addDeleteButtons(){
    list.querySelectorAll("[data-lineup]").forEach(open=>{
      const p=ctx.partidos.find(x=>x.id===open.dataset.lineup);
      const card=open.closest(".gm-game");
      if(!p||!card)return;
      if(p.tipoPartido==="oficial"&&p.fechaCalendarioOriginal&&p.fecha!==p.fechaCalendarioOriginal&&!card.querySelector(".gm-rescheduled")){
        const note=document.createElement("small");note.className="gm-rescheduled";note.textContent="Reprogramado desde "+p.fechaCalendarioOriginal;card.appendChild(note);
      }
      if(p.esPrueba===true&&!card.querySelector("[data-delete-test]")){
        const button=document.createElement("button");button.type="button";button.className="gm-delete-test";button.dataset.deleteTest=p.id;button.textContent="Borrar partido de prueba";card.appendChild(button);
      }
    });
  }
  const observer=new MutationObserver(addDeleteButtons);
  observer.observe(list,{childList:true,subtree:true});addDeleteButtons();
  list.addEventListener("click",e=>{
    const button=e.target?.closest?.("[data-delete-test]");if(!button)return;
    const p=ctx.partidos.find(x=>x.id===button.dataset.deleteTest);
    if(!p||p.esPrueba!==true)return;
    if(!confirm("¿Borrar este partido de prueba y sus jugadas? Los amistosos, pretemporada y oficiales no se pueden borrar desde esta opción."))return;
    if(ctx.eliminarPartido?.(p)===false){alert("No se pudo borrar el partido de prueba.");return;}
    const active=root.querySelector("[data-filter].active");if(active)active.click();
  });
  updateType();
}
api.mount=mount;
})();