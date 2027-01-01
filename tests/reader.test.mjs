import assert from 'node:assert/strict';
import test from 'node:test';
import {makeBrisaReader} from '../src/sdk/brisa-reader.js';
import {parseFlight,flightInvite,flightPlayer} from '../src/online/flight-link.js';
import {Interface,ZeroAddress} from 'ethers';
const contract='0x'+'1'.repeat(40),owner='0x'+'2'.repeat(40);
const wire=n=>'0x'+BigInt(n).toString(16).padStart(64,'0');
const provider=(val,net='0xa869')=>async({method})=>method==='eth_chainId'?net:val;
test('Una conexión que vuelve tarde no dispara una consulta de saldo después del plazo',async()=>{
 let resume,networkSignal;
 const calls=[];
 const request=({method},{signal})=>{
  networkSignal=signal;calls.push(method);
  return new Promise(resolve=>{resume=resolve});
 };
 const r=await makeBrisaReader({contract,request,timeoutMs:12})(owner);
 assert.equal(r.reason,'timeout');assert.equal(networkSignal.aborted,true);
 resume('0xa869');await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(calls,['eth_chainId']);
});
test('Solo balanceOf en la edición aprobada de Fuji y sin acceso a la feria',async()=>{
 const calls=[];
 const read=makeBrisaReader({contract,request:async arg=>{calls.push(arg);return provider(wire(1))(arg)}});
 const result=await read(owner);
 assert.equal(result.companion,'brisa');assert.equal(result.active,true);
 assert.deepEqual(calls.map(c=>c.method),['eth_chainId','eth_call']);
 const [params,block]=calls[1].params;
 assert.equal(params.to,contract);assert.equal(block,'latest');
 const abi=new Interface(['function balanceOf(address,uint256) view returns(uint256)']);
 const [account,id]=abi.decodeFunctionData('balanceOf',params.data);
 assert.equal(account,owner);assert.equal(id,1n);
});
test('El modo invitado no hace solicitudes',async()=>{
 let count=0;const read=makeBrisaReader({contract,request:()=>{count++}});
 assert.equal((await read(null)).reason,'guest');assert.equal((await read('visitante')).reason,'invalid-account');
 assert.equal((await read(ZeroAddress)).reason,'invalid-account');assert.equal(count,0);
 assert.throws(()=>makeBrisaReader({contract:ZeroAddress,request:provider(wire(1))}));
});
for(const [reason,request] of [
 ['wrong-network',provider(wire(1),'0xa86a')],['no-pass',provider(wire(0))],
 ['unexpected-balance',provider(wire(2))],['invalid-response',provider('0x1')],
 ['unavailable',async()=>{throw Error('offline')}],['timeout',()=>new Promise(()=>{})]
])test('Rotor de respaldo · '+reason,async()=>{
 const r=await makeBrisaReader({contract,request,timeoutMs:75})(owner);
 assert.deepEqual(r,{companion:'rotor',active:false,reason});
});
test('Un enlace de vuelo no comparte la sala, perfil ni parámetros originales',()=>{
 const key='a'.repeat(32);const link=flightInvite('https://example.org/start/phone.html?sala=9284#origen',key);
 assert.equal(link,'https://example.org/start/arcade.html#vuelo='+key);
 assert.equal(parseFlight(new URL(link).hash),key);
 assert.equal(parseFlight('#vuelo='+key+'&test=1'),'');
 assert.equal(parseFlight('#vuelo=RUTA'),'');
});
test('El destino no usa texto ni campos ajenos del emisor',()=>{
 const p={k:3,o:2,l:14444,balance:1,edition:1,trail:true,t:1234};
 assert.equal(flightPlayer(p).name,'Visita');assert.equal(flightPlayer(p).trail,true);
 for(const x of [{name:'M'},{k:9},{l:12555},{o:1.2},{trail:1},{balance:0},{edition:5},{t:null}])assert.equal(flightPlayer({...p,...x}),null);
});
