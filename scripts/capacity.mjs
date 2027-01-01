// Estimador de un escenario. Solo construye objetos en memoria y publica magnitudes agregadas.
// Para un evento real, comprobar niveles del proyecto, tráfico y duración en la consola de Firebase.
import {strict as assert} from 'node:assert';
import fs from 'node:fs';
const size=obj=>Buffer.byteLength(JSON.stringify(obj),'utf8');
const t=1800000000000;
const stall=(id,position)=>({id,name:'Puesto '+position,description:'Taller de oficios de la costa',
  offer:'Recuerdo de la feria',item:'Estrella',position});
function model(visitors){
 const room={meta:{owner:'o'.repeat(28),born:t},stalls:{CER242:stall('CER242',0),MIE345:stall('MIE345',1)},
   joins:{},activity:{},scores:{},duoPasses:{}};
 for(let i=0;i<visitors;i++){
   const id='sample'+String(i).padStart(22,'0');
   room.joins[id]={name:'Visita '+String(i).padStart(4,'0'),kind:i%6,pet:i%6,outfit:i%4,hat:false,lookCode:12340,sent:t+i};
   room.activity[id]={last:t+i+60000,left:false,items:{CER242:true,MIE345:true}};
   room.scores[id]={plays:1,best:10};room.duoPasses[id]={plays:1,best:160,beams:2,quick:1};
 }
 return {visitors,jsonBytes:size(room),scoreGroupBytes:size(room.scores)+size(room.duoPasses)};
}
function peak(n,arrivalMinutes,phoneMinutes){
 const events=[];
 for(let i=0;i<n;i++){
  const arrival=(arrivalMinutes*60*i)/n;
  events.push([arrival,1],[arrival+phoneMinutes*60,-1]);
 }
 events.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 let current=1,maximum=1;
 for(const [,delta] of events){current+=delta;maximum=Math.max(maximum,current)}
 assert.equal(current,1);
 return {visitors:n,arrivalMinutes,phoneMinutes,stationConnections:1,estimatedPeak:maximum,aboveSparkLimit:maximum>100};
}
const rows=[50,100,500,1000].map(model),queue=[240,60,30,15,5,0].map(d=>peak(500,d,4));
assert.equal(queue[0].estimatedPeak,10);assert.equal(queue.at(-1).estimatedPeak,501);
assert.equal(queue.find(r=>r.arrivalMinutes===15).estimatedPeak,135);
const result={synthetic:true,measuredTraffic:false,
 assumptions:'Un UID ficticio de 28 caracteres y un apodo de 11 por pase. Dos fichas de puesto, dos sellos, una partida individual y un resultado de dupla por pase. Sin mensajes, video, fotos, sesiones por enlace ni metadatos del servicio.',
 limits:'Solo bytes del JSON serializado, sin cabeceras ni sobrecarga de transporte. Llegadas uniformes y cuatro minutos de conexión por teléfono, con una conexión de estación. No estima costos facturados ni demuestra concurrencia.',
 source:'https://firebase.google.com/docs/database/usage/limits',rows,queue};
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/capacity.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({rows,queue}));
