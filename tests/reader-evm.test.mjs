// Ejecución de balanceOf por ABI contra el bytecode local. Solo la red declarada es simulada.
import test from 'node:test';
import assert from 'node:assert/strict';
import {VM} from '@ethereumjs/vm';
import {Address,hexToBytes,bytesToHex} from '@ethereumjs/util';
import {Interface} from 'ethers';
import {compile} from '../scripts/compile.mjs';
import {makeBrisaReader} from '../src/sdk/brisa-reader.js';

test('El lector del segundo juego consume el contrato compilado sin datos de la feria',async()=>{
 const artifact=compile(),abi=new Interface(artifact.abi);
 const vm=await VM.create();
 const address=n=>Address.fromString('0x'+String(n).padStart(40,'0'));
 const issuer=address(1_000_001),owner=address(1_000_002),observer=address(1_000_003);
 const deploy=await vm.evm.runCall({caller:issuer,origin:issuer,data:hexToBytes('0x'+artifact.evm.bytecode.object),gasLimit:6000000n});
 const to=deploy.createdAddress;
 assert.ok(to&&!deploy.execResult.exceptionError);
 const request=async({method,params})=>{
   if(method==='eth_chainId')return '0xa869';
   assert.equal(method,'eth_call');
   assert.equal(params[0].to.toLowerCase(),to.toString());assert.equal(params[1],'latest');
   const {execResult:r}=await vm.evm.runCall({caller:observer,origin:observer,to,isStatic:true,gasLimit:1600000n,data:hexToBytes(params[0].data)});
   assert.ifError(r.exceptionError);return bytesToHex(r.returnValue);
 };
 const reader=makeBrisaReader({contract:to.toString(),request});
 assert.equal((await reader(owner.toString())).companion,'rotor');
 const mint=()=>vm.evm.runCall({caller:issuer,origin:issuer,to,gasLimit:1600000n,data:hexToBytes(abi.encodeFunctionData('entregar',[owner.toString()]))});
 const first=await mint();assert.ifError(first.execResult.exceptionError);
 assert.equal((await reader(owner.toString())).companion,'brisa');
 const next=await mint();assert.ok(next.execResult.exceptionError);
 assert.equal((await reader(observer.toString())).companion,'rotor');
 assert.equal((await reader(owner.toString())).companion,'brisa');
});
