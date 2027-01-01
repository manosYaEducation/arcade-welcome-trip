import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const fields=['pases','jugadoresCaza','partidasCaza','duplas','sellos','rutas','recuperaciones',
  'jugadoresDupla','duplasMoviles','primerPase15s','completos','habilitadosBrisa'];
const keys=(o,expected)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===expected.length&&
  expected.every(key=>Object.hasOwn(o,key));
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000;
const timestamp=s=>typeof s==='string'&&s.length===24&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
const check=(yes,why)=>{if(!yes)throw Error(why)};

// Revisión local del formato. No hay red, claves ni lectura de directorios.
export function checkHistory(bytes){
  check(bytes.byteLength<=512*1024,'El archivo excede el tamaño de una jornada.');
  const fail='Formato de cierre no reconocido. Exporta la bitácora desde la versión 1.3 o 1.4.';
  let doc;
  try{doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{throw Error(fail)}
  check(keys(doc,['version','modo','inicio','fin','parcial','vencida','corte','totales','minutos'])&&doc.version===2,fail);
  check(['feria','ensayo'].includes(doc.modo)&&typeof doc.parcial==='boolean'&&typeof doc.vencida==='boolean',fail);
  check(timestamp(doc.inicio)&&timestamp(doc.corte)&&(doc.fin===null||timestamp(doc.fin)),fail);
  check(doc.inicio<=doc.corte&&(!doc.fin||doc.inicio<=doc.fin&&doc.fin<=doc.corte),'Revisa el orden de las fechas.');
  const totals=doc.totales;
  check(keys(totals,fields)&&Object.values(totals).every(count)&&Array.isArray(doc.minutos)&&doc.minutos.length<=721,fail);
  const sums=Object.fromEntries(fields.map(k=>[k,0]));
  let last=-1;
  for(const row of doc.minutos){
    check(keys(row,['minuto',...fields])&&Object.values(row).every(count),fail);
    check(row.minuto>last&&row.minuto<=720,'Hay minutos duplicados o fuera del rango de la sala.');
    last=row.minuto;
    for(const key of fields)sums[key]+=row[key];
  }
  for(const k of fields)check(sums[k]===totals[k],'Los minutos no suman el total de '+k+'.');
  const t=totals;
  check(t.completos<=t.pases&&t.habilitadosBrisa<=t.completos&&t.jugadoresCaza<=t.completos&&
    t.jugadoresDupla<=t.completos&&t.completos<=t.jugadoresCaza+t.jugadoresDupla&&
    t.jugadoresCaza<=t.partidasCaza&&t.jugadoresDupla<=t.duplasMoviles*2&&
    t.duplasMoviles<=t.duplas&&t.primerPase15s<=t.duplasMoviles&&
    t.rutas<=t.pases&&2*t.rutas<=t.sellos,'Hay totales incompatibles entre sí.');
  const warnings=[];
  if(doc.modo==='ensayo')warnings.push('Ensayo excluido de los resultados del piloto.');
  if(!doc.fin)warnings.push('El archivo es un avance y la sala no tiene cierre.');
  if(doc.parcial||doc.vencida)warnings.push('El cierre es parcial o venció. Revisar antes de usar sus cifras.');
  return {format:'Welcome Trip v2',arithmetic:'ok',mode:doc.modo,closed:!!doc.fin,passes:t.pases,completed:t.completos,
    warnings,sha256:createHash('sha256').update(bytes).digest('hex'),
    scope:'Solo estructura, sumas y huella de este archivo. No comprueba autoría, identidad, canjes en Fuji ni retornos.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [file,expected]=process.argv.slice(2);
    check(!!file,'Uso: node scripts/check-history.mjs archivo.json [huella-anterior]');
    const st=statSync(file);check(st.isFile()&&st.size<=512*1024,'Se requiere un JSON de hasta 512 KiB.');
    const audit=checkHistory(readFileSync(file));
    if(expected)check(audit.sha256===expected.toLowerCase(),'El archivo no coincide con la copia de referencia.');
    console.log(JSON.stringify(audit,null,2));
  }catch(e){console.error(e.code?'No se pudo abrir el archivo.':e.message);process.exitCode=1}
}
