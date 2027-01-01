import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkHistory} from '../scripts/check-history.mjs';
const totals={pases:3,jugadoresCaza:2,partidasCaza:3,duplas:1,sellos:3,rutas:1,recuperaciones:1,
  jugadoresDupla:2,duplasMoviles:1,primerPase15s:1,completos:3,habilitadosBrisa:2};
const start='2026-12-31T23:51:00.000Z',end='2027-01-01T00:05:00.000Z';
const fixture={version:2,modo:'feria',inicio:start,fin:end,corte:end,vencida:false,parcial:false,
  totales:totals,minutos:[{minuto:1,...totals}]};
const run=v=>checkHistory(Buffer.from(JSON.stringify(v)));
test('Bitácora · el cierre agregado conserva una huella local y distingue ensayo, vencimiento y avance',()=>{
 const a=run(fixture),b=run({...fixture,modo:'ensayo',fin:null,parcial:true});
 assert.equal(a.sha256.length,64);assert.equal(a.closed,true);assert.equal(a.completed,3);
 assert.equal(a.warnings.length,0);assert.equal(b.warnings.length,3);assert.notEqual(a.sha256,b.sha256);
});
test('Bitácora · descarta identificadores inesperados, datos fuera de rango y totales incompatibles',()=>{
 for(const diff of [{perfil:'X'},{totales:{...totals,uid:'X'}},{minutos:[...fixture.minutos,...fixture.minutos]},
  {corte:'mañana'},{inicio:'2029-01-01T00:00:00.000Z'},{minutos:[]},{modo:'demo'},{version:1},
  {minutos:[{minuto:900,...totals}]},{minutos:[{minuto:1,...totals,tel:'X'}]}])assert.throws(()=>run({...fixture,...diff}));
 for(const diff of [{rutas:3},{completos:4},{duplasMoviles:2},{primerPase15s:2},{pases:-1},{completos:1.5}]){
  const totalsChanged={...totals,...diff};
  assert.throws(()=>run({...fixture,totales:totalsChanged,minutos:[{minuto:2,...totalsChanged}]}));
 }
});
