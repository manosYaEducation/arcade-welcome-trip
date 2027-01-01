import {companion} from '../art/sprites.js';
import {flightScene} from '../art/scenes.js';
import {freshFlight} from '../flight/game.js';
import {runGame} from '../app/play.js';
import {eligible,requestGift,visit} from './fair.js';
import {EXPLORER,inspect,signOrder,shortAddress,selectFuji,stamp} from './chain.js';
import {$,write,configuration,feedback,explain} from './status.js';
import {blockAt,flightCard,download} from '../pilot/cards.js';

const canvas=$('board'),ctx=canvas.getContext('2d'),flight=freshFlight();
const avatar={kind:1,name:'Pü',outfit:0,pet:-1,hat:false,lookCode:0,trail:false};
const room=visit(),motion=matchMedia('(prefers-reduced-motion: reduce)');
let config,session=null,owned=false,busy=false,run=null,frame=0,previous=0,seq=0,watch=0,detacher;
const runtimeHash=__BRISA_RUNTIME_HASH__;
let receiptReady=null,studySeq=0,lastBlock=null;
function studyNotice(text){
  $('studyStatus').hidden=!text;write('studyStatus',text);
}
function discard(){
  studySeq++;receiptReady=null;$('flightProof').hidden=true;$('optIn').checked=false;
  $('share').disabled=false;studyNotice('');
}
companion($('bird').getContext('2d'),5,39,31,3,.2);
function paint(ms=0){
  if(run||document.hidden)return;
  if(!ms||ms-previous>=60){flightScene(ctx,flight,avatar,owned?5:2,ms/1000,true);previous=ms}
  if(!motion.matches)frame=requestAnimationFrame(paint);
}
function render(){
  $('profile').hidden=!session;
  $('claimBox').hidden=!(room&&session&&config?.contract&&!owned);
  $('claim').disabled=busy||!$('consent').checked;
  $('refresh').disabled=busy||!config?.contract;
  $('disconnect').hidden=session?.method!=='external';
  $('play').hidden=!!run;$('play').disabled=busy;
  $('pads').hidden=!run;document.body.classList.toggle('playing',!!run);
  $('external').hidden=!config?.contract||!!session||!$('privy').hidden;
  $('study').hidden=!owned||!!run||!!receiptReady;
  $('optIn').disabled=busy;
  $('share').disabled=busy||!receiptReady;
  write('name',owned?'Pü + Brisa':'Pü + Rotor');
  write('play',owned?'Jugar con Brisa':'Jugar con Rotor');
  write('heading',owned?'¡Brisa volvió contigo!':room?'Llévate a Brisa':'Vuelve a volar con Brisa');
  write('intro',owned?'Tu mascota está en Avalanche Fuji. Atrapa una conchita y atraviesa el aro dorado para encender cada uno de los tres faros.':
    room?'Confirma tu pase en este celular antes de salir de la feria. Después podrás jugar en otro equipo.':
    'Usa el mismo correo que en la feria. Si recibiste a Brisa en Avalanche Fuji, puedes jugar aquí aunque la sala ya esté cerrada.');
  cancelAnimationFrame(frame);paint();
}
function end(message){
  run?.();run=null;write('result',message);render();
}
function stopWatch(){clearTimeout(watch);watch=0}
function clear(){
  discard();lastBlock=null;
  ++seq;stopWatch();detacher?.();detacher=null;session=null;busy=false;owned=false;
  $('consent').checked=false;write('block','');write('holder','');$('holder').removeAttribute('title');write('method','');
  $('enter').hidden=!config?.appId||!$('privy').hidden;
  feedback('');end('Vuela con las flechas o los botones.');
}
function connect(data){
  clear();session=data;
  write('method',data.method==='privy'?'Privy':'Billetera externa');
  write('holder',shortAddress(data.holder));$('holder').title=data.holder;
  $('enter').hidden=true;
  if(data.method==='external'){
    const provider=window.ethereum;
    const changed=()=>{clear();feedback('La billetera cambió. Vuelve a conectar para consultar el saldo.')};
    provider.on?.('accountsChanged',changed);provider.on?.('chainChanged',changed);provider.on?.('disconnect',changed);
    detacher=()=>{for(const event of ['accountsChanged','chainChanged','disconnect'])provider.removeListener?.(event,changed)};
  }
  render();
  if(config?.contract)refresh();
  else feedback('Cuenta lista. Aún falta activar el contrato de esta edición en Fuji.');
}
async function access(){
  $('enter').disabled=true;write('enter','Cargando acceso seguro…');
  try{
    const {mount}=await import('/js/privy/privy.js');
    $('privy').hidden=false;$('enter').hidden=true;$('external').hidden=true;
    mount($('privy'),{...config,onSession:connect,onClear:clear});
  }catch{
    $('enter').hidden=false;$('privy').hidden=true;
    feedback('No se pudo cargar el acceso. Revisa la conexión o recarga la página.','error');
  }finally{$('enter').disabled=false;write('enter','Entrar con mi correo')}
}
async function lookup(own){
  if(own.method==='external'&&await selectFuji(window.ethereum)!==own.holder)throw Error('changed');
  return inspect({contract:config.contract,runtimeHash,holder:own.holder});
}
async function refresh({play=false,until=0}={}){
  if(!session||busy||run||!config?.contract)return;
  const id=++seq,own=session;
  stopWatch();busy=true;if(!until)feedback('Consultando el saldo en Fuji…');render();
  try{
    const proof=await lookup(own);
    if(seq!==id)return;
    owned=proof.balance===1;lastBlock=proof.block;
    if(!owned)discard();
    write('block',' · Bloque '+proof.block.toLocaleString('es-CL'));
    if(owned){
      $('consent').checked=false;
      feedback('✓ Saldo confirmado en Fuji · 1 Brisa · Bloque '+proof.block.toLocaleString('es-CL'),'ok');
    }else if(until>stamp()){
      feedback('Solicitud enviada. Espera la firma de la estación y revisa aquí la confirmación antes del cierre.','');
      watch=setTimeout(()=>{if(!document.hidden)refresh({until})},12500);
    }else if(until)feedback('No se confirmó la entrega antes del vencimiento. Consulta tu saldo y vuelve a solicitarla si la sala sigue abierta.');
    else feedback(room?'Aún no hay una Brisa en esta cuenta. Solicítala si ya ganaste en la estación.':
        'Saldo de esta cuenta en Fuji · 0 Brisas. Si ganaste en la feria, revisa tu correo y confirma que la entrega se haya realizado.');
  }catch(error){if(seq===id){owned=false;discard();write('block','');feedback(explain(error),'error')}}
  finally{if(seq===id){busy=false;render();if(play&&owned)start()}}
}
async function claim(){
  if(!room||!session||busy||owned||!config?.contract||!$('consent').checked||run)return;
  const id=++seq,own=session;
  stopWatch();busy=true;feedback('Comprobando el resultado de la feria…');render();
  let until=0;
  try{
    const {uid,existing}=await eligible(room);
    if(seq!==id)return;
    if(existing){
      if(existing.holder.toLowerCase()!==own.holder.toLowerCase())throw Error('changed');
      until=existing.expires;
    }else{
      const proof=await lookup(own);
      if(seq!==id)return;
      if(proof.balance===1){owned=true;feedback('✓ Ya tienes a Brisa en Fuji.','ok');return}
      feedback('Confirma que quieres recibir a Brisa. Esta firma no envía dinero.');
      const provider=await own.provider();
      if(seq!==id||!$('consent').checked)return;
      const order=await signOrder({provider,contract:config.contract,holder:own.holder,code:room.code,uid});
      if(seq!==id||!$('consent').checked)return;
      await requestGift(room,uid,order);until=order.expires;
    }
  }catch(err){if(seq===id)feedback(explain(err),'error')}
  finally{if(seq===id){busy=false;$('consent').checked=false;render();if(until)refresh({until})}}
}
async function finishStudy(first,turn){
  if(!Number.isSafeInteger(first)||!session||!owned||turn!==studySeq)return;
  studyNotice('Comprobando el bloque final en Fuji…');
  try{
    const proof=await lookup(session);
    if(turn!==studySeq)return;
    if(proof.balance!==1||proof.block<=first)throw Error('window');
    const block=await blockAt(proof.block);
    if(turn!==studySeq)return;
    receiptReady={holder:session.holder,contract:proof.contract,start:first,finish:block.number,reference:block.hash};
    $('flightProof').hidden=false;studyNotice('');render();
  }catch{if(turn===studySeq)studyNotice('No se pudo verificar el vuelo. Puedes seguir jugando sin compartirlo.')}
}
$('skipShare').onclick=()=>{if(!busy){discard();render()}};
$('share').onclick=async()=>{
  if(busy||!owned||!session||!receiptReady||run)return;
  const card=receiptReady,id=seq,turn=studySeq;
  busy=true;render();
  try{
    const provider=await session.provider();
    if(seq!==id||turn!==studySeq)return;
    const copy=await flightCard({...card,provider});
    if(seq!==id||turn!==studySeq)return;
    download(copy,'vuelo-privado-'+Date.now()+'.json');discard();
    studyNotice('Comprobante descargado. Compártelo solo con el organizador si quieres participar.');
  }catch(err){if(seq===id&&turn===studySeq)studyNotice(explain(err))}
  finally{if(seq===id){busy=false;render()}}
};
function start(){
  if(run||busy)return;
  const kind=owned?5:2;
  const first=owned&&$('optIn').checked?lastBlock:null;
  discard();const turn=studySeq;
  run=runGame({canvas,game:'vuelo',players:[avatar],kind,mode:'keys',pads:[$('up'),$('down')],report:()=>{},
    done:r=>{
      end((kind===5?'Brisa · '+r.beacons+'/3 faros':'Rotor')+' · '+r.score+' puntos');
      if(r.finished&&r.withBrisa&&first!==null)finishStudy(first,turn);
    },abort:()=>end('Vuelo terminado.')});
  render();canvas.focus({preventScroll:true});canvas.closest('.game').scrollIntoView({block:'center'});
}
$('play').onclick=()=>owned?refresh({play:true}):start();
$('stop').onclick=()=>end('Vuelo terminado.');
$('enter').onclick=access;$('claim').onclick=claim;$('consent').onchange=render;
$('refresh').onclick=()=>refresh();$('disconnect').onclick=clear;
$('external').onclick=async()=>{
  if(busy)return;
  $('external').disabled=true;$('enter').disabled=true;
  try{const holder=await selectFuji(window.ethereum,true);connect({holder,method:'external',provider:()=>window.ethereum})}
  catch(e){feedback(explain(e),'error')}
  finally{$('external').disabled=false;$('enter').disabled=false}
};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.addEventListener('visibilitychange',()=>{
  render();if(!document.hidden&&!busy&&!run&&session&&config?.contract&&watch)refresh();
});
motion.addEventListener('change',render);
render();
configuration().then(c=>{
  config=c;
  $('enter').disabled=false;$('enter').hidden=!c.appId;
  write('enter','Entrar con mi correo');
  if(c.contract){
    $('contractLine').hidden=false;$('contract').href=EXPLORER+'/address/'+c.contract;
  }
  if(!c.appId||!c.contract){
    $('setup').hidden=false;
    $('trial').hidden=!!c.appId||!!c.contract;
    write('setup',!c.appId&&!c.contract?
      'El acceso por correo y el canje en Fuji están pendientes de activación. Por ahora puedes probar el vuelo con Rotor.':
      !c.appId?'El acceso por correo está pendiente de activación. Puedes consultar tu billetera de prueba.':
      'Puedes entrar por correo. La entrega en Fuji se habilitará cuando el organizador publique el contrato.');
  }
  render();
}).catch(e=>{$('enter').hidden=true;feedback(explain(e),'error');render()});
