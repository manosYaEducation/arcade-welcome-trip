import {stepDuo,coach} from '../duo/game.js';
import {STEP,COUNTDOWN} from './protocol.js';

/** El anfitrión confirma cada intercambio y el marcador final. J2 interpola entre confirmaciones. */
export class OnlineRound {
  constructor(room){
    this.room=room;this.number=room.round;this.lastSync=0;this.count=null;
    this.solo=false;this.done=false;this.started=false;this.clock=false;
  }
  frame(s,dt,up,seen,emit){
    const r=this.room,t=r.time;
    const remote=r.peer;
    if(this.done)return {finished:true};
    if(!this.solo)r.input(up,seen,this.number);
    if(!this.solo&&!r.connected){
      this.lostAt??=t;
      return t-this.lostAt>7500?{abort:'Se perdió la conexión. Abre otra sala para continuar.'}:{wait:'Reconectando con la sala…'};
    }
    this.lostAt=null;
    if(r.host&&this.count===null&&r.fresh&&remote.ready===this.number&&seen&&remote.seen){
      this.count=t+COUNTDOWN;
      r.publish('go',s);
    }
    if(!r.host&&r.packet?.r===this.number&&this.packet!==r.packet){
      const p=this.packet=r.packet;
      if(p.p==='solo')return {abort:'La otra persona siguió con la guía. Pueden crear una sala nueva.'};
      if(p.p==='go')this.count=p.at+COUNTDOWN;
      else {
        this.count=0;
        if(p.s.beams>s.beams)emit('light');
        else if(p.s.passes>s.passes)emit('pass');
        Object.assign(s,p.s,{heights:[...p.s.heights]});
        if(p.p==='end'){this.done=true;return {finished:true}}
      }
    }
    if(this.count===null)return {wait:!seen?'Muestra una mano a la altura del pecho.':remote?'Esperando que tu dupla esté lista…':'Esperando a la otra persona…'};
    if(this.count>t)return {wait:'¡Prepárense!   '+Math.ceil((this.count-t)/1000)};
    const missing=!r.fresh;
    if(!this.solo&&(missing||!seen||!remote?.seen)){
      this.pausedAt??=t;
      if(r.host&&this.state!=='pause'){this.state='pause';r.publish('pause',s)}
      if(missing&&r.host&&t-this.pausedAt>5500){
        this.solo=true;r.publish('solo',s);
      }else if((missing&&t-this.pausedAt>7000)||t-this.pausedAt>20000){
        return {abort:'Se terminó el tiempo de espera de la dupla.'};
      }else return {wait:missing?'Pausa · Esperando la conexión…':!seen?'Pausa · Muestra la mano.':'Pausa · Tu dupla está ajustando su control.'};
    }
    if(!r.host&&this.packet?.p==='pause')return {wait:'Pausa · Retomando la ronda…'};
    this.pausedAt=null;
    const input=[0,0];
    input[r.side]=Number(up);
    input[1-r.side]=this.solo?coach(s,1):Number(remote?.up===true);
    const before=s.score;
    stepDuo(s,input,dt,emit);
    if(r.host) {
      if(s.finished){
        if(!this.solo)this.sent=r.publish('end',s);
        this.done=true;return {finished:true};
      }
      if(!this.solo&&(this.state!=='play'||s.score!==before||t-this.lastSync>=STEP)){
        this.state='play';this.lastSync=t;r.publish('play',s);
      }
    } else if(s.finished){
      this.waitingAt??=t;
      return t-this.waitingAt<6500?{wait:'Confirmando el resultado…'}:{abort:'No se pudo confirmar la ronda.'};
    }
    this.started=true;
    return {active:true};
  }
}
