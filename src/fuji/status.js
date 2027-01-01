export const $=id=>document.getElementById(id);
export function write(id,text){$(id).textContent=text}
export async function configuration(){
  const r=await fetch('/api/brisa',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(9600)});
  if(!r.ok)throw Error('setup');
  const v=await r.json();
  if(v?.version!==1||v.chain!==43113||!['appId','clientId','contract'].every(k=>typeof v[k]==='string'))throw Error('setup');
  return v;
}
const messages={
  setup:'No pudimos consultar la configuración del laboratorio. Recarga esta página.',
  network:'La red seleccionada no es Avalanche Fuji. Cambia a Fuji C-Chain, 43113.',
  address:'La dirección de la billetera no es válida o se desconectó.',
  bytecode:'El contrato no coincide con la versión aprobada. No se puede continuar.',
  balance:'El saldo no corresponde a esta edición de Brisa.',
  receipt:'No se pudo validar el recibo de la transacción. Revísalo en el explorador antes de volver a intentar.',
  reverted:'Fuji rechazó la operación. No se realizó la entrega. La comisión de prueba puede haberse gastado. Revisa el recibo antes de volver a firmar.',
  domain:'La red y la edición del contrato no coinciden.',
  issuer:'Solo puede entregar a Brisa la billetera que publicó el contrato.',
  session:'Tu sesión cambió. Vuelve a entrar con tu correo.',
  signature:'La firma no corresponde a este pase o a esta edición.',
  pass:'El pase de la feria no es válido.',
  wallet:'No se encontró una billetera compatible. Revisa que esté conectada y desbloqueada.',
  closed:'Esta sala ya no está activa o no se inició en este navegador. Puedes consultar una entrega ya confirmada.',
  changed:'La cuenta o la solicitud cambió. Actualiza antes de firmar.',
  duplicate:'Este pase o esta cuenta ya recibió a Brisa. Consulta el saldo antes de continuar.',
  expired:'La solicitud venció. Pide una nueva desde el pase mientras la sala siga abierta.',
  gas:'La billetera del organizador necesita AVAX de prueba en Fuji. No envíes fondos reales.',
  unearned:'Necesitas dos encendidos en una partida de la feria o diez luces en Cazaluces. La práctica local no cuenta.',
  invalid:'No se pudo confirmar la operación con los datos recibidos.',
  rpc:'No pudimos consultar Fuji. Revisa la conexión y vuelve a intentar. Tu saldo no se ha modificado por esta consulta.'
};
export function explain(error){
  if(error?.code===4001||/user rejected|user denied/i.test(error?.message||''))return 'Cancelaste la firma. Puedes volver a intentarlo.';
  if(error?.code===4902)return 'Agrega Avalanche Fuji C-Chain (43113) en tu billetera de prueba.';
  if(/permission.denied/i.test(error?.message||''))return messages.closed;
  return messages[error?.message]||'No se pudo completar la operación. Revisa la conexión e inténtalo de nuevo.';
}
export function feedback(text,state=''){
  write('feedback',text);$('feedback').dataset.state=state;
}
