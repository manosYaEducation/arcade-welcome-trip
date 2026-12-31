import fs from 'node:fs';
import assert from 'node:assert/strict';
import {freshDuo,stepDuo,targets,coach,GOAL} from '../src/duo/game.js';
import {freshFlight,stepFlight} from '../src/flight/game.js';
import {newPass,award,canClaim} from '../src/app/pass.js';
import {Hands} from '../src/duo/hands.js';
import {pack,unpack} from '../src/online/protocol.js';
const seed=715142,rng=initial=>{let n=initial;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)};
const counts={duo:0,vuelo:0,camara:0,pasaporte:0},diag={encendidos:0,cooperativas:0,verificacionesDeTramas:0};
for(let run=0;run<4096;run++){
  const random=rng(seed+run*47),s=freshDuo();
  let stale=0,next=0,h=[0,0],beams=0;
  const kind=run%8;
  const onEvent=ev=>{if(ev==='light')beams++};
  for(let i=0;i<2400&&!s.finished;i++){
    if(s.elapsed>=next){
      const want=targets(s);
      h=kind===0?[1,0]:kind===1?[0,0]:kind===2?[random(),random()]:
        kind===3?[1,1]:[want[0]?1-random()*.25:random()*.25,kind===4?coach(s,1):want[1]?1-random()*.29:random()*.28];
      next=s.elapsed+.09+random()*.46;
    }
    stepDuo(s,h,.034+random()*.105,onEvent);
    assert.ok(s.x>=0&&s.x<=1&&s.score>=stale&&Number.isFinite(s.speed));
    stale=s.score;
    if(i%54===0||s.finished){
      const reloaded=unpack(pack(s));assert(reloaded);assert.equal(reloaded.score,s.score);
      assert.equal(reloaded.beams,s.beams);assert(Math.abs(reloaded.x-s.x)<.00051);diag.verificacionesDeTramas++;
    }
  }
  assert(s.finished);assert.equal(s.remaining,0);assert.equal(s.beams,beams);
  assert(s.beams*2<=s.passes);
  if(kind<=1||kind===3)assert.equal(beams,0);
  if(kind>=4){assert(beams>=GOAL);diag.cooperativas++}
  diag.encendidos+=beams;
  counts.duo++;
}
for(let run=0;run<2048;run++){
  const random=rng(seed+run),s=freshFlight(random);
  for(let i=0;i<1500&&!s.finished;i++) {
    stepFlight(s,run%2?{target:random()*900-120}:{dir:random()*4-2},.035+.095*random());
    assert(s.y>=88&&s.y<=455&&s.objects.length<=10&&s.score>=0&&Number.isInteger(s.score));
  }
  assert(s.finished&&s.remaining===0);counts.vuelo++;
}
for(let run=0;run<2048;run++){
  const random=rng(9921+run),h=new Hands(run%3===0),base=[.48+.2*random(),.54+.18*random()];
  const hand=(x,y)=>Array.from({length:21},(_,i)=>({x:x+.005*(i-8),y:y+.005*random()}));
  for(let i=0;i<26;i++){
    const high=i>=19;
    const items=[hand(.7,base[0]-(high?.24:0)),hand(.3,base[1])];
    if(h.single)items.pop();
    h.sample(i%2?items.reverse():items,i*.06);
  }
  assert(h.ready&&h.values[0]>.9);if(!h.single)assert(h.values[1]<.1);
  assert(h.visible(2.1).every(v=>!v));counts.camara++;
}
for(let run=0;run<4096;run++){
  const a=newPass(),b=newPass(),score=run%41,finished=!!(run&1),practice=!!(run&2),game=run%3===0?'caza':run%3===1?'duo':'vuelo',beams=run%6;
  award(a,game,{score,finished,practice,beams});
  const success=finished&&(game==='caza'&&score>=10||game==='duo'&&beams>=GOAL);
  assert.equal(canClaim(a),success);assert(!canClaim(b));assert.equal(a.best[game],!practice&&finished?score:0);
  counts.pasaporte++;
}
const summary={seed,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),diag,scope:'Simulaciones deterministas sin red. No son personas ni una prueba de concurrencia.'};
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/stress.json',JSON.stringify(summary,null,2));
console.log(summary);
