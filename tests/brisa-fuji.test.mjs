import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Wallet,ZeroHash,ZeroAddress,keccak256} from 'ethers';
import {sandbox} from './fixture-chain.mjs';
import {CHAIN,NETWORK,account,inspect,selectFuji,permit,signOrder,verifyOrder,prepareDelivery,quote,submit,confirm} from '../src/fuji/chain.js';
const now=1820000000;
const room={code:'COSTA2',uid:'visitante-de-prueba-02'};
test('El contrato no se instala en Avalanche principal',async()=>{
  const chain=await sandbox({chainId:43114});
  await assert.rejects(chain.transact({data:chain.code}),/RedIncorrecta/);
  await assert.rejects(selectFuji(chain.as(chain.signer)),/network/);
});
test('Brisa persistente · firma voluntaria, doble canje, cierre y otro dispositivo',async()=>{
  const chain=await sandbox({createdAt:now}),{abi,code,signer,rpc:read,runtimeHash,transact,receipts}=chain;
  const op=chain.as(signer),operator=await selectFuji(op,true),a=Wallet.createRandom(),b=Wallet.createRandom();
  const tx={from:operator,data:code,value:'0x0',chainId:NETWORK};
  assert.equal((await quote(tx,read)).enough,true);
  const deployment=await submit(op,tx),{contract}=await confirm({hash:deployment,operator,runtimeHash,read});
  const args={contract,read,runtimeHash};
  const orderA={...args,...room,holder:a.address,provider:chain.as(a),now};
  const order=await signOrder(orderA);
  const message=verifyOrder({...orderA,order});
  const data=(holder=a.address,pass=message.pase,expires=message.vence,sig=order.signature)=>abi.encodeFunctionData('entregar',[holder,pass,expires,sig]);
  const call=(method,params)=>chain.transact({to:contract,data:abi.encodeFunctionData(method,params)},true).then(r=>abi.decodeFunctionResult(method,r)[0]);
  const blocked=[];
  async function deny(label,action,re){await assert.rejects(action,re);blocked.push(label)}
  await deny('unapproved issuer',transact({from:b.address,to:contract,data:data()}),/SinPermiso/);
  await deny('empty pass',transact({to:contract,data:data(a.address,ZeroHash)}),/PaseInvalido/);
  await deny('zero recipient',transact({to:contract,data:data(ZeroAddress)}),/PaseInvalido/);
  await deny('recipient substitution',transact({to:contract,data:data(b.address)}),/SinConsentimiento/);
  await deny('different pass',transact({to:contract,data:data(a.address,keccak256('0xdead'))}),/SinConsentimiento/);
  await deny('old request',transact({to:contract,data:data(a.address,message.pase,now-1)}),/FueraDePlazo/);
  await deny('extended request',transact({to:contract,data:data(a.address,message.pase,now+901)}),/FueraDePlazo/);
  for(const [label,changes] of [['chain',{chainId:43114}],['contract',{verifyingContract:b.address}]]){
    const p=permit(contract,room.code,room.uid,a.address,message.vence);
    const signature=await a.signTypedData({...p.domain,...changes},p.types,p.message);
    await deny(label,transact({to:contract,data:data(a.address,message.pase,message.vence,signature)}),/SinConsentimiento/);
  }
  assert.throws(()=>verifyOrder({...orderA,order,uid:'otra-persona-03'}),/signature/);
  assert.throws(()=>verifyOrder({...orderA,order,code:'OTRAS2'}),/signature/);
  assert.throws(()=>verifyOrder({...orderA,order,now:now+600}),/expired/);
  await deny('wrong code',inspect({...args,runtimeHash:ZeroHash}),/bytecode/);
  await deny('missing contract',inspect({...args,contract:a.address}),/bytecode/);
  await deny('wrong station',prepareDelivery({...orderA,order,operator:b.address}),/issuer/);
  const pre=await inspect({...args,holder:a.address});
  assert.equal(pre.balance,0);
  const ready=await prepareDelivery({...orderA,order,operator});
  assert.equal(ready.data,data());
  await deny('operator changed',submit(chain.as(b),ready),/changed/);
  const issue=await submit(op,ready);
  const delivery={holder:a.address,pass:message.pase,contract};
  const checks={operator,hash:issue,delivery,runtimeHash,read};
  const receipt=await confirm(checks);
  assert.equal(receipt.balance,1);
  await deny('failed transaction',confirm({...checks,read:(method,args)=>method==='eth_getTransactionReceipt'?
    {...receipts.get(issue),status:'0x0'}:read(method,args)}),/reverted/);
  assert.equal((await confirm({...checks,hash:ZeroHash})),null);
  await deny('receipt for wrong credential',confirm({...checks,delivery:{...delivery,pass:ZeroHash}}),/receipt/);
  await deny('same pass',transact({to:contract,data:data()}),/YaEntregada/);
  const o2=await signOrder({...orderA,holder:b.address,provider:chain.as(b)});
  await deny('same pass other holder',transact({to:contract,data:data(b.address,message.pase,o2.expires,o2.signature)}),/YaEntregada/);
  const p3={...orderA,uid:'visitante-de-prueba-03'};
  const o3=await signOrder(p3),m3=verifyOrder({...p3,order:o3});
  await deny('other pass same holder',transact({to:contract,data:data(a.address,m3.pase,o3.expires,o3.signature)}),/YaEntregada/);
  for(const [method,params] of [['setApprovalForAll',[b.address,true]],['safeTransferFrom',[a.address,b.address,1,1,'0x']],['safeBatchTransferFrom',[a.address,b.address,[1],[1],'0x']]]){
    await deny(method,transact({to:contract,from:a.address,data:abi.encodeFunctionData(method,params)}),/Intransferible/);
  }
  const metadata=JSON.parse(Buffer.from((await call('uri',[1])).split(',')[1],'base64'));
  assert.match(metadata.name,/Brisa/);
  assert.match(Buffer.from(metadata.image.split(',')[1],'base64').toString(),/^<svg /);
  assert.equal(await call('uri',[2]),'');
  chain.at(now+7*86400);
  const returning=await inspect({...args,holder:a.address});
  const other=await inspect({...args,holder:b.address});
  assert.equal(returning.balance,1);assert.equal(other.balance,0);
  const report={mode:'isolated EthereumJS VM, simulated time and wallets',publicTransactions:0,chainId:CHAIN,runtimeHash,
    initHash:keccak256(code),daysLater:7,initialBalance:pre.balance,returning:1,other:0,
    receiptChecked:true,metadataEmbedded:true,executionGasExcludingBaseAndCalldata:{
      create:Number(BigInt(receipts.get(deployment).gasUsed)),issue:Number(BigInt(receipts.get(issue).gasUsed))},blocked};
  fs.mkdirSync('artifacts',{recursive:true});
  fs.writeFileSync('artifacts/brisa-contract.json',JSON.stringify(report,null,2)+'\n');
});
