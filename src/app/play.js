import {freshDuo,stepDuo,coach,instruction,IDLE,targets} from '../duo/game.js';
import {freshFlight,stepFlight} from '../flight/game.js';
import {duoScene,flightScene} from '../art/scenes.js';
import {Camera} from '../duo/camera.js';
import {OnlineRound} from '../online/sync.js';
import {recordDuo} from '../duo/replay.js';

// Solo efectos breves de interacción. Se habilitan con el primer gesto del usuario.
let audio, enabled=false;
export function audioOn(value){
  enabled=value;
  if(enabled){
    try{audio??=new AudioContext();audio.resume().catch(()=>{});beep('pass')}catch{}
  }else audio?.suspend().catch(()=>{});
}
function beep(type) {
  if(!enabled||audio?.state!=='running')return;
  const pitch={pass:610,light:940,star:785,shell:1080,cloud:128,end:380}[type];
  if(!pitch)return;
  const src=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime;
  src.type=type==='cloud'?'sawtooth':'triangle';src.frequency.value=pitch;
  src.frequency.exponentialRampToValueAtTime(pitch*(type==='cloud'?.6:1.6),t+.11);
  amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(.13,t+.01);
  amp.gain.exponentialRampToValueAtTime(.0001,t+.16);
  src.connect(amp);amp.connect(audio.destination);src.start();src.stop(t+.17);
}
const keys=[['KeyW','KeyS'],['ArrowUp','ArrowDown']];
export function runGame({canvas,game,players,kind,mode,report,pads,done,abort,room,onManual}) {
  const ctx=canvas.getContext('2d'), events=new AbortController();
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:events.signal});
  const held=new Set(), touches=new Map();
  let camera,frame,last,dead=false,activeAt=performance.now();
  const online=room?new OnlineRound(room):null;
  let help=mode==='practice',withHelp=help,prevMessage='',lastDraw=0;
  const duo=game==='duo',s=duo?freshDuo():freshFlight(Math.random,kind===5);
  const recording=duo&&!online&&mode==='keys'?recordDuo(s):null;
  function say(message){if(message!==prevMessage){report(message);prevMessage=message}}
  function stop(){
    if(dead)return;
    dead=true;events.abort();cancelAnimationFrame(frame);clearInterval(guard);
    camera?.stop();
    if(game==='caza')window.Caza.stop();
    pads.forEach(b=>b.classList.remove('held','suggest'));
    canvas.style.touchAction='';
  }
  function finish(result){if(dead)return;stop();done(result)}
  function leave(reason){if(dead)return;stop();abort(reason)}
  const guard=setInterval(()=>{
    if(game==='caza'||dead)return;
    if(camera&&!camera.detector||online&&!online.started&&!camera)return;
    if(performance.now()-activeAt>IDLE*1000)leave('Se liberó el turno por inactividad.');
  },500);
  on(window,'pagehide',()=>leave('La partida se cerró.'));
  on(document,'visibilitychange',()=>{if(document.hidden)leave('Partida cerrada al salir de la pestaña.')});
  on(window,'keydown',e=>{if(e.code==='Escape'){e.preventDefault();leave('Saliste de la partida.')}});
  if(game==='caza'){
    on(window,'turnidle',()=>leave('Se liberó el turno por inactividad.'));
    window.Caza.start(canvas,players[0],score=>finish({score,finished:true,practice:false}),false);
    return stop;
  }

  function activate(i){
    activeAt=performance.now();
    if(i===1&&help)help=false;
  }
  on(window,'keydown',e=>{
    const i=keys.findIndex(k=>k.includes(e.code));
    if(i<0||camera)return;
    e.preventDefault();
    if(!e.repeat){held.add(e.code);activate(i)}
  });
  on(window,'keyup',e=>held.delete(e.code));
  on(window,'blur',()=>{held.clear();touches.clear()});
  function touch(which,element) {
    on(element,'pointerdown',ev=>{
      if(camera)return;
      ev.preventDefault();element.setPointerCapture(ev.pointerId);
      const b=canvas.getBoundingClientRect(),i=which??(ev.clientX-b.left<b.width/2?0:1);
      activate(i);
      touches.set(ev.pointerId,{i,y:which===null?(ev.clientY-b.top)*540/b.height:null});
    });
    on(element,'pointermove',ev=>{
      const touch=touches.get(ev.pointerId);
      if(!touch||which!==null)return;
      const b=canvas.getBoundingClientRect();touch.y=(ev.clientY-b.top)*540/b.height;
      activate(touch.i);
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])on(element,name,e=>touches.delete(e.pointerId));
    on(element,'contextmenu',e=>e.preventDefault());
  }
  canvas.style.touchAction='none';touch(null,canvas);
  pads.forEach((b,i)=>{
    touch(i,b);
    on(b,'keydown',ev=>{if(['Space','Enter'].includes(ev.code)){ev.preventDefault();activate(i);held.add('pad'+i)}});
    on(b,'keyup',ev=>{if(['Space','Enter'].includes(ev.code))held.delete('pad'+i)});
    on(b,'blur',()=>held.delete('pad'+i));
  });
  const down=i=>held.has('pad'+i)||[...touches.values()].some(t=>t.i===i);
  if(mode==='camera'){
    stop.manual=reason=>{
      if(dead||!camera)return;
      camera.stop();camera=null;mode='keys';activeAt=performance.now();
      onManual(reason);
    };
    camera=new Camera(reason=>stop.manual(reason+' Puedes continuar con los botones.'),undefined,!!room);
    say('Autoriza la cámara. Estamos preparando la lectura de manos.');
    camera.open().then(()=>{if(!dead)activeAt=performance.now()});
  }
  function animate(now) {
    if(dead)return;
    frame=requestAnimationFrame(animate);
    if(now-lastDraw<15)return;
    lastDraw=now;
    const dt=last===undefined?0:Math.min(.16,Math.max(0,(now-last)*.001));
    last=now;
    const t=now/1000;
    if(duo){
      let values,visible=null,calibrate=false,paused=false;
      if(camera) {
        if(camera.sample(now)&&camera?.hands.motion)activeAt=now;
        if(dead||!camera)return;
        const h=camera.hands;
        visible=h.visible(t);calibrate=!h.ready;paused=!visible.every(Boolean);
        values=h.values;
        if(camera.detector&&calibrate)say('Un jugador por lado. Mantengan una mano a la altura del pecho por un segundo.');
        else if(!calibrate&&paused)say('El reloj está en pausa. Muestren las dos manos frente a la cámara.');
      }else{
        values=keys.map(([high,low],i)=>held.has(low)?0:held.has(high)||down(i)?1:0);
        if(help)values[1]=coach(s,1);
      }
      if(room){
        const up=camera?values[0]>.58:values[0]>.5||values[1]>.5;
        const status=online.frame(s,dt,up,!calibrate&&!paused,beep);
        if(status.abort){leave(status.abort);return}
        if(status.finished){
          finish({score:s.score,beams:s.beams,passes:s.passes,record:s.record,finished:true,
            practice:online.solo,online:true,mode});return
        }
        if(!online.started&&(!camera||camera.hands.ready))activeAt=now;
        const high=!!targets(s)[room.side];
        const action=s.phase==='fly'?'¡Faro encendido!':high?(camera?'Sube la mano':'Mantén presionado el botón'):(camera?'Baja la mano':'Suelta el botón');
        const helpText=(online.solo?'Práctica con guía · ':'')+action+(s.phase==='lift'?' a la vez que tu dupla.':'');
        const banner=camera&&!camera.detector?'Preparando la cámara…':status.wait||'';
        say(banner||helpText);
        pads[0].classList.toggle('held',up);pads[0].classList.toggle('suggest',high);
        duoScene(ctx,s,players,t,{visible,banner,onlineSide:room.side,practice:online.solo});
        if(now-activeAt>14000&&online.started)say('¡Muévete! Quedan '+Math.max(0,Math.ceil(IDLE-(now-activeAt)*.001))+' s para liberar el turno.');
        return;
      }
      if(!calibrate&&!paused){
        if(recording)recording.advance(values,dt,beep);
        else stepDuo(s,values,dt,beep);
        const hint=instruction(s);
        if(!camera)say((help?'Con guía · ':'')+(s.phase==='relay'?
          (s.from?(help?'Suelta W. La guía te devuelve la luz.':'Mantén ↑ y suelta W para devolverla.'):
          'Mantén W y suelta ↑ para pasar la luz.'):s.phase==='lift'?(help?'Ahora mantén W junto con la guía.':'¡Mantengan W y ↑ a la vez!'):hint));
        else say(hint);
      }
      pads.forEach((b,i)=>{b.classList.toggle('held',values[i]>.6);b.classList.toggle('suggest',!!targets(s)[i])});
      duoScene(ctx,s,players,t,{visible,calibrate,paused,practice:help});
    }else{
      const up=held.has('KeyW')||held.has('ArrowUp')||down(0);
      const lower=held.has('KeyS')||held.has('ArrowDown')||down(1);
      const target=[...touches.values()].find(v=>v.y!==null)?.y;
      pads.forEach((b,i)=>b.classList.toggle('held',i?lower:up));
      stepFlight(s,{dir:Number(lower)-Number(up),target},dt,beep);
      flightScene(ctx,s,players[0],kind,t);
      say(!s.route?'Sube y baja para juntar estrellas y conchitas. Esquiva los nubarrones.':
        s.route.lights===3?'¡Los tres faros están encendidos!':s.route.cargo?
          'Cruza el aro dorado para encender el faro.':'Atrapa una conchita para llevar la luz al faro.');
    }
    if(now-activeAt>14000&&(!camera||camera.detector))say('Mueve los controles. El turno se libera en '+Math.max(0,Math.ceil(IDLE-(now-activeAt)*.001))+' s.');
    if(s.finished)finish({score:s.score,finished:true,beams:s.beams,passes:s.passes,
      record:s.record,firstPassSeconds:s.firstPassSeconds,buttons:recording?.export(),beacons:s.route?.lights,
      practice:withHelp,withBrisa:!duo&&kind===5,mode});
  }
  frame=requestAnimationFrame(animate);
  return stop;
}
