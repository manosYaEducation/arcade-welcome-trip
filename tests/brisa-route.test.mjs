import test from 'node:test';
import assert from 'node:assert/strict';
import {freshFlight,stepFlight} from '../src/flight/game.js';
function travel(s){
  const results=[];
  for(let i=0;i<1900&&!s.finished;i++){
    const shell=s.objects.find(o=>o.type==='shell'&&!o.taken&&o.x>=175);
    const target=s.route?.gate?.y??shell?.y??260;
    stepFlight(s,{target},1/60,v=>results.push(v));
  }
  return results;
}
test('Brisa · es posible encender tres faros, se conserva el tope y los 30 segundos',()=>{
  const s=freshFlight(()=>.5,true);
  const hits=travel(s);assert.equal(s.finished,true);assert.equal(s.remaining,0);
  assert.equal(s.route.lights,3);assert.equal(s.route.cargo,false);assert.equal(s.route.gate,null);
  assert.equal(hits.filter(v=>v==='end').length,1);
  const score=s.score;stepFlight(s,{dir:1},.1);assert.equal(score,s.score);
});
test('El aro no suma puntos ni cambia la secuencia de premios del vuelo de Rotor',()=>{
  const a=freshFlight(()=>.5,true),b=freshFlight(()=>.5);
  for(let tick=0;tick<1800;tick++){
    const input={target:a.route.gate?.y??260};
    for(const s of [a,b])stepFlight(s,input,1/60);
    assert.equal(a.score,b.score);assert.equal(a.y,b.y);
  }
  assert.equal(b.route,null);assert.ok(a.route.lights>0);
});
test('Si se pierde el aro, vuelve a aparecer sin gastar otra conchita',()=>{
  const s=freshFlight(()=>.5,true);
  s.route.cargo=true;
  for(let i=0;i<200;i++)stepFlight(s,{target:438},1/60);
  assert.equal(s.route.lights,0);assert.equal(s.route.cargo,true);assert.ok(s.route.gate.x>700);
});
