import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {VM} from '@ethereumjs/vm';
import {Address,hexToBytes,bytesToHex} from '@ethereumjs/util';
import {keccak256,sha256} from 'ethers';
import {compile} from '../scripts/compile.mjs';
import {provePilot,unpackPilot} from '../src/sdk/pilot-proof.js';
import {RPC} from '../src/fuji/chain.js';
const req=createRequire(createRequire(import.meta.url).resolve('@ethereumjs/vm'));
const {Common,Hardfork}=req('@ethereumjs/common'),{Block}=req('@ethereumjs/block');
const time=1798761600,height=515;
const pack=arr=>'0x'+arr.map(n=>BigInt(n).toString(16).padStart(64,'0')).join('');
const initHash='0x'+'ab'.repeat(32),runtimeHash='0x'+'cd'.repeat(32);
const meta={time,block:height,initHash,runtimeHash};
const fields=[43113,height,time,runtimeHash,initHash,0,1,0,1,1,1,1];
test('Fuji del piloto · altera cada dato del informe y exige rechazo',()=>{
  assert.equal(unpackPilot(pack(fields),meta).permitConsumed,true);
  for(let index=0;index<fields.length;index++){
    const copy=fields.slice();copy[index]=BigInt(fields[index])+1n;
    assert.throws(()=>unpackPilot(pack(copy),meta));
  }
  for(const s of [pack(fields)+'00',pack(fields).slice(0,-2),'0x','',null])assert.throws(()=>unpackPilot(s,meta));
});
test('El ensayo compila el contrato aprobado y ejecuta consentimiento, emisión y lectura en una VM aislada',async()=>{
  const common=Common.custom({chainId:43113},{hardfork:Hardfork.Shanghai});
  const vm=await VM.create({common});
  const block=Block.fromBlockData({header:{timestamp:BigInt(time),number:BigInt(height)}},{common});
  const header={timestamp:'0x'+time.toString(16),number:'0x203',hash:'0x'+'23'.repeat(32)};
  const data='0x'+compile('EnsayoPiloto').evm.bytecode.object;
  const pilot=compile('BrisaFuji').evm;
  const build={initHash:keccak256('0x'+pilot.bytecode.object),runtimeHash:keccak256('0x'+pilot.deployedBytecode.object),
    digest:sha256(data).slice(2)};
  const methods=[];
  async function transport(url,options){
    assert.equal(url,RPC);
    const {id,method,params}=JSON.parse(options.body);
    methods.push(method);
    let result;
    if(method==='eth_chainId')result='0xa869';
    else if(method==='eth_getBlockByNumber'){assert.deepEqual(params,['latest',false]);result=header}
    else{
      assert.equal(method,'eth_call');
      assert.equal(params[1],header.number);
      const item=params[0];assert.deepEqual(Object.keys(item).sort(),['data','from','gas']);
      assert.ok(item.data.startsWith(data));
      const caller=Address.fromString(item.from);
      const exec=await vm.evm.runCall({block,caller,origin:caller,data:hexToBytes(item.data),gasLimit:BigInt(item.gas)});
      assert.equal(exec.execResult.exceptionError,undefined);
      result=bytesToHex(exec.execResult.returnValue);
    }
    return Response.json({jsonrpc:'2.0',id,result});
  }
  const proof=await provePilot(data,build,{transport});
  assert.deepEqual(methods,['eth_chainId','eth_getBlockByNumber','eth_call']);
  assert.equal(proof.runtimeHash,build.runtimeHash);assert.equal(proof.balanceA,1);assert.equal(proof.balanceB,0);
  assert.equal(proof.transactions,0);assert.equal(proof.liveClaims,0);
  assert.doesNotMatch(JSON.stringify(proof),/signature|0x[0-9a-f]{130}|holder|privateKey/);
  await assert.rejects(provePilot(data+'01',build,{transport}),/asset/);
  assert.equal(methods.length,3);
});
test('Fuji · la simulación se detiene ante otra red, cabecera inválida, error RPC o cancelación',async()=>{
  const data='0x'+'a1'.repeat(151),build={initHash,runtimeHash,digest:sha256(data).slice(2)};
  for(const mode of ['network','short','rpc','cancel','id']){
    const ctrl=new AbortController();let count=0;
    await assert.rejects(provePilot(data,build,{signal:ctrl.signal,transport:async(_url,opt)=>{
      const {id}=JSON.parse(opt.body);count++;
      if(mode==='cancel')ctrl.abort();
      return Response.json({jsonrpc:'2.0',id:mode==='id'?id+1:id,result:mode==='network'?'0xa86a':'0xa869',
        ...(mode==='rpc'?{error:{code:-1}}:{})});
    }}));
    assert.equal(count,mode==='short'?2:1);
  }
});
