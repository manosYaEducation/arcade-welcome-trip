import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshDuo,targets} from '../src/duo/game.js';
import {recordDuo,replayDuo,matchesReplay,TICKS} from '../src/duo/replay.js';
import {POST} from '../api/replay.mjs';
function req(body,options={}){
  return new Request('http://localhost/api/replay'+(options.query||''),{method:'POST',
    headers:{'content-type':'application/json',...options.headers},body});
}
function finish(){
  const game=freshDuo(),record=recordDuo(game);
  assert.equal(record.export(),null);
  while(!game.finished)record.advance(targets(game),.08);
  return {game,buttons:record.export()};
}
test('Servidor · reconstrucción sin puntaje ni identidad enviada por el cliente',async()=>{
 const {game,buttons}=finish();
 assert.equal(buttons.length,TICKS);assert.match(buttons,/^[0-3]+$/);
 const result=await POST(req(JSON.stringify({version:1,buttons})));
 assert.equal(result.status,200);assert.match(result.headers.get('cache-control'),/no-store/);
 const data=await result.json();assert.ok(matchesReplay(game,data));
 assert.equal(data.goal,true);assert.equal(data.firstWithin15,true);
 assert.equal(matchesReplay({...game,score:game.score+1},data),false);
 assert.equal(matchesReplay({...game,beams:0},data),false);
 assert.equal(matchesReplay(game,{...data,record:0}),false);
});
test('Servidor · rechaza datos incompletos, campos privados, puntaje declarado y formatos ambiguos',async()=>{
 const buttons='0'.repeat(TICKS),ok=JSON.stringify({version:1,buttons});
 for(const body of ['','null','{',JSON.stringify({version:2,buttons}),JSON.stringify({version:1,buttons,score:1}),
   JSON.stringify({version:1,buttons,email:'a'}),JSON.stringify({version:1,buttons,room:'AA'}),'{"version":1,'+ok.slice(1),
   JSON.stringify({version:1,buttons:buttons.slice(1)}),JSON.stringify({version:1,buttons:buttons.slice(1)+'4'})]){
   const response=await POST(req(body));assert.ok([400,422].includes(response.status),response.status);
 }
 assert.equal((await POST(req('x'.repeat(2800)))).status,413);
 assert.equal((await POST(req(ok,{headers:{'content-length':5000}}))).status,413);
 assert.equal((await POST(req(ok,{headers:{'content-type':'text/plain'}}))).status,415);
 assert.equal((await POST(req(ok,{headers:{'sec-fetch-site':'cross-site'}}))).status,403);
 assert.equal((await POST(req(ok,{query:'?foo=bar'}))).status,400);
 assert.equal((await POST(new Request('http://localhost/api/replay'))).status,405);
});
test('Servidor · una sesión sin acciones o sin colaboración no habilita la meta',()=>{
 for(const key of ['0','1','2','3']){
  const x=replayDuo(key.repeat(TICKS));
  assert.equal(x.goal,false);assert.equal(x.beams,0);
 }
 for(const invalid of [null,{},'',false,[1,2],'1'.repeat(TICKS+1)])assert.equal(replayDuo(invalid),null);
});
test('Servidor · un reenvío solo repite un cálculo, no se emiten recompensas',async()=>{
 const body=JSON.stringify({version:1,buttons:finish().buttons});
 const a=await (await POST(req(body))).json(),b=await (await POST(req(body))).json();
 assert.deepEqual(a,b);
 assert.deepEqual(Object.keys(a).sort(),['beams','firstWithin15','goal','passes','record','score','ticks','version']);
});
