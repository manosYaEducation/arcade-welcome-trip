import {checkFuji,FUJI_RPC} from '../sdk/fuji-check.js';
import {flightScene} from '../art/scenes.js';
import {companion} from '../art/sprites.js';
import {freshFlight} from '../flight/game.js';
import {runGame} from './play.js';

const translations={
  title:['¿Quién vuela con Brisa?','Who flies with Brisa?'],
  intro:['En la feria, enciendes un faro junto a otra persona y ganas una gaviota. ¿Puede otro juego reconocerla sin pedir tu perfil? Prueba dos pases ficticios, uno con Brisa y otro sin ella.',
    'At a fair in Chile, you light a lighthouse with a stranger and earn a seagull. Can a second game recognize her without asking for your profile? Try two sample passes, one with Brisa and one without.'],
  check:['Probar los pases en Fuji →','Test both passes on Fuji →'],
  checking:['Consultando Fuji…','Checking Fuji…'],
  again:['Repetir la prueba','Run the test again'],
  ready:['Simulación sin billetera ni cobros. Al probar, tu navegador se conecta al nodo público de Avalanche. El nodo puede ver tu IP.',
    'No wallet or fees. Running this simulation connects your browser to the public Avalanche node, which can see your IP.'],
  ok:['A recibió a Brisa y B se quedó con Rotor. Cambia de pase y juega. La simulación terminó sin guardar nada en la red.',
    'A received Brisa and B kept Rotor. Switch passes and play. The simulation saved nothing on the network.'],
  error:['No pudimos comprobar el resultado en Fuji. Intenta de nuevo o juega con Rotor.','We could not verify the result on Fuji. Try again or play with Rotor.'],
  wait:['Se está ejecutando el contrato de prueba.','The test contract is running.'],
  how:['¿Qué verifica Fuji?','What does this test verify?'],
  example:['En Pásame la luz, dos personas coordinan sus movimientos para encender un faro. En la demo de la feria, cada participante puede reclamar a Brisa en su propio pasaporte. Aquí usamos dos cuentas ficticias independientes de esos pasaportes para comparar un pase con mascota y otro sin ella.',
    'In Pásame la luz, two people coordinate their movements to light a lighthouse. In the fair demo each can claim Brisa in their own passport. Here we use two separate test accounts to compare a pass with the pet against one without it.'],
  technical:['El navegador verifica la red 43113 y ejecuta una sola simulación eth_call en un bloque de Fuji. Un contrato ERC-1155 entrega a Brisa a la cuenta A. Un segundo contrato lee ambos saldos con balanceOf. También se comprueba que fallen el canje duplicado y un intento de entrega sin permiso.',
    'Your browser checks chain 43113 and runs one eth_call simulation at a Fuji block. An ERC-1155 contract issues Brisa to account A. Another contract reads both balances using balanceOf. The check also requires a duplicate claim and an unauthorized issue to fail.'],
  scope:['El nodo descarta los cambios. El vuelo usa la respuesta en esta pestaña. Todavía falta validar las partidas en el servidor y publicar el contrato para conservar a Brisa entre dispositivos. Esta prueba no toca tu pasaporte ni cuenta para el piloto.',
    'The node discards the changes. The flight uses the response in this tab. Server-side round verification and a deployed contract for persistent use across devices are still ahead. This test leaves your passport untouched and does not count toward the pilot.'],
  source:['Ver ambos archivos Solidity ↗','View both Solidity files ↗'],
  game:['Vuelo por la costa','Coastal flight'],
  play:['Jugar con ','Fly with '],
  playing:['Arrastra para volar o usa ↑ y ↓. Junta estrellas y conchitas. Esquiva las nubes.','Drag to fly or use ↑ and ↓. Collect stars and shells. Dodge the clouds.'],
  up:['↑ Subir','↑ Up'],down:['↓ Bajar','↓ Down'],exit:['Salir','Exit'],
  idle:['El vuelo terminó por inactividad.','The flight ended due to inactivity.'],
  end:['Fin del vuelo','Flight ended'],score:['puntos','points'],
  passA:['Pase A','Pass A'],passB:['Pase B','Pass B'],
  block:['Bloque','Block'],duplicate:['Segundo canje','Duplicate claim'],issuer:['Otro emisor','Other issuer'],rejected:['Rechazado ✓','Rejected ✓'],
  download:['Descargar resultado · JSON','Download result · JSON'],
  label:['Demo 1.3 · Sin transacciones ni saldo permanente','Demo 1.3 · No transactions or persistent balances'],
  back:['Volver a los juegos ↗','Back to games (ES) ↗']
};
const $=id=>document.getElementById(id);
const canvas=$('board'),ctx=canvas.getContext('2d'),flight=freshFlight();
const hero={kind:1,name:'Pü',outfit:0,pet:-1,hat:false,lookCode:0,trail:true};
let lang=new URL(location.href).searchParams.get('lang')==='en'?'en':'es';
let report=null,seat='A',state='ready',stopGame=null,lastScore=null;
const tr=key=>translations[key][Number(lang==='en')];
const kind=()=>report?.['balance'+seat]===1?5:2;
const pet=()=>kind()===5?'Brisa':'Rotor';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let raf=0,last=-Infinity;
function paint(ms=0){
  if(stopGame||document.hidden)return;
  if(ms-last>=50||ms===0){
    flightScene(ctx,flight,hero,kind(),ms/1000,true);
    last=ms;
  }
  if(!reduced.matches)raf=requestAnimationFrame(paint);
}
function preview(){cancelAnimationFrame(raf);paint()}
function render(){
  const busy=state==='wait',running=!!stopGame;
  document.documentElement.lang=lang==='es'?'es-CL':'en';
  document.title=tr('title')+' · Welcome Trip';
  document.body.classList.toggle('playing',running);
  hero.locale=lang;
  for(const el of document.querySelectorAll('[data-text]'))el.textContent=tr(el.dataset.text);
  for(const id of ['es','en']){
    $(id).setAttribute('aria-pressed',String(id===lang));$(id).disabled=running;
  }
  $('check').textContent=tr(busy?'checking':report?'again':'check');
  $('check').disabled=busy||running;
  $('feedback').dataset.state=state;$('feedback').textContent=tr(state);
  $('name').textContent=hero.name+' + '+pet();
  canvas.setAttribute('aria-label',tr('game')+' · '+pet()+'. '+tr('playing'));
  $('picks').hidden=running||!report;$('report').hidden=!report;
  $('pads').hidden=!running;$('play').hidden=running;$('play').disabled=busy;
  $('play').textContent=tr('play')+pet();
  if(report){
    $('block').textContent=tr('block')+' '+report.block+' · '+report.blockUTC.replace('T',' ').replace('.000Z',' UTC');
    for(const id of ['A','B']){
      const balance=report['balance'+id];
      $(id).textContent=tr('pass'+id)+' · '+(balance===1?'Brisa':'Rotor');
      $(id).setAttribute('aria-pressed',String(id===seat));
      $(id.toLowerCase()+'Value').textContent=balance+' × Brisa';
    }
  }
  $('result').toggleAttribute('data-score',lastScore!==null);
  $('result').textContent=lastScore===null?tr('playing'):lastScore==='idle'?tr('idle'):
    lastScore==='end'?tr('end'):pet()+' · '+lastScore+' '+tr('score');
  preview();
}
for(const code of ['es','en'])$(code).onclick=()=>{
  lang=code;
  const url=new URL(location.href);url.searchParams.set('lang',lang);
  history.replaceState(null,'',url);render();
};
for(const id of ['A','B'])$(id).onclick=()=>{seat=id;lastScore=null;render()};
$('check').onclick=async()=>{
  if(stopGame||state==='wait')return;
  report=null;state='wait';lastScore=null;seat='A';render();
  const controller=new AbortController(),{signal}=controller;
  const timer=setTimeout(()=>controller.abort(),20000);
  try{
    const response=await fetch('js/ensayo.json',{credentials:'omit',redirect:'error',signal});
    if(!response.ok)throw Error('asset');
    const {data}=await response.json();
    if(typeof data!=='string'||!/^0x(?:[0-9a-f]{2}){100,24000}$/.test(data))throw Error('asset');
    const bytes=Uint8Array.from(data.slice(2).match(/../g),pair=>parseInt(pair,16));
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    if(Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==__TEST_DIGEST__)throw Error('build');
    const result=await checkFuji(data,{signal});
    report={kind:'eth_call',endpoint:FUJI_RPC,environment:'Fuji C-Chain',persistent:false,transactions:0,
      testBytecodeSHA256:__TEST_DIGEST__,...result};
    state='ok';
  }catch{report=null;state='error'}
  finally{clearTimeout(timer);render()}
};
$('download').onclick=()=>{
  if(!report)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='welcome-trip-fuji-'+report.block+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
};
function finish(outcome){
  stopGame?.();stopGame=null;lastScore=outcome;render();$('play').focus({preventScroll:true});
}
$('play').onclick=()=>{
  if(stopGame||state==='wait')return;
  lastScore=null;
  stopGame=runGame({canvas,game:'vuelo',players:[hero],kind:kind(),mode:'keys',pads:[$('up'),$('down')],
    report:()=>{},done:r=>finish(r.score),abort:reason=>finish(reason.includes('inactividad')?'idle':'end')});
  render();canvas.focus({preventScroll:true});canvas.closest('.game').scrollIntoView({block:'center'});
};
$('stop').onclick=()=>finish('end');
document.addEventListener('visibilitychange',preview);
reduced.addEventListener('change',preview);
companion($('bird').getContext('2d'),5,39,31,3,.2);
render();
