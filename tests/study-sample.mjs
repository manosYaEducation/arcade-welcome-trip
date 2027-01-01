// Solo pruebas. Red descartable y reloj en memoria. No hay claves grabadas ni consultas públicas.
import {Wallet} from 'ethers';
import {sandbox} from './fixture-chain.mjs';
import {signOrder,prepareDelivery} from '../src/fuji/chain.js';
import {claimCard,flightCard} from '../src/pilot/cards.js';
import {usableClosure} from '../src/pilot/study.js';
export function closure(at){
  const stamp=offset=>new Date((at+offset)*1000).toISOString();
  const totals={pases:4,jugadoresCaza:1,partidasCaza:1,duplas:1,sellos:3,rutas:1,recuperaciones:0,
    jugadoresDupla:2,duplasMoviles:1,primerPase15s:1,completos:3,habilitadosBrisa:2};
  return {version:2,modo:'feria',inicio:stamp(-80),fin:stamp(80),corte:stamp(82),vencida:false,parcial:false,
    totales:totals,minutos:[{minuto:1,...totals}]};
}
export function sessionOf(doc){return usableClosure(new TextEncoder().encode(JSON.stringify(doc)))}
export async function studySample(){
  const now=Date.parse('2026-12-17T18:30:00Z')/1000;
  const vm=await sandbox({createdAt:now}),hero=Wallet.createRandom(),outsider=Wallet.createRandom();
  const origin=await vm.transact({data:vm.code});
  const contract=vm.receipts.get(origin).contractAddress;
  const context={contract,code:'DUPLAB',uid:'guest_case_sim_8'};
  const order=await signOrder({...context,holder:hero.address,now,provider:vm.as(hero)});
  const tx=await prepareDelivery({...context,order,operator:vm.signer.address,runtimeHash:vm.runtimeHash,read:vm.rpc,now});
  const transaction=await vm.transact(tx);
  const claim=claimCard(contract,transaction,false);
  async function fly(wallet=hero,seconds=30){
    const first=vm.mine(1);
    const last=vm.mine(seconds);
    return flightCard({contract,provider:vm.as(wallet),holder:wallet.address,start:Number(first.number),finish:Number(last.number),reference:last.hash});
  }
  vm.mine(110);
  const sameDay=await fly();
  vm.mine(86400);
  const dayOne=await fly(),short=await fly(hero,3),other=await fly(outsider);
  vm.mine(86400*6);
  const daySeven=await fly();
  vm.mine(86400);
  const dayEight=await fly();
  const doc=closure(now);
  const contextAudit={session:sessionOf(doc),contract,runtimeHash:vm.runtimeHash,read:vm.rpc};
  return {vm,doc,claim,dayOne,daySeven,sameDay,short,other,dayEight,contextAudit};
}
