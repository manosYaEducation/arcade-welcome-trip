import {deck,layout,icon,button} from './template.js';
import {LedgerClient} from '../brisa/client.js';
import {IDS,GAMES,THRESHOLD,newPass,readPass,canClaim,award,closeFair,companion as petKind} from './pass.js';
import {hero,companion,sprite,rect,ink,mint} from '../art/sprites.js';
import {freshDuo,coach,stepDuo,GOAL} from '../duo/game.js';
import {freshFlight} from '../flight/game.js';
import {matchesReplay} from '../duo/replay.js';
import {duoScene,flightScene,passportCover,cazaCover} from '../art/scenes.js';
import {runGame,audioOn} from './play.js';
import {parseInvite,asPlayer,TTL} from '../online/protocol.js';
import {Room} from '../online/room.js';
import {FlightLink,parseFlight} from '../online/flight-link.js';

const embedded=!document.getElementById('wtDock');
const el=id=>document.getElementById('wt-'+id);
const write=(id,str)=>{if(el(id)&&el(id).textContent!==str)el(id).textContent=str};
const listen=(id,fn)=>{if(el(id))el(id).onclick=fn};
const linkable=/^https?:$/.test(location.protocol)&&window.isSecureContext&&!!window.FIREBASE_CONFIG&&!trial.local;
const localOnly=location.protocol==='file:';
const storageKey='wt1-passport';
const back=()=>button('back','Volver al juego','back','wt-link');
const row=(a,b)=>'<div class="wt-stat"><span>'+a+'</span><strong>'+b+'</strong></div>';
const buttons=(a,b)=>'<div class="wt-buttons">'+a+b+'</div>';
const explain=s=>'<p class="wt-note">'+s+'</p>';
const mainButton=(id,s,img='play')=>button(id,s,img,'wt-primary');
const title=(tag,h)=>'<div class="wt-tight"><small>'+tag+'</small><h1>'+h+'</h1></div>';

