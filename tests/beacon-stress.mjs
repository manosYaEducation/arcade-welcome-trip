import fs from 'node:fs';
import assert from 'node:assert/strict';
import {freshFlight,stepFlight} from '../src/flight/game.js';
function generator(seed){
  let n=seed;
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
const N=5000,wins=[0,0,0,0],idle=[0,0,0,0];
for(let seed=1;seed<=N;seed++){
  const a=freshFlight(generator(seed),true),b=freshFlight(generator(seed)),c=freshFlight(generator(seed),true);
  // Agente de referencia con vista de las conchitas. No modela conducta ni dificultad humana.
  const dt=[.05,.08,.12,.16,.2][seed%5];
  for(let i=0;i<610&&!a.finished;i++){
    const shell=a.objects.find(o=>o.type==='shell'&&!o.taken&&o.x>=175);
    const input={target:a.route.gate?.y??shell?.y??260};
    stepFlight(a,input,dt);stepFlight(b,input,dt);stepFlight(c,{dir:0},dt);
    assert.equal(a.score,b.score);assert.equal(a.y,b.y);assert.equal(a.remaining,b.remaining);
    assert.ok(a.score>=0&&a.y>=88&&a.y<=455&&a.route.lights>=0&&a.route.lights<=3);
  }
  assert.ok(a.finished&&b.finished&&c.finished);assert.equal(b.route,null);
  wins[a.route.lights]++;idle[c.route.lights]++;
}
assert.ok(wins[3]>N*.95);assert.equal(idle[3],0);
const report={scope:'synthetic engine runs. No visitors or measured difficulty',seeds:N,flights:N*3,
  trackingBrisaByLights:wins,stationaryBrisaByLights:idle,sameInputsAsRotor:N,scoreDifferences:0,stepMs:[50,80,120,160,200]};
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/beacon-stress.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
