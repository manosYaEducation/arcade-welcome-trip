import {clamp} from '../duo/game.js';
export const DURATION=30;
export const PRIZES={star:1, shell:3, cloud:-2};
export function freshFlight(random=Math.random) {
  return {random,score:0,remaining:DURATION,elapsed:0,objects:[],next:.45,
    lastY:260, y:277, vy:0, combo:0,record:0,flash:0,hit:null,serial:0,finished:false};
}
export function spawn(s) {
  const n=s.serial++, type=n%6===4?'shell':(n%3===2?'cloud':'star');
  // La secuencia de premios mantiene un corredor alcanzable entre dos nubes.
  let y=clamp(s.lastY+(s.random()-.5)*300,105,440);
  if(type==='cloud')y=s.lastY<270?405:130;
  else s.lastY=y;
  s.objects.push({x:1000,y,type,n});
}
export function stepFlight(s,input,seconds,emit=()=>{}) {
  let pending=clamp(seconds,0,.25);
  while(!s.finished&&pending>1e-8) {
    const dt=Math.min(pending,1/60,s.remaining);
    pending-=dt;
    s.elapsed+=dt;s.remaining=Math.max(0,DURATION-s.elapsed);
    s.flash=Math.max(0,s.flash-dt);
    const target=Number.isFinite(input.target)?clamp((input.target-s.y)*10,-420,420):420*clamp(input.dir,-1,1);
    s.vy+=(target-s.vy)*(1-Math.exp(-14*dt));
    s.y=clamp(s.y+s.vy*dt,88,455);
    s.next-=dt;
    if(s.next<=0){spawn(s);s.next=.85-.25*s.elapsed/DURATION}
    const speed=280+s.elapsed*4;
    for(const obj of s.objects){
      obj.x-=speed*dt;
      if(!obj.taken && ((obj.x-185)/69)**2 + ((obj.y-s.y)/49)**2<=1) {
        obj.taken=true;s.hit=obj.type;s.flash=.45;
        s.score=Math.max(0,s.score+PRIZES[obj.type]);
        s.combo=obj.type==='cloud'?0:s.combo+1;s.record=Math.max(s.combo,s.record);
        emit(obj.type);
      }
    }
    s.objects=s.objects.filter(o=>o.x>-45&&!o.taken);
    if(s.remaining<1e-7){s.remaining=0;s.finished=true;emit('end')}
  }
  return s;
}
