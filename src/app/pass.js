import {GOAL} from '../duo/game.js';
export const IDS=Object.freeze(['A','B']);
export const GAMES=['duo','caza','vuelo'];
export const THRESHOLD=10;

export function newPass(){
  return {source:'',issued:false,closed:false,rounds:0,practice:0,best:{duo:0,caza:0,vuelo:0},flights:0};
}
export function readPass(value){
  const safe=newPass();
  if(!value||typeof value!=='object')return safe;
  const num=n=>Number.isSafeInteger(n)&&n>=0&&n<1e8?n:0;
  if(['duo','caza','practica'].includes(value.source))safe.source=value.source;
  safe.issued=value.issued===true;
  safe.closed=safe.issued&&value.closed===true;
  if(safe.closed)safe.source='';
  for(const k of ['rounds','practice','flights'])safe[k]=num(value[k]);
  for(const k of GAMES)safe.best[k]=num(value.best?.[k]);
  return safe;
}
export function award(pass,game,result) {
  if(!GAMES.includes(game)||!result.finished||!Number.isSafeInteger(result.score)||result.score<0)return false;
  if(result.practice)pass.practice++;
  else {
    pass.rounds++;
    pass.best[game]=Math.max(result.score,pass.best[game]);
  }
  if(game==='vuelo'&&result.withBrisa)pass.flights++;
  const qualifies=game==='duo'&&result.beams>=GOAL||game==='caza'&&result.score>=THRESHOLD;
  if(!qualifies||pass.issued)return false;
  if(!pass.source||pass.source==='practica')pass.source=result.practice?'practica':game;
  return true;
}
export function closeFair(pass){
  if(!pass.issued)return false;
  pass.source='';pass.closed=true;return true;
}
export function canClaim(pass) {return !!pass.source&&!pass.issued}
export function companion(proof,id){
  return IDS.includes(id)&&proof?.id===id&&proof.edition===1&&proof.balance===1&&proof.method==='balanceOf'?5:2;
}