function safeProfile(v,k){
  const base=heroBase(k),num=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
  if(!v||!num(v.kind,5))return base;
  const name=typeof v.name==='string'&&/^[\p{L}\p{N}][\p{L}\p{N} -]{0,17}$/u.test(v.name)?v.name:base.name;
  return {kind:v.kind,outfit:num(v.outfit,3)?v.outfit:0,name,trail:v.trail===true||new Set(Array.isArray(v.items)?v.items:[]).size>=2,
    lookCode:/^[0-4]{1,5}$/.test(String(v.lookCode))?Number(v.lookCode):0,pet:v.pet===-1||num(v.pet,5)?v.pet:-1,hat:v.hat===true};
}
function heroBase(k){return {kind:k,name:['Atri Kid','Pü','Byte','Nori','Mochi','Marea'][k],pet:k,outfit:0,lookCode:0,hat:false}}
const dock=embedded?document.createElement('dialog'):document.getElementById('wtDock');
if(embedded){
  dock.id='wtDock';dock.className='wt-shell';dock.setAttribute('aria-label','Welcome Trip · Arcade');
  document.body.append(dock);
}
dock.innerHTML=layout(embedded);
const canvas=el('board'),c=canvas.getContext('2d'),panel=el('panel');
const ledger=new LedgerClient();
let profiles,passes,pilot='A',game='duo',epoch=0,proof=null,lastClaim=null,adapter=null;
let running,shown=!embedded,phase='home',sound=false,preview=freshDuo(),flight=freshFlight();
let room=null,mode='keys',saveWorks=true,editSeat='A',replayRequest=null;
let transfer=null,visitor=null;
const stationMemory=new Map();
const actor=()=>profiles[pilot];
const pass=()=>passes[pilot];
const pair=()=>IDS.map(k=>profiles[k]);
const selectedGame=()=>deck.find(d=>d.game===game);
const verified=()=>petKind(proof,pilot)===5;
function clearLedger(){ledger.stop();proof=lastClaim=null}
function restore(options={}){
  adapter=options;
  const old=load(storageKey,{})||{};
  profiles={};passes={};
  for(const [i,k] of IDS.entries()){
    const who=options.players?.[i]||old.avatars?.[k]||(i===0&&load('me',null))||heroBase(i+1);
    profiles[k]=safeProfile(who,i+1);
    if(!options.station&&i===0&&load('coast-trail',false)===true)profiles[k].trail=true;
    passes[k]=readPass(options.station?stationMemory.get(who.id):old.passes?.[k]);
    if(options.station&&who.id)stationMemory.set(who.id,passes[k]);
    const best=options.station?who.best:i===0&&options.phone?options.best:0;
    const duo=options.station?{best:who.duoBest,beams:who.duoLights}:i===0&&options.phone?options.duo:null;
    importScores(passes[k],best,duo);
  }
  pilot='A';clearLedger();saveWorks=true;
}
function importScores(ps,best,duo){
  const safe=(n,cap)=>Number.isSafeInteger(n)&&n>=0&&n<=cap?n:0;
  ps.best.caza=Math.max(ps.best.caza,safe(best,100000));
  ps.best.duo=Math.max(ps.best.duo,safe(duo?.best,5000));
  if(ps.issued||ps.source&&ps.source!=='practica')return;
  if(safe(duo?.beams,24)>=GOAL)ps.source='duo';
  else if(safe(best,100000)>=THRESHOLD)ps.source='caza';
}
function persist(){
  if(adapter?.station)return;
  const body={avatars:profiles,passes};
  save(storageKey,body);
  saveWorks=JSON.stringify(load(storageKey,null))===JSON.stringify(body);
}
function paintSeats(ids,editable=false){
  return '<div class="wt-players">'+ids.map(id=>'<button data-seat="'+id+'" id="wt-seat'+id+'" aria-pressed="'+(id===pilot)+'"><canvas width="77" height="76"></canvas><span><small>PASE '+id+'</small><b></b></span>'+(editable?icon('pencil'):'')+'</button>').join('')+'</div>';
}
function bindSeats(onSelect) {
  for(const id of IDS){
    const btn=el('seat'+id);if(!btn)continue;
    btn.querySelector('b').textContent=profiles[id].name;
    const m=btn.querySelector('canvas');
    hero(m.getContext('2d'),profiles[id],38,75,.74,.7);
    btn.onclick=()=>onSelect(id);
  }
}
function chooseAvatar(id){
  editSeat=id;
  if(adapter.station){
    const candidates=adapter.candidates().filter(p=>p.id!==adapter.players[1-IDS.indexOf(id)]?.id);
    change('choose');
    panel.innerHTML=title('PASE '+id,'Elige a alguien')+'<div class="wt-list" id="wt-options"></div>'+back();
    for(const p of candidates){
      const b=document.createElement('button'),m=document.createElement('canvas');m.width=70;m.height=70;
      hero(m.getContext('2d'),p,35,69,.67,.5);
      b.append(m,document.createTextNode(p.name+(p.remote?' · Celular':'')));
      b.onclick=()=>{
        clearLedger();profiles[id]=safeProfile(p,1);
        adapter.players[IDS.indexOf(id)]=p;
        passes[id]=readPass(stationMemory.get(p.id));
        importScores(passes[id],p.best,{best:p.duoBest,beams:p.duoLights});
        stationMemory.set(p.id,passes[id]);home();
      };
      el('options').append(b);
    }
    listen('back',()=>home());return;
  }
  if(adapter.phone){message('Edita tu personaje en el pasaporte de la feria antes de abrir Arcade.');return}
  const edit=window.creator({...profiles[id]});
  const dialog=document.getElementById('wtEdit');
  document.getElementById('wtEditClose').onclick=()=>dialog.close();
  document.getElementById('wtSave').onclick=()=>{
    const p=edit();if(!p)return;
    profiles[editSeat]=safeProfile({...p,trail:profiles[editSeat].trail},1);persist();dialog.close();home();
  };
  dialog.showModal();
}
function message(msg=''){write('alert',msg);el('alert').hidden=!msg}
function cover(h='',sub=''){
  const box=el('cover');box.hidden=!h;
  box.innerHTML='<b></b><small></small>';
  box.firstElementChild.textContent=h;box.lastElementChild.textContent=sub;
}
function endRoom(){
  const old=room;room=null;
  if(old)old.close();
  endTransfer();visitor=null;
}
function zoom(value){
  dock.classList.toggle('wt-zoom',value);
  el('fullscreen').setAttribute('aria-label',value?'Reducir juego':'Ampliar juego');
  if(value&&embedded)dock.scrollTop=0;
}
function unlock(){
  if(!running)return;
  running();running=null;adapter?.inGame?.(false,[]);
}
function change(next){
  replayRequest?.abort();replayRequest=null;
  epoch++;unlock();zoom(false);cover();message();
  phase=next;dock.dataset.phase=phase;schedulePreview();
  const playing=next==='game',constrained=playing||next==='link'||next==='invite';
  el('pass').disabled=constrained;
  el('pass').querySelector('i').hidden=!IDS.some(id=>canClaim(passes[id]));
  el('pads').hidden=true;el('right').hidden=false;
  el('deck').hidden=constrained;
  el('fullscreen').hidden=next==='link'||next==='invite';
  for(const key of GAMES)el('game-'+key).setAttribute('aria-current',String(next!=='pass'&&key===game));
  canvas.setAttribute('aria-label',next==='pass'?'Tu personaje y su compañero':selectedGame().title);
  if(embedded)dock.scrollTop=0;
  else if(window.scrollY>42)window.scrollTo(0,0);
  return epoch;
}
function home(key=game,msg=''){
  if(!GAMES.includes(key))key='duo';
  endRoom();game=key;
  const ticket=change('home');
  const info=selectedGame(),duo=game==='duo';
  if(game==='vuelo')proof=null;
  let html=title(info.tag.toUpperCase(),info.title)+'<p>'+info.description+'</p>';
  if(duo){
    html+=paintSeats(IDS,!adapter.phone);
    if(linkable)html+=mainButton('invite','Invitar por enlace','chain');
    html+=buttons(button('camera','Con cámara','cam',linkable?'':'wt-primary'),button('keys','Teclado o táctil','pad'));
    html+=button('practice','Practicar con guía','play','wt-link');
    html+=explain('En el mismo equipo, cada persona usa un lado. La cámara se procesa aquí, sin grabar.');
  }else{
    html+=paintSeats(IDS);
    if(game==='vuelo')html+='<div class="wt-stats"><strong id="wt-kind">Consultando pase…</strong><p id="wt-check" class="wt-note"></p></div>';
    html+=mainButton('keys','Jugar ahora');
    html+=button('editone',adapter.station?'Cambiar protagonista':'Personalizar personaje','pencil','wt-link');
  }
  panel.innerHTML=html;
  bindSeats(id=>{
    if(duo){chooseAvatar(id);return}
    if(pilot!==id){pilot=id;proof=null;home()}
  });
  listen('keys',()=>start('keys'));listen('camera',()=>start('camera'));
  listen('practice',()=>start('practice'));listen('editone',()=>chooseAvatar(pilot));
  listen('invite',()=>connect());
  message(msg);
  if(game==='vuelo'){
    if(!IDS.some(id=>passes[id].issued)){
      write('kind','Rotor · Dron de inicio');
      write('check','Sin mascota reclamada. Puedes jugar al tiro con Rotor.'+(actor().trail?' · Estela de mar activa':''));
      return;
    }
    const btn=el('keys');btn.disabled=true;
    ledger.read(passes,pilot).then(value=>{
      if(ticket!==epoch)return;proof=value;
      write('kind',verified()?'Brisa · Lista para volar':'Rotor · Dron de inicio');
      write('check','Pase '+pilot+' · balanceOf = '+value.balance+(pass().closed?' · Feria cerrada':'')+' · EVM local'+(actor().trail?' · Estela de mar activa':''));
      btn.disabled=false;
    }).catch(()=>{
      if(ticket!==epoch)return;
      write('kind','Rotor · Dron de inicio');write('check','No se pudo verificar a Brisa. Puedes jugar con Rotor.');btn.disabled=false;
    });
  }
}
function roomAlert(reason){if(!room)return;home('duo',reason)}
function roomUpdate(event,error){
  if(!room)return;
  if(event==='error'){
    if(phase==='result'){endRoom();listen('again',()=>home('duo'));write('again','Volver a jugar');return}
    roomAlert(error.message);return;
  }
  if(phase!=='link')return;
  const both=!!room.peer;
  const m=Math.max(0,Math.ceil((TTL-Date.now()+room.created)/1000));
  write('lobby',!room.connected?'Conectando…':both?'¡Tu dupla llegó! Elijan cómo jugar.':room.met?'La otra persona salió. Crea un enlace nuevo.':'Esperando a tu dupla · '+Math.floor(m/60)+':'+String(m%60).padStart(2,'0'));
  for(const name of ['keys','camera'])el(name).disabled=!both||!room.connected;
  el('shareBox').hidden=both||!room.host;
  el('inviteQr').hidden=both||!room.host;
  el('setup').hidden=!both;
}
async function connect(key='') {
  endRoom();game='duo';const ticket=change('link');
  panel.innerHTML=title(key?'INVITACIÓN · J2':'JUEGO EN LÍNEA · J1','Pásame la luz')+'<p>Abriendo la sala…</p>'+back();
  listen('back',()=>home());
  const candidate=new Room({invite:key,player:actor(),notify:(e,msg)=>{
    if(candidate===room&&(phase!=='link'||el('lobby')||e==='error'))roomUpdate(e,msg);
  }});
  room=candidate;
  try {await candidate.open()}
  catch(err){
    if(epoch===ticket)home('duo',key?'Ese enlace venció, ya tiene dos personas o la sala se cerró.':'No pudimos crear la sala. Revisa internet e inténtalo de nuevo.');
    return;
  }
  if(epoch!==ticket||room!==candidate)return;
  const host=room.host;
  panel.innerHTML=title(host?'J1 · LADO IZQUIERDO':'J2 · LADO DERECHO','Juego en línea')+
    '<p id="wt-lobby" class="wt-yellow"></p>'+
    '<canvas id="wt-inviteQr" aria-label="QR de la invitación" class="wt-qr" hidden></canvas>'+
    '<div id="wt-shareBox" class="wt-tight" hidden><input readonly id="wt-url" aria-label="Enlace de invitación">'+
    (navigator.share?buttons(button('copy','Copiar','copy','wt-primary'),button('share','Compartir','chain')):mainButton('copy','Copiar enlace','copy'))+
    explain('Compártelo en privado. Solo puede entrar una persona. Mantén abierta esta pestaña.')+'</div>'+
    '<div id="wt-setup" class="wt-tight" hidden><p>Una persona por dispositivo. Suban y bajen la luz por turnos. Para encender el faro, ¡las dos arriba!</p>'+
      mainButton('keys','Listo con botón','pad')+button('camera','Listo con cámara','cam')+explain('Solo se envían los controles, la apariencia y la ronda. Tu cámara y tu apodo quedan en tu equipo.')+'</div>'+
    button('cancel','Salir de la sala','close','wt-link');
  if(host){
    const url=room.url;
    el('url').value=url;el('url').onclick=e=>e.target.select();
    window.drawQR(el('inviteQr'),url);
    listen('copy',async()=>{
      try{await navigator.clipboard.writeText(url);write('copy','¡Enlace copiado!')}
      catch{el('url').select();message('Selecciona y copia el enlace para compartirlo.')}
    });
    listen('share',()=>navigator.share({title:'Pásame la luz',text:'¡Encendamos el faro en Welcome Trip!',url}).catch(()=>{}));
  }
  listen('keys',()=>start('keys'));listen('camera',()=>start('camera'));
  listen('cancel',()=>home());roomUpdate('open');
}
function invitationView(key){
  change('invite');
  panel.innerHTML=title('INVITACIÓN · JUGADOR 2','Pásame la luz')+
    '<p>Te invitaron a encender el faro en pareja. Juega desde tu equipo con un botón o con una mano frente a la cámara.</p>'+
    paintSeats(IDS)+mainButton('join','Entrar a la sala','chain')+
    explain('Tu dupla verá un personaje sin apodo. Usaremos una sesión temporal de Firebase. El enlace admite una persona y dura cinco minutos.')+
    button('decline','Volver al arcade','back','wt-link');
  bindSeats(id=>{pilot=id;invitationView(key)});
  listen('join',()=>{history.replaceState(null,'',location.pathname);connect(key)});
  listen('decline',()=>{history.replaceState(null,'',location.pathname);home()});
}

