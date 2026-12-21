"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{execFileSync}=require("node:child_process");
const out="dist";
const adb=(...a)=>execFileSync("adb",a,{encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
const bytes=(...a)=>execFileSync("adb",a,{stdio:["ignore","pipe","pipe"]});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function dump(){adb("shell","uiautomator","dump","--compressed","/sdcard/pitcher-test.xml");return adb("shell","cat","/sdcard/pitcher-test.xml");}
function nodes(xml){return [...xml.matchAll(/<node[^>]*>/g)].map(m=>{const a={};for(const p of m[0].matchAll(/([a-zA-Z0-9_:-]+)="([^"]*)"/g))a[p[1]]=p[2].replace(/&amp;/g,"&").replace(/&quot;/g,'"');return a;});}
function bounds(b){const m=(b||"").match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);return m?m.slice(1).map(Number):null;}
function center(b){const m=bounds(b);return m?[Math.round((m[0]+m[2])/2),Math.round((m[1]+m[3])/2)]:null;}
async function waitFor(re,ms=15000){const end=Date.now()+ms;let xml="";while(Date.now()<end){xml=dump();if(re.test(xml))return xml;await wait(400);}throw Error("No apareció "+re+"; XML="+xml.slice(0,4000));}
async function tap(re){const end=Date.now()+12000;while(Date.now()<end){const xml=dump(),n=nodes(xml).find(x=>re.test(x.text||"")||re.test(x["content-desc"]||""));if(n){const p=center(n.bounds);if(p){adb("shell","input","tap",String(p[0]),String(p[1]));await wait(700);return;}}await wait(300);}throw Error("No se encontró control tocable "+re);}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 let xml=await waitFor(/Seleccionar lanzador de la nómina/);
 fs.writeFileSync(out+"/pitcher-android-antes-seleccion.png",bytes("exec-out","screencap","-p"));
 await tap(/Seleccionar lanzador de la nómina/);
 let reserve=null;
 const end=Date.now()+15000;
 while(Date.now()<end){
   xml=dump();
   reserve=nodes(xml).find(x=>(x.text||"").includes("PITCHER FUERA DE ALINEACIÓN"));
   if(reserve)break;
   const list=nodes(xml).find(x=>x.class==="android.widget.ListView"&&x.scrollable==="true");
   const box=bounds(list?.bounds);
   if(box){
     const x=Math.round((box[0]+box[2])/2);
     const y1=Math.round(box[1]+(box[3]-box[1])*0.75);
     const y2=Math.max(box[1]+30,y1-250);
     adb("shell","input","swipe",String(x),String(y1),String(x),String(y2),"450");
   }
   await wait(450);
 }
 if(!reserve)throw Error("El lanzador de reserva no apareció tras desplazar el selector: "+xml.slice(-2500));
 assert.match(xml,/Titular Tigres 1/,"El selector debe incluir la alineación defensiva de Tigres.");
 const pos=center(reserve.bounds);
 if(!pos)throw Error("La opción de reserva no tiene límites táctiles.");
 adb("shell","input","tap",String(pos[0]),String(pos[1])); await wait(900);
 xml=await waitFor(/SELECCIONADO: PITCHER FUERA DE ALINEACIÓN/);
 assert.match(xml,/SELECCIONADO: PITCHER FUERA DE ALINEACIÓN/);
 fs.writeFileSync(out+"/pitcher-android-seleccionado.png",bytes("exec-out","screencap","-p"));
 // Reproducir outs reales por la interfaz y cruzar la segunda entrada en Android.
 await tap(/^PITCH$/);
 async function recordOut(){
   await tap(/^OUT$/);
   await waitFor(/ia-out-sequence|Ej. 6-4-3/);
   adb("shell","input","tap","500","520");
   adb("shell","input","text","F7");
   await tap(/CONFIRMAR OUT/);
   await wait(450);
 }
 for(let i=0;i<6;i++) await recordOut();
 xml=await waitFor(/2/);
 const secondInning=nodes(xml).some(x=>(x["resource-id"]||"").endsWith("ia-meta-inning")&&x.text==="2");
 const secondHalf=nodes(xml).some(x=>(x["resource-id"]||"").endsWith("ia-meta-half")&&x.text==="ALTA");
 if(!secondInning||!secondHalf)throw Error("La anotación no avanzó de forma visible a la alta de la segunda entrada: "+xml.slice(-2500));
 fs.writeFileSync(out+"/inning-android-segunda-entrada.png",bytes("exec-out","screencap","-p"));
 for(let i=0;i<3;i++) await recordOut();
 xml=dump();
 if(!nodes(xml).some(x=>(x["resource-id"]||"").endsWith("ia-meta-inning")&&x.text==="2")||!nodes(xml).some(x=>(x["resource-id"]||"").endsWith("ia-meta-half")&&x.text==="BAJA"))throw Error("La interfaz se bloqueó o no avanzó a la baja de la segunda entrada: "+xml.slice(-2500));
 fs.writeFileSync(out+"/inning-android-segunda-baja.png",bytes("exec-out","screencap","-p"));
 console.log("OK Android UIAutomator: lanzador fuera de alineación seleccionado y nueve outs registrados hasta la baja de la segunda entrada.");
})().catch(e=>{console.error(e);process.exitCode=1;});
