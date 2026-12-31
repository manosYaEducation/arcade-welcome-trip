import {createLedger} from './contract.js';
let ledger, serial=Promise.resolve();
const ids=['A','B'];
async function dispatch(action, id, saved) {
  if(action==='init'){
    ledger=await createLedger(__BRISA_BUILD__);
    for(const key of ids)if(Array.isArray(saved)&&saved.includes(key))await ledger.issue(key);
    return {ready:true};
  }
  if(!ledger||!ids.includes(id))throw Error('Sesión no disponible');
  if(action==='read')return ledger.balance(id);
  if(action==='claim')return ledger.issue(id);
  throw Error('Acción desconocida');
}
self.onmessage=({data:{n,action,id,saved}})=>{
  serial=serial.then(()=>dispatch(action,id,saved)).then(
    value=>postMessage({n,value}),
    e=>postMessage({n,error:e?.message==='YaEntregada'?'YaEntregada':'Error de simulación'})
  );
};
