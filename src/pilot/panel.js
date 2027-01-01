import {companion} from '../art/sprites.js';
import {configuration,$,write} from '../fuji/status.js';
import {rpc} from '../fuji/chain.js';
import {usableClosure,publicSummary,targets,auditCohort} from './study.js';
import {download} from './cards.js';

const runtimeHash=__BRISA_RUNTIME_HASH__;
const sample=__PILOT_EXAMPLE__;
const inputs=['asked','met','observed','unaided'];
let current=null,follow=null,report=null,busy=false,rev=0;
companion($('bird').getContext('2d'),5,39,31,3,.2);

function notice(el,message,err=false){
  write(el,message);$(el).dataset.error=err?'yes':'no';
}
function observations(){
  const entries=inputs.map(id=>$(id).value);
  if(inputs.some(id=>$(id).validity.badInput)||!entries.every(v=>v===''||/^\d{1,7}$/.test(v)))throw Error('observations');
  if(entries.every(v=>v===''))return null;
  const [asked,met,observed,unassisted]=entries.map(v=>v===''?null:Number(v));
  return {asked,met,observed,unassisted};
}
const pct=n=>n==null?'sin registro':n.toLocaleString('es-CL',{maximumFractionDigits:1})+' %';
function show(){
  for(const id of ['overview','people','followup','output'])$(id).hidden=!current;
  $('closure').disabled=$('example').disabled=$('cards').disabled=busy;
  $('pick').setAttribute('aria-disabled',String(busy||!!current?.trial));
  if(current?.trial)$('cards').disabled=true;
  const n=$('cards').files?.length||0;
  $('audit').disabled=busy||!current||current.trial||n===0||n>100;
  $('save').disabled=true;
  report=null;
  for(const metric of Object.keys(targets)){
    const value=metric==='completedPasses'?current?.totals.completos:metric==='verifiedClaims'?follow?.count:follow?.returned;
    write(metric,value??'—');$(metric+'Bar').value=value??0;
  }
  write('mode',!current?'Sin datos':current.trial?'Ensayo excluido':'Cierre de feria');
  write('window',!current?'El guion indica que falta evidencia. Una simulación no aporta canjes ni regresos.':
    current.trial?'Ensayo excluido de todas las metas del piloto. Los números son de laboratorio.':
    !follow?'Sin seguimiento verificado. Los guiones indican que faltan datos.':
    'Declaraciones de regreso entre los días 1 y 7, hora de Santiago. '+(follow.mature?'Ventana completa.':'Resultados provisionales. Aún quedan días por observar.'));
  if(!current)return;
  const t=current.totals;
  const cells=[['Ingresos',t.pases],['Terminaron',pct(publicSummary(current).completionRate)],
    ['Dos puestos',t.rutas],['Duplas móviles',t.duplasMoviles],['Primer pase en 15 s',t.primerPase15s]];
  $('data').replaceChildren(...cells.map(([label,total])=>{
    const group=document.createElement('div'),term=document.createElement('dt'),item=document.createElement('dd');
    term.textContent=label;item.textContent=total;group.append(term,item);return group;
  }));
  write('interpret',t.habilitadosBrisa+' pases habilitaron a Brisa. '+(follow?
    'Regresos declarados en la muestra voluntaria '+pct(publicSummary(current,null,follow).followUp.signedReturnRate)+
    '. Se omitieron '+follow.duplicates+' duplicados y '+follow.excluded+' vuelos sin coincidencia o fuera de plazo.':
    'Habilitar una mascota y recibirla en Fuji son hitos distintos.'));
  try{
    const obs=observations();
    report=publicSummary(current,obs,follow);
    const lines=[];
    if(obs?.asked!=null)lines.push(obs.asked?obs.met+' de '+obs.asked+' duplas declararon que se conocieron aquí.':'Sin respuestas.');
    if(obs?.observed!=null)lines.push(obs.observed?obs.unassisted+' de '+obs.observed+' duplas hicieron el primer pase sin ayuda en 15 s ('+pct(report.voluntaryObservations.unaidedRate)+').':'Sin duplas observadas.');
    notice('social',lines.join(' ')||'Observaciones opcionales sin registrar.');
    $('save').disabled=busy;
  }catch{
    notice('social','Completa ambas cifras de cada medición o déjalas en blanco. Revisa que los resultados no superen sus totales.',true);
  }
}
function reset(){
  rev++;current=null;follow=null;busy=false;
  for(const id of [...inputs,'closure','cards'])$(id).value='';
  notice('feedback','');notice('count','Hasta 100 archivos de 2 KiB cada uno.');
  show();
}
async function openClosure(file){
  reset();
  const key=rev;busy=true;show();
  try{
    if(file&&file.size>524288)throw Error('size');
    const bytes=file?new Uint8Array(await file.arrayBuffer()):new TextEncoder().encode(JSON.stringify(sample));
    if(rev!==key)return;
    current=usableClosure(bytes);
    if(!file&&!current.trial)throw Error('sample');
    notice('notice',current.trial?'Cierre de ensayo. Puedes revisar las cifras sin aportar resultados a la feria.':
      'Cierre completo. Revisamos el formato y las sumas. La procedencia requiere confirmación del organizador.');
    notice('feedback',current.trial?'En modo ensayo no se aceptan comprobantes.':'Los archivos no salen de esta pestaña.');
  }catch{
    current=null;
    notice('notice','No pudimos usar ese archivo. Elige un cierre completo, vigente y sin campos adicionales. Máximo 512 KiB.',true);
  }finally{if(key===rev){busy=false;show()}}
}
$('example').onclick=()=>openClosure(null);
$('closure').onchange=e=>{if(e.target.files[0])openClosure(e.target.files[0])};
$('clear').onclick=()=>{reset();notice('notice','Panel vacío. Puedes cargar otro cierre.');$('example').focus()};
for(const id of inputs)$(id).oninput=show;
$('cards').onchange=()=>{
  const n=$('cards').files.length;
  follow=null;
  notice('count',n<=100?n+' archivos seleccionados. Vuelve a incluir todos los comprobantes en cada revisión.':'El máximo por piloto es de 100 archivos.',n>100);
  notice('feedback','');show();
};
$('audit').onclick=async()=>{
  if(busy||!current||current.trial)return;
  const key=++rev;
  busy=true;follow=null;show();
  const files=Array.from($('cards').files);
  notice('feedback','Comprobando configuración…');
  try{
    if(!files.length||files.length>100||files.some(file=>file.size>2048))throw Error('input');
    const raw=await Promise.all(files.map(async file=>JSON.parse(await file.text())));
    if(rev!==key)return;
    const {contract}=await configuration();
    if(!contract)throw Error('pending');
    if(rev!==key)return;
    const result=await auditCohort({session:current,raw,contract,runtimeHash,
      read:(...args)=>{if(rev!==key)throw Error('cleared');return rpc(...args)},
      progress:(step,total)=>{if(rev===key)notice('feedback','Revisando '+step+' de '+total+'…')}});
    if(rev!==key)return;
    follow=result;
    notice('feedback','Revisión terminada. El resumen contiene solo cifras agregadas.');
  }catch(e){
    if(rev===key)notice('feedback',e.message==='pending'?'Falta configurar el contrato en Fuji. No contamos canjes ni regresos.':
      'No se pudo comprobar el grupo completo. Revisa la red, los recibos, el horario y la edición del contrato. Se excluyó el lote completo.',true);
  }finally{if(rev===key){$('cards').value='';notice('count','La selección se liberó. Incluye todos los comprobantes si repites la revisión.');busy=false;show()}}
};
$('save').onclick=()=>{
  if(!busy&&report)download(report,'resumen-'+report.type+'-welcome-trip.json');
};
window.addEventListener('pagehide',reset);
reset();
