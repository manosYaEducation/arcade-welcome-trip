import {provePilot} from '../sdk/pilot-proof.js';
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
  ready:['Sin billetera ni cobros. Tu navegador crea una firma ficticia de un solo uso. El nodo público de Avalanche puede ver tu IP.',
    'No wallet or fees. Your browser creates a one-time test signature. The public Avalanche node can see your IP.'],
  ok:['A recibió a Brisa y B se quedó con Rotor. Cambia de pase y juega. La simulación terminó sin guardar nada en la red.',
    'A received Brisa and B kept Rotor. Switch passes and play. The simulation saved nothing on the network.'],
  error:['No pudimos comprobar el resultado en Fuji. Intenta de nuevo o juega con Rotor.','We could not verify the result on Fuji. Try again or play with Rotor.'],
  wait:['Se está ejecutando el contrato de prueba.','The test contract is running.'],
  how:['¿Qué verifica Fuji?','What does this test verify?'],
  example:['En Pásame la luz, dos personas coordinan sus movimientos para encender un faro. En la demo de la feria, cada participante puede reclamar a Brisa en su propio pasaporte. Aquí usamos dos cuentas ficticias independientes de esos pasaportes para comparar un pase con mascota y otro sin ella.',
    'In Pásame la luz, two people coordinate their movements to light a lighthouse. In the fair demo each can claim Brisa in their own passport. Here we use two separate test accounts to compare a pass with the pet against one without it.'],
  technical:['El navegador compara el código ejecutado en Fuji con el de BrisaFuji, el contrato ERC-1155 del piloto. Verifica un permiso EIP-712 de prueba, rechaza usarlo con otro pase, bloquea a otro emisor y evita duplicados. El contrato del segundo juego lee ambos saldos mediante balanceOf.',
    'The browser matches the code executed on Fuji to BrisaFuji, the pilot ERC-1155 contract. It checks a test EIP-712 permit and rejects a different pass, a different issuer and a duplicate claim. A separate game contract reads both balances with balanceOf.'],
  scope:['El nodo descarta los cambios. El vuelo usa la respuesta en esta pestaña. Aún falta vincular la verificación del juego al canje y publicar el contrato para conservar a Brisa entre dispositivos. Esta prueba no toca tu pasaporte ni cuenta para el piloto.',
    'The node discards the changes. The flight uses the response in this tab. Linking game verification to issuance and deploying the contract for use across devices are still ahead. This test leaves your passport untouched and does not count toward the pilot.'],
  source:['Ver ambos archivos Solidity ↗','View both Solidity files ↗'],
  game:['Vuelo por la costa','Coastal flight'],
  play:['Jugar con ','Fly with '],
  playing:['Arrastra para volar o usa ↑ y ↓. Junta estrellas y conchitas. Esquiva las nubes.','Drag to fly or use ↑ and ↓. Collect stars and shells. Dodge the clouds.'],
  up:['↑ Subir','↑ Up'],down:['↓ Bajar','↓ Down'],exit:['Salir','Exit'],
  mission:['Atrapa una conchita y cruza el aro dorado. ¿Puedes encender tres faros en 30 segundos?',
    'Collect a shell and fly through the gold ring. Can you light three beacons in 30 seconds?'],
  beacons:['faros','beacons'],
  idle:['El vuelo terminó por inactividad.','The flight ended due to inactivity.'],
  end:['Fin del vuelo','Flight ended'],score:['puntos','points'],
  passA:['Pase A','Pass A'],passB:['Pase B','Pass B'],
  block:['Bloque','Block'],duplicate:['Segundo canje','Duplicate claim'],issuer:['Otro emisor','Other issuer'],rejected:['Rechazado ✓','Rejected ✓'],
  download:['Descargar resultado · JSON','Download result · JSON'],
  label:['Ensayo 1.5 · Sin transacciones ni saldo permanente','Test 1.5 · No transactions or persistent balances'],
  proof:['BrisaFuji · Código y autorización comprobados','BrisaFuji · Code and consent checked'],
  permit:['Se rechazó reutilizar el permiso en otro pase.','Reusing the permit on another pass was rejected.'],
  reportLink:['Pruebas y límites ↗','Evidence and limits ↗'],
  next:['Cómo probarlo en una feria','How to test this at a fair'],
  fair:['Abrir estación con QR ↗','Open the QR station (ES) ↗'],
  measure:['Medir el piloto ↗','Measure the pilot (ES) ↗'],
  plan:['Dos personas juegan en la estación. Cada una gana a Brisa en su pase local. El próximo piloto medirá cuántas vuelven a completar otro juego entre los días 1 y 7. Esta simulación queda fuera de esos resultados.',
    'Two people play together at a fair and each earns Brisa locally. The next pilot will measure how many return and finish a different game on days 1–7. This simulation is excluded from those results.'],
  back:['Volver a los juegos ↗','Back to games (ES) ↗']
};
const $=id=>document.getElementById(id);
const canvas=$('board'),ctx=canvas.getContext('2d'),flight=freshFlight();
const hero={kind:1,name:'Pü',outfit:0,pet:-1,hat:false,lookCode:0,trail:true};
let lang=new URL(location.href).searchParams.get('lang')==='en'?'en':'es';
let report=null,seat='A',state='ready',stopGame=null,lastScore=null,lastBeacons=0;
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
  $('result').textContent=lastScore===null?tr(kind()===5?'mission':'playing'):lastScore==='idle'?tr('idle'):
    lastScore==='end'?tr('end'):pet()+' · '+lastScore+' '+tr('score')+(kind()===5?' · '+lastBeacons+'/3 '+tr('beacons'):'');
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
    report=await provePilot(data,__PILOT_BUILD__,{signal});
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
    report:()=>{},done:r=>{lastBeacons=r.beacons;finish(r.score)},abort:reason=>finish(reason.includes('inactividad')?'idle':'end')});
  render();canvas.focus({preventScroll:true});canvas.closest('.game').scrollIntoView({block:'center'});
};
$('stop').onclick=()=>finish('end');
document.addEventListener('visibilitychange',preview);
reduced.addEventListener('change',preview);
companion($('bird').getContext('2d'),5,39,31,3,.2);
render();
