// Independent local consistency check for the 1.5 release. No network, account or credential required.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {keccak256,sha256} from 'ethers';
import {compile} from './compile.mjs';
import {freshDuo,targets} from '../src/duo/game.js';
import {recordDuo,replayDuo} from '../src/duo/replay.js';
import {checkHistory} from './check-history.mjs';
const path=file=>new URL('../evidence/1.5/'+file,import.meta.url);
const raw=file=>fs.readFileSync(path(file));
const data=name=>JSON.parse(raw(name+'.json'));
const rules=(record,expected)=>{
  for(const [key,v] of Object.entries(expected))assert.deepEqual(record[key],v,key);
};
const results=data('qa-local'),unit=raw('unit-15.txt').toString();
assert.equal(results.length,23);
assert.equal(new Set(results.map(x=>x.label)).size,23);
assert.ok(results.every(x=>x.passed===true));
assert.match(unit,/tests 63\b/);assert.match(unit,/pass 63\b/);assert.match(unit,/fail 0\b/);
const local=data('brisa-return-study'),room=data('brisa-trip-preview');
for(const report of [room,local]){
  rules(report,{realEmails:0,publicTransactions:0,realIssuance:false,duplicateRejected:true,
    recoveredAfterClose:true,returningFirebase:0,secondPersonEmpty:true,trialReceiptLabelled:true});
}
assert.ok(local.voluntaryFlightVerified&&local.flightSeconds>=29);
rules(room,{tag:'preview',roomClosed:true,temporaryAuthUsersRemoved:3});
const closure=checkHistory(raw('cierre-preview.json'));
rules(closure,{closed:true,mode:'ensayo',passes:2,completed:2});
const pair=data('dupla-preview');
rules(pair,{synthetic:true,origin:'preview',localClaims:2,secondGameStarts:2,persistentFujiClaims:0,errors:0});
assert.equal(pair.elapsedSeconds,room.roundSeconds);
assert.deepEqual(pair.summary.totales,data('cierre-preview').totales);
const review=data('review-preview');
rules(review,{liveVisitors:0,mismatchedScoreRejected:true,unrequestedCalls:0,errors:0});
const game=freshDuo(),record=recordDuo(game);
for(let i=0;i<700&&!game.finished;i++)record.advance(targets(game),.08);
const replay=replayDuo(record.export());
assert.deepEqual(replay,review.round);
const stress=data('beacon-stress');
rules(stress,{seeds:5000,flights:15000,scoreDifferences:0,sameInputsAsRotor:5000,
  trackingBrisaByLights:[0,0,0,5000],stationaryBrisaByLights:[5000,0,0,0]});
const study=data('piloto-preview');
rules(study,{publicClaims:0,participants:0,testDataSeparated:true,personalFieldsExported:0,errors:0});
rules(study.syntheticCohort,{verifiedClaims:1,returningSigners:1,duplicateReceipts:2,excludedFlights:4});
const {evm}=compile('BrisaFuji');
const expected={
  chainId:43113,kind:'eth_call',edition:'BrisaFuji',synthetic:true,persistent:false,transactions:0,liveClaims:0,
  initHash:keccak256('0x'+evm.bytecode.object),runtimeHash:keccak256('0x'+evm.deployedBytecode.object),
  testBytecodeSHA256:sha256('0x'+compile('EnsayoPiloto').evm.bytecode.object).slice(2),
  initialBalance:0,balanceA:1,balanceB:0,duplicateRejected:true,otherIssuerRejected:true,
  mismatchedPassRejected:true,permitConsumed:true
};
const proofs=[data('pilot-proof'),data('fuji-browser-preview')];
for(const p of proofs){
  rules(p,expected);
  assert.ok(Number.isSafeInteger(p.block)&&p.block>0);
  assert.match(p.blockHash,/^0x[a-f0-9]{64}$/);
}
assert.notEqual(proofs[0].block,proofs[1].block);
for(const file of fs.readdirSync(path('')).filter(file=>file.endsWith('.json'))){
  const body=raw(file).toString();
  assert.doesNotMatch(body,/"(?:uid|privateKey|password|email|address|holder|signature|authorization|idToken|accessToken|identityToken|buttons)"\s*:/i,file);
  assert.doesNotMatch(body,/0x[a-fA-F0-9]{130}|#(?:dupla|vuelo)=[a-f0-9]{32}/,file);
}
console.log(JSON.stringify({scope:'offline consistency only',unitTests:63,blocks:proofs.map(p=>p.block),
  replayScore:replay.score,flights:stress.flights,syntheticRoomClosed:closure.closed,
  confirmedPublicClaims:0,measuredVisitors:0,pass:true}));
