// Sin billetera. Simula únicamente la creación del contrato, mediante el nodo de prueba.
import {compile} from './compile.mjs';
import {CHAIN,RPC,rpc,checkChain} from '../src/fuji/chain.js';
import {keccak256,formatEther} from 'ethers';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {evm}=compile('BrisaFuji');
const data='0x'+evm.bytecode.object;
await checkChain();
const head=await rpc('eth_blockNumber');
const runtime=await rpc('eth_call',[{data},head]);
assert.equal(keccak256(runtime),keccak256('0x'+evm.deployedBytecode.object));
const report={chainId:CHAIN,endpoint:RPC,block:Number(BigInt(head)),checkedUTC:new Date().toISOString(),method:'eth_call',
  scope:'Creation simulation only. No contract address, issuer funds or persisted balances.',transactions:0,
  initHash:keccak256(data),runtimeHash:keccak256(runtime),runtimeBytes:(runtime.length-2)/2};
try{
  const units=BigInt(await rpc('eth_estimateGas',[{data}]));
  const fee=BigInt(await rpc('eth_gasPrice'));
  Object.assign(report,{estimatedGas:Number(units),gasPriceWei:fee.toString(),estimatedTestAVAX:formatEther(units*fee)});
}catch{report.gasEstimate='not available'}
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/brisa-preflight.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
