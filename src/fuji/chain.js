// Operaciones admitidas por la credencial. No hay RPC, destino ni monto elegidos por URL.
import {AbiCoder,Interface,TypedDataEncoder,getAddress,keccak256,verifyTypedData,ZeroAddress,toQuantity} from 'ethers';

export const CHAIN=43113, NETWORK='0xa869', RPC='https://api.avax-test.network/ext/bc/C/rpc';
export const EXPLORER='https://build.avax.network/explorer/fuji/c-chain';
const types={RecibirBrisa:[{name:'titular',type:'address'},{name:'pase',type:'bytes32'},{name:'vence',type:'uint64'}]};
const domain=address=>({name:'Welcome Trip',version:'1',chainId:CHAIN,verifyingContract:account(address)});
const coder=AbiCoder.defaultAbiCoder();
export const token=new Interface([
 'function emisor() view returns (address)','function usado(bytes32) view returns(bool)',
 'function balanceOf(address,uint256) view returns(uint256)','function dominio() view returns (bytes32)',
 'function entregar(address,bytes32,uint64,bytes)','event Entregada(address indexed titular,bytes32 indexed pase)'
]);
export function requireState(condition,reason){if(!condition)throw Error(reason)}
export function account(input){
  requireState(typeof input==='string'&&/^0x[0-9a-f]{40}$/i.test(input),'address');
  let a;
  try{a=getAddress(input)}catch{throw Error('address')}
  requireState(a!==ZeroAddress,'address');return a;
}
export const shortAddress=a=>a.slice(0,6)+'…'+a.slice(-4);
export const stamp=()=>Math.floor(Date.now()/1000);
export function passId(contract,code,uid){
  requireState(typeof code==='string'&&/^[A-Z2-9]{6}$/.test(code)&&typeof uid==='string'&&/^[a-zA-Z0-9_-]{12,128}$/.test(uid),'pass');
  return keccak256(coder.encode(['string','uint256','address','string','string'],['welcome-trip:brisa:v1',CHAIN,account(contract),code,uid]));
}
export function permit(contract,code,uid,holder,expires){
  requireState(Number.isSafeInteger(expires)&&expires>0,'time');
  return {domain:domain(contract),types,message:{titular:account(holder),pase:passId(contract,code,uid),vence:expires}};
}
export function verifyOrder({contract,code,uid,order,now=stamp()}){
  requireState(order&&Number.isSafeInteger(order.expires)&&order.expires>now&&order.expires<=now+900,'expired');
  requireState(typeof order.signature==='string'&&/^0x[a-fA-F0-9]{130}$/.test(order.signature),'signature');
  const data=permit(contract,code,uid,order.holder,order.expires);
  let holder;
  try{holder=verifyTypedData(data.domain,data.types,data.message,order.signature)}catch{throw Error('signature')}
  requireState(holder===data.message.titular,'signature');
  return data.message;
}
export async function signOrder({provider,contract,code,uid,holder,now=stamp()}){
  const expires=now+600;
  const data=permit(contract,code,uid,holder,expires);
  const payload=TypedDataEncoder.getPayload(data.domain,data.types,data.message);
  const signature=await provider.request({method:'eth_signTypedData_v4',params:[data.message.titular,JSON.stringify(payload)]});
  const order={holder:data.message.titular,signature,expires};
  verifyOrder({contract,code,uid,order,now});
  return order;
}

