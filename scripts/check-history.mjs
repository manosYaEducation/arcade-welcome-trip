import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

import {parseClosure} from '../src/pilot/closure.js';
const check=(yes,why)=>{if(!yes)throw Error(why)};
export function checkHistory(bytes){
  const {doc,warnings}=parseClosure(bytes),t=doc.totales;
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