function roomPair(){
  return IDS.map((id,i)=>asPlayer(room?.roster[id],i));
}
function start(input) {
  const online=!!room,duo=game==='duo';
  if(online&&(!room.connected||!room.peer))return home('duo','Se retiró tu dupla. Invita a alguien más.');
  const seats=online?[pilot]:duo&&input!=='practice'?IDS:[duo?'A':pilot];
  if(adapter.station&&seats.some(k=>adapter.players[IDS.indexOf(k)]?.away)){
    home('duo','Uno de los pases salió de la plaza. Elige otra persona.');return;
  }
  if(adapter.station&&seats.some(k=>adapter.players[IDS.indexOf(k)]?.saving)){
    home('duo','Se está guardando la ronda anterior. Espera la confirmación.');return;
  }
  const team=online?roomPair():duo?pair():[visitor||actor()];
  mode=input;
  const ticket=change('game');
  adapter.inGame?.(true,seats);
  const how=online?'Mantén el botón, W o ↑ para subir. Suelta para bajar.':duo?
    (input==='practice'?'Maneja a la izquierda con W o el botón. La guía cede su lugar si alguien usa ↑.':
    'Izquierda usa W y derecha usa ↑. Al soltar, la mano baja. También puedes tocar ambos lados de la pantalla.'):
    game==='caza'?'Arrastra el personaje o usa ← y →. Juntar 10 luces habilita el canje de Brisa.':'Arrastra el dedo, usa ↑ y ↓ o toca los botones.';
  const cameraHelp=online?'Muestra solo una mano a la altura del pecho. Levántala para subir y vuelve al pecho para bajar.':
    'Una persona por lado. Partan con una mano a la altura del pecho y súbanla cuando se ilumine su lado.';
  panel.innerHTML=title(visitor?'PASE INVITADO · UNA RONDA':online?'EN LÍNEA · '+(room.host?'J1 IZQUIERDA':'J2 DERECHA'):input==='practice'?'PRÁCTICA CON GUÍA':selectedGame().tag.toUpperCase(),selectedGame().title)+
    '<p id="wt-status" role="status"></p><p>'+(input==='camera'?cameraHelp:how)+'</p>'+
    (input==='camera'?button('manual','Usar botones','pad'):'')+
    button('exit','Salir de la partida','close')+explain('La cámara se apaga al salir. El turno se libera tras 20 s sin actividad.');
  el('pads').hidden=input==='camera'||game==='caza';
  write('left',online?'Mantén para subir ↑':duo?'W · Izquierda ↑':'Subir ↑');
  write('right',duo?'↑ · Derecha':'Bajar ↓');
  el('right').hidden=online;
  const stop=msg=>{if(ticket===epoch)home(game,msg)};
  listen('exit',()=>stop('Saliste de la partida.'));
  listen('manual',()=>running?.manual?.());
  canvas.focus({preventScroll:true});
  running=runGame({canvas,game,players:team,kind:visitor?5:petKind(proof,pilot),mode:input,room,
    pads:[el('left'),el('right')],report:msg=>write('status',msg),
    onManual:reason=>{
      mode='keys';el('manual').hidden=true;el('pads').hidden=false;
      el('status').nextElementSibling.textContent=how;
      if(reason)message(reason);
    },abort:reason=>{
      if(ticket!==epoch)return;
      stop(reason);
    },done:r=>{
      if(ticket!==epoch)return;
      complete(r,seats);
    }});
}
function complete(result,seats){
  if(visitor){
    visitor=null;change('result');cover('¡Gracias por volar!',result.score+' PUNTOS');
    panel.innerHTML=title('FIN DEL PASE INVITADO',result.score+' puntos')+
      '<p>La invitación terminó. Tu propio pasaporte y tus récords siguen intactos.</p>'+
      mainButton('return','Volver a mi arcade','back')+button('mine','Ver mi pasaporte','ticket');
    listen('return',()=>home('duo'));listen('mine',()=>passport());return;
  }
  if(game==='caza'&&result.score>=20)profiles[pilot].hat=true;
  for(const k of seats)award(passes[k],game,result);
  pilot=seats[0];
  if(result.practice)endRoom();
  if(room){room.round++;room.input(false,true,0)}
  persist();
  const trace=result.buttons;
  delete result.buttons;
  const sendPair=!result.practice&&adapter.completed?.(game,result,seats);
  const ticket=change('result');
  const achieved=game==='duo'?result.beams>=GOAL:game==='caza'?result.score>=THRESHOLD:result.withBrisa;
  const label=game==='duo'?(achieved?'¡Faro encendido!':'¡Casi lo tienen!'):game==='vuelo'?(result.withBrisa?'¡Volaste con Brisa!':'¡Buen vuelo!'):'¡Luces reunidas!';
  cover(label,result.score+' PUNTOS');
  const meter=game==='duo'?row('Pases de luz',result.passes)+row('Encendidos',result.beams+' · Meta '+GOAL)+row('Mejor racha',result.record):
    row('Puntaje',result.score)+row('Tu récord',pass().best[game]);
  const copy=canClaim(pass())?(seats.length===2?'Los dos pases pueden reclamar a Brisa por separado.':'Tu pase ya puede reclamar a Brisa.'):
    pass().issued?'Brisa ya está en tu pasaporte.':game==='duo'?'Completen dos encendidos para conseguir a Brisa.':'Para ganar a Brisa, junta 10 luces en Cazaluces o enciende dos veces el faro.';
  panel.innerHTML=title(result.practice?'PRÁCTICA · FUERA DEL RANKING':result.online?'DUPLA EN LÍNEA':'RESULTADO DE PARTIDA',result.score+' puntos')+
    '<div class="wt-stats">'+meter+'</div><p>'+copy+'</p>'+
    (sendPair?'<p class="wt-note" role="status" id="wt-sync"></p>'+button('retryPair','Reintentar envío','chain','wt-link'):'')+
    (canClaim(pass())?mainButton('claimGo','Ir a reclamar a Brisa','ticket'):button('claimGo','Ver pasaporte','ticket'))+
    button('again',room?'Revancha en la misma sala':'Jugar otra vez','play')+back()+
    (trace&&linkable?'<details class="wt-proof" id="wt-compare"><summary>Comprobar la partida en el servidor</summary>'+
      '<p class="wt-note" id="wt-compareNote" role="status">Si aceptan, se envían solo los botones de esta ronda y la versión del juego. El servidor recibe su IP al conectarse. La revisión no otorga premios.</p>'+
      button('replay','Enviar y recalcular','chain','wt-link')+'</details>':'');
  if(el('replay'))bindReplay(ticket,result,trace);
  listen('claimGo',()=>passport());
  if(sendPair){
    const sync=async()=>{
      el('retryPair').hidden=true;el('again').disabled=true;
      write('sync','Guardando la partida en los dos celulares…');
      try{
        await sendPair();
        if(ticket!==epoch)return;
        write('sync',achieved?'✓ Ambos pases actualizados. Abran «Brisa y mis juegos» en sus celulares.':'✓ Partida registrada en los dos pases.');
      }catch{
        if(ticket!==epoch)return;
        write('sync','No se confirmó la partida. Revisa la conexión y vuelve a intentar antes de salir.');
        el('retryPair').hidden=false;
      }finally{if(ticket===epoch)el('again').disabled=false}
    };
    listen('retryPair',sync);sync();
  }
  listen('back',()=>home());
  listen('again',()=>{if(room?.round>20){home('duo','Crea una sala nueva para continuar.');return}start(mode)});
}
function bindReplay(ticket,result,buttons){
  const btn=el('replay');
  btn.onclick=async()=>{
    if(btn.disabled||ticket!==epoch)return;
    btn.disabled=true;
    const ctrl=replayRequest=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),9000);
    write('compareNote','El servidor está reconstruyendo la ronda…');
    try{
      const r=await fetch('/api/replay',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
        cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:ctrl.signal,body:JSON.stringify({version:1,buttons})});
      if(!r.ok)throw Error('Servidor no disponible');
      const echo=await r.json();
      if(ticket!==epoch||ctrl.signal.aborted)return;
      const matches=matchesReplay(result,echo);
      write('compareNote',matches?'✓ Coinciden '+echo.score+' puntos, '+echo.passes+' pases y '+echo.beams+
        ' encendidos. Esta revisión comprueba el cálculo. No acredita a las personas ni emite a Brisa.':
        'El resultado del servidor es distinto. Esta ronda no se puede confirmar.');
      btn.hidden=true;
    }catch{
      if(ticket!==epoch)return;
      write('compareNote','No pudimos comparar la ronda. Puedes volver a intentarlo. Tu juego sigue disponible.');
      btn.disabled=false;
    }finally{clearTimeout(timer);if(replayRequest===ctrl)replayRequest=null}
  };
}
function passport(){
  endRoom();proof=null;
  const ticket=change('pass');
  const ps=pass();
  const can=canClaim(ps),state=ps.issued?'Brisa en tu pase':can?'¡Ganaste a Brisa!':'Conoce a Brisa';
  const source={duo:'Pásame la luz',caza:'Cazaluces',practica:'Práctica con guía'}[ps.source];
  const action=ps.issued?
    ((ps.closed?'':button('closeFair','Simular cierre de feria','ticket'))+mainButton('fly','Probar en Vuelo de Brisa')):
    can?mainButton('claim','Reclamar a Brisa','ticket'):mainButton('earn','Ganar en Pásame la luz');
  const msg=ps.issued?(ps.closed?'Feria cerrada. El otro juego solo consultará el saldo de este pase.':'Ya puedes cerrar la feria de prueba y llevar a Brisa al otro juego.'):
      can?'Desbloqueada en '+source+'. Reclámala para que otro juego pueda reconocerla.':
        'Junta 10 luces en Cazaluces o enciende el faro dos veces. Mientras tanto, puedes volar con Rotor.';
  panel.innerHTML=title('PASAPORTE · EXPERIMENTO LOCAL',state)+paintSeats(IDS)+
    '<p>'+msg+'</p><div class="wt-stats">'+row('Cazaluces',ps.best.caza)+row('Pásame la luz',ps.best.duo)+row('Vuelo de Brisa',ps.best.vuelo)+
    (ps.flights?row('Vuelos con Brisa',ps.flights):'')+(actor().trail?row('Ruta de la costa','Estela de mar ✓'):'')+'</div>'+action+
    (linkable&&!adapter?.station&&pilot==='A'?button('myBrisa',adapter?.phone&&(can||ps.issued)?'Guardar a Brisa con mi correo':'Recuperar a Brisa con mi correo','chain'):'')+
    (ps.issued&&linkable?button('sendFlight','Volar en otro equipo','chain'):'')+
    (!embedded&&!actor().trail?button('route','Probar ruta de dos puestos','ticket','wt-link'):'')+
    '<details class="wt-proof"><summary>Cómo se verifica · EVM local</summary><p class="wt-note">Se ejecuta un contrato ERC‑1155 en este dispositivo con dos pases ficticios. Sin firma, dinero ni conexión a Fuji. Al recargar, se reconstruye desde este navegador.</p><code id="wt-proof"></code></details>'+
    '<div class="wt-actionsline">'+back()+button('reset','Reiniciar demo','','wt-link')+'</div>';
  bindSeats(id=>{pilot=id;passport()});
  listen('back',()=>home());listen('earn',()=>home('duo'));listen('fly',()=>home('vuelo'));
  listen('sendFlight',()=>flightLink());listen('route',routeDemo);
  listen('myBrisa',()=>{
    const code=adapter?.phone?load('lastRoom',''):'';
    try{
      sessionStorage.removeItem('wt:brisa:visit');
      if(/^[A-Z2-9]{6}$/.test(code))sessionStorage.setItem('wt:brisa:visit',JSON.stringify({code,qr:trial.qr}));
    }catch{}
    location.assign('brisa.html'+(code?'#canje':''));
  });
  listen('closeFair',()=>{closeFair(ps);persist();passport()});
  listen('reset',()=>{
    if(!confirm('¿Reiniciar los dos pases de esta demo? Los datos de la plaza se conservan.'))return;
    clearLedger();passes={A:newPass(),B:newPass()};
    if(!embedded)for(const k of IDS)profiles[k].trail=k==='A'&&load('coast-trail',false)===true;
    if(adapter.station)IDS.forEach((k,i)=>stationMemory.set(adapter.players[i].id,passes[k]));
    persist();passport();
  });
  if(!saveWorks)message('El almacenamiento está bloqueado. Los pases durarán hasta que cierres esta pestaña.');
  function details(v){
    const event=lastClaim?.id===pilot?'Última entrega · TransferSingle × 1\n':'';
    write('proof',event+'Pase '+pilot+' · ID '+v.edition+'\nbalanceOf = '+v.balance+'\nContrato local '+v.contract+'\nCuenta ficticia '+v.owner);
  }
  // Los visitantes que solo miran su pasaporte no necesitan descargar la EVM.
  if(!can&&!IDS.some(id=>passes[id].issued)){
    write('proof','Abre este detalle para consultar el contrato de prueba.');
    const detailsBox=el('proof').parentElement;
    detailsBox.ontoggle=()=>{
      if(ticket!==epoch||!detailsBox.open)return;
      detailsBox.ontoggle=null;
      readProof();
    };
    return;
  }
  function readProof(){
    write('proof','Leyendo contrato…');
    const claim=el('claim');if(claim)claim.disabled=true;
    ledger.read(passes,pilot).then(v=>{
      if(ticket!==epoch)return;
      proof=v;details(v);
      if(claim)claim.disabled=false;
    }).catch(()=>{if(ticket===epoch){write('proof','Simulador no disponible.');message('No pudimos leer la simulación. Vuelve a abrir el pasaporte.')}});
  }
  readProof();
  const claim=el('claim');
  if(!claim)return;
  listen('claim',async()=>{
    if(!canClaim(ps)||claim.disabled)return;
    const id=pilot;claim.disabled=true;write('claim','Comprobando entrega…');
    try{
      const v=await ledger.claim(passes,id);
      if(passes[id]!==ps||petKind(v,id)!==5)return;
      ps.issued=true;lastClaim=v;persist();
      if(ticket!==epoch)return;
      passport();message('¡Listo! Tu pase recibió una Brisa en la simulación local.');
    }catch{
      if(ticket!==epoch)return;
      message('No se confirmó la entrega. Vuelve a abrir el pasaporte para revisar el saldo.');
      write('claim','Reintentar entrega');claim.disabled=false;
    }
  });
}

