import {parseClosure} from './closure.js';
import {parseCard,numberAt,blockAt} from './cards.js';
import {requireState,rpc,inspect,account,token} from '../fuji/chain.js';

const dateCL=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'numeric',day:'numeric'});
export function dayCL(seconds){
  const parts=Object.fromEntries(dateCL.formatToParts(new Date(seconds*1000)).map(p=>[p.type,p.value]));
  return Math.floor(Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day))/86400000);
}
export function usableClosure(bytes){
  const {doc,warnings}=parseClosure(bytes);
  const start=Date.parse(doc.inicio),end=Date.parse(doc.fin);
  requireState(doc.fin&&Number.isFinite(end)&&new Date(end).toISOString()===doc.fin&&
    new Date(start).toISOString()===doc.inicio&&end>start&&end-start<=43200000&&!doc.parcial&&!doc.vencida,'closure');
  requireState(doc.minutos.every(item=>item.minuto<=Math.floor((end-start)/60000)),'closure');
  return {start,end,totals:doc.totales,trial:warnings.length>0};
}
function validateObservations(t,observations){
  const {asked,met,observed,unassisted}=observations;
  const pair=(n,s)=>n===null&&s===null||Number.isSafeInteger(n)&&Number.isSafeInteger(s)&&n<=t.duplasMoviles&&n>=s&&s>=0;
  requireState(pair(asked,met)&&pair(observed,unassisted)&&
    (unassisted===null||unassisted<=t.primerPase15s),'observations');
  return {respondingPairs:asked,newConnections:met,newConnectionRate:percent(met,asked),
    observedPairs:observed,firstPassWithin15sUnaided:unassisted,unaidedRate:percent(unassisted,observed)};
}
export const targets=Object.freeze({completedPasses:50,verifiedClaims:15,returningSigners:5});
const percent=(num,den)=>!den||num==null?null:Math.round(num/den*1000)/10;
export function publicSummary(session,observation=null,follow=null){
  const t=session.totals;
  const trials=session.trial;
  if(follow)requireState(!trials&&Number.isSafeInteger(follow.count)&&follow.count<=t.habilitadosBrisa&&
    follow.count>=0&&Number.isSafeInteger(follow.returned)&&follow.returned>=0&&follow.returned<=follow.count,'cohort');
  const cohort=follow?{verifiedClaims:follow.count,returningSigners:follow.returned,
    signedReturnRate:percent(follow.returned,follow.count),observationWindowFinished:follow.mature,
    excludedFlights:follow.excluded,duplicateReceipts:follow.duplicates}:null;
  const progress={completedPasses:t.completos,verifiedClaims:cohort?.verifiedClaims??null,
    returningSigners:cohort?.returningSigners??null};
  return {format:'welcome-trip-1.5',type:trials?'ensayo':'feria',eligibleForPilot:!trials,targets,
    progress,entries:t.pases,completionRate:percent(t.completos,t.pases),earned:t.habilitadosBrisa,
    twoBooths:t.rutas,pairs:t.duplasMoviles,firstPassWithin15s:t.primerPase15s,
    voluntaryObservations:observation?validateObservations(t,observation):null,
    followUp:cohort,
    scope:trials?'ENSAYO. Excluir de todos los resultados del piloto.':
      'Pases y rondas del cierre local. Se miden canjes voluntarios y declaraciones firmadas de vuelo entre los días 1 y 7 en Santiago. Una firma no acredita por sí sola la partida, la asistencia ni una persona única. Los datos faltantes son nulos.'};
}

// Una única cohorte por cierre. Los identificadores viven solo en esta ejecución, nunca en el resumen.
export async function auditCohort({session,raw,contract,runtimeHash,read=rpc,progress=()=>{}}){
  requireState(!session.trial&&contract&&Array.isArray(raw)&&raw.length>0&&raw.length<=100,'input');
  const cards=raw.map(item=>parseCard(item,contract));
  const receipts=cards.filter(c=>c.kind==='claim');
  requireState(receipts.length>0&&receipts.every(c=>!c.trial),'trials');
  const edition=await inspect({contract,runtimeHash,read});
  const height=Number(edition.block),blocks=new Map();
  const at=async n=>{
    requireState(n<=height,'future');
    if(!blocks.has(n))blocks.set(n,await blockAt(n,read));
    return blocks.get(n);
  };
  const head=await at(height);
  requireState(session.end<=head.time*1000+1000,'future');
  const byHolder=new Map(),seen=new Set(),flown=new Set();
  let duplicates=0,excluded=0,step=0;
  for(const item of receipts){
    progress(++step,cards.length);
    if(seen.has(item.transaction)){duplicates++;continue}
    seen.add(item.transaction);
    const receipt=await read('eth_getTransactionReceipt',[item.transaction]);
    requireState(receipt?.status==='0x1'&&receipt.transactionHash?.toLowerCase()===item.transaction&&
      account(receipt.from)===edition.issuer&&account(receipt.to)===edition.contract&&Array.isArray(receipt.logs),'receipt');
    const mined=await at(numberAt(receipt.blockNumber));
    requireState(mined.hash===receipt.blockHash?.toLowerCase()&&mined.time*1000>=session.start&&mined.time*1000<=session.end,'period');
    const logs=receipt.logs.filter(log=>log.removed===false&&log.blockNumber===receipt.blockNumber&&account(log.address)===edition.contract&&
      log.transactionHash?.toLowerCase()===item.transaction&&log.blockHash?.toLowerCase()===mined.hash&&
      log.topics?.[0]===token.getEvent('Entregada').topicHash);
    requireState(logs.length===1,'receipt');
    const event=token.parseLog(logs[0]);
    const holder=account(event.args.titular);
    requireState(!byHolder.has(holder),'cohort');
    byHolder.set(holder,mined.time);
  }
  requireState(byHolder.size<=session.totals.habilitadosBrisa,'cohort');
  for(const card of cards.filter(c=>c.kind==='flight')){
    progress(++step,cards.length);
    if(!byHolder.has(card.holder)){excluded++;continue}
    const from=await at(card.start),to=await at(card.finish);
    requireState(to.hash===card.reference.toLowerCase(),'block');
    const age=dayCL(to.time)-dayCL(byHolder.get(card.holder));
    const elapsed=to.time-from.time;
    if(from.time*1000<=session.end||age<1||age>7||elapsed<25||elapsed>180||
      dayCL(from.time)===dayCL(byHolder.get(card.holder))){excluded++;continue}
    if(flown.has(card.holder)){duplicates++;continue}
    flown.add(card.holder);
  }
  return {count:byHolder.size,returned:flown.size,mature:[...byHolder.values()].every(t=>dayCL(head.time)-dayCL(t)>7),
    duplicates,excluded};
}
