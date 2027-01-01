// Las fichas de medición son opcionales, privadas y ajenas al derecho a jugar.
import {TypedDataEncoder,verifyTypedData,toQuantity} from 'ethers';
import {CHAIN,account,requireState,rpc} from '../fuji/chain.js';

const strict=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&
  keys.every(k=>Object.hasOwn(o,k));
const hash=s=>typeof s==='string'&&/^0x[0-9a-f]{64}$/i.test(s);
const height=n=>Number.isSafeInteger(n)&&n>0;
const types={VueloTerminado:[
  {name:'bloqueInicio',type:'uint256'},{name:'bloqueFinal',type:'uint256'},
  {name:'referenciaFinal',type:'bytes32'}
]};
export function numberAt(v){
  requireState(typeof v==='string'&&/^0x[0-9a-f]{1,13}$/i.test(v),'rpc');
  const n=Number(BigInt(v));requireState(height(n),'rpc');return n;
}
export async function blockAt(n,read=rpc){
  requireState(height(n),'block');
  const r=await read('eth_getBlockByNumber',[toQuantity(n),false]);
  requireState(numberAt(r?.number)===n&&hash(r.hash),'block');
  const time=numberAt(r.timestamp);
  requireState(time>=1600000000&&time<=4102444800,'block');
  return {number:n,hash:r.hash.toLowerCase(),time};
}
function message({contract,start,finish,reference}){
  requireState(height(start)&&height(finish)&&finish>start&&finish-start<=3000&&hash(reference),'window');
  const domain={name:'Welcome Trip - Vuelo',version:'1',chainId:CHAIN,verifyingContract:account(contract)};
  return {domain,types,message:{bloqueInicio:start,bloqueFinal:finish,referenciaFinal:reference}};
}
export function claimCard(contract,transaction,trial){
  requireState(hash(transaction)&&typeof trial==='boolean','receipt');
  return {version:1,kind:'claim',chain:CHAIN,contract:account(contract),transaction:transaction.toLowerCase(),trial};
}
export function parseCard(card,contract){
  const keys=['version','kind','chain','contract'];
  requireState(card?.version===1&&card.chain===CHAIN&&account(card.contract)===account(contract),'edition');
  if(card.kind==='claim'){
    requireState(strict(card,[...keys,'transaction','trial']),'shape');
    return claimCard(contract,card.transaction,card.trial);
  }
  requireState(card.kind==='flight'&&strict(card,[...keys,'start','finish','reference','signature'])&&
    typeof card.signature==='string'&&/^0x[0-9a-f]{130}$/i.test(card.signature),'shape');
  const typed=message(card);
  let holder;
  try{holder=verifyTypedData(typed.domain,typed.types,typed.message,card.signature)}catch{throw Error('signature')}
  return {...card,holder:account(holder)};
}
export async function flightCard({provider,holder,contract,start,finish,reference}){
  const typed=message({contract,start,finish,reference});
  const payload=TypedDataEncoder.getPayload(typed.domain,typed.types,typed.message);
  const signature=await provider.request({method:'eth_signTypedData_v4',params:[account(holder),JSON.stringify(payload)]});
  const card={version:1,kind:'flight',chain:CHAIN,contract:account(contract),start,finish,reference,signature};
  requireState(parseCard(card,contract).holder===account(holder),'signature');
  return card;
}
export function download(data,filename){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),6000);
}