function routeDemo(){
  const visited=new Set();game='vuelo';change('invite');
  const options=[['Arcilla de mar','Caracola de cobre'],['Colmena del bosque','Abeja de ámbar']];
  function update(){
    panel.innerHTML=title('ENSAYO LOCAL · '+visited.size+'/2 SELLOS','Ruta de la costa')+
      '<p>'+(visited.size===2?'¡Ganaste la Estela de mar! Mira el rastro turquesa detrás de tu personaje.':'En una feria escaneas el QR de cada puesto. Aquí puedes ensayar con estos dos.')+'</p>'+
      options.map(([name,item],i)=>button('stop'+i,(visited.has(i)?'✓ '+item:name),'ticket')).join('')+
      (visited.size===2?mainButton('tryTrail','Ver mi estela en Vuelo'):'')+
      explain('Este ensayo no registra visitas ni entrega descuentos.')+button('return','Volver al pasaporte','back','wt-link');
    options.forEach((v,i)=>{
      el('stop'+i).disabled=visited.has(i);
      listen('stop'+i,()=>{
        visited.add(i);
        if(visited.size===2){actor().trail=true;persist()}
        update();
      });
    });
    listen('tryTrail',()=>home('vuelo'));listen('return',()=>passport());
  }
  update();
}
function endTransfer(){
  const current=transfer;transfer=null;current?.close();
}
function flightInvitation(key){
  game='vuelo';proof=null;change('invite');
  panel.innerHTML=title('INVITACIÓN · DEMO LOCAL','Vuelo de Brisa')+
    '<p>Usa a Brisa durante una partida. Confirma con la otra persona el código que verás al entrar.</p>'+
    mainButton('request','Solicitar mi vuelo','chain')+
    explain('Se abre una sesión anónima de Firebase. La invitación vence en dos minutos. Tu pasaporte no cambia.')+
    button('decline','Volver al arcade','back','wt-link');
  listen('request',()=>{history.replaceState(null,'',location.pathname);flightLink(key)});
  listen('decline',()=>{history.replaceState(null,'',location.pathname);home('duo')});
}
function flightLink(key=''){
  endRoom();game='vuelo';
  const ticket=change('link'),host=!key,seat=pilot;
  const cancel=()=>host?passport():home('vuelo');
  const backBtn=button('cancelFlight','Cancelar','back','wt-link');
  function set(html){
    panel.innerHTML=html+backBtn;
    listen('cancelFlight',cancel);
  }
  set(title('PASE TEMPORAL','Vuelo de Brisa')+'<p>Conectando…</p>');
  function fail(){
    if(ticket!==epoch)return;
    endTransfer();
    set(title('INVITACIÓN CERRADA','Vuelo no disponible')+
      '<p>El enlace venció, ya fue usado o se perdió la conexión. Pide un enlace nuevo para reintentar.</p>');
    write('cancelFlight',host?'Volver al pasaporte':'Volver a mi arcade');
  }
  const next=new FlightLink({key,notify:(e,v)=>{
    if(ticket!==epoch||transfer!==next)return;
    if(e==='failed'){fail();return}
    if(e==='link'){
      set(title('COMPARTE EN PRIVADO','Volar en otro equipo')+
        '<canvas id="wt-flightQr" class="wt-qr" aria-label="QR para un vuelo de prueba"></canvas>'+
        '<input id="wt-flightUrl" aria-label="Enlace para volar" readonly>'+
        mainButton('copyFlight','Copiar enlace','copy')+
        explain('Mantén esta pestaña abierta. Confirma el código para prestar a Brisa y tu apariencia por una partida. Tu nombre queda aquí.')+
        '<small id="wt-counter">Vence en 120 s</small>');
      window.drawQR(el('flightQr'),v);el('flightUrl').value=v;el('flightUrl').onclick=evt=>evt.target.select();
      listen('copyFlight',async()=>{
        try{await navigator.clipboard.writeText(v);write('copyFlight','¡Enlace copiado!')}
        catch{el('flightUrl')?.select();message('Selecciona y copia el enlace.')}
      });
    }
    if(e==='tick')write('counter','Vence en '+v+' s');
    if(e==='compare'||e==='waiting'){
      set(title('CÓDIGO DE VUELO','<span id="wt-flightCode">'+v+'</span>')+
        '<p>'+(host?'¿Aparece el mismo código en el otro equipo? Confirma solo si coincide.':'Muéstrale este código a quien te invitó. Espera su confirmación.')+'</p>'+
        (host?mainButton('confirmFlight','Coincide · Autorizar un vuelo','ticket'):'')+
        explain('Se usa un pase simulado. Brisa sigue en el pasaporte de origen.')+(host?'<small id="wt-counter"></small>':''));
      listen('confirmFlight',async()=>{
        const btn=el('confirmFlight');btn.disabled=true;write('confirmFlight','Leyendo pase…');
        try{
          const fresh=await ledger.read(passes,seat);
          if(transfer!==next||epoch!==ticket)return;
          if(petKind(fresh,seat)!==5||!passes[seat].issued)throw Error('Sin saldo');
          await next.send(profiles[seat]);write('confirmFlight','Esperando recepción…');
        }catch{fail()}
      });
    }
    if(e==='sent'){
      endTransfer();
      panel.innerHTML=title('ENTREGA CONFIRMADA','¡Todo listo!')+
        '<p>El otro equipo recibió una partida con Brisa. Ya puedes cerrar esta pantalla.</p>'+
        mainButton('sent','Volver al pasaporte','ticket')+
        explain('La autorización fue temporal. No hubo transferencia de propiedad.');
      listen('sent',()=>passport());
    }
    if(e==='admitted'){
      endTransfer();visitor=v;
      panel.innerHTML=title('PASE INVITADO · DEMO','¡Brisa llegó!')+
        '<p>Juega una ronda con el personaje invitado. Arrastra el dedo para subir o bajar.</p>'+
        mainButton('borrowed','Jugar un vuelo')+
        explain('El equipo de origen consultó su simulación local. Tu equipo no recibió una mascota permanente.')+
        button('cancelFlight','Salir','back','wt-link');
      listen('borrowed',()=>start('keys'));listen('cancelFlight',()=>home('vuelo'));
    }
  }});
  transfer=next;next.open();
}

