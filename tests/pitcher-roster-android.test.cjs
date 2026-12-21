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
async function tapButtonExact(label){const end=Date.now()+12000;while(Date.now()<end){const xml=dump(),n=nodes(xml).find(x=>x.class==="android.widget.Button"&&x.clickable==="true"&&(x.text||"").trim()===label&&x.enabled==="true");if(n){const p=center(n.bounds);if(!p)throw Error("El botón "+label+" no tiene coordenadas");adb("shell","input","tap",String(p[0]),String(p[1]));await wait(900);return dump();}await wait(300);}throw Error("No se encontró botón Android exacto "+label);}
async function revealText(re,ms=12000){const end=Date.now()+ms;while(Date.now()<end){const xml=dump();if(re.test(xml))return xml;const web=nodes(xml).find(x=>x.class==="android.webkit.WebView"&&x.scrollable==="true");const box=bounds(web?.bounds);if(box){const x=Math.round((box[0]+box[2])/2),y1=Math.round(box[1]+(box[3]-box[1])*0.82),y2=Math.round(box[1]+(box[3]-box[1])*0.28);adb("shell","input","swipe",String(x),String(y1),String(x),String(y2),"500");}await wait(500);}const xml=dump();fs.writeFileSync(out+"/pitcher-android-out-controls.xml",xml);fs.writeFileSync(out+"/pitcher-android-out-controls.png",bytes("exec-out","screencap","-p"));throw Error("El control no quedó visible tras desplazar la pantalla Android: "+xml.slice(-3500));}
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
 // Reproducir outs reales mediante los controles visibles de la pantalla.
 // UIAutomator no expone siempre los resource-id internos del WebView: se usa
 // la etiqueta visible y el EditText real que aparece junto a ella.
 await tap(/^PITCH$/);
 async function recordOut(){
   xml=await tapButtonExact("OUT");
   if(!/Secuencia defensiva/.test(xml)){await wait(500);xml=dump();}
   if(!/Secuencia defensiva/.test(xml)){fs.writeFileSync(out+"/pitcher-android-out-controls.xml",xml);fs.writeFileSync(out+"/pitcher-android-out-controls.png",bytes("exec-out","screencap","-p"));throw Error("El botón Android OUT fue tocado, pero no abrió el formulario «Secuencia defensiva». Jerarquía: "+xml.slice(-3500));}
   const visible=nodes(xml);
   const label=visible.find(x=>(x.text||"").trim()==="Secuencia defensiva");
   const input=visible.find(x=>(x.class==="android.widget.EditText"||x.class==="android.widget.AutoCompleteTextView")&&bounds(x.bounds));
   if(!label||!input){fs.writeFileSync(out+"/pitcher-android-out-controls.xml",xml);fs.writeFileSync(out+"/pitcher-android-out-controls.png",bytes("exec-out","screencap","-p"));throw Error("No apareció el campo editable asociado a «Secuencia defensiva» después de desplazar la pantalla: "+xml.slice(-3500));}
   const field=center(input.bounds);
   adb("shell","input","tap",String(field[0]),String(field[1]));
   adb("shell","input","text","F7");
   await tap(/^CONFIRMAR OUT$/);
   await wait(650);
 }
 // 12 outs completos: primera y segunda entradas; debe quedar activa la alta
 // de la tercera entrada, sin bloqueo del panel de anotación.
 for(let i=0;i<12;i++){
   await recordOut();
   if(i===5){
     xml=dump();
     if(!xml.includes("2")||!xml.includes("ALTA"))throw Error("Tras seis outs no se pudo continuar en la alta de la segunda entrada: "+xml.slice(-3000));
     fs.writeFileSync(out+"/inning-android-segunda-entrada.png",bytes("exec-out","screencap","-p"));
   }
   if(i===8){
     xml=dump();
     if(!xml.includes("BAJA"))throw Error("No se pudo continuar en la baja de la segunda entrada: "+xml.slice(-3000));
     fs.writeFileSync(out+"/inning-android-segunda-baja.png",bytes("exec-out","screencap","-p"));
   }
 }
 xml=dump();
 if(!xml.includes("3")||!xml.includes("ALTA"))throw Error("La anotación no avanzó a la alta de la tercera entrada tras completar la segunda: "+xml.slice(-3000));
 // Comprobar que OUT sigue presente y que la pantalla continúa operativa.
 if(!nodes(xml).some(x=>(x.text||"").trim()==="OUT"))throw Error("La tercera entrada aparece pero el control OUT no está disponible.");
 fs.writeFileSync(out+"/inning-android-tercera-entrada.png",bytes("exec-out","screencap","-p"));
 console.log("OK Android UIAutomator: lanzador fuera de alineación seleccionado y doce outs registrados hasta la alta de la tercera entrada.");
})().catch(e=>{console.error(e);process.exitCode=1;});
