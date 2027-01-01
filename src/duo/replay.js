import {DURATION,freshDuo,stepDuo,GOAL} from './game.js';

// La ronda de dos botones usa el mismo paso fijo en el navegador y en Node.
// Cada carácter codifica solamente las dos teclas, sin cámara, reloj, perfil ni sala.
export const TICKS=DURATION*60;
const masks=[[0,0],[1,0],[0,1],[1,1]];
export function recordDuo(state){
  let fraction=0,buttons='';
  return {
    advance(values,seconds,emit){
      const mask=Number(values[0]>.5)+2*Number(values[1]>.5);
      fraction+=Math.max(0,Math.min(.16,seconds))*60;
      while(fraction+1e-9>=1&&buttons.length<TICKS&&!state.finished){
        fraction-=1;
        buttons+=String(mask);
        stepDuo(state,masks[mask],1/60,emit);
      }
    },
    export(){return state.finished&&buttons.length===TICKS?buttons:null}
  };
}
export function replayDuo(buttons){
  if(typeof buttons!=='string'||buttons.length!==TICKS||/[^0123]/.test(buttons))return null;
  const s=freshDuo();
  for(let i=0;i<TICKS;i++)stepDuo(s,masks[buttons.charCodeAt(i)-48],1/60);
  if(!s.finished)return null;
  return {version:1,ticks:TICKS,score:s.score,passes:s.passes,beams:s.beams,record:s.record,
    goal:s.beams>=GOAL,firstWithin15:s.firstPassSeconds!==null&&s.firstPassSeconds<=15};
}
export function matchesReplay(result,r){
  return r?.version===1&&r.ticks===TICKS&&r.score===result.score&&r.passes===result.passes&&
    r.beams===result.beams&&r.record===result.record&&r.goal===(result.beams>=GOAL)&&
    r.firstWithin15===(Number.isFinite(result.firstPassSeconds)&&result.firstPassSeconds<=15);
}
