import {freshDuo,targets} from '../src/duo/game.js';
import {recordDuo,replayDuo,matchesReplay,TICKS} from '../src/duo/replay.js';
import {strict as assert} from 'node:assert';
import fs from 'node:fs';
let state=1605;
const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const metrics={seed:state,synthetic:true,network:false,rounds:2048,ticks:TICKS,matched:0,goalMet:0,goalNotMet:0,scoreDiscrepanciesRejected:0,
  fps:[15,24,30,60,90,120,144,165]};
for(let i=0;i<metrics.rounds;i++){
  const s=freshDuo(),tape=recordDuo(s),fps=metrics.fps[i%metrics.fps.length];
  const skill=~~(i/8)%4;
  let values=[0,0],next=0;
  while(!s.finished){
    if(next<=0){
      const aim=targets(s);
      values=skill===0?[0,0]:skill===1?[Number(rng()>.5),Number(rng()>.5)]:
        skill===2?aim.map(key=>rng()<.8?key:1-key):aim;
      next=rng()*.38;
    }
    const dt=(.5+rng())/fps;
    tape.advance(values,dt);next-=dt;
  }
  const buttons=tape.export(),result=replayDuo(buttons);
  assert.equal(buttons.length,TICKS);assert.equal(matchesReplay(s,result),true);
  assert.equal(matchesReplay({...s,score:s.score+1},result),false);
  metrics.matched++;metrics.scoreDiscrepanciesRejected++;
  if(result.goal)metrics.goalMet++;else metrics.goalNotMet++;
}
assert.ok(metrics.goalMet&&metrics.goalNotMet);
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/replay-stress.json',JSON.stringify(metrics,null,2)+'\n');
console.log(metrics);
