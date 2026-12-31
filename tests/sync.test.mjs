import test from 'node:test';
import assert from 'node:assert/strict';
import {OnlineRound} from '../src/online/sync.js';
import {freshDuo,targets} from '../src/duo/game.js';
import {pack,safePacket} from '../src/online/protocol.js';
function fixture(latency=0) {
  const a=freshDuo(),b=freshDuo(),future=[];
  let t=0,seq=0;
  const r=host=>({
    host,round:1,side:host?0:1,peer:{ready:1,up:false,seen:true},connected:true,fresh:true,
    get time(){return t},
    input(up,seen,ready){
      const peer=host?guest:owner;
      const when=t+latency;
      if(this.up!==up||this.seen!==seen)future.push([when,seq++,()=>{peer.peer={up,seen,ready}}]);
      this.up=up;this.seen=seen;
    },
    publish(p,state){
      assert(host);
      const packet=safePacket({p,d:pack(state),r:this.round,at:t});
      assert(packet);
      future.push([t+latency,seq++,()=>{guest.packet=packet}]);
    }
  });
  const owner=r(true),guest=r(false),hostRound=new OnlineRound(owner),guestRound=new OnlineRound(guest);
  const next=(n=1)=>{let status;for(let i=0;i<n;i++){
    t+=40;
    while(future.length&&future[0][0]<=t)future.shift()[2]();
    status=[hostRound.frame(a,.04,!!targets(a)[0],true,()=>{}),guestRound.frame(b,.04,!!targets(b)[1],true,()=>{})];
  }return status};
  return {owner,guest,a,b,next,hostRound,guestRound};
}
for(const lag of [0,80,160,320,480])test('Ronda sincronizada con '+lag+' ms de retardo artificial por envío',()=>{
  const {a,b,next,hostRound,guestRound}=fixture(lag);
  next(1420);assert(hostRound.done&&guestRound.done);assert.equal(b.score,a.score);assert.equal(b.beams,a.beams);assert(a.beams>=2);
});
test('La ronda espera a ambos y no descuenta el tiempo de preparación',()=>{
  const r=fixture(0);
  r.owner.peer.ready=0;
  for(let n=0;n<80;n++)r.hostRound.frame(r.a,.04,false,true,()=>{});
  assert.equal(r.a.remaining,45);assert(!r.hostRound.started);
});
test('Un corte breve da tiempo para retomar sin penalizar la dupla',()=>{
  const r=fixture();r.next(152);r.owner.fresh=false;
  const before=r.a.remaining;r.next(36);assert.equal(r.a.remaining,before);
  r.owner.fresh=true;r.next(10);assert(r.a.remaining<before);assert(!r.hostRound.solo);
});
test('Tras una ausencia prolongada la guía termina la práctica',()=>{
  const r=fixture();r.next(145);r.owner.fresh=false;r.next(1450);
  assert(r.hostRound.solo);assert(r.hostRound.done);assert(r.a.beams>=2);assert(!r.guestRound.done);
});
test('Desconexión del servidor detiene el reloj',()=>{
  const r=fixture();r.next(120);r.owner.connected=false;
  const time=r.a.elapsed;assert(r.next(210)[0].abort);assert.equal(r.a.elapsed,time);
});
