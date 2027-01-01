import {formatEther,keccak256} from 'ethers';
import {account,shortAddress,stamp,verifyOrder,selectFuji,prepareDelivery,quote,submit,confirm,inspect,NETWORK,EXPLORER,requireState} from './chain.js';
import {pending,recheck} from './fair.js';
import {configuration,$,write,feedback,explain} from './status.js';
import {claimCard,download} from '../pilot/cards.js';

const runtimeHash=__BRISA_RUNTIME_HASH__,initHash=__BRISA_INIT_HASH__;
const storage='wt:brisa:receipt:v1',issued='wt:brisa:issuer:v1';
const mode=location.hash.match(/^#([A-Z2-9]{6})(\/qr)?$/);
const room=mode?{code:mode[1],qr:!!mode[2]}:null;
if(mode)history.replaceState(null,'',location.pathname);
let config,operator,work,ticket,busy=false,provider,deployed;
let lastClaim;
function resetClaim(){
  lastClaim=null;$('study').hidden=true;$('studyConsent').checked=false;$('claimCard').disabled=true;
}
$('studyConsent').onchange=()=>$('claimCard').disabled=!lastClaim||!$('studyConsent').checked;
$('claimCard').onclick=()=>{
  if(!lastClaim||!$('studyConsent').checked||busy)return;
  download(lastClaim,'canje-privado-'+Date.now()+'.json');resetClaim();
};
const get=(store,key)=>{try{return JSON.parse(store.getItem(key))}catch{return null}};
function save(store,key,value){try{store.setItem(key,JSON.stringify(value))}catch{}}
function render(){
  $('connect').disabled=busy||!config;
  $('deploy').hidden=!!config?.contract||!operator||!!deployed;
  $('refresh').hidden=!config?.contract||!room||!operator;
  $('sign').disabled=busy||!work||!$('agree').checked;
  $('deploy').disabled=$('refresh').disabled=busy||!!work||!!ticket;
  $('cancel').disabled=busy;$('receipt').disabled=busy;
  $('review').hidden=!work;$('receipt').hidden=!ticket;
  $('connect').hidden=!!operator;
  $('requests').hidden=!config?.contract||!operator||!room;
  write('operator',operator||'');write('walletText',operator?'Billetera conectada en Fuji':'Conectar la billetera de la feria');
  for(const btn of $('list').querySelectorAll('button'))btn.disabled=busy||!!work||!!ticket;
}
async function task(fn){
  if(busy)return;
  busy=true;render();
  try{await fn()}catch(error){feedback(explain(error),'error')}
  finally{busy=false;render()}
}
function showTx(hash){
  $('out').hidden=false;$('tx').href=EXPLORER+'/tx/'+hash;
}
function resetWallet(){
  resetClaim();
  operator=null;work=null;$('agree').checked=false;$('list').replaceChildren();
  feedback('La billetera cambió. Vuelve a conectar en Fuji.');render();
}
async function connect(){
  provider=window.ethereum;
  const operatorAccount=await selectFuji(provider,true);
  if(config.contract){
    const check=await inspect({contract:config.contract,runtimeHash});
    requireState(check.issuer===operatorAccount,'issuer');
  }
  operator=operatorAccount;
  for(const event of ['accountsChanged','chainChanged','disconnect']){
    provider.removeListener?.(event,resetWallet);provider.on?.(event,resetWallet);
  }
  if(config.contract&&room)await refresh();
  else feedback(config.contract?'Abre esta vista desde Administrar en la estación para ver solicitudes.':
    deployed?'Este navegador ya registró una publicación. Configura su dirección en la Preview.':'Cuenta lista. Revisa la publicación antes de firmar.');
}
async function refresh(){
  $('list').replaceChildren();
  feedback('Consultando los pases de la estación…');
  const rows=await pending(room);
  let valid=0;
  for(const {order,uid} of rows){
    try{verifyOrder({order,uid,code:room.code,contract:config.contract})}catch{continue}
    const holder=account(order.holder),row=document.createElement('div'),label=document.createElement('span'),button=document.createElement('button');
    row.className='queue';button.textContent='Revisar entrega';
    label.textContent=shortAddress(holder)+' · vence a las '+new Date(order.expires*1000).toLocaleTimeString('es-CL');
    button.onclick=()=>task(()=>review({uid,order,row}));
    row.append(label,button);$('list').append(row);valid++;
  }
  feedback(valid?valid+' solicitudes vigentes. Antes de firmar se comprobará si el pase ya fue usado.':'No hay solicitudes vigentes.');
}
async function normalize(detail){
  requireState(operator&&await selectFuji(provider)===operator,'changed');
  if(!detail){
    requireState(!config.contract&&!deployed,'duplicate');
    const r=await fetch('/js/BrisaFuji.json',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000)});
    const {bytecode}=await r.json();
    requireState(keccak256(bytecode)===initHash,'bytecode');
    return {tx:{from:operator,chainId:NETWORK,data:bytecode,value:'0x0'},delivery:null};
  }
  const {order,uid}=detail,contract=config.contract;
  await recheck(room,uid,order);
  const params={order,uid,contract,code:room.code,operator,runtimeHash};
  const tx=await prepareDelivery(params),msg=verifyOrder(params);
  requireState(order.expires>=stamp()+20,'expired');
  return {tx,delivery:{holder:msg.titular,contract,pass:msg.pase}};
}
async function review(detail){
  resetClaim();
  feedback('Verificando red, contrato y comisión de prueba…');
  const {tx,delivery}=await normalize(detail);
  const cost=await quote(tx);
  requireState(operator===tx.from,'changed');
  write('action',delivery?'Una Brisa para el pase ganador':'Publicar la edición de Brisa');
  write('details',['Avalanche Fuji · cadena 43113','Firma '+tx.from,delivery?'Entrega a '+delivery.holder:'Nuevo contrato ERC-1155',
    delivery?'Contrato '+delivery.contract:'Código '+initHash,'Comisión estimada '+formatEther(cost.estimate)+' AVAX de prueba'].join('\n'));
  work={detail,tx,delivery};$('agree').checked=false;
  if(!cost.enough){work=null;throw Error('gas')}
  $('review').hidden=false;$('review').scrollIntoView({block:'center'});
  feedback('Revisa los datos de la operación.');
}
async function sign(){
  const current=work;
  requireState(current&&$('agree').checked&&!ticket,'changed');
  const {tx}=await normalize(current.detail);
  requireState(work===current&&$('agree').checked&&JSON.stringify(current.tx)===JSON.stringify(tx),'changed');
  const hash=await submit(provider,tx);
  ticket={operator:tx.from,delivery:current.delivery,hash,trial:room?.qr!==false};
  save(sessionStorage,storage,ticket);
  current.detail?.row.remove();
  work=null;$('agree').checked=false;showTx(hash);write('proof','');
  feedback('Transacción enviada. Esperando el recibo…');
  for(let i=0;i<8;i++){
    if(await checkReceipt())return;
    await new Promise(resolve=>setTimeout(resolve,1800));
  }
  feedback('Sigue pendiente. No vuelvas a firmar. Revisa el recibo en unos segundos.');
}
async function checkReceipt(){
  requireState(ticket,'receipt');
  let proof;
  try{proof=await confirm({...ticket,runtimeHash})}
  catch(e){if(e.message==='reverted'){ticket=null;save(sessionStorage,storage,null)}throw e}
  if(!proof){feedback('El recibo sigue pendiente. Espera y vuelve a comprobar.');return false}
  if(!ticket.delivery){
    deployed=proof.contract;save(localStorage,issued,{address:proof.contract,hash:ticket.hash});
    write('proof','WT_BRISA_FUJI_ADDRESS = '+proof.contract);
    feedback('Contrato publicado en Fuji. Guarda la dirección y configura la Preview.','ok');
  }else{
    write('proof','Saldo confirmado en el bloque '+proof.block.toLocaleString('es-CL')+' · '+shortAddress(ticket.delivery.holder));
    if(operator===ticket.operator&&proof.contract===config.contract){
      lastClaim=claimCard(proof.contract,ticket.hash,ticket.trial!==false);
      $('study').hidden=false;
    }
    feedback('Entrega confirmada. La persona ya puede consultar su saldo desde otro dispositivo.','ok');
  }
  ticket=null;save(sessionStorage,storage,null);return true;
}
$('connect').onclick=()=>task(connect);
$('refresh').onclick=()=>task(refresh);
$('deploy').onclick=()=>task(()=>review(null));
$('agree').onchange=render;
$('sign').onclick=()=>task(sign);
$('cancel').onclick=()=>{work=null;$('agree').checked=false;feedback('Revisión cancelada.');render()};
$('receipt').onclick=()=>task(checkReceipt);
write('domain',location.origin);
write('activeRoom',room?'Sala '+room.code+(room.qr?' · Ensayo':''):'Preparar el piloto');
configuration().then(c=>{
  config=c;
  write('state',(c.appId?'Acceso por correo configurado.':'Falta el App ID público de Privy.')+' '+
    (c.contract?'Contrato configurado. Al conectar se comprobarán su código y su emisor.':'Falta configurar el contrato de Fuji.'));
  $('setup').open=!c.appId||!c.contract;
  const stored=get(localStorage,issued);
  if(!c.contract&&stored?.address&&/^0x[a-f0-9]{64}$/i.test(stored.hash)){
    deployed=account(stored.address);showTx(stored.hash);write('proof','Publicación anterior de este navegador · '+deployed);
  }
  if(c.contract)write('address',c.contract);
  const saved=get(sessionStorage,storage);
  if(/^0x[a-f0-9]{64}$/i.test(saved?.hash)){ticket=saved;showTx(ticket.hash);task(checkReceipt)}
  render();
}).catch(e=>{write('state',explain(e));$('setup').open=true});
