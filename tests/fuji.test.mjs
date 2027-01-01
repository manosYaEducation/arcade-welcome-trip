import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeCheck,checkFuji,FUJI_RPC,GAS} from '../src/sdk/fuji-check.js';
const fields=[43113,63672142,1798767712,0,1,0,1,1];
const code='0x'+'aa'.repeat(150);
const pack=arr=>'0x'+arr.map(n=>BigInt(n).toString(16).padStart(64,'0')).join('');
const block='0x'+fields[1].toString(16);
function network(alter,signal) {
  const calls=[];
  async function transport(url,options){
    assert.equal(url,FUJI_RPC);assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
    assert.equal(options.referrerPolicy,'no-referrer');assert.equal(options.method,'POST');
    const body=JSON.parse(options.body);
    calls.push(body);
    const answer={jsonrpc:'2.0',id:calls.length,result:['0xa869',block,pack(fields)][calls.length-1]};
    return alter?.(answer)||{ok:true,json:async()=>answer};
  }
  return {calls,transport,signal};
}
test('Fuji · tres consultas públicas sin claves, cuenta, firma ni envío de transacciones',async()=>{
  const config=network();
  const data=await checkFuji(code,config);
  assert.equal(data.chainId,43113);assert.ok(Object.isFrozen(data));assert.equal(data.block,fields[1]);
  assert.deepEqual(config.calls.map(c=>[c.method,c.params]),[
    ['eth_chainId',[]],['eth_blockNumber',[]],['eth_call',[{data:code,gas:GAS},block]]
  ]);
});
test('Fuji · toda discrepancia de contrato, saldos, bloque o permisos invalida el resultado',()=>{
  for(const [i,word] of fields.entries()){
    for(const v of [0,1,2,3,43114,2n**255n]){
      if(v===word)continue;
      const changed=fields.slice();changed[i]=v;assert.throws(()=>decodeCheck(pack(changed),fields[1]));
    }
  }
  for(const invalid of ['',null,'0x0',pack(fields).slice(0,-2),pack(fields)+'ff','0x'+'g'.repeat(512)])assert.throws(()=>decodeCheck(invalid,fields[1]));
});
test('Fuji · no continúa con respuestas HTTP, RPC o de red inválidas',async()=>{
  for(const edit of [
    a=>{a.id++},a=>{a.jsonrpc='1.0'},a=>{a.error={code:-32000}},a=>{a.result='0x1'},
    a=>{a.result='0x123456789abcde'},a=>{a.result='bad'},()=>({ok:false,status:429}),
    a=>{if(a.id===2)a.result='0x0'},a=>{if(a.id===2)a.result='0xffffffff'},
  ])await assert.rejects(checkFuji(code,network(edit)));
});
test('Fuji · abortar impide seguir consultando y un binario inválido nunca sale del dispositivo',async()=>{
  const ctrl=new AbortController(),n=network(()=>{ctrl.abort()},ctrl.signal);
  await assert.rejects(checkFuji(code,n));assert.equal(n.calls.length,1);
  const blocked=network();
  for(const data of ['0x','0xg','0x'+'ff'.repeat(24001),7,{},null])await assert.rejects(checkFuji(data,blocked));
  assert.equal(blocked.calls.length,0);
});
