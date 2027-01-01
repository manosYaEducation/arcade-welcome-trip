import {freshDuo,targets,stepDuo} from '../duo/game.js';
import {recordDuo,matchesReplay} from '../duo/replay.js';
import {duoScene} from '../art/scenes.js';
import {companion} from '../art/sprites.js';

const copy={
  title:['Enciendan el faro juntos','Light the beacon together'],
  idea:['En una feria en Chile, dos personas que recién se conocen se pasan una luz. Si encienden el faro dos veces, ganan a Brisa, una gaviota que les abre una misión en otro juego.',
    'Two strangers at a fair in Chile pass a light back and forth. Light the beacon twice to earn Brisa, a seagull who unlocks a mission in a second game.'],
  proof:['Probar a Brisa en Fuji →','Try Brisa on Fuji →'],duo:['Jugar en pareja ↗','Play together (ES) ↗'],
  scope:['Puedes probarlo sin billetera. Fuji simula el contrato del piloto y descarta los saldos. El regreso por correo sigue pendiente.',
    'No wallet needed. Fuji runs the pilot contract in a simulation and discards the balances. Email recovery is pending.'],
  pair:['Pásame la luz','Pass the Light'],sample:['RONDA SIMULADA','SAMPLE ROUND'],
  stop:['Pausar','Pause'],resume:['Reanudar','Resume'],
  verify:['Verificar ronda de ejemplo','Verify sample round'],
  checking:['Verificando…','Checking…'],
  ready:['El servidor puede recalcular 45 segundos de juego con botones simulados. Solo se envían la secuencia de botones y la versión del juego.',
    'The server can replay a 45-second round. Only simulated button inputs and a game version are sent.'],
  ok:['Resultado coincidente','Round matched'],numbers:['pases · faros · puntos','passes · beacons · points'],
  note:['La prueba no acredita visitantes.','No visitor activity is counted.'],
  error:['No se pudo verificar la ronda. Intenta de nuevo.','Could not verify this round. Please try again.'],
  part1:['01 / EN LA FERIA','01 / AT THE FAIR'],h1:['Conocer a alguien','Meet someone'],
  one:['Dos celulares, un QR y una estación. Jueguen con gestos o botones. Pueden usar datos móviles y dejar el correo para después.',
    'Two phones, one QR code, one station. Play with gestures or buttons over separate mobile networks. Email is optional.'],
  start:['Abrir estación de ensayo ↗','Open test station (ES) ↗'],
  part2:['02 / OTRO JUEGO','02 / A SECOND GAME'],h2:['Tres faros en 30 s','Three beacons in 30s'],
  two:['Con Brisa, reúne conchitas y atraviesa los aros para encender la costa. Con Rotor, vuela sin cuenta. Ambos conservan el mismo sistema de puntos.',
    'Fly with Brisa to collect shells and pass through rings to light up the coast. Rotor is free to play as a guest. Both use the same scoring rules.'],
  return:['Abrir el vuelo de invitado ↗','Open guest flight (ES) ↗'],
  part3:['03 / META DEL PILOTO','03 / PILOT TARGET'],h3:['Volver en siete días','Come back within a week'],
  three:['Buscamos 50 credenciales con una partida completa, 15 canjes voluntarios en Fuji y 5 regresos entre los días 1 y 7. Son metas por validar con público.',
    'We aim for 50 event passes with a completed round, 15 voluntary Fuji claims and 5 returning claimants on days 1–7. These are targets awaiting a field pilot.'],
  pilot:['Ver cómo se mide ↗','See measurement tool (ES) ↗'],
  why:['¿Para qué sirve Avalanche después de la feria?','Why use Avalanche after the fair?'],
  network:['El organizador confirma la entrega de una mascota personal. Otro juego de Alpha Arcade puede leer su saldo ERC-1155 en Fuji sin acceder a la lista de asistentes. La sala puede desaparecer. La cuenta y la red de pruebas deben seguir disponibles.',
    'A fair operator confirms a personal companion. A different Alpha Arcade game can read the ERC-1155 balance on Fuji without access to an attendance list or the original room. The account and testnet state must remain available.'],
  limits:['El ensayo de recuperación usa credenciales y una red local de prueba. Aún falta activar Privy, publicar el contrato en Fuji con firma del administrador y validar el recorrido con asistentes reales.',
    'The recovery test uses simulated credentials and a local chain. We still need to activate Privy, deploy to Fuji with an operator signature, and test with real visitors.'],
  source:['Evidencia, limitaciones y próximos pasos ↗','Evidence, limitations and next steps ↗'],code:['Código en GitHub ↗','Source on GitHub ↗']
};
const $=id=>document.getElementById(id);
let language=new URL(location.href).searchParams.get('lang')==='en'?'en':'es';
const tr=k=>copy[k][Number(language==='en')];
const actors=[{name:'Pü',kind:1,outfit:0,lookCode:0,pet:-1,hat:false},{name:'Luz',kind:2,outfit:1,lookCode:0,pet:-1,hat:true}];
const ctx=$('board').getContext('2d');
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,previous=0,frame=0,total=0;
let preview=freshDuo(),status='ready',numbers=[];
function render(){
  document.documentElement.lang=language==='es'?'es-CL':'en';
  for(const item of document.querySelectorAll('[data-copy]'))item.textContent=tr(item.dataset.copy);
  document.title=tr('title')+' · Welcome Trip';
  $('proof').href='fuji.html?lang='+language;
  $('board').setAttribute('aria-label',tr('pair')+' · '+tr('sample'));
  for(const id of ['es','en'])$(id).setAttribute('aria-pressed',String(language===id));
  $('motion').textContent=tr(paused?'resume':'stop');
  $('verify').disabled=status==='checking';
  $('verify').textContent=tr(status==='checking'?'checking':'verify');
  $('result').dataset.state=status;
  $('result').textContent=status==='ok'?tr('ok')+' · '+tr('numbers').split(' · ').map((v,i)=>numbers[i]+' '+v).join(' · ')+'. '+tr('note'):tr(status);
}
function animate(now=0){
  if(document.hidden)return;
  if(now===0||now-previous>=40){
    const dt=now?Math.min(.12,(now-previous)/1000):0;previous=now;
    total+=dt;
    if(preview.finished)preview=freshDuo();
    stepDuo(preview,targets(preview),dt);
    duoScene(ctx,preview,actors,total,{demo:true});
  }
  if(!paused)frame=requestAnimationFrame(animate);
}
function draw(){cancelAnimationFrame(frame);animate()}
document.addEventListener('visibilitychange',draw);
$('motion').onclick=()=>{paused=!paused;render();draw()};
for(const id of ['es','en'])$(id).onclick=()=>{
  language=id;history.replaceState({},'',location.pathname+'?lang='+id);render();
};
$('verify').onclick=async()=>{
  if(status==='checking')return;
  status='checking';render();
  try{
    const game=freshDuo(),record=recordDuo(game);
    for(let i=0;i<700&&!game.finished;i++)record.advance(targets(game),.08);
    const buttons=record.export();
    if(!buttons)throw Error('round');
    const res=await fetch('/api/replay',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
      cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000),body:JSON.stringify({version:1,buttons})});
    if(!res.ok)throw Error('replay');
    const result=await res.json();
    if(!matchesReplay(game,result))throw Error('result');
    numbers=[result.passes,result.beams,result.score];status='ok';
  }catch{status='error'}
  render();
};
companion($('bird').getContext('2d'),5,39,31,3,.2);
render();draw();
