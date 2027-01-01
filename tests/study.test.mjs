import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {parseCard,flightCard} from '../src/pilot/cards.js';
import {auditCohort,publicSummary,dayCL} from '../src/pilot/study.js';
import {sessionOf,studySample} from './study-sample.mjs';
let s;
before(async()=>{s=await studySample()});
const audit=(raw,extra={})=>auditCohort({...s.contextAudit,raw,...extra});
test('Días 1 y 7 son válidos. No suman el mismo día, día 8, alguien sin canje o vuelos de 3 segundos',async()=>{
  for(const card of [s.dayOne,s.daySeven])assert.equal((await audit([s.claim,card])).returned,1);
  for(const card of [s.sameDay,s.dayEight,s.other,s.short])assert.equal((await audit([s.claim,card])).returned,0);
  const group=await audit([s.daySeven,s.dayOne,s.claim,s.claim,s.other,s.sameDay,s.short,s.dayEight]);
  assert.deepEqual(group,{count:1,returned:1,duplicates:2,excluded:4,mature:true});
  const summary=publicSummary(s.contextAudit.session,{asked:1,met:1,observed:1,unassisted:0},group);
  assert.equal(summary.followUp.signedReturnRate,100);
  assert.equal(summary.completionRate,75);
  assert.doesNotMatch(JSON.stringify(summary),/0x[0-9a-f]|@|signature|wallet|holder|blockHash|userId|apodo|email/i);
});
test('Santiago · no confunde la fecha UTC ni usa tramos de 24 horas',()=>{
  const value=x=>dayCL(Date.parse(x)/1000);
  assert.equal(value('2027-01-01T02:59:59Z')+1,value('2027-01-01T03:00:00Z'));
  assert.equal(value('2026-12-31T23:59:59Z'),value('2027-01-01T00:00:01Z'));
});
test('El informe no confunde un dato ausente con cero ni publica un cierre de simulación como piloto',async()=>{
  const trial=sessionOf({...s.doc,modo:'ensayo'});
  const summary=publicSummary(trial);
  assert.equal(summary.eligibleForPilot,false);assert.equal(summary.followUp,null);
  assert.equal(summary.progress.verifiedClaims,null);assert.equal(summary.progress.returningSigners,null);
  assert.equal(summary.voluntaryObservations,null);
  assert.throws(()=>publicSummary(trial,null,{count:1,returned:0}));
  for(const doc of [{parcial:true},{vencida:true},{fin:null},{fin:s.doc.inicio},{fin:'2026-12-17T18:28:54.000Z'}]){
    assert.throws(()=>sessionOf({...s.doc,...doc}));
  }
  await assert.rejects(audit([s.claim],{session:trial}));
  await assert.rejects(audit([{...s.claim,trial:true}]));
  const voluntary=publicSummary(s.contextAudit.session,{asked:0,met:0,observed:0,unassisted:0});
  assert.equal(voluntary.voluntaryObservations.newConnections,0);
  for(const fields of [[1,2,0],[2,1,2],[-1,0,0],[1.5,1,1]]){
    const [asked,met,unassisted]=fields;
    assert.throws(()=>publicSummary(trial,{asked,met,observed:1,unassisted}));
  }
});
test('Los encuentros y la facilidad de juego se miden por separado y usan sus propios denominadores',()=>{
  const session={...s.contextAudit.session,totals:{...s.doc.totales,duplasMoviles:11,primerPase15s:9}};
  const result=patch=>publicSummary(session,{asked:null,met:null,observed:null,unassisted:null,...patch}).voluntaryObservations;
  const tutorial=result({observed:10,unassisted:8});
  assert.equal(tutorial.unaidedRate,80);assert.equal(tutorial.newConnectionRate,null);
  const social=result({asked:3,met:1});
  assert.equal(social.newConnectionRate,33.3);assert.equal(social.unaidedRate,null);
  assert.equal(result({asked:0,met:0}).newConnectionRate,null);
  for(const bad of [{asked:0},{met:1},{observed:2},{unassisted:0},{observed:10,unassisted:10},
    {observed:1,unassisted:2},{observed:12,unassisted:2}])assert.throws(()=>result(bad));
});
test('Los datos de otra edición, red o forma se descartan antes de consultar el RPC',async()=>{
  const {contract}=s.contextAudit;
  for(const change of [{chain:43114},{trial:'false'},{email:'invalid'},{contract:'0x'+'11'.repeat(20)},{transaction:'0x42'}]){
    let reads=0;
    await assert.rejects(audit([{...s.claim,...change}],{read:()=>reads++}));
    assert.equal(reads,0);
  }
  for(const change of [{extra:1},{signature:'0x99'},{start:s.dayOne.finish},{reference:'0x99'}]){
    assert.throws(()=>parseCard({...s.dayOne,...change},contract));
  }
  await assert.rejects(audit([]));await assert.rejects(audit(Array(101).fill(s.claim)));
  await assert.rejects(audit([s.dayOne]));
  const signed=parseCard(s.dayOne,contract);
  await assert.rejects(flightCard({...s.dayOne,holder:signed.holder,provider:{request:async()=>s.daySeven.signature}}));
});
test('Verifica el emisor, el bloque de la entrega, el evento esperado y la ventana del cierre',async()=>{
  const receipts=s.vm.receipts,orig=receipts.get(s.claim.transaction);
  const wrap=patch=>async(m,p)=>m==='eth_getTransactionReceipt'?{...orig,...patch}:s.vm.rpc(m,p);
  for(const change of [{status:'0x0'},{from:s.contextAudit.contract},{to:orig.from},{logs:[]},{blockHash:'0x'+'00'.repeat(32)},
    {logs:orig.logs.map(l=>({...l,removed:true}))},{transactionHash:'0x'+'00'.repeat(32)}]){
    await assert.rejects(audit([s.claim],{read:wrap(change)}));
  }
  await assert.rejects(audit([s.claim],{session:{...s.contextAudit.session,end:s.contextAudit.session.start+2000}}));
  await assert.rejects(audit([s.claim],{read:async()=>{throw Error('sin conexión')}}));
  const other=await audit([s.claim,{...s.dayOne,reference:'0x'+'31'.repeat(32)}]);
  assert.equal(other.returned,0);
});