let next=0;
export async function rpc(method,params=[]){
  requireState(['eth_chainId','eth_getCode','eth_call','eth_getTransactionReceipt','eth_blockNumber','eth_getBlockByNumber','eth_estimateGas','eth_getBalance','eth_gasPrice'].includes(method),'method');
  const id=++next;
  const res=await fetch(RPC,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(12000),
    credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',body:JSON.stringify({jsonrpc:'2.0',id,method,params})});
  requireState(res.ok,'rpc');
  const data=await res.json();
  requireState(data?.jsonrpc==='2.0'&&data.id===id&&!data.error&&'result' in data,'rpc');
  return data.result;
}
const numberHex=s=>{requireState(typeof s==='string'&&/^0x[a-f0-9]{1,64}$/i.test(s),'rpc');return BigInt(s)};
export async function checkChain(read=rpc){
  requireState(numberHex(await read('eth_chainId'))===BigInt(CHAIN),'network');
}
async function call(read,contract,name,args=[],block='latest'){
  const data=token.encodeFunctionData(name,args);
  const answer=await read('eth_call',[{to:account(contract),data},block]);
  requireState(typeof answer==='string'&&/^0x[a-fA-F0-9]{64}$/.test(answer),'rpc');
  return token.decodeFunctionResult(name,answer)[0];
}
export async function inspect({contract,runtimeHash,holder,read=rpc}){
  const target=account(contract);
  await checkChain(read);
  const block=toQuantity(numberHex(await read('eth_blockNumber')));
  const code=await read('eth_getCode',[target,block]);
  requireState(typeof code==='string'&&/^0x(?:[a-f0-9]{2})+$/i.test(code)&&keccak256(code)===runtimeHash,'bytecode');
  const [issuer,domainHash,balance]=await Promise.all([
    call(read,target,'emisor',[],block),call(read,target,'dominio',[],block),
    holder?call(read,target,'balanceOf',[account(holder),1],block):null
  ]);
  requireState(domainHash===TypedDataEncoder.hashDomain(domain(target)),'domain');
  requireState(balance===null||balance===0n||balance===1n,'balance');
  return {contract:target,issuer:account(issuer),block:Number(BigInt(block)),balance:balance===null?null:Number(balance)};
}
// Un conector inyectado solo recibe solicitudes de firma tras la acción de la persona.
export async function selectFuji(provider,ask=false){
  requireState(provider?.request,'wallet');
  if(ask)await provider.request({method:'eth_requestAccounts'});
  if(ask&&numberHex(await provider.request({method:'eth_chainId'}))!==BigInt(CHAIN)){
    await provider.request({method:'wallet_switchEthereumChain',params:[{chainId:NETWORK}]});
  }
  requireState(numberHex(await provider.request({method:'eth_chainId'}))===BigInt(CHAIN),'network');
  const accounts=await provider.request({method:'eth_accounts'});
  return account(accounts?.[0]);
}
export async function prepareDelivery({contract,code,uid,order,runtimeHash,operator,read=rpc,now=stamp()}){
  const {titular,pase,vence}=verifyOrder({contract,code,uid,order,now});
  const state=await inspect({contract,runtimeHash,holder:titular,read});
  requireState(state.issuer===account(operator),'issuer');
  requireState(state.balance===0&&!await call(read,contract,'usado',[pase]),'duplicate');
  const data=token.encodeFunctionData('entregar',[titular,pase,vence,order.signature]);
  return {from:state.issuer,to:state.contract,value:'0x0',data,chainId:NETWORK};
}
export async function quote(tx,read=rpc){
  await checkChain(read);
  const [gas,fee,balance]=await Promise.all([read('eth_estimateGas',[tx]),read('eth_gasPrice'),read('eth_getBalance',[tx.from,'latest'])]);
  const estimate=numberHex(gas)*numberHex(fee);
  requireState(estimate>0n,'rpc');
  return {estimate,enough:numberHex(balance)>=estimate};
}
export async function submit(provider,tx){
  requireState(tx.value==='0x0'&&tx.chainId===NETWORK&&await selectFuji(provider)===tx.from,'changed');
  const id=await provider.request({method:'eth_sendTransaction',params:[tx]});
  requireState(/^0x[0-9a-f]{64}$/i.test(id),'receipt');return id;
}
export async function confirm({hash,operator,runtimeHash,delivery,read=rpc}){
  requireState(typeof hash==='string'&&/^0x[a-f0-9]{64}$/i.test(hash),'receipt');
  await checkChain(read);
  const receipt=await read('eth_getTransactionReceipt',[hash]);
  if(receipt===null)return null;
  requireState(receipt.transactionHash?.toLowerCase()===hash.toLowerCase()&&account(receipt.from)===account(operator),'receipt');
  requireState(receipt.status!=='0x0','reverted');
  requireState(receipt.status==='0x1','receipt');
  const target=delivery?account(receipt.to):account(receipt.contractAddress);
  const state=await inspect({contract:target,runtimeHash,holder:delivery?.holder,read});
  requireState(state.issuer===account(operator)&&BigInt(state.block)>=numberHex(receipt.blockNumber),'receipt');
  if(delivery){
    requireState(target===account(delivery.contract)&&state.balance===1&&Array.isArray(receipt.logs),'receipt');
    const matched=receipt.logs.some(log=>{
      if(log.removed||account(log.address)!==target)return false;
      const evt=token.parseLog(log);
      return evt?.name==='Entregada'&&evt.args.titular===account(delivery.holder)&&evt.args.pase===delivery.pass;
    });
    requireState(matched,'receipt');
  }else requireState(receipt.to===null,'receipt');
  return {...state,transaction:hash};
}
