/* Motor de estado del partido de prueba. No escribe en la base estadística. */
(function(root){
"use strict";
const clone=x=>JSON.parse(JSON.stringify(x));
const fresh=(local="Tigres")=>({schema:"tigres-estado-v1",local,inning:1,half:"alta",outs:0,balls:0,strikes:0,bases:{first:null,second:null,third:null},score:{tigres:0,rival:0},linescore:{tigres:{},rival:{}},plays:[],undo:[]});
const team=(s)=>((s.half==="baja")!==(s.local==="Rival"))?"tigres":"rival";
const ensure=(s,t)=>{if(!s.linescore[t])s.linescore[t]={};if(s.linescore[t][s.inning]==null)s.linescore[t][s.inning]=0;};
function score(s,n=1){const t=team(s);s.score[t]+=n;ensure(s,t);s.linescore[t][s.inning]+=n;}
function advance(s,kind,batter){
 const b=s.bases;
 if(kind==="home_run"){for(const k of ["third","second","first"])if(b[k])score(s);score(s);s.bases={first:null,second:null,third:null};return;}
 if(kind==="triple"){if(b.third)score(s);if(b.second)score(s);if(b.first)score(s);s.bases={first:null,second:null,third:batter||"Bateador"};return;}
 if(kind==="double"){if(b.third)score(s);if(b.second)score(s);s.bases={first:null,second:b.first||null,third:batter||"Bateador"};return;}
 if(kind==="single"||kind==="error"){if(b.third)score(s);if(b.second){score(s);b.second=null;}b.third=b.first||null;b.first=batter||"Bateador";return;}
 if(kind==="run_scored"){score(s,1);return;}
 if(kind==="walk"||kind==="intentional_walk"||kind==="hit_by_pitch"){if(b.first){if(b.second){if(b.third)score(s);b.third=b.second;}b.second=b.first;}b.first=batter||"Bateador";return;}
 if(kind==="sacrifice_fly"){if(b.third){score(s);b.third=null;}s.outs=Math.min(3,s.outs+1);return;}
 if(kind==="double_play"){s.outs=Math.min(3,s.outs+2);if(b.first){b.first=null;}else if(b.second){b.second=null;}return;}
 if(kind==="out"||kind==="foul_out"||kind==="strikeout"||kind==="productive_out"||kind==="fielders_choice"||kind==="baserunning_out"){s.outs=Math.min(3,s.outs+1);return;}
 if(kind==="triple_play"){s.outs=Math.min(3,s.outs+3);return;}
}
function apply(state,play){
 const s=clone(state||fresh());if(s.outs>=3)throw new Error("La entrada ya tiene tres outs; cambia de mitad antes de anotar.");
 s.undo.push({before:clone({...s,undo:[]}),label:play.kind||"jugada"});
 const p={id:play.id||("p-"+(Date.now())+"-"+s.plays.length),inning:s.inning,half:s.half,team:team(s),batter:play.batter||"",kind:play.kind||"other",description:play.description||"",runsBefore:s.score.tigres+s.score.rival};
 advance(s,p.kind,p.batter);s.balls=0;s.strikes=0;s.plays.push(p);
 if(s.outs>=3){s.outs=3;s.bases={first:null,second:null,third:null};}
 return s;
}
function nextHalf(state){const s=clone(state);s.undo.push({before:clone({...s,undo:[]}),label:"cambio de mitad"});if(s.half==="alta")s.half="baja";else{s.half="alta";s.inning+=1;}s.outs=0;s.balls=0;s.strikes=0;s.bases={first:null,second:null,third:null};ensure(s,team(s));return s;}
function undo(state){const s=clone(state);const last=s.undo.pop();if(!last)return s;const restored=last.before;restored.undo=s.undo;return restored;}
function setRunner(state,base,name){if(!["first","second","third"].includes(base))throw new Error("Base inválida");const s=clone(state);s.bases[base]=name?String(name):null;return s;}
function setCount(state,balls,strikes){const s=clone(state);s.balls=Math.max(0,Math.min(3,Number(balls)||0));s.strikes=Math.max(0,Math.min(2,Number(strikes)||0));return s;}
root.TigresEstadoPartido={fresh,apply,nextHalf,undo,setRunner,setCount,team};
})(typeof window!=="undefined"?window:globalThis);