function leave(){
  if(!shown)return;
  shown=false;epoch++;schedulePreview();replayRequest?.abort();replayRequest=null;
  panel.replaceChildren();
  unlock();endRoom();clearLedger();zoom(false);
  if(embedded)dock.close();
  adapter?.closed?.();
}
function open(options={}){
  if(embedded&&shown)return;
  restore(options);shown=true;
  if(embedded)dock.showModal();
  const q=new URLSearchParams(location.search);
  const key=embedded?'':parseInvite(location.hash);
  const flightKey=embedded?'':parseFlight(location.hash);
  const tab=options.tab||q.get('juego')||'duo';
  game=GAMES.includes(tab)?tab:'duo';
  if(flightKey&&linkable)flightInvitation(flightKey);
  else if(key&&linkable)invitationView(key);
  else if(tab==='pase')passport();
  else home(game);
  if(!embedded&&!key&&location.hash.startsWith('#dupla='))message('El enlace está incompleto. Pide una nueva invitación.');
  if(!embedded&&!flightKey&&location.hash.startsWith('#vuelo='))message('El enlace de vuelo está incompleto. Pide otra invitación.');
}
function thumbs(){
  for(const [index,d] of deck.entries()){
    const canvas=el('game-'+d.game).querySelector('canvas'),g=canvas.getContext('2d');
    const gradient=g.createLinearGradient(0,0,70,106);
    const p=[['#e17a93','#714099'],['#305c83','#209282'],['#5f56b0','#d2759a']][index];
    gradient.addColorStop(0,p[0]);gradient.addColorStop(1,p[1]);rect(g,0,0,144,102,gradient);
    for(let i=0;i<14;i++)sprite(g,'spark',i*53%144,(i*17+12)%102,1);
    if(index===0){
      hero(g,heroBase(1),44,93,.82,.3);hero(g,heroBase(2),101,95,.85,.3);sprite(g,'lamp',76,65,2);
    }else if(index===1){
      sprite(g,'star',78,50,7);sprite(g,'spark',31,33,3);sprite(g,'spark',113,75,3);
    }else companion(g,5,77,56,5,.3);
  }
}
let frameAt=0,previewFrame;
function schedulePreview(){
  cancelAnimationFrame(previewFrame);
  if(shown&&phase!=='game'&&!document.hidden)previewFrame=requestAnimationFrame(attract);
}
function attract(ms){
  if(!shown||phase==='game'||document.hidden)return;
  previewFrame=requestAnimationFrame(attract);
  if(ms-frameAt<33)return;
  const dt=Math.min(.1,(ms-frameAt)*.001),t=ms/1000;frameAt=ms;
  const b=el('bird'),g=b.getContext('2d');g.clearRect(0,0,78,64);companion(g,5,41,32,3,t*.55);
  if(phase==='pass')passportCover(c,actor(),verified()||canClaim(pass())?5:2,t);
  else if(game==='vuelo')flightScene(c,flight,visitor||actor(),visitor||verified()?5:2,t,true);
  else if(game==='caza')cazaCover(c,actor(),t);
  else{
    if(preview.finished)preview=freshDuo();
    stepDuo(preview,[coach(preview,0),coach(preview,1)],dt*.79);
    duoScene(c,preview,room?roomPair():pair(),t,{demo:true});
  }
}
listen('close',leave);listen('pass',()=>passport());
listen('sound',()=>{
  sound=!sound;audioOn(sound);
  const b=el('sound');b.setAttribute('aria-pressed',String(sound));b.setAttribute('aria-label',sound?'Silenciar':'Activar sonido');b.innerHTML=icon(sound?'sound':'mute');
});
listen('fullscreen',()=>zoom(!dock.classList.contains('wt-zoom')));
for(const key of GAMES)listen('game-'+key,()=>home(key));
dock.addEventListener('cancel',e=>{
  e.preventDefault();
  if(phase==='game'||phase==='link'||phase==='pass'||phase==='choose')home();else leave();
});
window.addEventListener('keydown',e=>{
  if(!shown||e.code!=='Escape'||document.getElementById('wtEdit')?.open)return;
  if(dock.classList.contains('wt-zoom')){zoom(false);e.preventDefault();e.stopImmediatePropagation();return}
  if(phase==='game')return;
  e.preventDefault();
  if(phase!=='home')home();else if(embedded)leave();
});
window.addEventListener('pagehide',leave);
document.addEventListener('visibilitychange',schedulePreview);
// En un navegador ya abierto, pegar otro enlace solo cambia el fragmento.
window.addEventListener('hashchange',()=>{
  if(embedded||!linkable||!location.hash)return;
  const f=parseFlight(location.hash),d=parseInvite(location.hash);
  if(!f&&!d)return;
  if(running||room||transfer||document.getElementById('wtEdit')?.open){
    message('Termina la actividad en curso y vuelve a abrir la invitación en una pestaña nueva.');return;
  }
  endRoom();
  if(f)flightInvitation(f);
  else{game='duo';invitationView(d)}
});
window.addEventListener('pageshow',evt=>{if(evt.persisted&&!embedded)open()});
if(localOnly)write('location','Edición sin conexión');
else if(embedded)write('location','Prueba en este equipo');
else el('location').innerHTML='<a href="fuji.html">Probar en Fuji ↗</a> &nbsp; · &nbsp; <a href="./">Abrir la plaza de la feria ↗</a>';
if(embedded)window.WelcomeArcade={open,publicBoard:()=>shown&&phase==='game'?canvas:null};
else open();
thumbs();
