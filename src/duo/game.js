/** Pásame la luz. Alturas normalizadas. El reloj avanza solo con dos controles disponibles. */
export const GOAL=2, DURATION=45, IDLE=20;
export const clamp=(n,min=0,max=1)=>Number.isFinite(n)?Math.max(min,Math.min(n,max)):min;

export function freshDuo() {
  return {heights:[0,0],x:0,speed:0,phase:'relay',from:0,
    passes:0,beams:0,score:0,remaining:DURATION,elapsed:0,lock:0,firstPassSeconds:null,
    charge:0,burst:0,launch:0,tip:0,finished:false,combo:0,since:0,record:0};
}

export function targets(s) {
  if (s.phase==='lift'||s.phase==='fly') return [1,1];
  return s.from ? [0,1]:[1,0];
}

// La guía de la portada también recorre el motor real.
export function coach(s, side) {
  const want=targets(s)[side];
  if (s.phase==='fly') return 0;
  if (s.phase==='lift') return s.since>.55?1:0;
  return s.since>.5?want:(side===s.from?0:1);
}

export function stepDuo(s, inputs, seconds, emit=()=>{}) {
  let pending=clamp(seconds,0,.25);
  while(!s.finished && pending>1e-8) {
    const dt=Math.min(1/60,pending,s.remaining);
    pending-=dt;
    s.since+=dt;s.elapsed+=dt;s.remaining=Math.max(0,DURATION-s.elapsed);
    for(const side of [0,1])s.heights[side]+=(clamp(inputs[side])-s.heights[side])*(1-Math.exp(-11*dt));
    s.lock=Math.max(0,s.lock-dt);s.burst=Math.max(0,s.burst-dt);
    const [a,b]=s.heights;
    if (s.phase==='relay'&&!s.lock) {
      // Una pendiente favorece el viaje. No se entrega la chispa si quien la recibe
      // no ha bajado la mano o si ambas puntas están a la misma altura.
      const slope=a-b, dir=s.from===0?1:-1;
      const active=slope*dir>.32;
      const accel=active ? (slope*2.5+dir*.48) : (s.from-s.x)*1.2;
      s.speed=clamp((s.speed+accel*dt)*Math.exp(-2.1*dt),-1.6,1.6);
      const next=s.x+s.speed*dt;
      s.x=clamp(next);
      if(s.x!==next)s.speed=0;
      if (active && (s.from? s.x<=.02 : s.x>=.98) && Math.max(a,b)>.64 && Math.min(a,b)<.43) {
        s.from=1-s.from;s.x=s.from;s.speed=0;s.passes++;
        if(s.passes===1)s.firstPassSeconds=s.elapsed;
        s.combo=s.since<3.7?s.combo+1:1;s.record=Math.max(s.record,s.combo);
        s.score+=10+Math.min(5,s.combo-1)*2;
        s.since=0;s.lock=.28;s.burst=.45;
        if(s.passes%2===0){s.phase='lift';s.charge=0}
        emit('pass');
      }
    } else if(s.phase==='lift') {
      s.x+= (.5-s.x)*(1-Math.exp(-7*dt));
      s.charge=clamp(s.charge+((a>.68&&b>.68&&s.since>.28)?2.45:-3.1)*dt);
      if (s.charge===1) {
        s.phase='fly';s.x=.5;s.launch=0;s.since=0;
        s.beams++;s.score+=40;s.burst=1.25;emit('light');
      }
    } else if(s.phase==='fly') {
      s.launch=clamp(s.launch+dt/1.18);
      if(s.launch===1) {
        s.phase='relay';s.x=s.from=s.beams%2;s.charge=0;s.since=0;s.lock=.35;
      }
    }
    if(s.remaining<1e-7) {s.finished=true;s.remaining=0;emit('end')}
  }
  return s;
}

export function instruction(s){
  if(s.phase==='lift')return '¡Los dos arriba! Mantengan las manos en alto.';
  if(s.phase==='fly')return '¡Faro encendido! Bajen las manos.';
  return s.from?'Derecha arriba y la otra mano abajo.':'Izquierda arriba y la otra mano abajo.';
}
